# Contributing to AeroLens

Thank you for helping improve **AeroLens**!

## Quick Setup (Windows, macOS, or Linux)

1. Install **Node.js >= 24**.
2. Clone the repository and install the pinned standalone dependencies (`three@0.180.0`, `ajv@8.20.0`):
   ```bash
   npm install
   npm run bootstrap:standalone
   ```
   *(If you are working on the upstream geometry fixture or full Blender/GLB parity checks on Windows, use `powershell -NoProfile -File .\tools\Setup-Upstream.ps1` and `npm --prefix upstream/mechanica ci` instead.)*
3. Launch the local studio at `http://localhost:5173/`:
   ```bash
   npm run dev
   ```

## Before Opening a Pull Request

Run the verification suite and confirm everything passes:

```bash
# Standalone WebXR unit & integration tests (works on any OS)
npm run test:standalone

# Full WebXR suite including upstream fixture equivalence (requires upstream/mechanica)
npm test

# Asset pipeline tests (requires upstream/mechanica)
npm run test:pipeline

# Production bundle check (outputs apps/webxr/dist/)
npm run build
```

## Engineering Conventions

- **Keep scientific & verification claims honest:** AeroLens is an educational Brayton-cycle studio — do not label assumed scenario outputs as calibrated engine performance, CFD, or physical Meta Quest measurements unless actually measured on hardware.
- **Preserve reference assets & historical evidence:** Keep `asset-pipeline/src`, `assets/blender/`, and dated `docs/evidence/` snapshots intact unless intentionally running a new versioned audit.
- **Keep `apps/webxr/dist/` subpath-safe:** Use relative URLs (`./...`) in `apps/webxr/index.html` so builds work identically on `http://localhost:5173/` and GitHub Pages (`https://sanjeev-builds.github.io/AEROLENS/`).
- **Zero CDN / offline-first:** Do not add external font, CDN, or runtime network dependencies to `apps/webxr/`.
