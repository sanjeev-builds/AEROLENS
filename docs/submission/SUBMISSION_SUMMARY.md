# AeroLens submission summary - operating learning studio

AeroLens is a local Three.js/WebXR educational aircraft-engine explorer and simplified virtual test bench for turbofan, turbojet and turboprop. Desktop checks pass; **physical Quest acceptance remains pending**. It is not a native APK or Unity application. [Current launch, evidence, controls and device gate](ARGON_HANDOFF.md).

## Implemented scope

One active procedural engine, component selection/explanations, five manual guided stations per engine, longitudinal cutaway, bounds-separated functional modules with dedicated casing/shaft lanes, exact reassembly/reset, recenter and explicit workspace positioning. Desktop has one inspector/action dock; immersive layouts use a spatial panel with shared commands. Diagnostics, attribution, error/unsupported/loading states remain available.

Test Bench adds Off/Starting/Idle/Running/Shutting down, start/stop/pause, commanded throttle with transient actual shaft speeds, approximate station gas temperatures/absolute pressure and estimated air/fuel flow. A separate wall-lag estimate is clearly labelled. TF HP/LP, TJ common core, and TP gas-generator/power turbine/4:1 geared propeller use logical shaft bindings. Exploded inspection freezes operation; reassembly requires explicit resumption.

Airflow streaks and internal thermal rings derive from the same state as instruments and animation. They show schematic core/bypass paths and source turboprop twin exhaust routes, not CFD. Original WebAudio synthesis follows shaft/fuel state with user-action initialization and lifecycle cleanup; audible review is pending. Separate visual speed does not alter physical-model readings/time. A bounded idle-high-idle experiment/trend explains response lag.

## Scientific and source boundary

[OPERATING_MODEL.md](../OPERATING_MODEL.md) records primary NASA Glenn compressor/burner/turbine and EngineSim references, equations, units and all assumed constants. Fixed-step first-order dynamics plus quasi-steady constant-property Brayton relations illustrate connected behaviour; no calibrated maps, torque/inertia solver, thrust/nozzle/altitude, surge, certified consumption or commercial-engine specifications are provided. Estimated flow/fuel values are not performance comparisons. Gas outlet and estimated wall temperatures are distinct; no local dilution/cooling jets are solved.

The renderer uses procedural Three.js r180, not the separately validated GLB/Blender candidate. Detailed builder geometry/normals, upstream reference, original assets, attribution, strict audits, candidate and diagnostic evidence are preserved. Misplaced decorative liner markings stay hidden. Continuous multi-spool drum/shaft packaging, cutaway caps and tube/ring cosmetics remain limitations.

Mechanica by Pouyan Jahangiri/PouyanJay, pin a1d52be81b5e9ea125df337a3b30039ff996edc8, MIT; Three.js r180 MIT. Original licenses remain in third-party/ and the production package. Flow seeding adapts the upstream deterministic idea; synthesis uses no audio samples. [Notices](../../third-party/NOTICE.md).

## Verified and pending

- 36 Node tests, 7 original pipeline tests, upstream engine suite and 32-file production build pass.
- Three-engine desktop operating and inspection/tour browser journeys pass. Real-RAF turbofan startup, labelled synthetic model-time tests, mocked XR presentation and muted AudioContext graph checks are distinguished in the reports.
- Separation: every pair of seven modules passes measured clearance, eight cycles per engine show no drift, and three views per engine are captured.
- Matched desktop inspection/operating+flow/thermal: Edge 1600x1000 DPR1 light cutaway, sound off, 3s warm-up + 5s samples, all ~59.9FPS /16.8ms p95, two extra batched line draws. Not physical Quest performance or long-session evidence.
- [Preservation/package](../evidence/2026-11-01-operating-bench.json), [operating journeys](../evidence/2026-11-01-bench-desktop.json), [inspection/tours](../evidence/2026-11-01-operating-inspection-final.json), [multi-angle separation](../evidence/2026-11-01-separation-v2.json), [raw performance](../evidence/2026-11-01-bench-performance.json).

No known blocking desktop defect remains in checked journeys. Physical immersive entry/exit, controller sliders/buttons, text/effect readability, comfort, audible sound/lifecycle and sustained performance are pending. Next reviewable task is the final physical Quest checklist with >=30s per-engine recordings and explicit observations. No publication or remote push.
