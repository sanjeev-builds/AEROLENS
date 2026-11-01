# Turbofan asset audit and runtime optimization plan — 2026-11-01

**Saved GLB numeric audit passed. Blender 4.5.15 import/material/topology/transform checks have now run, but normal discrepancies block an editable master. Appearance remains unreviewed.** See [the later Blender emission-fix and normal-failure report](BLENDER_EMISSION_FIX.md). Measurements below describe the saved source/export checkpoint; later Blender results are in that report. Reproduce the numeric export audit with `node asset-pipeline/cli/audit-existing.mjs`; detailed per-mesh measurements are in [audit JSON](evidence/2026-11-01-saved-glb-audit.json).

## Verified checkpoint

The original 5,037,832-byte GLB has SHA-256 `2d0a15f6469a425c4633500a7d00d4747196d373eb81850bba9753b407a087f2`, matching its manifest before and after the audit. It was not regenerated or modified. The five-file delivery bundle is present: GLB, manifest, validation report and two licenses.

The seven existing pipeline tests passed again. The untouched upstream engine suite passed for all seven engines, and `Setup-Upstream.ps1 -VerifyOnly` verified the pinned commit, lock and license. The source fixture comparison covers exact position/normal/UV/index buffers, materials, instances and pivots. The new saved-artifact audit also compares the persisted position, UV and index accessors with source geometry, runs the existing GLTFLoader/schema/identity/material/transform checks on the **original saved bytes**, and independently totals the GLB topology. The saved validation report agrees with the fresh result, including maximum world-matrix error `5.55e-16` and the same inherited pole diagnostics. No source geometry or upstream code changed.

| Measurement | Saved GLB result |
| --- | ---: |
| Nodes / non-mesh hierarchy nodes | 2,156 / 81 |
| Mesh objects | 2,075 |
| Independent pieces / decorative markings | 1,835 / 240 |
| Shared glTF meshes | 141 |
| Distinct geometry buffer value sets, ignoring material | 106 |
| Materials / distinct serialized material value sets | 25 / 10 |
| Stored mesh vertices / triangles, counted once per shared mesh | 100,641 / 172,221 |
| Logical triangles, counted across every object instance | 1,732,128 |
| Illustrative rotor groups | 15 |
| Textures / animation clips | 0 / 0 |

Source/export bounds are min `[-4.03000021,-2.38637297,-2.39199990]`, max `[5.09999990,2.38637297,2.39199990]`; dimensions **9.13000011 × 4.77274594 × 4.78399981** provisional meters. Source is right-handed Y-up, inlet -X/exhaust +X. Blender's expected conversion is documented in [validation instructions](BLENDER_VALIDATION.md); its actual conversion has not been measured yet.

| Functional assembly (source ID) | Independent | Decorative | Mesh objects | Logical triangles | Shared meshes | Materials |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Fan (`fan`) | 62 | 0 | 62 | 76,240 | 4 | 3 |
| Compressor (`compressor`) | 791 | 0 | 791 | 977,264 | 36 | 4 |
| Combustor (`combustor`) | 40 | 240 | 280 | 24,688 | 41 | 5 |
| Turbine (`turbine`) | 463 | 0 | 463 | 570,992 | 20 | 5 |
| Exhaust (`nozzle`) | 39 | 0 | 39 | 5,920 | 4 | 4 |
| Casing (`casing`) | 411 | 0 | 411 | 40,576 | 28 | 2 |
| Shafts (`shaft`) | 29 | 0 | 29 | 36,448 | 8 | 2 |

Material counts per assembly sum to 25 because identities are scoped by component. All are double-sided. Six groups share identical serialized values across assemblies, giving 10 distinct value sets. Consolidation is a runtime option; the master retains the semantic material identities.

## Geometry, attachment and visual findings

The saved GLB preserves all 240 decorative circles beneath the **single host** `tf01.combustor.housing01`, through a decorative batch group. Hierarchy and rest transforms agree with the manifest; the pipeline's host-movement test passes. Blender host movement has not been tested.

Two lathe meshes retain 256 near-zero-area pole triangles: 128 in `tf01.fan.spinner-cone01` and 128 in `tf01.nozzle.housing02`. All source normals are finite, nonzero and within the unit-length tolerance; loaded normals agree with source. Visual shading, outward-facing orientation and import-normal preservation still need Blender review.

A diagnostic positional weld at `1e-6` units, excluding degenerate triangles, finds boundaries in 35 of the 141 shared meshes. Examples: spinner/cone open ends (128 edges each), compressor housing (256), combustor inner/outer housing (256 each), turbine housing (256), exhaust shell (256), inner casing housing (256), every uncapped tube (16), and the marking circle (9, repeated 240 times). No welded edge with more than two incident faces was found at that tolerance. This is a boundary diagnostic, **not CAD watertightness certification**. Those surfaces also exist in the upstream numeric reference; missing export faces were not detected. Intentional openings and surfaces that need actual caps for teaching require visual/mechanical review.

| Evidence/feature | Actual state / unresolved issue |
| --- | --- |
| Numeric source-versus-GLB comparison | Passed; no sampled approximation, actual buffers/transforms checked |
| Blender assembled/interior/close-up images | Not produced: executable unavailable |
| Upstream browser-versus-Blender visual comparison | Not performed |
| Material appearance under different renderers | Unreviewed; numeric PBR values agree, browser environment lighting is absent |
| Liner circles | Geometry preserved; not drilled perforations, potential surface overlap/z-fighting needs close-up review |
| Cutaway | Browser shader/clip behavior and interior treatment absent; no geometric cap meshes |
| Airflow, lighting, labels, interaction, disassembly | Runtime effects/behavior absent from static GLB |
| Rotor/spool teaching | Membership/pivots retained, coupling and rates mechanically unreviewed |
| External Khronos validator | Still pending; Node loader success is not an external conformance result |

