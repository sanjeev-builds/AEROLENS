import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../src/three.mjs';
import { createEngine } from '../src/runtime.mjs';
import { presentation } from '../src/design.mjs';
import { fitBounds,boundsCorners,meshBoundsPoints,fitPoints } from '../src/framing.mjs';
test('desktop, preview, immersive entry and exit have explicit spatial visibility',()=>{
  assert.deepEqual(presentation(),{spatialVisible:false,desktopVisible:true,preview:false});
  assert.equal(presentation({preview:true}).spatialVisible,true);
  assert.deepEqual(presentation({immersive:true}),{spatialVisible:true,desktopVisible:false,preview:false});
  assert.equal(presentation({immersive:false,preview:false}).spatialVisible,false);
});
test('bounds fitter retains all corners for tall propeller and narrow/wide viewports',()=>{
  const box=new T.Box3(new T.Vector3(-1,-2,-.8),new T.Vector3(1,2,.8));
  for(const aspect of [.35,.7,1,2,3]){const camera=new T.PerspectiveCamera(42,aspect,.03,60),fit=fitBounds(box,{aspect});
    camera.position.copy(fit.position);camera.lookAt(fit.center);camera.updateMatrixWorld();
    for(const p of boundsCorners(box)){p.project(camera);assert.ok(Math.abs(p.x)<.87&&Math.abs(p.y)<.87);}
  }
});
test('single and multi-assembly highlights restore every runtime material exactly',()=>{
  const e=createEngine();try{
    const materials=new Set(e.picks.map(p=>p.material)),rest=new Map([...materials].map(m=>[m,{color:m.color.toArray(),emissive:m.emissive.toArray(),strength:m.emissiveIntensity}]));
    const positions=e.picks.map(p=>p.geometry.attributes.position.array.slice()),normals=e.picks.map(p=>p.geometry.attributes.normal.array.slice());
    for(const id of e.components.map(c=>c.id)){e.setSelected(id);assert.deepEqual(e.getHighlighted(),[id]);e.setSelected(null);}
    e.setHighlights(['turbine','shaft']);assert.deepEqual(e.getHighlighted(),['turbine','shaft']);e.reset();
    for(const [m,value] of rest){assert.deepEqual(m.color.toArray(),value.color);assert.deepEqual(m.emissive.toArray(),value.emissive);assert.equal(m.emissiveIntensity,value.strength);}
    e.picks.forEach((p,i)=>{assert.deepEqual(p.geometry.attributes.position.array,positions[i]);assert.deepEqual(p.geometry.attributes.normal.array,normals[i]);});
    assert.throws(()=>e.setHighlights(['invented-part']),/Unknown component/);
  }finally{e.dispose();}
});
test('the complete rotating propeller remains framed at narrow and wide aspects',()=>{
  for(const aspect of [.5,1.8]){const e=createEngine({kind:'turboprop'});try{
    e.root.rotation.y=.65;const camera=new T.PerspectiveCamera(42,aspect,.03,60),fit=fitPoints(meshBoundsPoints(e.root),{aspect});camera.position.copy(fit.position);camera.lookAt(fit.center);camera.updateMatrixWorld();e.setPlaying(true);
    for(let i=0;i<48;i++){e.update(.1);for(const p of meshBoundsPoints(e.root)){p.project(camera);assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1,'Rotating propeller clipped');}}
  }finally{e.dispose();}}
});
