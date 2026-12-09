import test from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';
import {backendRequest} from '../lib/backend-request.ts';
test('Large UTF-8 training payload arrives intact with exact byte length and real status is forwarded',async()=>{
 const payload=JSON.stringify({note:'Übung mit größerem Gewicht 🏋️'.repeat(12000)}),bytes=Buffer.from(payload);let seen=false;
 const server=http.createServer((req,res)=>{const chunks:Buffer[]=[];req.on('data',b=>chunks.push(b));req.on('end',()=>{assert.equal(req.method,'PUT');assert.equal(req.headers.authorization,'Bearer test-only');assert.equal(Number(req.headers['content-length']),bytes.length);assert.deepEqual(Buffer.concat(chunks),bytes);seen=true;res.writeHead(409,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Konflikt'}));});});
 await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));const address=server.address() as {port:number};try{const response=await backendRequest(`http://127.0.0.1:${address.port}/state`,{method:'PUT',headers:{Authorization:'Bearer test-only','Content-Type':'application/json'},body:bytes});assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'Konflikt'});assert.ok(seen);}finally{await new Promise<void>(r=>server.close(()=>r()));}
});
test('Empty responses and aborted requests are handled without pretending a save succeeded',async()=>{
 const server=http.createServer((req,res)=>{res.writeHead(204);res.end();});await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));const address=server.address() as {port:number},url=`http://127.0.0.1:${address.port}`;try{const r=await backendRequest(url,{method:'DELETE',headers:{}});assert.equal(r.status,204);assert.equal(await r.text(),'');const c=new AbortController();c.abort();await assert.rejects(backendRequest(url,{method:'PUT',headers:{},body:Buffer.from('{}'),signal:c.signal}));}finally{await new Promise<void>(r=>server.close(()=>r()));}
});
