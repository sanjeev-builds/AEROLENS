# AeroLens Three-Minute Deadline Demonstration Script

> **Verification & Scope Status (visual/learning redesign; prior Argon work preserved in `8189e60`):**
> - **Desktop WebGL, Controls & Tours:** **VERIFIED** across all three engines ([final desktop journeys](../evidence/2026-11-01-redesign-final.json)) and 23 runtime/presentation/learning/XR-mock tests. [Current handoff](../WEBXR_REDESIGN.md).
> - **Physical Meta Quest 3 Session:** **PENDING.** Do not present the headset segment as physically verified until the 4-step Quest checklist below is completed and actual `.local/webxr-measurements/*.json` results are recorded.
> - **Feature Boundary:** This is a **local browser WebXR application** (not a native APK). Five-station manual tours are implemented; airflow streaklines, automatic narration and a 1,835-piece inventory shelf are excluded.

---

## 1. Pre-Demo Launch & Pre-Flight Checklist

### Host Launch (Desktop & Headset Server)
From a standard PowerShell terminal at `C:\Users\Sanjeev\Desktop\AEROLENS`:

```powershell
npm.cmd --prefix apps/webxr run dev
```

Open **`http://localhost:5173/`**. Use **`Detail: light`** in the bottom dock. Diagnostics contains recording, metric download, connection details and spatial preview; keep preview off for normal desktop presentation.

### Headset Connection & Pre-Presentation Checklist (Pending Physical Run)
If presenting with Meta Quest 3, connect the USB data cable, enable Developer Mode + USB debugging, and run in a second PowerShell terminal:

```powershell
.\tools\Connect-QuestWebXR.ps1 -OpenBrowser
```

Verify these items before going live (mark pass/fail only from actual hardware):
- [ ] **1. Loopback & Enter/Exit VR [PENDING]:** Open `http://localhost:5173/` in **Meta Quest Browser**, select **Enter VR**, confirm comfortable exhibit placement (~2.5 m ahead) and legible spatial panel text (~2.0 m ahead-right), then test **Exit VR** and re-entry.
- [ ] **2. Dual-Controller Ray Selection [PENDING]:** Confirm both left and right controller trigger rays highlight and select engine modules directly on the 3D model and activate buttons on the in-world panel.
- [ ] **3. All Controls and Tours Across All Three Engines [PENDING]:** Check all five manual stations, Previous/Next boundaries, Exit restoration, switching/reset during a tour, selection, Play/Pause, Cutaway, separation/reassembly, detail and recenter. Verify no stale highlights, hidden controls or forced camera movement.
- [ ] **4. In-VR Telemetry Recording (>= 30s per engine) [PENDING]:** Open spatial **Diagnostics**, trigger **Record test**, exercise every engine in light detail for >=30 seconds, then **Save test** and **Back to engine**. Retrieve `.local/webxr-measurements/*.json` and record device/browser/refresh rate plus comfort/stutter observations.

---

## 2. Three-Minute Demonstration Sequence (0:00 – 3:00)

Desktop uses one right inspector and bottom dock; immersive VR uses the spatial panel. Shared commands and lesson data keep explanations and actions consistent, without showing both interfaces in normal desktop use.

### Segment 1 — Exterior Turbofan Architecture & Module Selection (0:00 – 0:35)
- **Controls Used:** **`Turbofan`** tab → **`Reset`** → click the front fan blades or press **`Fan`** (sidebar) / **`Next part`** (panel), then **`Compressor`**.
- **Visual State:** Assembled `Turbofan` (`Assembled exterior`, `Motion paused`), matching [webxr-turbofan.png](screenshots/webxr-turbofan.png).
- **Spoken Narration (~80 words):**
  > "AeroLens is a spatial aircraft-engine learning studio built to help students inspect how gas-turbine propulsion systems fit together in three dimensions. We're starting with our generic high-bypass turbofan architecture, scaled to a comfortable 1.8-meter workbench exhibit rather than a manufacturer-specific replica. Whether we click directly on the engine on desktop or pull the controller trigger in WebXR, selecting **Fan** and then **Compressor** highlights the assembly in teal and brings up the exact same functional explanation on the spatial panel."

---

