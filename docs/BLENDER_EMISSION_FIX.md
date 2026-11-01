# Blender 4.5.15 emission audit correction — 2026-11-01

**Historical emission-fix checkpoint:** emission validation was fixed for all 25 materials; the audit then failed on shading normals. The later [normal investigation](BLENDER_NORMAL_INVESTIGATION.md) establishes the cause, passes the corrected full audit, and provides a candidate/diagnostic scenes and images. The results below preserve the emission-fix stage; original assets and earlier evidence remain unchanged.

## Investigation before changing the assertion

The user's original report is retained at `assets/blender/turbofan-validation-20261101-113232-UTC/blender-audit.json`. Ran the actual installed executable `C:\Program Files\Blender Foundation\Blender 4.5\blender.exe`, reporting **4.5.15 LTS**, build hash `5afeabba6097`. A separate import diagnostic logged all 25 material identities, manifest values, raw GLB definitions, Emission Color, Emission Strength and every node link before the assertion was changed. Its path/hash is retained in [session evidence](evidence/2026-11-01-blender-emission-fix.json).

First failing material: **`tf01.material.fan.titanium`**, glTF material index 0.

| Representation | Observed value |
| --- | --- |
| Manifest `emissive` | `[0,0,0]` |
| GLB `emissiveFactor` | Omitted, therefore `[0,0,0]` |
| GLB `KHR_materials_emissive_strength` | Absent, therefore strength `1` |
| Blender Emission Color | `[1,1,1,1]` |
| Blender Emission Strength | `0` |
| Emission texture / color link / strength link | None / none / none |
| Surface shader | Principled BSDF directly linked to active Material Output Surface |
| Effective linear emission, both representations | `[0,0,0]` |

All 25 materials have this same zero-emission representation. The installed importer at `4.5/scripts/addons_core/io_scene_gltf2/blender/imp/pbrMetallicRoughness.py`, function `emission()` around line 484, explicitly folds a grayscale factor into strength and sets the color factor to white. Its file hash is recorded in the session evidence. This is **equivalent representation**, not an incorrect manifest or a defect in the valid source materials.

