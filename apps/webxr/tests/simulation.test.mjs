import test from 'node:test';import assert from 'node:assert/strict';
import { createSimulation,ENGINE_CONFIGS,MODEL,operatingProjection } from '../src/simulation.mjs';
import { createBench } from '../src/bench.mjs';import { createEngine } from '../src/runtime.mjs';
import { benchDisplay } from '../src/bench-display.mjs';
const run=(s,seconds,dt=1/60)=>{for(let t=0;t<seconds-1e-8;t+=dt)s.advance(Math.min(dt,seconds-t));return s.read();};
for(const kind of Object.keys(ENGINE_CONFIGS))test(`${kind}: bounded transient startup/idle/running/shutdown, finite SI outputs and thermal cooldown`,()=>{
  const s=createSimulation(kind);assert.equal(s.read().phase,'Off');s.throttle(-1);assert.equal(s.read().commandThrottle,0);s.throttle(2);assert.equal(s.read().commandThrottle,1);assert.throws(()=>s.throttle(NaN),/Finite/);s.throttle(0);s.start();assert.equal(s.read().phase,'Starting');
  let st=run(s,25);assert.equal(st.phase,'Idle');const primary=s.config.primary,idle=st.spools[primary].rpm;s.throttle(1);assert.equal(s.read().spools[primary].rpm,idle);st=run(s,20);assert.equal(st.phase,'Running');assert.ok(st.spools[primary].rpm>idle*1.3);assert.ok(st.stations.compressor.temperatureK>st.stations.inlet.temperatureK);assert.ok(st.stations.compressor.pressurePa>MODEL.ambientPa);assert.ok(st.stations.burner.temperatureK>st.stations.compressor.temperatureK);assert.ok(st.stations.exhaust.temperatureK<st.stations.burner.temperatureK);
  assert.equal(st.units.temperatureK,'K');assert.ok(st.air.coreKgS>0&&st.fuelKgS>0);const wall=st.estimatedLinerWallK;s.stop();assert.equal(s.read().phase,'Shutting down');st=run(s,1);assert.ok(st.spools[primary].rpm>0&&st.air.coreKgS>0);st=run(s,35);assert.equal(st.phase,'Off');assert.equal(st.fuelKgS,0);assert.ok(st.estimatedLinerWallK>MODEL.ambientK);assert.ok(st.estimatedLinerWallK<wall);const hot=st.estimatedLinerWallK;st=run(s,60);assert.ok(st.estimatedLinerWallK<hot);
  const numbers=[];function visit(o){for(const v of Object.values(o)){if(typeof v==='number')numbers.push(v);else if(v&&typeof v==='object')visit(v);}}visit(st);assert.ok(numbers.every(Number.isFinite));
});
test('fixed-step simulation is frame-rate independent and conserves the declared burner energy equation',()=>{
  const cases=[1/30,1/72,1/120];const outputs=cases.map(dt=>{const s=createSimulation();s.start();run(s,25,dt);s.throttle(.8);run(s,8,dt);return s.read();});
  for(const state of outputs){assert.ok(Math.abs(state.spools.hp.rpm-outputs[0].spools.hp.rpm)<1e-7);assert.ok(Math.abs(state.stations.burner.temperatureK-outputs[0].stations.burner.temperatureK)<1e-7);
    const f=state.fuelAirRatio,T3=state.stations.compressor.temperatureK,T4=state.stations.burner.temperatureK;
    assert.ok(Math.abs((1+f)*MODEL.cp*T4-(MODEL.cp*T3+f*MODEL.burnerEfficiency*MODEL.heatingValueJkg))<1e-6);
  }
});
test('every actual rotor is bound to coherent engine-specific shafts and gearbox output',()=>{
  for(const kind of Object.keys(ENGINE_CONFIGS)){const e=createEngine({kind}),s=createSimulation(kind);try{
    s.start();run(s,25);s.throttle(.7);run(s,8);const p=operatingProjection(s.read());e.applyOperating(p,1);
    const rows=e.drive.summary.filter(b=>b.role==='Rotor row'),counts={};for(const r of rows)counts[r.spool]=(counts[r.spool]??0)+1;
    assert.deepEqual(counts,kind==='turbofan'?{lp:4,hp:11}:kind==='turbojet'?{core:15}:{gas:12,power:3});
    if(kind==='turboprop'){assert.equal(p.rpm.prop,p.rpm.power/4);assert.ok(Math.abs(e.drive.visualAngles().prop-e.drive.visualAngles().power/4)<1e-12);}
    for(const pose of e.drive.poses())assert.ok(Number.isFinite(pose.angle));assert.ok(e.drive.poses().some(p=>p.angle>0));
    const before=e.drive.poses();e.setSeparated(true,{immediate:true});s.advance(1);e.applyOperating(operatingProjection(s.read()),1);assert.deepEqual(e.drive.poses(),before);
    assert.equal(p.audio.primaryHz,60+p.rpm[ENGINE_CONFIGS[kind].primary]/60*3);const now=operatingProjection(s.read());assert.equal(now.coreFlowRatio,s.read().air.coreKgS/ENGINE_CONFIGS[kind].coreKgS);
  }finally{e.dispose();}}
});
test('bench inspection/separation/suspension freezes all model time; experiments and history are bounded',()=>{
  const b=createBench('turbofan');b.command('mode','bench');b.command('start');b.advance(25);b.setSeparated(true);const before=b.view().state;b.advance(10);assert.deepEqual(b.view().state,before);assert.match(b.view().frozenReason,/Exploded/);assert.throws(()=>b.command('pause'),/Reassemble/);b.setSeparated(false);b.command('experiment');b.advance(55);assert.equal(b.view().experiment.stage,'Complete');assert.equal(b.view().state.commandThrottle,0);b.advance(60);assert.ok(b.view().history.length<=240);b.suspend();const t=b.view().state.elapsedSeconds;b.advance(5);assert.equal(b.view().state.elapsedSeconds,t);b.command('pause');b.advance(1);assert.ok(b.view().state.elapsedSeconds>t);b.command('reset');assert.equal(b.view().state.phase,'Off');assert.equal(b.view().history.length,0);b.dispose();assert.throws(()=>b.advance(.1),/Disposed/);
});
test('instrument conversions and visual settings preserve the model clock and physical readings',()=>{
  const a=createBench('turbofan'),b=createBench('turbofan');for(const c of [a,b]){c.command('mode','bench');c.command('start');c.advance(25);c.command('throttle',.7);}a.command('playback',.25);b.command('playback',2);a.advance(5);b.advance(5);assert.deepEqual(a.view().state,b.view().state);
  const v=a.view(),display=benchDisplay(v);assert.equal(display.commandPercent,70);assert.equal(display.rows.find(r=>r.label.startsWith('Tt4')).value,Math.round(v.state.stations.burner.temperatureK-273.15));assert.equal(display.rows.find(r=>r.label.startsWith('Pt3')).value,Math.round(v.state.stations.compressor.pressurePa/1000));
  const ea=createEngine(),eb=createEngine();try{ea.setSeparated(true);eb.setSeparated(true);ea.update(.1,{playback:.25});eb.update(.1,{playback:2});assert.equal(ea.snapshot().separation,eb.snapshot().separation);}finally{ea.dispose();eb.dispose();a.dispose();b.dispose();}
});
