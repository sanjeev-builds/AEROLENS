import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as T from './three.mjs';
import { GLTFLoader } from '../../upstream/mechanica/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { bounds, TOLERANCES } from './manifest.mjs';

const require=createRequire(new URL('../../upstream/mechanica/package.json',import.meta.url));
const Ajv=require('ajv');
const schema=JSON.parse(readFileSync(new URL('../component-manifest.schema.json',import.meta.url),'utf8'));
const validateSchema=new Ajv({allErrors:true}).compile(schema);
export function closeArray(actual,expected,tolerance=TOLERANCES.matrix,label='numeric comparison') {
  assert.equal(actual.length,expected.length,label);
  for(let i=0;i<actual.length;i++)assert.ok(Number.isFinite(actual[i])&&Number.isFinite(expected[i])&&Math.abs(actual[i]-expected[i])<=tolerance,`${label}[${i}]: ${actual[i]} vs ${expected[i]}`);
}

export function checkGeometry(assembly) {
  const diagnostics=[];let vertices=0,triangles=0;
  for(const source of assembly.sources) {
    const g=source.geometry,position=g.attributes.position,normal=g.attributes.normal;
    assert.ok(position?.count>0&&normal?.count===position.count,`${source.name}: positions and normals required`);
    for(const attribute of Object.values(g.attributes))assert.ok(Array.from(attribute.array).every(Number.isFinite),`${source.name}: non-finite attribute`);
    let zeroNormals=0,degenerateFaces=0;
    for(let i=0;i<normal.count;i++) {
      const length=new T.Vector3().fromBufferAttribute(normal,i).length();
      if(length===0)zeroNormals++;
      else assert.ok(Math.abs(length-1)<TOLERANCES.normalLength,`${source.name}: non-unit normal`);
    }
    const count=g.index?.count??position.count;
    assert.equal(count%3,0);const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
    for(let i=0;i<count;i+=3) {
      const indices=[0,1,2].map(j=>g.index?g.index.getX(i+j):i+j);
      assert.ok(indices.every(index=>Number.isInteger(index)&&index>=0&&index<position.count),'Invalid index');
      a.fromBufferAttribute(position,indices[0]);b.fromBufferAttribute(position,indices[1]);c.fromBufferAttribute(position,indices[2]);
      if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-20)degenerateFaces++;
    }
    if(zeroNormals||degenerateFaces)diagnostics.push({sourceMeshId:source.name,zeroNormals,degenerateFaces,
      treatment:'Retained from the upstream reference; not silently repaired or removed.'});
    vertices+=position.count;triangles+=count/3;
    closeArray(source.matrixWorld.toArray(),source.matrixWorld.toArray());
  }
  for(const piece of assembly.pieces) {
    assert.ok(Math.abs(piece.worldMatrix.determinant())>1e-12,'Singular piece transform');
    closeArray(piece.worldMatrix.toArray(),piece.worldMatrix.toArray());
  }
  return {sourceVertices:vertices,sourceTriangles:triangles,diagnostics};
}

