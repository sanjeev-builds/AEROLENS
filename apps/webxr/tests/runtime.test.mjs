import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../src/three.mjs';
import { createEngine,recenterPose } from '../src/runtime.mjs';
import { build,dist } from '../scripts/build.mjs';
import { startServer } from '../scripts/serve.mjs';

test('mobile derivative keeps instanced identities and finite geometry while reducing reference triangles',()=>{
  const mobile=createEngine(),detail=createEngine({quality:'reference'});
  try{
    assert.equal(detail.stats.logicalTriangles,1732128);assert.ok(mobile.stats.logicalTriangles<detail.stats.logicalTriangles*.4);
    assert.equal(mobile.stats.logicalPieces,2075);assert.equal(mobile.stats.drawObjects,detail.stats.drawObjects);
    for(const pick of mobile.picks){assert.ok(pick.userData.componentId);assert.ok(Array.from(pick.geometry.attributes.position.array).every(Number.isFinite));}
    mobile.setSelected('compressor');assert.ok(mobile.picks.some(p=>p.material.emissive.getHex()!==0));
    mobile.groups.fan.position.x+=3;mobile.reset();assert.equal(mobile.groups.fan.position.x,0);
  }finally{mobile.dispose();detail.dispose();}
});

test('recenter moves the exhibit to the user heading without altering the tracked camera',()=>{
  const head=new T.Vector3(2,1.65,3),forward=new T.Vector3(1,.3,0),pose=recenterPose(head,forward);
  assert.deepEqual(head.toArray(),[2,1.65,3]);assert.equal(pose.position.y,0);
  const actual=new T.Vector3(0,0,-1).applyAxisAngle(new T.Vector3(0,1,0),pose.yaw);
  assert.ok(actual.distanceTo(new T.Vector3(1,0,0))<1e-8);
});

test('Argon markings reproduced in procedural runtime; deadline hides them and longitudinal cut exposes shaft/injector',()=>{
  const engine=createEngine();try{
    assert.equal(engine.markingDiagnostics.count,240);
    assert.ok(engine.markingDiagnostics.minRadialOffset<-.02);assert.ok(engine.markingDiagnostics.maxRadialOffset>.032);
    assert.ok(!engine.picks.some(p=>p.userData.kind==='decorative'));
    const ray=new T.Raycaster(new T.Vector3(0,0,8),new T.Vector3(0,0,-1));
    engine.update(0);assert.equal(engine.raycast(ray)[0].object.userData.componentId,'casing');
    engine.setCutaway(true);engine.update(0);assert.equal(engine.raycast(ray)[0].object.userData.componentId,'shaft');
    ray.ray.origin.set(.91,.84,8);const hit=engine.raycast(ray)[0];assert.equal(hit.object.userData.componentId,'combustor');
    assert.equal(hit.object.userData.pieceName,'Fuel injector');
  }finally{engine.dispose();}
});

test('static build serves only packaged application/dependencies with XR permissions',async()=>{
  const manifest=await build();assert.equal(manifest.three,'0.180.0');
  const server=await startServer({port:0});
  try{const origin=`http://127.0.0.1:${server.address().port}`;
    const page=await fetch(origin);assert.equal(page.status,200);assert.match(await page.text(),/immersive|Enter|enter-vr/);
    assert.equal(page.headers.get('permissions-policy'),'xr-spatial-tracking=(self)');
    assert.equal((await fetch(origin+'/apps/webxr/src/main.mjs')).status,200);
    assert.notEqual((await fetch(origin+'/%2e%2e/.git/config')).status,200);
    assert.equal((await fetch(origin+'/upstream/mechanica/package.json')).status,404);
    assert.equal((await fetch(origin+'/api/measurements',{method:'POST',headers:{Origin:'https://example.invalid','Content-Type':'application/json'},body:'{}'})).status,403);
    assert.equal((await fetch(origin+'/api/measurements',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{"kind":"invalid","samples":[]}'})).status,400);
    // A full bounded operating recording exceeds the old inspection-only cap.
    const sample={verificationMode:'desktop only',operating:{source:'Educational model, not measurements',rpm:7200},diagnostic:'x'.repeat(1400)};
    const payload={kind:'aerolens.webxr.measurement.v1',samples:Array(300).fill(sample)};
    assert.ok(JSON.stringify(payload).length>262144);
    assert.equal((await fetch(origin+'/api/measurements',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(payload)})).status,201);
    assert.equal((await fetch(origin+'/api/measurements',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({...payload,samples:Array(301).fill(sample)})})).status,400);
    assert.equal((await fetch(origin+'/api/measurements',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'x'.repeat(1024*1024+1)})).status,413);
  }finally{await new Promise(resolve=>server.close(resolve));}
});
