# AeroLens bench presentation - final focused pass

Recovery checkpoint: **`1ec8fe0`** on `deadline/quest-webxr`, which was HEAD with a clean worktree before this pass. Additional archive: `.local/backups/AeroLens-bench-presentation-before-20261102.zip`, SHA256 `78483f4bf6bb3ed9b126a7b56ea246cf0e170ed5463239805a39452c4750b78f`. No remote push or publication.

This pass changes presentation only. **Simulation equations/configuration, time integration, shaft bindings, path envelopes, wall lag and synthesized-audio model are unchanged.** [OPERATING_MODEL.md](OPERATING_MODEL.md) remains the v1 physics/assumptions record; its original thin-streak/ring presentation description is superseded by the visual specification below. Passing software checks establishes implementation behaviour, not physical accuracy. **Headset operation, performance, readability and sound quality remain unverified.**

## Launch

From `C:\Users\Sanjeev\Desktop\AEROLENS`:

```powershell
npm.cmd --prefix apps/webxr run dev
```

Open **http://localhost:5173/**. If an earlier server is running, stop it with Ctrl+C and relaunch. Existing installed dependencies only. Production: `npm.cmd --prefix apps/webxr run build`, then `npm.cmd --prefix apps/webxr start`. Package: `apps/webxr/dist/`, 33 files. This is local WebXR, not a native APK.

## What changed

**Flow:** 64 core arrows plus 32 bypass arrows for turbofan; 64 core arrows for the other engines. Wider batched filled arrows replace 240/160 one-pixel marks. Teal indicates core, blue indicates bypass; a compact route legend appears on desktop and the spatial bench. Direction follows the existing passage and source turboprop exhaust curves. Arrow advection remains the integral of normalized model mass flow times **0.08 path cycles per flow-second**, times visual playback. Brightness follows normalized flow; fixed arrow counts do not measure mass. Arrow length is **3.8% of path progress**, stem/head width is based on **0.045 source units**. These are visibility choices, not calculated velocity or passage dimensions.

In cutaway, core/bypass arrows are projected onto the exposed longitudinal passage section, with depth occlusion disabled so opaque drums/blades do not hide the schematic. Turboprop rear arrows retain the source twin duct paths. Without cutaway arrows use the existing 3D passage paths and normal depth testing. This deliberate teaching projection is **schematic flow, not CFD**.

**Thermal:** translucent segmented annular bands identify internal gas regions at the cut plane, coloured from the existing gas station K values. A shared **288..1450 K** gradient/labels is displayed on desktop and spatial UI. Desktop labels identify Tt3 compressor exit, Tt4 mixed burner outlet and Tt5 turbine exit, with actual model values in °C. Tt4's label is offset with a leader to avoid overlap. Thermal bands require cutaway and do not tint source materials or the outer casing. The liner-wall lag estimate stays separate under Secondary stations / Stations & wall. No flame temperature, local cooling jet or wall heat distribution is invented. Disabling the overlay hides its own meshes; material/geometry restoration is checked explicitly.

**Controls:** default desktop bench keeps status, Start/Stop, Pause/Resume, commanded throttle, every relevant shaft RPM and Tt4 gas immediately visible. Secondary station readings and sound/visual-speed settings are collapsed sections. The experiment opens a larger response dialog. Primary controls remain pinned while secondary content scrolls. At narrow widths the bench prioritizes controls and retains a smaller engine viewer; orbit/zoom remain available. Spatial main retains status, RPM, Tt4, start/stop/pause/throttle, effects/cutaway and navigation. Stations/wall, View/sound and Experiment/trend are separate ray-accessible pages using the same commands/model.

**Trends:** two separate plots, with labelled primary-shaft RPM and Tt4 burner-gas °C, readable axis ticks, curve legends and elapsed simulation seconds. Desktop uses a wide responsive dialog; narrow layouts retain at least an 18px chart font and may scroll vertically. Spatial uses the same plot renderer. History remains <=240 samples / about 60s. No simulation/history/audio equations changed.

**Separation:** algorithm and home transforms are unchanged from the verified bounds fix. Fresh captures cover oblique, reverse and overhead views of every fully separated engine. Browser checks compare all seven DOM labels to projected assembly anchors (<1px discrepancy), validate all 21 pair clearances, and restore original module transforms after three animated reassembly cycles per engine. Three reassembled views complement nine separated views. Existing Node checks still cover eight exact cycles per engine. Projection occlusion in a particular view is distinct from physical inter-module intersection; several angles and bounds are checked.

## Verification and evidence

39 application tests pass, including three new focused presentation checks. The 33-file production build passes. Desktop browser journeys check each **running, unfrozen** engine, real-RAF arrow/rotor progression, thermal-only/off states, cutaway gating, explicit Resume after reassembly, compact primary controls, spatial section/ray commands, experiment plots, switching and narrow layout. Turbofan startup uses real RAF; later deterministic steps use labelled synthetic model time. Muted audio graph checks remain implementation checks, not an audition. Existing inspection/tour/XR-mock regressions remain separate from physical XR.

New evidence paths:

