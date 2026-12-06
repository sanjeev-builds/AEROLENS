// Renderer-independent lag + quasi-steady Brayton teaching model, NOT EngineSim
// or a calibrated engine. All scenario constants/limits: docs/OPERATING_MODEL.md.
export const MODEL={stepSeconds:1/120,ambientK:288.15,ambientPa:101325,cp:1005,gamma:1.4,gasR:287,
  compressorEfficiency:.82,turbineEfficiency:.88,burnerEfficiency:.98,mechanicalEfficiency:.97,nozzleEfficiency:.96,heatingValueJkg:43e6};
export const ENGINE_CONFIGS={
  turbofan:{primary:'hp',secondary:'lp',primaryMaxRPM:12000,secondaryMaxRPM:5000,idlePrimary:.60,idleSecondary:.28,pressureRatio:12,fanPressureRatio:1.55,coreKgS:20,bypassKgS:80,maxBurnerK:1450,primaryTau:2,secondaryTau:3,gearRatio:1},
  turbojet:{primary:'core',secondary:null,primaryMaxRPM:10000,secondaryMaxRPM:0,idlePrimary:.58,idleSecondary:0,pressureRatio:8,fanPressureRatio:1,coreKgS:18,bypassKgS:0,maxBurnerK:1350,primaryTau:2.2,secondaryTau:1,gearRatio:1},
  turboprop:{primary:'gas',secondary:'power',primaryMaxRPM:12000,secondaryMaxRPM:8000,idlePrimary:.60,idleSecondary:.32,pressureRatio:7,fanPressureRatio:1,coreKgS:8,bypassKgS:0,maxBurnerK:1250,primaryTau:2.1,secondaryTau:3,gearRatio:4}
};
export const FAULTS={
  none:{id:'none',label:'Nominal',summary:'Baseline clean compressor and turbine efficiencies.',etaC:MODEL.compressorEfficiency,etaT:MODEL.turbineEfficiency,prFactor:1,bleedFraction:0},
  'compressor-fouling':{id:'compressor-fouling',label:'Compressor fouling',summary:'Fouled blades cut compressor efficiency (0.82 → 0.70) and PR (-12%), raising Tt3 and fuel demand.',etaC:.70,etaT:MODEL.turbineEfficiency,prFactor:.88,bleedFraction:0},
  'bleed-load':{id:'bleed-load',label:'Heavy bleed air',summary:'8% compressed core air is tapped before the burner, increasing turbine specific work load.',etaC:MODEL.compressorEfficiency,etaT:MODEL.turbineEfficiency,prFactor:1,bleedFraction:.08},
  'turbine-wear':{id:'turbine-wear',label:'Turbine wear',summary:'Tip erosion cuts turbine efficiency (0.88 → 0.76), raising exhaust Tt5 and work-limit risk.',etaC:MODEL.compressorEfficiency,etaT:.76,prFactor:1,bleedFraction:0}
};
const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const lag=(a,b,h,tau)=>b+(a-b)*Math.exp(-h/tau);
const SEA_LEVEL_RHO=MODEL.ambientPa/(MODEL.gasR*MODEL.ambientK);

export function isaAtmosphere(altitudeM=0){
  const h=clamp(altitudeM,0,12000);
  if(h===0){
    return {altitudeM:0,temperatureK:MODEL.ambientK,pressurePa:MODEL.ambientPa,densityKgM3:SEA_LEVEL_RHO,densityRatio:1,soundSpeedMs:Math.sqrt(MODEL.gamma*MODEL.gasR*MODEL.ambientK)};
  }
  const T=h<=11000?MODEL.ambientK-.0065*h:216.65;
  const P=h<=11000?MODEL.ambientPa*(T/MODEL.ambientK)**5.2558797:22632.06*Math.exp(-.000157688*(h-11000));
  const rho=P/(MODEL.gasR*T);
  return {altitudeM:h,temperatureK:T,pressurePa:P,densityKgM3:rho,densityRatio:rho/SEA_LEVEL_RHO,soundSpeedMs:Math.sqrt(MODEL.gamma*MODEL.gasR*T)};
}

