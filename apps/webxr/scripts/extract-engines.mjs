// Build-time extraction from pinned, installed MIT upstream. Generated output is
// committed: the browser never slices TSX or depends on a generated test fixture.
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import ts from '../../../upstream/mechanica/node_modules/typescript/lib/typescript.js';
const root=new URL('../../../',import.meta.url),destination=new URL('apps/webxr/src/engines/',root);
const source=await readFile(new URL('upstream/mechanica/components/engine/engine-scene.tsx',root),'utf8');
const ast=ts.createSourceFile('engine-scene.tsx',source,ts.ScriptTarget.ES2022,true,ts.ScriptKind.TSX);
const functions=new Map();function visit(node){if(ts.isFunctionDeclaration(node)&&node.name)functions.set(node.name.text,node);ts.forEachChild(node,visit);}visit(ast);
const helperNames=['material','mesh','lathe','cyl','ring','blade','blades','bolts','pipe'];
const helpers=helperNames.map(name=>{if(!functions.has(name))throw new Error(`Upstream helper missing: ${name}`);return functions.get(name).getText(ast);}).join('\n');
const gasIf=functions.get('build').body.statements.find(ts.isIfStatement);
const block=gasIf.elseStatement.elseStatement;if(!ts.isBlock(block))throw new Error('Pinned gas-engine branch changed');
const body=block.getText(ast).slice(1,-1);
const hash=createHash('sha256').update(source).digest('hex');
const header=`// Derived from Mechanica, Copyright (c) 2026 PouyanJay, MIT.\n// Pin a1d52be81b5e9ea125df337a3b30039ff996edc8; engine-scene.tsx SHA-256 ${hash}.\n`;
const wrapper=`import * as T from '../../../../asset-pipeline/src/three.mjs';
import {getParts} from './engine-data.mjs';import {buildShaftOutput} from './mechanical-engines.mjs';
export function buildGasEngine(kind){
 if(!['turbojet','turboprop'].includes(kind))throw new Error('Unsupported deadline engine');
 const root=new T.Group(),groups={},materials=[],rotors=[],PARTS=getParts(kind),TAU=Math.PI*2;
 const fan=false,power=kind==='turboprop',clip=new T.Plane(new T.Vector3(0,-1,0),.15);let triangles=0,mechanism=null;
 for(const part of PARTS){const g=new T.Group();g.userData.id=part.id;root.add(g);groups[part.id]=g;}
 ${helpers}\n${body}
 const materialMap=new Map();let serial=0;
 root.traverse(o=>{if(!o.isMesh)return;let parent=o;while(parent&&!parent.userData.id)parent=parent.parent;
 const id=parent?.userData.id;if(!id)throw new Error('Unassigned engine component');
 o.userData.componentId=id;o.name='webxr.'+kind+'.'+id+'.piece'+serial++;
 const key=id+':'+o.material.uuid;if(!materialMap.has(key)){const m=o.material.clone();m.clippingPlanes=[];m.name='webxr.'+kind+'.'+id+'.material'+materialMap.size;materialMap.set(key,m);}o.material=materialMap.get(key);
 });root.updateWorldMatrix(true,true);
 return{root,groups,rotors,components:PARTS,materialMap,animateMechanism:t=>mechanism?.(t),dispose(){const geometries=new Set();root.traverse(o=>{if(o.isMesh)geometries.add(o.geometry);});for(const g of geometries)g.dispose();for(const m of new Set([...materials,...materialMap.values()]))m.dispose();}};
}`;
function compile(text){return ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;}
await mkdir(destination,{recursive:true});
await writeFile(new URL('gas.mjs',destination),header+compile(wrapper));
for(const name of ['engine-data','mechanical-engines']){
  const content=await readFile(new URL(`upstream/mechanica/lib/engine/${name}.ts`,root),'utf8');
  await writeFile(new URL(`${name}.mjs`,destination),header+compile(content).replaceAll("from 'three'","from '../../../../asset-pipeline/src/three.mjs'"));
}
console.log(`Extracted pinned turbojet/turboprop helpers to ${fileURLToPath(destination)}`);
