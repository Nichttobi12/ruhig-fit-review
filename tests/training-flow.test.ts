import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,item,type SetLog} from '../app/model.ts';
import {createBlocks,beginBlock,recordGuidedSet,confirmRest,actualRest,toggleTrainingPause,recommendations,applyRecommendations} from '../app/training-flow.ts';
import {stateSchema} from '../app/validation.ts';
const log=(reps=10):SetLog=>({id:crypto.randomUUID(),weight:50,reps,kind:'Arbeit',side:'Beide',negative:0,rir:'2',time:1000});
function block(){const s=createBlocks(initial(),3);s.plans[0].items=[{...item('lat'),sets:2,weight:50,usePlannedWeight:true,rest:90},{...item('row'),sets:1,weight:30,rest:60}];return s;}
test('Choosing three creates exactly three empty user blocks',()=>{const s=createBlocks(initial(),3);assert.equal(s.plans.length,3);assert.ok(s.plans.every(p=>p.items.length===0));assert.equal(s.setupVersion,2);assert.equal(s.profile.days,3);assert.ok(stateSchema.safeParse(s).success)});
test('Reconfiguration archives old plans and active sets, preserves history',()=>{const s=block();s.active=recordGuidedSet(beginBlock(s,s.plans[0],0),log(),1000);const ids=s.active.items[0].logs.map(l=>l.id);const next=createBlocks(s,2);assert.equal(next.plans.length,2);assert.equal(next.active,null);assert.deepEqual(next.archivedPlans![0].active!.items[0].logs.map(l=>l.id),ids)});
test('Starting uses configured weight or last comparable suggestion',()=>{const s=block();assert.equal(beginBlock(s,s.plans[0]).items[0].weight,50);assert.throws(()=>beginBlock(s,s.plans[1]));});
test('Set confirmation opens rest, cannot record another set before rest confirmation',()=>{const s=block(),started=beginBlock(s,s.plans[0],0),a=recordGuidedSet(started,log(),1000);assert.equal(a.current,0);assert.ok(a.restPending);assert.equal(a.timerEnd,91000);assert.equal(recordGuidedSet(a,log(),2000).items[0].logs.length,1);assert.ok(stateSchema.safeParse({...s,active:a}).success)});
test('Confirmed actual rest saved; automatically next set then next exercise then completion',()=>{const s=block();let a=recordGuidedSet(beginBlock(s,s.plans[0],0),log(),1000);a=confirmRest(a,96000);assert.equal(a.items[0].logs[0].restSeconds,95);assert.equal(a.items[0].logs[0].plannedRestSeconds,90);assert.equal(a.current,0);assert.equal(a.restPending,undefined);a=recordGuidedSet(a,log(),100000);a=confirmRest(a,190000);assert.equal(a.current,1);assert.equal(a.items[0].status,'done');a=recordGuidedSet(a,log(),200000);a=confirmRest(a,260000);assert.equal(a.current,-1);assert.equal(a.items[1].status,'done');});
test('Pause clock excludes explicit interruption but survives background time',()=>{const s=block();let a=recordGuidedSet(beginBlock(s,s.plans[0],0),log(),1000);assert.equal(actualRest(a,31000),30);a=toggleTrainingPause(a,31000);assert.equal(actualRest(a,131000),30);a=toggleTrainingPause(a,131000);assert.equal(actualRest(a,151000),50);assert.equal(confirmRest(a,151000).items[0].logs[0].restSeconds,50)});
test('Corrected pause is stored as confirmed actual data',()=>{const s=block(),a=recordGuidedSet(beginBlock(s,s.plans[0]),log(),1000);assert.equal(confirmRest(a,61000,75).items[0].logs[0].restSeconds,75)});
test('Too-short rest prevents load increase even at upper repetition limit',()=>{const s=block();const a=beginBlock(s,s.plans[0]);a.items[0].logs=[{...log(12),restSeconds:30},{...log(12),restSeconds:30}];const b=structuredClone(a);b.id=crypto.randomUUID();s.history=[a,b];const r=recommendations(s,b)[0];assert.equal(r.weight,50);assert.match(r.reason,/kürzer/)});
test('Two successful comparable sessions allow explicit applied load proposal',()=>{const s=block();const a=beginBlock(s,s.plans[0]);a.items[0].logs=[{...log(12),restSeconds:90},{...log(12),restSeconds:90}];const b=structuredClone(a);b.id=crypto.randomUUID();s.history=[a,b];const r=recommendations(s,b)[0];assert.equal(r.weight,52.5);const next=applyRecommendations(s,b,[r]);assert.equal(s.plans[0].items[0].weight,50);assert.equal(next.plans[0].items[0].weight,52.5);assert.equal(beginBlock(next,next.plans[0]).items[0].weight,52.5)});
test('Mixed working weights never create a blanket coach adjustment',()=>{const s=block();const a=beginBlock(s,s.plans[0]);a.items[0].logs=[{...log(12),restSeconds:90},{...log(12),weight:55,restSeconds:90}];s.history=[a];const r=recommendations(s,a)[0];assert.equal(r.canApply,false);assert.match(r.reason,/unterschiedliche Lasten/)});
test('A load already increased by the user needs confirmation at that load',()=>{const s=block();const a=beginBlock(s,s.plans[0]);a.items[0].logs=[{...log(12),restSeconds:90},{...log(12),restSeconds:90}];const b=structuredClone(a);b.id=crypto.randomUUID();b.items[0].logs=b.items[0].logs.map(l=>({...l,weight:55}));s.history=[a,b];assert.equal(recommendations(s,b)[0].weight,55)});

