import * as T from './three.mjs';
import { buildTurbofan } from '../../../asset-pipeline/src/builders/turbofan.mjs';
import { buildGasEngine } from './engines/gas.mjs';
import { styleRuntimeMaterials } from './runtime-style.mjs';
import { moduleRestBounds,planSeparation,separationAudit } from './separation.mjs';
import { createDriveRig } from './drive-rig.mjs';

export const ENGINE_OPTIONS=[{id:'turbofan',name:'Turbofan',summary:'A large fan moves air through the core and around a bypass duct.'},
  {id:'turbojet',name:'Turbojet',summary:'The core accelerates exhaust directly to produce jet thrust.'},
  {id:'turboprop',name:'Turboprop',summary:'A turbine supplies shaft power to a reduction gearbox and propeller.'}];

export function measure(root) {
  let triangles=0,drawObjects=0,instances=0,visibleTriangles=0,visibleDrawObjects=0;const geometries=new Set(),materials=new Set();
  root.traverse(o=>{if(!o.isMesh)return;drawObjects++;const count=o.isInstancedMesh?o.count:1;instances+=count;
    const n=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*count;triangles+=n;
    let visible=true,current=o;while(current){visible&&=current.visible;current=current.parent;}
    if(visible){visibleTriangles+=n;visibleDrawObjects++;}geometries.add(o.geometry);materials.add(o.material);});
  return {logicalTriangles:triangles,drawObjects,logicalPieces:instances,uniqueGeometries:geometries.size,materials:materials.size,visibleTriangles,visibleDrawObjects};
}

// Runtime derivative only. The detailed builder/source and Blender outputs are untouched.
export function lighten(root) {
  const replacements=new Map();
  root.traverse(o=>{
    if(!o.isMesh)return;const old=o.geometry;
    if(!replacements.has(old)) {
      let next=old;const p=old.parameters;
      if(old.type==='BufferGeometry'&&old.attributes.position.count===608&&/blade|vane/i.test(o.userData.pieceName??'')) {
        // Retain every other original span/perimeter vertex AND its source normal.
        const positions=[],normals=[],indices=[];
        for(let i=0;i<=18;i+=2)for(let j=0;j<32;j+=2){const k=i*32+j;
          positions.push(...Array.from(old.attributes.position.array.slice(k*3,k*3+3)));
          normals.push(...Array.from(old.attributes.normal.array.slice(k*3,k*3+3)));}
        for(let i=0;i<9;i++)for(let j=0;j<16;j++){const a=i*16+j,b=i*16+(j+1)%16,c=a+16,d=b+16;indices.push(a,b,c,b,d,c);}
        for(let j=1;j<15;j++){indices.push(0,j+1,j,144,144+j,144+j+1);}
        next=new T.BufferGeometry();next.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        next.setAttribute('normal',new T.Float32BufferAttribute(normals,3));next.setIndex(indices);
      }else if(old.type==='LatheGeometry')next=new T.LatheGeometry(p.points,64,p.phiStart,p.phiLength).rotateZ(-Math.PI/2);
      else if(old.type==='TorusGeometry')next=new T.TorusGeometry(p.radius,p.tube,6,56,p.arc).rotateY(Math.PI/2);
      // Turbofan helper cylinders use the same X-axis convention; hex fasteners stay intact.
      else if(old.type==='CylinderGeometry'&&p.radialSegments===80)next=new T.CylinderGeometry(p.radiusTop,p.radiusBottom,p.height,32,p.heightSegments,p.openEnded,p.thetaStart,p.thetaLength).rotateZ(-Math.PI/2);
      replacements.set(old,next);
    }
    o.geometry=replacements.get(old);
    if(o.isInstancedMesh){o.boundingBox=null;o.boundingSphere=null;}
  });
  for(const [old,next] of replacements)if(old!==next)old.dispose();
}

