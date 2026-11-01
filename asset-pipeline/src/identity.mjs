import * as T from './three.mjs';

const palette = {
  b0bdc9:'titanium', ced4d7:'silver', '59636d':'dark', '929ba3':'steel',
  '9c8271':'warm', a8a399:'nickel', aab5c0:'shell', '4f5c67':'shell-dark',
  '97826c':'liner', '242424':'liner-marking',
};
const slug = value => value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const numbered = value => String(value).padStart(2,'0');

/** Assign scoped semantic identities, never Three UUIDs or global traversal IDs. */
export function identifyAssembly(assembly) {
  const {root,groups,rotors}=assembly;
  root.name='tf01';root.userData={stableId:'tf01'};
  const materialMap=new Map(), sources=[], sourceByUuid=new Map();
  for (const [componentId,group] of Object.entries(groups)) {
    group.name=`tf01.${componentId}`;
    group.userData={...group.userData,stableId:group.name,componentId};
    const visit=parent=>{
      const counters=new Map();
      for(const object of parent.children) {
        const role=object.isMesh ? slug(object.userData.pieceName??'liner-marking') : (rotors.includes(object)?'rotor-stage':'stator-stage');
        const ordinal=(counters.get(role)??0)+1;counters.set(role,ordinal);
        object.name=`${parent.name}.${role}${numbered(ordinal)}`;
        object.userData={...object.userData,stableId:object.name,componentId,part:componentId};
        if(object.isMesh) {
          const color=object.material.color.getHexString();
          const materialId=`tf01.material.${componentId}.${palette[color]??color}`;
          if(!materialMap.has(materialId)) {
            const material=object.material.clone();material.name=materialId;
            material.userData={stableId:materialId};material.clippingPlanes=[];
            materialMap.set(materialId,material);
          }
          object.material=materialMap.get(materialId);
          object.userData.materialId=materialId;
          sources.push(object);sourceByUuid.set(object.uuid,object);
        }
        visit(object);
      }
    };
    visit(group);
  }
  for(const source of sources) {
    if(source.userData.attachTo) {
      const host=sourceByUuid.get(source.userData.attachTo);
      if(!host)throw new Error('Unresolved decorative host');
      source.userData.attachedTo=host.name;
      delete source.userData.attachTo;
    }
  }
  root.updateWorldMatrix(true,true);
  const pieces=[];let diagnosticSerial=0;
  for(const source of sources) {
    const count=source.isInstancedMesh?source.count:1;
    for(let index=0;index<count;index++) {
      const instance=new T.Matrix4();
      if(source.isInstancedMesh)source.getMatrixAt(index,instance);
      const id=source.isInstancedMesh?`${source.name}.instance${String(index).padStart(3,'0')}`:source.name;
      pieces.push({id,componentId:source.userData.componentId,name:source.userData.pieceName??'Liner surface marking',
        source,sourceInstanceIndex:source.isInstancedMesh?index:null,
        sourceDiagnosticId:`${source.userData.componentId}:${diagnosticSerial++}`,
        kind:source.userData.attachedTo?'decorative':'independent',attachedTo:source.userData.attachedTo??null,
        worldMatrix:new T.Matrix4().multiplyMatrices(source.matrixWorld,instance)});
    }
  }
  const rotorDefinitions=rotors.map((node,index)=>({id:node.name,nodeId:node.name,axis:[1,0,0],origin:[0,0,0],
    illustrativeRate:node.userData.rate??(index===0?.7:1.1),spoolId:null,reviewStatus:'illustrative-unreviewed',
    members:pieces.filter(p=>{let n=p.source;while(n){if(n===node)return true;n=n.parent;}return false;}).map(p=>p.id)}));
  return {...assembly,pieces,rotorDefinitions,sources,materialMap,
    dispose(){const geometries=new Set(sources.map(s=>s.geometry));for(const g of geometries)g.dispose();
      for(const m of new Set([...assembly.materials,...materialMap.values()]))m.dispose();}};
}
