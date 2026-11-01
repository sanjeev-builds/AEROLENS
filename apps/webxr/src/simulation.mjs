// Renderer-independent lag + quasi-steady Brayton teaching model, NOT EngineSim
// or a calibrated engine. All scenario constants/limits: docs/OPERATING_MODEL.md.
export const MODEL={stepSeconds:1/120,ambientK:288.15,ambientPa:101325,cp:1005,gamma:1.4,gasR:287,
  compressorEfficiency:.82,turbineEfficiency:.88,burnerEfficiency:.98,mechanicalEfficiency:.97,heatingValueJkg:43e6};
export const ENGINE_CONFIGS={
  turbofan:{primary:'hp',secondary:'lp',primaryMaxRPM:12000,secondaryMaxRPM:5000,idlePrimary:.60,idleSecondary:.28,pressureRatio:12,fanPressureRatio:1.55,coreKgS:20,bypassKgS:80,maxBurnerK:1450,primaryTau:2,secondaryTau:3,gearRatio:1},
  turbojet:{primary:'core',secondary:null,primaryMaxRPM:10000,secondaryMaxRPM:0,idlePrimary:.58,idleSecondary:0,pressureRatio:8,fanPressureRatio:1,coreKgS:18,bypassKgS:0,maxBurnerK:1350,primaryTau:2.2,secondaryTau:1,gearRatio:1},
  turboprop:{primary:'gas',secondary:'power',primaryMaxRPM:12000,secondaryMaxRPM:8000,idlePrimary:.60,idleSecondary:.32,pressureRatio:7,fanPressureRatio:1,coreKgS:8,bypassKgS:0,maxBurnerK:1250,primaryTau:2.1,secondaryTau:3,gearRatio:4}
};
const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const lag=(a,b,h,tau)=>b+(a-b)*Math.exp(-h/tau);
export function createSimulation(kind='turbofan'){
  const cfg=ENGINE_CONFIGS[kind];if(!cfg)throw new Error('Unknown simulation engine');
  let accumulator=0,elapsed=0,commandThrottle=0,phase='Off',startSeconds=0,lit=false,n1=0,n2=0,fuelRatio=0,wallK=MODEL.ambientK;
  const angles={primary:0,secondary:0},flowTravel={core:0,bypass:0};let state;
  const compressor=(T,P,ratio)=>({temperatureK:T*(1+(ratio**((MODEL.gamma-1)/MODEL.gamma)-1)/MODEL.compressorEfficiency),pressurePa:P*ratio});
  function turbine(T,P,requested){const available=MODEL.cp*MODEL.turbineEfficiency*T*Math.max(0,1-(MODEL.ambientPa/Math.max(P,MODEL.ambientPa))**((MODEL.gamma-1)/MODEL.gamma));
    const work=Math.min(Math.max(0,requested),available),outT=T-work/MODEL.cp;
    return {temperatureK:outT,pressurePa:Math.max(MODEL.ambientPa,P*Math.max(.001,1-work/(MODEL.turbineEfficiency*MODEL.cp*T))**(MODEL.gamma/(MODEL.gamma-1))),workJkg:work,limited:requested>available+1e-6};
  }
  function thermodynamics(){
    const inlet={temperatureK:MODEL.ambientK,pressurePa:MODEL.ambientPa};
    const fan=compressor(inlet.temperatureK,inlet.pressurePa,1+(cfg.fanPressureRatio-1)*n2*n2);
    const comp=compressor(fan.temperatureK,fan.pressurePa,1+(cfg.pressureRatio-1)*n1*n1);
    const burner={temperatureK:(comp.temperatureK+fuelRatio*MODEL.burnerEfficiency*MODEL.heatingValueJkg/MODEL.cp)/(1+fuelRatio),pressurePa:comp.pressurePa*(1-.02*n1*n1)};
    const coreKgS=cfg.coreKgS*n1,bypassKgS=cfg.bypassKgS*n2;
    const compWork=MODEL.cp*(comp.temperatureK-fan.temperatureK)/MODEL.mechanicalEfficiency;
    const high=turbine(burner.temperatureK,burner.pressurePa,compWork/(1+fuelRatio));
    const fanWork=coreKgS>1e-8?MODEL.cp*(fan.temperatureK-inlet.temperatureK)*(1+bypassKgS/coreKgS)/MODEL.mechanicalEfficiency:0;
    const powerWork=kind==='turboprop'?MODEL.cp*Math.max(0,high.temperatureK-MODEL.ambientK)*(.15+.35*n2*n2):fanWork;
    const low=cfg.secondary?turbine(high.temperatureK,high.pressurePa,powerWork/(1+fuelRatio)):high;
    return {stations:{inlet,fan,compressor:comp,burner,highTurbine:high,exhaust:low},air:{coreKgS,bypassKgS,totalKgS:coreKgS+bypassKgS},fuelKgS:coreKgS*fuelRatio,
      workLimited:high.limited||low.limited};
  }
  function publish(thermo=thermodynamics()){
    const spools={[cfg.primary]:{rpm:n1*cfg.primaryMaxRPM,normalized:n1,angleRad:angles.primary}};
    if(cfg.secondary)spools[cfg.secondary]={rpm:n2*cfg.secondaryMaxRPM,normalized:n2,angleRad:angles.secondary};
    if(kind==='turboprop')spools.prop={rpm:spools.power.rpm/cfg.gearRatio,normalized:n2,angleRad:angles.secondary/cfg.gearRatio};
    state={kind,phase,elapsedSeconds:elapsed,commandThrottle,ignited:lit,spools,...thermo,estimatedLinerWallK:wallK,fuelAirRatio:fuelRatio,
      flowTravel:{...flowTravel},units:{rpm:'rev/min',angleRad:'rad',temperatureK:'K',pressurePa:'Pa absolute total',air:'kg/s estimate',fuelKgS:'kg/s estimate',elapsedSeconds:'s'},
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
    const before=thermodynamics(),targetT4=active?MODEL.ambientK+520+(cfg.maxBurnerK-MODEL.ambientK-520)*demand:before.stations.compressor.temperatureK;
    const requestedRatio=active?clamp(MODEL.cp*Math.max(0,targetT4-before.stations.compressor.temperatureK)/(MODEL.burnerEfficiency*MODEL.heatingValueJkg-MODEL.cp*targetT4),0,.05):0;
    fuelRatio=lag(fuelRatio,requestedRatio,h,active?.7:.25);
    angles.primary+=(previous1+n1)*.5*cfg.primaryMaxRPM*Math.PI*2/60*h;
    angles.secondary+=(previous2+n2)*.5*cfg.secondaryMaxRPM*Math.PI*2/60*h;
    if(phase==='Starting'&&lit&&n1>cfg.idlePrimary*.98&&(!cfg.secondary||n2>cfg.idleSecondary*.9))phase='Idle';
    if(phase==='Idle'||phase==='Running')phase=commandThrottle<.01&&Math.abs(n1-cfg.idlePrimary)<.025?'Idle':'Running';
    if(phase==='Shutting down'&&n1<.002&&n2<.002){n1=n2=fuelRatio=0;lit=false;phase='Off';}
    const thermo=thermodynamics(),kg=.05*clamp(thermo.air.coreKgS/cfg.coreKgS),ka=.012,eq=(kg*thermo.stations.burner.temperatureK+ka*MODEL.ambientK)/(kg+ka);
    wallK=lag(wallK,eq,h,1/(kg+ka));
    // Integral of normalized scenario flow, shared by schematic advection.
    flowTravel.core+=thermo.air.coreKgS/cfg.coreKgS*h;flowTravel.bypass+=cfg.bypassKgS?thermo.air.bypassKgS/cfg.bypassKgS*h:0;
    publish(thermo);
  }
  publish();
  return {config:cfg,read:()=>state,snapshot:()=>structuredClone(state),
    throttle(value){if(!Number.isFinite(value))throw new Error('Finite throttle required');commandThrottle=clamp(value);publish();},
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