import {beginFreeTraining,addLiveExercise,shouldFinishAutomatically,templateFromTraining} from '../app/free-training.ts';
test('Free training starts empty, keeps plans intact and resumes with another live exercise after last rest',()=>{
 const state=createBlocks(initial(),3),plans=structuredClone(state.plans);
 let session=beginFreeTraining(1000);
 assert.equal(session.planId,'');assert.equal(session.current,-1);assert.equal(session.items.length,0);
 session=addLiveExercise(session,'lat');assert.equal(session.items[0].sets,3);
 for(let n=0;n<3;n++)session=confirmRest(recordGuidedSet(session,log(),2000+n*100000),92000+n*100000);
 assert.equal(session.current,-1);assert.equal(shouldFinishAutomatically(session),false);
 assert.equal(session.items[0].logs[0].restSeconds,90);
 session=addLiveExercise(session,'row');assert.equal(session.current,1);assert.equal(session.items[0].logs.length,3);
 assert.ok(stateSchema.safeParse({...state,active:session}).success);
 assert.deepEqual(state.plans,plans);
});
test('Adding an exercise during a running rest preserves pending timer and current set',()=>{
 let session=addLiveExercise(beginFreeTraining(0),'lat');
 session=recordGuidedSet(session,log(),1000);const pending=structuredClone(session.restPending);
 session=addLiveExercise(session,'row');assert.deepEqual(session.restPending,pending);assert.equal(session.current,0);
 session=confirmRest(session,91000);assert.equal(session.current,0);assert.equal(session.items[0].logs[0].restSeconds,90);
});
test('Saved template reflects actual varying working sets, ignores warmups and untouched exercises, keeps history independent',()=>{
 let session=addLiveExercise(beginFreeTraining(0),'lat');session=addLiveExercise(session,'row');
 session.items[0].logs=[{...log(),kind:'Aufwärmen',weight:10},{...log(12),weight:40,restSeconds:75},{...log(8),weight:45,restSeconds:100}];
 session.end=100000;const before=structuredClone(session),plan=templateFromTraining(session,'  Rücken frei  ');
 assert.equal(plan.name,'Rücken frei');assert.equal(plan.items.length,1);assert.equal(plan.items[0].sets,2);
 assert.deepEqual(plan.items[0].setTargets,[{min:12,max:12,weight:40,rest:75},{min:8,max:8,weight:45,rest:100}]);
 assert.equal('logs' in plan.items[0],false);assert.notEqual(plan.items[0].id,session.items[0].id);
 const state={...createBlocks(initial(),1),plans:[plan],history:[session]};assert.ok(stateSchema.safeParse(state).success);
 const next=beginBlock(state,plan);assert.equal(next.items[0].weight,40);assert.equal(next.items[0].logs.length,0);
 plan.items[0].setTargets![0].weight=99;assert.deepEqual(session,before);
});
test('Template training still finishes automatically when all planned exercises are done',()=>{const s=block(),session=beginBlock(s,s.plans[0]);session.current=-1;assert.equal(shouldFinishAutomatically(session),true)});