export function createSimulation(kind='turbofan'){
  const cfg=ENGINE_CONFIGS[kind];if(!cfg)throw new Error('Unknown simulation engine');
  let accumulator=0,elapsed=0,commandThrottle=0,phase='Off',startSeconds=0,lit=false,n1=0,n2=0,fuelRatio=0,wallK=MODEL.ambientK;
  let altitudeM=0,mach=0,faultId='none';
  const angles={primary:0,secondary:0},flowTravel={core:0,bypass:0};let state;
  const gammaExp=(MODEL.gamma-1)/MODEL.gamma;
  const compressor=(T,P,ratio,etaC)=>({temperatureK:T*(1+(ratio**gammaExp-1)/etaC),pressurePa:P*ratio});
  function turbine(T,P,requested,etaT,ambientPa){
    const available=MODEL.cp*etaT*T*Math.max(0,1-(ambientPa/Math.max(P,ambientPa))**gammaExp);
    const work=Math.min(Math.max(0,requested),available),outT=T-work/MODEL.cp;
    return {temperatureK:outT,pressurePa:Math.max(ambientPa,P*Math.max(.001,1-work/(etaT*MODEL.cp*T))**(1/gammaExp)),workJkg:work,limited:requested>available+1e-6};
  }
  function nozzleVelocity(T,P,ambientPa){
    const pr=Math.max(1,P/Math.max(1,ambientPa));
    return Math.sqrt(Math.max(0,2*MODEL.cp*MODEL.nozzleEfficiency*T*(1-(1/pr)**gammaExp)));
  }
  function thermodynamics(){
    const atm=isaAtmosphere(altitudeM),fault=FAULTS[faultId];
    const ram=1+.5*(MODEL.gamma-1)*mach*mach;
    const inlet={temperatureK:atm.temperatureK*ram,pressurePa:atm.pressurePa*ram**(1/gammaExp)};
    const fan=compressor(inlet.temperatureK,inlet.pressurePa,1+(cfg.fanPressureRatio-1)*n2*n2,fault.etaC);
    const compPR=1+(cfg.pressureRatio-1)*fault.prFactor*n1*n1;
    const comp=compressor(fan.temperatureK,fan.pressurePa,compPR,fault.etaC);
    const burner={temperatureK:(comp.temperatureK+fuelRatio*MODEL.burnerEfficiency*MODEL.heatingValueJkg/MODEL.cp)/(1+fuelRatio),pressurePa:comp.pressurePa*(1-.02*n1*n1)};
    const inflowFactor=atm.densityRatio*Math.sqrt(ram);
    const coreKgS=cfg.coreKgS*n1*inflowFactor,bypassKgS=cfg.bypassKgS*n2*inflowFactor;
    const hotCoreFraction=1-fault.bleedFraction,hotCoreKgS=coreKgS*hotCoreFraction;
    const compWork=MODEL.cp*(comp.temperatureK-fan.temperatureK)/(MODEL.mechanicalEfficiency*hotCoreFraction);
    const high=turbine(burner.temperatureK,burner.pressurePa,compWork/(1+fuelRatio),fault.etaT,atm.pressurePa);
    const fanWork=hotCoreKgS>1e-8?MODEL.cp*(fan.temperatureK-inlet.temperatureK)*(coreKgS+bypassKgS)/(hotCoreKgS*MODEL.mechanicalEfficiency):0;
    const powerWork=kind==='turboprop'?MODEL.cp*Math.max(0,high.temperatureK-atm.temperatureK)*(.15+.35*n2*n2):fanWork;
    const low=cfg.secondary?turbine(high.temperatureK,high.pressurePa,powerWork/(1+fuelRatio),fault.etaT,atm.pressurePa):high;
    const nozzleExitMs=n1>.005?nozzleVelocity(low.temperatureK,low.pressurePa,atm.pressurePa):0;
    const bypassExitMs=cfg.bypassKgS&&n2>.005?nozzleVelocity(fan.temperatureK,fan.pressurePa,atm.pressurePa):0;
    const flightSpeedMs=mach*atm.soundSpeedMs;
    const exhaustKgS=hotCoreKgS*(1+fuelRatio);
    const netThrustKN=Math.max(0,(exhaustKgS*nozzleExitMs+bypassKgS*bypassExitMs-(coreKgS+bypassKgS)*flightSpeedMs)/1000);
    const shaftPowerKW=kind==='turboprop'?exhaustKgS*low.workJkg*MODEL.mechanicalEfficiency/1000:0;
    return {
      environment:{altitudeM:atm.altitudeM,mach,staticTemperatureK:atm.temperatureK,staticPressurePa:atm.pressurePa,densityRatio:atm.densityRatio,flightSpeedMs},
      fault:{id:fault.id,label:fault.label,summary:fault.summary,etaC:fault.etaC,etaT:fault.etaT,prFactor:fault.prFactor,bleedFraction:fault.bleedFraction},
      stations:{inlet,fan,compressor:comp,burner,highTurbine:high,exhaust:low},
      air:{coreKgS,bypassKgS,totalKgS:coreKgS+bypassKgS,bleedKgS:coreKgS*fault.bleedFraction},
      fuelKgS:hotCoreKgS*fuelRatio,
      performance:{nozzleExitMs,bypassExitMs,netThrustKN,shaftPowerKW,overallPR:comp.pressurePa/inlet.pressurePa},
      overTempWarning:burner.temperatureK>=cfg.maxBurnerK*.97,
      workLimited:high.limited||low.limited
    };
  }
  function publish(thermo=thermodynamics()){
    const spools={[cfg.primary]:{rpm:n1*cfg.primaryMaxRPM,normalized:n1,angleRad:angles.primary}};
    if(cfg.secondary)spools[cfg.secondary]={rpm:n2*cfg.secondaryMaxRPM,normalized:n2,angleRad:angles.secondary};
    if(kind==='turboprop')spools.prop={rpm:spools.power.rpm/cfg.gearRatio,normalized:n2,angleRad:angles.secondary/cfg.gearRatio};
    state={kind,phase,elapsedSeconds:elapsed,commandThrottle,ignited:lit,spools,...thermo,estimatedLinerWallK:wallK,fuelAirRatio:fuelRatio,
      flowTravel:{...flowTravel},units:{rpm:'rev/min',angleRad:'rad',temperatureK:'K',pressurePa:'Pa absolute total',air:'kg/s estimate',fuelKgS:'kg/s estimate',elapsedSeconds:'s',netThrustKN:'kN estimate',shaftPowerKW:'kW estimate',nozzleExitMs:'m/s estimate'},
      model:'educational-lag-brayton-v1',limitations:'Not calibrated; assumed speed/flow maps and load. Total station gas conditions, not flame or certified EGT.'};
    return state;
  }
  function step(h){
    elapsed+=h;if(phase==='Starting'){startSeconds+=h;if(startSeconds>=1&&n1>.15)lit=true;}
    const active=lit&&phase!=='Shutting down'&&phase!=='Off';
    const target1=phase==='Starting'?(lit?cfg.idlePrimary:.20):active?cfg.idlePrimary+(1-cfg.idlePrimary)*commandThrottle:0;
    const previous1=n1,previous2=n2;
    n1=lag(n1,target1,h,phase==='Starting'&&!lit?.45:phase==='Shutting down'?3.2:cfg.primaryTau);
    const linked=clamp(n1/cfg.idlePrimary,0,1)*cfg.idleSecondary+(1-cfg.idleSecondary)*clamp((n1-cfg.idlePrimary)/(1-cfg.idlePrimary));
    n2=cfg.secondary?lag(n2,phase==='Shutting down'||phase==='Off'?0:linked,h,phase==='Shutting down'?4:cfg.secondaryTau):0;
    const demand=phase==='Starting'?0:commandThrottle;
    const before=thermodynamics();
    const atmK=before.environment.staticTemperatureK;
    const targetT4=active?atmK+520+(cfg.maxBurnerK-atmK-520)*demand:before.stations.compressor.temperatureK;
    const requestedRatio=active?clamp(MODEL.cp*Math.max(0,targetT4-before.stations.compressor.temperatureK)/(MODEL.burnerEfficiency*MODEL.heatingValueJkg-MODEL.cp*targetT4),0,.05):0;
    fuelRatio=lag(fuelRatio,requestedRatio,h,active?.7:.25);
    angles.primary+=(previous1+n1)*.5*cfg.primaryMaxRPM*Math.PI*2/60*h;
    angles.secondary+=(previous2+n2)*.5*cfg.secondaryMaxRPM*Math.PI*2/60*h;
    if(phase==='Starting'&&lit&&n1>cfg.idlePrimary*.98&&(!cfg.secondary||n2>cfg.idleSecondary*.9))phase='Idle';
    if(phase==='Idle'||phase==='Running')phase=commandThrottle<.01&&Math.abs(n1-cfg.idlePrimary)<.025?'Idle':'Running';
    if(phase==='Shutting down'&&n1<.002&&n2<.002){n1=n2=fuelRatio=0;lit=false;phase='Off';}
    const thermo=thermodynamics(),kg=.05*clamp(thermo.air.coreKgS/cfg.coreKgS),ka=.012,eq=(kg*thermo.stations.burner.temperatureK+ka*atmK)/(kg+ka);
    wallK=lag(wallK,eq,h,1/(kg+ka));
    // Integral of normalized scenario flow, shared by schematic advection.
    flowTravel.core+=thermo.air.coreKgS/cfg.coreKgS*h;flowTravel.bypass+=cfg.bypassKgS?thermo.air.bypassKgS/cfg.bypassKgS*h:0;
    publish(thermo);
  }
  publish();
  return {config:cfg,read:()=>state,snapshot:()=>structuredClone(state),
    throttle(value){if(!Number.isFinite(value))throw new Error('Finite throttle required');commandThrottle=clamp(value);publish();},
    setEnvironment({altitudeM:nextAlt,mach:nextMach}={}){
      if(nextAlt!==undefined){if(!Number.isFinite(nextAlt))throw new Error('Finite altitude required');altitudeM=clamp(nextAlt,0,12000);}
      if(nextMach!==undefined){if(!Number.isFinite(nextMach))throw new Error('Finite Mach required');mach=clamp(nextMach,0,.85);}
      publish();
    },
    setFault(id){if(!FAULTS[id])throw new Error('Unknown fault scenario: '+id);faultId=id;publish();},
    start(){if(phase==='Off'||phase==='Shutting down'){phase='Starting';startSeconds=0;lit=false;publish();}},
    stop(){if(phase!=='Off'){phase='Shutting down';lit=false;publish();}},
    advance(seconds){if(!Number.isFinite(seconds)||seconds<0||seconds>60)throw new Error('Elapsed simulation time must be finite, 0..60 s');accumulator+=seconds;let steps=Math.floor((accumulator+1e-10)/MODEL.stepSeconds);accumulator-=steps*MODEL.stepSeconds;while(steps-->0)step(MODEL.stepSeconds);return state;}
  };
}
export function operatingProjection(state){
  const c=ENGINE_CONFIGS[state.kind],primary=state.spools[c.primary],secondary=c.secondary?state.spools[c.secondary]:primary;
  return {sourceTime:state.elapsedSeconds,rpm:Object.fromEntries(Object.entries(state.spools).map(([id,s])=>[id,s.rpm])),angles:Object.fromEntries(Object.entries(state.spools).map(([id,s])=>[id,s.angleRad])),
    angularVelocity:Object.fromEntries(Object.entries(state.spools).map(([id,s])=>[id,s.rpm*Math.PI*2/60])),
    coreFlowRatio:state.air.coreKgS/c.coreKgS,bypassFlowRatio:c.bypassKgS?state.air.bypassKgS/c.bypassKgS:0,
    gasK:{intake:state.stations.inlet.temperatureK,compression:state.stations.compressor.temperatureK,combustion:state.stations.burner.temperatureK,turbine:state.stations.highTurbine.temperatureK,exhaust:state.stations.exhaust.temperatureK,bypass:state.stations.fan.temperatureK},
    audio:{primaryHz:60+primary.rpm/60*3,secondaryHz:40+secondary.rpm/60*4,gain:Math.min(.14,.1*Math.sqrt(Math.max(0,primary.normalized))),noiseCutoffHz:300+1700*primary.normalized,combustion:state.fuelKgS>1e-5?Math.min(1,state.fuelAirRatio/.025):0}};
}
