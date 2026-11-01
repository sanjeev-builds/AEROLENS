# AeroLens operating test bench - current handoff

Historical connected-model handoff for `1ec8fe0`. The [focused presentation refinement](BENCH_PRESENTATION.md) is now current: wider route arrows, cut-plane gas bands/scale, compact controls, separate trend plots and fresh evidence. The model equations and limitations remain unchanged; the v1 captures/results below are preserved history.

Implemented on `deadline/quest-webxr`, from preserved redesign/tour commit `695ffaa`. First connected milestone: `a77d4e0`. The recoverable pre-change archive is `.local/backups/AeroLens-before-test-bench-20261101.zip` (SHA256 `9528eb10c6271ce34539cdd8631a694248b335e08f8e3b6598e023b0082cee47`). No remote push or publication. **Physical Quest operation, readability, sound quality and sustained performance remain pending.**

## Launch and connection

From `C:\Users\Sanjeev\Desktop\AEROLENS`:

```powershell
npm.cmd --prefix apps/webxr run dev
```

Open **http://localhost:5173/**. Existing Node 24 / pinned Three.js dependencies are reused. If an earlier server is running, stop it with Ctrl+C and launch again: this refreshes both the package and the operating-recording size limit. Production commands are `npm.cmd --prefix apps/webxr run build`, then `npm.cmd --prefix apps/webxr start`. Output: `apps/webxr/dist/`, 32 packaged files.

For the later Quest acceptance run, connect a USB data cable, enable Developer Mode, approve USB debugging, and run:

```powershell
.\tools\Connect-QuestWebXR.ps1 -OpenBrowser
```

Use **Meta Quest Browser**, exact URL **http://localhost:5173/**, then **Enter VR**. The script establishes `adb reverse tcp:5173 tcp:5173`; localhost is the secure-context route, without external hosting. A page opening is not proof of successful immersive entry. This is WebXR, not an installed native application/APK.

## Implemented controls and behaviour

- **Inspect / Test bench** share one engine, one command handler and one operating model. Existing selection, five-station tours, cutaway, light/full detail, reset/recenter and diagnostics remain available. One full engine is active; switching engine/detail disposes effects/audio and returns the replacement model Off with cleared history/selection.
- **Start/Stop**, **Pause/Resume bench**, and **Commanded throttle** control Off -> Starting -> Idle/Running -> Shutting down -> Off. Actual spool speeds lag commands. Readouts distinguish approximate shaft RPM, gas station temperatures, absolute total pressure, estimated air/fuel flow and a separate estimated liner-wall temperature.
- **Airflow** and **Gas thermal** show bounded schematic passage streaks and station rings derived from the same model. Turbofan has a separate bypass path; turboprop follows the actual twin exhaust duct centrelines. Cool cyan to warm amber uses 288..1450 K gas. Fixed tracer count does not measure mass flow. This is not CFD; walls/casing are not coloured as combustion gas.
- **Sound / volume** enables an original synthesized approximation through a user action. Actual shaft speed/fuel drive smooth pitch, gain and noise changes during start/load/coast. It is not an engine recording. Muted browser graph/lifecycle checks passed; audible audition remains pending.
- **Visual speed** scales rotor motion and schematic advection only. At 1x, rotor motion is slowed 200x using physical `RPM * 2*pi/60` angular increments. It does not change model time, instrument RPM, temperature, fuel or sound pitch. Inspection Play is separate from operating state.
- **Idle -> high -> idle** runs a manual experiment: settle at idle, hold 3 model seconds, command 75% for 12 seconds, return to idle for 12 seconds. The trend retains <=240 samples (about 60 seconds), with separate primary-RPM and Tt4-gas scales. **Reset experiment** explicitly resets the virtual model Off/ambient/history; it is not simulated cooldown.
- **Separate/Reassemble** uses measured module bounds and 0.65 source-unit clearances. Core assemblies separate axially; enclosing casing and long shafts have upper/depth and lower/depth inspection lanes. Internal parts/IDs stay together. Labels and selection anchors follow their module. Eight repeated cycles per engine preserve home transforms without drift; all 21 module pairs pass at full separation. Nine multi-angle captures supplement this geometric test.
- Exploded inspection **freezes** the operating model/effects/trends and mutes sound. Reassembly leaves the bench paused until explicit Resume. Starting an exploded engine is rejected. Desktop fits separated bounds; in VR the tracked viewpoint stays fixed. **Workspace** explicitly moves/resizes the exhibit (desktop: Diagnostics; spatial: inspection page or View/sound). Recenter places the exhibit relative to the current heading.
- Spatial Test bench exposes throttle, start/stop/pause, readouts, flow/thermal/cutaway, Inspect, View/sound, Experiment/trend, reset/recenter and exit. View/sound offers playback, volume, sound, Workspace, Diagnostics, About and model notes. Controller rays activate slider positions and buttons through the same commands as desktop. Physical controller use is unverified.

