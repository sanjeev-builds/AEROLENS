import * as T from './three.mjs';
import { GLTFExporter } from '../../upstream/mechanica/node_modules/three/examples/jsm/exporters/GLTFExporter.js';

/** Export copy: one editable node per logical instance, with shared buffers. */
export function expandAssembly(assembly) {
  const byId=new Map(),pieceById=new Map(assembly.pieces.map(p=>[p.id,p]));
  function copy(source) {
    let node;
    if(source.isInstancedMesh)node=new T.Group();
    else if(source.isMesh)node=new T.Mesh(source.geometry,source.material);
    else node=new T.Group();
    node.name=source.name;
    node.userData={stableId:source.name,componentId:source.userData.componentId??null};
    node.position.copy(source.position);node.quaternion.copy(source.quaternion);node.scale.copy(source.scale);
    byId.set(node.name,node);
    if(source.isInstancedMesh) {
      for(let i=0;i<source.count;i++) {
        const id=`${source.name}.instance${String(i).padStart(3,'0')}`;
        const leaf=new T.Mesh(source.geometry,source.material);
        leaf.name=id;leaf.userData={stableId:id,pieceId:id,componentId:source.userData.componentId};
        source.getMatrixAt(i,leaf.matrix);leaf.matrixAutoUpdate=false;
        // Set TRS as well for consumers inspecting it without a matrix update.
        leaf.matrix.decompose(leaf.position,leaf.quaternion,leaf.scale);
        node.add(leaf);byId.set(id,leaf);
      }
    }else if(source.isMesh)node.userData.pieceId=source.name;
    for(const child of source.children)node.add(copy(child));
    return node;
  }
  const root=copy(assembly.root);root.updateWorldMatrix(true,true);
  // Make decorative markings follow the liner in editing tools; preserve world pose.
  for(const source of assembly.sources.filter(s=>s.userData.attachedTo)) {
    const node=byId.get(source.name),host=byId.get(source.userData.attachedTo);
    host.attach(node);node.userData.sourceParentId=source.parent.name;
  }
  for(const [id,piece] of pieceById) {
    const node=byId.get(id);
    node.userData.kind=piece.kind;node.userData.attachedTo=piece.attachedTo;
  }
  root.updateWorldMatrix(true,true);
  return {root,byId};
}

export async function serializeAssembly(assembly) {
  for(const material of assembly.materialMap.values()) {
    if(Object.entries(material).some(([key,value])=>key.endsWith('Map')&&value?.isTexture))throw new Error('Texture export is outside the verified Node adapter contract');
  }
  const expanded=expandAssembly(assembly);
  const data=await new GLTFExporter().parseAsync(expanded.root,{binary:true,onlyVisible:false,trs:false,animations:[]});
  return {...expanded,data};
}

/** Read GLB's JSON without a renderer; GLTFLoader is used separately for round trips. */
export function glbJson(data) {
  const view=new DataView(data);
  if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==data.byteLength)throw new Error('Invalid GLB header');
  if(view.getUint32(16,true)!==0x4e4f534a)throw new Error('Missing JSON chunk');
  return JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,view.getUint32(12,true))).trim());
}
