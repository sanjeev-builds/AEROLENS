# Argon submission handoff - finished WebXR deadline scope

**Desktop verified; physical Quest acceptance pending.** This is a local WebXR browser demonstration, not an installed native app or APK. APK requirement remains unconfirmed. Use this handoff over earlier draft feature claims.

Launch from `C:\Users\Sanjeev\Desktop\AEROLENS`:

```powershell
npm.cmd --prefix apps/webxr run dev
```

Production equivalent: `npm.cmd --prefix apps/webxr run build`, then `npm.cmd --prefix apps/webxr start`. Output: `apps/webxr/dist/`. Do not run both servers on the same port.

For the later headset session, connect the USB data cable, enable Developer Mode and approve USB debugging. In a second terminal run ` .\tools\Connect-QuestWebXR.ps1 -OpenBrowser`. Open **`http://localhost:5173/` in Meta Quest Browser**, then Enter VR. This uses USB reverse forwarding to the private loopback server. No public deployment, LAN HTTP substitute or certificate exception. Full instructions and troubleshooting: [deadline handoff](../WEBXR_DEADLINE.md).

Implemented in-headset controls: turbofan/turbojet/turboprop tabs; either controller's trigger ray selects a visible module or panel button; play/pause; longitudinal cutaway; separate/reassemble seven modules; reset; recenter; next component; light/full detail; record/save local metrics; exit VR. Desktop has matching controls and descriptions. Only one engine exists in the exhibit; switching clears inspection state and disposes unused geometry/materials.

Source: procedural Three.js r180 builders, **not the exported GLB or Blender candidate**. Turbofan reuses the existing asset-pipeline builder; turbojet/turboprop reuse pinned Mechanica gas/shaft builders. Uniform exhibit length <=1.8 m and height <=1.35 m; no calibrated commercial-engine claim. Light geometry preserves the detailed source. Original source assets and Blender evidence remain unchanged.

Argon review treatment: actual runtime placement confirms the 240 liner discs intersect/float, so they are hidden in the deadline configuration. Longitudinal clipping goes through internal housings, exposing the shaft and core, rather than merely hiding casing. Pipe-end/ring/lathe cosmetics are deferred. Blender's normal fix does not automatically apply to this procedural path; runtime normals and actual browser screenshots were checked separately.

Passed: 13 new runtime/transport/XR-mock tests, seven original pipeline tests, upstream engine suite, production build, and isolated headless Edge checks across all three engines including real in-world panel ray picking, state changes, resource disposal and local metric saving. [Desktop report](../evidence/2026-11-01-webxr-desktop.json). XR tests use mocks, not a complete immersive emulator. **No final-build physical Quest session or Quest performance measurement is completed.** Earlier page opening did not establish immersive entry.

Submission visuals from the actual application: [turbofan](screenshots/webxr-turbofan.png), [turbojet](screenshots/webxr-turbojet.png), [turboprop](screenshots/webxr-turboprop.png), [cutaway](screenshots/webxr-turbofan-cutaway.png). These are desktop captures. Retain the distinct Blender renders as asset-production evidence, with their original labels.

Suggested three-minute demonstration: exterior turbofan -> Cutaway -> select Compressor, Combustor, Turbine and Shafts -> Play/Pause -> Separate/Reassemble -> switch Turbojet then Turboprop -> Reset. Explain architecture and illustrative motion. Do not promise airflow streaks, a guided station player, arbitrary piece inventory or 1,835 independent physics objects; those upstream/draft capabilities are not in this deadline app.

Remaining limitations: physical entry/exit, dual-controller behaviour, panel readability, recenter comfort and sustained performance await Quest tests; open clipped section edges; schematic module offsets and shaft coupling; deferred pipe/ring/lathe cosmetics. No commercial engine matching, physics certification or native-package claim.

Final Quest checklist: (1) Enter/exit and comfort/readability; (2) both triggers and every essential control on all three engines; (3) switching/reset without stale state; (4) record >=30 seconds per engine in VR and save metrics locally. Files appear under `.local/webxr-measurements/`; attach device/browser details and physical observations. Desktop frame measurements cannot substitute for these results.
