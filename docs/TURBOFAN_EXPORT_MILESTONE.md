# First bounded implementation milestone: generic turbofan round trip

Status: **Node builder/export/load path implemented and tested**. See [pipeline usage](../asset-pipeline/README.md) and [current status](PROJECT_STATUS.md). Upstream engine checks pass; browser launch is blocked by Vite's Windows child-process call in this execution environment, and existing upstream lint errors remain. The export uses an explicitly tested Node Blob reader instead of the browser adapter originally proposed below. Native `.mjs` is used instead of a new TypeScript compilation step. Blender/Unity imports, Khronos conformance validation and Quest checks remain pending. The full AeroLens end-to-end plan is unavailable.

The design sections below retain the original milestone contract. Actual commands, source files, measured counts, known inherited geometry diagnostics and completed/pending gates are recorded in the linked usage/status documents; proposal language does not imply those pending checks succeeded.

## Confirmed source contract

At commit `a1d52be81b5e9ea125df337a3b30039ff996edc8`, `engine-scene.tsx` contains the turbine builder inside a React effect. `material`, `lathe`, `cyl`, `ring`, `blade`, `blades`, `bolts` and `pipe` construct Three.js geometry. Blade rings and bolts use `InstancedMesh`; the combustor also contains 240 circle instances attached to its liner. Those circles are surface markings, not actual drilled holes.

The seven turbofan catalog IDs are `fan`, `compressor`, `combustor`, `turbine`, `nozzle`, `casing`, `shaft`. Groups use `userData.id`; descendant meshes receive `userData.part`; `pieceName` supplies labels, `inventoryFlat` affects presentation, and `attachTo` currently stores a runtime mesh UUID. `ExplosionController` enumerates every mesh/instance and assigns `${part}:${serial++}` identities. Those identities are repeatable only while traversal order remains unchanged, so they are unsuitable as durable authored IDs.

`captureHome()` uses `source.matrixWorld * instanceMatrix` for instances and `source.matrixWorld` for ordinary meshes. The display representation is flat, world-space batches. Export the original assembly hierarchy, not both the original root and those duplicate batches. Host decorations must follow their host but remain excluded from the count of independent pieces.

The source engine axis is X, with inlet at negative X and exhaust at positive X. Lathe/cylinder geometry is rotated at construction time; blade-group origins sit at stage X positions. Most component-group origins are not their geometric centers; `userData.anchor` is a label anchor, not a reviewed mechanical pivot. Preserve authored transforms first and model explicit pivots separately.

The animation loop rotates groups in the `rotors` array about local X. The default fan rate is 0.7, most compressor groups use 1.1, and turbine groups set illustrative rates of 1.1 or 0.7. There is no exported AnimationClip. Shafts, hubs and discs are not a complete mechanically coupled spool hierarchy. Reconstruct and review relationships before teaching them as physical behavior.

`SectionRendering` sets clip planes and patches `MeshStandardMaterial.onBeforeCompile` for matte interior back faces. It creates no cap mesh. Airflow is animated additive lines/points outside the engine root, explicitly schematic rather than CFD. Browser lighting, environment maps, UI labels and procedural shader behavior are not part of the engine geometry asset.

## Builder boundary

Create `asset-pipeline/src/builders/turbofan.ts` with a proposed API:

```typescript
buildTurbofan(options): {
  root: THREE.Group;
  components: ComponentDefinition[];
  pieces: PieceDefinition[];
  rotors: RotorDefinition[];
  materials: MaterialDefinition[];
  dispose(): void;
}
```

Renderer-independent means it may depend on Three.js math/geometry/material classes, but imports no React, DOM, WebGLRenderer, OrbitControls, RoomEnvironment or application state. It must build synchronously at canonical rest pose with no selected/hidden parts, clipping, time or browser side effects. Move labels, statistics, rendering and controller setup to adapters. Preserve the upstream numeric fixture as the initial comparison oracle; replace its source-string slicing with imports only when that comparison is established.

Assign semantic IDs at creation: for example `tf01.compressor.stage01.rotor.blade000`, `tf01.compressor.stage01.stator.vane000`, and explicit fastener-ring IDs. Avoid runtime UUIDs, material UUIDs and global traversal serials in the external contract. Record a versioned mapping from upstream diagnostic IDs to authored IDs for the pinned baseline. Group labels and lesson references remain based on component IDs.

