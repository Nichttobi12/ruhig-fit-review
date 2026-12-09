import test from 'node:test';import assert from 'node:assert/strict';
import {initial,item,type WorkItem,type Session} from '../app/model.ts';
import {quickEntryDrafts,editQuickDraft} from '../app/quick-entry-drafts.ts';
const log=(weight:number,reps:number)=>({id:crypto.randomUUID(),weight,reps,negative:0,kind:'Arbeit',side:'Beide',rir:'',time:1000});
const work=():WorkItem=>({...item('curl'),weight:60,sets:3,min:8,max:12,logs:[],status:'pending'});
function history(i:WorkItem):Session{return {id:'old',planId:'',name:'Old',start:1,end:2,items:[i],current:-1,timerEnd:0,timerLeft:0,paused:false,note:''};}
test('Each set recalls its own historical weight and repetitions instead of copying one shared value',()=>{
 const s=initial(),i=work(),old={...work(),logs:[log(60,12),log(65,10),log(55,8)]};s.history=[history(old)];
 assert.deepEqual(quickEntryDrafts(s,i).map(r=>[r.weight,r.reps]),[['60','12'],['65','10'],['55','8']]);
});
test('Coach repetition goals and individual template loads retain the same per-set planning as live training',()=>{
 const s=initial(),i={...work(),usePlannedWeight:true,targetReps:11},old={...work(),logs:[log(60,12),log(60,10),log(60,10)]};s.history=[history(old)];
 assert.deepEqual(quickEntryDrafts(s,i).map(r=>r.reps),['12','11','10']);
 i.setTargets=[{weight:60,min:8,max:12,rest:90},{weight:55,min:9,max:9,rest:90},{weight:50,min:8,max:12,rest:90}];
 assert.deepEqual(quickEntryDrafts(s,i).map(r=>[r.weight,r.reps]),[['60','12'],['55','9'],['50','10']]);
});
test('An actual 60 kg × 8 edit fills following untouched fields without overwriting later manual changes',()=>{
 let r=quickEntryDrafts(initial(),work());r=editQuickDraft(r,0,'weight','60','weight');r=editQuickDraft(r,0,'reps','8');
 assert.deepEqual(r.map(x=>[x.weight,x.reps]),[['60','8'],['60','8'],['60','8']]);
 r=editQuickDraft(r,1,'weight','65','weight');assert.deepEqual(r.map(x=>x.weight),['60','65','65']);
 r=editQuickDraft(r,0,'weight','55','weight');assert.deepEqual(r.map(x=>x.weight),['55','65','65']);
});
test('Explicit different template weights form a boundary for automatic propagation',()=>{
 const i={...work(),setTargets:[{weight:60,min:8,max:12,rest:90},{weight:50,min:8,max:12,rest:90},{weight:40,min:8,max:12,rest:90}]};
 const r=editQuickDraft(quickEntryDrafts(initial(),i),0,'weight','65','weight');assert.deepEqual(r.map(x=>x.weight),['65','50','40']);
});
test('The current live draft and last confirmed set remain available when switching or continuing',()=>{
 const i=work();let r=quickEntryDrafts(initial(),i,'Beide',{weight:70,reps:11});assert.deepEqual([r[0].weight,r[0].reps],['70','11']);
 i.logs=[log(60,8)];r=quickEntryDrafts(initial(),i);assert.equal(r.length,2);assert.deepEqual(r.map(x=>[x.weight,x.reps]),[['60','8'],['60','8']]);
 i.loadKind='bodyweight';r=quickEntryDrafts(initial(),i);assert.equal(r[0].weight,'0');assert.equal(r[0].loadKind,'bodyweight');
});