The runtime renders **procedural Three.js geometry**, not the GLB/Blender candidate. No validated geometry/normal buffers, upstream builders, source assets or prior evidence were modified. The 240 misplaced turbofan liner decorations remain hidden in the deadline configuration. Runtime-only drive bindings assign TF HP/LP, TJ common core shaft, and TP gas-generator/power shafts plus the source 4:1 gear ratio. The continuous source turbine drum remains a static unresolved support surface; this is logical motion linkage, not mechanical validation.

## Model boundary and references

[OPERATING_MODEL.md](OPERATING_MODEL.md) specifies the equations, all hypothetical scales/efficiencies, SI units, fixed 1/120 s timestep, lag constants, shaft membership, flow envelopes, gas/wall distinction, audio mappings and omitted physics. It cites primary NASA Glenn compressor, burner and turbine thermodynamics and EngineSim documentation. The constant-property Brayton relations link compression, fuel heat addition and turbine work; assumed first-order controllers drive spool transients. No manufacturer maps, inertia/torque solution, surge, thrust/nozzle, altitude or certified consumption are claimed. Cross-engine values are not performance rankings.

## Verified results

- **36 Node tests pass**, covering existing inspection/tours/XR mocks plus separation clearance/drift, startup/shutdown/lag, finite SI outputs, 30/72/120 Hz equivalence, declared burner energy balance, wall cooldown, shaft/gear bindings, common projection, visualization independence, effect bounds/disposal and audio graph lifecycle. Server tests accept a 300-sample >256 KiB recording, reject 301 samples and >1 MiB payloads.
- **7 original asset-pipeline tests**, the untouched upstream engine suite, and the **32-file production build pass**.
- Final isolated Edge operating journeys pass for all three engines. Turbofan startup waits on real RAF time; subsequent deterministic journeys use explicitly labelled synthetic model-clock advances. Checks include command lag, projection/effect agreement, exploded freeze/resume, spool-down, warm-wall cooldown, experiment/trend bounds, spatial ray sliders, model notes, graph cleanup, switching/tours/reset and 390x844 layout. AudioContext graph creation/resume is checked with a browser user gesture in a muted browser; this does not audition audio.
- Final desktop inspection/tour regressions pass for all engines, including recording, spatial preview, mocked visibility transitions and denied-entry UI. No physical XR session or full immersive-device emulator was used.
- Final preservation/package verification: [operating-bench evidence](evidence/2026-11-01-operating-bench.json). Raw [operating journeys](evidence/2026-11-01-bench-desktop.json), [inspection regressions](evidence/2026-11-01-operating-inspection-final.json), [separation](evidence/2026-11-01-separation-v2.json) and [performance](evidence/2026-11-01-bench-performance.json) remain separate.

Reproduce with `npm.cmd --prefix apps/webxr test`, `npm.cmd --prefix asset-pipeline test`, `npm.cmd --prefix upstream/mechanica run test:engines`, and `npm.cmd --prefix apps/webxr run build`. With the server running, `run test:browser`, `run test:bench`, `run test:separation`, and `run test:performance` under the same npm prefix write this milestone's evidence paths. `node tools/Verify-OperatingBench.mjs` checks preservation/package hashes. Historical verifiers write historical reports; do not use them to record this milestone.

