# AeroLens WebXR deadline build

Local browser application with turbofan, turbojet and turboprop. This is a WebXR implementation, not a native application or APK. Physical Quest acceptance is pending.

The current redesign adds one desktop inspector/action dock, bounds-based framing and five-station manual tours for every engine. The spatial panel appears in immersive VR or an explicitly labelled Diagnostics preview. [Current UI, tours, performance evidence and Quest retest checklist](../../docs/WEBXR_REDESIGN.md).

From `C:\Users\Sanjeev\Desktop\AEROLENS`:

```powershell
npm.cmd --prefix apps/webxr run dev
```

Open `http://localhost:5173/`. Node 24 and the existing pinned `upstream/mechanica/node_modules` are required; no new installation is needed in this workspace. `dev` builds the static application and serves it on loopback. After source changes, stop with Ctrl+C and run again. No public hosting is used.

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
```

The last command launches installed Edge headlessly with an isolated test profile. It writes `docs/submission/screenshots/redesign-v1/` and `docs/evidence/2026-11-01-redesign-final.json`. The earlier desktop report/screenshots stay intact. It does not use personal browser tabs and does not validate a physical headset. XR lifecycle and presentation tests use mocks/state simulation; no complete immersive-device emulator is installed. `npm.cmd --prefix apps/webxr run test:performance` performs a desktop-only sample. Preservation/package verification for this redesign is `node tools/Verify-WebXRRedesign.mjs`; the earlier checkpoint verifier intentionally writes the historical checkpoint report and should not be used to record this redesign.

Detailed operation, USB connection, measured geometry and limitations: [deadline handoff](../../docs/WEBXR_DEADLINE.md). Submission copy: [Argon handoff](../../docs/submission/ARGON_HANDOFF.md).

## Source and resource ownership

`runtime.mjs` reuses the unchanged turbofan builder in `asset-pipeline/`. The generated `src/engines/` modules are derived from the pinned MIT Mechanica gas-engine helpers and shaft/propeller builder; their detailed geometry is checked against the independent upstream fixture. `scripts/extract-engines.mjs` regenerates these modules using the already installed TypeScript compiler. Runtime and build do not depend on React, Blender, GLB loading, or the generated test fixture.

Only one engine is attached at a time. Switching disposes old meshes/materials before creating the replacement, clears selection and restores assembled/paused state. Quality switching also rebuilds the current engine. The detailed builders, original export and Blender masters remain separate from the lighter runtime settings.
