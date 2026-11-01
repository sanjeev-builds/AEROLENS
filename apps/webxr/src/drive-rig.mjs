// Logical drive groups span functional inspection assemblies. No mesh is moved
// between assemblies, no source IDs/buffers change, and stators stay stationary.
export function createDriveRig(assembly,kind){
  const bindings=[],seen=new Set(),primary=kind==='turbojet'?'core':kind==='turboprop'?'gas':'hp',secondary=kind==='turboprop'?'power':'lp';
  function bind(node,spool,role,formula=null){if(!node||seen.has(node))return;seen.add(node);bindings.push({node,spool,role,formula,base:node.rotation.x});node.userData.operatingSpool=spool;}
  const rowCount={compressor:0,turbine:0,fan:0};
  for(const rotor of assembly.rotors){const id=rotor.children.find(c=>c.isMesh)?.userData.componentId;let spool=primary;
    if(id==='fan'){rowCount.fan++;spool=kind==='turbofan'?'lp':primary;}
    if(id==='compressor')rowCount.compressor++;
    if(id==='turbine'){spool=kind==='turbojet'||rowCount.turbine<2?primary:secondary;rowCount.turbine++;}
    bind(rotor,spool,'Rotor row');
  }
  if(rowCount.turbine!==5||rowCount.compressor!==(kind==='turboprop'?10:9)||rowCount.fan!==(kind==='turboprop'?0:1))throw new Error('Unreviewed rotor hierarchy: '+JSON.stringify(rowCount));
  assembly.root.traverse(node=>{if(!node.isMesh)return;const id=node.userData.componentId,piece=node.userData.pieceName;
    if(id==='shaft'&&piece==='Shaft / sleeve'){const radius=node.geometry.parameters?.radiusTop;bind(node,kind==='turbojet'?primary:radius<.15?secondary:primary,'Shaft');}
    if(kind==='turbofan'&&id==='fan'&&(piece==='Spinner / cone'||piece==='Retaining ring'))bind(node,'lp','Fan spinner/hub');
    if(id==='compressor'&&piece==='Housing')bind(node,primary,'Compressor drum');
    if((id==='compressor'||id==='turbine')&&piece==='Retaining ring'&&node.geometry.parameters?.radius<.9){bind(node,id==='turbine'&&kind!=='turbojet'&&node.position.x>2.8?secondary:primary,'Rotor hub ring');}
  });
  if(kind==='turboprop'){
    const meshes=[];assembly.groups.fan.traverse(n=>{if(n.isMesh)meshes.push(n);});
    const find=name=>meshes.filter(n=>n.userData.pieceName===name);
    const sun=find('Sun gear')[0],planets=find('Planet gear'),hub=find('Propeller hub')[0];
    if(!sun||planets.length!==3||!hub)throw new Error('Unreviewed propeller gearbox hierarchy');
    bind(sun.parent,'power','20-tooth sun gear');bind(planets[0].parent,'prop','Planet carrier');bind(hub.parent,'prop','Propeller output');
    for(const planet of planets)bind(planet,'power','Planet relative spin',angles=>-(angles.power-angles.prop));
    for(const spindle of find('Output spindle'))bind(spindle,'prop','Output spindle');
  }
  let previous=null,visual={},dirty=true;const slowdown=.005;
  function reset(){previous=null;visual={};dirty=true;for(const b of bindings)b.node.rotation.x=b.base;}
  return {slowdown,summary:bindings.map((b,i)=>({name:b.node.name||b.node.children.find(c=>c.isMesh)?.name||'runtime-drive-'+i,component:b.node.userData.componentId??b.node.children.find(c=>c.isMesh)?.userData.componentId,spool:b.spool,role:b.role})),
    apply(projection,playback=1){if(previous&&!dirty&&Object.entries(projection.angles).every(([id,angle])=>previous[id]===angle))return;if(!previous)previous=Object.fromEntries(Object.keys(projection.angles).map(id=>[id,0]));
      for(const [id,angle] of Object.entries(projection.angles)){if(id==='prop')continue;visual[id]=(visual[id]??0)+(angle-(previous[id]??0))*slowdown*playback;}
      if(kind==='turboprop')visual.prop=(visual.power??0)/4;
      for(const b of bindings)b.node.rotation.x=b.base+(b.formula?b.formula(visual):visual[b.spool]??0);
      previous={...projection.angles};dirty=false;
    },reset,invalidate(){dirty=true;},visualAngles:()=>({...visual}),
    poses:()=>bindings.map(b=>({role:b.role,spool:b.spool,name:b.node.name,angle:b.node.rotation.x-b.base}))};
}
