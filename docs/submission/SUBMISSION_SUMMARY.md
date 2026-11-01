# AeroLens Submission Summary — Visual and Learning Redesign

**Current handoff:** [WEBXR_REDESIGN.md](../WEBXR_REDESIGN.md). The original deadline build `cad8e41` and Argon's subsequent edits (`8189e60`) are preserved. Current desktop/presentation/tour verification passes; physical Quest acceptance remains pending. [Final desktop report](../evidence/2026-11-01-redesign-final.json).

## 1. Problem Statement and Intended Audience

### Problem Statement
Understanding aircraft gas-turbine propulsion requires grasping three-dimensional coaxial relationships: how intake air divides between bypass and core ducts, how alternating compressor rotors and stators pressurize flow into an annular combustor, and how turbine stages extract shaft power to drive upstream machinery. Static 2D textbook cross-sections flatten these concentric structures into a single plane, while physical cutaways are fixed and inaccessible. Students and trainees need an interactive spatial studio where they can compare engine architectures, slice open internal housings, separate functional modules, and inspect each system's role in place.

### Intended Audience
- **Aerospace and mechanical engineering students** learning gas-turbine architectures (`Turbofan`, `Turbojet`, `Turboprop`) and Brayton-cycle component relationships.
- **Aviation maintenance and technical trainees** building spatial familiarity with multi-stage turbine layouts before physical shop work.
- **Propulsion instructors** conducting live classroom or headset demonstrations.

---

## 2. Educational Purpose and Architectural Scope

AeroLens provides a restrained, high-contrast 3D and WebXR propulsion learning studio where learners can:
1. **Compare three aircraft turbine architectures** (`Turbofan`, `Turbojet`, and `Turboprop`) within a consistent workbench exhibit (`<= 1.8 m` length, `<= 1.35 m` height).
2. **Inspect and highlight seven functional modules per engine** (`Fan` / `Inlet` / `Propeller`, `Compressor`, `Combustor`, `Turbine`, `Exhaust`, `Casing`, and `Shafts`) with synchronized explanations on desktop and on an in-world 3D spatial panel.
3. **Slice through outer casings and internal core drums** with a longitudinal cutaway plane to expose internal blade rows, fuel injectors, and central shafts.
4. **Separate and reassemble the seven functional modules** reversibly, and toggle illustrative rotor/propeller motion (`Play` / `Pause`).
5. **Follow five manual working-principle stations per engine**, with progress, Previous/Next, related highlights and restoration on Exit. Missing independently selectable intake/spool elements are explained rather than invented.

> **Educational Model Disclaimer:** All three engines represent **generic educational engine architectures**, not calibrated replicas of any specific commercial manufacturer's engine. Component proportions, material labels (e.g., *"Titanium-alloy reference"*, *"Nickel-superalloy reference"*), rotor speeds, and shaft descriptions support conceptual learning rather than engineering certification or CFD analysis.

---

## 3. Delivered Architecture and Technologies Actually Used

