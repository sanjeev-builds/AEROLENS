import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import * as T from '../src/three.mjs';
import { createEngine, ENGINE_OPTIONS } from '../src/runtime.mjs';
import { createCutawayRims } from '../src/cutaway-caps.mjs';
import { createSimulation, isaAtmosphere, FAULTS, operatingProjection } from '../src/simulation.mjs';
import { createBench } from '../src/bench.mjs';
import { benchDisplay, benchHistoryToCSV } from '../src/bench-display.mjs';
import { TOUR_QUIZ, createInspectionController } from '../src/learning.mjs';
import { createPanel } from '../src/panel.mjs';
import { build, dist } from '../scripts/build.mjs';

const runSim = (s, seconds, dt = 1 / 60) => {
  for (let t = 0; t < seconds - 1e-8; t += dt) s.advance(Math.min(dt, seconds - t));
  return s.read();
};

for (const { id: kind } of ENGINE_OPTIONS) {
  test(`${kind}: quest LOD cuts triangles >60% and draws >45% while preserving normals, drive rig, separation and raycast`, () => {
    const mobile = createEngine({ kind, quality: 'mobile' });
    const quest = createEngine({ kind, quality: 'quest' });
    try {
      assert.ok(quest.stats.visibleTriangles < mobile.stats.visibleTriangles * 0.4,
        `${kind} quest tris ${quest.stats.visibleTriangles} vs mobile ${mobile.stats.visibleTriangles}`);
      assert.ok(quest.stats.visibleDrawObjects < mobile.stats.visibleDrawObjects * 0.55,
        `${kind} quest draws ${quest.stats.visibleDrawObjects} vs mobile ${mobile.stats.visibleDrawObjects}`);
      // Verify all normals in batched & stage-adaptive meshes stay finite unit length.
      for (const mesh of quest.picks) {
        const normals = mesh.geometry.attributes.normal;
        for (let i = 0; i < normals.count; i++) {
          const len = Math.hypot(normals.getX(i), normals.getY(i), normals.getZ(i));
          assert.ok(Number.isFinite(len) && Math.abs(len - 1) < 1e-3, `${kind} bad normal ${len} on ${mesh.name}`);
        }
      }
      // Verify smart backface culling switches cleanly for cutaway.
      const culledBefore = quest.picks.some(p => p.material.side === T.FrontSide);
      assert.equal(culledBefore, true);
      quest.setCutaway(true);
      quest.update(0);
      assert.ok(quest.picks.every(p => p.material.side === T.DoubleSide));
      // Verify cutaway ray hits shaft and turbofan fuel injector.
      const shaftRay = new T.Raycaster(new T.Vector3(0, 0, 8), new T.Vector3(0, 0, -1));
      assert.equal(quest.raycast(shaftRay)[0].object.userData.componentId, 'shaft');
      if (kind === 'turbofan') {
        const injRay = new T.Raycaster(new T.Vector3(0.91, 0.84, 8), new T.Vector3(0, 0, -1));
        const hit = quest.raycast(injRay)[0];
        assert.equal(hit.object.userData.componentId, 'combustor');
        assert.equal(hit.object.userData.pieceName, 'Fuel injector');
      }
      // Verify separation clearances and drive rig operate cleanly in quest mode.
      const sim = createSimulation(kind);
      sim.start();
      runSim(sim, 25);
      quest.applyOperating(operatingProjection(sim.read()), 1);
      assert.ok(quest.drive.poses().some(p => p.angle > 0));
      quest.setSeparated(true, { immediate: true });
      quest.update(0);
      assert.equal(quest.separationAudit().passed, true);
      // Verify clean disposal of merged extra geometries.
      let disposedCount = 0;
      new Set(quest.picks.map(p => p.geometry)).forEach(g => g.addEventListener('dispose', () => disposedCount++));
      quest.dispose();
      assert.ok(disposedCount > 0);
    } finally {
      mobile.dispose();
      quest.dispose();
    }
  });
}

test('AABB-accelerated raycast matches brute-force intersection across assembled and cutaway views', () => {
  const engine = createEngine({ kind: 'turbofan', quality: 'mobile' });
  try {
    const origins = [
      [0, 0, 8],
      [-2.5, 0.5, 8],
      [0.91, 0.84, 8],
      [2.2, -0.4, 8],
      [10, 10, 8]
    ];
    for (const cutaway of [false, true]) {
      engine.setCutaway(cutaway);
      engine.update(0);
      engine.root.updateWorldMatrix(true, true);
      for (const [x, y, z] of origins) {
        const ray = new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(0, 0, -1));
        const fast = engine.raycast(ray);
        const brute = ray.intersectObjects(engine.picks, false)
          .filter(h => !cutaway || engine.clippingPlanes()[0].distanceToPoint(h.point) >= -1e-7);
        assert.equal(fast.length, brute.length);
        if (fast.length) {
          assert.equal(fast[0].object, brute[0].object);
          assert.ok(Math.abs(fast[0].distance - brute[0].distance) < 1e-9);
        }
      }
    }
  } finally {
    engine.dispose();
  }
});