### Segment 2 — Guided Working Principle & Longitudinal Cutaway (0:35 – 1:25)
- **Controls Used:** **Start guided tour** → **Next station** through Compression, Combustion, Turbines/shafts and Exhaust → briefly **Previous** → **Exit tour**. Play/Pause remains available; do not claim automatic narration or airflow animation.
- **Visual State:** Longitudinal cross-section slicing through both outer casings and internal core drums ([webxr-turbofan-cutaway.png](screenshots/webxr-turbofan-cutaway.png)), exposing the 9 compressor stages, combustor chamber and fuel injectors, 5 turbine stages, central concentric shafts, and rear exhaust cone. (The 240 misplaced combustor surface discs from the raw source are intentionally hidden for clean close-up inspection.)
- **Spoken Narration (~105 words):**
  > "The guided tour follows the working principle in five manual steps. Each station highlights related modules and explains the next relationship. Internal stations deliberately apply the longitudinal cutaway so we can see the core and shaft. Turbine work feeds upstream machinery in principle; these shafts and speeds are illustrative rather than mechanically validated spools. Previous and Next keep us in control, without moving the camera. Exit restores our prior display and selection."

---

### Segment 3 — Seven-Module Separation, Reassembly & Reset (1:25 – 2:10)
- **Controls Used:** **`Separate`** (button label changes to **`Reassemble`**) → select an individual separated module (e.g., **`Combustor`** or **`Turbine`**) → **`Reassemble`** → **`Reset`**.
- **Visual State:** The seven functional modules (`Fan`, `Compressor`, `Combustor`, `Turbine`, `Exhaust`, `Casing`, `Shafts`) animate smoothly apart along axial and vertical offsets, then return to their exact rest transforms.
- **Spoken Narration (~80 words):**
  > "Pressing **Separate** moves all seven functional modules apart—spreading the fan, compressor, combustor, turbine, and exhaust along the centerline while lifting the casing and lowering the shaft group so students can inspect clearances and interfaces. Every module remains individually selectable while separated. Clicking **Reassemble** smoothly animates the assemblies back together, and **Reset** clears our selection, stops motion, exits cutaway, and restores the exact rest pose."

---

### Segment 4 — Multi-Engine Architecture Comparison: Turbojet & Turboprop (2:10 – 3:00)
- **Controls Used:** **`Turbojet`** tab → select **`Inlet`** or **`Cutaway`** briefly → **`Turboprop`** tab → select **`Propeller`** → **`Play`** → **`Pause`** → **`Reset`**.
- **Visual State:** Transitions cleanly to the single-spool axial `Turbojet` ([webxr-turbojet.png](screenshots/webxr-turbojet.png)) and then the geared `Turboprop` ([webxr-turboprop.png](screenshots/webxr-turboprop.png)), disposing the previous engine's GPU resources on each switch.
- **Spoken Narration (~100 words):**
  > "Because AeroLens manages one active engine at a time and releases unused GPU buffers on every switch, we can compare three propulsion architectures in the same studio. Switching to **Turbojet** removes the bypass fan and routes all intake air through the **Inlet** and core to produce direct exhaust thrust. Switching to **Turboprop** adds a power-turbine drive, reduction gearbox, and five-blade **Propeller** at the front with twin side exhaust ducts at the rear. This three-engine WebXR build is fully verified on desktop today, alongside our audited Blender 4.5 LTS turbofan candidate master, with physical Quest 3 telemetry recording ready for device sign-off."

---

## 3. Fallback Sequence (If Headset Session Is Unavailable)

1. **Primary Live Fallback — Desktop Browser (`http://localhost:5173/`):**
   - Use the same inspection and tour commands through the desktop inspector/dock with orbit, zoom and click selection. The spatial panel stays hidden unless its developer preview is explicitly enabled.
   - The header reports **VR unavailable** while desktop exploration remains available. Diagnostics retains connection details and recording.
2. **Zero-Server Static Fallback — Verified Application Captures & Blender Evidence:**
   - Current application captures are in `docs/submission/screenshots/redesign-v1/`, including `guided-tour.png`, `component.png`, all three engines and cutaway. Spatial preview images are not evidence of physical VR operation. Earlier four captures below remain evidence of `cad8e41`:
     1. [webxr-turbofan.png](screenshots/webxr-turbofan.png) (Segment 1 — Assembled Turbofan & spatial UI)
     2. [webxr-turbofan-cutaway.png](screenshots/webxr-turbofan-cutaway.png) (Segment 2 — Longitudinal core & shaft cutaway)
     3. [webxr-turbojet.png](screenshots/webxr-turbojet.png) & [webxr-turboprop.png](screenshots/webxr-turboprop.png) (Segment 4 — Multi-engine comparison)
   - Supplement with the preserved Blender 4.5.15 LTS candidate renders in `assets/blender/turbofan-source-free-v002/` (`assembled.png`, `interior-casing-hidden.png`, `combustor-closeup-casing-hidden.png`), keeping them clearly labeled as offline asset-production evidence rather than live WebXR captures.
