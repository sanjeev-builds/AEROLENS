# Argon handoff - focused operating-bench presentation

**Desktop verified; physical Quest operation, readability, performance and audible sound quality pending.** Recovery checkpoint `1ec8fe0`, branch `deadline/quest-webxr`, clean at start. No push/publication. Local WebXR, not a native APK. [Complete handoff/scaling/device steps](../BENCH_PRESENTATION.md), [unchanged equations and assumptions](../OPERATING_MODEL.md).

From `C:\Users\Sanjeev\Desktop\AEROLENS`:

```powershell
npm.cmd --prefix apps/webxr run dev
```

Restart an older server with Ctrl+C first. Open **http://localhost:5173/**. Production: `npm.cmd --prefix apps/webxr run build`, then `npm.cmd --prefix apps/webxr start`. Existing dependencies only; package has 33 files.

Later Quest connection: USB data cable, Developer Mode, approve USB debugging, run **`.\tools\Connect-QuestWebXR.ps1 -OpenBrowser`**. Use exact **http://localhost:5173/** in **Meta Quest Browser**, then Enter VR. The script uses USB `adb reverse tcp:5173 tcp:5173`; localhost supplies the secure context without public deployment. A page opening alone is not successful immersive entry.

Implemented presentation:

- **Readable schematic flow:** 64 core arrows, plus 32 bypass arrows on TF, in two labelled route colours (teal core/blue bypass). State-linked advection/brightness remain unchanged. Cutaway uses an exposed-section teaching projection to avoid hidden marks; TP retains the twin duct paths. Fixed counts are not mass measurements; not CFD.
- **Gas thermal:** translucent internal cut-plane bands, Tt3/Tt4/Tt5 gas labels and shared 288..1450 K scale. Bands require cutaway. Source materials/casing are untouched; wall-lag estimate remains separate under secondary stations.
- **Compact controls:** status, Start/Stop, Pause/Resume, commanded throttle, shaft RPM and Tt4 immediately accessible. Secondary station readings and sound/playback settings are collapsible. Desktop experiment/trend opens a wide responsive dialog; spatial Stations/wall, View/sound and Experiment/trend pages share commands/state.
- **Readable trends:** separate RPM and Tt4 °C plots, curve titles, labelled scales and elapsed simulation seconds. <=240 history samples/about 60s remains unchanged.
- All prior three-engine switching, tours, selection, cutaway, reset/recenter, light/full detail, Workspace, diagnostics and optional synthesized sound remain. Entering exploded inspection freezes operation; **Reassemble then Resume bench before judging operating effects**.

Source remains procedural Three.js r180, not the preserved GLB/Blender candidate. Simulation equations, assumed maps/lags, shaft/gear bindings, path envelopes and audio model are unchanged. This is a generic educational model, without physical calibration or commercial-engine claims. Original geometry/normals, validated assets/evidence and attribution are preserved. Hidden misplaced liner markings remain hidden.

Passed: **39 application tests**, **33-file production build**, all-three-engine operating journeys and inspection/tour regressions. Real-RAF arrow/rotor movement and resumed operating views are checked; later deterministic model steps are labelled synthetic time. Spatial previews/XR mocks and muted AudioContext checks do not establish physical headset operation or sound quality. Separation: all21 pairs pass per engine, labels <1px from assembly anchors, three animated reassembly cycles per engine restore home transforms, plus existing eight-cycle Node checks. [Verification inventory](../evidence/2026-11-02-bench-presentation.json).

Matched desktop samples: isolated Edge, 1600x1000 DPR1, light cutaway, sound off, 3s warm-up +5s actual RAF, both overlays on while operating. Before all engines ~59.9FPS/16.8ms p95. After fan59.9, jet57.9, prop59.7; p95 still16.8ms. Jet had nine gaps >25ms (max50.1ms), prop one (33.2ms). Inspection stayed ~59.9. Operating scene draws remain143/132/239. Raw before/after are retained. No sustained-performance, speedup, physics-validation or Quest claim.

New images: **`docs/submission/screenshots/bench-presentation-v2/`**:

- Running: [Turbofan](screenshots/bench-presentation-v2/turbofan-bench-running.png), [Turbojet](screenshots/bench-presentation-v2/turbojet-bench-running.png), [Turboprop](screenshots/bench-presentation-v2/turboprop-bench-running.png).
- [Thermal only](screenshots/bench-presentation-v2/turbofan-thermal-only.png), [overlays off](screenshots/bench-presentation-v2/turbofan-effects-off.png), [resumed operation](screenshots/bench-presentation-v2/turbofan-resumed.png), [separate trend plots](screenshots/bench-presentation-v2/turbofan-bench-trend.png), [small viewport](screenshots/bench-presentation-v2/small-bench.png).
- [Spatial bench](screenshots/bench-presentation-v2/spatial-bench-preview.png), [stations/wall](screenshots/bench-presentation-v2/spatial-stations-preview.png), [spatial trend](screenshots/bench-presentation-v2/spatial-trend-preview.png) are **desktop previews**.
- Nine `*-separated-{oblique,reverse,above}.png` and three `*-reassembled.png` images document separation from multiple angles. Frozen captures explicitly record inspection and are not operating-effect evidence. Prior captures remain unchanged.

Known limits: no physical acceptance/audible review/sustained performance, unresolved mechanical packaging/static shared drum, uncapped cutaway edges/deferred cosmetics, schematic projected gas rather than volumetric CFD. Desktop intermittent longer frames remain uncharacterized. No known blocking functional desktop defect remains in checked journeys.

**Exact next task:** complete [physical Quest review](../BENCH_PRESENTATION.md#exact-physical-quest-review---pending): entry/exit; both rays on throttle and pages; running arrow/thermal/plot readability; separate/reassemble/Resume and Workspace comfort; low-volume sound audition/lifecycle; >=30s Diagnostics recording per engine with device/browser/refresh rate and actual observations. Save `.local/webxr-measurements/*.json` and label physical pass/fail separately from assumed engine readings.
