import test from 'node:test';import assert from 'node:assert/strict';
import {initial,item,type SetLog} from '../app/model.ts';
import {beginFreeTraining,addLiveExercise} from '../app/free-training.ts';
import {beginBlock,recordGuidedSet,confirmRest} from '../app/training-flow.ts';
import {recordQuickSets,unusualRest} from '../app/quick-set-entry.ts';
import {stateSchema} from '../app/validation.ts';
import {recommendations} from '../app/training-coach.ts';
const row=(weight=12,reps=10):Omit<SetLog,'id'|'time'>=>({weight,reps,negative:0,kind:'Arbeit',side:'Beide',rir:'',loadKind:'weight'});
test('Batch entry records only confirmed sets, opens the next free exercise and never invents pauses',()=>{
 const s=addLiveExercise(beginFreeTraining(1000),'curl');const n=recordQuickSets(s,s.items[0].id,[row(12,12),row(12,10),row(10,8)],true,600000);
 assert.equal(n.current,-1);assert.equal(n.restPending,undefined);assert.equal(n.timerEnd,0);assert.deepEqual(n.items[0].logs.map(l=>l.reps),[12,10,8]);assert.equal(new Set(n.items[0].logs.map(l=>l.id)).size,3);assert.ok(n.items[0].logs.every(l=>l.restSeconds===undefined));assert.equal(s.items[0].logs.length,0);assert.ok(stateSchema.safeParse({...initial(),active:n}).success);
});
test('Starting retrospective entry during a pending rest discards entry delay and preserves actual set data',()=>{
 let s=addLiveExercise(beginFreeTraining(1000),'curl');s=recordGuidedSet(s,{...row(),id:'first',time:2000},2000);const n=recordQuickSets(s,s.items[0].id,[row(12,9),row(12,8)],true,3600000);
 assert.equal(n.items[0].logs.length,3);assert.equal(n.items[0].logs[0].weight,12);assert.equal(n.items[0].logs[0].restSeconds,undefined);assert.equal(n.restPending,undefined);
});
test('Explicit pause values are retained but a suggested pause alone is not a measured rest',()=>{
 const s=addLiveExercise(beginFreeTraining(1000),'curl');const n=recordQuickSets(s,s.items[0].id,[{...row(),restSeconds:95},{...row(),plannedRestSeconds:90}],true,10000);
 assert.equal(n.items[0].logs[0].restSeconds,95);assert.equal(n.items[0].logs[1].restSeconds,undefined);assert.equal(n.items[0].logs[1].plannedRestSeconds,90);
});
test('A template continues to its next exercise and remains unchanged; staying explicitly plans another set',()=>{
 const p={id:'p',name:'Plan',items:[item('curl'),item('row')]},s=beginBlock(initial(),p,1000);
 const n=recordQuickSets(s,s.items[0].id,[row(),row()],true,5000);assert.equal(n.current,1);assert.equal(n.items[0].sets,2);assert.equal(p.items[0].sets,3);
 const keep=recordQuickSets(s,s.items[0].id,[row(),row(),row()],false,5000);assert.equal(keep.current,0);assert.equal(keep.items[0].sets,4);
});
test('Normal timed training remains available and unusually long pauses can be discarded',()=>{
 const s=recordGuidedSet(addLiveExercise(beginFreeTraining(1000),'curl'),{...row(),id:'set',time:2000},2000);
 assert.ok(s.restPending);assert.equal(unusualRest(s,60000),false);assert.equal(unusualRest(s,900000),true);
 assert.equal(confirmRest(s,97000).items[0].logs[0].restSeconds,95);
 const unknown=confirmRest(s,900000,null);assert.equal(unknown.items[0].logs[0].restSeconds,undefined);assert.equal(unknown.items[0].logs[0].restConfirmedAt,undefined);assert.equal(unknown.restPending,undefined);
});
test('Invalid rows and a changed current exercise cannot partially save; unknown rests do not trigger a weight increase',()=>{
 const s=addLiveExercise(beginFreeTraining(1000),'curl');assert.throws(()=>recordQuickSets(s,'other',[row()],true));assert.throws(()=>recordQuickSets(s,s.items[0].id,[row(),row(-1)],true));assert.equal(s.items[0].logs.length,0);
 const n=recordQuickSets(s,s.items[0].id,[row(12,12),row(12,12),row(12,12)],true);assert.notEqual(recommendations(initial(),n)[0].action,'increase');
});
