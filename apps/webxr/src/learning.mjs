// Original lesson copy, checked against the actual seven runtime modules.
// Educational references and model limits: docs/WEBXR_REDESIGN.md.
const station=(id,title,parts,sentences,cutaway=true)=>({id,title,parts,sentences,cutaway});
export const TOURS={
  turbofan:[
    station('fan','Fan: two air paths',['fan','casing'],['The fan moves air into the core and around it through the bypass duct.','The casing outlines these routes; no airflow simulation is shown.'],false),
    station('compression','Raising the pressure',['compressor'],['Rotating blades and stationary vanes progressively compress core air.','The compressed air then enters the combustor.']),
    station('combustion','Adding heat',['combustor'],['Fuel burns continuously with compressed air inside the annular combustor.','The chamber and injectors are represented, but flame and cooling flow are not simulated.']),
    station('shaft-power','Turbines and shaft power',['turbine','shaft'],['Expanding hot gas drives turbine rows that supply shaft power upstream.','The shafts illustrate the connection to compressor and fan, not a reviewed two-spool coupling.']),
    station('exhaust','Exhaust and thrust',['nozzle'],['The core nozzle directs the remaining gas rearward to contribute thrust.','Bypass air also contributes, although separate flow quantities are not calculated.'])
  ],
  turbojet:[
    station('inlet','Guiding air into the core',['fan'],['The inlet guides incoming air toward the compressor.','The front rotor row belongs to the core shaft; there is no separate bypass fan.'],false),
    station('compression','Compressing core air',['compressor'],['Compressor blades transfer work to the air while vanes guide it between rows.','This prepares pressurized air for the combustor.']),
    station('combustion','Adding thermal energy',['combustor'],['Fuel and compressed air burn continuously in the annular chamber.','The resulting hot gas flows toward the turbine; combustion itself is not simulated.']),
    station('turbine-drive','Keeping the compressor turning',['turbine','shaft'],['The turbine extracts part of the hot gas energy to drive the compressor through a shaft.','The visible shafts show the power path schematically rather than verified mechanical coupling.']),
    station('exhaust','Producing a rearward jet',['nozzle'],['Gas leaves through the exhaust nozzle with energy remaining after the turbine.','Its rearward momentum contributes thrust, without a numerical performance prediction.'])
  ],
  turboprop:[
    station('intake','Intake and compression',['compressor','casing'],['Core air enters the casing and passes through the compressor.','The intake is not a separate selectable module in this model.']),
    station('combustion','Supplying hot gas',['combustor'],['The combustor adds thermal energy to the compressed air.','Hot gas then expands through turbine rows; no combustion or gas-flow simulation is shown.']),
    station('turbine-roles','Two turbine roles',['turbine','shaft'],['Gas-generator turbines sustain the compressor while power extraction supplies the propeller drive.','The model groups these roles within Turbine and Shafts, not separately selectable or reviewed spools.']),
    station('propeller-drive','Gearing and propeller',['fan','shaft'],['Reduction gearing carries shaft power to the propeller at a lower rotational speed.','The visible gearing and propeller share one module, and their drive motion is illustrative.']),
    station('power-path','Exhaust and the power path',['nozzle','fan'],['Gas exits through the exhaust after turbine work has been extracted.','Shaft power drives the propeller to accelerate surrounding air, rather than relying mainly on an exhaust jet.'])
  ]
};
export const TOUR_QUIZ={
  turbofan:{
    question:'Why does a high-bypass turbofan accelerate a large mass of bypass air around the core?',
    options:[
      'Moving more air at a smaller velocity rise produces thrust more efficiently at subsonic cruise.',
      'Bypass air enters the combustor directly to replace the axial compressor.',
      'The bypass duct stops the turbine from driving the compressor.'
    ],
    answer:0,
    explanation:'Propulsive efficiency improves when thrust comes from accelerating a larger air mass gently (bypass stream) rather than only a very fast hot core jet.'
  },
  turbojet:{
    question:'In a single-spool turbojet, what is the primary job of the turbine?',
    options:[
      'To drive an external bypass fan around the nacelle.',
      'To extract just enough energy from hot gas to turn the compressor, leaving remaining energy for the exhaust jet.',
      'To cool compressed air before fuel injection.'
    ],
    answer:1,
    explanation:'A turbojet turbine extracts only the shaft work needed to drive the compressor and accessories so remaining pressure expands through the exhaust nozzle.'
  },
  turboprop:{
    question:'Why does a turboprop use a 4:1 reduction gearbox between the power turbine and the propeller?',
    options:[
      'To speed the propeller tips past Mach 2.',
      'To convert high-RPM turbine shaft output into high-torque, lower-RPM propeller rotation.',
      'To route exhaust gas back into the compressor inlet.'
    ],
    answer:1,
    explanation:'Turbines operate efficiently at thousands of RPM, while wide propeller blades must spin much slower to avoid supersonic tip losses and deliver high torque.'
  }
};
export function componentCopy(kind,id){
  const common={
    compressor:{description:'Rotating blades add energy to core air. Stationary vanes guide the air between rows as its pressure rises.',relation:'Air passes next to the combustor; turbine work supplies the compressor.'},
    combustor:{description:'Fuel burns continuously with compressed air inside an annular chamber. The model shows the liner and injectors, not a simulated flame or cooling flow.',relation:'Receives air from the compressor and supplies hot gas to the turbine.'},
    turbine:{description:'Hot gas expands through turbine vanes and rotating blades. Some of its energy becomes shaft work.',relation:'Shafts carry power toward the compressor and the engine’s driven output.'},
    nozzle:{description:'The exhaust guides gas leaving the turbine. Rearward gas momentum contributes to propulsion.',relation:'Downstream of the turbine; no thrust value is calculated.'},
    casing:{description:'The casing encloses the core and supports stationary assemblies. Cutaway reveals the parts inside without changing their positions.',relation:'Surrounds the compressor, combustor and turbine.'},
    shaft:{description:'Shafts transmit torque and bearings support rotation. The visible arrangement is schematic rather than mechanically reviewed spool coupling.',relation:'Carries turbine work toward upstream rotating assemblies.'},
    fan:{description:'The fan moves air through the core and around it through the bypass duct. Both air paths contribute to propulsion.',relation:'The fan is turbine-driven in principle; this model’s coupling is illustrative.'}
  };
  if(kind==='turbojet'&&id==='fan')return {description:'The inlet directs air into the first core rotor. That front rotor row belongs to the compressor shaft, not a bypass fan.',relation:'Incoming air passes next through the remaining compressor rows.'};
  if(kind==='turboprop'&&id==='fan')return {description:'A propeller accelerates surrounding air to provide propulsion. The same selectable module contains the visible reduction gearing.',relation:'Receives turbine shaft power through an illustrative reduction drive.'};
  if(kind==='turboprop'&&id==='turbine')return {description:'Turbine work sustains compression and supplies the propeller drive. Gas-generator and power-turbine roles share one selectable turbine module.',relation:'Separate spool coupling and power division are not mechanically validated.'};
  if(kind==='turboprop'&&id==='nozzle')return {description:'The exhaust duct guides gas away after turbine work is extracted. This architecture emphasizes shaft power delivered to the propeller.',relation:'Completes the gas path downstream of the turbine.'};
  if(kind==='turbofan'&&id==='casing')return {...common.casing,relation:'The outer duct also surrounds the core to form the bypass route.'};
  return common[id];
}

