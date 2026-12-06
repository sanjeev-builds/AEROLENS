import { browserDriver, delay, root } from './browser-driver.mjs';
import { startServer } from '../scripts/serve.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const server = await startServer({ port: 0 });
const origin = `http://127.0.0.1:${server.address().port}`;
const folder = 'docs/submission/screenshots/studio-v2';
await mkdir(join(root, folder), { recursive: true });
const b = await browserDriver({ origin });

const snapshot = () => b.evaluate('window.AeroLens.snapshot()');
async function action(id, value) {
  await b.evaluate(`window.AeroLens.action(${JSON.stringify(id)},${value === undefined ? 'undefined' : JSON.stringify(value)})`);
  await b.waitFor('!window.AeroLens.snapshot().busy');
  await b.evaluate('new Promise(resolve=>requestAnimationFrame(()=>resolve()))');
}
async function advance(seconds) {
  await b.evaluate(`window.AeroLens.testAdvanceOperating(${seconds})`);
  await delay(100);
}
async function shot(name) {
  const file = folder + '/' + name + '.png';
  await b.screenshot(join(root, file));
  return file;
}

const report = {
  kind: 'Desktop WebGL studio-v2 upgrade verification & screenshots; not physical Quest',
  recordedAt: new Date().toISOString(),
  screenshots: [],
  checks: {}
};

