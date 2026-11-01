import { createServer } from 'node:http';
import { readFile,realpath,stat,mkdir,writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { resolve,sep,extname } from 'node:path';
import { fileURLToPath } from 'node:url';
export const publicRoot=fileURLToPath(new URL('../dist/',import.meta.url));
export const measurementRoot=fileURLToPath(new URL('../../../.local/webxr-measurements/',import.meta.url));
// Five minutes of bounded operating + frame telemetry exceeds the old 256 KiB
// inspection-only limit. Keep both the byte and sample ceilings explicit.
export const measurementByteLimit=1024*1024;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.LICENSE':'text/plain'};
export function startServer({port=5173,host='127.0.0.1',directory=publicRoot}={}){
  const base=resolve(directory);
  const server=createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,'http://localhost');
      if(url.pathname==='/api/measurements'&&req.method==='POST'){
        const origin=req.headers.origin,port=server.address().port;
        if(origin&&!['http://localhost:'+port,'http://127.0.0.1:'+port].includes(origin)){res.writeHead(403);res.end();return;}
        let text='';for await(const chunk of req){text+=chunk;if(Buffer.byteLength(text)>measurementByteLimit){res.writeHead(413);res.end();return;}}
        const report=JSON.parse(text);
        if(report.kind!=='aerolens.webxr.measurement.v1'||!Array.isArray(report.samples)||report.samples.length>300){res.writeHead(400);res.end();return;}
        const file=`${new Date().toISOString().replaceAll(':','-')}-${randomUUID().slice(0,8)}.json`;
        await mkdir(measurementRoot,{recursive:true});await writeFile(resolve(measurementRoot,file),JSON.stringify({...report,receivedAt:new Date().toISOString()},null,2)+'\n');
        res.writeHead(201,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({file:'.local/webxr-measurements/'+file}));return;
      }
      if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      const file=resolve(base,'.'+(pathname==='/'?'/index.html':pathname));
      if(!file.startsWith(base+sep)){res.writeHead(403);res.end();return;}
      const actual=await realpath(file);if(!actual.startsWith(base+sep)||!(await stat(actual)).isFile()){res.writeHead(403);res.end();return;}
      const content=await readFile(actual);
      res.writeHead(200,{'Content-Type':types[extname(actual)]??'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Permissions-Policy':'xr-spatial-tracking=(self)'});
      res.end(req.method==='HEAD'?undefined:content);
    }catch(error){res.writeHead(error.code==='ENOENT'?404:400);res.end('Not available');}
  });
  return new Promise((resolvePromise,reject)=>{server.once('error',reject);server.listen(port,host,()=>resolvePromise(server));});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const server=await startServer();console.log(`AeroLens local preview: http://localhost:${server.address().port}/ (loopback only)`);
}
