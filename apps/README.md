# Application implementation

`webxr/` contains the implemented three-engine deadline application. Run `npm.cmd --prefix apps/webxr run dev` from the repository root. [Launch, controls and checks](webxr/README.md); [Quest connection and submission handoff](../docs/WEBXR_DEADLINE.md). Desktop verification passes; physical Quest acceptance remains pending. This route is WebXR, not a native package.

The separate future `apps/AeroLens/` is reserved for Unity, to be created by the installed Unity Editor after its version and XR package compatibility are selected and recorded. No Unity project has been generated or built yet.

Commit `Assets/` with `.meta` files, `Packages/manifest.json`, `Packages/packages-lock.json` and `ProjectSettings/`, including `ProjectVersion.txt`. Do not copy Mechanica's web application into this directory.
