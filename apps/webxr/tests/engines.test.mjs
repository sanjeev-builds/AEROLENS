import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine,ENGINE_OPTIONS } from '../src/runtime.mjs';
import * as T from '../src/three.mjs';
import { fixture } from '../../../upstream/mechanica/.sites-runtime/explosion-check/fixture.mjs';

for(const {id:kind} of ENGINE_OPTIONS){
  test(`${kind}: component selection, play/pause, longitudinal cut and exact module reset`,()=>{
    const e=createEngine({kind});
    try{
      assert.equal(e.components.length,7);assert.ok(e.picks.every(p=>e.components.some(c=>c.id===p.userData.componentId)));
      e.setSelected('shaft');assert.equal(e.snapshot().selected,'shaft');
      e.setPlaying(true);e.update(.1);const phase=e.snapshot().phase;assert.ok(phase>0);
      e.setPlaying(false);e.update(.1);assert.equal(e.snapshot().phase,phase);
      e.setSeparated(true,{immediate:true});e.update(0);assert.notEqual(e.groups.fan.position.x,0);
      e.setSeparated(false,{immediate:true});e.update(0);
      e.setCutaway(true);e.update(0);
      assert.ok(e.picks.every(p=>p.material.clippingPlanes.length===1));
      const ray=new T.Raycaster(new T.Vector3(0,0,8),new T.Vector3(0,0,-1));
      assert.equal(e.raycast(ray)[0].object.userData.componentId,'shaft');
      e.reset();e.update(0);assert.deepEqual(e.snapshot(),{kind,quality:'mobile',selected:null,playing:false,cutaway:false,separation:0,targetSeparation:0,phase:0,disposed:false});
      for(const group of Object.values(e.groups))assert.deepEqual(group.position.toArray(),[0,0,0]);
      const bounds=e.homeBounds.clone();assert.ok(Number.isFinite(bounds.min.x)&&bounds.max.x>bounds.min.x);
      let geometryDisposed=0,materialDisposed=0;
      new Set(e.picks.map(p=>p.geometry)).forEach(g=>g.addEventListener('dispose',()=>geometryDisposed++));
      new Set(e.picks.map(p=>p.material)).forEach(m=>m.addEventListener('dispose',()=>materialDisposed++));
      const parent=new T.Group();parent.add(e.root);e.dispose();assert.equal(parent.children.length,0);
      assert.ok(geometryDisposed>0&&materialDisposed>0);const count=geometryDisposed;e.dispose();assert.equal(geometryDisposed,count);
      assert.throws(()=>e.update(0),/Disposed/);
    }finally{e.dispose();}
  });
}

for(const kind of ['turbojet','turboprop'])test(`${kind}: extracted detailed geometry and rest transforms agree with untouched upstream fixture`,()=>{
  const e=createEngine({kind,quality:'reference'}),oracle=fixture(kind),actual=[],expected=[];
  try{
    e.root.traverse(o=>{if(o.isMesh)actual.push(o);});oracle.model.traverse(o=>{if(o.isMesh)expected.push(o);});
    assert.equal(actual.length,expected.length);
    actual.forEach((mesh,i)=>{
      const source=expected[i];assert.equal(mesh.isInstancedMesh,source.isInstancedMesh);if(mesh.isInstancedMesh)assert.equal(mesh.count,source.count);
      assert.deepEqual(mesh.geometry.attributes.position.array,source.geometry.attributes.position.array);
      assert.deepEqual(mesh.geometry.attributes.normal.array,source.geometry.attributes.normal.array);
      assert.deepEqual(mesh.geometry.index?.array,source.geometry.index?.array);
      for(let n=0;n<16;n++)assert.ok(Math.abs(mesh.matrixWorld.elements[n]-source.matrixWorld.elements[n])<1e-6);
    });
  }finally{e.dispose();oracle.controller.dispose();}
});

test('mobile blade derivatives retain source normal samples and finite unit normals on all engines',()=>{
  for(const {id:kind} of ENGINE_OPTIONS){const e=createEngine({kind});try{
    assert.ok(e.stats.logicalTriangles<e.reference.logicalTriangles*.4);
    for(const mesh of e.picks){const normals=mesh.geometry.attributes.normal;for(let i=0;i<normals.count;i++){
      const length=Math.hypot(normals.getX(i),normals.getY(i),normals.getZ(i));assert.ok(Number.isFinite(length)&&Math.abs(length-1)<1e-3,`${kind} / ${mesh.name}`);
    }}
  }finally{e.dispose();}}
});
