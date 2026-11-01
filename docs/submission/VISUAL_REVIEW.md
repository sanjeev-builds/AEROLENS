# AeroLens Visual Review — Turbofan Candidate (`turbofan-source-free-v002`)

**Reviewed primary images:**
- `assets/blender/turbofan-source-free-v002/assembled.png` (1600×1000, Cycles CPU 32 samples, AgX view transform, exposure `-0.5`)
- `assets/blender/turbofan-source-free-v002/interior-casing-hidden.png` (1600×1000, Cycles CPU 32 samples, AgX, exposure `-0.5`, `casing` hidden)
- `assets/blender/turbofan-source-free-v002/combustor-closeup-casing-hidden.png` (1600×1000, Cycles CPU 32 samples, AgX, exposure `-0.5`, `casing` hidden)

**Consulted diagnostic & baseline comparison views:**
- `assets/blender/turbofan-normal-diagnostics-v003/` (`spinner-closeup-imported.png`, `spinner-closeup-source-free-v1.png`, `spinner-closeup-directions.png`, `blade-closeup-imported.png`, `blade-closeup-source-free-v1.png`, `blade-closeup-directions.png`, `assembled-imported.png`, `interior-imported.png`)
- `assets/blender/turbofan-source-free-v001/` (earlier Standard color-transform renders for highlight-clipping comparison)

> **Scope note:** All observations below separate what is directly visible in the rendered images from underlying geometry data in `asset-pipeline/src/builders/turbofan.mjs` and `blender-audit.json`. The model represents a generic educational turbofan architecture; no calibration or visual match to any commercial aircraft engine is claimed.

---

## 1. What Visibly Works

### Engine Framing and Silhouette
- **Assembled view (`assembled.png`):** The front-left three-quarter orthographic framing (`scale 12.5`) places the complete engine cleanly inside the frame with balanced dark-slate margins. The high-bypass outer nacelle (`tf01.casing.housing01`), stepped core cowl (`tf01.casing.housing02`), external flange rings, and convergent exhaust nozzle (`tf01.nozzle.housing01`) read immediately as a high-bypass turbofan architecture.
- **Interior overview (`interior-casing-hidden.png`):** With `casing` hidden (`scale 10.8`), the axial progression from left to right—fan (`fan`), 9-stage axial compressor (`compressor`), annular combustor (`combustor`), 5-stage axial turbine (`turbine`), and exhaust nozzle (`nozzle`)—is well-proportioned and visually distinct.
- **Combustor close-up (`combustor-closeup-casing-hidden.png`):** The tight mid-engine framing (`scale 3.6`) clearly isolates the transition from the aft compressor stages into the combustor liner and forward turbine stages.

### Material Readability and Lighting
- **Controlled metallic response with AgX (`-0.5` exposure):** Compared against `turbofan-source-free-v001` (where Standard color management clipped bright specular highlights on the nacelle and combustor liner), the `v002` AgX renders preserve smooth tonal roll-off across all 25 metallic materials.
- **Clear functional color coding:** Material value differences effectively separate functional zones without relying on UI labels:
  - Brushed silver/light-gray casing shells (`shell`) vs. dark gray structural rings and bolt rings (`shellDark`).
  - Alternating silver and steel compressor rotor rows against darker stator vane rows.
  - Warm copper/tan combustor liner (`tf01.material.combustor.liner`) contrasting clearly against cooler metallic compressor and turbine assemblies.
  - Warm bronze high-pressure turbine rotors (stages 1–2) transitioning to cooler nickel-toned low-pressure rotors (stages 3–5).
- **Resolved pole and blade shading (`source-free-v1`):** In `spinner-closeup-imported.png`, Blender's default `INT16_2D` custom-normal quantization caused a visible dark shading pinch at the spinner nose tip (`tf01.fan.spinner-cone01`). In `spinner-closeup-source-free-v1.png` and `assembled.png`, preserving the GLB `FLOAT_VECTOR` corner normals eliminates the nose pinch and produces clean specular highlights across the spinner and airfoils.