try {
  // 1. Turbofan: Flight envelope (6 km, M 0.65), Fault Lab (compressor fouling), Cutaway rims & clickable Station Probe
  await b.navigate('/?engine=turbofan');
  await action('bench:enter');
  await action('bench:start-stop');
  await advance(25);
  await action('bench:flow');
  await action('bench:thermal');
  await action('bench:altitude', 6000);
  await action('bench:mach', 0.65);
  await action('bench:fault', 'compressor-fouling');
  await action('bench:throttle', 0.75);
  await advance(10);
  await b.evaluate("document.querySelector('#bench-envelope').open = true");
  await b.evaluate("document.querySelector('[data-probe=\"Tt4\"]').click()");
  await delay(150);
  const s1 = await snapshot();
  assert.equal(s1.cutawayRimsVisible, true, 'Cutaway cross-section rims must be visible');
  assert.equal(s1.activeProbe, 'Tt4', 'Station Tt4 probe must open on click');
  assert.equal(s1.bench.state.environment.altitudeM, 6000);
  assert.equal(s1.bench.state.environment.mach, 0.65);
  assert.equal(s1.bench.state.fault.id, 'compressor-fouling');
  assert.equal(await b.evaluate("!document.querySelector('#station-probe').hidden"), true);
  report.screenshots.push(await shot('turbofan-probe-fault'));
  report.checks.probeAndFault = {
    cutawayRimsVisible: s1.cutawayRimsVisible,
    activeProbe: s1.activeProbe,
    altitudeM: s1.bench.state.environment.altitudeM,
    mach: s1.bench.state.environment.mach,
    fault: s1.bench.state.fault.id,
    tt4C: Math.round(s1.bench.state.stations.burner.temperatureK - 273.15),
    netThrustKN: Number(s1.bench.state.performance.netThrustKN.toFixed(1))
  };

  // 2. Operating response experiment + CSV export verification
  await action('bench:experiment');
  await advance(55);
  await action('bench:trends');
  await delay(150);
  const csv = await b.evaluate('window.AeroLens.exportCSV()');
  assert.match(csv, /^engine,elapsed_s,primary_rpm,/);
  assert.ok(csv.trim().split('\n').length > 20);
  report.screenshots.push(await shot('turbofan-trend-csv'));
  await action('bench:trends-close');
  report.checks.csvExport = { rows: csv.trim().split('\n').length - 1 };

  // 3. Quest LOD on Turboprop (verify drastic triangle & draw-call reduction live in WebGL)
  await b.navigate('/?engine=turboprop&quality=quest');
  await action('bench:enter');
  await action('bench:start-stop');
  await advance(25);
  await action('bench:flow');
  await action('bench:thermal');
  await action('bench:throttle', 0.75);
  await advance(10);
  await delay(1100);
  const sQuest = await snapshot();
  assert.equal(sQuest.state.quality, 'quest');
  assert.ok(sQuest.geometry.visibleTriangles < 175000, 'Quest LOD triangles under 175k');
  assert.ok(sQuest.geometry.visibleDrawObjects < 95, 'Quest LOD engine draws under 95');
  assert.equal(sQuest.cutawayRimsVisible, true);
  report.screenshots.push(await shot('turboprop-quest-lod'));
  report.checks.turbopropQuestLod = {
    visibleTriangles: sQuest.geometry.visibleTriangles,
    visibleDrawObjects: sQuest.geometry.visibleDrawObjects,
    sceneDrawCalls: sQuest.drawCalls,
    shaftPowerKW: Math.round(sQuest.bench.state.performance.shaftPowerKW)
  };

  // 4. Spatial WebXR Options panel with ISA Altitude & Mach ray sliders
  await action('preview');
  assert.equal(await b.evaluate("window.AeroLens.testPanelControl('bench:options')"), true);
  assert.equal(await b.evaluate("window.AeroLens.testPanelControl('bench:altitude', 8000)"), true);
  assert.equal(await b.evaluate("window.AeroLens.testPanelControl('bench:mach', 0.70)"), true);
  await delay(150);
  const sSpatial = await snapshot();
  assert.ok(Math.abs(sSpatial.bench.state.environment.altitudeM - 8000) < 50);
  assert.ok(Math.abs(sSpatial.bench.state.environment.mach - 0.70) < 0.02);
  report.screenshots.push(await shot('spatial-envelope-preview'));
  await action('preview');
  report.checks.spatialSliders = {
    altitudeM: Math.round(sSpatial.bench.state.environment.altitudeM),
    mach: Number(sSpatial.bench.state.environment.mach.toFixed(2))
  };

  // 5. Guided Tour Station 5 + Interactive Quick-Check Quiz
  await b.navigate('/?engine=turbofan');
  await action('tour:start');
  for (let i = 0; i < 4; i++) await action('tour:next');
  assert.equal(await b.evaluate("!document.querySelector('#tour-quiz').hidden"), true);
  await b.evaluate("document.querySelector('#quiz-options button').click()");
  await delay(120);
  const quizFeedback = await b.evaluate("document.querySelector('#quiz-feedback').textContent");
  assert.match(quizFeedback, /^Correct/);
  report.screenshots.push(await shot('turbofan-tour-quiz'));
  report.checks.tourQuiz = { feedback: quizFeedback };

  // 6. Keyboard shortcuts (c = cutaway, q = Quest LOD, 2 = turbojet) + narrow 390x844 layout check
  await action('tour:exit');
  await b.evaluate("window.dispatchEvent(new KeyboardEvent('keydown', { key: 'c' }))");
  await delay(120);
  assert.equal((await snapshot()).state.cutaway, true, 'Key C toggles cutaway');
  await b.evaluate("window.dispatchEvent(new KeyboardEvent('keydown', { key: 'q' }))");
  await b.waitFor("!window.AeroLens.snapshot().busy && window.AeroLens.snapshot().state.quality === 'quest'");
  await b.resize(390, 844);
  await delay(250);
  assert.equal(await b.evaluate('document.documentElement.scrollWidth <= innerWidth'), true, 'No horizontal overflow on 390px');
  report.checks.shortcutsAndResponsive = { keyboardCutaway: true, keyboardQuestLod: true, narrowNoOverflow: true };

  report.errors = b.events.filter(e => e.method === 'Runtime.exceptionThrown');
  assert.equal(report.errors.length, 0, 'Zero runtime exceptions: ' + JSON.stringify(report.errors));
  report.status = 'passed';
} catch (error) {
  report.status = 'failed';
  report.error = error.stack;
  throw error;
} finally {
  await b.close();
  await new Promise(resolve => server.close(resolve));
  await writeFile(join(root, 'docs/evidence/2026-12-06-studio-v2-browser.json'), JSON.stringify(report, null, 2) + '\n');
}
console.log(JSON.stringify(report, null, 2));
