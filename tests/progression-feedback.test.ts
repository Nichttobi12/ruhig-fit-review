import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,item,uid,library,type Session} from '../app/model.ts';
import {beginBlock,recommendations,prepareNextTraining} from '../app/training-flow.ts';
import {coachedPlan,coachLiveItem} from '../app/training-coach.ts';
import {nextRepTargets} from '../app/progression-targets.ts';
import {draftSetValues} from '../app/quick-training.ts';
import {progressionFeedback,liveProgressGoal} from '../app/progression-feedback.ts';
import {replaceCompletedTraining} from '../app/training-editing.ts';
function fixture(reps=[10,10,10]){
 const state=initial();state.plans=[{id:'p',name:'Mein Training',items:[{...item('curl'),weight:12,rest:120}]}];
 const make=(start:number):Session=>{const s=beginBlock(state,state.plans[0],start);s.end=start+600000;s.items[0].logs=reps.map((reps,n)=>({id:uid(),weight:12,reps,negative:0,kind:'Arbeit',side:'Beide',rir:'2',time:start+n*150000,restSeconds:120,plannedRestSeconds:120}));return s;};
 const a=make(1000000),b=make(2000000);state.history=[a,b];return {state,a,b};
}
test('Small repetition progress changes just one weakest set and never creates actual logs',()=>{
 const {state,b}=fixture([11,10,9]),r=recommendations(state,b)[0];assert.equal(r.targetReps,10);
 const plan=coachedPlan(state,state.plans[0]),session=beginBlock(state,plan,3000000),i=session.items[0];
 assert.deepEqual(nextRepTargets(i,b.items[0].logs),[11,10,10]);
 assert.equal(draftSetValues(state,i).reps,11);
 i.logs=[{...b.items[0].logs[0],id:uid()}];assert.equal(draftSetValues(state,i).reps,10);
 i.logs.push({...b.items[0].logs[1],id:uid()});assert.equal(draftSetValues(state,i).reps,10);assert.equal(i.logs.length,2);
 assert.equal(liveProgressGoal(state,session,i).goal,10);
});
test('Increased loads restart at lower rep range and preserve personal set ranges',()=>{
 const {state,b}=fixture([12,12,12]),plan=coachedPlan(state,state.plans[0]),i=beginBlock(state,plan,3000000).items[0];
 assert.equal(i.weight,14);assert.deepEqual(nextRepTargets(i,b.items[0].logs),[8,8,8]);assert.equal(draftSetValues(state,i).reps,8);
 i.setTargets=[{min:6,max:8,rest:120,weight:14},{min:10,max:12,rest:90,weight:10}];i.logs=[{...b.items[0].logs[0],id:uid()}];assert.equal(draftSetValues(state,i).reps,10);
 const own={...item('curl'),min:15,max:20};assert.equal(coachLiveItem(state,own).weight,0);assert.equal(coachLiveItem(state,own).min,15);
});
test('Only pauses between work sets determine progression; the final exercise pause does not',()=>{
 const {state,b}=fixture([12,12,12]);delete b.items[0].logs[2].restSeconds;
 assert.equal(recommendations(state,b)[0].canApply,true);assert.equal(recommendations(state,b)[0].weight,14);
 b.items[0].logs[2].restSeconds=1;assert.equal(recommendations(state,b)[0].weight,14);
 delete b.items[0].logs[0].restSeconds;assert.equal(recommendations(state,b)[0].canApply,false);
 const entry=progressionFeedback(state,b).entries[0];assert.match(entry.reason,/Satzpausen fehlen/);assert.equal(entry.automatic,false);
});
test('Feedback measures exact reps only at matched weights, devices, sides and set counts',()=>{
 const {state,a,b}=fixture([10,10,10]);b.items[0].logs[2].reps=11;
 let report=progressionFeedback(state,b);assert.equal(report.entries[0].delta,1);assert.equal(report.improved,1);assert.equal(report.inTarget,3);
 b.items[0].logs[0].weight=14;report=progressionFeedback(state,b);assert.equal(report.entries[0].delta,undefined);assert.equal(report.improved,0);
 b.items[0].machine='anderes Gerät';assert.equal(progressionFeedback(state,b).first,1);
 b.items[0].machine=a.items[0].machine;b.items[0].logs.forEach(l=>{l.weight=12;l.side='Links'});assert.equal(progressionFeedback(state,b).improved,0);
 b.items[0].logs.pop();assert.equal(progressionFeedback(state,b).improved,0);
});
test('Warmup, mixed sides, EGYM and deliberate lighter training cannot create fake progress',()=>{
 const {state,b}=fixture([10,10,10]);b.items[0].logs.push({...b.items[0].logs[0],kind:'Aufwärmen',weight:100,reps:30});assert.equal(progressionFeedback(state,b).sets,3);
 b.lighterTraining=true;b.items[0].logs[0].reps=15;assert.equal(progressionFeedback(state,b).improved,0);assert.equal(progressionFeedback(state,b).entries[0].automatic,false);
 b.lighterTraining=false;const egym=library.find(e=>e.equipment==='EGYM')!.id;state.history[0].items[0].exerciseId=egym;b.items[0].exerciseId=egym;b.items[0].logs.forEach(l=>l.weight=50);assert.equal(progressionFeedback(state,b).improved,0);assert.equal(progressionFeedback(state,b).entries[0].automatic,false);
});
test('Stalled repetitions and historical recommendations are explained without changing actual data',()=>{
 const {state,a,b}=fixture();const third=structuredClone(b);third.id=uid();third.start=3000000;third.end=3600000;third.items[0].id=uid();state.history.push(third);
 const snapshot=JSON.stringify(state),entry=progressionFeedback(state,third).entries[0];assert.equal(entry.plateau,true);assert.equal(progressionFeedback(state,a).entries[0].historical,true);assert.equal(JSON.stringify(state),snapshot);
});
test('Reported fatigue retracts a prepared increase, preserves actual logs and personal overrides',()=>{
 const {state,b}=fixture([12,12,12]);const prepared=prepareNextTraining(state,b);assert.equal(prepared.plans[0].items[0].weight,14);
 const next=replaceCompletedTraining(prepared,{...b,feeling:'Erschöpft'});assert.equal(next.plans[0].items[0].weight,12);assert.equal(next.history.at(-1)!.items[0].logs[0].weight,12);
 prepared.plans[0].items[0].weight=9;assert.equal(replaceCompletedTraining(prepared,{...b,feeling:'Schwer'}).plans[0].items[0].weight,9);
});
test('Rep progression follows current achievements, and one confirmed comfortable workout can suggest a small step',()=>{
 const {state,b}=fixture([9,9,9]);b.items[0].logs.forEach(l=>l.reps=10);
 assert.equal(recommendations(state,b)[0].targetReps,11);
 state.history=[b];assert.equal(recommendations(state,b)[0].targetReps,11);
 b.items[0].logs.forEach(l=>l.rir='');assert.equal(recommendations(state,b)[0].targetReps,undefined);
 b.feeling='Gut';assert.equal(recommendations(state,b)[0].targetReps,11);
 b.feeling='Schwer';assert.equal(recommendations(state,b)[0].targetReps,undefined);
});

test('Assistance weight is never interpreted as a load increase by the coach',()=>{
 const {state,b}=fixture([12,12,12]);state.history.forEach(s=>s.items[0].exerciseId='extra-assisted-dip-machine');state.plans[0].items[0].exerciseId='extra-assisted-dip-machine';
 assert.equal(recommendations(state,b)[0].canApply,false);assert.equal(coachedPlan(state,state.plans[0]).items[0].weight,12);
});

test('Load comparisons describe unchanged repetitions accurately',()=>{
 const {state,b}=fixture();b.items[0].logs.forEach(l=>l.weight=14);
 assert.match(progressionFeedback(state,b).entries[0].comparison,/gleiche Wiederholungen/);
 b.items[0].logs[0].reps=8;assert.match(progressionFeedback(state,b).entries[0].comparison,/andere Wiederholungen/);
});
