<div align="center">

# AeroLens

**Interactive WebXR Aircraft-Engine Learning Studio  & Virtual Operating Test Bench**

*Explore procedural Turbofan, Turbojet, and Turboprop propulsion architectures in desktop WebGL and immersive WebXR — featuring solid CAD-profile cutaway caps, Quest-optimized LOD (~160k tris), guided 5-station tours with quick-check quizzes, collision-free module separation, an ISA flight-envelope & off-design fault test bench, clickable station probes, CSV telemetry export, synthesized engine audio, and a validated GLB/Blender 4.5 asset pipeline.*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Launch%20Studio-6BD4C3?style=flat-square&logo=githubpages&logoColor=08151D)](https://sanjeev-builds.github.io/AEROLENS/)
[![Three.js](https://img.shields.io/badge/Three.js-r180-049EF4?style=flat-square&logo=threedotjs&logoColor=white)](apps/webxr/README.md)
[![WebXR](https://img.shields.io/badge/WebXR-Desktop%20%26%20Quest%20Ready-10B981?style=flat-square)](docs/BENCH_PRESENTATION.md)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D24-339933?style=flat-square&logo=nodedotjs&logoColor=white)](package.json)
[![Tests](https://img.shields.io/badge/Tests-49%20App%20%7C%207%20Pipeline%20%7C%2020%20Blender-22C55E?style=flat-square)](#testing-verification--benchmarks)
[![CI & Pages](https://img.shields.io/badge/CI%20%26%20Pages-GitHub%20Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)](.github/workflows/ci-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-6BD4C3?style=flat-square)](LICENSE)

<br />

<img src="docs/submission/screenshots/studio-v2/turbofan-probe-fault.png" alt="AeroLens Propulsion Studio — Turbofan running with solid machined cutaway caps, clickable Station 4 probe card, ISA 6 km / Mach 0.65 flight envelope, Compressor Fouling fault lab, schematic airflow arrows, and thermal gas bands" width="100%" />

*AeroLens Propulsion Studio running the **Turbofan** in longitudinal cutaway with triangulated solid shell caps, clickable **Station 4 (`Tt4`)** live probe card, **ISA 6.0 km / Mach 0.65** flight envelope, **Compressor Fouling** fault scenario, core/bypass schematic flow arrows, and 288–1450 K internal gas thermal bands.*

</div>

---

## Table of Contents

1. [Overview & Key Capabilities](#overview--key-capabilities)
2. [Visual Showcase](#visual-showcase)
   - [Three Propulsion Architectures — Live Virtual Test Bench](#three-propulsion-architectures--live-virtual-test-bench)
   - [Flight Envelope, Fault Lab, Clickable Probes, Quest LOD & Tour Quizzes](#flight-envelope-fault-lab-clickable-probes-quest-lod--tour-quizzes)
   - [Inspection, Component Insight & 5-Station Guided Tours](#inspection-component-insight--5-station-guided-tours)
   - [Bounds-Separated Exploded Inspection](#bounds-separated-exploded-inspection)
   - [Spatial WebXR Panel Previews](#spatial-webxr-panel-previews)
   - [Blender 4.5 LTS Reference Master & GLB Asset Pipeline](#blender-45-lts-reference-master--glb-asset-pipeline)
3. [Engine Architectures, Quest LOD & Geometry Comparison](#engine-architectures-quest-lod--geometry-comparison)
4. [Virtual Operating Test Bench & Thermodynamic Model](#virtual-operating-test-bench--thermodynamic-model)
5. [Performance Engineering & VR Optimizations](#performance-engineering--vr-optimizations)
6. [System Architecture & Repository Layout](#system-architecture--repository-layout)
7. [Getting Started](#getting-started)
8. [Controls, Modes & Keyboard Shortcuts](#controls-modes--keyboard-shortcuts)
9. [Meta Quest WebXR Connection & Wireless HTTPS Deployment](#meta-quest-webxr-connection--wireless-https-deployment)
10. [Headless GLB Asset Pipeline & Blender 4.5 Normal Validation](#headless-glb-asset-pipeline--blender-45-normal-validation)
11. [Testing, Verification & Benchmarks](#testing-verification--benchmarks)
12. [Engineering Boundaries, Known Limitations & Roadmap](#engineering-boundaries-known-limitations--roadmap)
13. [Documentation Index](#documentation-index)
14. [Attribution & Licensing](#attribution--licensing)

---

## Overview & Key Capabilities

**AeroLens** is a self-contained, zero-CDN, offline-first propulsion learning studio built on **Three.js r180** and **WebXR**, paired with a renderer-independent **GLB / Blender 4.5 LTS** reference asset pipeline.

| Layer | What Is Implemented | Scope Boundary |
| :--- | :--- | :--- |
| **WebXR & Desktop Studio** (`apps/webxr/`) | Procedural **Turbofan**, **Turbojet**, and **Turboprop** architectures; **3 detail presets (`Quest LOD` / `Light` / `Full`)**; solid CAD-profile cutaway caps; AABB-accelerated raycasting; throttled spatial VR canvas; single-engine GPU lifecycle. | Browser/WebXR application, **not a native APK**. Desktop WebGL checks pass; **physical Quest acceptance is pending**. |
| **Inspection & Guided Learning** | 7 selectable modules per engine, longitudinal cutaway, collision-free bounds-separated exploded view (21/21 pairs verified), **5-station manual working-principle tours**, and interactive **Station 5 Quick-Check quizzes**. | Generic educational architectures; no commercial manufacturer match or calibrated replica dimensions are claimed. |
| **Virtual Operating Test Bench** | Fixed-step `1/120 s` Brayton simulation with **ISA Standard Atmosphere (`0–12 km`, `Mach 0–0.85`)**, **Off-Design Fault Lab** (*Compressor fouling*, *Heavy bleed air*, *Turbine wear*), clickable `Tt3`/`Tt4`/`Tt5` station probes, relative thrust & shaft-power readouts, separate liner-wall lag (`Tw`), schematic airflow & thermal overlays, synthesized Web Audio, `Idle → 75% → Idle` experiment, and **CSV telemetry export**. | Educational demonstration model with explicitly documented assumptions — **not CFD**, not a compressor-map solver, and not a NASA EngineSim software port. |
| **CI, GitHub Pages & Cross-Platform DX** | Root `package.json` + cross-platform `bootstrap-standalone.mjs` for Windows/macOS/Linux; subpath-safe `dist/` bundle; automated **GitHub Actions CI & GitHub Pages** deployment (`.github/workflows/ci-pages.yml`). | Pages deployment serves over HTTPS for wireless Quest testing once Pages is enabled in repository Settings. |
| **GLB Pipeline & Blender Audit** (`asset-pipeline/`, `assets/blender/`) | Headless Three.js turbofan builder exporting deterministic binary GLB + Schema `v0.1.0` JSON sidecar manifest (2,156 nodes / 2,075 mesh objects / 1,732,128 logical triangles) and passing Blender 4.5 LTS emission and `source-free-v1` normal audits. | Preserved separately from the procedural runtime; visual approval pending before any future Unity/C#/OpenXR route (`apps/AeroLens/`). |

---

## Visual Showcase

### Three Propulsion Architectures — Live Virtual Test Bench

All three architectures share the same connected fixed-step operating model while preserving distinct mechanical spool hierarchies, flow paths, and station readouts (shown below at **75% commanded throttle**, longitudinal cutaway, with both schematic airflow and internal gas thermal overlays enabled):

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/submission/screenshots/bench-presentation-v2/turbofan-bench-running.png" alt="Turbofan running on Virtual Test Bench" width="100%" /><br />
      <strong>01 / Turbofan</strong><br />
      <sub>Dual-spool HP (~10,800 RPM) &amp; LP (~3,850 RPM), teal core + blue bypass flow arrows, Tt4 ~1019 °C.</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/submission/screenshots/bench-presentation-v2/turbojet-bench-running.png" alt="Turbojet running on Virtual Test Bench" width="100%" /><br />
      <strong>02 / Turbojet</strong><br />
      <sub>Single core shaft (~8,900 RPM), full-core direct exhaust acceleration, Tt4 ~942 °C.</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/submission/screenshots/bench-presentation-v2/turboprop-bench-running.png" alt="Turboprop running on Virtual Test Bench" width="100%" /><br />
      <strong>03 / Turboprop</strong><br />
      <sub>Gas generator (~10,750 RPM), power turbine (~6,250 RPM), 4:1 geared propeller (~1,550 RPM), twin curved exhaust ducts.</sub>
    </td>
  </tr>
</table>

---

### Flight Envelope, Fault Lab, Clickable Probes, Quest LOD & Tour Quizzes

New engineering upgrades across rendering, physics, interactive probes, and telemetry export:

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/studio-v2/turboprop-quest-lod.png" alt="Turboprop running in Quest LOD mode at 169,848 triangles and 88 engine draws with solid cutaway rims" width="100%" /><br />
      <strong>Quest LOD Preset (<code>169.8k tris · 88 draws</code>)</strong><br />
      <sub>Stage-adaptive inner-blade LOD + batched static hardware cuts Turboprop draws by 62.7% (236 → 88) and triangles by 65.5% vs Light (90.1% vs Full) with indistinguishable visual fidelity.</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/studio-v2/turbofan-tour-quiz.png" alt="Guided tour Station 5 with triangulated solid cutaway cross-section caps and interactive Quick Check quiz" width="100%" /><br />
      <strong>Solid Cutaway Caps &amp; Station 5 Quick-Check Quiz</strong><br />
      <sub>Exact earcut-triangulated <code>LatheGeometry</code> wall caps give sliced casings, combustor walls, and nozzles solid machined-metal cross-sections alongside instant quiz feedback.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/studio-v2/turbofan-trend-csv.png" alt="Operating response dual-scale trend modal with Export CSV button" width="100%" /><br />
      <strong>Operating Response Trends &amp; One-Click CSV Export</strong><br />
      <sub>Automated <code>Idle → 75% → Idle</code> run plotting lagged primary RPM and Tt4 gas (°C) over the last ≤60 s, with one-click RFC-4180 CSV download including altitude, Mach, thrust, and fault state.</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/studio-v2/spatial-envelope-preview.png" alt="Spatial WebXR options panel showing ISA Altitude and Flight Mach sliders" width="100%" /><br />
      <strong>Spatial WebXR Flight Envelope Controls (Desktop Preview)</strong><br />
      <sub>Ray-draggable ISA Altitude (<code>0–12 km</code>) and Flight Mach (<code>M 0–0.85</code>) sliders integrated directly into the physical 3D VR panel.</sub>
    </td>
  </tr>
</table>

---

### Inspection, Component Insight & 5-Station Guided Tours

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/submission/screenshots/bench-presentation-v2/inspection/turbofan.png" alt="Turbofan assembled exterior in desktop Inspect mode" width="100%" /><br />
      <strong>Assembled Exterior</strong><br />
      <sub>Restrained aerospace studio lighting and bounds-fitted orbit framing.</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/submission/screenshots/bench-presentation-v2/inspection/component.png" alt="Axial compressor highlighted in cutaway component insight mode" width="100%" /><br />
      <strong>Component Insight</strong><br />
      <sub>Direct 3D picking with exact highlight/material restoration.</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/submission/screenshots/bench-presentation-v2/inspection/guided-tour.png" alt="5-station guided working-principle tour highlighting turbines and shafts" width="100%" /><br />
      <strong>Guided 5-Station Tour</strong><br />
      <sub>Step-by-step working principles without forced camera motion.</sub>
    </td>
  </tr>
</table>

---

### Bounds-Separated Exploded Inspection

All **21 module pairs per engine** pass measured bounding-box clearance checks with dedicated upper casing and lower shaft lanes and **< 1 px** projected label error. Entering exploded view automatically freezes simulation time and mutes audio until reassembled and explicitly resumed:

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/bench-presentation-v2/turbofan-separated-oblique.png" alt="Turbofan bounds-separated exploded view with projected module labels" width="100%" /><br />
      <strong>Turbofan — Bounds-Separated (Oblique View)</strong><br />
      <sub>Fan, Compressor, Combustor, Turbine, Exhaust, upper Casing lane, and lower Shafts lane.</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/bench-presentation-v2/turboprop-separated-oblique.png" alt="Turboprop bounds-separated exploded view showing propeller, planetary gearbox, core, twin exhaust, casing, and shafts" width="100%" /><br />
      <strong>Turboprop — Bounds-Separated (Oblique View)</strong><br />
      <sub>Propeller &amp; 4:1 planetary reduction gearbox, compressor, combustor, turbine, twin exhaust ducts, casing, and shafts.</sub>
    </td>
  </tr>
</table>

---

### Spatial WebXR Panel Previews

In immersive VR, desktop overlays hide automatically and a physical **`1.0 × 1.25 m`** (`1024 × 1280`) in-world panel appears ~2 m ahead/right, operable with **both controller rays**:

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/bench-presentation-v2/spatial-bench-preview.png" alt="Spatial WebXR test bench preview alongside running cutaway turboprop" width="100%" /><br />
      <strong>Spatial Test Bench Panel (Desktop Preview)</strong><br />
      <sub>Live multi-shaft RPMs, Tt4 readout, ray-interactive throttle slider, Airflow / Gas thermal / Cutaway toggles, and gas K scale.</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/bench-presentation-v2/spatial-trend-preview.png" alt="Spatial WebXR operating response trends preview" width="100%" /><br />
      <strong>Spatial Operating Response Page (Desktop Preview)</strong><br />
      <sub>Shared dual-scale plot renderer embedded directly on the in-world VR panel.</sub>
    </td>
  </tr>
</table>

> **Note:** Spatial preview screenshots are desktop simulations of the immersive layout, explicitly distinct from physical Meta Quest headset validation (which remains pending).

---

### Blender 4.5 LTS Reference Master & GLB Asset Pipeline

Alongside the lightweight procedural WebXR runtime, `asset-pipeline/` exports a full-detail, bit-reproducible binary GLB (`turbofan.glb`, 1,732,128 logical triangles) audited in **Blender 4.5.15 LTS** with the versioned `source-free-v1` `FLOAT_VECTOR` normal-storage correction (AgX color management, exposure `-0.5`):

<table>
  <tr>
    <td align="center" width="33%">
      <img src="assets/blender/turbofan-source-free-v002/assembled.png" alt="Blender 4.5 LTS Cycles AgX render of assembled turbofan reference master" width="100%" /><br />
      <strong>Assembled Reference Master</strong><br />
      <sub>2,075 mesh objects, 141 shared datablocks, 25 materials; max world-matrix error <code>5.55e-16</code>.</sub>
    </td>
    <td align="center" width="33%">
      <img src="assets/blender/turbofan-source-free-v002/interior-casing-hidden.png" alt="Blender 4.5 LTS interior render with casing hidden" width="100%" /><br />
      <strong>Exposed Core (Casing Hidden)</strong><br />
      <sub>Full fan, multi-stage axial compressor, annular combustor, turbine stages, and exhaust cone.</sub>
    </td>
    <td align="center" width="33%">
      <img src="assets/blender/turbofan-source-free-v002/combustor-closeup-casing-hidden.png" alt="Blender 4.5 LTS close-up of combustor, fuel injectors, and adjacent blade rows" width="100%" /><br />
      <strong>Combustor &amp; Injectors Close-Up</strong><br />
      <sub>Zero corner-normal error across all 20 corrected datablocks under <code>source-free-v1</code>.</sub>
    </td>
  </tr>
</table>

---

## Engine Architectures, Quest LOD & Geometry Comparison

Each runtime model is uniformly scaled to fit a comfortable exhibit envelope (**length ≤ 1.8 m, height ≤ 1.35 m**). Only **one engine** is mounted at a time; switching disposes previous geometries, materials, cutaway caps, overlays, and audio nodes before instantiating the replacement.

### Geometry, Draw Calls & Mechanical Drive Hierarchy

| Property | Turbofan | Turbojet | Turboprop |
| :--- | :--- | :--- | :--- |
| **Selectable Modules (7)** | Fan, Compressor, Combustor, Turbine, Exhaust, Casing, Shafts | Inlet & First Rotor, Compressor, Combustor, Turbine, Exhaust, Casing, Shafts | Propeller, Compressor, Combustor, Turbine, Exhaust, Casing, Shafts |
| **Logical Shaft Bindings (`drive-rig.mjs`)** | **HP spool:** 9 compressor rows + first 2 turbine rows + outer sleeve.<br />**LP spool:** Fan/spinner + last 3 turbine rows + inner shaft. | **Single Core spool:** Front core rotor + 9 compressor rows + all 5 turbine rows + central shaft. | **Gas Generator:** Front + 9 compressor rows + first 2 turbine rows.<br />**Power Turbine:** Last 3 turbine rows + power shaft + 20-tooth sun.<br />**Propeller:** Fixed 60-tooth ring → exact **4:1 reduction** (`powerRPM / 4`). |
| **`Detail: full` (Source Reference)** | `1,732,128` tris · `141` draws | `1,677,336` tris · `130` draws | `1,709,800` tris · `237` draws |
| **`Detail: light` (Default Desktop)** | `477,104` tris · `140` draws | `458,376` tris · `129` draws | `491,704` tris · `236` draws |
| **`Detail: quest` (Stage-Adaptive LOD + Batching)** | **`160,192` tris · `74` draws** *(-66.4% tris / -47.1% draws)* | **`143,488` tris · `67` draws** *(-68.7% tris / -48.1% draws)* | **`169,848` tris · `88` draws** *(-65.5% tris / -62.7% draws)* |
| **Exhibit Scale Factor** | `0.19715224` | `0.20571429` | `0.18873924` |

### Assumed Educational Operating Scenario Parameters

> **All constants below are explicit educational assumptions** ([docs/OPERATING_MODEL.md](docs/OPERATING_MODEL.md)), not manufacturer specifications. Sea-level baseline: `288.15 K`, `101,325 Pa`, `cp = 1005 J/(kg·K)`, `γ = 1.4`, `R = 287 J/(kg·K)`, `LHV = 43 MJ/kg`, `ηc = 0.82`, `ηt = 0.88`, `ηb = 0.98`, `ηm = 0.97`, `ηn = 0.96`.

| Scenario Parameter | Turbofan | Turbojet | Turboprop |
| :--- | ---: | ---: | ---: |
| **Primary / Secondary Spool Scale (RPM)** | HP `12,000` / LP `5,000` | Core `10,000` / — | Gas Gen `12,000` / Power `8,000` |
| **Propeller Gear Reduction** | — | — | `4 : 1` *(max 2,000 RPM)* |
| **Primary / Secondary Idle Speed** | `60%` / `28%` | `58%` / — | `60%` / `32%` |
| **Full Primary Compressor PR (`PRc,max`)** | `12.0` | `8.0` | `7.0` |
| **Full Fan Pressure Ratio (`PRfan,max`)** | `1.55` | `1.0` | `1.0` |
| **Core / Bypass Mass-Flow Scale (kg/s)** | `20` / `80` | `18` / `0` | `8` / `0` |
| **Max Mixed Burner Outlet Target (`Tt4,max`)** | `1,450 K` | `1,350 K` | `1,250 K` |
| **Primary / Secondary Response Lag (s)** | `2.0 s` / `3.0 s` | `2.2 s` / — | `2.1 s` / `3.0 s` |

---

## Virtual Operating Test Bench & Thermodynamic Model

### Single-Source Simulation Dataflow

A single renderer-independent simulation kernel (`apps/webxr/src/simulation.mjs`) advances at a fixed **`1/120 s`** timestep with an accumulator so 30 Hz, 72 Hz, and 120 Hz render loops produce identical state trajectories:

```mermaid
flowchart LR
    ENV["ISA Atmosphere (0–12 km, M 0–0.85)<br/>& Off-Design Fault Lab"]
    SIM["simulation.mjs<br/>Fixed-step 1/120 s<br/>Spool lags, Brayton stations,<br/>nozzle/thrust/shaft power, wall lag"]
    BENCH["bench.mjs<br/>Mode, freeze/resume,<br/>Idle->75%->Idle experiment,<br/><=240-sample CSV history"]
    PROJ["operatingProjection<br/>Angular rates, flow ratios,<br/>gas K colors, audio cues"]

    RIG["drive-rig.mjs<br/>Multi-spool & 4:1<br/>planetary gear animation"]
    FX["operating-effects.mjs & cutaway-caps.mjs<br/>64 core + 32 bypass arrows,<br/>cut-plane gas bands & solid shell caps"]
    AUD["engine-audio.mjs<br/>Web Audio dual-oscillator<br/>+ filtered fuel noise"]
    UI["Desktop Studio, Clickable Probes<br/>& Throttled Spatial 3D VR Panel"]

    ENV --> SIM
    SIM --> PROJ
    SIM <--> BENCH
    PROJ --> RIG
    PROJ --> FX
    PROJ --> AUD
    BENCH --> UI
    SIM --> UI
```

### Key Modeling Features

- **ISA Standard Atmosphere & Ram Recovery (`0–12 km`, `Mach 0–0.85`):** Computes troposphere/tropopause static temperature and pressure, ram total inlet conditions ($T_{t2} = T_{\text{amb}}(1 + \frac{\gamma-1}{2}M^2)$, $P_{t2} = P_{\text{amb}}(1 + \frac{\gamma-1}{2}M^2)^{\gamma/(\gamma-1)}$), and altitude density-ratio mass-flow scaling. Defaults cleanly to sea-level static (`288.15 K`, `101.325 kPa`, `M = 0`).
- **Off-Design Fault Lab:** Toggle between **Nominal**, **Compressor fouling** (`ηc = 0.70`, `-12% PR`), **Heavy bleed air** (`8%` core bleed ahead of the combustor), and **Turbine wear** (`ηt = 0.76`) to observe coupled changes in `Tt3`, `Tt4`, `Tt5`, OPR, fuel burn, and turbine work limits in real time.
- **Educational Propulsion Comparison Metrics:** Computes nozzle exit velocity (`m/s`), relative net thrust (`kN` for Turbofan/Turbojet), and propeller shaft power (`kW` for Turboprop) alongside `Tt3`, `Tt4`, `Tt5`, `Pt3`, and separate lumped liner-wall thermal lag (`Tw`).
- **Clickable Station Probes & CSV Export:** Click floating `Tt3`, `Tt4`, or `Tt5` labels in cutaway thermal mode to pin a live probe card; export any `Idle → 75% → Idle` experiment run as an RFC-4180 `.csv` file directly from the Operating Response dialog.

---

## Performance Engineering & VR Optimizations

1. **Stage-Adaptive `Quest LOD` Preset (`runtime.mjs`):** Keeps hero front fan blades at crisp 10×16 airfoil sampling while downsampling inner compressor/turbine stages to 5×8 sampling (exact sampled source vertices & unit normals), merges sibling static same-material meshes (e.g., Turboprop's 60 individual ring-gear teeth and 18 combustor tubes/injectors), and enables backface culling (`FrontSide`) on closed solid parts while cutaway is off (automatically restoring `DoubleSide` in cutaway).
2. **AABB-Accelerated Exact Raycasting (`runtime.mjs`):** Precomputes local bounding boxes/spheres and rejects non-intersecting meshes in O(1) before running triangle intersection — preserving 100% exact hit parity (including `Fuel injector` and cutaway clipping) while skipping >90% of meshes per controller raycast.
3. **Throttled Spatial Canvas Uploads (`panel.mjs`):** Interactive changes (hover, clicks, sliders, page switches) redraw immediately at 0 ms latency, while pure streaming RPM/temperature ticks throttle `1024 × 1280` `CanvasTexture` GPU uploads to ~4.5 Hz (`220 ms`).
4. **Exact Triangulated Cutaway Caps (`cutaway-caps.mjs`):** Triangulates each double-walled `LatheGeometry`'s exact closed 2D meridian polygon in **1 batched draw call** (~76 triangles total on Turbofan) with zero stencil bleed or overhang.
5. **Lazy Diagnostics (`runtime.mjs`):** `markingDiagnostics` computes lazily on first access rather than traversing 240 hidden liner matrices on every engine switch.

---

## System Architecture & Repository Layout

```text
AEROLENS/
├── .github/workflows/ci-pages.yml     # Automated Node 24 CI tests + GitHub Pages HTTPS deployment
├── package.json                       # Cross-platform scripts & pinned three@0.180.0 / ajv@8.20.0
├── LICENSE & CONTRIBUTING.md          # MIT license and cross-platform contributor workflow
├── apps/
│   ├── webxr/                         # Local Three.js r180 + WebXR studio & production bundler
│   │   ├── src/
│   │   │   ├── simulation.mjs         # Fixed-step 1/120 s Brayton, ISA atmosphere, faults & thrust/power
│   │   │   ├── bench.mjs              # Bench state, freeze/resume safety, experiment & <=240 history
│   │   │   ├── bench-display.mjs      # Station probes, formatting, dual-scale plots & CSV serializer
│   │   │   ├── bench-visuals.mjs      # Cut-plane gas scale & flow visual constants
│   │   │   ├── operating-effects.mjs  # Batched directional core/bypass arrows & internal gas bands
│   │   │   ├── cutaway-caps.mjs       # Exact earcut-triangulated LatheGeometry solid section caps
│   │   │   ├── flow-paths.mjs         # Annular passage envelopes & turboprop twin exhaust splines
│   │   │   ├── drive-rig.mjs          # Multi-spool & 4:1 planetary gearbox kinematic bindings
│   │   │   ├── engine-audio.mjs       # Local Web Audio dual-oscillator + filtered noise synthesizer
│   │   │   ├── separation.mjs         # Bounds-based 7-module separation & collision-free lanes
│   │   │   ├── learning.mjs           # 5-station working-principle tours & Station 5 quick-check quizzes
│   │   │   ├── runtime.mjs            # Quest/Light/Full LOD, static batching, AABB raycast & disposal
│   │   │   ├── panel.mjs              # Physical 1.0 x 1.25 m VR panel with throttled telemetry uploads
│   │   │   ├── xr-session.mjs         # WebXR session lifecycle, local-floor fallback & dual rays
│   │   │   ├── framing.mjs            # Bounds-fitted desktop camera framing & recenter logic
│   │   │   ├── runtime-style.mjs      # Restrained studio lighting, materials & highlight restore
│   │   │   ├── design.mjs             # Shared aerospace studio design tokens & layout helpers
│   │   │   ├── main.mjs               # Desktop inspector, probes, shortcuts & unified event loop
│   │   │   └── engines/               # Extracted procedural gas & shaft/propeller builders
│   │   ├── scripts/                   # dev.mjs, build.mjs (subpath-safe), serve.mjs, extract-engines.mjs
│   │   └── tests/                     # 49 Node unit/integration tests + headless Edge browser suites
│   └── AeroLens/                      # Reserved placeholder for future Unity/C#/OpenXR route
├── asset-pipeline/                    # Renderer-independent turbofan builder & GLB/manifest pipeline
├── assets/blender/                    # Blender 4.5 LTS source-free-v1 candidate, audits & Cycles renders
├── docs/                              # Evidence logs, screenshots (bench-presentation-v2 & studio-v2) & docs
├── tools/                             # bootstrap-standalone.mjs, Quest ADB helper, Blender suites & verifiers
├── upstream/mechanica.lock.json       # Exact upstream commit pin & dependency-lock SHA-256
└── third-party/                       # Attribution notices & unmodified MIT licenses
```

---

## Getting Started

### Option A: Quick Cross-Platform Setup (Windows, macOS, or Linux)

Requires **Node.js `>= 24`**:

```bash
git clone https://github.com/sanjeev-builds/AEROLENS.git
cd AEROLENS
npm install
npm run bootstrap:standalone
npm run dev
```

Open **`http://localhost:5173/`** in your browser.

### Option B: Full Pinned Upstream Setup (Includes Upstream Geometry Fixture & Blender Pipeline)

If working in this workspace with `upstream/mechanica` already installed, no install is needed — run directly:

```powershell
# Optional on fresh Windows machine to restore full pinned upstream checkout:
powershell -NoProfile -File .\tools\Setup-Upstream.ps1
Set-Location .\upstream\mechanica; npm.cmd ci; Set-Location ..\..

# Launch WebXR & desktop studio (http://localhost:5173/)
npm run dev

# Build 34-file production bundle (apps/webxr/dist/) & preview
npm run build
npm run start

# Export & audit the headless Turbofan GLB asset bundle
npm run export
node asset-pipeline/cli/audit-existing.mjs
```

---

## Controls, Modes & Keyboard Shortcuts

Both the **Desktop Studio** and **Spatial WebXR** (dual controller triggers casting rays onto modules and the in-world panel) invoke the exact same state controllers:

| Control / Shortcut | Behavior |
| :--- | :--- |
| **Turbofan / Turbojet / Turboprop** (`1` / `2` / `3`) | Disposes active engine resources and mounts the chosen architecture cleanly in assembled rest state. |
| **Inspect / Test bench** (`B`) | Switches between architectural exploration (module insight, tours & quizzes) and the live operating test bench. |
| **Play / Pause** (`Space`) | Toggles illustrative rotor motion in Inspect mode, or pauses/resumes the simulation clock in Test Bench mode. |
| **Cutaway** (`C`) | Real-time longitudinal clipping across casings, drums, liners, solid shell caps, and operating overlays. |
| **Separate / Reassemble** (`E`) | Animates all 7 functional modules into verified collision-free lanes; automatically freezes bench operation and mutes audio. |
| **Reset** (`R`) / **Recenter** / **Next part** | Restores assembled rest transforms & nominal sea-level bench; recenters exhibit to horizontal gaze; cycles modules. |
| **Detail: light / full / quest** (`Q` for Quest LOD) | Switches between Light (~477k tris), Full (~1.73M tris), and **Quest LOD** (~160k tris, batched static hardware & culling). |
| **Flight envelope & fault lab** | Adjusts ISA Altitude (`0–12 km`), Flight Mach (`0–0.85`), and off-design faults (*Compressor fouling*, *Heavy bleed air*, *Turbine wear*). |
| **Clickable `Tt3` / `Tt4` / `Tt5` probes** | Click floating temperature badges in cutaway thermal mode to pin a live station telemetry & pressure card. |
| **Experiment / trend + Export CSV** | Runs `Idle (3 s) → 75% (12 s) → 0% (12 s)`, plots dual-scale RPM & `Tt4 (°C)`, and downloads full CSV telemetry. |

---

## Meta Quest WebXR Connection & Wireless HTTPS Deployment

### Wireless Option (GitHub Pages HTTPS)

The live WebXR studio is deployed automatically via `.github/workflows/ci-pages.yml` on pushes to `main`:

- **Live Studio URL:** **https://sanjeev-builds.github.io/AEROLENS/**

Open that HTTPS link directly in **Meta Quest Browser** over Wi-Fi and press **Enter VR** — no USB cable or `adb reverse` required!

### Local USB Loopback Option (`adb reverse`)

1. Start the local studio server: `npm run dev`
2. Connect the Quest via USB data cable with **Developer Mode** & **USB debugging** approved.
3. Run: `.\tools\Connect-QuestWebXR.ps1 -OpenBrowser`
4. Open **`http://localhost:5173/`** in **Meta Quest Browser** and select **Enter VR**.

> **Pending Delivery Gate:** Desktop automation and XR lifecycle mocks pass, but the **5-point physical Meta Quest review** (stereo legibility, controller ergonomics, live Web Audio audition, and ≥30 s real headset telemetry under `.local/webxr-measurements/*.json`) remains pending ([checklist in `docs/BENCH_PRESENTATION.md`](docs/BENCH_PRESENTATION.md#exact-physical-quest-review---pending)).

---

## Headless GLB Asset Pipeline & Blender 4.5 Normal Validation

- **Deterministic GLB + Sidecar Manifest (`asset-pipeline/`):** Exports `turbofan.glb` (**5,037,832 bytes**, byte-identical across runs) and `turbofan.components.json` (Schema `v0.1.0`, `extras.stableId`, rest matrices, 15 rotor groups, 240 host-attached liner markings) verified against the upstream fixture (`max world-matrix error 5.55e-16`).
- **Blender 4.5.15 LTS Emission Audit Fix ([docs/BLENDER_EMISSION_FIX.md](docs/BLENDER_EMISSION_FIX.md)):** Replaced raw socket comparison with effective-emission equivalence across all 25 materials without loosening tolerances.
- **Blender 4.5.15 LTS Normal-Storage Correction ([docs/BLENDER_NORMAL_INVESTIGATION.md](docs/BLENDER_NORMAL_INVESTIGATION.md)):** Isolated 20 failing meshes (864 corners across 836 objects) to Blender's legacy `INT16_2D` fan-space encoding and applied exact matched GLB corner vectors using Blender 4.5 `FLOAT_VECTOR` free normals (`source-free-v1`). Zero corner-normal error on corrected meshes; max error across all 141 meshes is **`0.000901 < 0.001`**.

---

## Testing, Verification & Benchmarks

```powershell
# Standalone CI unit & integration suite (works on Windows/macOS/Linux without upstream checkout)
npm run test:standalone

# Full WebXR application suite including upstream fixture equivalence (49 tests)
npm test

# Asset pipeline export, schema & GLB round-trip suite (7 tests)
npm run test:pipeline

# Production build (34-file subpath-safe dist/ + build-manifest.json + .nojekyll)
npm run build

# Headless Edge browser verification (Studio v2 probes, faults, Quest LOD, CSV, quiz, spatial sliders)
node apps/webxr/tests/studio-v2-browser.mjs
```

### Verification Summary

| Suite | Scope | Result |
| :--- | :--- | :--- |
| **WebXR App Suite (`npm test`)** | Simulation, ISA atmosphere, faults, CSV, Quest LOD, AABB raycast, cutaway caps, panel throttling, tour quizzes, separation, audio & XR mocks | **49 passed, 0 failed** |
| **Standalone CI Suite (`npm run test:standalone`)** | Cross-platform subset runnable on GitHub Actions without upstream checkout | **43 passed, 0 failed** |
| **Asset Pipeline Suite (`npm run test:pipeline`)** | Upstream buffer equivalence, identities, GLB round-trip & schema validation | **7 passed, 0 failed** |
| **Headless Edge Studio v2 & Bench Suites** | Live WebGL rendering, cutaway caps, clickable probes, Quest LOD (`92` total scene draws on Turboprop), CSV export, spatial sliders, shortcuts & 390px layout | **Passed (0 runtime errors)** |
| **Blender 4.5.15 LTS Audit & Regressions** | 15 Python tests (9 emission + 6 normal), 5 installed-Blender checks, 141-mesh save/reopen audit | **Passed** *(visual sign-off pending)* |

### Matched Desktop Performance Reference (`Detail: light`, 1600×1000 DPR 1)

| Engine (Operating + Both Overlays) | Light Mode FPS / p95 ms | Light Scene Draws | Quest LOD Engine Draws / Visible Tris |
| :--- | :---: | :---: | :---: |
| **Turbofan** | `59.9` / `16.8 ms` | `143` | **`74` draws · `160,192` tris** |
| **Turbojet** | `57.9` / `16.8 ms` *(max 50.1 ms)* | `132` | **`67` draws · `143,488` tris** |
| **Turboprop** | `59.7` / `16.8 ms` *(max 33.2 ms)* | `239` | **`88` draws (`92` scene) · `169,848` tris** |

> Desktop VSync-limited frame samples do not establish sustained 72 Hz stereo Quest performance; raw intervals remain preserved in [docs/evidence/2026-11-02-bench-presentation-performance-after.json](docs/evidence/2026-11-02-bench-presentation-performance-after.json) and [docs/evidence/2026-12-06-studio-v2-browser.json](docs/evidence/2026-12-06-studio-v2-browser.json).

---

## Engineering Boundaries, Known Limitations & Roadmap

- **Physical VR & Audio Audition Pending:** Stereo readability, controller ergonomics, sustained Quest thermal frame pacing, and audible synthesis quality await physical Quest testing.
- **Educational Physics Scope:** Constant-property Brayton relations, ISA atmosphere, fault adjustments, and first-order lags illustrate coupled engine behavior without calibrated compressor maps, shaft inertia (`J·dω/dt`), surge margin, or certified fuel consumption.
- **Schematic Overlays:** Core/bypass arrows and cut-plane gas bands are teaching visualizations, **not CFD**.
- **Geometric Refinements Deferred:** The shared multi-spool turbine support drum stays static; cosmetic feed-tube ends and 240 hidden offset combustor discs remain deferred; `apps/AeroLens/` is reserved for a future **Unity / C# / OpenXR** route after Blender visual approval.

---

## Documentation Index

| Area | Document | Description |
| :--- | :--- | :--- |
| **Current Build** | [docs/BENCH_PRESENTATION.md](docs/BENCH_PRESENTATION.md) | Flow/thermal spec, desktop benchmarks & 5-point Quest checklist |
| **Physics & Model** | [docs/OPERATING_MODEL.md](docs/OPERATING_MODEL.md) | Equations, NASA Glenn/EngineSim references, constants & drive hierarchy |
| **WebXR App** | [apps/webxr/README.md](apps/webxr/README.md) | App launch commands, build manifest & resource ownership |
| **Quest & Controls** | [docs/WEBXR_DEADLINE.md](docs/WEBXR_DEADLINE.md) | USB ADB reverse forwarding guide & controls |
| **Project Status** | [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) | Chronological milestone log & verification inventory |
| **Environment Setup** | [docs/SETUP.md](docs/SETUP.md) · [CONTRIBUTING.md](CONTRIBUTING.md) | Cross-platform setup, upstream recovery, Blender & Unity guides |
| **Submission Docs** | [docs/submission/ARGON_HANDOFF.md](docs/submission/ARGON_HANDOFF.md) · [SUBMISSION_SUMMARY.md](docs/submission/SUBMISSION_SUMMARY.md) · [DEMO_SCRIPT.md](docs/submission/DEMO_SCRIPT.md) | Submission handoff, summary & walkthrough script |
| **Asset Pipeline** | [asset-pipeline/README.md](asset-pipeline/README.md) · [docs/TURBOFAN_ASSET_AUDIT.md](docs/TURBOFAN_ASSET_AUDIT.md) | Headless turbofan builder, manifest schema & optimization audit |
| **Blender Audits** | [docs/BLENDER_VALIDATION.md](docs/BLENDER_VALIDATION.md) · [docs/BLENDER_NORMAL_INVESTIGATION.md](docs/BLENDER_NORMAL_INVESTIGATION.md) · [docs/BLENDER_EMISSION_FIX.md](docs/BLENDER_EMISSION_FIX.md) | Blender 4.5 LTS validation, `source-free-v1` normal fix & emission root-cause analysis |

---

## Attribution & Licensing

- **AeroLens** — **MIT License** ([LICENSE](LICENSE)).
- **Mechanica** by Pouyan Jahangiri / [PouyanJay/mechanica](https://github.com/PouyanJay/mechanica) — pinned at commit `a1d52be81b5e9ea125df337a3b30039ff996edc8`, **MIT License** ([third-party/mechanica.LICENSE](third-party/mechanica.LICENSE)).
- **Three.js `r180`** — **MIT License** (bundled locally in `apps/webxr/dist/` alongside `three.LICENSE`).
- **NASA Glenn Research Center / EngineSim** — Referenced for educational Brayton-cycle station thermodynamics ([docs/OPERATING_MODEL.md](docs/OPERATING_MODEL.md)); AeroLens is not an EngineSim software port.

See **[third-party/NOTICE.md](third-party/NOTICE.md)** for full third-party notices and provenance requirements.
