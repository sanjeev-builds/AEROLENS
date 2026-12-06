import * as T from './three.mjs';

// Exact CAD-grade cutaway cross-section caps triangulated directly from each
// double-walled LatheGeometry's closed 2D meridian polygon at z = 0.
const CAP_COLORS = {
  casing: [0.64, 0.73, 0.78],
  combustor: [0.80, 0.67, 0.52],
  nozzle: [0.62, 0.70, 0.75],
  compressor: [0.72, 0.78, 0.82],
  turbine: [0.74, 0.70, 0.65]
};

export function createCutawayRims(engine) {
  const profiles = engine.root.userData.cutawayLatheProfiles ?? [];
  const positions = [];
  const colors = [];
  const z = -0.002;
  for (const profile of profiles) {
    const raw = profile.points;
    // Remove duplicated closing vertex if present before earcut triangulation.
    const pts = raw.length > 3 && Math.hypot(raw[0][0] - raw.at(-1)[0], raw[0][1] - raw.at(-1)[1]) < 1e-5
      ? raw.slice(0, -1)
      : raw;
    if (pts.length < 3) continue;
    const rgb = CAP_COLORS[profile.componentId] ?? [0.68, 0.74, 0.78];
    for (const sign of [1, -1]) {
      const contour = pts.map(([x, r]) => new T.Vector2(x, sign * r));
      const faces = T.ShapeUtils.triangulateShape(contour, []);
      for (const [a, b, c] of faces) {
        const va = contour[a], vb = contour[b], vc = contour[c];
        positions.push(va.x, va.y, z, vb.x, vb.y, z, vc.x, vc.y, z);
        colors.push(...rgb, ...rgb, ...rgb);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'runtime.cutaway-rims';
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  engine.root.add(mesh);
  let disposed = false;
  return {
    mesh,
    triangleCount: positions.length / 9,
    update() {
      if (disposed) return;
      const snap = engine.snapshot();
      mesh.visible = snap.cutaway && snap.separation < 0.01 && !snap.targetSeparation;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    }
  };
}