### Suitability for Demonstration Screenshots
- **`assembled.png` — Ready for immediate use:** Clean hero visual suitable for title slides, submission overview, and exterior architecture callouts.
- **`interior-casing-hidden.png` — Ready for immediate use:** Strong educational overview showing the five main axial gas-path sections.
- **`combustor-closeup-casing-hidden.png` — Usable with framing caveats:** Suitable for showing blade-row density and stage transitions, provided captions do not describe the surface dots as physical holes and presenters avoid zooming tightly onto the detached aft dot rows or uncapped pipe ends noted below.

---

## 2. Five Highest-Priority Visual & Geometric Defects

| Priority | Defect & Location | Visible Observation in Renders | Underlying Cause (Verified in Source/Audit) | Demo Threat Level |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Combustor liner markings float above and clip into the liner surface**<br>(`tf01.combustor.housing01` + 240 child markings in `combustor-closeup-casing-hidden.png`) | The 240 dark dots on the tan combustor liner visibly read as flat, 9-sided dark polygonal stickers rather than holes. Near the top and bottom silhouettes of the rightmost rows, the discs visibly detach and float above the curved tan surface. | In `turbofan.mjs` (lines 73, 85–92), all 240 `CircleGeometry(0.025, 9)` instances are placed at a constant radius `r = 1.078` from `x = 1.12` to `1.88`, whereas the outer liner lathe tapers from `r = 1.10` (`x = 1.1`) down to `r = 1.03` (`x = 2.1`). Forward rings intersect the wall while aft rings float up to ~3.3 cm outside it. | **HIGH** in close-up VR inspection or close-up screenshots; **LOW** at full-engine distance. |
| **2** | **Internal shafts (`shaft`) and combustor interior remain occluded when only `casing` is hidden**<br>(`interior-casing-hidden.png`, `combustor-closeup-casing-hidden.png`) | Removing `casing` exposes the outside of the compressor drum, combustor outer liner, and turbine stages, but the concentric shafts/bearings (`tf01.shaft.*`), inner combustor wall (`tf01.combustor.housing02`), and 18 internal fuel-injector nozzles remain hidden inside opaque closed lathe cylinders. Rear exhaust cone (`tf01.nozzle.housing02`) is also recessed inside the opaque outer nozzle (`tf01.nozzle.housing01`). | Hiding the `casing` collection removes only the outer nacelle and core cowling. Without an active longitudinal section plane (cutaway clip plane) or selective hiding/transparency of inner housings, internal shaft coupling and combustion chamber nozzles cannot be seen. | **HIGH** for teaching the combustor ("Add heat") and turbine-to-compressor shaft coupling ("Turn heat into rotation") during tomorrow's demo. |
| **3** | **Uncapped, hollow fuel-injector feed pipes terminate in mid-air**<br>(`tf01.combustor.tube01`..`18` in `combustor-closeup-casing-hidden.png` and `interior-casing-hidden.png`) | At the forward end of the combustor (left side of the tan liner), 18 curved steel tubes project forward into empty space and end abruptly with hollow, paper-thin open circular cross-sections facing the camera. At their aft ends, they intersect directly into the solid front wall of the combustor liner without collars. | `pipe()` constructs `TubeGeometry(..., closed = false)` with `DoubleSide` materials and no end-cap geometry or upstream manifold ring. | **MEDIUM** if users lean close to the combustor inlet in WebXR; **LOW** at medium overview distance. |
| **4** | **Outer compressor and turbine retaining rings float unconnected in space when `casing` is hidden**<br>(`interior-casing-hidden.png`, `combustor-closeup-casing-hidden.png`) | Fourteen dark outer torus rings (`tf01.compressor.*` and `tf01.turbine.*`) encircle the rotor blade tips with a visible radial air gap between the flat blade tips and the rings, and no outer casing or struts holding the rings in place. | Outer retaining rings are parented under `compressor` and `turbine` at `outer + 0.035` and `r + 0.07` rather than under `casing`. Hiding `casing` removes the surrounding shell while leaving the rings suspended in space. | **LOW–MEDIUM** (primarily a visual coherence issue when `casing` is completely hidden instead of sliced with a cutaway plane). |
| **5** | **Coarse axial polyline segmentation on lathe housings and spinner**<br>(`tf01.fan.spinner-cone01`, `tf01.casing.housing01` in `assembled.png` and `spinner-closeup-source-free-v1.png`) | While circumferential curvature is smooth (128 segments), subtle circumferential slope-change bands appear along the axial length of the spinner cone and outer nacelle where straight conical segments meet under specular lighting. | Lathe profiles in `turbofan.mjs` use sparse linear axial control points (e.g., 6 points on the spinner cone, 15 points on the outer casing) without spline interpolation, plus 128 degenerate pole triangles each on the spinner and rear nozzle cone. | **LOW** (barely noticeable in `assembled.png`; only threats are runtime normal recalculation in WebXR that could re-introduce pole pinching). |

