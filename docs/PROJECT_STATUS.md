# AeroLens project status — 2026-11-01

## Current focused bench presentation - 2026-11-02

**Presentation refined on preserved checkpoint `1ec8fe0`; no simulation scope/equations changed. Physical Quest operation, performance and sound quality remain pending.** [Current handoff, scaling and exact Quest steps](BENCH_PRESENTATION.md), [Argon handoff](submission/ARGON_HANDOFF.md). Recovery archive `.local/backups/AeroLens-bench-presentation-before-20261102.zip` is hash recorded.

Wider bounded route arrows (64 core, plus 32 TF bypass) replace faint marks; teal core/blue bypass and a compact legend distinguish paths. Cutaway projects the schematic onto the exposed passage section. Translucent internal gas bands, Tt3/Tt4/Tt5 labels and a 288..1450 K scale clarify thermal mode without changing source materials; the estimated wall temperature stays separate. Primary status/start-stop/throttle/RPM/Tt4 remain accessible; secondary stations and sound/playback collapse into sections. A larger responsive dialog and spatial trend page show separate RPM and Tt4 °C plots with elapsed seconds. Existing tours/inspection, model state and audio remain preserved.

39 application tests, the 33-file production build, all-engine operating browser journeys and inspection/tour regressions pass. Live effects are checked while Running with no freeze reason; real-RAF arrow/rotor movement, thermal-off appearance, cutaway gating, Resume, compact controls and spatial section commands are checked. Fresh separation evidence covers nine angles plus three reassembled views, all 21 pair clearances, label projection error <1px, and three animated cycles per engine in addition to existing eight-cycle Node tests. [New evidence inventory](evidence/2026-11-02-bench-presentation.json). Validated source assets, original evidence, simulation/drive/path/audio code and model assumptions remain unchanged.

Matched desktop before/after: Edge 1600x1000 DPR1 light cutaway, sound off, 3s warm-up/5s actual RAF. Inspection ~59.9 FPS/16.8ms p95 in both. Operating fan59.9->59.9, jet59.9->57.9, prop59.9->59.7; p95 stays16.8ms, but after max50.1ms/9 gaps >25ms on jet and33.2ms/1 gap on prop. Draws remain143/132/239 with both overlays. No sustained-performance or Quest conclusion follows; tail variability is retained, with cause unestablished.