### Platform Distinction: Browser WebXR vs. Native APK / Unity
The redesigned deadline build (`apps/webxr/`, based on `cad8e41`) is a **local browser-based WebXR application** with shared desktop/spatial commands and distinct layouts. It is **not** a compiled Android APK or native Unity application (the future Unity/C#/OpenXR route under `apps/AeroLens/` has not started, and an APK requirement remains unconfirmed).

### Technical Stack (`apps/webxr/`)
- **Rendering & XR Runtime (`src/main.mjs`, `src/runtime.mjs`, `src/panel.mjs`, `src/xr-session.mjs`):**
  - Built directly on **Three.js `0.180.0`** ES modules (`WebGLRenderer`, `OrbitControls`, `RoomEnvironment`, ACES Filmic tone mapping) and the **Browser WebXR Device API** (`local-floor` reference space with `local` fallback, `0.85` framebuffer scale factor, foveation `1`, dual tracked controller rays/grips/cursors, and a `1.0 × 1.25 m` in-world UI panel rendered via a `1024 × 1280` `CanvasTexture`).
  - Served locally over loopback (`http://localhost:5173/`) by a lightweight Node.js (`24.19.0`) HTTP server with a `/api/measurements` endpoint for saving runtime telemetry to `.local/webxr-measurements/` and a zero-external-network production build (`apps/webxr/dist/`).
  - **Quest Transport (`tools/Connect-QuestWebXR.ps1`):** Uses `adb reverse tcp:5173 tcp:5173` over USB-C so Meta Quest Browser accesses `http://localhost:5173/` as a W3C secure context without public deployment, LAN HTTP workarounds, or self-signed certificate warnings.
- **Procedural Engine Builders & Light Runtime Derivative:**
  - **Source:** Uses procedural Three.js builders rather than loading `turbofan.glb` at runtime. `Turbofan` reuses `asset-pipeline/src/builders/turbofan.mjs`; `Turbojet` and `Turboprop` use `apps/webxr/src/engines/gas.mjs` and `mechanical-engines.mjs` extracted from pinned upstream Mechanica.
  - **Default `Detail: light` (`mobile`) vs. `Detail: full` (`reference`):** `lighten()` subsamples every second span/perimeter vertex and its exact authored normal on airfoils (`9 × 16` vs. `18 × 32`) and reduces lathe/torus/cylinder segments while preserving `Detail: full` for comparison:

The last column below is the preserved **historical `cad8e41` snapshot**, not a current performance comparison. The matched redesign comparison/repeat is in [the current handoff](../WEBXR_REDESIGN.md#source-and-performance-boundary); it does not establish a reliable FPS gain or Quest performance.

| Engine | Exhibit Scale Factor | Reference Logical Triangles | `Detail: light` Visible Triangles | `Detail: light` Engine Draw Objects | Historical `cad8e41` desktop snapshot |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **Turbofan** | `0.197152` | `1,732,128` | `477,104` | `140` | `54.4 fps` · `p95 16.8 ms` · `145` scene draws |
| **Turbojet** | `0.205714` | `1,677,336` | `458,376` | `129` | `56.6 fps` · `p95 16.8 ms` · `134` scene draws |
| **Turboprop** | `0.188739` | `1,709,800` | `491,704` | `236` | `47.9 fps` · `p95 16.8 ms` · `241` scene draws |

- **Visual Review Fixes Incorporated in Runtime:**
  1. **Misplaced combustor liner discs hidden:** Reproducing the procedural placement confirmed radial offsets of `-0.02060005` to `+0.03260001` source units against the tapered combustor liner; those 240 decorative discs are hidden in the deadline runtime (`o.visible = false`) while preserving source data.
  2. **True longitudinal cutaway through internal drums:** `Cutaway` applies a longitudinal clipping plane across all engine materials (`localClippingEnabled = true`), slicing internal compressor/combustor/turbine housings to expose the central `Shafts` and fuel injectors ([webxr-turbofan-cutaway.png](screenshots/webxr-turbofan-cutaway.png)) and filtering clipped surfaces out of ray picking.
- **Preserved Asset Pipeline & Blender 4.5.15 LTS Candidate (`asset-pipeline/`, `tools/`, `assets/`):**
  - The standalone Node turbofan GLB exporter (`turbofan.glb` + `turbofan.components.json` v0.1.0) and the passing Blender 4.5.15 LTS candidate (`AeroLens_TF01_EditableMaster_SourceFreeNormals_v001_CANDIDATE.blend` with `source-free-v1` free corner normals and 3 Cycles AgX renders) remain preserved and hash-verified unchanged (`docs/evidence/2026-11-01-webxr-build.json`).

---

## 4. Verification Matrix: Passed Desktop Checks vs. Pending Quest Tests

| Verification Layer | Status | Scope & Evidence |
| :--- | :--- | :--- |
| **Runtime, presentation, learning and XR-mock tests** (`npm --prefix apps/webxr test`) | **PASSED (23/23)** | Includes all existing engine/transport checks, tour references/boundaries/restoration/interactions, exact highlight restoration, visibility states and rotating-propeller framing. |
| **Isolated desktop browser journeys** (`npm --prefix apps/webxr run test:browser`) | **PASSED** | All three engines and tours, shared panel-mesh/desktop commands, resource cleanup, responsive layouts, recording and denied-entry UI. [Current report](../evidence/2026-11-01-redesign-final.json). Visibility-state simulation and preview are not a physical XR session. |
| **Production build and preservation verification** (`tools/Verify-WebXRRedesign.mjs`) | **PASSED** | Package hashes and original assets/Blender results/deadline evidence remain unchanged where protected. [Current inventory](../evidence/2026-11-01-webxr-redesign.json). |
| **Turbofan GLB pipeline & Blender 4.5.15 LTS audit** (`asset-pipeline/`, `tools/`) | **PASSED (Preserved)** | 7 Node pipeline tests, 15 Python unit tests, 12 in-Blender regressions, and full `source-free-v1` candidate save/reopen audit passed. Visual review documented in [VISUAL_REVIEW.md](VISUAL_REVIEW.md). |
| **Physical Meta Quest 3 acceptance & in-VR telemetry** | **PENDING** | **Not yet run on the completed build.** Physical VR entry/exit, dual-controller trigger selection, spatial panel legibility, recenter comfort, and >=30s per-engine in-VR frame-interval recordings (`.local/webxr-measurements/*.json`) remain pending user hardware testing. Desktop FPS and XR mocks do not substitute for physical headset results. |

---

## 5. Mechanica Attribution and Specific Adaptations

- **Upstream Attribution:** Derived from [Mechanica](https://github.com/PouyanJay/mechanica) by **Pouyan Jahangiri (`PouyanJay`)**, pinned at commit `a1d52be81b5e9ea125df337a3b30039ff996edc8` under the MIT License. Unmodified `mechanica.LICENSE` and `three.LICENSE` are included in `third-party/`, `assets/generated/turbofan/`, and `apps/webxr/dist/` (see [third-party/NOTICE.md](../../third-party/NOTICE.md)).
- **AeroLens Adaptations:**
  1. Extracted renderer-independent procedural builders for `Turbofan` (`asset-pipeline/src/builders/turbofan.mjs`), `Turbojet`, and `Turboprop` (`apps/webxr/src/engines/`) with automated numeric verification against the untouched upstream fixture.
  2. Built the standalone Three.js + WebXR studio (`apps/webxr/`) featuring three-engine switching with deterministic GPU disposal, `Detail: light` runtime geometry reduction preserving sampled airfoil normals, true longitudinal core/shaft clipping, 7-module separation/reassembly, dual controller ray-picking, an in-world `1024 × 1280` canvas control panel, and local telemetry recording.
  3. Built the USB reverse-forwarding workflow (`tools/Connect-QuestWebXR.ps1`) for zero-cloud localhost Quest testing.
  4. Built the headless GLB + v0.1.0 component manifest exporter and Blender 4.5.15 LTS audit/normal-correction workflow (`source-free-v1`) for downstream asset production.

---

## 6. Known Limitations and Future Development

### Known Limitations
1. **Pending physical Quest validation:** Physical headset entry/exit, controller rays, text legibility, comfort, and sustained 72 Hz stereo frame timing remain unverified until the physical Quest checklist is completed.
2. **Educational & mechanical simplifications:** Engine dimensions are scaled uniformly for tabletop inspection (`<= 1.8 m`). Rotor/propeller speeds and concentric shafts are illustrative and not mechanically coupled spools. Module separation moves 7 functional groups along schematic offsets (`[-1.8..+2.2]` axial, `+1.8` casing, `-1.35` shaft) rather than spreading 1,835 individual parts or simulating fastener physics.
3. **Excluded features:** No airflow streaklines, automatic narration, per-piece inventory shelf, hand tracking or native APK. Five-station manual tours are now implemented.
4. **Deferred geometry cosmetics:** Open single-sheet section edges along the longitudinal clipping plane (no solid section caps), uncapped tube ends on fuel injectors and turboprop exhaust stubs, floating outer retaining rings when separated, sparse axial lathe profile transitions, and minor visual proximity between the bottom turboprop propeller blade / separated shaft module and the display pedestal.

### Future Development
1. **Execute Physical Quest Acceptance:** Complete the current [five-point retest](../WEBXR_REDESIGN.md#exact-quest-retest-checklist---pending), including all tours, visibility transitions and in-world Diagnostics/recording, with >=30 seconds per-engine metrics and device/comfort observations.
2. **Cosmetic & Geometry Refinement:** Add stencil/cap rendering for cutaway cross-sections, cap open fuel-injector and exhaust tubes, project or texture combustor liner perforations, and refine axial lathe spline profiles.
3. **Standalone Unity / OpenXR Route (`apps/AeroLens/`):** Carry the audited GLB + v0.1.0 component manifest into Unity 6.3 LTS + OpenXR with reviewed two-spool mechanical coupling, grab-and-inspect module physics, and interactive student assessments.