import {manualTraining,localDateTime} from '../app/manual-training.ts';
import {publicTraining} from '../app/social-workouts.ts';
test('Retrospective training preserves chosen historical date, duration, actual sets and unknown rests',()=>{
 const now=Date.now(),start=localDateTime(now-86400000),session=manualTraining({name:'Gestern Rücken',start,minutes:'45',exercises:[{id:'draft',exerciseId:'lat',sets:[{weight:'40',reps:'12',rest:''},{weight:'42.5',reps:'10',rest:'90'}]}]},now);
 assert.equal(session.source,'manual');assert.equal(session.start,Date.parse(start));assert.equal(session.end!-session.start,45*60000);assert.equal(session.items[0].logs[0].restSeconds,undefined);assert.equal(session.items[0].logs[1].restSeconds,90);
 assert.ok(stateSchema.safeParse({...initial(),history:[session]}).success);assert.equal(templateFromTraining(session,'Später').items[0].setTargets![1].weight,42.5);
});
test('Retrospective entry rejects future endings, invalid loads and missing reps',()=>{
 const now=Date.now(),draft={name:'Test',start:localDateTime(now-3600000),minutes:'30',exercises:[{id:'d',exerciseId:'lat',sets:[{weight:'40',reps:'10',rest:''}]}]};
 assert.throws(()=>manualTraining({...draft,start:localDateTime(now+86400000)},now));assert.throws(()=>manualTraining({...draft,minutes:'120'},now));
 assert.throws(()=>manualTraining({...draft,exercises:[{id:'d',exerciseId:'lat',sets:[{weight:'-5',reps:'10',rest:''}]}]},now));
 assert.throws(()=>manualTraining({...draft,exercises:[{id:'d',exerciseId:'lat',sets:[{weight:'40',reps:'',rest:''}]}]},now));
});
test('Friend workout projection includes training while excluding private notes, photos, body data and active sessions',()=>{
 const state=initial(),session=manualTraining({name:'Training',start:localDateTime(Date.now()-86400000),minutes:'30',exercises:[{id:'d',exerciseId:'lat',sets:[{weight:'40',reps:'10',rest:'75'}]}]});
 session.note='PRIVATE_SESSION';session.items[0].note='PRIVATE_MACHINE';session.items[0].photo='PRIVATE_PHOTO';session.items[0].machine='PRIVATE_SETTING';state.profile.goal='PRIVATE_GOAL';state.active=structuredClone(session);state.history=[session];
 const shared=publicTraining(session,state),text=JSON.stringify(shared);assert.equal(shared.exercises[0].sets[0].weight,40);assert.equal(shared.exercises[0].sets[0].restSeconds,75);assert.equal(shared.source,'manual');assert.equal(text.includes('PRIVATE_'),false);assert.equal('active' in shared,false);
});

