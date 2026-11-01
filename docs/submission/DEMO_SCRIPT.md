# AeroLens three-minute deadline demonstration

Current implementation: local three-engine WebXR application, desktop verified. Physical Quest acceptance remains pending. [Exact launch, connection and controls](ARGON_HANDOFF.md). Earlier drafts describing upstream airflow, station walkthroughs and individual-piece inventory are preserved in `.local/backups/Argon-drafts-before-WebXR-handoff-20261101.zip`; those features are not in this deadline build.

## Prepare

Run `npm.cmd --prefix apps/webxr run dev` at the repository root and open `http://localhost:5173/`. Use **Detail: light**. For the later Quest session, follow the USB helper instructions in the handoff. Complete physical acceptance before advertising the live headset segment as verified. Desktop remains a complete fallback.

## 0:00-0:35 - architecture and purpose

Start with Turbofan and Reset. Orbit gently on desktop, or view the exhibit from a comfortable position after physical VR acceptance.

> AeroLens helps students understand propulsion as a set of connected spatial systems. This generic turbofan has a large front fan, a compressor, an annular combustor, turbine stages and an exhaust. The exhibit is scaled for inspection rather than presented as a calibrated commercial engine. We can select a module and read the same explanation on desktop or in the spatial panel.

Select Fan, then Compressor, by clicking a visible surface or using **Next part** in VR. Point out the module highlight and explanation.

## 0:35-1:25 - inside the core

Choose **Cutaway**, then select Compressor, Combustor, Turbine and Shafts. Keep a medium overview framing. The clip slices internal housings, not just casing. Use **Next part** if direct picking is difficult.

> The longitudinal cut reveals the core and central shaft. The compressor raises air pressure, combustion adds thermal energy, and the turbine extracts work before the remaining gas leaves through the exhaust. Shafts transmit torque upstream. These explanations teach the architecture; the model's coupling and speeds are illustrative rather than a mechanically reviewed engine design.

Choose **Play**, show motion briefly, then **Pause**. Do not refer to an airflow overlay; none is implemented. The 240 decorative liner discs are intentionally hidden because their source placement intersects or floats above the liner.

## 1:25-2:10 - modules and restoration

Choose **Separate**, allow the animation to finish, select a module, then choose **Reassemble**. Choose **Reset** to return to the assembled, unselected, paused exterior.

> Module separation opens space between the functional groups so their arrangement is easier to inspect. Reassembly restores the original positions. Reset also clears the selection, stops motion and restores the viewing setup. This deadline version separates seven modules; it does not spread every blade or fastener into an inventory.

## 2:10-3:00 - compare three architectures

Select Turbojet, then Turboprop. Briefly play the propeller and pause. Explain the changed inlet/fan/propeller module. End with Reset.

> A turbojet emphasizes the core's exhaust stream. A turboprop extracts shaft power through a reduction gearbox to turn a propeller. We can compare all three using the same controls and explanations. The current delivery runs in a browser with WebXR entry and spatial controls. Desktop verification is complete; physical Quest comfort and performance must be recorded separately. A preserved, independently audited Blender candidate supports later asset production.

If physical Quest tests have passed before the demonstration, replace only the pending-test sentence with the exact tested device, session result and measured observation. Do not invent a performance claim.

## Fallback and final checks

If headset entry, casting or comfort fails, continue the same controls on desktop; no alternate feature script is needed. For a no-server fallback, show `screenshots/webxr-turbofan.png`, `webxr-turbofan-cutaway.png`, `webxr-turbojet.png` and `webxr-turboprop.png`. These are actual application captures, not evidence of immersive operation. The distinct Blender renders are asset-production evidence and should retain that label.

Before presenting, check all three engine switches, cutaway and shaft visibility, selection/explanations, play/pause, separation/reassembly, reset and recenter. On Quest also check both triggers, panel legibility and enter/exit. Record at least 30 seconds per engine through **Record test / Save test** and attach `.local/webxr-measurements/*.json` with device/browser details. Preserve normal boundary/safety settings; no Guardian changes are required by this application.
