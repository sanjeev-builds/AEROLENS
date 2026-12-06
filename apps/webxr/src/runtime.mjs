import * as T from './three.mjs';
import { buildTurbofan } from '../../../asset-pipeline/src/builders/turbofan.mjs';
import { buildGasEngine } from './engines/gas.mjs';
import { styleRuntimeMaterials } from './runtime-style.mjs';
import { moduleRestBounds,planSeparation,separationAudit } from './separation.mjs';
import { createDriveRig } from './drive-rig.mjs';

export const ENGINE_OPTIONS=[{id:'turbofan',name:'Turbofan',summary:'A large fan moves air through the core and around a bypass duct.'},
  {id:'turbojet',name:'Turbojet',summary:'The core accelerates exhaust directly to produce jet thrust.'},
  {id:'turboprop',name:'Turboprop',summary:'A turbine supplies shaft power to a reduction gearbox and propeller.'}];

export const QUALITY_MODES=['quest','mobile','reference'];

export function measure(root) {
  let triangles=0,drawObjects=0,instances=0,visibleTriangles=0,visibleDrawObjects=0;const geometries=new Set(),materials=new Set();
  root.traverse(o=>{if(!o.isMesh)return;drawObjects++;const count=o.isInstancedMesh?o.count:1;instances+=count;
    const n=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*count;triangles+=n;
    let visible=true,current=o;while(current){visible&&=current.visible;current=current.parent;}
    if(visible){visibleTriangles+=n;visibleDrawObjects++;}geometries.add(o.geometry);materials.add(o.material);});
  return {logicalTriangles:triangles,drawObjects,logicalPieces:instances,uniqueGeometries:geometries.size,materials:materials.size,visibleTriangles,visibleDrawObjects};
}

function sampleBladeGeometry(old,spanIndices,perimeterStep){
  const positions=[],normals=[],indices=[],perimCount=32/perimeterStep;
  for(const i of spanIndices)for(let j=0;j<32;j+=perimeterStep){
    const k=i*32+j;
    positions.push(old.attributes.position.array[k*3],old.attributes.position.array[k*3+1],old.attributes.position.array[k*3+2]);
    normals.push(old.attributes.normal.array[k*3],old.attributes.normal.array[k*3+1],old.attributes.normal.array[k*3+2]);
  }
  const rows=spanIndices.length-1;
  for(let i=0;i<rows;i++)for(let j=0;j<perimCount;j++){
    const a=i*perimCount+j,b=i*perimCount+(j+1)%perimCount,c=a+perimCount,d=b+perimCount;
    indices.push(a,b,c,b,d,c);
  }
  const tipOffset=rows*perimCount;
  for(let j=1;j<perimCount-1;j++){indices.push(0,j+1,j,tipOffset,tipOffset+j,tipOffset+j+1);}
  const next=new T.BufferGeometry();
  next.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  next.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  next.setIndex(indices);
  return next;
}

// Runtime derivative only. The detailed builder/source and Blender outputs are untouched.
export function lighten(root,{quest=false}={}) {
  const replacements=new Map();
  const mobileSpans=[0,2,4,6,8,10,12,14,16,18];
  const questInnerSpans=[0,4,9,14,18];
  root.traverse(o=>{
    if(!o.isMesh)return;const old=o.geometry;
    const isHeroFan=o.userData.componentId==='fan';
    const cacheKey=quest&&isHeroFan?old.uuid+':fan':old.uuid;
    if(!replacements.has(cacheKey)) {
      let next=old;const p=old.parameters;
      if(old.type==='BufferGeometry'&&old.attributes.position.count===608&&/blade|vane/i.test(o.userData.pieceName??'')) {
        // Retain sampled source vertices AND exact source unit normals.
        // In Quest mode, front fan keeps crisp 10x16 sampling while inner stages use 5x8 LOD.
        next=quest&&!isHeroFan?sampleBladeGeometry(old,questInnerSpans,4):sampleBladeGeometry(old,mobileSpans,2);
      }else if(old.type==='LatheGeometry')next=new T.LatheGeometry(p.points,quest?40:64,p.phiStart,p.phiLength).rotateZ(-Math.PI/2);
      else if(old.type==='TorusGeometry')next=new T.TorusGeometry(p.radius,p.tube,quest?5:6,quest?36:56,p.arc).rotateY(Math.PI/2);
      // Turbofan helper cylinders use the same X-axis convention; hex fasteners stay intact.
      else if(old.type==='CylinderGeometry'&&p.radialSegments===80)next=new T.CylinderGeometry(p.radiusTop,p.radiusBottom,p.height,quest?24:32,p.heightSegments,p.openEnded,p.thetaStart,p.thetaLength).rotateZ(-Math.PI/2);
      replacements.set(cacheKey,{old,next});
    }
    o.geometry=replacements.get(cacheKey).next;
    if(o.isInstancedMesh){o.boundingBox=null;o.boundingSphere=null;}
  });
  const disposed=new Set();
  for(const {old,next} of replacements.values())if(old!==next&&!disposed.has(old)){disposed.add(old);old.dispose();}
}

