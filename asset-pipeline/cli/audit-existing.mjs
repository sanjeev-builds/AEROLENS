// Read-only audit of the SAVED delivery. Does not regenerate or modify its files.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { buildTurbofan } from '../src/builders/turbofan.mjs';
import { expandAssembly, glbJson } from '../src/export.mjs';
import { validateRoundTrip } from '../src/validate.mjs';

const root=new URL('../../',import.meta.url),hash=b=>createHash('sha256').update(b).digest('hex');
const bytes=await readFile(new URL('assets/generated/turbofan/turbofan.glb',root));
const data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),json=glbJson(data);
const manifest=JSON.parse(await readFile(new URL('assets/generated/turbofan/turbofan.components.json',root),'utf8'));
const report={recordedAt:new Date().toISOString(),kind:'Saved GLB numeric audit; no Blender import or visual review',
  artifact:{file:manifest.artifact.file,bytes:bytes.length,sha256:hash(bytes)},blender:'not run',visualReview:'not run'};
assert.deepEqual(report.artifact,manifest.artifact);
report.bundle=[];
for(const file of ['turbofan.glb','turbofan.components.json','validation.json','mechanica.LICENSE','three.LICENSE']) {
  const content=await readFile(new URL('assets/generated/turbofan/'+file,root));
  report.bundle.push({file,bytes:content.length,sha256:hash(content)});
}
assert.equal(hash(await readFile(new URL('assets/generated/turbofan/mechanica.LICENSE',root))),hash(await readFile(new URL('third-party/mechanica.LICENSE',root))));
assert.equal(hash(await readFile(new URL('assets/generated/turbofan/three.LICENSE',root))),hash(await readFile(new URL('upstream/mechanica/node_modules/three/LICENSE',root))));
const view=new DataView(data),binStart=20+view.getUint32(12,true)+8;
assert.equal(view.getUint32(binStart-4,true),0x004e4942,'BIN chunk required');
const sizes={5121:1,5123:2,5125:4,5126:4},readers={5121:'getUint8',5123:'getUint16',5125:'getUint32',5126:'getFloat32'};
const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
function accessor(id) {
  const a=json.accessors[id],b=json.bufferViews[a.bufferView];
  assert.ok(!a.sparse&&!a.normalized&&b.buffer===0,'Audit expects plain local accessors');
  const width=widths[a.type],size=sizes[a.componentType],stride=b.byteStride??width*size;
  assert.ok(width&&size,'Unsupported accessor type');
  return Array.from({length:a.count*width},(_,i)=>view[readers[a.componentType]](
    binStart+(b.byteOffset??0)+(a.byteOffset??0)+Math.floor(i/width)*stride+(i%width)*size,true));
}
function topology(positions,indices) {
  // Weld only a diagnostic copy at 1e-6 source units, so UV seams do not masquerade as holes.
  const weld=new Map(),ids=[];
  for(let i=0;i<positions.length;i+=3) {
    const key=positions.slice(i,i+3).map(v=>Math.round(v/1e-6)).join(',');
    if(!weld.has(key))weld.set(key,weld.size);ids.push(weld.get(key));
  }
  const edges=new Map();let degenerateTriangles=0;
  for(let i=0;i<indices.length;i+=3) {
    const [a,b,c]=indices.slice(i,i+3),p=k=>positions.slice(k*3,k*3+3);
    const av=p(a),bv=p(b).map((v,j)=>v-av[j]),cv=p(c).map((v,j)=>v-av[j]);
    const cross=[bv[1]*cv[2]-bv[2]*cv[1],bv[2]*cv[0]-bv[0]*cv[2],bv[0]*cv[1]-bv[1]*cv[0]];
    if(cross.reduce((s,v)=>s+v*v,0)<1e-20){degenerateTriangles++;continue;}
    for(const [u,v] of [[ids[a],ids[b]],[ids[b],ids[c]],[ids[c],ids[a]]]) {
      const key=[Math.min(u,v),Math.max(u,v)].join(':');edges.set(key,(edges.get(key)??0)+1);
    }
  }
  return {degenerateTriangles,weldedBoundaryEdges:[...edges.values()].filter(n=>n===1).length,
    weldedNonmanifoldEdges:[...edges.values()].filter(n=>n>2).length};
}
const a=buildTurbofan();
try {
  report.validation=await validateRoundTrip(a,{...expandAssembly(a),data},json,manifest);
  const savedValidation=JSON.parse(await readFile(new URL('assets/generated/turbofan/validation.json',root),'utf8'));
  for(const field of ['status','nodes','pieces','maxMatrixError','bounds','tolerances','geometry'])assert.deepEqual(savedValidation[field],report.validation[field],'Saved validation '+field);
  const sources=new Map(a.pieces.map(p=>[p.id,p.source]));
  report.meshes=json.meshes.map((mesh,index)=>{
    assert.equal(mesh.primitives.length,1);const primitive=mesh.primitives[0];assert.equal(primitive.mode??4,4);
    const position=accessor(primitive.attributes.POSITION),normal=accessor(primitive.attributes.NORMAL);
    const indices=primitive.indices===undefined?Array.from({length:position.length/3},(_,i)=>i):accessor(primitive.indices);
    const pieces=manifest.pieces.filter(p=>p.meshIndex===index),g=sources.get(pieces[0].id).geometry;
    // Compare actual persisted topology too; the existing loader check compares positions/normals.
    assert.deepEqual(position,Array.from(g.attributes.position.array));
    assert.deepEqual(indices,Array.from(g.index?.array??indices));
    assert.ok(normal.every(Number.isFinite));
    const uv=primitive.attributes.TEXCOORD_0===undefined?null:accessor(primitive.attributes.TEXCOORD_0);
    if(uv)assert.deepEqual(uv,Array.from(g.attributes.uv.array));
    return {index,sourceMeshId:pieces[0].sourceMeshId,role:pieces[0].name,componentId:pieces[0].componentId,
      vertices:position.length/3,triangles:indices.length/3,uses:pieces.length,logicalTriangles:indices.length/3*pieces.length,
      geometryFingerprint:hash(JSON.stringify({position,normal,uv,indices})),
      ...topology(position,indices)};
  });
  report.statistics={nodes:json.nodes.length,meshObjects:json.nodes.filter(n=>n.mesh!==undefined).length,
    independentPieces:manifest.pieces.filter(p=>p.kind==='independent').length,
    decorativeMarkings:manifest.pieces.filter(p=>p.kind==='decorative').length,
    uniqueMeshes:json.meshes.length,materials:json.materials.length,
    storedTriangles:report.meshes.reduce((s,m)=>s+m.triangles,0),logicalTriangles:report.meshes.reduce((s,m)=>s+m.logicalTriangles,0),
    storedVertices:report.meshes.reduce((s,m)=>s+m.vertices,0),rotorGroups:manifest.rotors.length,
    bounds:manifest.geometrySummary.bounds,
    dimensions:manifest.geometrySummary.bounds.max.map((v,i)=>v-manifest.geometrySummary.bounds.min[i])};
  assert.equal(report.statistics.logicalTriangles,manifest.geometrySummary.logicalTriangles);
  report.components=manifest.components.map(c=>{
    const pieces=manifest.pieces.filter(p=>p.componentId===c.id),meshes=report.meshes.filter(m=>m.componentId===c.id);
    return {id:c.id,pieces:pieces.length,independent:pieces.filter(p=>p.kind==='independent').length,
      decorative:pieces.filter(p=>p.kind==='decorative').length,logicalTriangles:meshes.reduce((s,m)=>s+m.logicalTriangles,0),
      uniqueMeshes:meshes.length,materials:new Set(pieces.flatMap(p=>p.materialIds)).size,bounds:c.bounds};
  });
  const materialGroups=new Map();
  for(const m of json.materials) {
    const {name,extras,...values}=m,key=JSON.stringify(values);
    if(!materialGroups.has(key))materialGroups.set(key,[]);materialGroups.get(key).push(name);
  }
  report.materials={uniqueValueSets:materialGroups.size,identicalValueGroups:[...materialGroups.values()].filter(v=>v.length>1),
    doubleSided:json.materials.filter(m=>m.doubleSided).length,textures:json.textures?.length??0};
  report.attachments={decorations:manifest.pieces.filter(p=>p.attachedTo).length,
    hosts:[...new Set(manifest.pieces.map(p=>p.attachedTo).filter(Boolean))]};
  const geometryGroups=new Map();
  for(const mesh of report.meshes) {
    if(!geometryGroups.has(mesh.geometryFingerprint))geometryGroups.set(mesh.geometryFingerprint,[]);
    geometryGroups.get(mesh.geometryFingerprint).push(mesh);
  }
  report.geometryReuse={uniqueBufferValueSets:geometryGroups.size,
    equivalentMeshGroups:[...geometryGroups.values()].filter(g=>g.length>1).map(g=>({meshIndexes:g.map(m=>m.index),
      sourceMeshIds:g.map(m=>m.sourceMeshId),trianglesEach:g[0].triangles,objectUses:g.reduce((s,m)=>s+m.uses,0)}))};
  report.topologyNote='Diagnostic positional weld at 1e-6; degenerate triangles excluded from edge counts. Open/nonmanifold edges are review candidates, not proof of missing export surfaces. No geometry repaired.';
  report.optimizationCandidates=[...report.meshes].sort((x,y)=>y.logicalTriangles-x.logicalTriangles).slice(0,20);
  report.status='passed';
}finally{a.dispose();}
// Re-read to demonstrate the audit did not alter the original delivery.
assert.equal(hash(await readFile(new URL('assets/generated/turbofan/turbofan.glb',root))),report.artifact.sha256);
const target=new URL('docs/evidence/2026-11-01-saved-glb-audit.json',root);
await writeFile(target,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({report:fileURLToPath(target),status:report.status,statistics:report.statistics,components:report.components,
  materials:report.materials,attachments:report.attachments},null,2));
