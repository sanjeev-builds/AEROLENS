// Small injectable lifecycle boundary: tests use mocks, never claim a headset.
export async function probeXR({secureContext,xr,origin}){
  if(!secureContext)return {supported:false,code:'insecure-origin',message:'Use the USB-forwarded localhost URL. LAN HTTP cannot enter VR.',origin,secureContext:false};
  if(!xr)return {supported:false,code:'api-unavailable',message:'Desktop preview is ready. Immersive VR requires Meta Quest Browser on the headset.',origin,secureContext:true};
  try{const supported=await xr.isSessionSupported('immersive-vr');return {supported,code:supported?'ready':'unsupported',message:supported?'Ready for immersive VR.':'This browser does not currently support immersive VR. Desktop controls remain available.',origin,secureContext:true};}
  catch(error){return {supported:false,code:'permission-error',message:`VR availability check failed: ${error.message}`,origin,secureContext:true};}
}

export async function beginXR(xr,manager,onReferenceSpace=()=>{}){
  const session=await xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor','layers']});
  try{
    let type='local-floor';try{await session.requestReferenceSpace(type);}catch{type='local';}
    manager.setReferenceSpaceType(type);onReferenceSpace(type);await manager.setSession(session);
    return session;
  }catch(error){await session.end().catch(()=>{});throw error;}
}

export async function endXR(manager){const session=manager.getSession();if(session)await session.end();}