function mergeMeshBatch(meshes){
  let totalVerts=0,totalIndices=0;
  for(const m of meshes){
    const g=m.geometry;
    totalVerts+=g.attributes.position.count;
    totalIndices+=g.index?g.index.count:g.attributes.position.count;
  }
  const positions=new Float32Array(totalVerts*3);
  const normals=new Float32Array(totalVerts*3);
  const indices=new Uint32Array(totalIndices);
  const pos=new T.Vector3(),nrm=new T.Vector3(),normalMatrix=new T.Matrix3();
  let vOffset=0,iOffset=0;
  for(const m of meshes){
    m.updateMatrix();
    normalMatrix.getNormalMatrix(m.matrix);
    const g=m.geometry,pAttr=g.attributes.position,nAttr=g.attributes.normal;
    for(let i=0;i<pAttr.count;i++){
      pos.fromBufferAttribute(pAttr,i).applyMatrix4(m.matrix);
      positions[(vOffset+i)*3]=pos.x;positions[(vOffset+i)*3+1]=pos.y;positions[(vOffset+i)*3+2]=pos.z;
      if(nAttr){nrm.fromBufferAttribute(nAttr,i).applyMatrix3(normalMatrix).normalize();}else{nrm.set(0,1,0);}
      normals[(vOffset+i)*3]=nrm.x;normals[(vOffset+i)*3+1]=nrm.y;normals[(vOffset+i)*3+2]=nrm.z;
    }
    if(g.index){
      const arr=g.index.array;
      for(let i=0;i<arr.length;i++)indices[iOffset+i]=arr[i]+vOffset;
      iOffset+=arr.length;
    }else{
      for(let i=0;i<pAttr.count;i++)indices[iOffset+i]=vOffset+i;
      iOffset+=pAttr.count;
    }
    vOffset+=pAttr.count;
  }
  const merged=new T.BufferGeometry();
  merged.setAttribute('position',new T.BufferAttribute(positions,3));
  merged.setAttribute('normal',new T.BufferAttribute(normals,3));
  merged.setIndex(new T.BufferAttribute(indices,1));
  return merged;
}

// Safely batches sibling static meshes sharing (parent, material, componentId) in Quest mode
// while leaving rotor/drive-rig bindings, separation groups and Fuel injector identity intact.
function batchStaticSiblings(root,rotors,extraGeometries){
  const rotorSet=new Set(rotors),buckets=new Map();
  root.traverse(o=>{
    if(!o.isMesh||!o.visible||o.isInstancedMesh)return;
    if(o.userData.operatingSpool||rotorSet.has(o))return;
    if(!o.parent||!o.geometry?.attributes?.position)return;
    const roleKey=o.userData.pieceName==='Fuel injector'?'Fuel injector':'*';
    const key=`${o.parent.uuid}|${o.material.uuid}|${o.userData.componentId??''}|${roleKey}`;
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(o);
  });
  for(const list of buckets.values()){
    if(list.length<2)continue;
    const first=list[0],parent=first.parent;
    const mergedGeo=mergeMeshBatch(list);
    extraGeometries.push(mergedGeo);
    const merged=new T.Mesh(mergedGeo,first.material);
    merged.name=`${first.name}.questBatch`;
    merged.userData={...first.userData,questBatchedCount:list.length};
    parent.add(merged);
    for(const item of list)item.removeFromParent();
  }
}

const SOLID_CULLABLE=/blade|vane|fastener|bolt|gear|shaft|propeller|cuff|pin|ring|injector/i;

