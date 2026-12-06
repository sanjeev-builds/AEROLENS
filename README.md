<div align="center">

# AeroLens

**Interactive WebXR Aircraft-Engine Learning Studio & Virtual Operating Test Bench**

*Explore procedural Turbofan, Turbojet, and Turboprop propulsion architectures in desktop WebGL and immersive WebXR — complete with guided 5-station tours, collision-free module separation, a connected fixed-step Brayton-cycle test bench, schematic airflow & thermal overlays, synthesized engine audio, and a validated GLB/Blender 4.5 asset pipeline.*

[![Three.js](https://img.shields.io/badge/Three.js-r180-049EF4?style=flat-square&logo=threedotjs&logoColor=white)](apps/webxr/README.md)
[![WebXR](https://img.shields.io/badge/WebXR-Desktop%20%26%20Quest%20Ready-10B981?style=flat-square)](docs/BENCH_PRESENTATION.md)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D24-339933?style=flat-square&logo=nodedotjs&logoColor=white)](apps/webxr/package.json)
[![Tests](https://img.shields.io/badge/Tests-39%20App%20%7C%207%20Pipeline%20%7C%2020%20Blender-22C55E?style=flat-square)](#testing-verification--benchmarks)
[![Status](https://img.shields.io/badge/Status-Desktop%20Verified%20%7C%20Physical%20Quest%20Pending-F59E0B?style=flat-square)](docs/PROJECT_STATUS.md)

<br />

<img src="docs/submission/screenshots/bench-presentation-v2/turbofan-bench-running.png" alt="AeroLens Propulsion Studio — Turbofan running on the Virtual Test Bench in longitudinal cutaway with core/bypass schematic airflow arrows, internal gas thermal bands, and live station temperature readouts" width="100%" />

*AeroLens Propulsion Studio running the **Turbofan** in longitudinal cutaway at 75% commanded throttle — showing dual-spool HP/LP RPM, schematic teal core & blue bypass flow arrows, internal 288–1450 K gas thermal bands, and live Tt3 / Tt4 / Tt5 station overlays.*

</div>

---

## Table of Contents

1. [Overview & Key Capabilities](#overview--key-capabilities)
2. [Visual Showcase](#visual-showcase)
   - [Three Propulsion Architectures — Live Virtual Test Bench](#three-propulsion-architectures--live-virtual-test-bench)
   - [Inspection, Component Insight & 5-Station Guided Tours](#inspection-component-insight--5-station-guided-tours)
   - [Bounds-Separated Exploded Inspection](#bounds-separated-exploded-inspection)
   - [Spatial WebXR Panel Previews](#spatial-webxr-panel-previews)
   - [Blender 4.5 LTS Reference Master & GLB Asset Pipeline](#blender-45-lts-reference-master--glb-asset-pipeline)
3. [Engine Architectures & Geometry Comparison](#engine-architectures--geometry-comparison)
4. [Virtual Operating Test Bench & Thermodynamic Model](#virtual-operating-test-bench--thermodynamic-model)
5. [System Architecture & Repository Layout](#system-architecture--repository-layout)
6. [Getting Started](#getting-started)
7. [Controls & Interaction Reference](#controls--interaction-reference)
8. [Meta Quest WebXR Connection & Pending Physical Review](#meta-quest-webxr-connection--pending-physical-review)
9. [Headless GLB Asset Pipeline & Blender 4.5 Normal Validation](#headless-glb-asset-pipeline--blender-45-normal-validation)
10. [Testing, Verification & Benchmarks](#testing-verification--benchmarks)
11. [Engineering Boundaries, Known Limitations & Roadmap](#engineering-boundaries-known-limitations--roadmap)
12. [Documentation Index](#documentation-index)
13. [Attribution & Licensing](#attribution--licensing)

---

## Overview & Key Capabilities

**AeroLens** is a self-contained, zero-CDN, local-first propulsion learning studio built on **Three.js r180** and **WebXR**, paired with a renderer-independent **GLB / Blender 4.5 LTS** reference asset pipeline.

| Layer | What Is Implemented | Scope Boundary |
| :--- | :--- | :--- |
| **WebXR & Desktop Studio** (`apps/webxr/`) | Procedural **Turbofan**, **Turbojet**, and **Turboprop** architectures; dedicated desktop aerospace studio layout and physical `1.0 × 1.25 m` in-world VR panel driven by shared controllers; deterministic single-engine lifecycle and GPU disposal. | Browser/WebXR application, **not a native APK**. Desktop checks pass; **physical Quest acceptance is pending**. |
| **Inspection & Guided Learning** | 7 selectable functional modules per engine, longitudinal cutaway through casings/drums/liners, collision-free bounds-separated exploded view, and **5-station manual working-principle tours** per engine. | Generic educational architectures; no commercial manufacturer match or calibrated replica dimensions are claimed. |
| **Virtual Operating Test Bench** | Single-source `1/120 s` fixed-step simulation driving throttle/spool response lags, quasi-steady constant-property Brayton station totals (`Tt3`, `Pt3`, `Tt4`, `T45`, `Tt5`), separate lumped liner-wall thermal lag (`Tw`), schematic airflow arrows, internal cut-plane gas bands, synthesized Web Audio, and an automated `Idle → 75% → Idle` experiment with dual-scale trend plots. | Educational demonstration model with explicitly documented assumptions — **not CFD**, not a compressor-map solver, and not a NASA EngineSim software port. |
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

### Inspection, Component Insight & 5-Station Guided Tours

Switch seamlessly between **Inspect** mode (component picking, cutaway, assembled exterior, and structured 5-station tours) and **Test bench** mode (transient throttle experiments and dual-scale response telemetry):

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/bench-presentation-v2/inspection/turbofan.png" alt="Turbofan assembled exterior in desktop Inspect mode" width="100%" /><br />
      <strong>Assembled Exterior &amp; Module Inspector</strong><br />
      <sub>Restrained aerospace studio lighting, bounds-fitted orbit framing, and one-click access to all seven engine modules.</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/bench-presentation-v2/inspection/component.png" alt="Axial compressor highlighted in cutaway component insight mode" width="100%" /><br />
      <strong>Component Insight &amp; Exact Highlight Restoration</strong><br />
      <sub>Selecting the axial compressor in longitudinal cutaway highlights its stages and explains its thermodynamic role.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/bench-presentation-v2/inspection/guided-tour.png" alt="5-station guided working-principle tour highlighting turbines and shafts" width="100%" /><br />
      <strong>5-Station Manual Working-Principle Tour</strong><br />
      <sub>Data-driven step-by-step tour (Station 4/5: Turbines &amp; Shaft Power) without forcing camera motion; restores prior state on exit.</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/bench-presentation-v2/turbofan-bench-trend.png" alt="Operating response dual-scale trend modal showing HP spool RPM and Tt4 gas temperature over time" width="100%" /><br />
      <strong>Operating Response Experiment &amp; Dual-Scale Trends</strong><br />
      <sub>Automated <code>Idle → 75% → Idle</code> run plotting lagged HP Spool RPM and Tt4 mixed burner gas (°C) on separate labelled scales over the last ≤60 s.</sub>
    </td>
  </tr>
</table>

---

### Bounds-Separated Exploded Inspection

Module separation measures real module bounding boxes and assigns dedicated **upper/depth casing** and **lower/depth shaft** lanes alongside explicit axial core clearances. All **21 module pairs per engine** pass clearance checks with **< 1 px** projected label error, and **exploded view automatically freezes operation and mutes audio** until reassembled and explicitly resumed:

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/bench-presentation-v2/turbofan-separated-oblique.png" alt="Turbofan bounds-separated exploded view with projected module labels" width="100%" /><br />
      <strong>Turbofan — Bounds-Separated (Oblique View)</strong><br />
      <sub>Fan, Compressor, Combustor, Turbine, Exhaust, upper Casing lane, and lower Shafts lane with zero inter-module collision.</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/bench-presentation-v2/turboprop-separated-oblique.png" alt="Turboprop bounds-separated exploded view showing propeller, planetary gearbox, core, twin exhaust, casing, and shafts" width="100%" /><br />
      <strong>Turboprop — Bounds-Separated (Oblique View)</strong><br />
      <sub>Exposes the propeller &amp; 4:1 planetary reduction gearbox, axial compressor, combustor, turbine, twin exhaust ducts, casing, and shafts.</sub>
    </td>
  </tr>
</table>

---

### Spatial WebXR Panel Previews

In immersive VR, desktop overlays hide automatically and a physical **`1.0 × 1.25 m`** high-contrast `1024 × 1280` canvas panel appears ~2 m ahead/right of the user, operable with **both controller rays** across Main Bench, Stations/Wall, View/Sound, and Experiment/Trend pages:

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/bench-presentation-v2/spatial-bench-preview.png" alt="Spatial WebXR test bench preview alongside running cutaway turboprop" width="100%" /><br />
      <strong>Spatial Test Bench Panel (Desktop Preview)</strong><br />
      <sub>Live multi-shaft RPMs, Tt4 readout, ray-interactive throttle slider, Airflow / Gas thermal / Cutaway toggles, and gas temperature scale.</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/submission/screenshots/bench-presentation-v2/spatial-trend-preview.png" alt="Spatial WebXR operating response trends preview" width="100%" /><br />
      <strong>Spatial Operating Response Page (Desktop Preview)</strong><br />
      <sub>Shared dual-scale plot renderer embedded directly on the in-world VR panel for headset trend review.</sub>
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

## Engine Architectures & Geometry Comparison

Each runtime model is uniformly scaled to fit a comfortable tabletop/exhibit envelope (**length ≤ 1.8 m, height ≤ 1.35 m**). Only **one engine** is mounted at a time; switching disposes previous geometries, materials, operating overlays, and audio nodes before instantiating the replacement.

### Geometry, Scaling & Mechanical Drive Hierarchy

| Property | Turbofan | Turbojet | Turboprop |
| :--- | :--- | :--- | :--- |
| **Selectable Modules (7)** | Fan, Compressor, Combustor, Turbine, Exhaust, Casing, Shafts | Inlet & First Rotor, Compressor, Combustor, Turbine, Exhaust, Casing, Shafts | Propeller, Compressor, Combustor, Turbine, Exhaust, Casing, Shafts |
| **Logical Shaft Bindings (`drive-rig.mjs`)** | **HP spool:** 9 compressor rows + first 2 turbine rows + short outer sleeve.<br />**LP spool:** Fan/spinner + last 3 turbine rows + long inner shaft. | **Single Core spool:** Front core rotor + 9 compressor rows + all 5 turbine rows + central shaft. | **Gas Generator:** Front + 9 compressor rows + first 2 turbine rows.<br />**Power Turbine:** Last 3 turbine rows + power shaft + 20-tooth gearbox sun.<br />**Propeller:** Stationary 60-tooth ring → exact **4:1 planetary reduction** (`powerRPM / 4`). |
| **Source Logical Triangles (`Detail: full`)** | 1,732,128 | 1,677,336 | 1,709,800 |
| **Light Visible Triangles (`Detail: light`)** | 477,104 | 458,376 | 491,704 |
| **Light Engine Draw Objects** | 140 *(143 total scene w/ overlays)* | 129 *(132 total scene w/ overlays)* | 236 *(239 total scene w/ overlays)* |
| **Exhibit Scale Factor** | `0.19715224` | `0.20571429` | `0.18873924` |

### Assumed Educational Operating Scenario Parameters

> **All constants below are explicit educational assumptions** (documented in [docs/OPERATING_MODEL.md](docs/OPERATING_MODEL.md)), not manufacturer specifications or cross-engine efficiency rankings. Ambient baseline: `288.15 K`, `101,325 Pa`, `cp = 1005 J/(kg·K)`, `γ = 1.4`, `R = 287 J/(kg·K)`, `LHV = 43 MJ/kg`, `ηc = 0.82`, `ηt = 0.88`, `ηb = 0.98`, `ηm = 0.97`.

| Scenario Parameter | Turbofan | Turbojet | Turboprop |
| :--- | ---: | ---: | ---: |
| **Primary Spool Scale (RPM)** | HP `12,000` | Core `10,000` | Gas Generator `12,000` |
| **Secondary Spool Scale (RPM)** | LP `5,000` | — | Power Turbine `8,000` |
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
    SIM["simulation.mjs<br/>Fixed-step 1/120 s<br/>State machine, spool lags,<br/>Brayton stations, wall lag"]
    BENCH["bench.mjs<br/>Mode, freeze/resume,<br/>Idle->75%->Idle experiment,<br/><=240-sample history"]
    PROJ["operatingProjection<br/>Derived angular rates,<br/>flow ratios, gas K colors,<br/>audio pitch & gain"]

    RIG["drive-rig.mjs<br/>Logical shaft & 4:1<br/>planetary gear animation"]
    FX["operating-effects.mjs<br/>64 core + 32 bypass arrows<br/>& cut-plane gas bands"]
    AUD["engine-audio.mjs<br/>Web Audio dual-oscillator<br/>+ filtered fuel noise"]
    UI["Desktop Inspector &<br/>Spatial 3D WebXR Panel<br/>(Shared commands & plots)"]

    SIM --> PROJ
    SIM <--> BENCH
    PROJ --> RIG
    PROJ --> FX
    PROJ --> AUD
    BENCH --> UI
    SIM --> UI
```

### Key Modeling & Presentation Details

- **Operating Lifecycle & Safety Semantics:** `Off → Starting → Idle / Running → Shutting down → Off`. Starting holds an idle target regardless of pre-selected throttle (`20%` starter ramp → heat addition after `≥ 1 s` and `> 15%` primary speed). Visibility loss or frame gaps `> 5 s` suspend the bench rather than silently fast-forwarding. Entering **Separate (Exploded)** view immediately freezes simulation time/RPM/gas/trends, mutes audio, and latches pause until reassembled and explicitly resumed via **Resume bench**.
- **Quasi-Steady Brayton Station Relations** *(referencing [NASA Glenn Compressor](https://www.grc.nasa.gov/www/k-12/airplane/compth.html), [Burner](https://www.grc.nasa.gov/www/k-12/airplane/burnth.html), [Turbine](https://www.grc.nasa.gov/www/k-12/airplane/powtrbth.html), and [EngineSim](https://www.grc.nasa.gov/www/k-12/airplane/ngnsim7.html) fundamentals)*:
  - Compression stages compute total temperature rise via $T_{\text{out}} = T_{\text{in}}\left[1 + (\text{PR}^{(\gamma-1)/\gamma} - 1)/\eta_c\right]$ and total pressure $P_{\text{out}} = P_{\text{in}} \cdot \text{PR}$.
  - Combustor energy balance solves requested fuel/air ratio $f$ with asymmetric valve lag (`0.7 s` opening / `0.25 s` closing) and computes mixed outlet gas $T_{t4}$ (distinct from local flame temperature).
  - Turbine extraction balances compressor/fan/propeller work demand capped by available expansion down to ambient pressure (`workLimited` tracked in state), producing `T45` and `Tt5`.
  - **Separate Liner-Wall Lag (`Tw`):** Lumped thermal lag $\frac{dT_w}{dt} = k_g(T_{t4} - T_w) - k_a(T_w - T_0)$ (~83 s ambient cooldown when flow stops), kept strictly separate from gas temperatures and never used to falsely glow the outer casing.
- **Schematic Airflow & Cut-Plane Thermal Overlays:**
  - **Flow:** Batched directional filled arrows (**64 core + 32 bypass** on Turbofan; **64 core** on Turbojet/Turboprop) colored teal (core) and blue (bypass). Advection integrates normalized mass flow (`0.08` path cycles per flow-second × visual playback). Cutaway projects arrows cleanly onto the exposed longitudinal passage plane; Turboprop exhaust follows its two Catmull-Rom duct centrelines.
  - **Thermal:** Translucent segmented internal annular gas bands at the cut plane mapped onto a shared **`288–1450 K`** gradient with live `Tt3`, `Tt4`, and `Tt5` callouts (`°C`), leaving source engine materials untouched.
  - **Batched Overhead:** Both overlays together add only **2 single-pass batched draw calls** (≤ 672 triangles) and zero extra lights.
- **Decoupled Visual Playback Speed:** Rotor phase increments scale physical angle deltas by `0.005 × visualPlayback` (200× slow-down at `1×` so individual blade motion is readable) without altering simulation time, instrument RPM, temperatures, or audio pitch.
- **Original Local Web Audio Synthesis:** Dual oscillators (`60 + primaryRPM/60 × 3 Hz`, `40 + secondaryRPM/60 × 4 Hz`) plus fuel-ratio-modulated filtered noise — zero third-party audio samples, initialized strictly on user gesture with smooth parameter ramps and clean suspension/disposal.

---

## System Architecture & Repository Layout

```text
AEROLENS/
├── apps/
│   ├── webxr/                         # Local Three.js r180 + WebXR studio & production bundler
│   │   ├── src/
│   │   │   ├── simulation.mjs         # Fixed-step 1/120 s thermodynamic & spool dynamics kernel
│   │   │   ├── bench.mjs              # Bench state, freeze/resume safety, experiment & <=240 history
│   │   │   ├── bench-display.mjs      # Shared station formatting & dual-scale trend plot renderer
│   │   │   ├── bench-visuals.mjs      # Cut-plane gas bands, Tt3/Tt4/Tt5 callout anchors & legends
│   │   │   ├── operating-effects.mjs  # Batched directional core/bypass airflow arrows & cutaway sync
│   │   │   ├── flow-paths.mjs         # Annular passage envelopes & turboprop twin exhaust splines
│   │   │   ├── drive-rig.mjs          # Multi-spool & 4:1 planetary gearbox kinematic bindings
│   │   │   ├── engine-audio.mjs       # Local Web Audio dual-oscillator + filtered noise synthesizer
│   │   │   ├── separation.mjs         # Bounds-based 7-module separation & collision-free lanes
│   │   │   ├── learning.mjs           # Data-driven 5-station working-principle tours (3 engines)
│   │   │   ├── runtime.mjs            # Scene lifecycle, cutaway clipping, picking, GPU disposal
│   │   │   ├── panel.mjs              # Physical 1.0 x 1.25 m (1024x1280) in-world WebXR panel
│   │   │   ├── xr-session.mjs         # WebXR session lifecycle, local-floor fallback & dual rays
│   │   │   ├── framing.mjs            # Bounds-fitted desktop camera framing & recenter logic
│   │   │   ├── runtime-style.mjs      # Restrained studio lighting, materials & highlight restore
│   │   │   ├── design.mjs             # Shared aerospace studio design tokens & layout helpers
│   │   │   ├── main.mjs               # Desktop inspector/action dock & unified event controller
│   │   │   └── engines/               # Extracted procedural gas & shaft/propeller builders
│   │   ├── scripts/                   # dev.mjs, build.mjs, serve.mjs, extract-engines.mjs
│   │   └── tests/                     # 39 Node tests + Edge browser/bench/separation/perf suites
│   └── AeroLens/                      # Reserved placeholder for future Unity/C#/OpenXR route
├── asset-pipeline/                    # Renderer-independent turbofan builder & GLB/manifest pipeline
│   ├── cli/                           # export.mjs, audit-existing.mjs
│   ├── src/                           # builders/turbofan.mjs, identity.mjs, export.mjs, manifest.mjs, validate.mjs
│   └── tests/                         # 7 round-trip, schema & upstream-equivalence tests
├── assets/
│   ├── blender/                       # Blender 4.5 LTS source-free-v1 candidate, audits & Cycles renders
│   └── generated/                     # Rebuildable GLB/manifest output (git-ignored)
├── docs/
│   ├── evidence/                      # Hash-verified JSON verification, separation & performance logs
│   ├── submission/                    # Argon handoff, demo script, reviews & screenshot galleries
│   └── *.md                           # Operating model, bench presentation, Blender audits & setup docs
├── tools/                             # Quest ADB connector, Blender audit/normal/emission suites, verifiers
├── upstream/
│   ├── mechanica.lock.json            # Exact upstream commit pin & dependency-lock SHA-256
│   └── mechanica/                     # Independent pinned checkout & node_modules (git-ignored)
└── third-party/                       # Attribution notices & unmodified MIT licenses
```

---

## Getting Started

### Prerequisites

- **Node.js `>= 24`** (developed and verified on Node `24.19.0`, npm `11.17.0`).
- **Windows PowerShell** (setup and Quest helper scripts use `.ps1`; core Node scripts in `apps/webxr/` and `asset-pipeline/` are standard ESM `.mjs`).
- *Optional:* **Blender `4.5.15 LTS`** for running the full Blender GLB audit and Cycles render suite.
- *Optional:* **Meta Quest headset + USB data cable + Android Platform Tools (`adb`)** for physical WebXR loopback testing.

### 1. First-Time Setup on a Fresh Clone

AeroLens reuses the pinned **Three.js `0.180.0`** and **Ajv `8.20.0`** installation from `upstream/mechanica/node_modules` (verified by SHA-256 in `upstream/mechanica.lock.json`) rather than duplicating `node_modules` inside `apps/webxr` or `asset-pipeline`:

```powershell
# 1. Clone and verify the pinned upstream checkout (no dependency install yet)
powershell -NoProfile -File .\tools\Setup-Upstream.ps1

# 2. Install locked upstream dependencies
Set-Location .\upstream\mechanica
npm.cmd ci
Set-Location ..\..

# 3. Verify the pinned checkout and lockfile hashes
powershell -NoProfile -File .\tools\Setup-Upstream.ps1 -VerifyOnly
```

> If you already have the pinned `upstream/mechanica/node_modules` installed in your local workspace, skip straight to Step 2 — no extra `npm install` is needed.

### 2. Launch the WebXR & Desktop Studio

From the repository root:

```powershell
npm.cmd --prefix apps/webxr run dev
```

Open **`http://localhost:5173/`** in your browser. (`dev` builds the static bundle and serves it on loopback `127.0.0.1:5173`. Stop with `Ctrl+C` and restart after source edits.)

For a standalone **production build** (`apps/webxr/dist/`, 33 files with `build-manifest.json` and bundled MIT licenses):

```powershell
npm.cmd --prefix apps/webxr run build
npm.cmd --prefix apps/webxr start
```

> Always serve over HTTP (`http://localhost:5173/`); opening `dist/index.html` directly via `file://` is unsupported.

### 3. Run the Headless Turbofan GLB Exporter & Audit

```powershell
# Export assets/generated/turbofan/turbofan.glb + turbofan.components.json + validation.json
node asset-pipeline/cli/export.mjs

# Audit the saved GLB bundle against hashes, topology, hierarchy, and manifest schema
node asset-pipeline/cli/audit-existing.mjs
```

---

## Controls & Interaction Reference

Both the **Desktop Studio** (mouse + inspector/action dock) and **Spatial WebXR** (dual controller triggers casting rays onto engine modules and the `1.0 × 1.25 m` in-world panel) invoke the exact same state controllers:

| Control / Mode | Behavior |
| :--- | :--- |
| **Turbofan / Turbojet / Turboprop** | Disposes active engine meshes, overlays, and audio; mounts the selected architecture cleanly in assembled rest state (`Off`). |
| **Inspect / Test bench** | Switches between architectural exploration (module insight & 5-station guided tours) and the live operating test bench. |
| **Start guided tour** | Steps manually through 5 working-principle stations per engine with assembly highlights; restores prior view on exit without forcing camera movement. |
| **Start / Stop / Pause / Resume** | Runs the `Off → Starting → Idle/Running → Shutting down → Off` cycle; explicitly pauses or resumes the fixed-step simulation clock. |
| **Commanded throttle (`0%–100%`)** | Drives lagged fuel valve and coupled spool RPM/temperature transients across all relevant shafts. |
| **Airflow / Gas thermal** | Toggles batched core/bypass directional arrows and cutaway internal gas temperature bands (`288–1450 K`) with live `Tt3`/`Tt4`/`Tt5` labels. |
| **Sound & Visual playback** | Enables local Web Audio synthesis (volume/mute) and adjusts visual slow-motion playback independently of model RPM, time, and pitch. |
| **Experiment / trend** | Runs the bounded `Idle (3 s) → 75% (12 s) → 0% (12 s)` sequence and opens the dual-scale primary RPM & `Tt4 (°C)` response dialog. |
| **Cutaway** | Real-time longitudinal clipping plane across casings, internal drums, liners, and operating overlays; excludes clipped surfaces from ray picking. |
| **Separate / Reassemble** | Animates all 7 functional modules into verified collision-free lanes with projected labels; automatically freezes bench operation and mutes audio. |
| **Reset / Recenter / Next part** | `Reset` restores exact assembled rest transforms; `Recenter` places the exhibit ahead of horizontal gaze without moving the headset; `Next part` cycles modules. |
| **Detail: light / full** | Switches between optimized runtime geometry (~458k–492k tris) and full-detail source geometry (~1.68M–1.73M tris). |
| **Diagnostics (Record / Save test)** | Records local frame-interval and capability telemetry (≤ 300 samples / ≤ 1 MiB) and opens Connection Details / Spatial Preview. |

---

## Meta Quest WebXR Connection & Pending Physical Review

AeroLens connects to a USB-tethered **Meta Quest** over ADB loopback reverse forwarding (`http://localhost:5173/`), which qualifies as a [W3C trustworthy secure context](https://www.w3.org/TR/secure-contexts/#is-origin-trustworthy) for WebXR without requiring self-signed TLS certificates or insecure-origin flags:

1. Start the local studio server: `npm.cmd --prefix apps/webxr run dev`
2. Connect the Quest with a USB data cable, enable **Developer Mode**, and approve **USB debugging** inside the headset.
3. In a second PowerShell window at the repository root, run:
   ```powershell
   .\tools\Connect-QuestWebXR.ps1 -OpenBrowser
   ```
   *(Executes `adb reverse tcp:5173 tcp:5173` and verifies forwarding; supports `-Serial <QuestSerial>` and `-AdbPath`.)*
4. Open **`http://localhost:5173/`** in **Meta Quest Browser** and select **Enter VR**.

### Pending 5-Point Physical Quest Review Gate

Desktop automation and XR lifecycle mocks pass, but **physical headset acceptance remains an unpassed delivery gate** ([full checklist in `docs/BENCH_PRESENTATION.md`](docs/BENCH_PRESENTATION.md#exact-physical-quest-review---pending)):

1. Confirm immersive VR entry/exit, dual controller rays, and desktop/spatial UI visibility switching on physical hardware.
2. Exercise **Test bench** (`0% → 75% → 0%` throttle) with Airflow, Gas thermal, and Cutaway active; verify overlay legibility and decoupled visual playback.
3. Verify all spatial sub-pages (**Stations/wall**, **View/sound**, **Experiment/trend**) across all three engines.
4. Test **Separate / Workspace / Reassemble / Resume bench / Reset / Recenter** for comfort and zero forced head motion.
5. Audition synthesized **Sound** at low volume (startup/idle/load/coast, switching, suspend/re-entry) and capture **≥ 30 s per-engine** Diagnostics recordings under `.local/webxr-measurements/*.json`.

---

## Headless GLB Asset Pipeline & Blender 4.5 Normal Validation

Independent of the WebXR procedural runtime, AeroLens maintains a strictly audited **editable reference asset pipeline** for future static refinement and downstream engine import:

- **Deterministic GLB + Sidecar Manifest (`asset-pipeline/`):** Exports `turbofan.glb` (**5,037,832 bytes**, byte-identical across runs) and `turbofan.components.json` (Schema `v0.1.0`, `extras.stableId`, rest local/world matrices, 15 rotor groups, 240 host-attached combustor liner markings). Verified against the untouched upstream numeric fixture with maximum world-matrix error **`5.55e-16`** and all 1,732,128 logical triangles accounted for.
- **Blender 4.5.15 LTS Emission Audit Fix ([docs/BLENDER_EMISSION_FIX.md](docs/BLENDER_EMISSION_FIX.md)):** Diagnosed Blender's glTF importer folding grayscale emissive factors into `Emission Strength` + white `Emission Color`, replacing raw socket equality with effective-emission equivalence across all 25 materials without loosening tolerances.
- **Blender 4.5.15 LTS Normal-Storage Correction ([docs/BLENDER_NORMAL_INVESTIGATION.md](docs/BLENDER_NORMAL_INVESTIGATION.md)):**
  - **Root cause:** 20 shared meshes (reused by 836 objects; 864 failing corners across 18 blade/vane meshes plus spinner/rear-cone poles) suffered precision/pole loss under Blender's legacy `INT16_2D` fan-space normal encoding.
  - **Versioned fix (`source-free-v1`):** Writes exact matched GLB corner vectors into Blender 4.5's `FLOAT_VECTOR` free-normal attribute for only those 20 failing datablocks — preserving topology, UVs, sharpness, material indices, and all 256 inherited pole triangles untouched.
  - **Verified result:** Zero corner-normal error on all 20 corrected meshes; maximum error across all 141 meshes is **`0.000901`** (below the unchanged `0.001` gate), passing full save/reopen verification in `assets/blender/turbofan-source-free-v002/`.

---

## Testing, Verification & Benchmarks

### Full Verification Suite (Run in Order)

```powershell
# 1. Upstream engine suite (prepares the independent geometry fixture for 7 architectures)
npm.cmd --prefix upstream/mechanica run test:engines

# 2. WebXR application unit & integration suite (39 tests: simulation, bench, drive-rig, audio, separation, XR mocks)
npm.cmd --prefix apps/webxr test

# 3. Asset pipeline export, schema & GLB round-trip suite (7 tests)
npm.cmd --prefix asset-pipeline test

# 4. Production build (33-file dist/ + SHA-256 build-manifest.json)
npm.cmd --prefix apps/webxr run build

# 5. Headless Edge browser suites (run in a second terminal while `apps/webxr` dev/start server is running)
npm.cmd --prefix apps/webxr run test:browser
npm.cmd --prefix apps/webxr run test:bench
npm.cmd --prefix apps/webxr run test:separation
npm.cmd --prefix apps/webxr run test:performance

# 6. Preservation, evidence & package integrity verifier
node tools/Verify-BenchPresentation.mjs
```

### Verification Summary

| Suite | Scope | Result |
| :--- | :--- | :--- |
| **Upstream Engine Suite** | 7 upstream architectures, 1,835 turbofan pieces, deterministic reassembly | **Passed** |
| **WebXR App Suite (`apps/webxr test`)** | Simulation accuracy, 30/72/120 Hz equivalence, Brayton energy balance, wall lag, shaft/gear ratios, audio/effects disposal, XR mocks | **39 passed, 0 failed** |
| **Asset Pipeline Suite** | Upstream buffer equivalence, identities, host attachments, GLB load/readback, schema validation | **7 passed, 0 failed** |
| **Headless Edge Browser & Bench Suites** | All 3 running engines, real-RAF rotor/arrow advection, thermal/off/cutaway gating, Resume flow, spatial ray commands, responsive narrow layout | **Passed** |
| **Multi-Angle Separation Suite** | All **21 module pairs/engine**, 3 animated reassembly cycles + 8 Node cycles/engine, **< 1 px** label projection error, 9 separated + 3 reassembled captures | **Passed** |
| **Blender 4.5.15 LTS Audit & Regressions** | 15 Python tests (9 emission + 6 normal), 5 installed-Blender checks, 141-mesh save/reopen audit | **Passed** *(visual sign-off pending)* |

### Matched Desktop Performance Comparison

Measured on isolated headless Microsoft Edge (`1600×1000`, `DPR 1`, `Detail: light`, assembled longitudinal cutaway, sound off, `3 s` warm-up + `5 s` actual `requestAnimationFrame`), comparing checkpoint `1ec8fe0` (*Before*) against the current bench presentation (*After*) with **both Airflow and Gas thermal overlays active**:

| Engine (Operating + Both Overlays) | Before FPS / p95 ms | After FPS / p95 ms | After Max ms / Gaps > 25 ms | Scene Draw Calls |
| :--- | :---: | :---: | :---: | :---: |
| **Turbofan** | `59.9` / `16.8 ms` | `59.9` / `16.8 ms` | `16.8 ms` / `0` | `143` *(unchanged)* |
| **Turbojet** | `59.9` / `16.8 ms` | `57.9` / `16.8 ms` | `50.1 ms` / `9` | `132` *(unchanged)* |
| **Turboprop** | `59.9` / `16.8 ms` | `59.7` / `16.8 ms` | `33.2 ms` / `1` | `239` *(unchanged)* |

> **Benchmark Boundary:** Inspection mode stayed `~59.9 FPS / 16.8 ms p95` in both versions. This is a short VSync-limited desktop comparison; intermittent desktop tail gaps on Turbojet/Turboprop are preserved transparently in [docs/evidence/2026-11-02-bench-presentation-performance-after.json](docs/evidence/2026-11-02-bench-presentation-performance-after.json) and do **not** predict sustained Meta Quest stereo XR frame pacing.

---

## Engineering Boundaries, Known Limitations & Roadmap

AeroLens keeps explicit, documented boundaries between verified software behavior and unverified physical/hardware claims:

- **Physical VR & Audio Audition Pending:** Headset entry/exit, controller ergonomics, panel/overlay text legibility in stereo, sustained 72 Hz thermal pacing, and live audible synthesis quality await physical Quest testing.
- **Educational Physics Scope:** Constant-property Brayton relations and first-order control lags illustrate coupled spool/thermal response without calibrated compressor maps, shaft inertia (`J·dω/dt`), surge margin, thrust/nozzle solvers, altitude effects, or certified fuel consumption.
- **Schematic Overlays:** Core/bypass arrows and internal cut-plane gas bands are teaching visualizations, **not CFD** or volumetric flame/cooling-film simulations.
- **Geometric & Visual Refinements Deferred:** Cutaway planes have uncapped open section edges; the shared multi-spool turbine support drum remains static/unresolved; cosmetic pipe ends and sparse lathe rings remain deferred; 240 misaligned decorative combustor discs are hidden in the runtime without mutating source geometry.
- **Separate Future Unity Route:** `apps/AeroLens/` is reserved for a separate future **Unity / C# / OpenXR** native route once the Blender candidate master receives visual approval.

---

## Documentation Index

| Area | Document | Description |
| :--- | :--- | :--- |
| **Current Build** | [docs/BENCH_PRESENTATION.md](docs/BENCH_PRESENTATION.md) | Latest presentation pass, flow/thermal spec, benchmarks & 5-point Quest checklist |
| **Physics & Model** | [docs/OPERATING_MODEL.md](docs/OPERATING_MODEL.md) | Complete equations, NASA Glenn/EngineSim references, constants & drive hierarchy |
| **WebXR App** | [apps/webxr/README.md](apps/webxr/README.md) | App launch commands, build manifest, test commands & resource ownership |
| **Quest & Controls** | [docs/WEBXR_DEADLINE.md](docs/WEBXR_DEADLINE.md) | USB ADB reverse forwarding guide, controls & triangle/scale breakdown |
| **Project Status** | [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) | Full chronological checkpoint log, verified checks & next reviewable tasks |
| **Environment Setup** | [docs/SETUP.md](docs/SETUP.md) | Fresh machine baseline recovery, pinned upstream setup, Blender & Unity guides |
| **Submission Docs** | [docs/submission/ARGON_HANDOFF.md](docs/submission/ARGON_HANDOFF.md) · [SUBMISSION_SUMMARY.md](docs/submission/SUBMISSION_SUMMARY.md) · [DEMO_SCRIPT.md](docs/submission/DEMO_SCRIPT.md) | Submission handoff, summary & presenter walkthrough script |
| **Asset Pipeline** | [asset-pipeline/README.md](asset-pipeline/README.md) · [docs/TURBOFAN_ASSET_AUDIT.md](docs/TURBOFAN_ASSET_AUDIT.md) | Headless turbofan builder, schema `v0.1.0` manifest & optimization audit |
| **Blender Audits** | [docs/BLENDER_VALIDATION.md](docs/BLENDER_VALIDATION.md) · [docs/BLENDER_NORMAL_INVESTIGATION.md](docs/BLENDER_NORMAL_INVESTIGATION.md) · [docs/BLENDER_EMISSION_FIX.md](docs/BLENDER_EMISSION_FIX.md) | Blender 4.5 LTS validation, `source-free-v1` normal fix & emission root-cause analysis |
| **History** | [docs/OPERATING_BENCH.md](docs/OPERATING_BENCH.md) · [docs/WEBXR_REDESIGN.md](docs/WEBXR_REDESIGN.md) · [docs/DEADLINE_BRIEF.md](docs/DEADLINE_BRIEF.md) | Preserved milestone handoffs & scope brief |

---

## Attribution & Licensing

- **Mechanica** by Pouyan Jahangiri / [PouyanJay/mechanica](https://github.com/PouyanJay/mechanica) — pinned at commit `a1d52be81b5e9ea125df337a3b30039ff996edc8`, **MIT License** ([third-party/mechanica.LICENSE](third-party/mechanica.LICENSE)). Derived procedural engine builders and deterministic airflow seeding carry full provenance headers and ship with unmodified MIT notices.
- **Three.js `r180`** — **MIT License** (bundled locally in `apps/webxr/dist/` alongside `three.LICENSE`).
- **NASA Glenn Research Center / EngineSim** — Referenced for educational Brayton-cycle station thermodynamics ([docs/OPERATING_MODEL.md](docs/OPERATING_MODEL.md)); AeroLens is not an EngineSim software port.
- **Audio & UI:** Synthesized Web Audio uses zero third-party samples; desktop/spatial UI uses zero external font, CDN, or UI framework dependencies.

See **[third-party/NOTICE.md](third-party/NOTICE.md)** for full third-party license and provenance details before redistributing derived geometry or code.
