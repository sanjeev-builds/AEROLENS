import { readFile,writeFile,mkdir,copyFile,access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname,join,resolve } from 'node:path';
import { createHash } from 'node:crypto';
export const root=fileURLToPath(new URL('../../../',import.meta.url));
export const dist=join(root,'apps/webxr/dist');
const appFiles=['apps/webxr/src/main.mjs','apps/webxr/src/runtime.mjs','apps/webxr/src/three.mjs','apps/webxr/src/panel.mjs','apps/webxr/src/style.css','apps/webxr/src/xr-session.mjs','apps/webxr/src/design.mjs','apps/webxr/src/framing.mjs','apps/webxr/src/runtime-style.mjs','apps/webxr/src/learning.mjs','apps/webxr/src/separation.mjs','apps/webxr/src/drive-rig.mjs','apps/webxr/src/simulation.mjs','apps/webxr/src/bench.mjs','apps/webxr/src/bench-display.mjs','apps/webxr/src/bench-visuals.mjs','apps/webxr/src/flow-paths.mjs','apps/webxr/src/operating-effects.mjs','apps/webxr/src/cutaway-caps.mjs','apps/webxr/src/engine-audio.mjs',
  'apps/webxr/src/engines/gas.mjs','apps/webxr/src/engines/engine-data.mjs','apps/webxr/src/engines/mechanical-engines.mjs',
  'asset-pipeline/src/builders/turbofan.mjs','asset-pipeline/src/three.mjs','asset-pipeline/src/catalog.mjs','asset-pipeline/src/identity.mjs'];
const threeRelFiles=['build/three.module.js','build/three.core.js','examples/jsm/controls/OrbitControls.js','examples/jsm/environments/RoomEnvironment.js'];
const exists=async p=>{try{await access(p);return true;}catch{return false;}};

async function resolveThreeRoot(pin){
  const upstreamThree=join(root,'upstream/mechanica/node_modules/three');
  const upstreamLock=join(root,'upstream/mechanica/package-lock.json');
  if(await exists(join(upstreamThree,'package.json'))){
    if(await exists(upstreamLock)){
      const lock=await readFile(upstreamLock);
      if(createHash('sha256').update(lock).digest('hex')!==pin.packageLockSha256)throw new Error('Upstream dependency lock changed');
    }
    return upstreamThree;
  }
  const rootThree=join(root,'node_modules/three');
  if(await exists(join(rootThree,'package.json')))return rootThree;
  throw new Error('Three.js 0.180.0 not found. Run `npm install` at repository root or restore upstream/mechanica.');
}

export async function build(){
  const pin=JSON.parse(await readFile(join(root,'upstream/mechanica.lock.json'),'utf8'));
  const threeRoot=await resolveThreeRoot(pin);
  const pkg=JSON.parse(await readFile(join(threeRoot,'package.json'),'utf8'));
  if(pkg.version!==pin.resolvedThreeVersion)throw new Error(`Installed Three.js (${pkg.version}) differs from the reviewed dependency pin (${pin.resolvedThreeVersion})`);
  await mkdir(dist,{recursive:true});const inventory=[];
  const packaged=[
    ...appFiles.map(file=>[join(root,file),file]),
    ...threeRelFiles.map(rel=>[join(threeRoot,rel),'upstream/mechanica/node_modules/three/'+rel]),
    [join(root,'apps/webxr/index.html'),'index.html'],
    [join(root,'third-party/mechanica.LICENSE'),'mechanica.LICENSE'],
    [join(threeRoot,'LICENSE'),'three.LICENSE']
  ];
  for(const [source,file] of packaged){const to=join(dist,file);await mkdir(dirname(to),{recursive:true});await copyFile(source,to);
    const bytes=await readFile(to);inventory.push({file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}
  await writeFile(join(dist,'.nojekyll'),'');
  const manifest={builtAt:new Date().toISOString(),kind:'local WebXR browser implementation; not an APK',three:pkg.version,upstream:pin.commit,files:inventory};
  await writeFile(join(dist,'build-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  return manifest;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const result=await build();console.log(`AeroLens WebXR built: ${result.files.length} files; Three.js ${result.three}; ${dist}`);}
