// Destruction is driven exclusively by service-owned jobs created after an admin decision.
export const permanentIds=new Set(['c8f675e4-273c-4aa6-ac84-789233213017','5b0fda3c-fca8-4b13-b230-00314766b7a5','242acbe1-12bb-4f06-b5bb-378ab5cd97b9']);
export async function requestBudget(admin:any,key:string,max=120,seconds=60){const r=await admin.rpc('sf_request_budget',{budget_key:key,max_hits:max,window_seconds:seconds});return !r.error&&r.data===true}
export async function boundedBody(req:Request,limit:number){if(Number(req.headers.get('content-length'))>limit)throw Error('size');const reader=req.body?.getReader();if(!reader)return new Uint8Array();let size=0;const chunks:Uint8Array[]=[];try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw Error('size')}chunks.push(value)}}finally{reader.releaseLock()}const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}return bytes}
async function removeFiles(store:any,folder:string,budget:{left:number}){
 while(budget.left-->0){const {data,error}=await store.list(folder,{limit:100,offset:0});if(error)throw Error('storage');if(!data?.length)return;for(const file of data.filter((f:any)=>!f.id))await removeFiles(store,folder+'/'+file.name,budget);const keys=data.filter((f:any)=>f.id).map((f:any)=>folder+'/'+f.name);if(keys.length){const removed=await store.remove(keys);if(removed.error)throw Error('storage')}}throw Error('retry');
}
export async function runBetaCleanup(admin:any){
 if(!await requestBudget(admin,'beta-cleanup',1,15))return;
 await admin.rpc('sf_beta_sweep');
 await admin.rpc('sf_beta_expire_confirmations');
 for(let i=0;i<3;i++){
  const claimed=await admin.rpc('sf_beta_cleanup_claim');if(claimed.error)throw Error('cleanup');if(!claimed.data)return;
  const {user_id:id,lease_token:lease}=claimed.data;
  if(permanentIds.has(id))throw Error('protected');
  const profile=await admin.from('sf_profiles').select('membership_kind').eq('user_id',id).maybeSingle();if(profile.error||profile.data?.membership_kind==='permanent')throw Error('protected');
  try{
   await removeFiles(admin.storage.from('fitwars-media'),id,{left:30});
   const purge=await admin.rpc('sf_beta_purge_data',{member_id:id,job_token:lease});if(purge.error||purge.data!==true)throw Error('purge');
   const deleted=await admin.auth.admin.deleteUser(id);if(deleted.error&&deleted.error.status!==404&&deleted.error.code!=='user_not_found')throw Error('auth');
   const done=await admin.rpc('sf_beta_cleanup_done',{member_id:id,job_token:lease});if(done.error||done.data!==true)throw Error('retry');
  }catch{/* The lease expires; cron retries the durable job. Never claim success for incomplete deletion. */}
 }
}
