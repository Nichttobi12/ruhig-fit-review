import http from 'node:http';
import https from 'node:https';
/** Native Node transport avoids the large request-body stall in this server's fetch stack. */
export async function backendRequest(url:string,options:{method:string,headers:Record<string,string>,body?:Uint8Array,signal?:AbortSignal}):Promise<Response>{
 const target=new URL(url);if(!['http:','https:'].includes(target.protocol))throw Error('Unsupported backend transport');
 return new Promise((resolve,reject)=>{
  const body=options.body?Buffer.from(options.body):undefined;
  const req=(target.protocol==='https:'?https:http).request(target,{method:options.method,headers:{...options.headers,...(body?{'Content-Length':String(body.length)}:{})},signal:options.signal},res=>{
   const chunks:Buffer[]=[];let size=0;
   res.on('data',(chunk:Buffer)=>{size+=chunk.length;if(size>8*1024*1024){req.destroy(Error('Backend response too large'));return;}chunks.push(chunk);});
   res.on('error',reject);res.on('end',()=>{const status=res.statusCode||502;resolve(new Response(status===204||status===304?null:Buffer.concat(chunks),{status,headers:{'Content-Type':String(res.headers['content-type']||'application/json'),...(res.headers.etag?{ETag:String(res.headers.etag)}:{})}}));});
  });
  req.setTimeout(15000,()=>req.destroy(Error('Backend request timed out')));req.on('error',reject);req.end(body);
 });
}
