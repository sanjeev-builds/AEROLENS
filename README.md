# AeroLens

Aircraft-engine learning studio with a completed local **WebXR deadline build** for turbofan, turbojet and turboprop, now with separate desktop/spatial layouts and five-station manual learning tours. Desktop checks pass; physical Quest validation is pending. This browser implementation is not an APK. The future Unity/C#/OpenXR route remains separate; no Unity application has been created.

Launch from this repository: `npm.cmd --prefix apps/webxr run dev`, then open `http://localhost:5173/`. See [the application README](apps/webxr/README.md), [Quest USB connection and implemented controls](docs/WEBXR_DEADLINE.md), and [Argon's submission handoff](docs/submission/ARGON_HANDOFF.md). No installation is needed with this workspace's existing dependencies. No external deployment or remote push has occurred.

Current build adds a connected educational **Test Bench**: start/stop and lagged throttle/spools, station readings, schematic flow/thermal overlay, synthesized sound, bounded experiment/trend and bounds-separated inspection. [Current operating handoff and physical Quest checklist](docs/BENCH_PRESENTATION.md), [equations, primary references and assumptions](docs/OPERATING_MODEL.md). The earlier [visual and learning handoff](docs/WEBXR_REDESIGN.md) is preserved history.

Read [project status](docs/PROJECT_STATUS.md), [local setup](docs/SETUP.md) and the [bounded turbofan milestone](docs/TURBOFAN_EXPORT_MILESTONE.md).

The **2026-11-01 saved-asset and corrected Blender audits pass**. [Normal investigation](docs/BLENDER_NORMAL_INVESTIGATION.md) established a versioned source-vector storage correction for 20 imported meshes. An editable candidate, three final views, and a separate UNAPPROVED diagnostic scene/eight views are available; visual approval is pending. See [measured asset audit and optimization plan](docs/TURBOFAN_ASSET_AUDIT.md) and [the Blender validation handoff](docs/BLENDER_VALIDATION.md).

| Path | Purpose |
| --- | --- |
| `apps/webxr/` | Local three-engine WebXR application, production build and regression checks |
| `apps/AeroLens/` | Reserved future Unity application, separate from the WebXR route |
| `asset-pipeline/` | Renderer-independent turbofan builder, GLB/manifest exporter and round-trip tests |
| `assets/blender/` | Editable refinement sources |
| `assets/generated/` | Rebuildable export output, ignored |
| `upstream/mechanica.lock.json` | Exact upstream revision and dependency-lock hash |
| `upstream/mechanica/` | Independent, ignored Git checkout at the pin, with installed dependencies |
| `.local/mechanica-review/` | Ignored, hash-verified connector snapshot for source review; not a Git checkout |
| `third-party/` | Retained attribution and license |

`AeroLens_End_to_End_Plan.md` was absent during initial inspection. The [deadline brief](docs/DEADLINE_BRIEF.md) records current scope. The three engines are procedural in the deadline application; only the generic turbofan has completed the separate GLB/Blender pipeline milestone. Commercial references are undecided; no manufacturer match or measured resemblance is claimed.

No assets were purchased, application published, remote pushed, or large system application installed. See [third-party notices](third-party/NOTICE.md) before distributing derived geometry or code.

Run `node asset-pipeline/cli/export.mjs` from the repository root. See [pipeline commands and limitations](asset-pipeline/README.md) for the generated paths and tests.
