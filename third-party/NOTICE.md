# Third-party notices

Mechanica by Pouyan Jahangiri / PouyanJay: https://github.com/PouyanJay/mechanica

Inspected revision: `a1d52be81b5e9ea125df337a3b30039ff996edc8`.

Mechanica code and derived procedural geometry must travel with the unmodified [MIT license](mechanica.LICENSE). Preserve its copyright notice in copied code and source/binary asset delivery bundles. This notice records provenance; no manufacturer affiliation or replica accuracy is implied.

The local review snapshot also retains upstream `LICENSE` and `vendor/shadcn-tailwind-4.13.0.LICENSE.md`. If copying that stylesheet or its substantial portions, retain its shadcn license. Dependency packages retain their own licenses; inventory those actually bundled when implementing the exporter and Unity app. AeroLens's own license has not been selected.

The turbofan builder and catalog under `asset-pipeline/src/` derive from the pinned Mechanica source and carry provenance headers. The exporter copies the Mechanica and installed Three.js MIT licenses beside each generated GLB. No shadcn UI code or stylesheet is included in the geometry export. Ajv is used locally to validate the manifest and is not bundled in the GLB.

The deadline WebXR application reuses this turbofan builder and derives `apps/webxr/src/engines/` from the same pinned gas-engine and mechanical source. The production output includes unmodified `mechanica.LICENSE` and `three.LICENSE` beside `index.html`. Three.js r180 core, OrbitControls and RoomEnvironment are bundled locally. No React, shadcn or external UI/font package is included in this application.
