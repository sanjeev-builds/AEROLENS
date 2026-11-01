# AeroLens Three-Minute Deadline Demonstration Script

> **Verification & Scope Status (`cad8e41`):**
> - **Desktop WebGL & Controls:** **VERIFIED** across `Turbofan`, `Turbojet`, and `Turboprop` in isolated headless Edge checks ([2026-11-01-webxr-desktop.json](../evidence/2026-11-01-webxr-desktop.json)) and 13 Node runtime/XR-mock tests.
> - **Physical Meta Quest 3 Session:** **PENDING.** Do not present the headset segment as physically verified until the 4-step Quest checklist below is completed and actual `.local/webxr-measurements/*.json` results are recorded.
> - **Feature Boundary:** This deadline build is a **local browser WebXR application** (not a native APK). Do **not** promise airflow streaklines, an automated station-walkthrough player, or a 1,835-piece inventory shelf; those upstream features are outside this deadline build.

---

## 1. Pre-Demo Launch & Pre-Flight Checklist

### Host Launch (Desktop & Headset Server)
From a standard PowerShell terminal at `C:\Users\Sanjeev\Desktop\AEROLENS`:

```powershell
npm.cmd --prefix apps/webxr run dev
```

Open **`http://localhost:5173/`**. Confirm the footer reads `Light runtime geometry · detailed source preserved` (**`Detail: light`** button state).

### Headset Connection & Pre-Presentation Checklist (Pending Physical Run)
If presenting with Meta Quest 3, connect the USB data cable, enable Developer Mode + USB debugging, and run in a second PowerShell terminal:

```powershell
.\tools\Connect-QuestWebXR.ps1 -OpenBrowser
```

Verify these items before going live (mark pass/fail only from actual hardware):
- [ ] **1. Loopback & Enter/Exit VR [PENDING]:** Open `http://localhost:5173/` in **Meta Quest Browser**, select **Enter VR**, confirm comfortable exhibit placement (~2.5 m ahead) and legible spatial panel text (~2.0 m ahead-right), then test **Exit VR** and re-entry.
- [ ] **2. Dual-Controller Ray Selection [PENDING]:** Confirm both left and right controller trigger rays highlight and select engine modules directly on the 3D model and activate buttons on the in-world panel.
- [ ] **3. All Controls Across All Three Engines [PENDING]:** Test `Turbofan` / `Turbojet` / `Turboprop` tabs, `Play` / `Pause`, `Cutaway` (confirming central `Shafts` visibility), `Separate` / `Reassemble`, `Next part`, `Reset`, and `Recenter` with no stale highlights or forced camera rotation.
- [ ] **4. In-VR Telemetry Recording (>= 30s per engine) [PENDING]:** In VR, trigger **`Record test`**, exercise each engine in `Detail: light` for at least 30 seconds (orbit/head movement, cutaway, separation), then trigger **`Save test`** to write `.local/webxr-measurements/*.json`.

---

## 2. Three-Minute Demonstration Sequence (0:00 – 3:00)

The exact same button labels and component explanations appear on the **desktop UI** (left sidebar + bottom control dock) and on the **in-world 3D spatial panel** in VR.

### Segment 1 — Exterior Turbofan Architecture & Module Selection (0:00 – 0:35)
- **Controls Used:** **`Turbofan`** tab → **`Reset`** → click the front fan blades or press **`Fan`** (sidebar) / **`Next part`** (panel), then **`Compressor`**.
- **Visual State:** Assembled `Turbofan` (`Assembled exterior`, `Motion paused`), matching [webxr-turbofan.png](screenshots/webxr-turbofan.png).
- **Spoken Narration (~80 words):**
  > "AeroLens is a spatial aircraft-engine learning studio built to help students inspect how gas-turbine propulsion systems fit together in three dimensions. We're starting with our generic high-bypass turbofan architecture, scaled to a comfortable 1.8-meter workbench exhibit rather than a manufacturer-specific replica. Whether we click directly on the engine on desktop or pull the controller trigger in WebXR, selecting **Fan** and then **Compressor** highlights the assembly in teal and brings up the exact same functional explanation on the spatial panel."

---

### Segment 2 — Longitudinal Core Cutaway & Illustrative Motion (0:35 – 1:25)
- **Controls Used:** **`Cutaway`** → select **`Compressor`**, **`Combustor`**, **`Turbine`**, and **`Shafts`** (via direct ray/click, sidebar buttons, or **`Next part`**) → **`Play`** → **`Pause`**.
- **Visual State:** Longitudinal cross-section slicing through both outer casings and internal core drums ([webxr-turbofan-cutaway.png](screenshots/webxr-turbofan-cutaway.png)), exposing the 9 compressor stages, combustor chamber and fuel injectors, 5 turbine stages, central concentric shafts, and rear exhaust cone. (The 240 misplaced combustor surface discs from the raw source are intentionally hidden for clean close-up inspection.)
- **Spoken Narration (~105 words):**
  > "When we toggle **Cutaway**, a longitudinal clipping plane slices through both the outer nacelle and the internal core housings so the entire gas path and central shaft are exposed. Stepping from **Compressor** to **Combustor**, **Turbine**, and **Shafts**, students can see how nine compressor rows feed the annular combustion chamber, and how five turbine rows extract work to drive the central shaft assembly. Toggling **Play** starts illustrative rotor motion across the stages while sliced open, and **Pause** freezes the phase for inspection. We explicitly note in the studio panel that rotor speeds and shaft couplings are illustrative for teaching rather than a mechanically coupled spool simulation."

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
   - Because desktop and VR share the exact same 3D scene, in-world panel, and 12 controls (`Turbofan`, `Turbojet`, `Turboprop`, `Play`/`Pause`, `Cutaway`, `Separate`/`Reassemble`, `Reset`, `Recenter`, `Next part`, `Detail: light`/`Detail: full`, `Record test`/`Save test`), execute the **exact 3-minute sequence above** using mouse orbit, scroll zoom, and click selection in desktop Edge/Chrome.
   - Note that the sidebar button **`Desktop preview · VR unavailable`** clearly communicates when running on a non-XR desktop browser without blocking any inspection control.
2. **Zero-Server Static Fallback — Verified Application Captures & Blender Evidence:**
   - If a live localhost server cannot be run on the presentation display, step through the four verified desktop application screenshots in `docs/submission/screenshots/`:
     1. [webxr-turbofan.png](screenshots/webxr-turbofan.png) (Segment 1 — Assembled Turbofan & spatial UI)
     2. [webxr-turbofan-cutaway.png](screenshots/webxr-turbofan-cutaway.png) (Segment 2 — Longitudinal core & shaft cutaway)
     3. [webxr-turbojet.png](screenshots/webxr-turbojet.png) & [webxr-turboprop.png](screenshots/webxr-turboprop.png) (Segment 4 — Multi-engine comparison)
   - Supplement with the preserved Blender 4.5.15 LTS candidate renders in `assets/blender/turbofan-source-free-v002/` (`assembled.png`, `interior-casing-hidden.png`, `combustor-closeup-casing-hidden.png`), keeping them clearly labeled as offline asset-production evidence rather than live WebXR captures.
