# Turbofan normal investigation and versioned correction — 2026-11-01

**Cause established: Blender 4.5.15's legacy topology-dependent custom-normal encoding changes the GLB normals. This is not a vertex-order comparison failure.** A separately named candidate uses the source GLB vectors in Blender 4.5's free corner-vector format, only on the 20 failing shared meshes. The strict tolerance remains `1e-3`. No original GLB, source normal, material, vertex, triangle, UV, sharp/smooth flag or previous strict report was edited.

The corrected full audit passes, including saved/reopened normals on all 141 shared meshes. **Diagnostic scenes are UNAPPROVED; the candidate's visual approval remains pending.** Review the final report and images listed below before accepting an editable master. No Unity application was created.

## Cause and comparison verification

The installed importer at `C:\Program Files\Blender Foundation\Blender 4.5\4.5\scripts\addons_core\io_scene_gltf2\blender\imp\mesh.py` gathers the actual glTF `NORMAL` accessor, selects used vertices with NumPy's unique-index remap, converts `(x,y,z)` to `(x,-z,y)`, guesses face smoothness, then calls `mesh.normals_split_custom_set_from_vertices()` (around lines 192–204, 301, 539–547). That call writes `custom_normal` as **`INT16_2D` on the CORNER domain**, rather than preserving the raw float vectors.

Blender's [4.5 normal implementation](https://raw.githubusercontent.com/blender/blender/blender-v4.5-release/source/blender/blenkernel/intern/mesh_normals.cc) stores angles relative to a corner fan, quantizes them to signed shorts, and decodes through the fan's reference normal/basis. Its invalid-fan path returns the reference normal. Experiments on disposable copies reproduce the same errors after resubmitting the original vectors through the same API. This establishes a lossy fan-space round trip; the exact contribution of angle approximation, quantization and conditioning to each small blade error was not separately assigned. On pole meshes the inherited degenerate faces also produce invalid/non-unit decoded normals that affect adjacent nondegenerate faces.