export function createEngine({kind='turbofan',quality='mobile'}={}) {
  if(!ENGINE_OPTIONS.some(e=>e.id===kind))throw new Error('Unknown engine: '+kind);
  if(!QUALITY_MODES.includes(quality))throw new Error('Unknown geometry quality: '+quality);
  const started=performance.now(),assembly=kind==='turbofan'?buildTurbofan():buildGasEngine(kind),reference=measure(assembly.root);
  const extraGeometries=[];
  // Deadline simplification after reproducing the misplaced surface discs in
  // this exact procedural runtime. Keep source data; skip the decorative draw.
  assembly.root.traverse(o=>{if(o.userData.kind==='decorative'||o.userData.attachedTo||o.userData.attachTo){o.visible=false;o.userData.deadlineHidden='decorative liner markings';}});
  if(quality==='mobile'||quality==='quest')lighten(assembly.root,{quest:quality==='quest'});
  const root=assembly.root;
  const cutawayLatheProfiles=[];
  root.updateWorldMatrix(true,true);
  root.traverse(o=>{
    if(!o.isMesh||!o.visible||o.geometry.type!=='LatheGeometry')return;
    const pts=o.geometry.parameters?.points;
    if(!pts||pts.length<6)return;
    const first=pts[0],last=pts[pts.length-1];
    // Double-walled hollow shells loop back to the starting axial station (|dx| < 0.25).
    if(Math.abs(first.y-last.y)<.25&&Math.abs(first.x-last.x)<.25){
      cutawayLatheProfiles.push({componentId:o.userData.componentId,points:pts.map(p=>[p.y,p.x])});
    }
  });
  root.userData.cutawayLatheProfiles=cutawayLatheProfiles;
  const appearance=styleRuntimeMaterials(root);
  const drive=createDriveRig(assembly,kind);
  if(quality==='quest')batchStaticSiblings(root,assembly.rotors,extraGeometries);
  // Precompute local bounding boxes/spheres for AABB-accelerated exact raycasting.
  const picks=[],cullableMaterials=new Set();
  root.traverse(o=>{
    if(!o.isMesh||!o.visible)return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
    if(o.isInstancedMesh&&!o.boundingSphere)o.computeBoundingSphere();
    picks.push(o);o.frustumCulled=true;
    if(quality==='quest'&&SOLID_CULLABLE.test(o.userData.pieceName??''))cullableMaterials.add(o.material);
  });
  const applyQuestCulling=isCutaway=>{
    if(quality!=='quest')return;
    for(const m of cullableMaterials){const target=isCutaway?T.DoubleSide:T.FrontSide;if(m.side!==target){m.side=target;m.needsUpdate=true;}}
  };
  applyQuestCulling(false);
  const localPlane=new T.Plane(new T.Vector3(0,0,-1),0),clipPlane=localPlane.clone();let cutaway=false;
  const homes=new Map(Object.entries(assembly.groups).map(([id,g])=>[id,g.position.clone()]));
  const rotorHomes=assembly.rotors.map(r=>r.rotation.x);
  const homeBounds=new T.Box3().setFromObject(root),center=homeBounds.getCenter(new T.Vector3());
  let separationPlan=planSeparation(moduleRestBounds(root,assembly.groups,homes));
  const anchors=new Map();for(const [id,group] of Object.entries(assembly.groups)){const anchor=new T.Object3D();anchor.name='inspection.anchor.'+id;anchor.userData.componentId=id;group.add(anchor);anchors.set(id,anchor);}
  const components=assembly.components.map(c=>({...c,name:kind==='turbojet'&&c.id==='fan'?'Inlet & first rotor':c.name,description:c.id==='shaft'?'Shafts transmit torque between turbine and compressor. Bearings support rotation. This generic demonstration does not show a mechanically reviewed spool coupling.':c.description}));
  let phase=0,playing=false,separation=0,targetSeparation=0,disposed=false,selected=null,highlighted=[],cachedMarkings=null;
  const _worldBox=new T.Box3(),_worldSphere=new T.Sphere();
  function layout(){for(const [id,g] of Object.entries(assembly.groups))g.position.copy(homes.get(id)).addScaledVector(separationPlan.deltas[id],separation);}
  function setCutaway(value){if(cutaway===value)return;cutaway=value;applyQuestCulling(value);for(const m of assembly.materialMap.values()){m.clippingPlanes=value?[clipPlane]:[];m.needsUpdate=true;}}
  function setHighlights(ids){if(ids.some(id=>!components.some(c=>c.id===id)))throw new Error('Unknown component');highlighted=[...new Set(ids)];selected=highlighted[0]??null;appearance.highlight(highlighted);}
  function setSelected(id){setHighlights(id===null?[]:[id]);}
  function setPlaying(value){playing=!!value&&!separation&&!targetSeparation;}
  function reset(){phase=0;playing=false;separation=targetSeparation=0;setCutaway(false);setSelected(null);layout();assembly.rotors.forEach((r,i)=>r.rotation.x=rotorHomes[i]);assembly.animateMechanism?.(0);drive.reset();}
  function raycast(raycaster){
    root.updateWorldMatrix(true,true);
    const candidates=[];
    for(const pick of picks){
      if(!pick.visible)continue;
      if(pick.isInstancedMesh){
        if(!pick.boundingSphere)pick.computeBoundingSphere();
        if(pick.boundingSphere){_worldSphere.copy(pick.boundingSphere).applyMatrix4(pick.matrixWorld);if(!raycaster.ray.intersectsSphere(_worldSphere))continue;}
      }else if(pick.geometry.boundingBox){
        _worldBox.copy(pick.geometry.boundingBox).applyMatrix4(pick.matrixWorld);
        if(!raycaster.ray.intersectsBox(_worldBox))continue;
      }
      candidates.push(pick);
    }
    return raycaster.intersectObjects(candidates,false).filter(hit=>!cutaway||clipPlane.distanceToPoint(hit.point)>=-1e-7);
  }
  return {root,groups:assembly.groups,components,picks,reference,stats:measure(root),quality,kind,
    get markingDiagnostics(){if(!cachedMarkings)cachedMarkings=inspectMarkings(assembly.root);return cachedMarkings;},
    buildMilliseconds:performance.now()-started,center,length:homeBounds.max.x-homeBounds.min.x,homeBounds,
    setSelected,setHighlights,getHighlighted:()=>[...highlighted],reset,setCutaway,setPlaying,
    drive,applyOperating(projection,playback){if(separation||targetSeparation)return;playing=false;drive.apply(projection,playback);},resetMotion(){drive.reset();phase=0;},clippingPlanes:()=>cutaway?[clipPlane]:[],
    setSeparated(value,{immediate=false}={}){if(value){playing=false;if(!targetSeparation){const rest=moduleRestBounds(root,assembly.groups,homes);separationPlan=planSeparation(rest);for(const [id,anchor] of anchors){const b=rest[id],group=assembly.groups[id],point=b.getCenter(new T.Vector3());point.y=b.max.y+.12;point.add(group.position.clone().sub(homes.get(id)));root.localToWorld(point);group.worldToLocal(point);anchor.position.copy(point);}}}targetSeparation=value?1:0;if(immediate){separation=targetSeparation;layout();}},
    separationAudit(){root.updateWorldMatrix(true,true);const measured=moduleRestBounds(root,assembly.groups,new Map(Object.entries(assembly.groups).map(([id,g])=>[id,g.position.clone()])));return separationAudit(measured,separationPlan.clearance);},
    moduleAnchor(id){return anchors.get(id)?.getWorldPosition(new T.Vector3());},
    snapshot:()=>({kind,quality,selected,playing,cutaway,separation,targetSeparation,phase,disposed}),
    raycast,
    update(delta=0,{playback=1}={}){if(disposed)throw new Error('Disposed engine cannot update');
      if(playing){phase+=Math.max(0,Math.min(delta,.1))*playback;assembly.rotors.forEach((r,i)=>r.rotation.x=rotorHomes[i]+phase*(assembly.rotorDefinitions?.[i]?.illustrativeRate??(i===0?.7:1.1)));assembly.animateMechanism?.(phase);}
      if(separation!==targetSeparation){separation+=(targetSeparation-separation)*(1-Math.exp(-Math.max(0,delta)*7));if(Math.abs(separation-targetSeparation)<1e-5)separation=targetSeparation;layout();}
      if(cutaway){root.updateWorldMatrix(true,false);clipPlane.copy(localPlane).applyMatrix4(root.matrixWorld);}},
    dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const g of extraGeometries)g.dispose();assembly.dispose();}};
}

