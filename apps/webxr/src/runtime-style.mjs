import * as T from './three.mjs';
// Only freshly created runtime materials are treated; source builders and normal
// buffers are untouched. Store the studio rest appearance for exact deselection.
export function styleRuntimeMaterials(root){
  const rests=new Map(),componentMaterials=new Map();
  root.traverse(mesh=>{if(!mesh.isMesh)return;const id=mesh.userData.componentId,m=mesh.material;
    if(!componentMaterials.has(id))componentMaterials.set(id,new Set());componentMaterials.get(id).add(m);
    if(rests.has(m))return;
    const tone={casing:0x657e8c,compressor:0x9baebd,turbine:0xa49c91,shaft:0xa4b7bd,nozzle:0x758c95,fan:0x9cabb5}[id];
    if(tone)m.color.lerp(new T.Color(tone),id==='casing'?.32:.12);
    m.roughness=Math.max(m.roughness,id==='casing'?.44:.36);m.metalness=Math.min(m.metalness,.82);
    rests.set(m,{color:m.color.clone(),emissive:m.emissive.clone(),emissiveIntensity:m.emissiveIntensity});
  });
  return {rests,highlight(ids){const selected=new Set(ids),active=new Set();for(const id of selected)for(const m of componentMaterials.get(id)??[])active.add(m);
    for(const [m,rest] of rests){m.color.copy(rest.color);m.emissive.copy(rest.emissive);m.emissiveIntensity=rest.emissiveIntensity;
      if(active.has(m)){m.color.lerp(new T.Color(0x6bd4c3),.35);m.emissive.set(0x15554c);m.emissiveIntensity=.55;}}
  }};
}
