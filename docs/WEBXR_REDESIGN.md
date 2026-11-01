# AeroLens visual and learning redesign - 2026-11-01

Historical redesign/tour handoff for `695ffaa`. The subsequent [operating test bench](OPERATING_BENCH.md) is now the current build and verification/Quest checklist. Evidence below is retained for its original milestone.

This is the current UI/learning handoff. The earlier `cad8e41` screenshots and reports remain intact. **Desktop verification passes; physical Quest operation, readability, comfort and performance remain pending.** This is WebXR, not a native APK. No publication or remote push occurred.

## Recovery and launch

Starting HEAD was `cad8e41`. Newer local Argon edits were preserved first as **`8189e60`**. Recovery archive: `.local/backups/AeroLens-before-learning-redesign-20261101.zip` (SHA-256 `e70bbc584762704683bec637340e911f89f9484764ae93b4bc66879b1cbe096c`). Stage A layout checkpoint: **`a72da59`**; Stage B material checkpoint: **`05e9713`**. The original GLB, Blender master/candidate, strict results, diagnostic visuals, upstream source and attribution remain unchanged.

From `C:\Users\Sanjeev\Desktop\AEROLENS`:

```powershell
npm.cmd --prefix apps/webxr run dev
```

Open **`http://localhost:5173/`**. Reuse an already running AeroLens server; do not launch a second server on its port. `dev` rebuilds the packaged files. After changing source, restart it or run `npm.cmd --prefix apps/webxr run build` and reload. Separate production commands are `npm.cmd --prefix apps/webxr run build` then `npm.cmd --prefix apps/webxr start`. Output is `apps/webxr/dist/`; no new dependencies are needed with this workspace's Node 24/pinned installation.

