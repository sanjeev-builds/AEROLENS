import test from 'node:test';import assert from 'node:assert/strict';
import { createEngine,ENGINE_OPTIONS } from '../src/runtime.mjs';
for(const {id:kind} of ENGINE_OPTIONS)test(`${kind}: full module bounds have clearance and repeated reassembly has no drift`,()=>{
  const e=createEngine({kind});try{
    e.root.updateWorldMatrix(true,true);const home=new Map(e.picks.map(p=>[p.name,p.matrixWorld.toArray()]));
    e.setPlaying(true);e.update(.1);e.setPlaying(false);
    for(let cycle=0;cycle<8;cycle++){e.setSeparated(true,{immediate:true});e.update(0);assert.equal(e.snapshot().playing,false);assert.equal(e.separationAudit().passed,true,JSON.stringify(e.separationAudit()));
      for(const c of e.components)assert.ok(e.moduleAnchor(c.id).toArray().every(Number.isFinite));
      // A common rigid transform cannot invalidate the separating planes.
      e.root.rotation.set(.4,.6,.2);e.root.scale.setScalar(.2);e.root.position.set(1,2,3);assert.equal(e.separationAudit().passed,true);
      e.root.rotation.set(0,0,0);e.root.scale.setScalar(1);e.root.position.set(0,0,0);e.setSeparated(false,{immediate:true});e.reset();e.update(0);e.root.updateWorldMatrix(true,true);
      for(const p of e.picks)p.matrixWorld.toArray().forEach((v,i)=>assert.ok(Math.abs(v-home.get(p.name)[i])<1e-10));
    }
  }finally{e.dispose();}
});
