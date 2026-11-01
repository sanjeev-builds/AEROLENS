import { readFile,writeFile,mkdir,copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname,join,resolve } from 'node:path';
import { createHash } from 'node:crypto';
export const root=fileURLToPath(new URL('../../../',import.meta.url));
export const dist=join(root,'apps/webxr/dist');
const files=['apps/webxr/src/main.mjs','apps/webxr/src/runtime.mjs','apps/webxr/src/three.mjs','apps/webxr/src/panel.mjs','apps/webxr/src/style.css','apps/webxr/src/xr-session.mjs','apps/webxr/src/design.mjs','apps/webxr/src/framing.mjs','apps/webxr/src/runtime-style.mjs','apps/webxr/src/learning.mjs','apps/webxr/src/separation.mjs','apps/webxr/src/drive-rig.mjs','apps/webxr/src/simulation.mjs','apps/webxr/src/bench.mjs','apps/webxr/src/bench-display.mjs','apps/webxr/src/bench-visuals.mjs','apps/webxr/src/flow-paths.mjs','apps/webxr/src/operating-effects.mjs','apps/webxr/src/engine-audio.mjs',
  'apps/webxr/src/engines/gas.mjs','apps/webxr/src/engines/engine-data.mjs','apps/webxr/src/engines/mechanical-engines.mjs',
  'asset-pipeline/src/builders/turbofan.mjs','asset-pipeline/src/three.mjs','asset-pipeline/src/catalog.mjs','asset-pipeline/src/identity.mjs',
  'upstream/mechanica/node_modules/three/build/three.module.js','upstream/mechanica/node_modules/three/build/three.core.js',
  'upstream/mechanica/node_modules/three/examples/jsm/controls/OrbitControls.js','upstream/mechanica/node_modules/three/examples/jsm/environments/RoomEnvironment.js'];
export async function build(){
  const pin=JSON.parse(await readFile(join(root,'upstream/mechanica.lock.json'),'utf8'));
  const pkg=JSON.parse(await readFile(join(root,'upstream/mechanica/node_modules/three/package.json'),'utf8'));
  if(pkg.version!==pin.resolvedThreeVersion)throw new Error('Installed Three.js differs from the reviewed dependency pin');
  const lock=await readFile(join(root,'upstream/mechanica/package-lock.json'));
  if(createHash('sha256').update(lock).digest('hex')!==pin.packageLockSha256)throw new Error('Upstream dependency lock changed');
  await mkdir(dist,{recursive:true});const inventory=[];
  const packaged=[...files.map(file=>[file,file]),['apps/webxr/index.html','index.html'],
    ['third-party/mechanica.LICENSE','mechanica.LICENSE'],['upstream/mechanica/node_modules/three/LICENSE','three.LICENSE']];
  for(const [source,file] of packaged){const to=join(dist,file);await mkdir(dirname(to),{recursive:true});await copyFile(join(root,source),to);
    const bytes=await readFile(to);inventory.push({file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}
  const manifest={builtAt:new Date().toISOString(),kind:'local WebXR browser implementation; not an APK',three:pkg.version,upstream:pin.commit,files:inventory};
  await writeFile(join(dist,'build-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  return manifest;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const result=await build();console.log(`AeroLens WebXR built: ${result.files.length} files; Three.js ${result.three}; ${dist}`);}
