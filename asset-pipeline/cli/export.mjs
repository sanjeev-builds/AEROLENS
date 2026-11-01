import { readFile, writeFile, mkdir, readdir, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import { buildTurbofan } from '../src/builders/turbofan.mjs';
import { installNodeFileReader } from '../src/node-file-reader.mjs';
import { serializeAssembly, glbJson } from '../src/export.mjs';
import { createManifest } from '../src/manifest.mjs';
import { validateRoundTrip } from '../src/validate.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export async function exportTurbofan(output=join(root,'assets/generated/turbofan')) {
  const pin=JSON.parse(await readFile(join(root,'upstream/mechanica.lock.json'),'utf8'));
  const lock=await readFile(join(root,'upstream/mechanica/package-lock.json'));
  if(hash(lock)!==pin.packageLockSha256)throw new Error('Upstream dependency lock differs from reviewed pin');
  const three=JSON.parse(await readFile(join(root,'upstream/mechanica/node_modules/three/package.json'),'utf8'));
  if(three.version!==pin.resolvedThreeVersion)throw new Error('Unexpected installed Three version');
  const sourceHash=createHash('sha256');
  async function hashSources(dir) {
    for(const entry of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))) {
      const path=join(dir,entry.name);
      if(entry.isDirectory())await hashSources(path);
      else {sourceHash.update(path.slice(root.length).replaceAll('\\','/'));sourceHash.update(await readFile(path));}
    }
  }
  await hashSources(join(root,'asset-pipeline/src'));
  installNodeFileReader();
  const assembly=buildTurbofan();
  try {
    const exported=await serializeAssembly(assembly),json=glbJson(exported.data);
    const artifact={file:'turbofan.glb',sha256:hash(new Uint8Array(exported.data)),bytes:exported.data.byteLength};
    const source={repository:pin.repository,commit:pin.commit,builderSha256:sourceHash.digest('hex'),threeVersion:three.version,
      license:'mechanica.LICENSE',options:{pose:'canonical-rest',variant:'generic-turbofan'},diagnosticMappingVersion:'0.1.0'};
    const manifest=createManifest(assembly,exported,json,artifact,source);
    const validation=await validateRoundTrip(assembly,exported,json,manifest);
    await mkdir(output,{recursive:true});
    await writeFile(join(output,'turbofan.glb'),new Uint8Array(exported.data));
    await writeFile(join(output,'turbofan.components.json'),JSON.stringify(manifest,null,2)+'\n');
    await writeFile(join(output,'validation.json'),JSON.stringify(validation,null,2)+'\n');
    await copyFile(join(root,'third-party/mechanica.LICENSE'),join(output,'mechanica.LICENSE'));
    await copyFile(join(root,'upstream/mechanica/node_modules/three/LICENSE'),join(output,'three.LICENSE'));
    return {output,artifact,summary:manifest.geometrySummary,validation};
  }finally {assembly.dispose();}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  if(process.argv.length>2)throw new Error('No options supported. Output is assets/generated/turbofan/ from repository root.');
  const result=await exportTurbofan();console.log(JSON.stringify({...result,validation:{...result.validation,geometry:undefined}},null,2));
}