Blender 4.5 introduced [free custom normals](https://developer.blender.org/docs/release_notes/4.5/modeling/), stored directly as object-space vectors. The [Set Mesh Normal implementation](https://raw.githubusercontent.com/blender/blender/blender-v4.5-release/source/blender/nodes/geometry/nodes/node_geo_set_mesh_normal.cc) uses a vector attribute named `custom_normal`. Applying that storage format to exact GLB corner vectors fixes all 20 test copies with **zero vector error**. This is a representation correction, not a recalculation of artistic normals.

The comparison now:

1. Reads the actual saved GLB position, normal, UV and index accessors, without using builder intermediate arrays as its normal oracle.
2. Matches oriented triangles by all three corner positions **and UV seam identities**, permitting triangle reordering, cyclic corner rotation, and arbitrary Blender vertex/loop indices. Reversed winding, missing faces and ambiguous coincident source identities fail explicitly. Normals never participate in choosing a match.
3. Uses the importer's float32 UV flip `(u, float32(1-v))`. A real injector UV `v=0.345491498708725` flips to `0.6545084714889526` in float32; binary64 subtraction gives `0.654508501291275`, crossing a six-decimal signature boundary. A regression checks this. This mapping precision issue affected the new all-mesh diagnostic matcher; it did **not** explain the original 20 normal failures, which persist after exact corner correspondence.
4. Compares exact matched source normals in Blender's local basis `(x,-z,y)`, accounting for split UV vertices and per-corner normals. It records face and edge sharpness without modifying either.
5. Checks all 2,075 mesh-object transforms: no mirrored or nonuniformly scaled pieces were found at `1e-6` scale-difference tolerance. Source-world and Blender-world inverse-transpose normal calculations agree within `3.34e-7` vector error. Separate installed-Blender regressions exercise nonuniform and mirrored/nonuniform transforms and reject the incorrect forward-transform calculation.

At unit length, a vector error of `0.001` is about **0.057296°**. The small blade failures are real round-trip deviations above that existing limit, not a reason to increase it. No new threshold was proposed or applied. Nearly-zero normals have no defined angle; they are reported separately instead of normalized into a misleading direction.

## Affected surfaces

Twenty shared meshes affect **836 mesh objects**. The table counts failing corners once per shared mesh, not once per instance. Full stable names, all failures, positions, expected/imported vectors, length ranges, angular histograms, percentiles, degeneracy classifications and copy experiments are in `normal-investigation.json`.

| GLB mesh | Source mesh under `tf01.` | Instances | Mismatched corners | Max angle ° |
| ---: | --- | ---: | ---: | ---: |
| 1 | `fan.spinner-cone01` | 1 | 382 | 89.8261 |
| 5 | `compressor.rotor-stage01.rotor-blade01` | 36 | 10 | 0.31586 |
| 7 | `compressor.stator-stage01.stator-vane01` | 40 | 6 | 0.06474 |
| 9 | `compressor.rotor-stage02.rotor-blade01` | 38 | 4 | 0.32373 |
| 11 | `compressor.stator-stage02.stator-vane01` | 42 | 6 | 0.07290 |
| 13 | `compressor.rotor-stage03.rotor-blade01` | 40 | 4 | 0.33204 |
| 17 | `compressor.rotor-stage04.rotor-blade01` | 42 | 10 | 0.34068 |
| 21 | `compressor.rotor-stage05.rotor-blade01` | 44 | 4 | 0.34788 |
| 25 | `compressor.rotor-stage06.rotor-blade01` | 46 | 4 | 0.35212 |
| 29 | `compressor.rotor-stage07.rotor-blade01` | 48 | 4 | 0.34433 |
| 33 | `compressor.rotor-stage08.rotor-blade01` | 50 | 4 | 0.29911 |
| 37 | `compressor.rotor-stage09.rotor-blade01` | 52 | 4 | 0.08708 |
| 82 | `turbine.rotor-stage01.rotor-blade01` | 52 | 4 | 0.28101 |
| 86 | `turbine.rotor-stage02.rotor-blade01` | 52 | 4 | 0.28059 |
| 90 | `turbine.rotor-stage03.rotor-blade01` | 52 | 4 | 0.28008 |
| 92 | `turbine.stator-stage03.stator-vane01` | 48 | 4 | 0.21453 |
| 94 | `turbine.rotor-stage04.rotor-blade01` | 52 | 10 | 0.27919 |
| 96 | `turbine.stator-stage04.stator-vane01` | 48 | 4 | 0.21089 |
| 98 | `turbine.rotor-stage05.rotor-blade01` | 52 | 10 | 0.27802 |
| 102 | `nozzle.housing02` (rear cone) | 1 | 382 | 89.4411 |

There are **864 mismatches**: 100 across 18 blade/vane meshes and 764 across the two pole meshes. All 764 pole mismatches are non-unit; 254 of those corners are on nondegenerate faces. Of the 764, two nearly-zero vectors have undefined direction and are excluded from angular percentiles, while remaining failed by the length check.

| Failing-corner category | Defined angles | Minimum ° | Median ° | p95 ° | Maximum ° |
| --- | ---: | ---: | ---: | ---: | ---: |
| Valid blade/vane surfaces | 100 | 0.05905 | 0.27802 | 0.34788 | 0.35212 |
| Pole meshes, combined degenerate and adjacent valid faces | 762 | 38.3133 | 71.0218 | 87.2463 | 89.8261 |

The report also gives angular distributions for **all** corners per mesh, and separates degenerate-face versus nondegenerate-face angles. Most valid blade corners have very small errors; the table above deliberately describes the failing population rather than diluting it with passing corners.

## Correction and version boundaries

`tools/blender_normals.py` implements correspondence, metrics and the explicit **`source-free-v1`** correction. For a mesh that fails the original criteria, it replaces only the fresh Blender import's `INT16_2D` corner-normal attribute with `FLOAT_VECTOR` corner data populated from the matched GLB vectors. It does not weld/split vertices, delete faces, recalculate normals or edit the original GLB. A SHA-256 signature of positions, faces, edge connectivity, UVs, sharpness, smoothness and material indices must remain identical before/after. The 20 corrected meshes remain shared by their original 836 instances.

The other **121 meshes retain the importer's normal data**, since they pass the original limit. Thus corrected meshes have zero vector error, while the asset-wide maximum remains **`0.000900569390276251`**, below `0.001`. All 256 inherited degenerate pole triangles are retained. The whole assembly still has 1,732,128 logical triangles, 2,075 mesh objects, 141 shared meshes and 25 materials.

The launcher defaults to **`imported`**, preserving the strict uncorrected check and its failure. The correction is opt-in through `-NormalStorage source-free-v1`; outputs get a separately named versioned candidate, never an overwrite of the original delivery. Using all-flat/split shading reduced blade errors in experiments but still left 128 failing pole corners per mesh and changed sharpness; it was rejected as the correction.

Free vectors are appropriate to this static rest-pose master. Object/assembly movement and rotation use normal transforms normally. Later mesh deformation or direct shape edits require deliberate normal authoring and revalidation; free vectors do not automatically follow topology deformation like fan-space normals. No deformed or rigged asset is claimed validated.

## Diagnostic and candidate paths

Current diagnostic scene:

`assets/blender/turbofan-normal-diagnostics-v003/AeroLens_TF01_NormalDiagnostics_v001_UNAPPROVED.blend`

It contains the unchanged imported baseline, separate labeled source-free previews for one compressor blade and the spinner, original manifests/licenses, strip lights and normal-direction curves. Green lines show GLB source directions; orange lines show imported vectors with their decoded magnitudes. The preview objects do not duplicate authoritative stable IDs. Approval metadata explicitly says UNAPPROVED. In the interactive viewport, hide `CorrectionPreviews_UNAPPROVED` to inspect only the baseline; its coincident preview copies are intentional for paired renders and are excluded from assembled/interior renders.

Eight diagnostic images in that same folder:

- `assembled-imported.png`, `interior-imported.png`
- `blade-closeup-imported.png`, `blade-closeup-source-free-v1.png`, `blade-closeup-directions.png`
- `spinner-closeup-imported.png`, `spinner-closeup-source-free-v1.png`, `spinner-closeup-directions.png`

They use Cycles CPU, 16 samples, 1200 × 750, fixed strip lights and Standard color transform. Raw/corrected close-up pairs use identical cameras/lighting; the direction overlays make the pole errors easier to locate. Technical framing was inspected and adjusted in the v003 run; v002 remains as earlier evidence with overly tight close-up framing. Small blade-angle differences can be visually subtle at this resolution, so these images supplement rather than replace vector measurements. No broad visible-defect claim is inferred solely from the magnitude of an angular error.

Final candidate:

`assets/blender/turbofan-source-free-v002/AeroLens_TF01_EditableMaster_SourceFreeNormals_v001_CANDIDATE.blend`

Its companion `blender-audit.json` contains the strict passing checks, baseline/corrected measurements for all 20 changes, geometry signatures, artifact hashes, hierarchy/pivot/host tests and save/reopen normal verification. Its final images are `assembled.png`, `interior-casing-hidden.png` and `combustor-closeup-casing-hidden.png` in the same folder. The final view set uses Cycles CPU, 32 samples, 1600 × 1000, AgX with exposure -0.5 to retain metallic highlights. The earlier candidate run `turbofan-source-free-v001` is retained; it passed but used Standard color management and clipped highlights in some regions.

These are separate diagnostic/candidate artifacts, **not a visual approval**. Camera framing and obvious render completeness have been checked; upstream browser appearance, open-surface intent, liner markings, material-light differences and teaching fidelity still need review. The generic engine is not calibrated to a particular commercial engine, and no Quest runtime performance has been measured.

## Verification and reproduction

Passed checks:

- **15 Python tests**: 9 emission regressions plus 6 normal tests for reordered faces/corners, split UV/pole identity, float32 UV flipping, reversed winding/ambiguity rejection, wrong unit/non-unit normals and angle/length distinctions.
- **5 installed-Blender normal checks**: legacy failures and source-free correction on spinner, representative blade and rear cone; deliberately corrupt unit normals rejected; evaluated renderer geometry verified; nonuniform and mirrored/nonuniform inverse-transpose tests passed.
- **7 existing Node pipeline tests**, using the original GLB pipeline and independent upstream fixture.
- Strict uncorrected full audit: expected exit 1, the same 20 meshes/864 mismatches in `assets/blender/turbofan-normal-baseline-v001/blender-audit.json`.
- Corrected full audit: all import/material/topology/bounds/normal, seven-assembly and 15-stage movement/restoration, 240-marking-host and final-rest checks passed. Save/reopen rechecked all 141 meshes' normals and every imported stable ID/world transform. Original assets and all previous strict reports remain hash-identical.

```powershell
python -m unittest discover -s tools/tests -p 'test_blender_*.py' -v
node --test --test-isolation=none asset-pipeline/tests/pipeline.test.mjs
& 'C:\Program Files\Blender Foundation\Blender 4.5\blender.exe' --background --factory-startup --python-exit-code 1 --python .\tools\tests\Blender-Normal-Regression.py
powershell -NoProfile -File .\tools\Invoke-BlenderAudit.ps1 -BlenderPath 'C:\Program Files\Blender Foundation\Blender 4.5\blender.exe' -NormalStorage source-free-v1
```

The wrapper creates a new timestamped folder by default. Diagnostic generation is separate: run `tools/Blender-Investigate-Normals.py` in background Blender with `-- --output <new folder under assets/blender>`. It never approves an audit result. Machine-readable summary and hashes are in [normal-fix evidence](evidence/2026-11-01-blender-normal-fix.json).

**Exact next reviewable task:** open the versioned candidate, review its three final views plus the strip-lit blade/pole diagnostic pairs against the upstream turbofan, and approve or record visual defects before a static Unity import comparison. Visual approval remains pending.
