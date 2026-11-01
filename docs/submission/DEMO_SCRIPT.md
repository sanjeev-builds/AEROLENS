# AeroLens demonstration - connected test bench

Current presentation: [focused-pass handoff](../BENCH_PRESENTATION.md). Start/Stop, throttle, shaft RPM and Tt4 stay in the primary panel. Open Secondary stations for Tt3/Tt5/Pt3/air/fuel and the distinct wall estimate; open Sound & visual playback for secondary settings. Experiment/trend shows two plots with units and elapsed seconds. In VR these are dedicated ray-accessible pages. Teal/blue arrows indicate routes; gas-band colour uses the labelled K scale. **After reassembly, explicitly Resume before judging operating effects.**

Use the completed local WebXR build: npm.cmd --prefix apps/webxr run dev, http://localhost:5173/. Restart an older server first. [Argon launch/connection and limits](ARGON_HANDOFF.md). Physical Quest operation remains pending; use desktop unless the final physical acceptance has actually passed. Spatial previews and Blender renders are different evidence types.

## Four-minute desktop or accepted-headset sequence

1. **Architecture and inspection (~40s).** Start Turbofan, Reset, select Fan then Compressor. Show one guided station and exit. Explain this is generic procedural geometry with preserved Blender production assets, not a specific commercial engine replica.
2. **Connected operation (~90s).** Enter Test bench (cutaway enabled), Start engine, wait through Starting to Idle. Enable Airflow/Gas thermal. Raise commanded throttle to 75%; point out actual HP/LP lag, gas Tt3/Tt4/Tt5, Pt3 and distinct liner-wall estimate. Say: ?These are hypothetical educational calculations from one state, not measured engine specifications. Teal core and blue bypass arrows show schematic flow; temperature-coloured gas bands are schematic, not CFD. Fixed tracer counts are not mass-flow measurements.? Change visual speed to show that readings/model time do not change. Enable synthesized Sound only after an explicit low-volume audition; never describe it as a recording.
3. **Response experiment (~35s).** Run Idle -> high -> idle and view the rolling trend. It first settles at idle, then holds/steps/returns on model time; do not promise completion before the actual status says Complete. Explain assumed spool and separate wall lags. Stop engine to show flow and RPM coast while the wall stays warm. Reset experiment explicitly resets the virtual model, not physical cooldown.
4. **Frozen inspection (~35s).** Separate. Show the frozen status and orbit/look from oblique, reverse and above; casing and long shaft have dedicated lanes. Reassemble and explicitly Resume bench. In VR use Workspace to position the exhibit; never claim the camera is being automatically moved.
5. **Three configurations (~40s).** Switch Turbojet (new model Off): core compressor/turbine share one logical shaft. Switch Turboprop: gas generator and power turbine are distinct, with source 4:1 gearing to the propeller. Start if time permits. Switching releases previous resources, sound and history. These are illustrative logical bindings; the source continuous turbine drum remains an unresolved static support.

## Evidence and fallback

Desktop uses one inspector/action dock; immersive mode uses spatial controls. Bench actions share commands and state. Existing tours remain inspection lessons; entering one freezes operation. In-world View/sound, Experiment/trend and Workspace pages expose secondary controls. Diagnostics retains Record/Save test and Save metrics.

Fallback images: [all three live-bench captures and trend](ARGON_HANDOFF.md), plus nine separated views in screenshots/bench-presentation-v2/. Inspection/tour captures are in its inspection/ subfolder. Prior redesign and Blender evidence remain intact. Do not present a desktop preview as headset validation, a gas-colour band as a flame/casing temperature, or application FPS as simulated engine RPM.

Next gate: complete the [physical Quest checklist](../OPERATING_BENCH.md#known-limitations-and-exact-next-reviewable-task), including sound audition and >=30s actual device recordings per engine. No native APK, calibrated performance, CFD, quizzes, AI narration/chat or multiplayer is delivered.
