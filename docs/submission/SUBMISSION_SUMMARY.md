# AeroLens submission summary - operating learning studio

AeroLens is a local Three.js/WebXR educational aircraft-engine explorer and simplified virtual test bench for turbofan, turbojet and turboprop. Desktop checks pass; **physical Quest acceptance remains pending**. It is not a native APK or Unity application. [Current launch, evidence, controls and device gate](ARGON_HANDOFF.md).

## Implemented scope

One active procedural engine, component selection/explanations, five manual guided stations per engine, longitudinal cutaway, bounds-separated functional modules with dedicated casing/shaft lanes, exact reassembly/reset, recenter and explicit workspace positioning. Desktop has one inspector/action dock; immersive layouts use a spatial panel with shared commands. Diagnostics, attribution, error/unsupported/loading states remain available.

Test Bench adds Off/Starting/Idle/Running/Shutting down, start/stop/pause, commanded throttle with transient actual shaft speeds, approximate station gas temperatures/absolute pressure and estimated air/fuel flow. A separate wall-lag estimate is clearly labelled. TF HP/LP, TJ common core, and TP gas-generator/power turbine/4:1 geared propeller use logical shaft bindings. Exploded inspection freezes operation; reassembly requires explicit resumption.

Directional core/bypass arrows and internal cut-plane gas bands derive from the same state as instruments and animation. They show schematic core/bypass paths and source turboprop twin exhaust routes, not CFD. Original WebAudio synthesis follows shaft/fuel state with user-action initialization and lifecycle cleanup; audible review is pending. Separate visual speed does not alter physical-model readings/time. A bounded idle-high-idle experiment/trend explains response lag.

## Scientific and source boundary

[OPERATING_MODEL.md](../OPERATING_MODEL.md) records primary NASA Glenn compressor/burner/turbine and EngineSim references, equations, units and all assumed constants. Fixed-step first-order dynamics plus quasi-steady constant-property Brayton relations illustrate connected behaviour; no calibrated maps, torque/inertia solver, thrust/nozzle/altitude, surge, certified consumption or commercial-engine specifications are provided. Estimated flow/fuel values are not performance comparisons. Gas outlet and estimated wall temperatures are distinct; no local dilution/cooling jets are solved.

The renderer uses procedural Three.js r180, not the separately validated GLB/Blender candidate. Detailed builder geometry/normals, upstream reference, original assets, attribution, strict audits, candidate and diagnostic evidence are preserved. Misplaced decorative liner markings stay hidden. Continuous multi-spool drum/shaft packaging, cutaway caps and tube/ring cosmetics remain limitations.

Mechanica by Pouyan Jahangiri/PouyanJay, pin a1d52be81b5e9ea125df337a3b30039ff996edc8, MIT; Three.js r180 MIT. Original licenses remain in third-party/ and the production package. Flow seeding adapts the upstream deterministic idea; synthesis uses no audio samples. [Notices](../../third-party/NOTICE.md).

## Verified and pending

- 39 application tests and the 33-file production build pass. Seven pipeline tests and the upstream engine suite remain preserved from the unchanged-source 1ec8fe0 milestone.
- Three-engine desktop operating and inspection/tour browser journeys pass. Real-RAF turbofan startup, labelled synthetic model-time tests, mocked XR presentation and muted AudioContext graph checks are distinguished in the reports.
- Separation: every pair of seven modules passes measured clearance, eight cycles per engine show no drift, and three views per engine are captured.
- Matched desktop before/after: Edge 1600x1000 DPR1 light cutaway, sound off, 3s warm-up + 5s actual RAF. Before operating ~59.9FPS all; after fan59.9, jet57.9, prop59.7; p95 stays16.8ms. After jet max50.1ms/nine gaps >25ms, prop33.2ms/one gap. Draws unchanged; tail variability retained, no sustained-performance or Quest conclusion.
- [Preservation/package](../evidence/2026-11-02-bench-presentation.json), [operating journeys](../evidence/2026-11-02-bench-presentation-desktop.json), [inspection/tours](../evidence/2026-11-02-presentation-inspection-final.json), [multi-angle separation](../evidence/2026-11-02-presentation-separation.json), [raw performance](../evidence/2026-11-02-bench-presentation-performance-after.json).

No known blocking desktop defect remains in checked journeys. Physical immersive entry/exit, controller sliders/buttons, text/effect readability, comfort, audible sound/lifecycle and sustained performance are pending. Next reviewable task is the final physical Quest checklist with >=30s per-engine recordings and explicit observations. No publication or remote push.