The [glTF material specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#reference-material) defines the omitted emissive-factor default as zero. The [emissive-strength extension](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_materials_emissive_strength) defaults its multiplier to one. For constant, untextured emission the comparison is linear RGB:

```text
Blender Emission Color.rgb * Emission Strength
    == glTF emissiveFactor.rgb * emissiveStrength
```

No sRGB conversion is applied to these factors. The manifest v0.1.0's raw linear `emissive` factor is separately checked against the GLB factor; it is not compared to the Blender color socket. This manifest has no independent emission-strength field; the GLB multiplier is explicitly resolved and recorded, not invented from a missing manifest field.

## Changes and regression checks

- `tools/blender_emission.py`: pure constant-emission comparator, specification defaults, finite/range checks and separate manifest-factor consistency. Preserves the original absolute tolerance `1e-5`.
- `tools/Blender-Audit-Turbofan.py`: logs full material diagnostics before checks; verifies direct active shader output; compares effective emission and separately checks manifest factors. Textured emission, linked color/strength sockets, indirect/ambiguous surfaces, muted shader nodes and animated defaults cannot silently pass using socket defaults. Unsupported cases raise explicit errors.
- `tools/tests/test_blender_emission.py`: **9 tests passed**. Covers white × zero, grayscale folding, colored emission, extension strength, omitted factor/strength and explicit zero strength, wrong values that must fail, manifest mismatch, linked/textured/indirect cases, and invalid/nonfinite input.
- `tools/tests/Blender-Emission-Regression.py`: **7 checks passed in installed Blender**: six imported synthetic fixtures and intentional corruption of the synthetic zero fixture correctly rejected. AeroLens materials were not mutated. Initial temporary-directory access was denied in the managed context; the exact integration command passed through approved execution without changing security settings.
- The audit now aggregates normal failures and continues independent topology, bounds, grouping and movement checks, then **fails before rendering/saving**. Original normal tolerances (`1e-3`) remain unchanged.
- The existing **7 Node pipeline tests passed**, including source comparisons and isolated disk export/readback. Updated status/validation/readme documents and machine-readable evidence describe the remaining failure accurately. `tools/Invoke-BlenderAudit.ps1` itself is unchanged.

Reproduce emission regressions:

```powershell
python -m unittest discover -s tools/tests -p test_blender_emission.py -v
& 'C:\Program Files\Blender Foundation\Blender 4.5\blender.exe' --background --factory-startup --python-exit-code 1 --python .\tools\tests\Blender-Emission-Regression.py
```

## Full audit outcome and remaining failure

Ran the requested launcher with the installed executable. Each attempt created a new evidence directory:

| Run | Result |
| --- | --- |
| `turbofan-validation-20261101-113805-UTC` | All 25 materials passed; exposed first non-unit corner normal |
| `turbofan-validation-20261101-114014-UTC` | Aggregated normal failures; remaining independent checks passed |
| **`turbofan-validation-20261101-115132-UTC`** | Final current script; explicit per-check outcomes and normal-failure details; exit 1 |

The [latest report](../assets/blender/turbofan-validation-20261101-115132-UTC/blender-audit.json) records:

- **Passed:** all IDs, component membership and local/world hierarchy transforms; maximum initial world-matrix error `4.76837158203125e-7` (limit `1e-5`).
- **Passed:** all 25 material checks, raw manifest emission factors and effective emission (maximum emission error zero).
- **Passed:** raw triangle positions/topology/winding; 2,156 imported objects, 2,075 mesh objects, 141 shared mesh datablocks, 25 materials, 172,221 stored / 1,732,128 logical triangles.
- **Passed:** converted bounds; Blender dimensions `9.1300001144 × 4.7839999199 × 4.7727460861` provisional meters.
- **Passed:** seven functional assembly parents preserve rest transforms; all **22 movement/restoration checks** (7 assemblies + 15 stage pivots); all **240 markings follow their liner host**; final imported world poses restored.
- **Failed:** normal vectors on **20 shared meshes**, reused by **836 mesh objects**. Across those unique meshes there are **764 non-unit corners**, all on spinner/rear-cone meshes; **254** of those corners belong to nondegenerate faces. There are **864** source-normal mismatches in total, including 100 mismatches on 18 blade/vane meshes with unit-length normals. These are distinct counts, not additive defect categories.

`tf01.fan.spinner-cone01` and `tf01.nozzle.housing02` each have 382 non-unit corners, 127 on nondegenerate faces. They are the same two source meshes with the previously reported 128 degenerate pole triangles each. Source GLB normals remain finite/unit-length. The relationship between inherited pole degeneracy and Blender's decoded normal basis needs isolation; it has **not** been established as a rendered shading defect. The 18 blade/vane discrepancies have maximum vector errors up to about `0.006146` versus the existing `0.001` limit. Blender custom-normal encoding/precision is a possible cause, not a verified explanation. The report includes object IDs, mesh indices, object reuse counts, corner positions, imported vectors, lengths, nearest-source errors and face-area diagnostics.

No normalization, face deletion, normal rewrite, source material changes or tolerance relaxation was applied. Because the normal gate fails, candidate generation, rendering and save/reopen are **not run**. No visual approval, commercial-engine accuracy or Quest-performance result follows from these automated checks.

The original GLB remains SHA-256 `2d0a15f6469a425c4633500a7d00d4747196d373eb81850bba9753b407a087f2`. Manifest remains `ef51eb73c913a8515b25d73f152d77e08514873302ee21f6fd29d34370af89cf`. All five original delivery files and the user's original failure report were hash-compared after the reruns; all are unchanged. Earlier and new evidence directories remain intact.

**Exact next reviewable task:** isolate the spinner/rear-cone normal conversion and a representative failing compressor blade in Blender 4.5.15; compare raw GLB normals against Blender's custom-normal storage/decoded corner vectors, propose a versioned correction with before/after evidence, then rerun the same strict audit before generating a candidate master and three views.
