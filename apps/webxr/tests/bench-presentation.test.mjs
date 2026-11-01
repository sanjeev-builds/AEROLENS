import test from 'node:test';import assert from 'node:assert/strict';
import { createEngine } from '../src/runtime.mjs';import { createBench } from '../src/bench.mjs';import { createOperatingEffects } from '../src/operating-effects.mjs';
import { trendLayout,drawTrend,benchDisplay } from '../src/bench-display.mjs';import { gasScaleStops,FLOW_VISUAL } from '../src/bench-visuals.mjs';
const appearance=e=>e.picks.map(p=>({uuid:p.material.uuid,color:p.material.color.toArray(),emissive:p.material.emissive.toArray(),strength:p.material.emissiveIntensity,roughness:p.material.roughness,metalness:p.material.metalness,opacity:p.material.opacity}));
test('gas overlay toggles never mutate engine materials or geometry; cutaway is required for thermal bands',()=>{
  for(const kind of ['turbofan','turbojet','turboprop']){const e=createEngine({kind}),b=createBench(kind),fx=createOperatingEffects(e),rest=appearance(e),geometries=e.picks.map(p=>p.geometry);try{
    b.command('mode','bench');b.command('start');b.advance(25);b.command('flow',true);b.command('thermal',true);fx.update(b.view());assert.equal(fx.diagnostics().lastSample.thermalVisible,false);
    e.setCutaway(true);fx.update(b.view());assert.equal(fx.diagnostics().lastSample.thermalVisible,true);assert.equal(fx.diagnostics().sourceMaterialsMutated,false);assert.deepEqual(appearance(e),rest);assert.ok(fx.group.children.every(c=>c.material.forceSinglePass));
    const cool=fx.group.children[1].geometry.attributes.color.array.slice();b.command('throttle',.75);b.advance(10);fx.update(b.view());assert.notDeepEqual(fx.group.children[1].geometry.attributes.color.array,cool);assert.equal(fx.diagnostics().lastSample.gasK.combustion,b.view().state.stations.burner.temperatureK);
    b.command('thermal',false);b.command('flow',false);fx.update(b.view());assert.ok(fx.group.children.every(c=>!c.visible));assert.deepEqual(appearance(e),rest);assert.deepEqual(e.picks.map(p=>p.geometry),geometries);
  }finally{fx.dispose();e.dispose();b.dispose();}}
});
test('bounded wide arrows distinguish core/bypass and advect only with shared model flow',()=>{
  const e=createEngine(),b=createBench('turbofan'),fx=createOperatingEffects(e);try{e.setCutaway(true);b.command('mode','bench');b.command('start');b.advance(25);b.command('flow',true);fx.update(b.view());
    const first=fx.group.children[0].geometry.attributes.position.array.slice(),colors=fx.group.children[0].geometry.attributes.color.array;
    assert.equal(fx.diagnostics().streakCapacity,96);assert.equal(fx.diagnostics().arrowTriangles,288);assert.ok(FLOW_VISUAL.width>0&&FLOW_VISUAL.lengthFraction>.012);
    assert.notDeepEqual([...colors.slice(0,3)],[...colors.slice(64*27,64*27+3)]);b.advance(1);fx.update(b.view());assert.notDeepEqual(fx.group.children[0].geometry.attributes.position.array,first);
    assert.ok(fx.group.children[0].geometry.attributes.position.array.every(Number.isFinite));assert.ok(Math.abs(fx.diagnostics().lastSample.travel.core-b.view().state.flowTravel.core*.08)<1e-8);
    b.command('pause');const stopped=fx.diagnostics().lastSample.travel.core;b.advance(1);fx.update(b.view());assert.equal(fx.diagnostics().lastSample.travel.core,stopped);assert.equal(fx.diagnostics().lastSample.flowVisible,false);
  }finally{fx.dispose();e.dispose();b.dispose();}
});
test('primary readings stay concise; thermal scale and separate trend axes have explicit units/time',()=>{
  const b=createBench('turbofan');b.command('mode','bench');b.command('start');b.advance(25);const ui=benchDisplay(b.view());assert.equal(ui.primaryRows.length,3);assert.ok(ui.secondaryRows.some(r=>r.label.startsWith('Liner')));assert.equal(gasScaleStops[0].k,288.15);assert.equal(gasScaleStops.at(-1).k,1450);
  const h=[{seconds:70,rpm:7200,burnerK:800},{seconds:100,rpm:10000,burnerK:1200}],layout=trendLayout(h,{primaryLabel:'HP spool'});assert.equal(layout.start,40);assert.equal(layout.duration,60);assert.ok(layout.plots[0].y+layout.plots[0].h<layout.plots[1].y);assert.equal(layout.plots[1].convert(300),26.850000000000023);
  const labels=[],ctx={save(){},restore(){},translate(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(s){labels.push(s);}};
  drawTrend(ctx,h,{primaryLabel:'HP spool'});assert.ok(labels.some(s=>s.includes('HP spool')&&s.includes('RPM')));assert.ok(labels.some(s=>s.includes('Tt4')&&s.includes('°C')));assert.ok(labels.includes('40 s')&&labels.includes('100 s'));assert.ok(labels.some(s=>s.includes('Elapsed simulation time')));b.dispose();
});