test('cutaway cross-section rims track cutaway/separation state and dispose cleanly', () => {
  for (const { id: kind } of ENGINE_OPTIONS) {
    const engine = createEngine({ kind });
    const rims = createCutawayRims(engine);
    try {
      rims.update();
      assert.equal(rims.mesh.visible, false);
      assert.ok(rims.triangleCount >= 40);
      assert.ok(Array.from(rims.mesh.geometry.attributes.position.array).every(Number.isFinite));
      engine.setCutaway(true);
      rims.update();
      assert.equal(rims.mesh.visible, true);
      engine.setSeparated(true, { immediate: true });
      rims.update();
      assert.equal(rims.mesh.visible, false);
      let geoDisposed = 0;
      rims.mesh.geometry.addEventListener('dispose', () => geoDisposed++);
      rims.dispose();
      assert.equal(geoDisposed, 1);
      assert.equal(rims.mesh.parent, null);
    } finally {
      rims.dispose();
      engine.dispose();
    }
  }
});

test('ISA atmosphere, Mach ram recovery, propulsion metrics and fault scenarios behave physically', () => {
  const sl = isaAtmosphere(0);
  const cruise = isaAtmosphere(10000);
  assert.equal(sl.temperatureK, 288.15);
  assert.equal(sl.pressurePa, 101325);
  assert.equal(sl.densityRatio, 1);
  assert.ok(Math.abs(cruise.temperatureK - 223.15) < 0.1);
  assert.ok(cruise.pressurePa > 25000 && cruise.pressurePa < 28000);
  assert.ok(cruise.densityRatio > 0.3 && cruise.densityRatio < 0.4);

  // Compare sea-level static vs Mach 0.8 cruise at 10 km on Turbofan
  const sSL = createSimulation('turbofan');
  sSL.start(); runSim(sSL, 25); sSL.throttle(0.75); const stSL = runSim(sSL, 10);
  const sCr = createSimulation('turbofan');
  sCr.setEnvironment({ altitudeM: 10000, mach: 0.8 });
  sCr.start(); runSim(sCr, 25); sCr.throttle(0.75); const stCr = runSim(sCr, 10);
  assert.ok(stCr.stations.inlet.temperatureK > cruise.temperatureK + 20, 'Mach 0.8 ram rise');
  assert.ok(stCr.stations.inlet.pressurePa > cruise.pressurePa * 1.4, 'Mach 0.8 ram pressure');
  assert.ok(stCr.air.coreKgS < stSL.air.coreKgS * 0.6, 'Thin high-altitude air reduces mass flow');
  assert.ok(stSL.performance.netThrustKN > 5 && stSL.performance.nozzleExitMs > 100);

  // Turboprop reports shaft power estimate
  const tp = createSimulation('turboprop');
  tp.start(); runSim(tp, 25); tp.throttle(0.75); const stTP = runSim(tp, 10);
  assert.ok(stTP.performance.shaftPowerKW > 100);

  // Off-design fault scenarios
  const nominal = createSimulation('turbojet');
  nominal.start(); runSim(nominal, 25); nominal.throttle(0.7); const stNom = runSim(nominal, 10);

  const fouled = createSimulation('turbojet');
  fouled.setFault('compressor-fouling');
  fouled.start(); runSim(fouled, 25); fouled.throttle(0.7); const stFoul = runSim(fouled, 10);
  assert.ok(stFoul.performance.overallPR < stNom.performance.overallPR, 'Fouling lowers OPR');
  assert.ok(stFoul.stations.compressor.temperatureK > stNom.stations.compressor.temperatureK * 0.99);

  const bleed = createSimulation('turbojet');
  bleed.setFault('bleed-load');
  bleed.start(); runSim(bleed, 25); bleed.throttle(0.7); const stBleed = runSim(bleed, 10);
  assert.ok(stBleed.air.bleedKgS > 0.5);

  const worn = createSimulation('turbojet');
  worn.setFault('turbine-wear');
  worn.start(); runSim(worn, 25); worn.throttle(0.7); const stWorn = runSim(worn, 10);
  assert.ok(stWorn.stations.exhaust.temperatureK >= stNom.stations.exhaust.temperatureK - 1e-6);
  assert.equal(Object.keys(FAULTS).length, 4);
});

