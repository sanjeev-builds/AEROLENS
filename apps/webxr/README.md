# AeroLens WebXR deadline build

Local browser application with turbofan, turbojet and turboprop. This is a WebXR implementation, not a native application or APK. Physical Quest acceptance is pending.

The current build retains one desktop inspector/action dock and five-station tours, and adds a connected educational **Test Bench** for all engines: transient throttle/spools, readings, schematic airflow/gas thermal, original synthesized sound and a bounded experiment/trend. Bounds-based separation uses dedicated casing/shaft lanes and freezes operation. The spatial panel appears in immersive VR or an explicitly labelled preview. [Current controls, equations, evidence and Quest checklist](../../docs/BENCH_PRESENTATION.md).

From `C:\Users\Sanjeev\Desktop\AEROLENS`:

```powershell
npm.cmd --prefix apps/webxr run dev
```

Open `http://localhost:5173/`. Node 24 and the existing pinned `upstream/mechanica/node_modules` are required; no new installation is needed in this workspace. `dev` builds the static application and serves it on loopback. After source changes, stop with Ctrl+C and run again; an older server also needs this restart to accept the larger bounded operating recordings. No public hosting is used.

Production commands:

```powershell
npm.cmd --prefix apps/webxr run build
npm.cmd --prefix apps/webxr start
```

Output: `apps/webxr/dist/`, with a hashed dependency inventory in `build-manifest.json`. Serve through HTTP; opening `index.html` as a file is unsupported.

Checks, in order (the untouched upstream suite prepares the independent geometry fixture):

```powershell
npm.cmd --prefix upstream/mechanica run test:engines
npm.cmd --prefix apps/webxr test
npm.cmd --prefix asset-pipeline test
# With the development/production server running, in a second terminal:
npm.cmd --prefix apps/webxr run test:browser
npm.cmd --prefix apps/webxr run test:bench
npm.cmd --prefix apps/webxr run test:separation
npm.cmd --prefix apps/webxr run test:performance
```

Browser commands launch installed Edge headlessly in isolated test profiles; run performance separately from other heavy checks. New captures go to `docs/submission/screenshots/bench-presentation-v2/`, with separate operating, inspection, separation and performance reports under `docs/evidence/2026-11-02-*`. Original reports/images remain intact. No personal tabs or physical headset are used. XR tests use mocks/state simulation; deterministic operating journeys label synthetic model-clock advances. Performance samples use actual RAF. Audio graph checks run muted and do not audition sound. Preservation/package verification is `node tools/Verify-BenchPresentation.mjs`; older milestone verifiers intentionally write historical reports and should not be used to record this build.

Detailed operation, USB connection, measured geometry and limitations: [deadline handoff](../../docs/WEBXR_DEADLINE.md). Submission copy: [Argon handoff](../../docs/submission/ARGON_HANDOFF.md).

## Source and resource ownership

`runtime.mjs` reuses the unchanged turbofan builder in `asset-pipeline/`. The generated `src/engines/` modules are derived from the pinned MIT Mechanica gas-engine helpers and shaft/propeller builder; their detailed geometry is checked against the independent upstream fixture. `scripts/extract-engines.mjs` regenerates these modules using the already installed TypeScript compiler. Runtime and build do not depend on React, Blender, GLB loading, or the generated test fixture.

Only one engine is attached at a time. Switching disposes old meshes/materials, operating effects and audio before creating the replacement, clears selection/tours/history and restores assembled inspection with the model Off. Quality switching also rebuilds the current engine. The detailed builders, original export and Blender masters remain separate from lighter runtime settings. [Model equations, hypothetical parameters and scientific limits](../../docs/OPERATING_MODEL.md).