export async function validateRoundTrip(assembly,exported,json,manifest) {
  assert.ok(validateSchema(manifest),JSON.stringify(validateSchema.errors));
  assert.equal(createHash('sha256').update(new Uint8Array(exported.data)).digest('hex'),manifest.artifact.sha256,'GLB artifact hash');
  assert.equal(exported.data.byteLength,manifest.artifact.bytes,'GLB byte count');
  assert.equal(new Set(manifest.nodes.map(n=>n.id)).size,manifest.nodes.length,'Duplicate node ID');
  assert.equal(new Set(manifest.pieces.map(p=>p.id)).size,manifest.pieces.length,'Duplicate piece ID');
  assert.equal(manifest.nodes.length,json.nodes.length,'GLB/manifest node count');
  assert.equal(manifest.pieces.length,assembly.pieces.length);
  assert.deepEqual(manifest.components.map(c=>c.id),['fan','compressor','combustor','turbine','nozzle','casing','shaft']);
  const nodes=new Map(manifest.nodes.map(n=>[n.id,n]));
  const pieces=new Map(manifest.pieces.map(p=>[p.id,p]));
  const sourcePieces=new Map(assembly.pieces.map(p=>[p.id,p]));
  const materials=new Map(manifest.materials.map(m=>[m.id,m]));
  assert.equal(materials.size,manifest.materials.length,'Duplicate material ID');
  assert.equal(materials.size,assembly.materialMap.size,'Material inventory');
  for(const material of manifest.materials) {
    const expected=assembly.materialMap.get(material.id);assert.ok(expected,'Unknown material');
    closeArray(material.baseColor,[...expected.color.toArray(),expected.opacity]);
    closeArray([material.metallic,material.roughness],[expected.metalness,expected.roughness]);
    closeArray(material.emissive,expected.emissive.toArray());
  }
  assert.equal(manifest.geometrySummary.independentPieces,assembly.pieces.filter(p=>p.kind==='independent').length);
  assert.equal(manifest.geometrySummary.decorativePieces,assembly.pieces.filter(p=>p.kind==='decorative').length);
  assert.equal(manifest.geometrySummary.exportedMeshNodes,assembly.pieces.length);
  assert.equal(manifest.geometrySummary.exportedNodes,manifest.nodes.length);
  assert.equal(manifest.geometrySummary.sharedGltfMeshes,json.meshes.length);
  for(const node of manifest.nodes) {
    assert.ok(node.parentId===null||nodes.has(node.parentId),'Missing parent');
    const definition=json.nodes[node.gltfNodeIndex];assert.equal(definition.extras.stableId,node.id);assert.equal(definition.name,node.id);
    const visited=new Set();let current=node;
    while(current){assert.ok(!visited.has(current.id),'Hierarchy cycle');visited.add(current.id);current=nodes.get(current.parentId);}
    closeArray(node.localMatrix,exported.byId.get(node.id).matrix.toArray());
    closeArray(node.worldMatrix,exported.byId.get(node.id).matrixWorld.toArray());
  }
  for(const piece of manifest.pieces) {
    const definition=json.nodes[nodes.get(piece.nodeId).gltfNodeIndex];assert.equal(definition.mesh,piece.meshIndex);
    assert.ok(manifest.components.some(c=>c.id===piece.componentId));
    assert.ok(piece.materialIds.every(id=>materials.has(id)));
    assert.ok(piece.attachedTo===null||pieces.has(piece.attachedTo));
    closeArray(piece.home.worldMatrix,sourcePieces.get(piece.id).worldMatrix.toArray(),TOLERANCES.matrix,piece.id+' source placement');
    const primitive=json.meshes[piece.meshIndex].primitives[0];
    assert.equal(primitive.material,materials.get(piece.materialIds[0]).gltfMaterialIndex);
    assert.ok(json.accessors[primitive.attributes.POSITION].count>0);
  }
  for(const component of manifest.components)assert.ok(manifest.pieces.some(p=>p.componentId===component.id),'Empty component');
  for(const rotor of manifest.rotors) {
    assert.ok(nodes.has(rotor.nodeId)&&rotor.members.length>0);
    assert.ok(rotor.members.every(id=>pieces.has(id)));
  }
  const loaded=await new GLTFLoader().parseAsync(exported.data,'');
  loaded.scene.updateWorldMatrix(true,true);
  const loadedNodes=new Map();loaded.scene.traverse(o=>{if(o.userData.stableId)loadedNodes.set(o.userData.stableId,o);});
  assert.equal(loadedNodes.size,manifest.nodes.length,'Loaded hierarchy lost nodes');
  let maxMatrixError=0;
  for(const node of manifest.nodes) {
    const actual=loadedNodes.get(node.id);assert.ok(actual,'Missing loaded node');
    const parentId=actual.parent?.userData.stableId??null;assert.equal(parentId,node.parentId,'Loaded parent differs');
    closeArray(actual.matrixWorld.toArray(),node.worldMatrix,TOLERANCES.matrix,node.id+' loaded transform');
    maxMatrixError=Math.max(maxMatrixError,...actual.matrixWorld.toArray().map((v,i)=>Math.abs(v-node.worldMatrix[i])));
  }
  for(const piece of manifest.pieces) {
    const actual=loadedNodes.get(piece.id),source=sourcePieces.get(piece.id).source;
    assert.ok(actual.isMesh);
    closeArray(actual.geometry.attributes.position.array,source.geometry.attributes.position.array,0,piece.id+' loaded vertices');
    closeArray(actual.geometry.attributes.normal.array,source.geometry.attributes.normal.array,TOLERANCES.normalLength,piece.id+' loaded normals');
    const mat=materials.get(piece.materialIds[0]);
    closeArray([...actual.material.color.toArray(),actual.material.opacity],mat.baseColor);
    closeArray([actual.material.metalness,actual.material.roughness],[mat.metallic,mat.roughness]);
    assert.equal(actual.material.side===T.DoubleSide,mat.doubleSided);
  }
  const actualBounds=bounds(loaded.scene),expectedBounds=bounds(assembly.root);
  closeArray(actualBounds.min,expectedBounds.min,TOLERANCES.boundsMeters,'bounds min');
  closeArray(actualBounds.max,expectedBounds.max,TOLERANCES.boundsMeters,'bounds max');
  assert.ok(!json.animations?.length&&!loaded.animations.length,'Static export must not claim animation');
  const geometry=checkGeometry(assembly);
  const disposeGeometry=new Set(),disposeMaterials=new Set();
  loaded.scene.traverse(o=>{if(o.isMesh){disposeGeometry.add(o.geometry);disposeMaterials.add(o.material);}});
  for(const g of disposeGeometry)g.dispose();for(const m of disposeMaterials)m.dispose();
  return {status:'passed',kind:'Node GLTFExporter → binary GLB → GLTFLoader; not Blender or Unity',
    nodes:manifest.nodes.length,pieces:manifest.pieces.length,maxMatrixError,bounds:actualBounds,tolerances:TOLERANCES,
    geometry,khronosValidator:'Not installed; external conformance validation pending',blender:'pending',unity:'pending',quest:'pending'};
}
