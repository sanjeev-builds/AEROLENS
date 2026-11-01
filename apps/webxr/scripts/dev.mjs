import { build } from './build.mjs';
import { startServer } from './serve.mjs';
import { mkdir,writeFile } from 'node:fs/promises';
await build();const server=await startServer();
const state=new URL('../../../.local/webxr-server.json',import.meta.url);await mkdir(new URL('./',state),{recursive:true});
await writeFile(state,JSON.stringify({pid:process.pid,port:server.address().port,startedAt:new Date().toISOString(),cwd:process.cwd()}));
console.log(`AeroLens WebXR ready: http://localhost:${server.address().port}/`);
console.log('Loopback only. Quest: USB reverse/DevTools forwarding; see docs/WEBXR_DEADLINE.md. No external publication.');