- `docs/evidence/2026-11-02-bench-presentation-desktop.json`
- `docs/evidence/2026-11-02-presentation-inspection-final.json`
- `docs/evidence/2026-11-02-presentation-separation.json`
- `docs/evidence/2026-11-02-bench-presentation-performance-before.json` and `...-after.json`
- `docs/evidence/2026-11-02-bench-presentation.json` - preservation/package/check inventory

Images: **`docs/submission/screenshots/bench-presentation-v2/`**. Each engine has `*-bench-running.png`, `*-thermal-only.png`, `*-effects-off.png`, `*-resumed.png`, `*-bench-trend.png`, three `*-separated-{oblique,reverse,above}.png` views and `*-reassembled.png`. `*-bench-frozen.png` explicitly records the frozen inspection condition and is not evidence of operating effects. The capture report records phase, freeze reason, model time and effect state for each bench image. Spatial preview images are desktop previews, not headset evidence. `inspection/` retains fresh regression captures.

Reproduce with `npm.cmd --prefix apps/webxr test`, `run build`, and, with the server running, `run test:bench`, `run test:browser`, `run test:separation`, `run test:performance` under the same npm prefix. These commands now write new presentation evidence paths and preserve prior reports. Run performance separately from other heavy jobs. `node tools/Verify-BenchPresentation.mjs` verifies the current package and protected checkpoint content.

## Desktop performance boundary

Matched before/after use the same isolated Edge flags/device, 1600x1000, DPR1, light detail, assembled longitudinal cutaway, sound off, 3s warm-up + 5s actual RAF per engine/mode. Before was measured at unchanged `1ec8fe0`; after uses this presentation. Operating samples enable both flow and thermal. Synthetic model bootstrap precedes warm-up; recorded intervals use actual RAF. Raw reports retain every interval. This is a short VSync-limited desktop comparison, not sustained Quest testing or a physics validation. Final measured values are recorded in the verification inventory and Argon handoff.

| Operating with both overlays | Before FPS / p95 ms | After FPS / p95 ms | After max ms / gaps >25ms | Scene draws, unchanged |
| --- | --- | --- | --- | --- |
| Turbofan | 59.9 / 16.8 | 59.9 / 16.8 | 16.8 / 0 | 143 |
| Turbojet | 59.9 / 16.8 | 57.9 / 16.8 | 50.1 / 9 | 132 |
| Turboprop | 59.9 / 16.8 | 59.7 / 16.8 | 33.2 / 1 | 239 |

Inspection stayed ~59.9 FPS /16.8ms p95 in both versions. Before operating maximum was <=17.1ms. Retain the after-run tail variability; this run does not establish unchanged sustained performance or a speedup. Both overlays remain **two single-pass batched draws**, with at most 672 additional overlay triangles and no new lights. The cause of intermittent desktop gaps is not established. These results are not directly comparable with the earlier unmatched 36-FPS screenshot.

## Exact physical Quest review - pending

1. Restart the local app, connect the Quest with a USB data cable, enable Developer Mode and approve USB debugging. Run **`.\tools\Connect-QuestWebXR.ps1 -OpenBrowser`**. In **Meta Quest Browser** use exact **http://localhost:5173/** (USB `adb reverse tcp:5173 tcp:5173`, loopback secure context), then **Enter VR**. Record device/browser/refresh rate. Confirm entry/exit and desktop/spatial visibility; page opening alone is not immersive success.
2. Choose **Test bench**, Start and wait for Idle. Use either ray on throttle at 0%, 75%, then 0%. Confirm actual RPM/temperature lag; enable Airflow and Gas thermal with Cutaway on. Read core/bypass direction, gas bands/scale and Tt4 while running. Check the status has **no frozen/paused/suspended reason**. Change visual speed and confirm that model readings/time are not scaled.
3. Open **Stations / wall** to distinguish gas from estimated wall temperature; View/sound for volume/playback; Experiment/trend for two labelled scales/time. Check both rays, legibility and navigation/Back. Repeat on turbojet and turboprop, verifying their distinct shaft readouts. Report actual readability failures rather than inferring them from preview screenshots.
4. Separate and inspect each engine from several physical angles. Confirm labels/selection follow modules and no assembly intersection. Use Workspace explicitly if more room is needed; the app must not force head motion. Reassemble, press **Resume bench**, and verify motion/flow resume before judging operating effects. Check Reset and Recenter.
5. Audition **Sound** explicitly at low volume: startup/idle/load/coast, smooth gain/pitch, mute/volume, switching and headset/session suspend/re-entry without stacked audio. Then record **>=30s per engine** using Diagnostics Record/Save test with overlays on; retrieve `.local/webxr-measurements/*.json`. Record stutter/comfort, panel/overlay readability and sound observations, distinct from simulated engine readings. Sustained headset performance and sound quality remain pending until these observations exist.

Known limits remain: generic procedural geometry, assumed maps/control lags, unresolved mechanical packaging/static shared turbine drum, uncapped section edges and deferred cosmetics. Overlay bands are projected teaching diagrams, not volumetric gas/CFD. No new simulation controls, physics claims or external services were added.