## Desktop performance observations

Same isolated Edge, 1600x1000 viewport, DPR 1, light detail, assembled longitudinal cutaway, sound off; 3 s warm-up + 5 s actual RAF sample per condition. Inspection vs connected operating with flow/thermal enabled:

| Engine | Inspection FPS / p95 ms | Operating FPS / p95 ms | Scene draws |
| --- | --- | --- | --- |
| Turbofan | 59.9 / 16.8 | 59.9 / 16.8 | 141 -> 143 |
| Turbojet | 59.9 / 16.8 | 59.9 / 16.8 | 130 -> 132 |
| Turboprop | 59.9 / 16.8 | 59.9 / 16.8 | 237 -> 239 |

Max frame interval was <=16.9 ms in these short samples. Model bootstrap before the operating warm-up used synthetic time; sampling used real RAF/model time. This compares modes in this build, not an isolated old/new package speedup. Desktop VSync caps FPS; these results establish neither Quest performance nor long-session stability. Panel/instrument updates are capped at ~4 Hz and unchanged panel content is cached. Flow and thermal add two batched line draws, no extra lights; history/resources are bounded. Raw intervals are retained.

## Evidence images

All new images are in `docs/submission/screenshots/test-bench-v1/`:

- [Turbofan running](submission/screenshots/test-bench-v1/turbofan-bench-running.png), [Turbojet running](submission/screenshots/test-bench-v1/turbojet-bench-running.png), [Turboprop running](submission/screenshots/test-bench-v1/turboprop-bench-running.png).
- [Response trend](submission/screenshots/test-bench-v1/turbofan-bench-trend.png), [frozen exploded bench](submission/screenshots/test-bench-v1/turbofan-bench-frozen.png), [small viewport](submission/screenshots/test-bench-v1/small-bench.png).
- [Spatial bench](submission/screenshots/test-bench-v1/spatial-bench-preview.png), [view/sound](submission/screenshots/test-bench-v1/spatial-bench-options-preview.png), [trend](submission/screenshots/test-bench-v1/spatial-trend-preview.png): **desktop previews, not physical headset evidence**.
- `{engine}-separated-{oblique,reverse,above}.png` covers all engines from three directions. `inspection/` contains fresh all-engine, selected, cutaway, tour and responsive regression captures. Prior evidence is retained unchanged.

## Known limitations and exact next reviewable task

No known blocking desktop defect remains in tested journeys. Quantitative model assumptions are educational; drive packaging, stationary multi-spool drum, uncapped cutaway edges and cosmetic pipe/ring/lathe refinements remain unresolved. Flow shows passage-level direction/colour, not blade wakes, turbulence or local cooling jets. Fine lines can require zoom/cutaway; do not claim headset visibility. Audible synth quality has not been reviewed. Long-session performance and thermal throttling are unmeasured. An old already-running server must be restarted to pick up the larger recording limit.

**Next task: execute and record the finished-build physical Quest acceptance below, with audible review; attach pass/fail observations and >=30 seconds of Diagnostics recording per engine.**

1. Confirm exact localhost URL/secure context in Meta Quest Browser, Enter/Exit VR, desktop/spatial visibility, comfortable scale and readable units/status; record model/browser/refresh rate.
2. Use both controller rays: engine switching, selection/tours, Test bench Start, throttle at idle/high/idle. Confirm RPM/thermal/flow lag together, HP/LP versus core versus geared-prop roles, and distinct visual-speed behaviour.
3. Enable sound explicitly at low volume; audition start/idle/load/stop, mute/volume, switching, headset removal/session exit and re-entry. Check no stacked or persistent audio.
4. Separate, inspect from several physical angles, reposition/resize only with Workspace, reassemble and explicitly Resume. Check freeze label, ray targets, Reset and Recenter without forced head motion.
5. Run the experiment/trend and record >=30 s per engine with effects on; save locally via Diagnostics and inspect `.local/webxr-measurements/*.json`. Record stutter, comfort, effect visibility, panel legibility and sustained frame intervals separately from simulated engine readings. Mark failures as failures; physical acceptance remains pending until completed.
