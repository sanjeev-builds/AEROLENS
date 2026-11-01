// Verify preserved evidence and the final package without rewriting old reports.
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url),hash=b=>createHash('sha256').update(b).digest('hex');
const read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
const baseline=await read('docs/evidence/2026-11-01-webxr-build.json'),preserved=[];
const originalReports=['docs/evidence/2026-11-01-webxr-build.json','docs/evidence/2026-11-01-webxr-desktop.json'];
const expected=[...baseline.protectedFiles,...baseline.screenshots,...originalReports.map(file=>({file,sha256:hash(execFileSync('git',['show','cad8e41:'+file]))}))];
for(const item of expected){const bytes=await readFile(new URL(item.file,root));assert.equal(hash(bytes),item.sha256,'Protected evidence changed: '+item.file);preserved.push({file:item.file,sha256:hash(bytes),status:'unchanged'});}
const sourceChanges=execFileSync('git',['diff','cad8e41','--name-only','--','asset-pipeline/src','apps/webxr/src/engines','upstream/mechanica.lock.json','tools/blender_normals.py','tools/Blender-Audit-Turbofan.py'],{encoding:'utf8'}).trim();assert.equal(sourceChanges,'','Protected source modified');
const manifest=await read('apps/webxr/dist/build-manifest.json');for(const f of manifest.files){const b=await readFile(new URL('apps/webxr/dist/'+f.file,root));assert.equal(hash(b),f.sha256);assert.equal(b.length,f.bytes);}
const browser=await read('docs/evidence/2026-11-01-redesign-final.json');assert.equal(browser.status,'passed');assert.equal(browser.physicalQuestValidation,'pending');
const screenshots=[];for(const file of browser.screenshots){const b=await readFile(new URL(file,root));screenshots.push({file,bytes:b.length,sha256:hash(b)});}
const performance=[];for(const label of ['before','after','before-repeat','after-repeat']){const r=await read('docs/evidence/2026-11-01-redesign-performance-'+label+'.json');assert.equal(r.status,'passed');performance.push({label,conditions:r.conditions,engines:r.engines.map(e=>({engine:e.engine,fps:e.fps,p95Ms:e.p95Ms,maxIntervalMs:Math.max(...e.intervalsMs),intervalsAbove25Ms:e.intervalsMs.filter(t=>t>25).length,draws:e.snapshot.drawCalls,triangles:e.snapshot.renderedTriangles,renderer:e.renderer}))});}
const backup='.local/backups/AeroLens-before-learning-redesign-20261101.zip',backupBytes=await readFile(new URL(backup,root));
const report={recordedAt:new Date().toISOString(),startingHead:'cad8e41',preservedSubmissionCheckpoint:'8189e60',stageA:'a72da59',stageB:'05e9713',branch:'deadline/quest-webxr',
  status:'passed',physicalQuestValidation:'pending',published:false,remotePush:false,checks:{runtimeTests:23,pipelineTests:7,upstreamEngineSuite:'passed',desktopEngineJourneys:browser.checks.length,productionFiles:manifest.files.length},
  preservation:{files:preserved,protectedSourceChanges:[],backup:{file:backup,sha256:hash(backupBytes)}},productionBuild:manifest,screenshots,performance,
  remainingGate:'Physical Quest entry/exit, controller/tour/diagnostics ergonomics, text readability and sustained performance remain pending'};
await writeFile(new URL('docs/evidence/2026-11-01-webxr-redesign.json',root),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:'passed',preservedFiles:preserved.length,productionFiles:manifest.files.length,screenshots:screenshots.length,physicalQuestValidation:'pending'}));
