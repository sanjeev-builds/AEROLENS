// Read-only Git inspection; write only this milestone's verification report.
import { readFile,writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url),hash=b=>createHash('sha256').update(b).digest('hex');
const bytes=p=>readFile(new URL(p,root)),read=async p=>JSON.parse((await bytes(p)).toString('utf8').replace(/^\uFEFF/,''));
const git=args=>execFileSync('git',args,{cwd:root,maxBuffer:64*1024*1024});
const startingHead='695ffaa',preserved=new Map();
async function protect(file,sha256){const b=await bytes(file);assert.equal(hash(b),sha256,'Protected file changed: '+file);preserved.set(file,{file,bytes:b.length,sha256,status:'unchanged',verification:'Historical byte hash'});}
const original=await read('docs/evidence/2026-11-01-webxr-build.json');
for(const item of original.protectedFiles)await protect(item.file,item.sha256);
// Protect every pre-task evidence report and screenshot, not just selected ones.
const prior=git(['ls-tree','-r','--name-only',startingHead,'--','docs/evidence','docs/submission/screenshots']).toString().trim().split(/\r?\n/).filter(Boolean);
const redesign=JSON.parse(git(['show',startingHead+':docs/evidence/2026-11-01-webxr-redesign.json']).toString());
const rawHashes=new Map([...original.protectedFiles,...original.screenshots,...redesign.preservation.files,...redesign.screenshots].map(f=>[f.file,f.sha256]));
for(const file of prior){
  if(rawHashes.has(file)){await protect(file,rawHashes.get(file));continue;}
  const committed=git(['show',startingHead+':'+file]),actual=await bytes(file);
  // Some inherited JSONs are w/crlf despite i/lf and text eol=lf. Where no
  // historical raw hash exists, compare all text bytes with only CRLF -> LF;
  // retain both actual byte hash and committed content hash. Never rewrite it.
  const text=file.endsWith('.json'),canonical=b=>text?Buffer.from(b.toString('utf8').replaceAll('\r\n','\n')):b;
  assert.equal(hash(canonical(actual)),hash(committed),'Committed evidence changed: '+file);
  preserved.set(file,{file,bytes:actual.length,sha256:hash(actual),committedSHA256:hash(committed),status:'unchanged',verification:text?'Exact committed text; only working-tree CRLF normalized for comparison':'Exact committed binary bytes'});
}
const protectedPaths=['asset-pipeline/src','apps/webxr/src/engines','assets/blender','upstream/mechanica.lock.json','tools/blender_normals.py','tools/Blender-Audit-Turbofan.py','third-party/mechanica.LICENSE','third-party/three.LICENSE'];
assert.equal(git(['diff',startingHead,'--name-only','--',...protectedPaths]).toString().trim(),'','Protected source or master changed');
const backup='.local/backups/AeroLens-before-test-bench-20261101.zip',backupSHA='9528eb10c6271ce34539cdd8631a694248b335e08f8e3b6598e023b0082cee47';
assert.equal(hash(await bytes(backup)),backupSHA,'Pre-change recovery archive changed');
const manifest=await read('apps/webxr/dist/build-manifest.json');
for(const f of manifest.files){const b=await bytes('apps/webxr/dist/'+f.file);assert.equal(hash(b),f.sha256,'Package mismatch: '+f.file);assert.equal(b.length,f.bytes);}
assert.equal(manifest.files.length,32);
const reportPaths=['docs/evidence/2026-11-01-bench-desktop.json','docs/evidence/2026-11-01-operating-inspection-final.json','docs/evidence/2026-11-01-separation-v2.json','docs/evidence/2026-11-01-bench-performance.json'];
const reports=[];for(const file of reportPaths){const result=await read(file);assert.equal(result.status,'passed',file);assert.equal(result.physicalQuestValidation,'pending');reports.push({file,result,sha256:hash(await bytes(file))});}
const [bench,inspection,separation,performance]=reports.map(r=>r.result);
assert.equal(bench.checks.length,3);assert.equal(inspection.checks.length,3);assert.equal(separation.engines.length,3);assert.equal(performance.samples.length,6);
for(const e of separation.engines){assert.equal(e.audit.passed,true);assert.equal(e.audit.checks.length,21);for(const c of e.audit.checks)assert.ok(c.passed&&c.gap>=e.audit.clearance-1e-6);}
const screenshots=[];for(const file of new Set(reports.flatMap(r=>r.result.screenshots??[]))){const b=await bytes(file);screenshots.push({file,bytes:b.length,sha256:hash(b)});}
const checksFile='docs/evidence/2026-11-01-operating-checks.json',checks=await read(checksFile);for(const field of ['runtimeExit','pipelineExit','upstreamExit','buildExit'])assert.equal(checks[field],0,field);
const logs=[];for(const [name,count] of [['runtime',36],['pipeline',7],['upstream',null],['build',null]]){const file='.local/logs/operating-'+name+'-final.log',b=await bytes(file),text=b.toString(b[0]===255&&b[1]===254?'utf16le':'utf8');if(count)assert.match(text,new RegExp('pass '+count+'(?:\\r?\\n|$)'));logs.push({file,sha256:hash(b),exitCode:checks[name==='runtime'?'runtimeExit':name==='pipeline'?'pipelineExit':name==='upstream'?'upstreamExit':'buildExit']});}
const changedFiles=git(['diff',startingHead,'--name-only']).toString().trim().split(/\r?\n/).filter(Boolean);
const output={recordedAt:new Date().toISOString(),status:'passed',startingHead,connectedMilestone:'a77d4e0',branch:'deadline/quest-webxr',published:false,remotePush:false,
  physicalQuestValidation:'pending',audioAudition:'pending; graph checks run muted',
  checks:{runtimeTests:36,pipelineTests:7,upstreamEngineSuite:'passed',productionFiles:manifest.files.length,operatingDesktopEngines:3,inspectionDesktopEngines:3,separatedPairsPerEngine:21,separationCyclesPerEngine:8,separatedViews:9,sourceChecksFile:checksFile,logs},
  classification:{operatingJourneys:bench.clock,inspectionXR:'Mocks/presentation-state simulation only; no immersive session',performance:performance.kind},
  preservation:{files:[...preserved.values()],protectedSourceChanges:[],backup:{file:backup,sha256:backupSHA}},productionBuild:manifest,
  reports:reports.map(({file,sha256})=>({file,sha256,status:'passed'})),screenshots,
  desktopPerformance:{conditions:performance.conditions,samples:performance.samples.map(s=>({engine:s.engine,mode:s.mode,fps:s.fps,p95Ms:s.p95Ms,maxMs:s.maxMs,draws:s.snapshot.drawCalls,triangles:s.snapshot.renderedTriangles}))},
  changedTrackedFiles:changedFiles,nextReviewableTask:'Physical Quest acceptance with low-volume sound audition and >=30s per-engine device recordings; see docs/OPERATING_BENCH.md'};
await writeFile(new URL('docs/evidence/2026-11-01-operating-bench.json',root),JSON.stringify(output,null,2)+'\n');
console.log(JSON.stringify({status:'passed',preservedFiles:preserved.size,productionFiles:manifest.files.length,screenshots:screenshots.length,physicalQuestValidation:'pending',audioAudition:'pending'}));
