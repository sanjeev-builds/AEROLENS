import test from 'node:test';import assert from 'node:assert/strict';
import { createEngine } from '../src/runtime.mjs';import { createBench } from '../src/bench.mjs';import { createOperatingEffects } from '../src/operating-effects.mjs';import { passage } from '../src/flow-paths.mjs';import { createEngineAudio } from '../src/engine-audio.mjs';
test('schematic core and bypass traces stay within their declared passage envelopes',()=>{
  for(const kind of ['turbofan','turbojet','turboprop'])for(const path of kind==='turbofan'?['core','bypass']:['core'])for(let p=0;p<=1;p+=.01)for(const a of [0,1,2,3,4,5]){const s=passage(kind,path,p,a,.6);assert.ok(s.point.every(Number.isFinite));assert.ok(s.radius>s.inner&&s.radius<s.outer);}
});
test('flow/thermal effects consume the same state, remain bounded, survive cooldown and dispose cleanly',()=>{
  const e=createEngine(),b=createBench('turbofan'),fx=createOperatingEffects(e);e.setCutaway(true);try{b.command('mode','bench');b.command('flow',true);b.command('thermal',true);b.command('start');b.advance(25);let v=b.view();fx.update(v);let d=fx.diagnostics();assert.equal(d.lastSample.sourceTime,v.state.elapsedSeconds);assert.equal(d.lastSample.coreFlowRatio,v.projection.coreFlowRatio);assert.equal(d.lastSample.gasK.combustion,v.state.stations.burner.temperatureK);assert.equal(d.streakCapacity,96);assert.equal(d.wallTintApplied,false);
    b.command('stop');b.advance(1);fx.update(b.view());assert.equal(fx.diagnostics().lastSample.flowVisible,true);b.setSeparated(true);fx.update(b.view());assert.equal(fx.group.visible,false);
    let disposed=0;fx.group.children.forEach(o=>o.geometry.addEventListener('dispose',()=>disposed++));fx.dispose();assert.equal(fx.group.parent,null);assert.equal(disposed,2);fx.dispose();assert.equal(disposed,2);
  }finally{fx.dispose();e.dispose();b.dispose();}
});
function fakeAudio(){const log={created:0,stopped:0,disconnected:0,closed:0},param=()=>({value:0,setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}});
  const node=(source=false)=>{log.created++;return {gain:param(),frequency:param(),connect(){},disconnect(){log.disconnected++;},...(source?{start(){},stop(){log.stopped++;}}:{})};};
  const context={currentTime:0,sampleRate:100,destination:{},state:'suspended',createGain:()=>node(),createOscillator:()=>node(true),createBufferSource:()=>node(true),createBiquadFilter:()=>node(),createBuffer:(n,length)=>({getChannelData:()=>new Float32Array(length)}),async resume(){this.state='running';},async suspend(){this.state='suspended';},async close(){this.state='closed';log.closed++;}};return {context,log};
}
test('synth audio follows shared spool parameters, never stacks loops and mutes/disposes on suspension',async()=>{
  const fake=fakeAudio(),audio=createEngineAudio({factory:()=>fake.context}),b=createBench('turbofan');b.command('mode','bench');b.command('start');b.advance(25);b.command('sound',true);await audio.enable();await audio.enable();assert.equal(fake.log.created,8);audio.update(b.view());assert.equal(audio.status().lastParameters.primaryHz,b.view().projection.audio.primaryHz);assert.ok(audio.status().lastParameters.gainTarget>0);
  b.suspend();audio.update(b.view());assert.equal(audio.status().lastParameters.gainTarget,0);audio.suspend();assert.equal(fake.context.state,'suspended');audio.dispose();audio.dispose();assert.equal(fake.log.stopped,3);assert.equal(fake.log.disconnected,8);assert.equal(fake.log.closed,1);assert.equal(audio.status().nodeCount,0);b.dispose();
});