## Smallest export path

Use **glTF 2.0 binary (`turbofan.glb`) plus `turbofan.components.json`, a validation report and MIT attribution**. Pin Three.js and its exporter to upstream's resolved `0.180.0`; do not mix exporter revisions. Start with standard metallic/roughness materials, no compression or optional instancing requirement, and no exported lights, cameras, studio, UI, airflow or display batches.

1. Build at canonical rest; call `updateWorldMatrix(true, true)` before reading transforms.
2. Create an export copy preserving all component and stage parents. Replace each instance batch with a group at the source mesh's local transform and a named child `Mesh` per instance, sharing geometry/material references. The child local transform is the instance matrix; its world transform must equal `source.matrixWorld * instanceMatrix`. Ordinary meshes retain their local transforms. Resolve `attachTo` into a stable host-piece ID and preserve its home-relative transform.
3. Put each stable node ID in both node `name` and JSON-safe `userData`/glTF extras. Strip transient Three.js objects, UUID links and shader callbacks. Keep a separate manifest because importers may strip extras, rename nodes or flatten parents. Do not rely on node array indices remaining stable across Blender edits.
4. Use a thin **browser export adapter** calling `GLTFExporter.parseAsync` with binary output and all authored geometry included. It can use the pure builder without constructing a renderer. A preview renderer is separate. The pinned [Three r180 exporter source](https://raw.githubusercontent.com/mrdoob/three.js/r180/examples/jsm/exporters/GLTFExporter.js) uses `FileReader` even for texture-free GLB output; this machine's Node reports `FileReader` undefined. Therefore a bare Node export is not assumed to work. Add a separately tested file-I/O adapter later if CLI automation is needed; avoid a full DOM mock as the production design.
5. Save GLB, manifest, validation report and license together. Verify every expected ID against the serialized asset, not just the builder in memory. Geometry sharing in the written GLB must be measured; do not assume the exporter deduplicates everything.

glTF can carry authored animation clips, but this path deliberately exports a **static assembled asset**. A Three.js render loop and custom shaders do not become animations just because geometry is exported. Unity requires an installed importer such as [glTFast](https://github.com/atteneder/glTFast) or [UnityGLTF](https://github.com/KhronosGroup/UnityGLTF); select and pin one when Unity is available. No importer has been installed or tested here.

## Proposed component-manifest schema v0.1

This is the proposed data contract, not a claim that a JSON Schema validator exists yet. Implement the formal schema and validator in this milestone.

| Field | Required contract |
| --- | --- |
| `schemaVersion`, `assetId`, `engineId` | Versioned contract, stable asset identifier, `turbofan` engine key |
| `source` | Repository URL, exact upstream commit, local builder revision, Three version, MIT license path, generation options |
| `artifact` | GLB file name and SHA-256; manifest refers to this exact artifact |
| `coordinates` | Right-handed source/export basis, `upAxis: +Y`, engine axis `+X`, inlet direction `-X`, matrix storage `column-major`, quaternion order `xyzw` |
| `units` | `metersPerSourceUnit`, `exportUnit: meter`, `calibration: provisional-generic`; record the root scale used |
| `components[]` | Unique catalog `id`, display name, role, illustrative material description, relation text, root node IDs; all seven catalog IDs present |
| `nodes[]` | Unique semantic `id`, `parentId` (null only for root), serialized name/path, optional `pieceId`, rest local matrix of 16 finite numbers; no cycles or unresolved parents |
| `pieces[]` | Unique semantic `id`, `componentId`, `nodeId`, `meshId`, material slot IDs, `kind: independent/decorative`, `attachedTo` if decorative, source mesh key and optional source instance index |
| `pieces[].home` | Local and world matrices in export coordinates, host-relative matrix where attached; normal transformations derived correctly from the matrix |
| `pivots[]` | Stable pivot/node ID, local origin, normalized axis, participating piece IDs, `reviewStatus`; distinguish authored stage origin from a reviewed mechanical joint |
| `rotors[]` | Pivot ID, members, axis, illustrative rate, optional spool ID; unknown mechanical coupling stays null, not inferred from color or array order |
| `materials[]` | Stable material ID, glTF material mapping, linear base-color RGBA, metallic, roughness, emissive and alpha parameters, double-sided state, source label; note omitted shader effects |
| `geometrySummary` | Node/primitive/vertex/index/triangle counts, instanced logical counts, independent/decorative counts, component bounds, total bounds and geometry fingerprints |
| `behaviorNotes` | Explicit omissions and mechanical/scale review state; no implied CFD, calibrated replica, or transferred runtime behaviors |

Initially set `metersPerSourceUnit = 1` only as a declared generic pipeline convention, not a physical measurement. This makes the upstream model large at life scale; table/workbench presentation scaling is a separate Unity parent. A later real-engine reference must calibrate dimensions explicitly. Never silently normalize each component to its own bounding box.

## Acceptance and validation gates

1. **Baseline and headless construction:** record actual upstream check/build results. The new builder imports and constructs in Node with `document`, `window` and renderer absent. Compare assembled geometry bounds, topology/material inventories and every instance world matrix against the pinned fixture. Record measured counts; README's illustrative 1,835-piece caption is not a substitute for a measured inventory.
2. **Geometry accounting:** all seven components are nonempty; every source mesh and every instance maps to exactly one exported piece, including decorative circles. Independent and decorative totals are separate. No duplicate display meshes or missing hidden objects; no NaN/Infinity, missing position attributes, invalid indices or empty primitives. Report degenerate faces and intentional open surfaces instead of silently dropping them. This is not a watertight CAD solid requirement.
3. **Identity and hierarchy:** all IDs are unique and stable across two clean builds. Every component, parent, host, material and rotor member reference resolves. A repeat instance can be selected independently. Preserve stage pivots; test a rotated stage as well as the rest pose. Attachment world transforms must remain correct when the host moves.
4. **Transforms and units:** compare expected and serialized/reimported world matrices and bounds with documented tolerances (target `1e-5` source units for in-memory/export comparison, `1e-4 m` for import comparisons, adjusted only with recorded justification). Test a unit reference and asymmetric axis markers to catch mirrored winding and handedness errors. Apply meter scale once. Unity conversion is the importer's responsibility; do not add a second reflection. Preserve nonuniform scale or fail if it cannot be represented without shear.
5. **Normals and materials:** normals exist, match vertex counts, are finite and unit-length within `1e-3`, with zero-length exceptions reported for review. Verify front-face orientation, seam shading, intentionally double-sided shells and inverse-transpose normal handling. Every primitive has a mapped material; metallic/roughness/color/emissive values survive export. Keep linear color semantics explicit; distinguish an illustrative alloy label from actual material identification.
6. **Artifact validation:** run Khronos glTF validation on the written GLB and record tool version/results. No unexplained errors or warnings. Verify manifest schema, GLB hash, piece/mesh inventories and transforms by reading the artifact back. Repeat generation must preserve semantic IDs and normalized content; investigate timestamps/UUIDs before claiming byte reproducibility.
7. **Blender evidence:** with recorded Blender version, import GLB through File → Import → glTF 2.0. Confirm all seven groups, independent instance objects, orientation, dimensions, pivots, normals and materials using count/bounds reports plus assembled and exposed-interior screenshots. Save an editable `.blend`, move/restore a component, and re-export a small identity-preservation sample. Verify IDs/custom properties after round trip; use the sidecar to recover them if necessary. No import step has occurred yet.
8. **Unity evidence:** record exact editor/importer versions and package locks. Import to a small validation scene; compare manifest IDs/counts/bounds and meter reference, then rotate a stage about its preserved pivot and move/restore a component. Verify materials in the chosen render pipeline and render screenshots. Disable any import hierarchy merging that destroys identities. This milestone ends with a static import and identity/pose checks, not the complete VR application.

Only after this round trip should optimization merge draw batches or add LODs; keep the authored piece manifest as the interaction source of truth. Expanded nodes are a fidelity/debugging representation, not a performance prescription. Quest acceptance later requires measured CPU/GPU frame times, draw calls, memory and thermal behavior on the actual standalone device in assembled, cutaway, disassembled, VR and MR cases. Polygon counts alone cannot establish a frame-rate claim.

## Unity behavior reconstruction after the milestone

Implement selection/highlighting and suitable colliders; component/module disassembly derived from captured home transforms and exact reassembly; reviewed rotor/spool relationships with illustrative labels until reviewed; cutaway materials/interior treatment; schematic airflow; spatial lessons/captions/assessments; saved progress/settings; and offline asset packaging. Rebuild browser layout as VR/MR spatial interaction. These are later runtime tasks, not implied GLB features.