import {coachedPlan,coachLiveItem,previousComparable,suggestedRest} from '../app/training-coach.ts';
function coachWorkout(reps:number[],weight=12,rest=90){const s=createBlocks(initial(),1);s.plans[0].items=[{...item('curl'),sets:reps.length,min:8,max:12,weight,usePlannedWeight:true,rest}];const a=beginBlock(s,s.plans[0],10000);a.end=20000;a.items[0].logs=reps.map(r=>({...log(r),weight,restSeconds:rest,plannedRestSeconds:rest}));s.history=[a];return {s,a};}
test('Before second workout, repeated upper reps and reserve select 14 instead of 12 kg; briefing and start agree',()=>{const {s,a}=coachWorkout([12,12,12]);const rec=recommendations(s,a)[0];assert.equal(rec.weight,14);assert.equal(rec.action,'increase');const prepared=coachedPlan(s,s.plans[0]);assert.equal(prepared.items[0].weight,14);assert.equal(beginBlock(s,prepared).items[0].weight,14);assert.equal(coachedPlan({...s,plans:[prepared]},prepared).items[0].weight,14);assert.equal(s.plans[0].items[0].weight,12);});
test('Two upper-range sets without reserve data need repeated evidence',()=>{const {s,a}=coachWorkout([12,12]);a.items[0].logs.forEach(l=>l.rir='');assert.equal(recommendations(s,a)[0].weight,12);const b=structuredClone(a);b.id=crypto.randomUUID();b.start=30000;s.history.push(b);assert.equal(recommendations(s,b)[0].weight,14)});
test('First-set shortfall reduces dumbbell load from 12 to 10; middle-range reps preserve load',()=>{const {s,a}=coachWorkout([6,6,6]);assert.equal(recommendations(s,a)[0].weight,10);assert.equal(coachedPlan(s,s.plans[0]).items[0].weight,10);const b=coachWorkout([10,9,8]);assert.equal(recommendations(b.s,b.a)[0].weight,12);assert.equal(recommendations(b.s,b.a)[0].action,'keep')});
test('Later repetition drop with short rest extends pause, preserves load and applies the new timer next time',()=>{const {s,a}=coachWorkout([12,9,6]);a.items[0].logs[0].restSeconds=30;const r=recommendations(s,a)[0];assert.equal(r.weight,12);assert.equal(r.rest,120);assert.equal(r.action,'rest');const prepared=coachedPlan(s,s.plans[0]);const next=recordGuidedSet(beginBlock(s,prepared,40000),log(),50000);assert.equal(next.restPending!.plannedSeconds,120);assert.equal(next.timerEnd,170000);});
test('Unknown rest, mixed loads and duplicate exercise blocks cannot auto-adjust targets',()=>{const {s,a}=coachWorkout([12,12]);delete a.items[0].logs[0].restSeconds;assert.equal(recommendations(s,a)[0].canApply,false);assert.equal(coachedPlan(s,s.plans[0]).items[0].weight,12);const b=coachWorkout([12,12]);b.a.items[0].logs[1].weight=14;assert.equal(recommendations(b.s,b.a)[0].canApply,false);b.a.items[0].logs[1].weight=12;b.a.items.push({...structuredClone(b.a.items[0]),id:'duplicate'});assert.equal(recommendations(b.s,b.a)[0].canApply,false);});
test('Historical review never compares to a later session or another device',()=>{const {s,a}=coachWorkout([10,10]);const later=structuredClone(a);later.id='later';later.start=30000;s.history.push(later);assert.equal(previousComparable(s,a,a.items[0]),undefined);later.items[0].machine='other';assert.equal(previousComparable(s,later,later.items[0]),undefined);});
test('Rest suggestions distinguish compound movement, never shorten an already longer rest',()=>{assert.equal(suggestedRest(item('lat')),120);assert.equal(suggestedRest(item('curl')),90);const {s,a}=coachWorkout([12,6],12,600);a.items[0].logs[0].restSeconds=60;assert.equal(recommendations(s,a)[0].rest,600)});

test('Two maximal-effort workouts do not automatically raise load',()=>{const {s,a}=coachWorkout([12,12]);a.items[0].logs.forEach(l=>l.rir='0');const b=structuredClone(a);b.id=crypto.randomUUID();b.start=30000;s.history.push(b);assert.equal(recommendations(s,b)[0].weight,12);a.items[0].logs.forEach(l=>{l.rir='2';l.rpe=10});b.items[0].logs.forEach(l=>{l.rir='2';l.rpe=10});assert.equal(recommendations(s,b)[0].weight,12)});
test('Coach keeps a deliberately changed template goal and recomputes after fatigue feedback',()=>{const {s,a}=coachWorkout([12,12]);const prepared=coachedPlan(s,s.plans[0]);s.plans=[prepared];a.feeling='Erschöpft';assert.equal(coachedPlan(s,prepared).items[0].weight,12);s.plans[0].items[0].min=10;s.plans[0].items[0].max=15;assert.equal(coachedPlan(s,s.plans[0]).items[0].max,15)});

test('Three complete upper-range sets can progress without requiring an extra effort input',()=>{const {s,a}=coachWorkout([12,12,12]);a.items[0].logs.forEach(l=>l.rir='');assert.equal(recommendations(s,a)[0].weight,14);assert.equal(coachedPlan(s,s.plans[0]).items[0].weight,14)});

