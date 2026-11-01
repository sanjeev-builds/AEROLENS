# AeroLens submission summary - deadline build

## Purpose

AeroLens is an aircraft-engine learning studio for students and instructors who need to understand three-dimensional relationships between the inlet, compressor, combustor, turbine, shafts and exhaust. A spatial exhibit, component explanations and reversible module separation make those relationships easier to inspect than a fixed diagram.

The models represent generic educational turbofan, turbojet and turboprop architectures. They are not calibrated replicas of a named manufacturer's engine. Material labels, rotor speeds and mechanical connections support conceptual explanations rather than engineering certification or CFD.

## Delivered application

The deadline application is **local WebXR in a browser**, with matching desktop operation. It is **not an installed native application or APK**. A native APK requirement remains unconfirmed and the future Unity/C#/OpenXR application has not started.

Implemented in `apps/webxr/`:

- Three-engine switching, with one engine active and unused geometry/materials disposed.
- Consistent seven-module selection, highlights and explanations.
- Illustrative play/pause, longitudinal cutaway through internal housings, and module separation/reassembly.
- Reset and recenter, matching desktop/in-world controls, two controller rays and immersive entry/exit lifecycle.
- Clear loading, unsupported-VR and error states; local performance sampling and in-world recording controls.
- Restrained aerospace-studio lighting, metallic material contrast and high-contrast spatial text.

This implementation uses Three.js r180 ES modules and the Browser WebXR API, served by a small Node HTTP server. It reuses the installed pinned dependencies; React/Vite/vinext are not required by this deadline application. Source is procedural: the existing extracted turbofan builder plus pinned Mechanica gas/shaft builders for turbojet/turboprop. The exported GLB and Blender candidate are preserved for later production and are not loaded by the deadline runtime.

The exhibit is uniformly scaled to <=1.8 m long and <=1.35 m high. Light runtime geometry is separate from the retained detailed source. The 240 misplaced decorative liner discs are hidden after reproducing their placement error in the actual runtime. A true longitudinal clip exposes the shaft and core; pipe-end, ring and lathe-profile cosmetics remain deferred.

## Verification boundaries

| Environment | Result |
| --- | --- |
| New runtime/transport/XR-mock checks | 13 tests passed: all engines, geometry/source comparisons, normals, selection/state/restoration, disposal, clipping, recenter, server and XR lifecycle/error handling |
| Existing asset pipeline | Seven tests passed; original exported asset preservation verified |
| Untouched upstream engine suite | Passed; upstream inventory/walkthrough/airflow features are separate from the deadline app |
| Production application build | Passed with the existing pinned dependency installation |
| Isolated headless Edge / desktop WebGL | Six scenario groups passed, covering all engines, real panel-mesh ray actions, resource release, local measurement saving and synthetic denied-session UI |
| Physical Quest / Meta Quest Browser | **Pending**: final-build entry/exit, controller operation, legibility, comfort and sustained performance |
| Earlier Blender 4.5.15 candidate | Automated audit and save/reopen passed at the preserved checkpoint; visual review documented separately with known defects |

XR tests use capability/session mocks, not full immersive-device emulation. Desktop frame rates, triangle counts and Blender renders do not establish Quest performance. Earlier feedback confirmed page opening but reported unavailable/failed VR entry; the final build still needs a physical acceptance session.

Evidence: [desktop test report](../evidence/2026-11-01-webxr-desktop.json), [turbofan](screenshots/webxr-turbofan.png), [turbojet](screenshots/webxr-turbojet.png), [turboprop](screenshots/webxr-turboprop.png), [cutaway](screenshots/webxr-turbofan-cutaway.png). These images capture the actual desktop application. [Argon's asset visual review](VISUAL_REVIEW.md) remains distinct from runtime/headset acceptance.

## Preserved asset-production foundation

The separate Node turbofan exporter provides deterministic semantic IDs, a component manifest, shared geometry and a GLB. It retains 1,835 independent pieces plus 240 attached decorative markings. The prior Blender investigation established effective-emission checks and a versioned source-free normal-storage correction for 20 imported mesh datablocks. Its candidate master, strict baseline audit and diagnostic scene/views remain unchanged. See [project status](../PROJECT_STATUS.md) and [normal investigation](../BLENDER_NORMAL_INVESTIGATION.md).

That Blender normal correction is not automatically applied to the procedural application. Runtime blade derivatives retain sampled source normals, constructor-generated primitive normals are tested independently, and actual desktop WebGL captures were reviewed for gross shading issues. Neither path certifies a mechanically accurate commercial engine.

## Launch and remaining work

From `C:\Users\Sanjeev\Desktop\AEROLENS`, run `npm.cmd --prefix apps/webxr run dev`, then open `http://localhost:5173/`. For Quest, use the USB connection helper and the same localhost URL in Meta Quest Browser. Exact instructions: [Argon handoff](ARGON_HANDOFF.md) and [runtime handoff](../WEBXR_DEADLINE.md). No external publication or remote push has occurred.

The next task is physical acceptance on the completed build: entry/exit, both controller rays, text and placement comfort, all three engines and controls, and >=30 seconds of in-VR measurements per engine saved locally with device/browser details. Quest performance and APK delivery remain unestablished. There is no airflow overlay, guided station player, individual-piece inventory, hand tracking or per-fastener physics in this deadline scope.

## Attribution

Engine code/derived geometry comes from [Mechanica by PouyanJay](https://github.com/PouyanJay/mechanica), pinned to `a1d52be81b5e9ea125df337a3b30039ff996edc8`, under MIT. AeroLens adds the separated asset pipeline, Blender audits and candidate workflow, and this local three-engine WebXR implementation. Unmodified Mechanica and Three.js MIT licenses are included in production output. See [third-party notices](../../third-party/NOTICE.md).

Earlier submission drafts are preserved at `.local/backups/Argon-drafts-before-WebXR-handoff-20261101.zip`.