export function createEngine({kind='turbofan',quality='mobile'}={}) {
  if(!ENGINE_OPTIONS.some(e=>e.id===kind))throw new Error('Unknown engine: '+kind);
  if(!['mobile','reference'].includes(quality))throw new Error('Unknown geometry quality: '+quality);
  const started=performance.now(),assembly=kind==='turbofan'?buildTurbofan():buildGasEngine(kind),reference=measure(assembly.root);
  const markingDiagnostics=inspectMarkings(assembly.root);
  // Deadline simplification after reproducing the misplaced surface discs in
  // this exact procedural runtime. Keep source data; skip the decorative draw.
  assembly.root.traverse(o=>{if(o.userData.kind==='decorative'||o.userData.attachedTo||o.userData.attachTo){o.visible=false;o.userData.deadlineHidden='decorative liner markings';}});
  if(quality==='mobile')lighten(assembly.root);
  const root=assembly.root,picks=[];
  root.traverse(o=>{if(o.isMesh&&o.visible){picks.push(o);o.frustumCulled=true;}});
  const appearance=styleRuntimeMaterials(root);
  const drive=createDriveRig(assembly,kind);
  const localPlane=new T.Plane(new T.Vector3(0,0,-1),0),clipPlane=localPlane.clone();let cutaway=false;
  const homes=new Map(Object.entries(assembly.groups).map(([id,g])=>[id,g.position.clone()]));
  const rotorHomes=assembly.rotors.map(r=>r.rotation.x);
  const homeBounds=new T.Box3().setFromObject(root),center=homeBounds.getCenter(new T.Vector3());
  let separationPlan=planSeparation(moduleRestBounds(root,assembly.groups,homes));
  const anchors=new Map();for(const [id,group] of Object.entries(assembly.groups)){const anchor=new T.Object3D();anchor.name='inspection.anchor.'+id;anchor.userData.componentId=id;group.add(anchor);anchors.set(id,anchor);}
  const components=assembly.components.map(c=>({...c,name:kind==='turbojet'&&c.id==='fan'?'Inlet & first rotor':c.name,description:c.id==='shaft'?'Shafts transmit torque between turbine and compressor. Bearings support rotation. This generic demonstration does not show a mechanically reviewed spool coupling.':c.description}));
  let phase=0,playing=false,separation=0,targetSeparation=0,disposed=false,selected=null,highlighted=[];
  function layout(){for(const [id,g] of Object.entries(assembly.groups))g.position.copy(homes.get(id)).addScaledVector(separationPlan.deltas[id],separation);}
  function setCutaway(value){if(cutaway===value)return;cutaway=value;for(const m of assembly.materialMap.values()){m.clippingPlanes=value?[clipPlane]:[];m.needsUpdate=true;}}
  function setHighlights(ids){if(ids.some(id=>!components.some(c=>c.id===id)))throw new Error('Unknown component');highlighted=[...new Set(ids)];selected=highlighted[0]??null;appearance.highlight(highlighted);}
  function setSelected(id){setHighlights(id===null?[]:[id]);}
  function setPlaying(value){playing=!!value&&!separation&&!targetSeparation;}
  function reset(){phase=0;playing=false;separation=targetSeparation=0;setCutaway(false);setSelected(null);layout();assembly.rotors.forEach((r,i)=>r.rotation.x=rotorHomes[i]);assembly.animateMechanism?.(0);drive.reset();}
  return {root,groups:assembly.groups,components,picks,reference,stats:measure(root),quality,kind,markingDiagnostics,
    buildMilliseconds:performance.now()-started,center,length:homeBounds.max.x-homeBounds.min.x,homeBounds,
    setSelected,setHighlights,getHighlighted:()=>[...highlighted],reset,setCutaway,setPlaying,
    drive,applyOperating(projection,playback){if(separation||targetSeparation)return;playing=false;drive.apply(projection,playback);},resetMotion(){drive.reset();phase=0;},clippingPlanes:()=>cutaway?[clipPlane]:[],
    setSeparated(value,{immediate=false}={}){if(value){playing=false;if(!targetSeparation){const rest=moduleRestBounds(root,assembly.groups,homes);separationPlan=planSeparation(rest);for(const [id,anchor] of anchors){const b=rest[id],group=assembly.groups[id],point=b.getCenter(new T.Vector3());point.y=b.max.y+.12;point.add(group.position.clone().sub(homes.get(id)));root.localToWorld(point);group.worldToLocal(point);anchor.position.copy(point);}}}targetSeparation=value?1:0;if(immediate){separation=targetSeparation;layout();}},
    separationAudit(){root.updateWorldMatrix(true,true);const measured=moduleRestBounds(root,assembly.groups,new Map(Object.entries(assembly.groups).map(([id,g])=>[id,g.position.clone()])));return separationAudit(measured,separationPlan.clearance);},
    moduleAnchor(id){return anchors.get(id)?.getWorldPosition(new T.Vector3());},
    snapshot:()=>({kind,quality,selected,playing,cutaway,separation,targetSeparation,phase,disposed}),
    raycast(raycaster){root.updateWorldMatrix(true,true);return raycaster.intersectObjects(picks,false).filter(hit=>!cutaway||clipPlane.distanceToPoint(hit.point)>=-1e-7);},
    update(delta=0,{playback=1}={}){if(disposed)throw new Error('Disposed engine cannot update');
      if(playing){phase+=Math.max(0,Math.min(delta,.1))*playback;assembly.rotors.forEach((r,i)=>r.rotation.x=rotorHomes[i]+phase*(assembly.rotorDefinitions?.[i]?.illustrativeRate??(i===0?.7:1.1)));assembly.animateMechanism?.(phase);}
      if(separation!==targetSeparation){separation+=(targetSeparation-separation)*(1-Math.exp(-Math.max(0,delta)*7));if(Math.abs(separation-targetSeparation)<1e-5)separation=targetSeparation;layout();}
      if(cutaway){root.updateWorldMatrix(true,false);clipPlane.copy(localPlane).applyMatrix4(root.matrixWorld);}},
    dispose(){if(disposed)return;disposed=true;root.removeFromParent();assembly.dispose();}};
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
