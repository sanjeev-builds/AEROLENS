# Argon handoff - AeroLens visual and learning redesign

**Complete desktop build; physical Quest acceptance pending.** This is a local WebXR browser application, not a native APK. No publication or remote push. Starting `cad8e41`, later submission work preserved in `8189e60`, layout checkpoint `a72da59`, material checkpoint `05e9713`. [Detailed current handoff](../WEBXR_REDESIGN.md).

From `C:\Users\Sanjeev\Desktop\AEROLENS`:

```powershell
npm.cmd --prefix apps/webxr run dev
```

Open **`http://localhost:5173/`**. Reuse the existing server if running. Production: `npm.cmd --prefix apps/webxr run build`, then `npm.cmd --prefix apps/webxr start`. Output `apps/webxr/dist/`, using existing dependencies. For later Quest tests: USB data cable, Developer Mode, approve USB debugging, then `.\tools\Connect-QuestWebXR.ps1 -OpenBrowser`; use the exact localhost URL in **Meta Quest Browser** and Enter VR.

Desktop presentation now has one responsive inspector and one action dock, with bounds-based engine framing. The spatial panel is hidden normally and appears in VR; Diagnostics offers an explicitly labelled preview. Immersive mode hides desktop overlays. Tokens unify navy/teal surfaces, text, focus and active states. Runtime material treatment reduces washed-out silver and makes selection clearer; it restores exact prior runtime appearance on deselection/reset. Original geometry/normals and Blender evidence are preserved.

Implemented spatial actions: engine tabs, trigger-ray module selection/explanations, **Start guided tour / Previous / Next station / Exit tour**, play/pause, cutaway, separate/reassemble, reset/recenter, next part, light/full detail, Diagnostics, About and Exit VR. Diagnostics contains Record/Save test, Save metrics and Back. Desktop shares the same command handler and lesson state. Five manual stations per engine highlight only existing modules and never move the engine or camera; Exit restores prior cutaway/selection/play state. Explicit mode/selection actions end a tour, while reset and engine/detail switching clear it.

Source remains **procedural Three.js r180**, not the GLB or Blender candidate. Turbofan uses the unchanged asset-pipeline builder; turbojet/prop reuse pinned Mechanica helpers. Exhibit <=1.8 m long, <=1.35 m high. The 240 misplaced liner markings remain hidden. Shafts and turbine-role grouping are illustrative; the turboprop intake is not separately selectable and the gearbox/propeller share a module. No commercial-engine accuracy is claimed.

Passed: **23 Node tests**, **seven pipeline tests**, upstream engine suite, production build and final isolated Edge journeys for all engines/tours, responsive framing, shared spatial-mesh/desktop commands, state restoration, cleanup, recording and denied-entry UI. [Final browser report](../evidence/2026-11-01-redesign-final.json), [build/preservation/performance evidence](../evidence/2026-11-01-webxr-redesign.json). Entry/exit presentation-state simulation is not a physical XR session.

Matched desktop measurements: Edge/AMD 610M, 1600 x 1000, DPR 1, light detail, assembled/paused, 5 s warm-up + 10 s sample. Initial before ~59.9 FPS / 16.8 ms p95 all engines; initial after fan/jet ~59.9, prop ~56.6 with intermittent gaps (maximum 66.9 ms). Paired repeat: ~59.9 / 16.8 for all engines in both packages. Keep all results; no reliable FPS improvement or Quest performance claim. Normal desktop scene draws drop by four; source engine triangles stay unchanged.

Current screenshots under `docs/submission/screenshots/redesign-v1/`:

- [Turbofan](screenshots/redesign-v1/turbofan.png), [Turbojet](screenshots/redesign-v1/turbojet.png), [Turboprop](screenshots/redesign-v1/turboprop.png).
- [Cutaway](screenshots/redesign-v1/turbofan-cutaway.png), [selected component](screenshots/redesign-v1/component.png), [guided station](screenshots/redesign-v1/guided-tour.png), [small viewport](screenshots/redesign-v1/small-viewport.png).
- [Spatial UI preview](screenshots/redesign-v1/spatial-preview.png), [spatial tour preview](screenshots/redesign-v1/spatial-tour-preview.png): **desktop previews, not physical VR evidence**.

Demo: exterior -> select module -> Start guided tour and advance through core/shaft stations -> Exit -> Separate/Reassemble -> switch Turbojet then Turboprop -> show each tour entry -> Reset. [Updated narration](DEMO_SCRIPT.md). No airflow animation, automatic narration, individual-piece inventory, hand tracking or native package is implemented. About retains educational limits and MIT attribution/license links.

Known limitations: actual VR entry/exit, both triggers, text readability, recenter comfort and sustained/thermal performance remain pending; short desktop samples show possible turboprop tail variability. Cutaway edges are uncapped; pipe/ring/lathe cosmetics and mechanical coupling remain illustrative. No known desktop submission-blocking defect remains in tested journeys. A physical-headset demonstration remains an unpassed delivery gate, not a verified capability.

**Next reviewable task:** [physical Quest retest](../WEBXR_REDESIGN.md#exact-quest-retest-checklist---pending): entry/exit visibility; both rays and propeller framing; all five stations/Exit restoration on every engine; switching/reset/mode interactions; in-world Diagnostics/About/Back; >=30 seconds recorded per engine with device/browser/refresh rate and comfort/stutter observations. Retrieve `.local/webxr-measurements/*.json` and mark physical pass/fail explicitly.