export function inspectMarkings(root){
  const rows=[];root.updateWorldMatrix(true,true);
  root.traverse(o=>{if(!o.isInstancedMesh||!(o.userData.attachedTo||o.userData.attachTo))return;const matrix=new T.Matrix4(),point=new T.Vector3();
    for(let i=0;i<o.count;i++){o.getMatrixAt(i,matrix);point.setFromMatrixPosition(o.matrixWorld.clone().multiply(matrix));
      const expectedRadius=1.1-(point.x-1.1)*.07;
      rows.push({x:point.x,radius:Math.hypot(point.y,point.z),offset:Math.hypot(point.y,point.z)-expectedRadius});}});
  return {count:rows.length,minRadialOffset:Math.min(...rows.map(r=>r.offset)),maxRadialOffset:Math.max(...rows.map(r=>r.offset)),
    treatment:'Hidden in deadline configuration; actual procedural placement reproduced before hiding. Original geometry/transforms retained.'};
}

export function recenterPose(headPosition,forward,{floorAvailable=true}={}){
  const direction=forward.clone();direction.y=0;
  if(direction.lengthSq()<1e-6)direction.set(0,0,-1);direction.normalize();
  return {position:new T.Vector3(headPosition.x,floorAvailable?0:headPosition.y-1.65,headPosition.z),yaw:Math.atan2(-direction.x,-direction.z),
    eyeHeight:floorAvailable?T.MathUtils.clamp(headPosition.y,1.1,1.9):1.65};
}

export function percentile(values,q=.95){if(!values.length)return 0;const sorted=[...values].sort((a,b)=>a-b);return sorted[Math.floor((sorted.length-1)*q)];}
