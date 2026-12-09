import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandlers} from '../supabase/functions/fitwars-api/handlers.js';
const initial=()=>({schema:1,plans:[],next:0,history:[],active:null,profile:{goal:'Allgemeine Fitness',days:3,place:'Studio',coach:'Ausgewogen'},theme:'light',custom:[]});
test('The deployed API contract stores and returns week settings without modifying a user’s existing plans',async()=>{
 let stored=null;const DB={prepare(){let args=[];return {bind(...values){args=values;return this;},async first(){return stored?{data:stored,revision:1}:null;},async run(){stored=args[1];return {meta:{changes:1}};}};}};
 const handlers=createHandlers({DB},{id:'fixture-user'}),data={...initial(),weekPlanning:{goal:3,slots:[{id:'day-1',weekday:1,kind:'strength',planId:'future-plan'}]}};
 const put=await handlers.state.PUT(new Request('https://test.local/state',{method:'PUT',body:JSON.stringify({revision:0,data})}));assert.equal(put.status,200);
 const read=await handlers.state.GET(new Request('https://test.local/state'));const result=await read.json();assert.deepEqual(result.data.weekPlanning,data.weekPlanning);assert.deepEqual(result.data.plans,[]);assert.equal(result.data.profile.days,3);
 const invalid=await handlers.state.PUT(new Request('https://test.local/state',{method:'PUT',body:JSON.stringify({revision:1,data:{...data,weekPlanning:{goal:99,slots:[]}}})}));assert.equal(invalid.status,400);assert.equal(JSON.parse(stored).weekPlanning.goal,3);
});
