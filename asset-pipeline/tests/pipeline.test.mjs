import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as T from '../src/three.mjs';
import { buildTurbofan } from '../src/builders/turbofan.mjs';
import { installNodeFileReader } from '../src/node-file-reader.mjs';
import { expandAssembly, serializeAssembly, glbJson } from '../src/export.mjs';
import { bounds, createManifest } from '../src/manifest.mjs';
import { closeArray, checkGeometry, validateRoundTrip } from '../src/validate.mjs';
import { exportTurbofan } from '../cli/export.mjs';

// The untouched upstream engine suite creates this independent oracle. Run it first.
import { fixture } from '../../upstream/mechanica/.sites-runtime/explosion-check/fixture.mjs';
import { getParts } from '../../upstream/mechanica/.sites-runtime/explosion-check/engine-data.mjs';
const hash=data=>createHash('sha256').update(new Uint8Array(data)).digest('hex');
const source={repository:'https://github.com/PouyanJay/mechanica.git',commit:'a1d52be81b5e9ea125df337a3b30039ff996edc8',
  builderSha256:'0'.repeat(64),threeVersion:'0.180.0',license:'mechanica.LICENSE'};
installNodeFileReader();

test('builder constructs without DOM/renderer, with complete unique component and piece identities',()=>{
  assert.equal(typeof document,'undefined');assert.equal(typeof window,'undefined');
  const a=buildTurbofan();
  try {
    assert.deepEqual(a.components,getParts('turbofan'));
    assert.equal(a.pieces.length,2075);assert.equal(a.pieces.filter(p=>p.kind==='independent').length,1835);
    assert.equal(a.pieces.filter(p=>p.kind==='decorative').length,240);
    assert.equal(a.rotorDefinitions.length,15);assert.equal(new Set(a.pieces.map(p=>p.id)).size,2075);
    assert.equal(new Set(a.pieces.map(p=>p.sourceDiagnosticId)).size,2075);
    for(const group of Object.values(a.groups))assert.ok(group.children.length>0);
    assert.ok([...a.materialMap.values()].every(m=>m.clippingPlanes.length===0));
    checkGeometry(a);
  }finally{a.dispose();}
});

test('all geometry, material values, instances, bounds and rotor origins match the independent pinned upstream fixture',()=>{
  const reference=fixture('turbofan'),a=buildTurbofan(),sources=[];
  reference.model.traverse(o=>{if(o.isMesh)sources.push(o);});
  try {
    assert.equal(sources.length,a.sources.length);
    for(let i=0;i<sources.length;i++) {
      const actual=a.sources[i],expected=sources[i];
      assert.equal(actual.isInstancedMesh,expected.isInstancedMesh);
      if(actual.isInstancedMesh)assert.equal(actual.count,expected.count);
      for(const name of Object.keys(expected.geometry.attributes)) {
        assert.deepEqual(actual.geometry.attributes[name].array,expected.geometry.attributes[name].array,`source ${i} ${name}`);
      }
      assert.deepEqual(actual.geometry.index?.array,expected.geometry.index?.array);
      closeArray(actual.matrixWorld.toArray(),expected.matrixWorld.toArray(),0,`source ${i}`);
      closeArray([...actual.material.color.toArray(),actual.material.roughness,actual.material.metalness],
        [...expected.material.color.toArray(),expected.material.roughness,expected.material.metalness],0,'material');
      assert.equal(actual.material.side,expected.material.side);
    }
    const oracle=reference.controller.pieces;
    assert.equal(a.pieces.length,oracle.length);
    for(let i=0;i<oracle.length;i++) {
      assert.equal(a.pieces[i].sourceDiagnosticId,oracle[i].id);
      assert.equal(a.pieces[i].kind,oracle[i].attachment?'decorative':'independent');
      closeArray(a.pieces[i].worldMatrix.toArray(),oracle[i].home.toArray(),0,'oracle piece home');
    }
    closeArray(bounds(a.root).min,bounds(reference.model).min,0,'source bounds min');
    closeArray(bounds(a.root).max,bounds(reference.model).max,0,'source bounds max');
    assert.equal(a.rotors.length,reference.rotors.length);
    a.rotors.forEach((r,i)=>closeArray(r.matrixWorld.toArray(),reference.rotors[i].matrixWorld.toArray(),0,'rotor origin'));
  }finally{a.dispose();reference.controller.dispose();}
});