import {appendFreeSet} from '../app/free-training.ts';
test('Free next-set action preserves the rest measurement and stays at the same exercise',()=>{
 let s=addLiveExercise(beginFreeTraining(0),'lat');s.items[0].sets=1;s=recordGuidedSet(s,log(),1000);
 const before=structuredClone(s),extended=appendFreeSet(s),next=confirmRest(extended,91000);
 assert.deepEqual(s,before);assert.equal(extended.items[0].sets,2);assert.equal(next.current,0);assert.equal(next.items[0].logs[0].restSeconds,90);assert.equal(next.restPending,undefined);
 assert.equal(appendFreeSet(extended).items[0].sets,2);
 const finished=confirmRest(s,91000);assert.equal(finished.current,-1);
});
test('Free extension respects template targets, pause state and the 20-set cap',()=>{
 const state=block(),planned=recordGuidedSet(beginBlock(state,state.plans[0]),log(),1000);
 assert.deepEqual(appendFreeSet(planned),planned);
 let free=recordGuidedSet(addLiveExercise(beginFreeTraining(0),'lat'),log(),1000);
 free.paused=true;assert.equal(appendFreeSet(free).items[0].sets,3);free.paused=false;free.items[0].sets=20;assert.equal(appendFreeSet(free).items[0].sets,20);
});

import {addLiveSuperset,supersetNext,finishLiveExercise} from '../app/live-superset.ts';
test('Spontaneous superset alternates immediately, rests after the pair and leaves the template unchanged',()=>{
 const state=block(),plans=structuredClone(state.plans),original=beginBlock(state,state.plans[0],0);
 let s=addLiveSuperset(original,'curl');assert.equal(s.items.length,3);assert.equal(s.items[1].exerciseId,'curl');assert.equal(s.items[1].sets,2);assert.equal(original.items.length,2);assert.deepEqual(state.plans,plans);
 s=recordGuidedSet(s,log(),1000);assert.equal(s.current,1);assert.equal(s.restPending,undefined);assert.equal(s.timerEnd,0);assert.equal(s.items[0].logs[0].restSeconds,undefined);
 s=recordGuidedSet(s,log(),2000);assert.ok(s.restPending);s=confirmRest(s,92000);assert.equal(s.current,0);assert.equal(s.items[1].logs[0].restSeconds,90);
 s=recordGuidedSet(s,log(),100000);assert.equal(s.current,1);s=recordGuidedSet(s,log(),101000);s=confirmRest(s,191000);assert.equal(s.current,2);assert.equal(s.items[0].status,'done');assert.equal(s.items[1].status,'done');assert.ok(stateSchema.safeParse({...state,active:s}).success);
});
test('Joining after earlier completed sets starts new paired rounds without catch-up sets',()=>{
 const state=block();let s=beginBlock(state,state.plans[0],0);s.items[0].sets=3;
 s=confirmRest(recordGuidedSet(s,log(),1000),91000);s=addLiveSuperset(s,'curl');assert.equal(s.items[0].groupStart,1);assert.equal(s.items[1].sets,2);
 s=recordGuidedSet(s,log(),100000);assert.equal(s.current,1);s=recordGuidedSet(s,log(),101000);s=confirmRest(s,191000);assert.equal(s.current,0);
 s=recordGuidedSet(s,log(),200000);s=recordGuidedSet(s,log(),201000);s=confirmRest(s,291000);assert.equal(s.current,2);assert.equal(s.items[0].logs.length,3);assert.equal(s.items[1].logs.length,2);
 const template=templateFromTraining(s,'Pair');assert.equal('groupStart' in template.items[0],false);
});
test('Adding a superset during rest preserves the pending timer and confirms the real rest before switching',()=>{
 const state=block(),base=recordGuidedSet(beginBlock(state,state.plans[0],0),log(),1000),s=addLiveSuperset(base,'curl');
 assert.deepEqual(s.restPending,base.restPending);assert.equal(s.timerEnd,base.timerEnd);assert.equal(supersetNext(s)?.exerciseId,'curl');
 const next=confirmRest(s,76000);assert.equal(next.current,1);assert.equal(next.items[0].logs[0].restSeconds,75);
});
test('Free supersets extend both members together and can be finished without discarding logs',()=>{
 const base=addLiveExercise(beginFreeTraining(0),'lat');base.items[0].sets=1;let s=addLiveSuperset(base,'curl');s=recordGuidedSet(s,log(),1000);s=recordGuidedSet(s,log(),2000);
 s=confirmRest(appendFreeSet(s),92000);assert.equal(s.current,0);assert.deepEqual(s.items.map(i=>i.sets),[2,2]);
 s=recordGuidedSet(s,log(),100000);s=recordGuidedSet(s,log(),101000);s=finishLiveExercise(confirmRest(s,191000),s.items[1].id);
 assert.equal(s.current,-1);assert.deepEqual(s.items.map(i=>i.logs.length),[2,2]);
});
test('Superset selection refuses self-pairs, a second grouping, paused sessions and the item limit',()=>{
 const base=addLiveExercise(beginFreeTraining(0),'lat');assert.throws(()=>addLiveSuperset(base,'lat'));assert.throws(()=>addLiveSuperset({...base,paused:true},'curl'));assert.throws(()=>addLiveSuperset(addLiveSuperset(base,'curl'),'row'));
 const full=structuredClone(base);full.items=Array.from({length:300},(_,n)=>({...full.items[0],id:String(n)}));assert.throws(()=>addLiveSuperset(full,'curl'));
});

