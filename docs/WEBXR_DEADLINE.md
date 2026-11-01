# AeroLens deadline WebXR build - 2026-11-01

**Historical first-build handoff (`cad8e41`).** The connection method remains applicable. For the current redesigned layouts, manual guided tours, relocated Diagnostics controls, final evidence and Quest retest checklist, use [WEBXR_REDESIGN.md](WEBXR_REDESIGN.md). Earlier feature exclusions and screenshots below describe that preserved checkpoint.

All three engines and required controls are implemented and desktop verified. **Physical Quest acceptance and performance remain pending.** This is a local browser/WebXR application, not an installed native application or APK. Nothing has been published or pushed.

## Run the finished build

In PowerShell from `C:\Users\Sanjeev\Desktop\AEROLENS`:

```powershell
npm.cmd --prefix apps/webxr run dev
```

Open `http://localhost:5173/`. Keep the terminal running. Stop with Ctrl+C; repeat after edits. No dependency installation is needed in this existing workspace. Node 24 and the pinned upstream Three.js installation are reused. Port 5173 must be free; stop an older AeroLens terminal before starting another. The default server binds only to `127.0.0.1`.

For a separate production build/preview:

```powershell
npm.cmd --prefix apps/webxr run build
npm.cmd --prefix apps/webxr start
```

The first command produces `apps/webxr/dist/`, including local Three.js modules, MIT licenses and `build-manifest.json`. The preview serves this packaged directory only, rather than the repository. No network models, fonts, controller profiles or CDN dependencies are fetched by the application.

## Quest connection, when physical testing begins

1. Connect Quest by a USB data cable. Enable Developer Mode and approve USB debugging for this computer in the headset.
2. Leave the server above running. In a second PowerShell terminal at the repository root:

   ```powershell
   .\tools\Connect-QuestWebXR.ps1 -OpenBrowser
   ```

3. Use **Meta Quest Browser** and the exact URL **`http://localhost:5173/`**. Select **Enter VR** and allow the immersive session. The helper's `-OpenBrowser` uses the device's URL handler; select Meta Quest Browser explicitly if another handler opens.
4. Keep the cable connected. After reconnecting/restarting the device, rerun the helper. Multiple connected devices require `-Serial <QuestSerial>`. The helper reports unauthorized/offline/no-device states instead of guessing.