test('bench commands for altitude, mach, fault, station probes and CSV telemetry export work end-to-end', () => {
  const b = createBench('turbofan');
  b.command('mode', 'bench');
  b.command('altitude', 6000);
  b.command('mach', 0.5);
  b.command('fault', 'compressor-fouling');
  b.command('start');
  b.advance(25);
  b.command('throttle', 0.75);
  b.advance(5);
  const view = b.view();
  const ui = benchDisplay(view);
  assert.equal(ui.environment.altitudeM, 6000);
  assert.equal(ui.environment.mach, 0.5);
  assert.equal(ui.fault.id, 'compressor-fouling');
  assert.ok(ui.probes.Tt3 && ui.probes.Tt4 && ui.probes.Tt5);
  assert.ok(ui.probes.Tt4.tempC > ui.probes.Tt3.tempC);

  const csv = benchHistoryToCSV(view);
  const lines = csv.trim().split('\n');
  assert.equal(lines[0], 'engine,elapsed_s,primary_rpm,tt3_c,tt4_c,tt5_c,wall_c,pt3_kpa,thrust_kn_est,shaft_power_kw_est,altitude_m,mach,fault');
  assert.equal(lines.length, view.history.length + 1);
  assert.ok(lines.at(-1).endsWith(',6000,0.50,compressor-fouling'));

  b.command('reset');
  assert.equal(b.view().state.environment.altitudeM, 0);
  assert.equal(b.view().state.fault.id, 'none');
  b.dispose();
});

test('guided tours expose engine-specific quick-check quiz only on final station', () => {
  for (const { id: kind } of ENGINE_OPTIONS) {
    const q = TOUR_QUIZ[kind];
    assert.ok(q && q.options.length === 3 && q.answer >= 0 && q.answer < 3 && q.explanation.endsWith('.'));
    const e = createEngine({ kind });
    const c = createInspectionController(e);
    try {
      c.dispatch('tour:start');
      assert.equal(c.view().quiz, null);
      for (let i = 0; i < 4; i++) c.dispatch('tour:next');
      assert.equal(c.view().atEnd, true);
      assert.equal(c.view().quiz.question, q.question);
    } finally {
      e.dispose();
    }
  }
});

test('spatial panel throttles streaming telemetry redraws while keeping interactive updates immediate', () => {
  const prevDoc = globalThis.document;
  const noop = () => {};
  const ctx = {
    font: '', fillStyle: '', strokeStyle: '', lineWidth: 1, textAlign: 'left',
    fillRect: noop, fillText: noop, beginPath: noop, roundRect: noop, fill: noop, stroke: noop,
    moveTo: noop, lineTo: noop, save: noop, restore: noop, translate: noop,
    measureText: s => ({ width: s.length * 10 }),
    createLinearGradient: () => ({ addColorStop: noop })
  };
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
  try {
    const panel = createPanel(noop, { minTelemetryIntervalMs: 220 });
    const baseData = (rpm, throttle = 50) => ({
      title: 'Turbofan',
      page: 'bench',
      busy: false,
      error: null,
      buttons: [
        { id: 'engine:turbofan', label: 'Turbofan', active: true },
        { id: 'bench:start-stop', label: 'Stop engine' },
        { id: 'bench:pause', label: 'Pause bench' }
      ],
      bench: {
        status: 'Running',
        frozen: false,
        commandPercent: throttle,
        rpmRows: [{ label: 'HP spool', value: rpm }],
        primaryRows: [{ label: 'HP spool', value: rpm }, { label: 'Tt4', value: 900 }],
        secondaryRows: [],
        routeLegend: 'Core → teal',
        settings: { flow: true, thermal: true, sound: false, volume: 0.3, playback: 1 },
        environment: { altitudeM: 0, mach: 0 },
        fault: { id: 'none', label: 'Nominal' }
      }
    });
    assert.equal(panel.draw(baseData(8000), { now: 1000 }), true);
    assert.equal(panel.textureUpdates, 1);
    // Streaming RPM tick 50 ms later is throttled.
    assert.equal(panel.draw(baseData(8100), { now: 1050 }), false);
    assert.equal(panel.textureUpdates, 1);
    // Streaming RPM tick 250 ms later redraws.
    assert.equal(panel.draw(baseData(8200), { now: 1250 }), true);
    assert.equal(panel.textureUpdates, 2);
    // Interactive throttle change 20 ms later redraws immediately (0 ms latency).
    assert.equal(panel.draw(baseData(8200, 75), { now: 1270 }), true);
    assert.equal(panel.textureUpdates, 3);
    panel.dispose();
  } finally {
    globalThis.document = prevDoc;
  }
});

test('production build emits GitHub Pages subpath-safe relative HTML and .nojekyll', async () => {
  const manifest = await build();
  assert.ok(manifest.files.some(f => f.file === 'apps/webxr/src/cutaway-caps.mjs'));
  const html = await readFile(join(dist, 'index.html'), 'utf8');
  assert.match(html, /\.\/apps\/webxr\/src\/main\.mjs/);
  assert.match(html, /\.\/upstream\/mechanica\/node_modules\/three\/build\/three\.module\.js/);
  assert.ok(!html.includes('"/apps/webxr/'));
  assert.ok(!html.includes('"/upstream/'));
  await access(join(dist, '.nojekyll'));
});