import {addLiveRound} from '../app/live-superset.ts';
test('Adding a round extends both superset members and survives active-session persistence',()=>{
 const original=addLiveSuperset(addLiveExercise(beginFreeTraining(0),'lat'),'curl'),next=addLiveRound(original);
 assert.deepEqual(next.items.map(i=>i.sets),[4,4]);assert.deepEqual(original.items.map(i=>i.sets),[3,3]);
 const state={...initial(),active:next};const parsed=stateSchema.parse(JSON.parse(JSON.stringify(state)));assert.equal(parsed.active!.items[0].groupStart,0);
 next.items[1].sets=20;assert.deepEqual(addLiveRound(next),next);
});

import {selectLiveExercise,freeExerciseComplete,canAddFreeSet} from '../app/free-training-actions.ts';
test('Three-set free block never grows implicitly; a fourth requires explicit extension',()=>{let s=selectLiveExercise(beginFreeTraining(0),'lat');assert.equal(s.items[0].sets,3);for(let n=0;n<3;n++){s=recordGuidedSet(s,log(),1000+n*100000);assert.equal(s.items[0].sets,3);assert.equal(freeExerciseComplete(s),n===2);if(n<2)s=confirmRest(s,91000+n*100000);}const before=structuredClone(s);assert.equal(canAddFreeSet(s),true);s=confirmRest(appendFreeSet(s),291000);assert.equal(s.current,0);assert.equal(s.items[0].sets,4);assert.equal(s.items[0].logs.length,3);assert.equal(freeExerciseComplete(s),false);assert.equal(before.items[0].sets,3);s=recordGuidedSet(s,log(),300000);assert.equal(freeExerciseComplete(s),true);s.items[0].sets=20;s.items[0].logs=Array.from({length:20},()=>log());assert.equal(canAddFreeSet(s),false);});
test('Selecting another free exercise saves running rest and opens it immediately, preserving every log',()=>{let s=selectLiveExercise(beginFreeTraining(0),'lat');s=recordGuidedSet(s,log(),1000);const before=structuredClone(s);const next=selectLiveExercise(s,'row',96000);assert.equal(next.current,1);assert.equal(next.items[1].exerciseId,'row');assert.equal(next.items[1].sets,3);assert.equal(next.items[1].logs.length,0);assert.equal(next.items[0].logs[0].restSeconds,95);assert.equal(next.items[0].status,'done');assert.equal(next.restPending,undefined);assert.equal(next.timerEnd,0);assert.deepEqual(s,before);assert.ok(stateSchema.safeParse({...initial(),active:next}).success);assert.throws(()=>selectLiveExercise({...s,paused:true},'row'));});
test('Choosing an exercise during a guided plan only queues it and does not bypass its rest',()=>{const state=block(),active=recordGuidedSet(beginBlock(state,state.plans[0],0),log(),1000),next=selectLiveExercise(active,'chest',96000);assert.equal(next.current,0);assert.deepEqual(next.restPending,active.restPending);assert.equal(next.items.at(-1)!.sets,3);});
test('A free superset offers completion only after the entire third round, and extends both members once',()=>{let s=addLiveSuperset(selectLiveExercise(beginFreeTraining(0),'lat'),'curl');for(let n=0;n<3;n++){s=recordGuidedSet(s,log(),1000+n*100000);assert.equal(freeExerciseComplete(s),false);s=recordGuidedSet(s,log(),2000+n*100000);assert.equal(freeExerciseComplete(s),n===2);if(n<2)s=confirmRest(s,92000+n*100000);}assert.equal(canAddFreeSet(s),true);s=confirmRest(appendFreeSet(s),292000);assert.deepEqual(s.items.map(i=>i.sets),[4,4]);assert.equal(s.current,0);assert.deepEqual(s.items.map(i=>i.logs.length),[3,3]);});