The helper uses the existing `.local/android-tools/platform-tools/adb.exe`, or `adb.exe` on PATH; a custom executable can be passed with `-AdbPath`. Official Platform Tools: [Android download](https://developer.android.com/tools/releases/platform-tools). Its operation is `adb -s <serial> reverse tcp:5173 tcp:5173`, followed by `reverse --list`. [Android documents reverse forwarding to a local development server](https://developer.android.com/develop/ui/views/layout/webapps/access-local-server); the [W3C secure-context algorithm](https://www.w3.org/TR/secure-contexts/#is-origin-trustworthy) treats loopback and qualifying localhost origins as potentially trustworthy. This route does not require an HTTPS certificate exception or an insecure-origin browser flag. Do not substitute a LAN HTTP address.

If VR entry is unavailable, **Connection details** shows the exact URL, secure-context flag, WebXR capability result, user agent and runtime state. Desktop unsupported VR is expected and remains usable. Permission/session errors appear visibly; no successful headset entry has yet been established. This connection method is prepared, not physically confirmed for the final build.

## Controls

Both controller triggers cast rays onto engine surfaces and the in-world panel. Each engine exposes seven selectable modules. Picking a visible part highlights its module and shows the same explanation in VR and the desktop sidebar. Hidden clipped surfaces are excluded from selection. **Next part** cycles modules when direct picking is awkward.

| Control | Behaviour |
| --- | --- |
| Turbofan / Turbojet / Turboprop | Replace the current engine; clear selection; assembled, paused state |
| Play / Pause | Illustrative rotor/propeller motion; pause freezes phase |
| Cutaway | Longitudinal clipping through all engine materials, including internal drums/liners |
| Separate / Reassemble | Animate the seven functional modules apart/back; no per-fastener physics |
| Reset | Clear selection, stop motion, restore exact assembled rest transforms, disable cutaway, recenter |
| Recenter | Place the exhibit ahead of the current horizontal view; preserve tracked camera pose |
| Detail: light / full | Rebuild using reduced runtime settings / detailed source geometry; resets inspection state |
| Record test / Save test | Start/finish a local metrics recording, also operable in VR |
| Exit VR | End the immersive session from the in-world panel; desktop Enter VR also becomes Exit VR |

Desktop also supports drag to orbit, scroll to zoom, click to select and **Save metrics** to download JSON. The panel is a physical 1.0 x 1.25 m mesh with a 1024 x 1280 canvas texture and high-contrast text. The engine is placed about 2.5 m ahead, the panel about 2 m ahead/right, and exhibit height is relative to the actual floor/eye pose. Initial/recenter comfort must still be checked on Quest.

XR uses `renderer.xr`, the tracked XR camera and `setAnimationLoop`; it negotiates local-floor space with a local-space fallback. Two controller rays and cursors remain usable without desktop HTML. Reset/recenter moves the exhibit, not the headset. Framebuffer scale is 0.85 with requested foveation 1; a 72 Hz request is attempted only when the session advertises support. These are settings, not measured performance guarantees.

## Engine source, scale and shading

The runtime is **procedural Three.js r180, not `turbofan.glb`**. The turbofan uses the unchanged `asset-pipeline/src/builders/turbofan.mjs`. Turbojet/turboprop reuse pinned upstream helpers extracted into `apps/webxr/src/engines/`; their detailed position/normal/index arrays, mesh counts and world transforms match the untouched upstream fixture in tests. The source pin is `a1d52be81b5e9ea125df337a3b30039ff996edc8`.

The Blender source-free normal correction does not participate in this rendering path. Light blade geometry samples existing source positions and normals; primitive normals come from their constructors. The tests check finite, unit-length runtime normals across all three engines. All three live WebGL screenshots and the cutaway were visually inspected for framing, contrast, visible internals and gross shading defects; that review is not a comprehensive engineering or headset shading approval.

Each model is uniformly scaled to at most 1.8 m long and 1.35 m high. Current scale factors are turbofan `0.19715224`, turbojet `0.20571429`, turboprop `0.18873924`. These are exhibit dimensions, not calibrated commercial-engine measurements.

| Engine | Source logical triangles | Light visible triangles | Light engine draw objects |
| --- | ---: | ---: | ---: |
| Turbofan | 1,732,128 | 477,104 | 140 |
| Turbojet | 1,677,336 | 458,376 | 129 |
| Turboprop | 1,709,800 | 491,704 | 236 |

Counts include instance multiplicity. Reference counts include 240 decorative discs; light visible counts exclude them. Scene rendering adds platform/floor/panel draws. XR stereo rendering can change submitted draw/triangle counts. One engine is attached at a time; old resources are disposed before a replacement is built. Repeated engine and quality switching pass desktop GPU-resource checks. Detailed source geometry remains intact and can be selected using **Detail: full**; default **light** is the deadline setting.

## Argon review incorporated

The actual procedural builder reproduces the 240 constant-radius combustor discs: radial offsets range from `-0.02060005` to `+0.03260001` source units against the taper. They are hidden in the deadline runtime, including reference display, not repositioned or deleted in the source. This simplification also applies to turbojet/turboprop's reused liner. These were never physical holes.

Longitudinal cutaway slices internal housings as well as casing. Runtime ray tests expose the shaft on all engines and a turbofan fuel injector, and the cutaway screenshot visibly shows the shaft/core. It is an uncapped clipping view, not a watertight CAD section. Cosmetic pipe ends, unsupported-looking rings and sparse axial lathe profiles remain deferred. The original GLB, Blender candidate, raw strict audit and diagnostic evidence were hash checked for preservation; no asset-audit rerun was needed.

## Verification and evidence

- **13 runtime/transport/XR-mock tests passed**: all engines, detailed upstream comparison, normals, module state/restoration, disposal, cutaway ray semantics, markings, recenter, static packaging, unsupported states, session cleanup and fallback.
- **7 asset-pipeline tests passed**; the untouched upstream `test:engines` suite passed for all seven upstream architectures. Upstream-only inventory, flow and walkthrough features are not implied to exist in this WebXR build.
- **Isolated headless Edge desktop checks passed** for all three engines, desktop and real panel-mesh ray controls, repeated switching/resource release, classified local measurement saving and a synthetic denied-XR error. No complete 6DOF immersive emulator was available; capability/session mocks are narrower than immersive-device validation.
- **Production build passed** using the existing pinned installation. Current desktop evidence: [machine-readable report](evidence/2026-11-01-webxr-desktop.json).
- Reviewed screenshots: [turbofan](submission/screenshots/webxr-turbofan.png), [turbojet](submission/screenshots/webxr-turbojet.png), [turboprop](submission/screenshots/webxr-turboprop.png), [longitudinal cutaway](submission/screenshots/webxr-turbofan-cutaway.png).

Reproduction commands are in [the application README](../apps/webxr/README.md). The desktop report records browser version, capabilities, geometry, scale, frame intervals, submit time and renderer memory. Reported desktop fps is not Quest performance. Frame intervals exclude pauses longer than 500 ms; build time is measured separately. The metrics are application observations, not GPU timing or a certified dropped-frame measurement.

## Physical acceptance and performance - pending

When ready for Quest testing:

1. Enter/exit VR twice. Check comfortable exhibit placement, legible panel text, both controller rays and trigger selection. Turn, recenter and reset; confirm no forced camera motion or stale state.
2. On all three engines, select modules, play/pause, cut away, separate/reassemble and switch engines. Confirm shaft visibility, stable controls and no stale highlights/ghost engines.
3. In VR choose **Record test**, exercise each engine in light detail for at least 30 seconds including moving around/cutaway/separation, then choose **Save test**. Record Quest model, browser/OS version, visible comfort/stutter observations and duration separately. Repeat longer if thermal stability matters.
4. Retrieve `.local/webxr-measurements/*.json`. Compare fps and p95 frame intervals with the actual session refresh rate, and note stalls during switching. At 72 Hz one frame is about 13.9 ms. A stable desktop result is insufficient; record physical pass/fail explicitly before submission.

Known limitations: physical entry/controllers/readability/reset comfort and thermal performance are unverified; reference detail is heavy; clipped sections have open edges; seven-module separation is schematic; rotor speeds and shaft coupling are illustrative, not mechanically validated. There is no airflow overlay, guided station player, individual-piece inventory, hand tracking, native APK or Unity application. Existing pipe/ring/lathe cosmetics persist. The app remains private and cable-dependent on this workstation.

**Exact next reviewable task:** run the four-step physical Quest acceptance above on this completed three-engine build and attach the recorded metrics plus observed pass/fail to Argon's submission handoff.
