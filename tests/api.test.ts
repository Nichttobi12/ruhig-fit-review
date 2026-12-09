import {initial} from '../app/model.ts';
import assert from 'node:assert/strict';
const base='http://localhost:8787/api/state';
const headers=(id:string)=>({'oai-authenticated-user-id':id,'oai-authenticated-user-email':`${id}@test.invalid`,'Content-Type':'application/json'});
const a=`test-${crypto.randomUUID()}`,b=`test-${crypto.randomUUID()}`;
const unauth=await fetch(base);assert.equal(unauth.status,401);
const data=initial();const put=()=>fetch(base,{method:'PUT',headers:headers(a),body:JSON.stringify({revision:0,data})});
assert.equal((await put()).status,200);assert.equal((await put()).status,409);
const got=await fetch(base,{headers:headers(a)});assert.deepEqual((await got.json() as any).data,data);
const other=await fetch(base,{headers:headers(b)});assert.equal((await other.json() as any).data,null);
const invalid=await fetch(base,{method:'PUT',headers:headers(a),body:JSON.stringify({revision:1,data:{schema:1,plans:[],history:[]}})});assert.equal(invalid.status,400);
// Only disposable generated test accounts in the local preview database.
assert.equal((await fetch(base,{method:'DELETE',headers:headers(a)})).status,200);
assert.equal((await fetch(base,{method:'PUT',headers:headers(a),body:JSON.stringify({revision:1,data})})).status,409);
console.log('API checks passed: auth, user isolation, stale revisions, validation and deleted-account conflicts.');