// One command boundary for desktop buttons, spatial buttons and direct picks.
// Stations never translate the engine or move a camera, in either interface.
export function createInspectionController(engine){
  const stations=TOURS[engine.kind];let index=null,prior=null;
  function exit(restore=true){if(index===null)return;if(restore&&prior){engine.setCutaway(prior.cutaway);engine.setPlaying(prior.playing);engine.setHighlights(prior.highlighted);}index=null;prior=null;}
  function applyStation(){const current=stations[index];engine.setCutaway(current.cutaway);engine.setHighlights(current.parts);}
  function dispatch(command){
    if(command==='tour:start'){if(index===null)prior={...engine.snapshot(),highlighted:engine.getHighlighted()};index=0;engine.setPlaying(false);applyStation();return true;}
    if(command==='tour:exit'){exit();return true;}
    if(command==='tour:prev'||command==='tour:next'){if(index!==null){index=Math.max(0,Math.min(stations.length-1,index+(command==='tour:next'?1:-1)));applyStation();}return true;}
    if(command.startsWith('select:')){const id=command.slice(7);if(!engine.components.some(c=>c.id===id))throw new Error('Unknown component');exit();engine.setSelected(id);return true;}
    if(command==='next'){const current=engine.snapshot().selected,pos=engine.components.findIndex(c=>c.id===current);exit();engine.setSelected(engine.components[(pos+1)%engine.components.length].id);return true;}
    if(command==='reset'){exit(false);engine.reset();return true;}
    if(command==='play'){engine.setPlaying(!engine.snapshot().playing);return true;}
    if(command==='cutaway'){const value=engine.snapshot().cutaway;exit();engine.setCutaway(!value);return true;}
    if(command==='separate'){const value=engine.snapshot().targetSeparation;exit();engine.setSeparated(!value);return true;}
    return false;
  }
  return {dispatch,abandon:()=>exit(false),view:()=>index===null?null:{...stations[index],description:stations[index].sentences.join(' '),index,count:stations.length,atStart:index===0,atEnd:index===stations.length-1,quiz:index===stations.length-1?TOUR_QUIZ[engine.kind]:null},
    selected:()=>{const part=engine.components.find(c=>c.id===engine.snapshot().selected);return part?{...part,...componentCopy(engine.kind,part.id)}:null;}};
}