**Exact next reviewable task:** execute the [five-point physical Quest review](BENCH_PRESENTATION.md#exact-physical-quest-review---pending), including readability of arrows/gas scale/plots, explicit Resume after separation, low-volume sound audition and >=30s actual device recording per engine. Software checks do not establish physical accuracy of the assumed model. Nothing published or pushed.

## Preserved operating test bench (`1ec8fe0`) - 2026-11-02 local / 2026-11-01 UTC

**The shared three-engine operating demonstration is implemented and desktop verified. Physical Quest acceptance and audible sound review remain pending.** Preserved start `695ffaa`; recovery archive `.local/backups/AeroLens-before-test-bench-20261101.zip`; first connected milestone `a77d4e0`. [Current launch/controls/evidence and exact device checklist](OPERATING_BENCH.md), [equations/references/assumptions](OPERATING_MODEL.md), [Argon handoff](submission/ARGON_HANDOFF.md).

Separation now measures module bounds, uses explicit axial clearances and dedicated upper/depth casing and lower/depth shaft lanes. All 21 pairs per engine pass at full separation; eight cycles per engine show no drift; nine multi-angle captures supplement the checks. IDs/internal parts/home transforms and moving selection/annotation anchors remain intact. Desktop fits the separated bounds; explicit Workspace controls position/scale only the exhibit in VR.

One fixed-step renderer-independent state drives commanded-versus-actual spool response, approximate total station gas conditions, estimated air/fuel flow, separate liner-wall thermal lag, logical rotor/gear bindings, bounded schematic flow, gas-colour rings and original synthesized sound. TF HP/LP, TJ common core and TP gas-generator/power/4:1 prop roles are distinct. Test Bench adds start/stop, pause/resume, throttle, readings, flow/thermal/sound, volume, separate visual playback, idle-high-idle experiment and bounded trend/model notes. Shared desktop/spatial commands preserve inspection/tours. Exploded inspection freezes the demonstration and mutes sound; reassembly requires explicit Resume. Switching disposes old operating resources and returns Off without stale history/highlights.

**Verified:** 36 Node tests, seven pipeline tests, upstream engine suite, 32-file build, all-three-engine operating browser journeys and final inspection/tour regressions pass. Startup/lag/shutdown, finite units, frame-rate equivalence, declared energy balance, wall cooling, shaft/gear ratios, common projections, effects/audio disposal, switching, freeze/resume and bounded recording are checked. The server now accepts <=1 MiB / <=300 samples; restart any older server to apply that limit. [Current verification inventory](evidence/2026-11-01-operating-bench.json). Synthetic model-clock advances, muted AudioContext checks, desktop spatial previews and mocked XR lifecycle are explicitly distinguished from actual device operation.

Matched short desktop samples: Edge, 1600x1000, DPR1, light detail, cutaway, sound off; 3s warm-up + 5s actual RAF. Inspection vs operating+flow/thermal stays ~59.9 FPS /16.8ms p95 for all engines, max <=16.9ms; scene draws fan141->143, jet130->132, prop237->239. These are VSync-limited mode comparisons, not a package speedup or Quest results. [Raw intervals](evidence/2026-11-01-bench-performance.json).

Runtime remains procedural geometry, separate from preserved validated GLB/Blender assets. NASA-sourced component relations use explicitly assumed maps/lags; no calibrated torque/inertia, commercial performance, CFD, thrust or consumption claims. Continuous multi-spool source drum remains static/unresolved. Cutaway caps and cosmetics remain deferred. No known blocking desktop defect remains in tested journeys; physical headset operation/readability, audible synthesis and sustained performance are unpassed gates. Nothing published or pushed.

**Exact next reviewable task:** execute the [finished-build physical Quest checklist](OPERATING_BENCH.md#known-limitations-and-exact-next-reviewable-task), including sound audition, controller throttle/linked effects, frozen separation/workspace/resume and >=30s per-engine Diagnostics recording with device/browser details and physical pass/fail observations.

## Preserved visual and learning redesign (`695ffaa`)

**The redesigned three-engine WebXR application and all three manual tours pass desktop verification. Physical Quest acceptance remains pending.** Starting HEAD `cad8e41` was preserved; newer Argon edits were checkpointed as `8189e60` before implementation. Layout checkpoint `a72da59`; material checkpoint `05e9713`. Recovery archive and current launch/connection details: [WEBXR_REDESIGN.md](WEBXR_REDESIGN.md).

Desktop now has a compact brand/engine/VR header, one bounds-framed engine viewer, one responsive inspector and one grouped action dock. The spatial panel is hidden except during VR or explicit developer preview; desktop overlays hide during immersive mode. Diagnostics holds recording/download/connection details/preview, and About retains limits and attribution. Shared design tokens, active check marks, focus states, restrained runtime material contrast and exact highlight restoration are implemented. The procedural source version, hidden liner markings, detailed geometry/normal data, existing builders and Blender candidate remain preserved.

Each engine has five data-driven, manual working-principle stations with two sentences, progress and relevant assembly highlights. Desktop and spatial controls use the same inspection controller and lesson data. Tours do not move the camera or engine. Exit restores prior cutaway/selection/play state; explicit mode/selection changes end a tour; reset, engine/detail switching clear it consistently. Turboprop intake/gearing/turbine-role grouping limits are stated rather than inventing selectable components.

**Checks:** 23 runtime/presentation/learning/XR-mock tests, seven original pipeline tests, upstream engine suite, production build and final desktop browser journeys pass. Browser checks exercise all engines/tours, real panel-mesh ray actions, UI visibility-state simulation, resource cleanup, recording and denied-entry errors. [Final browser evidence](evidence/2026-11-01-redesign-final.json), [preservation/build/performance summary](evidence/2026-11-01-webxr-redesign.json), [current screenshots](submission/ARGON_HANDOFF.md). Spatial captures and entry/exit UI-state simulation are not physical XR validation.

Matched desktop samples used Edge/AMD 610M, 1600 x 1000, DPR 1, light detail, paused assembly, five-second warm-up and ten-second sample. Before: ~59.9 FPS / 16.8 ms p95 all engines. Initial after: fan/jet ~59.9, prop ~56.6 with p95 16.8 ms and 24 gaps above 25 ms (max 66.9 ms). A frozen-package/final-package repeat returned ~59.9 / 16.8 for all engines in both. Raw results are retained; no reliable FPS gain or Quest performance is claimed. Four desktop scene draws, redundant full-canvas clears and unnecessary panel/static-transform updates were removed. See the current handoff for exact conditions and limits.

No known desktop submission blocker remains in checked journeys. **Physical Quest entry/exit, both controller rays, panel/tour legibility, comfort and sustained performance remain an unpassed delivery gate.** Cutaway caps and pipe/ring/lathe cosmetics remain deferred; mechanical coupling stays illustrative. WebXR is not a native APK. Nothing published or pushed.

**Exact next reviewable task:** complete the five-point physical Quest retest in [WEBXR_REDESIGN.md](WEBXR_REDESIGN.md#exact-quest-retest-checklist---pending), including all tours and Diagnostics navigation, and attach >=30 seconds per-engine recordings plus device/browser details and physical observations.

## Preserved first deadline delivery - WebXR (`cad8e41`)

**Three-engine WebXR implementation is complete and desktop verified on `deadline/quest-webxr`, based on preserved commit `f3550d2`. Physical Quest testing is pending. This is a browser application, not a native APK.** The earlier Blender milestone below remains preserved; it does not establish the procedural runtime's shading or headset performance.

Launch: `npm.cmd --prefix apps/webxr run dev` from the repository root, then `http://localhost:5173/`. Production: `npm.cmd --prefix apps/webxr run build` and `npm.cmd --prefix apps/webxr start`. [Connection/controls/acceptance details](WEBXR_DEADLINE.md), [current deadline brief](DEADLINE_BRIEF.md), [Argon handoff](submission/ARGON_HANDOFF.md).

Implemented: turbofan/turbojet/turboprop switching; seven-module selection and explanations; play/pause; true longitudinal cutaway; module separation/reassembly; exact rest reset and exhibit recenter; matching desktop and physical in-world controls; both controller rays; entry/exit lifecycle; loading, unsupported VR and visible errors. One active engine; previous engine resources disposed before replacement. Desktop repeated switching and full/light toggles pass GPU-resource checks. No native application, airflow overlay, guided station player or individual-piece inventory is included.

Actual source: procedural Three.js r180, using the existing unchanged turbofan builder and extracted pinned upstream gas/shaft builders. No Blender conversion dependency or GLB loading is introduced. Light runtime settings reduce visible logical triangles to turbofan 477,104 / turbojet 458,376 / turboprop 491,704; detailed source remains available. Exhibit length <=1.8 m, height <=1.35 m. These geometry counts do not establish Quest performance.

Argon review reproduced in the runtime: 240 liner discs span radial errors -0.02060005 to +0.03260001 source units. Hide those decorations for this deadline; originals remain intact. Clip internal drums/liners as well as casing. Shaft ray checks pass on all engines; a fuel injector is exposed in the turbofan check. The [desktop cutaway capture](submission/screenshots/webxr-turbofan-cutaway.png) shows the core and shaft. Pipe/ring/lathe cosmetic refinements remain deferred. Runtime blade derivatives retain sampled source normals; all engine normals pass finite/unit checks. The prior Blender normal correction is not part of this path.

Verification: **13 new Node tests passed**, **7 existing pipeline tests passed**, upstream `test:engines` passed, **production build passed**, **6 isolated headless Edge scenario groups passed**. Browser checks cover all engines, panel-mesh ray actions, matching desktop controls, state restoration, repeated-switch resource bounds, local recording and denied-XR error UI. [Desktop evidence](evidence/2026-11-01-webxr-desktop.json); [three engine screenshots and cutaway](submission/ARGON_HANDOFF.md). Screenshots were reviewed for framing, legibility and gross shading defects. XR lifecycle/capability tests use mocks, not physical hardware or a full immersive emulator.

Remaining blockers/limits: final-build physical VR entry/exit, dual-controller selection, panel readability, recenter comfort and sustained Quest performance are unverified. Earlier page opening did not establish VR entry; previous feedback reported unavailable/failed entry, and the agent's ADB check subsequently found no device. Per the latest instruction, finish implementation before another headset request. Open clipped section edges and illustrative mechanics remain. APK requirement is unconfirmed. Nothing published or pushed.

Changed files: new `apps/webxr/` source/build/test scripts; `tools/Connect-QuestWebXR.ps1` and `tools/Verify-WebXRCheckpoint.mjs`; deadline/Argon documentation, browser screenshots and evidence; updated README/application index/third-party notice. All 31 protected generated/audit/diagnostic/candidate files match their prior hashes; all 20 production files match their package inventory. [Build/preservation evidence](evidence/2026-11-01-webxr-build.json). No asset-audit cycle or geometry modification occurred. Local partial-build backup remains `.local/backups/AeroLens-WebXR-before-completion.zip`; earlier Argon drafts are backed up separately before their scope corrections. The completed visual review remains intact.

**Exact next reviewable task:** run the completed build's four-step physical Quest acceptance checklist in [WEBXR_DEADLINE.md](WEBXR_DEADLINE.md), save >=30 seconds per engine using the in-world Record/Save test controls, and append device details and observed pass/fail to the submission handoff.

## Preserved Blender milestone

**Blender 4.5.15 validation now passes with the explicit `source-free-v1` normal-storage correction. A versioned editable candidate and three final views have been generated and the saved master reopens with all normal checks passing. A separate UNAPPROVED diagnostic scene and eight views preserve the investigation. Visual approval remains pending; Unity development has not started.**

## Latest normal-investigation checkpoint

The original 20 failures are an importer representation loss: Blender's legacy `INT16_2D` fan-space encoding changes the actual GLB normals, including invalid/non-unit pole vectors and smaller blade/vane errors. Oriented-triangle position/UV matching confirms vertex ordering was not the cause. A new matcher also reproduces Blender's float32 UV-flip arithmetic. All 2,075 object normal transforms were examined; no mirrored/nonuniformly scaled pieces occur, and inverse-transpose world-space comparison error is below `3.34e-7`.

The 20 meshes are reused by 836 objects. There are 100 mismatched corners on 18 valid blade/vane meshes (failing-angle median `0.27802°`, maximum `0.35212°`) and 764 non-unit/mismatched pole corners on spinner and rear cone, including 254 on nondegenerate faces (defined failing-angle maximum `89.8261°`, two undefined near-zero directions). Full names, instances, histograms and percentiles are in [BLENDER_NORMAL_INVESTIGATION.md](BLENDER_NORMAL_INVESTIGATION.md) and the diagnostic JSON.

**Correction:** only the 20 failing imported mesh datablocks use exact matched GLB corner vectors in Blender 4.5's `FLOAT_VECTOR` free-normal format, revision `source-free-v1`. Source assets remain unchanged. Before/after geometry/UV/sharpness/material-index signatures are equal. No vertices, faces or any of the 256 inherited degenerate triangles were removed; no normals were recalculated and no tolerance increased. Uncorrected importer mode remains the default and still fails strictly on those 20 meshes. The 121 originally passing meshes retain their normal encoding. Object transforms work normally; future mesh deformation needs deliberate normal authoring/revalidation.

**Verified outputs:**

- Candidate: [AeroLens_TF01_EditableMaster_SourceFreeNormals_v001_CANDIDATE.blend](../assets/blender/turbofan-source-free-v002/AeroLens_TF01_EditableMaster_SourceFreeNormals_v001_CANDIDATE.blend), with [passing audit](../assets/blender/turbofan-source-free-v002/blender-audit.json), `assembled.png`, `interior-casing-hidden.png`, `combustor-closeup-casing-hidden.png` in the same folder. AgX, exposure -0.5; visual approval pending.
- Diagnostic: [AeroLens_TF01_NormalDiagnostics_v001_UNAPPROVED.blend](../assets/blender/turbofan-normal-diagnostics-v003/AeroLens_TF01_NormalDiagnostics_v001_UNAPPROVED.blend), with `normal-investigation.json` and eight strip-lit assembled/interior/blade/spinner/direction views in that folder. Raw imports and explicit preview copies remain distinguishable.
- Strict raw baseline retained: `assets/blender/turbofan-normal-baseline-v001/blender-audit.json`; all earlier assets and strict evidence are preserved. Earlier diagnostic/candidate render attempts are also retained.

**Tests:** 15 Python regressions passed (6 normal + 9 emission), 5 installed-Blender normal regression checks passed (including corrupt-normal rejection, evaluated renderer normals, nonuniform/mirrored transforms), and 7 existing Node pipeline tests passed. Corrected full audit and save/reopen passed for all 141 meshes; all IDs, materials, topology, units/bounds, seven assemblies, 15 stage pivots, 240 liner-host attachments and rest transforms pass. Corrected meshes have zero normal-vector error; maximum across all meshes is `0.000900569390276251`, below the unchanged `0.001` limit.

Root-cause/correction details and exact reproduction commands: [normal investigation](BLENDER_NORMAL_INVESTIGATION.md). Machine-readable summary: [normal-fix evidence](evidence/2026-11-01-blender-normal-fix.json).

**Exact next reviewable task:** open the candidate and review its three final images plus the strip-lit blade/pole diagnostic pairs against the upstream turbofan, then approve or record visual defects before any static Unity import comparison. No commercial-engine matching or Quest-performance claim is established.

## Earlier emission-fix checkpoint — before normal correction

Root cause: Blender's installed glTF importer folds grayscale emission factors into Emission Strength and sets Emission Color to white. The first failing material, `tf01.material.fan.titanium`, has omitted GLB emissive factor/strength (defaults black/one), manifest `[0,0,0]`, and imported white/zero. Both emit zero. The old raw-color assertion was incorrect; the valid model/materials were not modified and tolerance was not increased.

Changed `tools/Blender-Audit-Turbofan.py`; added `tools/blender_emission.py`, `tools/tests/test_blender_emission.py` and `tools/tests/Blender-Emission-Regression.py`. Diagnostics retain material identity, complete GLB definition, socket values/links, effective emissions and separate manifest consistency. Textured/linked/indirect cases are explicitly unsupported by the constant-emission check. Normal failures are aggregated without passing the gate; other independent checks run before the script exits 1.

**Tests:** 9 Python regression tests passed; installed Blender synthetic-material integration passed 6 valid fixtures plus rejection of an incorrect value; all 7 existing Node pipeline tests passed. The integration's temporary-directory permission failure was resolved by the approved execution mechanism, without control changes. Actual executable: `C:\Program Files\Blender Foundation\Blender 4.5\blender.exe`, 4.5.15 LTS build `5afeabba6097`.

**Latest output:** [assets/blender/turbofan-validation-20261101-115132-UTC/blender-audit.json](../assets/blender/turbofan-validation-20261101-115132-UTC/blender-audit.json). IDs, parent/local/world transforms, all materials, triangle topology/winding, bounds, seven functional assembly parents, all 22 assembly/stage movement/restoration tests, all 240 host-attached markings and final rest transforms passed. Blender measured 2,156 objects / 2,075 mesh objects, 141 mesh datablocks, 25 materials and 1,732,128 logical triangles, dimensions approximately 9.130000 × 4.784000 × 4.772746 provisional meters. Initial maximum world-matrix error was `4.77e-7`.

**Remaining failure:** 20 shared meshes used by 836 objects have 864 corner-normal/source mismatches. Spinner and rear cone contain 764 non-unit corners, including 254 on nondegenerate faces. Another 100 mismatches occur on 18 blade/vane meshes with unit-length normals. Existing `1e-3` normal tolerances remain unchanged. Possible degenerate-pole/custom-normal encoding effects need isolation; no rendered defect or safe correction has been established. Candidate save/reopen and the three render views were not attempted after that gate failed.

All five original delivery files and the original user failure report at `turbofan-validation-20261101-113232-UTC/blender-audit.json` were hash-verified unchanged. All reruns use new directories. Full root cause, changed files, commands, measurements, evidence and unresolved normal IDs: [BLENDER_EMISSION_FIX.md](BLENDER_EMISSION_FIX.md), [machine-readable session evidence](evidence/2026-11-01-blender-emission-fix.json).

**Exact next reviewable task:** isolate Blender's corner-normal conversion on the two pole meshes and a representative failing blade, propose a versioned correction with before/after evidence, then rerun the unchanged audit gates before generating/visually reviewing a candidate master. Do not begin Unity development.

## Earlier checkpoint — before Blender installation

- Read the exporter, identity/manifest implementation, generated manifest and tests; audited the original on-disk five-file delivery rather than relying on the previous summary. The GLB remains 5,037,832 bytes with SHA-256 `2d0a15f6469a425c4633500a7d00d4747196d373eb81850bba9753b407a087f2`. Original artifacts were not overwritten. The current saved validation report and both licenses agree with the fresh checks.
- Measured 2,156 nodes, 2,075 mesh objects (1,835 independent + 240 markings), 141 shared meshes, 25 materials, 172,221 stored triangles / 1,732,128 logical triangles. Bounds/dimensions and all component transforms/material identities match the source/manifest. Markings remain beneath `tf01.combustor.housing01`.
- Measured 106 distinct geometry buffer value sets and 10 distinct material value sets. Blades/vanes account for approximately 91.5% of logical triangles. All 25 materials are double-sided. These are future runtime optimization candidates, not changes applied to the master/source asset.
- Retained 256 inherited degenerate pole triangles. Diagnostic positional-weld checks identify boundaries in 35 shared meshes and no edge with more than two incident faces at that tolerance. Open shells/tubes and decorative discs need visual review; the numeric comparison detected no missing export faces.
- Blender availability checks: PATH, `AEROLENS`/`BLENDER` environment settings, standard Program Files folders, local Programs, Downloads/Desktop entries, uninstall/application registration, running processes and common portable/package locations. No executable/configured path found; custom locations are not ruled out. The launcher fails clearly with installation instructions. No installation/download occurred.
- Added `tools/Blender-Audit-Turbofan.py` and `tools/Invoke-BlenderAudit.ps1`. Prepared checks cover raw import geometry/normals/materials, IDs/local/world transforms, seven inspection parents, stage/host movement and restoration, candidate save/reopen, and three evidence views. **Only Python/Node syntax, the Python binary reader (including corrupt-header rejection), launcher parsing/missing-tool behavior and saved-GLB Node audit have run; Blender API/render/save paths are untested.**
- Existing backup `AeroLens-20261031-135406-UTC.zip` is present: 2,239,483 bytes, 162 entries, CRC test passed, SHA-256 `a4c22706abd1ef9c2395d2c17c5c044851ccfb392827c66b27dc752364dbb559`; contains the GLB, no `.blend`. All project source was uncommitted/untracked at initial inspection. Git dry-run reproduced `.git/index.lock: Permission denied`; `.git` has explicit deny-write ACL entries and no existing lock file. No ACL/ownership/security changes or lock deletion occurred. Approved execution subsequently staged and committed the project successfully.

## Git and backup result

**Local source checkpoint created: `dddedac` — `Checkpoint AeroLens export audit and Blender validation handoff`.** This initial commit contains 35 source/documentation/evidence files, including the prior foundation. The normal managed command could not write `.git`; the same operation succeeded through explicitly approved execution. Generated assets, upstream checkout/dependencies and `.local` remain ignored; no remote was pushed.

A new verified backup at `.local/backups/AeroLens-AssetAudit-20261101-112213-UTC.zip` contains 40 files: the source/audit handoff snapshot plus all five original asset-delivery files. Size 1,971,335 bytes, SHA-256 `8a41736cacc5cae18542180fae5ba0d34c3ec26a0f96ff972710b8dc84b4ce03`. Every entry was decompressed and hash-compared. The prior backup's GLB is also byte-identical to the current original. Its adjacent JSON records the per-file hashes. This ZIP precedes this final Git-result note; the Git checkpoint is authoritative for current documentation.

| Check actually run | Result |
| --- | --- |
| `node --test --test-isolation=none asset-pipeline/tests/pipeline.test.mjs` | 7 passed, 0 failed |
| `npm.cmd run test:engines` in upstream | All seven engine checks passed |
| `powershell -NoProfile -File tools/Setup-Upstream.ps1 -VerifyOnly` from root | Passed; upstream checkout remains clean |
| `node asset-pipeline/cli/audit-existing.mjs` | Passed on original saved bytes; detailed numeric evidence recorded |
| Python script compilation, `--help`, actual GLB reader and invalid-header check | Passed; no `bpy` execution |
| Blender launcher | Expected failure: Blender not found |
| Blender import/render/master, browser appearance comparison, external Khronos validation, Unity, Quest | Not run / pending |

Deliverables: [asset audit and optimization tasks](TURBOFAN_ASSET_AUDIT.md), [exact install/run and visual acceptance instructions](BLENDER_VALIDATION.md), [machine-readable saved-GLB audit](evidence/2026-11-01-saved-glb-audit.json). Functional hierarchy, selectable assemblies, collider policy, coordinate conversion and unresolved visual defects are documented there. No decimation/mesh merging, commercial-engine matching claim, Quest performance claim or Unity application work occurred.

**Exact next reviewable task:** install/identify Blender 4.5.15 LTS Windows x64, run `tools/Invoke-BlenderAudit.ps1` with its actual executable path, inspect `blender-audit.json` plus assembled/interior/close-up images against the upstream turbofan, and approve or defect the saved candidate master before any Unity work.

## Historical checkpoint — 2026-10-31

**The headless generic-turbofan builder and GLB/manifest exporter work. Upstream engine checks and seven pipeline tests pass. Browser launch is blocked in this execution environment; Blender, Unity and Quest validation remain pending.**

## Current foundation and baseline

- Preserved the existing AeroLens repository, separate source review snapshot, setup scripts and attribution. No applicable `AGENTS.md` or `AeroLens_End_to_End_Plan.md` was found; the supplied brief remains the scope reference.
- Verified the real independent checkout at `upstream/mechanica/`: [Mechanica commit a1d52be81b5e9ea125df337a3b30039ff996edc8](https://github.com/PouyanJay/mechanica/commit/a1d52be81b5e9ea125df337a3b30039ff996edc8), clean working tree. `Setup-Upstream.ps1 -VerifyOnly` passed, including the dependency-lock and MIT-license hashes.
- Used the dependencies installed by the user. No clone, dependency install, package rebuild or install-script approval was repeated. Upstream source remains unchanged.
- Git `2.55.0.windows.3`, Node `24.19.0`, npm `11.17.0`; pipeline consumes installed Three.js `0.180.0` and Ajv `8.20.0` via the upstream lock.
- Blender, Unity Hub/Editor were not found on PATH or in checked standard installation directories. Custom installations elsewhere are not ruled out. There is still no Unity application project.
- Foundation and pipeline work are saved on disk. A local Git commit is pending: this managed session cannot create `.git/index.lock` (permission denied). Generated asset bundles remain ignored and available on disk. No purchase, remote push, publication, system application install or security/proxy/npm configuration change occurred.

| Actual command | Result |
| --- | --- |
| `powershell -NoProfile -File tools/Setup-Upstream.ps1 -VerifyOnly` | Passed, exit 0 |
| `npm.cmd run test:engines` in upstream | Passed, exit 0, for all seven engines. Turbofan: **1,835 independent pieces**, six non-overlapping inventory configurations, deterministic forward/backward poses, repeated exact reassembly, sections and walkthrough checks |
| `npm.cmd run dev:local -- --host 127.0.0.1 --port 5173 --strictPort` in upstream | Exit 1 before server startup. Vite's Windows `optimizeSafeRealPathSync` calls `child_process.exec('net use')`, which raises `spawn EPERM` here. No browser visual review occurred |
| Native ESLint equivalent against untouched upstream | Exit 1: **8 errors, 7 warnings**. These are reproduced baseline issues, not extraction changes |
| `npm.cmd --prefix asset-pipeline test` | **7 tests passed, 0 failed** |
| `npm.cmd --prefix asset-pipeline run export` | Passed, exit 0; wrote GLB, manifest, validation report and licenses |
| Production browser build | Not run: Vite configuration loading already hits the process-spawn restriction |

The launch failure identifies an execution-environment process restriction, not a demonstrated missing install script. Inspected package script metadata and the implicated Vite code. `sharp@0.34.5` and `unrs-resolver@1.11.1` load successfully. Workerd/esbuild postinstall scripts were not approved or executed. No targeted approval is currently justified; first capture any remaining package-specific error in regular PowerShell. Earlier proxy/offline restrictions were process-scoped; this task required no network access.

## Implemented turbofan pipeline

Source lives entirely in `asset-pipeline/`; [usage and file map](../asset-pipeline/README.md).

- `src/builders/turbofan.mjs`: editable static extraction of upstream geometry and parameters. Imports only Three.js, a copied catalog and identity logic; no React, DOM, renderer, camera, UI lifecycle or runtime TSX slicing.
- `src/identity.mjs`: scoped semantic IDs, stable per-instance identities, component materials, source diagnostic mapping and 15 illustrative rotor memberships. Same-configuration repeatability is tested; arbitrary future structural edits require identity remapping/versioning.
- `src/export.mjs`: preserves assembly/stage hierarchy and pivots, expands 42 instance batches into individually named mesh nodes while sharing geometry, and attaches decorative markings to their liner without changing world pose.
- `src/node-file-reader.mjs`: explicit, tested asynchronous Blob compatibility for texture-free Three r180 GLB writing. No DOM mock, native rebuild or additional dependency installation.
- `src/manifest.mjs` and `component-manifest.schema.json`: v0.1.0 manifest with units, basis, parents, rest local/world transforms, material mapping, pivots, rotor members, source hash, GLB hash and illustrative-behavior limitations.
- `src/validate.mjs`, `tests/pipeline.test.mjs`: independent upstream comparison, finite data/index/normal checks, exact instance placement, rotated pivots, scaled/rotated parent transforms, moving host attachments, schema/negative cases, GLB load/manifest correspondence and disk readback.

Tests compare every position/normal/UV/index buffer, material value, piece home matrix, model bound and rotor origin against the untouched upstream numeric fixture. This establishes a geometry extraction baseline even though browser hosting remains blocked. Repeated GLBs are byte-identical in the tested environment. Export/load validation uses **Three GLTFExporter → binary GLB → GLTFLoader**, not Blender or Unity.

## Generated local outputs

All paths are relative to `C:\\Users\\Sanjeev\\Desktop\\AEROLENS`. Generated output is ignored by Git and remains present locally.

| File | Actual result |
| --- | --- |
| `assets/generated/turbofan/turbofan.glb` | **5,037,832 bytes**; SHA-256 `2d0a15f6469a425c4633500a7d00d4747196d373eb81850bba9753b407a087f2` |
| `assets/generated/turbofan/turbofan.components.json` | Manifest schema **0.1.0**, 7 components, 2,156 nodes, 2,075 mesh pieces |
| `assets/generated/turbofan/validation.json` | Passed Node export/load checks, tolerances and geometry diagnostics |
| `assets/generated/turbofan/mechanica.LICENSE`, `three.LICENSE` | Retained MIT notices |
| [Export evidence](evidence/2026-10-31-turbofan-export.json) | Baseline attempts, package-script review, test summary and measured artifact details |

Measured inventory: **1,835 independent pieces + 240 decorative liner markings**, **141 shared glTF meshes**, **25 materials**, **15 rotor groups**, **1,732,128 logical triangles**. This is an editable reference asset, not an optimized Quest runtime asset.

Bounds match the source: min `[-4.03000021, -2.38637297, -2.39199990]`, max `[5.09999990, 2.38637297, 2.39199990]`. Maximum loaded world-matrix error: **5.55e-16**, below `1e-5`; bounds comparison tolerance is `1e-4 m`. All normals are finite/nonzero and within the `1e-3` unit-length tolerance.

Two upstream lathe surfaces retain **256 degenerate pole triangles** (128 in the spinner, 128 in the rear nozzle cone). These are explicitly reported and not silently removed. Some shells are open, and liner circles are markings rather than drilled holes. Khronos glTF conformance validation is pending because that validator is not installed.

Units are **provisional**: 1 source unit = 1 meter, right-handed +Y up, inlet toward -X and exhaust along +X. This is not calibration to a specific engine. No animation clips, cutaway shader/caps, airflow, lighting, disassembly or lesson behavior is exported. Rotor group motion remains illustrative and mechanically unreviewed; shafts/hubs are not reviewed coupled spools.

## Next manual actions and bounded task

1. **Browser baseline:** in independently launched regular PowerShell, run `npm.cmd run dev:local -- --host 127.0.0.1 --port 5173 --strictPort` inside `upstream/mechanica`. No new install is needed. Check the printed URL only after server readiness. If a package-specific native/install error then occurs, capture that exact error before reviewing a targeted script approval.
2. **Blender:** install or identify the Blender executable using [SETUP.md](SETUP.md), then File → Import → glTF 2.0 → `assets/generated/turbofan/turbofan.glb`. Check seven components, individual instances, parent/stage origins, material appearance and dimensions (about 9.13 m long under the provisional convention). Move/restore one component and a liner host, check stable IDs/custom properties, render assembled and exposed-interior views, and save an editable `.blend`.
3. **Unity:** after Blender validation, use a recorded editor version and a pinned glTF importer in a small validation project. Compare IDs, hierarchy, units, materials, pivots and rest poses against the sidecar. Do not merge away selectable identities. Unity/Meta/OpenXR package compatibility remains unverified.
4. **Quest:** after static Unity import is correct, make a minimal Android/OpenXR test scene with locally packaged assets. Verify standalone offline loading and measure actual CPU/GPU timings, memory and thermal behavior. No frame-rate promise follows from the current counts.

**Next bounded task:** one recorded Blender import/refinement round trip, external glTF conformance validation, and a static Unity import comparison. Browser validation can be recovered independently. The three-engine studio, VR/MR interactions, reviewed mechanisms, lessons, assessments and persistence remain later application work.

Historical blocked attempts are preserved in [original baseline evidence](evidence/2026-10-31-baseline.json), [setup recheck evidence](evidence/2026-10-31-setup-recheck.json), and local logs. The pre-export status text was retained locally at `.local/project-status-before-export.md`.
