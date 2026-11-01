import * as T from './three.mjs';

export const TOLERANCES={matrix:1e-5,boundsMeters:1e-4,normalLength:1e-3};
export function bounds(root) {const box=new T.Box3().setFromObject(root);return {min:box.min.toArray(),max:box.max.toArray()};}

export function createManifest(assembly,expanded,json,artifact,source) {
  const nodeIndexes=new Map(json.nodes.map((n,i)=>[n.extras?.stableId,i]));
  const materialIndexes=new Map(json.materials.map((m,i)=>[m.name,i]));
  const nodes=[];
  expanded.root.traverse(node=>nodes.push({id:node.name,parentId:node.parent?.name??null,
    gltfNodeIndex:nodeIndexes.get(node.name),componentId:node.userData.componentId??null,
    localMatrix:node.matrix.toArray(),worldMatrix:node.matrixWorld.toArray()}));
  const pieces=assembly.pieces.map(piece=>{
    const node=expanded.byId.get(piece.id),gltfNode=json.nodes[nodeIndexes.get(piece.id)];
    const host=piece.attachedTo?expanded.byId.get(piece.attachedTo):null;
    return {id:piece.id,nodeId:piece.id,componentId:piece.componentId,name:piece.name,kind:piece.kind,attachedTo:piece.attachedTo,
      sourceMeshId:piece.source.name,sourceInstanceIndex:piece.sourceInstanceIndex,sourceDiagnosticId:piece.sourceDiagnosticId,
      meshIndex:gltfNode.mesh,materialIds:[piece.source.userData.materialId],
      home:{localMatrix:node.matrix.toArray(),worldMatrix:node.matrixWorld.toArray(),
        hostRelativeMatrix:host?host.matrixWorld.clone().invert().multiply(node.matrixWorld).toArray():null}};
  });
  const materials=[...assembly.materialMap].map(([id,m])=>({id,gltfMaterialIndex:materialIndexes.get(id),
    baseColor:[...m.color.toArray(),m.opacity],metallic:m.metalness,roughness:m.roughness,
    emissive:m.emissive.toArray(),alphaMode:m.transparent?'BLEND':m.alphaTest>0?'MASK':'OPAQUE',doubleSided:m.side===T.DoubleSide}));
  const geometricSources=assembly.sources.map(s=>s.geometry);
  return {schemaVersion:'0.1.0',assetId:'aerolens.tf01.generic',engineId:'turbofan',source,artifact,
    coordinates:{handedness:'right',upAxis:'+Y',engineAxis:'+X',inletDirection:'-X',matrixStorage:'column-major',quaternionOrder:'xyzw'},
    units:{metersPerSourceUnit:1,exportUnit:'meter',calibration:'provisional-generic',rootScale:[1,1,1]},
    components:assembly.components.map(p=>({...p,nodeId:`tf01.${p.id}`,bounds:bounds(expanded.byId.get(`tf01.${p.id}`))})),
    nodes,pieces,materials,
    pivots:assembly.rotorDefinitions.map(r=>({id:r.id,nodeId:r.nodeId,origin:r.origin,axis:r.axis,reviewStatus:r.reviewStatus})),
    rotors:assembly.rotorDefinitions,
    geometrySummary:{sourceMeshCount:assembly.sources.length,sourceInstanceBatchCount:assembly.sources.filter(s=>s.isInstancedMesh).length,
      independentPieces:pieces.filter(p=>p.kind==='independent').length,decorativePieces:pieces.filter(p=>p.kind==='decorative').length,
      exportedMeshNodes:pieces.length,exportedNodes:nodes.length,sharedGltfMeshes:json.meshes.length,
      sourceVertices:geometricSources.reduce((n,g)=>n+g.attributes.position.count,0),
      logicalTriangles:assembly.sources.reduce((n,s)=>n+(s.geometry.index?.count??s.geometry.attributes.position.count)/3*(s.isInstancedMesh?s.count:1),0),
      bounds:bounds(expanded.root)},
    tolerances:TOLERANCES,
    behaviorNotes:['Static assembled geometry only; no animation clips.',
      'Rotor membership/rates are illustrative and mechanically unreviewed; hubs and shafts are not coupled spools.',
      'No shader cutaway/caps, airflow, studio lighting, selection logic, disassembly or lessons are exported.',
      'Liner markings are 240 decorative circle instances, not drilled holes. Some authored surfaces are open.',
      'No physical scale calibration or commercial-engine replica accuracy has been established.'],
    instancing:'Expanded into individually named nodes; repeated pieces share glTF mesh data. Decorative batch reparented under its host at preserved world pose.'};
}