test('every expanded instance retains placement; pivot rotation and asymmetric parent transform preserve orientation',()=>{
  const a=buildTurbofan();
  try {
    a.root.position.set(2.1,-.3,1.7);a.root.rotation.set(.11,.27,-.09);a.root.scale.set(1.2,.8,1.1);
    a.rotors[0].rotation.x=.37;
    a.root.updateWorldMatrix(true,true);
    const expanded=expandAssembly(a),matrix=new T.Matrix4();
    for(const piece of a.pieces) {
      matrix.identity();if(piece.sourceInstanceIndex!==null)piece.source.getMatrixAt(piece.sourceInstanceIndex,matrix);
      const expected=piece.source.matrixWorld.clone().multiply(matrix);
      closeArray(expanded.byId.get(piece.id).matrixWorld.toArray(),expected.toArray(),1e-5,piece.id);
    }
    const marker=a.pieces.find(p=>p.kind==='decorative'),host=expanded.byId.get(marker.attachedTo);
    const node=expanded.byId.get(marker.id),before=node.matrixWorld.clone(),hostBefore=host.matrixWorld.clone();
    host.position.y+=.35;expanded.root.updateWorldMatrix(true,true);
    // Compare the world displacement via the host's changed transform, including scaled/rotated ancestors.
    const expected=host.matrixWorld.clone().multiply(hostBefore.invert()).multiply(before);
    assert.ok(!node.matrixWorld.equals(before),'Decoration must follow moved host');
    assert.equal(node.parent.parent,host);
    closeArray(node.matrixWorld.toArray(),expected.toArray(),1e-5,'host-relative decoration movement');
  }finally{a.dispose();}
});

test('GLB loads with hierarchy, IDs, transforms, buffers and materials matching manifest; repeated exports are byte-identical',async()=>{
  const a=buildTurbofan(),b=buildTurbofan();
  try {
    const exported=await serializeAssembly(a),json=glbJson(exported.data);
    const artifact={file:'turbofan.glb',sha256:hash(exported.data),bytes:exported.data.byteLength};
    const manifest=createManifest(a,exported,json,artifact,source);
    const result=await validateRoundTrip(a,exported,json,manifest);
    assert.equal(result.status,'passed');
    assert.ok(json.meshes.length<a.pieces.length/10,'Repeated pieces should share mesh data');
    assert.ok(!json.extensionsRequired?.includes('EXT_mesh_gpu_instancing'));
    assert.equal(json.nodes.filter(n=>n.mesh!==undefined).length,2075);
    const second=await serializeAssembly(b);
    assert.deepEqual(a.pieces.map(p=>p.id),b.pieces.map(p=>p.id));
    assert.equal(hash(exported.data),hash(second.data),'GLB byte repeatability');
    assert.deepEqual(manifest,createManifest(b,second,glbJson(second.data),artifact,source));
    const broken=structuredClone(manifest);broken.pieces[0].home.worldMatrix[12]+=1;
    await assert.rejects(validateRoundTrip(a,exported,json,broken),/source placement/);
    const invalid=structuredClone(manifest);delete invalid.units;
    await assert.rejects(validateRoundTrip(a,exported,json,invalid));
  }finally{a.dispose();b.dispose();}
});

test('invalid finite data and singular transforms are rejected',()=>{
  const a=buildTurbofan();
  try {
    const array=a.sources[0].geometry.attributes.position.array,original=array[0];array[0]=NaN;
    assert.throws(()=>checkGeometry(a),/non-finite/);array[0]=original;
    a.pieces[0].worldMatrix.makeScale(0,1,1);
    assert.throws(()=>checkGeometry(a),/Singular/);
  }finally{a.dispose();}
});

test('Node Blob adapter handles the exact asynchronous array-buffer and data-URL paths used by r180',async()=>{
  const read=method=>new Promise((resolve,reject)=>{
    const r=new FileReader();r[method](new Blob(['abc'],{type:'text/plain'}));
    r.onloadend=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  });
  assert.equal(new TextDecoder().decode(await read('readAsArrayBuffer')),'abc');
  assert.equal(await read('readAsDataURL'),'data:text/plain;base64,YWJj');
});

test('export command writes assets that can be read, hash-checked and loaded back from disk',async()=>{
  const output=fileURLToPath(new URL('../../.local/pipeline-test-output/',import.meta.url));await mkdir(output,{recursive:true});
  const result=await exportTurbofan(output),manifest=JSON.parse(await readFile(output+'/turbofan.components.json','utf8'));
  const bytes=await readFile(output+'/turbofan.glb'),data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
  assert.equal(hash(data),manifest.artifact.sha256);assert.equal(bytes.length,manifest.artifact.bytes);
  const a=buildTurbofan();
  try {const expanded=expandAssembly(a);await validateRoundTrip(a,{...expanded,data},glbJson(data),manifest);}
  finally{a.dispose();}
  assert.equal(result.validation.status,'passed');
  assert.ok((await readFile(output+'/mechanica.LICENSE','utf8')).includes('Copyright (c) 2026 PouyanJay'));
});
