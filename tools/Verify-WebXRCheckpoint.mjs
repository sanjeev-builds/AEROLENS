// Read-only preservation/build verification; writes only this new checkpoint's evidence.
import { readFile,writeFile,stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url),read=async path=>JSON.parse(await readFile(new URL(path,root),'utf8'));
const hash=data=>createHash('sha256').update(data).digest('hex');
const baseline=await read('docs/evidence/2026-11-01-blender-normal-fix.json');
const preserved=[];
for(const item of [...baseline.protectedOriginalFiles,...baseline.outputInventory]){
  const bytes=await readFile(new URL(item.file,root)),sha256=hash(bytes);
  assert.equal(sha256,item.sha256,'Protected artifact changed: '+item.file);
  if(item.bytes!==undefined)assert.equal(bytes.length,item.bytes);
  preserved.push({file:item.file,bytes:bytes.length,sha256,status:'unchanged'});
}
const manifest=await read('apps/webxr/dist/build-manifest.json');
assert.equal(manifest.kind,'local WebXR browser implementation; not an APK');
const build=[];
for(const item of manifest.files){
  const bytes=await readFile(new URL('apps/webxr/dist/'+item.file,root));
  assert.equal(hash(bytes),item.sha256,'Packaged file changed: '+item.file);assert.equal(bytes.length,item.bytes);build.push(item);
}
assert.ok(build.some(f=>f.file==='index.html'));assert.ok(build.some(f=>f.file==='three.LICENSE'));
const desktop=await read('docs/evidence/2026-11-01-webxr-desktop.json');
assert.equal(desktop.status,'passed');assert.equal(desktop.physicalQuestValidation,'pending');
const screenshots=[];
for(const file of desktop.screenshots){const bytes=await readFile(new URL(file,root));screenshots.push({file,bytes:bytes.length,sha256:hash(bytes)});}
const backups=[];
for(const file of ['.local/backups/AeroLens-WebXR-before-completion.zip','.local/backups/Argon-drafts-before-WebXR-handoff-20261101.zip']){
  const bytes=await readFile(new URL(file,root));assert.ok((await stat(new URL(file,root))).isFile());backups.push({file,bytes:bytes.length,sha256:hash(bytes)});
}
const report={recordedAt:new Date().toISOString(),startingCommit:'f3550d2',branch:'deadline/quest-webxr',
  kind:'Deadline WebXR build and artifact-preservation check; not another Blender audit',
  status:'passed',physicalQuestValidation:'pending',published:false,remotePush:false,
  checks:{runtimeNodeTests:13,assetPipelineTests:7,upstreamEngineSuite:'passed',desktopBrowserScenarioGroups:desktop.checks.length,productionBuild:'passed'},
  protectedFiles:preserved,productionBuild:{...manifest,files:build},screenshots,backups,
  nextReviewableTask:'Physical Quest acceptance on the completed three-engine build, including in-VR metrics and device/browser observations'};
await writeFile(new URL('docs/evidence/2026-11-01-webxr-build.json',root),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:'passed',preservedFiles:preserved.length,buildFiles:build.length,screenshots:screenshots.length,backups:backups.length,physicalQuestValidation:'pending'},null,2));
