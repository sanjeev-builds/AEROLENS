# AeroLens

Aircraft-engine learning studio targeting standalone Meta Quest 3 with Unity, C# and OpenXR. This repository contains the development foundation and a tested headless generic-turbofan GLB exporter. A Unity application has not been created yet.

Read [project status](docs/PROJECT_STATUS.md), [local setup](docs/SETUP.md) and the [bounded turbofan milestone](docs/TURBOFAN_EXPORT_MILESTONE.md).

The **2026-11-01 saved-asset and corrected Blender audits pass**. [Normal investigation](docs/BLENDER_NORMAL_INVESTIGATION.md) established a versioned source-vector storage correction for 20 imported meshes. An editable candidate, three final views, and a separate UNAPPROVED diagnostic scene/eight views are available; visual approval is pending. See [measured asset audit and optimization plan](docs/TURBOFAN_ASSET_AUDIT.md) and [the Blender validation handoff](docs/BLENDER_VALIDATION.md).

| Path | Purpose |
| --- | --- |
| `apps/` | Future Unity application, separate from upstream |
| `asset-pipeline/` | Renderer-independent turbofan builder, GLB/manifest exporter and round-trip tests |
| `assets/blender/` | Editable refinement sources |
| `assets/generated/` | Rebuildable export output, ignored |
| `upstream/mechanica.lock.json` | Exact upstream revision and dependency-lock hash |
| `upstream/mechanica/` | Independent, ignored Git checkout at the pin, with installed dependencies |
| `.local/mechanica-review/` | Ignored, hash-verified connector snapshot for source review; not a Git checkout |
| `third-party/` | Retained attribution and license |

`AeroLens_End_to_End_Plan.md` was absent during initial inspection. The supplied brief is the current scope reference. Three detailed aircraft engines remain the product requirement; only the generic turbofan is in the first pipeline milestone. Commercial references are undecided. The desired 75–85% resemblance is an aspiration, not measured accuracy.

No assets were purchased, application published, remote pushed, or large system application installed. See [third-party notices](third-party/NOTICE.md) before distributing derived geometry or code.

Run `node asset-pipeline/cli/export.mjs` from the repository root. See [pipeline commands and limitations](asset-pipeline/README.md) for the generated paths and tests.