No calibration or visual match to a particular commercial engine is claimed. No Quest CPU/GPU, memory, thermal or frame-rate measurements exist.

## Proposed editable hierarchy and selection contract

Keep imported `tf01` as the asset root. Add seven functional inspection/disassembly parents and collections, each wrapping its original `tf01.<component>` group. The hierarchy is prepared in the Blender script but **not instantiated on disk yet**:

```text
tf01
  AeroLens.Fan.InspectionPivot -> tf01.fan -> original stages and pieces
  AeroLens.Compressor.InspectionPivot -> tf01.compressor -> original stages and pieces
  AeroLens.Combustor.InspectionPivot -> tf01.combustor -> liner -> marking batch -> markings
  AeroLens.Turbine.InspectionPivot -> tf01.turbine -> original stages and pieces
  AeroLens.Shafts.InspectionPivot -> tf01.shaft -> original supports and sleeves
  AeroLens.Casing.InspectionPivot -> tf01.casing -> original shells, tubes and fasteners
  AeroLens.Exhaust.InspectionPivot -> tf01.nozzle -> original shell, cone and fasteners
```

Each new parent uses a centerline axial-midpoint pivot. Preserve the 15 existing illustrative stage pivot origins/axes, all rest transforms and every stable ID. Blender import, regrouping, moving/rotating/restoring assemblies and liner, and save/reopen must all be audited before a candidate is saved. Preserve linked mesh datablocks where possible; intentionally make a copy only when authoring a per-instance change.

The seven assemblies are the primary independently selectable lesson modules. Secondary targets are rotor/stator stages, selected casing shells, combustion liner, injector module and shafts/supports. Keep independent blades/vanes available for deliberate close-up inspection without giving every blade a persistent physics body. Model support/shaft coupling requires a mechanical review before any spool animation is taught as accurate.

Fasteners (428 objects) and liner markings (240 objects) are decorative children of their functional host. Default runtime selection resolves to that host or assembly. Use assembly/stage collider proxies and interaction bounds; no per-fastener rigidbodies, joints or physics colliders. Preserve semantic IDs in the interaction manifest even if runtime geometry is batched.

## Separate runtime optimization work, after master approval

The editable `.blend` retains full detail, open-surface diagnostics, original material IDs and individual pieces. Do not apply blanket decimation, destructive merging, boolean hole drilling or removal of concealed teaching surfaces to it. Derive a separately named runtime asset and record variant settings/ID mapping/hashes; it must not overwrite `assets/generated/turbofan/turbofan.glb`.

Prioritized experiments, with acceptance based on close-up renders and later device measurements:

1. **Blade/vane retessellation in a runtime variant.** There are 680 rotor blades and 628 stator vanes, each 608 vertices / 1,212 triangles: **1,585,296 triangles, approximately 91.5% of the asset**. The builder uses 18 span segments and 32 airfoil perimeter points even for small inner stages. Prototype 8 spans/16 perimeter points (284 triangles/blade) as a comparison variant, then tune by distance and stage silhouette. This is an experiment, not an accepted fidelity target. Compare roots, tips, twist, normals and near-view silhouette against the approved master.
2. **Retaining rings and rotational surfaces.** Forty-four rings use 98,560 triangles. Test smaller torus radial/tubular segment counts per projected size. Review the 128-segment lathe and 80-segment cylinder choices; retain caps/wall thickness and reviewed intentional openings. Repair the two pole degeneracies only in a versioned derivative and record before/after counts and normals.
3. **Retain instance reuse, reduce runtime object/draw overhead.** The GLB shares 141 meshes across 2,075 nodes; this reduces stored data, not automatically Unity draw calls. Actual position/normal/UV/index fingerprints show **106 distinct buffer value sets**, with six duplicate groups: the 18 injector cylinders, 10 fastener batches, five turbine retaining rings, three shaft rings, three shaft support-vane batches, and one combustor/casing ring pair. Material mappings must remain separate where values differ. Curved feed tubes require a separate transform-normalized comparison; their buffers were not found identical. Bake/batch fasteners within a host or use supported runtime instancing, retain an ID mapping, and leave lesson-selectable stages separable.
4. **Materials.** Evaluate 25 semantic IDs mapped to 10 equivalent PBR value sets in the runtime derivative. Consolidate only identical values; preserve the original mapping for highlighting/lessons. All current materials are double-sided. Review which genuinely need it before using single-sided materials; blindly enabling culling can remove visible interiors.
5. **Visibility by teaching mode.** Identify permanently enclosed overlaps using casing-hidden and disassembly views. Geometry concealed in the assembled view can become visible during lessons, so use view/LOD-specific representations or visibility groups rather than deleting all internal surfaces. Tube end openings, shell seams and liner markings need actual close-up decisions first. No hidden-surface removal has been performed.
6. **LOD, colliders and offline runtime packaging.** Define whole-assembly/stage LODs and simple interaction proxies after visual review. Measure actual draw calls, triangles, CPU/GPU frame times, memory and thermal behavior on Quest only after a separate static Unity import comparison. No target budget or performance promise is inferred from file size or these counts.

The next review gate is the Blender import/visual/master acceptance task in [BLENDER_VALIDATION.md](BLENDER_VALIDATION.md), not Unity application implementation.
