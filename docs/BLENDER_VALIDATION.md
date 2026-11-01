# Turbofan Blender validation handoff — 2026-11-01

**Blender 4.5.15's corrected audit passes, and a versioned candidate plus three final views are saved.** See [the normal investigation and exact paths](BLENDER_NORMAL_INVESTIGATION.md). Explicit `-NormalStorage source-free-v1` restores the original GLB vectors on 20 failing imported meshes using free-vector storage. Default `imported` still fails the unchanged strict normal check; there is no approval bypass. Original assets and previous evidence remain unchanged; visual approval is pending.

## Exact installation and execution

Install **Blender 4.5.15 LTS, Windows x64**, using the MSI or extract the portable ZIP from [Blender's official 4.5 directory](https://download.blender.org/release/Blender4.5/). [Official LTS information](https://www.blender.org/download/lts/) lists that patch at this inspection. The portable ZIP can be extracted to a user-chosen folder; record its actual `blender.exe` path. No installer was downloaded or run by this task.

From a regular PowerShell terminal:

```powershell
Set-Location 'C:\Users\Sanjeev\Desktop\AEROLENS'
& 'C:\Program Files\Blender Foundation\Blender 4.5\blender.exe' --version
powershell -NoProfile -File .\tools\Invoke-BlenderAudit.ps1 -BlenderPath 'C:\Program Files\Blender Foundation\Blender 4.5\blender.exe' -NormalStorage source-free-v1
```

Replace both paths if using a portable/custom installation. `AEROLENS_BLENDER_EXE` is also supported as a process environment variable. The launcher checks that variable, PATH and the standard Blender 4.5 installation folder. It creates a unique directory under `assets/blender/` and refuses to overwrite previous evidence. Use `-SkipRenders` for import checks alone; a later render run must use a new output directory.

The equivalent direct invocation is:

```powershell
& 'C:\Program Files\Blender Foundation\Blender 4.5\blender.exe' --background --factory-startup --python-exit-code 1 --python .\tools\Blender-Audit-Turbofan.py -- --output .\assets\blender\turbofan-validation-review01 --normal-storage source-free-v1 --render
```

This is a fresh, headless process. Do not run the Python script from a working Blender scene: it deliberately refuses interactive mode or an already opened `.blend`. No source GLB is overwritten or re-exported.

## Audit automation and execution status

The [Blender script](../tools/Blender-Audit-Turbofan.py) targets **4.5 LTS only**, following its [official glTF import API](https://docs.blender.org/api/4.5/bpy.ops.import_scene.html). It imports with `merge_vertices=False`, `import_shading='NORMALS'` and material slot merging disabled. Installed 4.5.15 has executed the complete import/material/topology/bounds/grouping/movement/render/save/reopen path successfully with the documented correction. Per-material diagnostics and separate factor/effective-emission comparisons are recorded. Constant-emission validation explicitly rejects textured/linked/indirect cases. Normal failures still prohibit candidate generation; correction mode must independently pass the same tolerances, and records before/after results and invariant geometry hashes.

It will fail the run before saving a master if any asserted import check fails. Inspect `blender-audit.json` and fix the concrete cause rather than weakening tolerances automatically. An importer's vertex/pole cleanup or normal conversion may expose inherited geometry defects; a failure does not automatically mean the exporter lost geometry.

Prepared checks include:

- Original GLB size/hash against the manifest; node extras/stable IDs, component membership, parent IDs, all local/world matrices and every material assignment.
- Raw GLB triangle positions and winding against Blender loop triangles; finite unit corner normals and agreement with source normals. Comparison uses positions rounded to five decimal places and vector normal error at most `1e-3`; transforms use `1e-5`, bounds `1e-4 m`.
- Base color, metallic, roughness, emission and backface state. The current model is opaque, texture-free and double-sided; new transparency requires an explicit extension to the audit.
- Actual imported object/datablock/material/triangle counts and converted bounds. Shared datablock count is measured rather than assumed to survive import.
- Seven functional collections and new parent inspection pivots, with all original IDs/stage pivots retained. All imported world matrices must survive regrouping.
- Movement/rotation/restoration of all seven new assembly parents and all 15 existing illustrative stage pivots, plus a separate liner-host test for all 240 markings.
- Save and reopen the candidate `.blend`, recheck identities, world transforms, mesh/assembly counts and the embedded manifest; recheck that the source GLB hash is unchanged.

The new functional pivots sit at each component's bounding-box axial midpoint on the engine centerline `(x,0,0)`. They support inspection and disassembly, **not reviewed mechanical coupling**. The original manifest parent is stored as `aerolens.sourceParentId`, source rest world matrix as `aerolens.sourceRestWorld`, and Blender rest world matrix as `aerolens.restWorldBlender` on each imported object. Matrices are stored column-major. The wrapper changes only the parent of each original component root and preserves its world pose; other imported parent relationships remain intact.

## Coordinate and master contract

The importer is expected to convert glTF right-handed Y-up to Blender right-handed Z-up:

```text
C = Rx(+90 degrees)
(x,y,z)_glTF -> (x,-z,y)_Blender
W_Blender = C * W_glTF * inverse(C)
```

Engine/exhaust stays along +X and inlet toward -X. One source unit remains one provisional meter. Expected Blender dimensions are approximately **9.130000 × 4.784000 × 4.772746 m**. This is a convention for a generic model, not a measured commercial engine. Do not apply another axis conversion or normalize individual pieces.

On successful automated checks, the output should contain:

| File | Meaning |
| --- | --- |
| `AeroLens_TF01_EditableMaster_SourceFreeNormals_v001_CANDIDATE.blend` | Versioned corrected, unoptimized candidate; requires visual approval |
| `blender-audit.json` | Actual version, artifact hashes, import measurements, transforms, movement tests, save/reopen result and render metadata |
| `assembled.png` | Whole engine, no components hidden |
| `interior-casing-hidden.png` | Entire casing component hidden to expose interiors; no geometric section/cap |
| `combustor-closeup-casing-hidden.png` | Close-up of liner/markings and nearby stages, with casing hidden |

The `.blend` embeds the manifest and both licenses. Evidence lights/camera are in a separate `EvidenceRig` collection. Rendering uses Cycles CPU, 32 samples, AgX at exposure -0.5 and documented camera poses; it will not reproduce the upstream browser's environment lighting. Rendering changes to component visibility are restored before saving. If rendering fails, the report records the failure and this script does not save a candidate master; rerun in a new output directory with `-SkipRenders` to isolate import checks if needed. Free normal vectors retain static source shading; later mesh deformations require deliberate normal updates and revalidation.

## Visual acceptance still required

Open the candidate in Blender and inspect the three images at full resolution. Recover the upstream browser baseline in a regular PowerShell terminal:

```powershell
Set-Location 'C:\Users\Sanjeev\Desktop\AEROLENS\upstream\mechanica'
npm.cmd run dev:local -- --host 127.0.0.1 --port 5173 --strictPort
```

Open the printed URL only once the server reports ready. Review the **turbofan**, canonical assembled pose; disable playback. Capture assembled, matching casing-hidden/interior and combustor close-up browser views. Save screenshots alongside the Blender evidence with camera/mode notes. Exact geometry/material buffers and transforms have already passed the numeric comparison with the untouched upstream fixture; **browser-versus-Blender appearance has not been reviewed**. Browser hosting previously failed with `spawn EPERM` in the managed session and was not retried during this asset task.

Check silhouettes, blade tips/roots, winding, pole shading, seams, shell openings and two-sided interiors; look for missing/duplicated faces, z-fighting of liner markings and material/light differences. The 240 circles are surface markings rather than holes. Move/restore one assembly and its liner manually, select one blade independently, and verify custom properties/rest transforms. Check the shell-hidden view has exposed internals without implying physical cutaway caps exist.

Record a defect table with image name, stable object ID, observed difference, source/reference comparison and proposed action. Distinguish inherited open surfaces from an import defect. Do not remove interior geometry or decimate the master to hide an issue. Only after checking these views and save/reopen evidence should a reviewer set the approval status and create a clearly named reviewed master, e.g. `AeroLens_TF01_EditableMaster_v001.blend`. An automatically generated PNG is evidence for review, not proof a person reviewed it.

**Exact next reviewable task:** inspect the passing corrected `blender-audit.json`, all three final images and the diagnostic blade/pole pairs against the upstream turbofan, then approve or defect the versioned candidate master. Unity application work stays outside this task.