---

## 3. Which Defects Threaten Tomorrow's Demonstration?

1. **Defect #2 (Occluded shafts and combustor interior)** directly threatens the educational narrative if the demo relies solely on hiding `casing`. A presenter explaining how the high/low-pressure shafts connect the turbine to the compressor and fan, or how fuel injectors feed the annular combustor, will point at an opaque tan cylinder and hidden core drum unless a **longitudinal cutaway plane** (or selective housing visibility/transparency) is active.
2. **Defect #1 (Floating/clipping polygonal dots on the combustor liner)** threatens credibility if the presenter or a judge leans into the combustor in WebXR or zooms closely into `combustor-closeup-casing-hidden.png`. At close range, the aft rows of dark 9-gons clearly hover off the tan surface.
3. **Defect #5 (Pole normals)** will only threaten the live WebXR view if the WebXR loader recomputes vertex normals (`computeVertexNormals()`) on import instead of preserving the authored GLB normals.

---

## 4. Small, Actionable Recommendations for the Implementation Agent

Do **not** redesign the engine geometry or rebuild the asset pipeline before tomorrow's submission. Apply only these small, low-risk runtime adjustments in the WebXR / browser viewer:

1. **Use Longitudinal Cutaway (`section` / `sectionPlane`) rather than only hiding `casing` for internal walkthrough steps:**
   - When demonstrating internal flow, the combustor chamber, or the concentric shafts (`tf01.shaft`), slice the engine with the longitudinal section plane (with matte interior backface shading) so the 18 internal fuel injectors, inner combustor wall, concentric shafts, and rear exhaust cone (`tf01.nozzle.housing02`) are exposed while the lower half of the casing still supports the outer retaining rings (addressing **Defects #2 and #4** simultaneously).
2. **Fix or de-emphasize the floating combustor markings at runtime (Defect #1):**
   - *Quickest WebXR option (1-line runtime tweak or camera constraint):* Either radially snap each marking instance in `tf01.combustor` onto the linear taper `r(x) = 1.10 - 0.07 * ((x - 1.1) / 1.0) + 0.002` with `polygonOffset = true` (`polygonOffsetFactor = -1, polygonOffsetUnits = -1`), **or** keep guided walkthrough camera stops at medium distance (`>= 3.5 m` equivalent) and optionally toggle `tf01.combustor.liner-marking*` visibility off during extreme close-up inspection.
3. **Preserve authored GLB vertex normals in WebXR (Defect #5):**
   - Ensure the Three.js / WebXR `GLTFLoader` path uses the buffer normals stored in `turbofan.glb` as-is and **never** calls `geometry.computeVertexNormals()` after vertex merging, which would corrupt the spinner (`tf01.fan.spinner-cone01`) and rear cone (`tf01.nozzle.housing02`) pole shading.
4. **Constrain default VR camera / spawn framing (Defects #1 and #3):**
   - Spawn the user or position the engine on the virtual workbench at a comfortable whole-engine scale (e.g., ~1.2–1.8 m tabletop length rather than raw 9.13 m provisional scale) with default viewing angles matching `assembled.png` and `interior-casing-hidden.png`, avoiding default camera placement directly in front of the uncapped combustor feed tubes at `x = 0.5`.