For later physical testing, connect Quest by USB, enable Developer Mode and approve USB debugging, run `.\tools\Connect-QuestWebXR.ps1 -OpenBrowser` in another terminal, then open the exact localhost URL in Meta Quest Browser. [Full connection instructions](WEBXR_DEADLINE.md#quest-connection-when-physical-testing-begins). This transport is prepared; final-build physical entry is unconfirmed.

## What changed

Desktop now has a compact header, a dominant engine viewer, one right-side inspector and one action dock. The spatial panel is hidden from normal desktop rendering and picking. Diagnostics contains recording, metric download, connection details and the explicit **Spatial UI preview** toggle. About contains model limits, provenance and MIT license links. Active controls use a check mark and underline as well as colour; hover/focus/pressed/disabled states share the navy/teal system palette and system font.

The inspector is 316 px at standard desktop widths, 288/260 px at narrower widths and becomes a scrollable lower section on small screens. Framing derives from visible mesh bounds and available viewport dimensions; it does not use a fixed camera distance. Resizing preserves viewing direction and refits the whole engine, including the rotating propeller. Reset restores the default framing. Desktop separation explicitly refits while the modules move, and user pointer input cancels that camera adjustment. Reduced-motion preference removes button transitions and makes desktop separation/refitting immediate. Tour steps never focus or move the camera.

Immersive entry hides desktop overlays and shows the spatial panel. The panel has shared tour/component content, engine selection, primary actions, reset/recenter/next part/detail, Diagnostics, About and Exit VR. Its Diagnostics/About pages have a Back control. The preview is labelled **desktop simulation, not headset validation**. Both interfaces dispatch through the same `action` handler and inspection controller.

Runtime material treatment adds restrained cool casing/compressor contrast, preserves a subtle warm combustor, increases minimum roughness and reduces overly bright lighting. Selection tints/emits softly without replacing geometry; saved runtime colour/emission/strength values restore exactly. Multiple related assemblies can be highlighted during a lesson. The same three lights are retained; no bloom, particles, remote fonts or new decorative meshes were introduced. Desktop pedestal/solid floor are hidden and the grid is subdued.

## Guided working-principle tours

Choose **Start guided tour** in the inspector or spatial panel. Each engine has five manual stations, progress, two explanatory sentences and relevant assembly highlights:

| Engine | Stations |
| --- | --- |
| Turbofan | Fan/core/bypass -> Compression -> Combustion -> Turbines/shafts -> Exhaust/thrust |
| Turbojet | Inlet -> Compression -> Combustion -> Turbine/compressor drive -> Exhaust |
| Turboprop | Intake/compression -> Combustion -> Turbine roles -> Gearing/propeller -> Exhaust/power path |

Previous/Next stop at the boundaries. **Exit tour** restores the prior cutaway, highlighted selection and play/pause state. Starting pauses motion but leaves the engine's assembled/separated position unchanged. Direct component selection, Next part, Cutaway or Separate ends the tour and applies that explicit action. Reset clears tour/selection and restores rest state. Engine or detail switching abandons the old lesson before disposal; the replacement starts assembled, paused and unselected.

The data is `src/learning.mjs`; the desktop and spatial panel consume the same station strings and state. Stations do not translate/rotate the engine or manipulate the user's tracked pose. There is no automatic narration, backend or AI dependency.

Model limitations are explicit: all station references use the existing seven IDs; the turboprop intake is not separately selectable; visible gearbox/propeller share `fan`; gas-generator/power-turbine roles share `turbine`/`shaft`. The shafts are schematic, not reviewed independent spools. No selectable geometry was invented to support the copy.

Educational principles were checked against [NASA's turbofan explanation](https://www.grc.nasa.gov/www/k-12/airplane/turbfan.html), [turbojet explanation](https://www.grc.nasa.gov/www/k-12/airplane/Animation/turbtyp/ettr.html) and [turboprop explanation](https://www.grc.nasa.gov/www/k-12/airplane/aturbp.html). Which parts actually exist and can be selected was checked in the procedural builders, particularly `buildShaftOutput`'s gearbox and propeller under `groups.fan`. These references do not validate this model's mechanics or commercial resemblance.

## Source and performance boundary

The rendered asset remains the **procedural Three.js runtime**, not the exported GLB or Blender candidate. Existing builder geometry, positions and normal data are untouched; the prior light/full settings remain explicit. Misplaced combustor markings stay hidden. Blender's source-free normal correction is not applied in this path. Existing detailed geometry/source-normal checks and new material restoration/rotating-propeller framing checks pass.

Before/after sampling used the same installed headless Edge/AMD Radeon 610M, 1600 x 1000 viewport, DPR 1, light detail, assembled/paused/unselected state, five-second warm-up and ten-second requestAnimationFrame sample per engine. The redesigned viewer occupies its available viewport region rather than the whole canvas, so pixel composition changes; this is a product-level comparison, not an identical-camera GPU microbenchmark. The 60 Hz scheduling ceiling limits conclusions about headroom.

| First matched sample | Before FPS / p95 | Initial redesign FPS / p95 |
| --- | ---: | ---: |
| Turbofan | 59.9 / 16.8 ms | 59.9 / 16.8 ms |
| Turbojet | 59.9 / 16.8 ms | 59.9 / 16.8 ms |
| Turboprop | 59.9 / 16.8 ms | 56.6 / 16.8 ms |

The initial turboprop result contains 24 intervals above 25 ms, maximum 66.9 ms, despite an unchanged p95. This tail is retained in the report, not discarded. The supplied 36 FPS / 50.1 ms p95 screenshot was not reproduced under these conditions. A paired repeat uses the frozen recovery package on port 5174 and the final package on 5173; all raw intervals are preserved in the before/after/repeat JSON files. See [final measurements and preservation inventory](evidence/2026-11-01-webxr-redesign.json). These desktop observations do not establish Quest performance or a reliable FPS improvement.

The paired repeat measured **59.9 FPS / 16.8 ms p95 on all three engines in both packages**. These are short shared-workstation samples, not isolated laboratory or sustained thermal measurements. The repeat does not erase the initial turboprop frame gaps.

Concrete work reduction: normal desktop scene draws fall from 145/134/241 to 141/130/237 (turbofan/jet/prop); engine triangle counts stay unchanged. Static engines no longer reapply separation transforms or traverse the complete hierarchy in `update` every frame. Full-canvas clearing happens only when layout/size/mode changes; ordinary frames clear/render the viewer region once. The hidden spatial texture does not redraw; a visible unchanged panel also remains cached through metrics ticks. Live frame statistics redraw it only on its Diagnostics page. Resource checks retain one active engine and bounded renderer memory through engine/detail switching. Quality never changes automatically.

## Verification and captures

Run, in order:

```powershell
npm.cmd --prefix upstream/mechanica run test:engines
npm.cmd --prefix apps/webxr test
npm.cmd --prefix asset-pipeline test
npm.cmd --prefix apps/webxr run build
# Keep the local server running for these:
npm.cmd --prefix apps/webxr run test:browser
npm.cmd --prefix apps/webxr run test:performance
node tools/Verify-WebXRRedesign.mjs
```

Results: **23 runtime/presentation/learning/XR-mock tests**, **seven pipeline tests**, upstream engine suite and production build pass. Browser journeys cover all three engines and all tours, both command surfaces, restoration, switching, clipping, separation, quality, recording, connection details, denied-entry UI and responsive bounds. Presentation entry/exit is a state simulation, not an XR session. The camera-invariance browser assertion permits only 1 nanometre to account for observed OrbitControls round-off of about `4e-16` m; actual displacement remains rejected. No normal/geometry audit tolerance changed.

Final report: [desktop journeys](evidence/2026-11-01-redesign-final.json). All current captures are under `docs/submission/screenshots/redesign-v1/`: `turbofan.png`, `turbojet.png`, `turboprop.png`, `turbofan-cutaway.png`, `component.png`, `guided-tour.png`, `small-viewport.png`, `spatial-preview.png`, `spatial-tour-preview.png`. They were inspected for framing, clipping, readability and overflow. The two spatial captures are explicitly previews. Earlier `webxr-*.png`, raw audits, candidate/diagnostic renders and `FINAL_REVIEW.md` remain historical evidence of their named checkpoints.

## Exact Quest retest checklist - pending

1. Enter/exit/re-enter VR. Confirm desktop overlays disappear, the spatial panel appears, and exit returns to the desktop layout. Preview must remain off for this physical test.
2. Check text and button legibility, comfortable engine/panel placement, both trigger rays and complete propeller visibility while playing. Turn, recenter and reset; verify the tracked camera is never forced.
3. On each engine complete all five stations, Previous/Next boundaries and Exit tour; confirm related highlights and readable explanations. Exit from a prior selected/cutaway/playing state and verify restoration. Test manual selection, Cutaway, Separate, Reset, engine switching and detail switching during a tour for stale state.
4. Open in-world Diagnostics, record at least 30 seconds per engine in light detail while moving, cutting away and separating; Save test, then Back. Open About and return. Exercise Exit VR from the panel.
5. Attach `.local/webxr-measurements/*.json`, Quest model/browser/OS, refresh rate, visible stutter/comfort observations and physical pass/fail. Measure sustained/thermal behaviour separately if required; desktop FPS is insufficient.

No known desktop submission-blocking defect remains in the checked journeys. Physical VR delivery is still an unpassed acceptance gate, and turboprop frame-time tails warrant on-device measurement. Cutaways are uncapped, pipe/ring/lathe cosmetics remain deferred, mechanical coupling is illustrative, and no native package is delivered.
