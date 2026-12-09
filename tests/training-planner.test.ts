import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initial,library,uid,type State,type Item,type Session} from '../app/model.ts';
import {plannerDefaults,plannerScenarios,type PlannerProfile} from '../app/planner-types.ts';
import {plannerCatalog,generateTrainingPlan,acceptTrainingPlan,plannerAlternatives,exerciseSlot,calibrateTrainingLoad,nextExerciseSuggestion,estimateDay} from '../app/training-planner.ts';
import {stateSchema} from '../app/validation.ts';
import {beginBlock,recordGuidedSet,confirmRest,prepareNextTraining} from '../app/training-flow.ts';
import {coachedPlan,recommendations} from '../app/training-coach.ts';
import {draftSetValues} from '../app/quick-training.ts';
import {publicTraining} from '../app/social-workouts.ts';
function complete(state:State,plan:State['plans'][number],start:number,reps=10,weight=12){const s=beginBlock(state,plan,start);s.end=start+3600000;s.current=-1;s.items.forEach(i=>{i.status='done';i.logs=Array.from({length:i.sets},(_,n)=>({id:uid(),weight,reps,kind:'Arbeit',side:'Beide',negative:0,rir:'2',time:start+n*120000,restSeconds:120}));});return s;}
test('Curated plans only reference actual exercises with existing original images and exact equipment requirements',()=>{
 const media=JSON.parse(readFileSync('app/original-exercise-media-data.json','utf8'));
 for(const c of plannerCatalog){assert.ok(library.some(e=>e.id===c.id),c.id);assert.ok(media[c.id],c.id);}
 const profile=plannerScenarios[0].profile,draft=generateTrainingPlan(profile,initial());
 assert.equal(draft.frequency,2);assert.equal(draft.blocked,false);assert.ok(draft.days.every(d=>d.plan.items.every(i=>library.find(e=>e.id===i.exerciseId)!.equipment==='Körpergewicht')));assert.ok(draft.notes.some(n=>n.includes('nicht abgedeckt')));
});
test('All offered scenarios and time/frequency combinations fit the selected budget and do not leak unavailable equipment',()=>{
 for(const scenario of plannerScenarios)for(const days of [1,2,3,4,5,6])for(const minutes of [20,30,45,60,75,90]){
  const p={...scenario.profile,days,minutes},draft=generateTrainingPlan(p,initial());assert.equal(draft.blocked,false);
  for(const d of draft.days){assert.ok(d.estimatedMinutes<=minutes,`${scenario.id} ${days} ${minutes}: ${d.estimatedMinutes}`);assert.ok(d.plan.items.length);assert.equal(new Set(d.plan.items.map(i=>i.exerciseId)).size,d.plan.items.length);for(const i of d.plan.items)assert.ok(plannerAlternatives(p,exerciseSlot(i.exerciseId)!).some(c=>c.id===i.exerciseId));}
  assert.ok(stateSchema.safeParse(acceptTrainingPlan(initial(),draft)).success);
 }
});
test('Novice volume is bounded, advanced splits and goal-specific ranges differ and no working load is inferred from bodyweight',()=>{
 const novice=generateTrainingPlan({...plannerDefaults(),days:6,bodyWeight:95},initial());assert.equal(novice.frequency,4);assert.ok(novice.notes.some(n=>n.includes('statt 6')));assert.ok(novice.days.every(d=>d.plan.items.every(i=>i.sets<=2&&i.weight===0)));
 const advanced=generateTrainingPlan({...plannerScenarios[2].profile,goal:'Kraft'},initial());assert.equal(advanced.frequency,4);assert.match(advanced.split,/Ober/);assert.ok(advanced.days[0].plan.items.every(i=>i.min===6&&i.max===8&&i.rest>=180));
 const six=generateTrainingPlan({...plannerScenarios[2].profile,split:'ppl',days:6},initial());assert.match(six.days[3].plan.name,/Drücken/);
});
test('Pain filters relevant primary and supporting regions, acute symptoms block generation and restrictions require review',()=>{
 const profile={...plannerDefaults(),pain:['shoulder' as const],painLevel:'mild' as const},draft=generateTrainingPlan(profile,initial());
 assert.ok(draft.days.every(d=>d.plan.items.every(i=>!plannerCatalog.find(c=>c.id===i.exerciseId)!.zones.includes('shoulder'))));assert.throws(()=>acceptTrainingPlan(initial(),draft),/prüfen/);assert.ok(stateSchema.safeParse(acceptTrainingPlan(initial(),draft,{acknowledged:true})).success);
 const acute=generateTrainingPlan({...profile,painLevel:'acute'},initial());assert.equal(acute.blocked,true);assert.equal(acute.days.length,0);assert.throws(()=>acceptTrainingPlan(initial(),acute));
 const impossible=generateTrainingPlan({...profile,pain:['shoulder','elbow','wrist','back','hip','knee','ankle']},initial());assert.equal(impossible.blocked,true);
 const freeText=generateTrainingPlan({...plannerDefaults(),restrictions:'Privater Hinweis'},initial());assert.throws(()=>acceptTrainingPlan(initial(),freeText),/prüfen/);
});
test('Accepting is explicit and non-destructive; guide and real history survive while retired body data is removed',()=>{
 const state=initial();state.plans=[{id:'mine',name:'Mein alter Plan',items:[]}];const snapshot=JSON.stringify(state),draft=generateTrainingPlan({...plannerDefaults(),bodyWeight:80,restrictions:'Privat'},state);
 const next=acceptTrainingPlan(state,draft,{acknowledged:true,now:1000000});assert.equal(state.plans.length,1);assert.equal(JSON.stringify(state),snapshot);assert.equal(next.plans[0].id,'mine');assert.equal(next.guide!.planIds.length,2);assert.deepEqual(next.extras!.measurements,[]);assert.equal(next.guide!.profile.bodyWeight,undefined);assert.equal(next.guide!.profile.restrictions,'');assert.ok(stateSchema.safeParse(JSON.parse(JSON.stringify(next))).success);
 const replaced=acceptTrainingPlan(state,draft,{replace:true,acknowledged:true});assert.equal(replaced.archivedPlans?.[0].plans[0].id,'mine');assert.equal(replaced.plans.length,2);
 const session=complete(next,next.plans[1],2000000);const shared=JSON.stringify(publicTraining(session,next));assert.doesNotMatch(shared,/Privat|painLevel|bodyWeight|restrictions|createdAt/);
});
test('Ignoring old history starts new guide plans fresh, while opting in can seed existing loads',()=>{
 const p=plannerDefaults(),base=initial(),draft=generateTrainingPlan(p,base),old=complete(base,draft.days[0].plan,1000000,10,50);base.history=[old];
 const fresh=acceptTrainingPlan(base,generateTrainingPlan(p,base),{now:5000000});assert.ok(coachedPlan(fresh,fresh.plans[0]).items.every(i=>i.weight===0));
 const known=acceptTrainingPlan(base,generateTrainingPlan({...p,experience:'regular',useHistory:true},base),{now:5000000});assert.ok(known.plans.some(p=>p.items.some(i=>i.weight===50)));assert.equal(fresh.history[0].items[0].logs[0].weight,50);
});
test('First-set calibration updates only future targets and cannot change confirmed data or its running pause',()=>{
 const state=acceptTrainingPlan(initial(),generateTrainingPlan(plannerDefaults(),initial())),plan=state.plans[0];let s=beginBlock(state,plan,1000);s.items[0].weight=20;
 const log={id:uid(),weight:20,reps:10,negative:0,kind:'Arbeit',side:'Beide',rir:'',time:2000};s=recordGuidedSet(s,log,2000);const next=calibrateTrainingLoad(s,'lighter',5);
 assert.deepEqual(next.items[0].logs,s.items[0].logs);assert.deepEqual(next.restPending,s.restPending);assert.equal(next.timerEnd,s.timerEnd);assert.equal(next.items[0].setTargets![0].weight,20);assert.equal(next.items[0].setTargets![1].weight,15);
 const resumed=confirmRest(next,122000);assert.equal(draftSetValues(state,resumed.items[0]).weight,15);assert.equal(draftSetValues(state,resumed.items[0],'Beide',true).weight,15);
 assert.throws(()=>calibrateTrainingLoad(resumed,'lighter',5));assert.equal(state.plans[0].items[0].weight,0);
});
test('A calibrated novice load is remembered without calling mixed-load records a blanket progression',()=>{
 const state=acceptTrainingPlan(initial(),generateTrainingPlan(plannerDefaults(),initial()),{now:100}),s=complete(state,state.plans[0],1000,10,20);const i=s.items[0];i.logs[0].weight=25;i.setTargets=i.logs.map(l=>({min:i.min,max:i.max,rest:i.rest,weight:l.weight}));state.history=[s];
 assert.equal(recommendations(state,s).find(r=>r.itemId===i.id)!.canApply,false);const next=prepareNextTraining(state,s);assert.equal(next.plans[0].items[0].weight,20);assert.equal(next.history[0].items[0].logs[0].weight,25);
});
test('Bodyweight progression increases reps without inventing additional kilograms',()=>{
 const state=acceptTrainingPlan(initial(),generateTrainingPlan(plannerScenarios[0].profile,initial()),{now:100}),s=complete(state,state.plans[0],1000,10,0);state.history=[s];const r=recommendations(state,s)[0];assert.equal(r.canApply,true);assert.equal(r.weight,0);assert.equal(r.targetReps,11);assert.notEqual(r.action,'increase');
});
test('New exercise suggestions require actual consistency and time, are optional and stay disabled with restrictions',()=>{
 const p={...plannerDefaults(),minutes:90},state=acceptTrainingPlan(initial(),generateTrainingPlan(p,initial()),{now:100});state.plans[0].items=state.plans[0].items.slice(0,2);
 state.history=[complete(state,state.plans[0],1000),complete(state,state.plans[0],4*86400000),complete(state,state.plans[0],8*86400000)];const before=JSON.stringify(state),suggestion=nextExerciseSuggestion(state);assert.ok(suggestion);assert.equal(JSON.stringify(state),before);
 state.guide!.profile.pain=['shoulder'];state.guide!.profile.painLevel='mild';assert.equal(nextExerciseSuggestion(state),undefined);
});

test('Exercise expansion cannot cherry-pick older successes past a recent missed target',()=>{
 const profile={...plannerDefaults(),minutes:90},state=acceptTrainingPlan(initial(),generateTrainingPlan(profile,initial()),{now:100});state.plans[0].items=state.plans[0].items.slice(0,2);
 state.history=[complete(state,state.plans[0],1000),complete(state,state.plans[0],4*86400000),complete(state,state.plans[0],8*86400000)];assert.ok(nextExerciseSuggestion(state));
 state.history.push(complete(state,state.plans[0],12*86400000,5));assert.equal(nextExerciseSuggestion(state),undefined);
});
test('A barbell alone does not imply a rack or bench, and an active workout cannot be overwritten',()=>{
 const p={...plannerDefaults(),experience:'advanced' as const,place:'Zuhause' as const,equipment:['barbell' as const],days:3},draft=generateTrainingPlan(p,initial());assert.ok(draft.days.every(d=>d.plan.items.every(i=>i.exerciseId!=='squat'&&i.exerciseId!=='bench')));
 const state=acceptTrainingPlan(initial(),draft);state.active=beginBlock(state,state.plans[0]);assert.throws(()=>acceptTrainingPlan(state,draft,{replace:true}),/laufendes Training/);
 assert.throws(()=>generateTrainingPlan({...plannerDefaults(),bodyWeight:NaN},initial()));
});

test('Ignoring history also prevents old bodyweight repetitions from leaking into fresh set inputs',()=>{
 const p=plannerScenarios[0].profile,base=initial(),old=complete(base,generateTrainingPlan(p,base).days[0].plan,1000,12,0);base.history=[old];const fresh=acceptTrainingPlan(base,generateTrainingPlan(p,base),{now:5000000});fresh.active=beginBlock(fresh,fresh.plans[0],6000000);
 assert.equal(draftSetValues(fresh,fresh.active.items[0]).reps,10);assert.equal(fresh.history[0].items[0].logs[0].reps,12);
});

test('Four beginner training days use complete upper/lower days while three days retain repeated practice',()=>{
 const p={...plannerDefaults(),days:4,minutes:60};const d=generateTrainingPlan(p,initial());
 assert.equal(d.frequency,4);assert.equal(d.split,'Ober- / Unterkörper');assert.ok(d.days.every(day=>day.plan.items.length>=4));
 assert.ok(d.days[0].plan.name.startsWith('Oberkörper'));assert.ok(d.days[1].plan.name.startsWith('Unterkörper'));
 assert.ok(d.notes.some(n=>n.includes('Montag')));assert.ok(d.days.every(day=>day.plan.items.every(i=>i.sets<=2)));
 const three=generateTrainingPlan({...p,days:3},initial());assert.equal(three.split,'Ganzkörper');assert.equal(three.frequency,3);
 assert.equal(new Set(three.days.map(d=>d.plan.name)).size,3);assert.ok(three.days.every(day=>day.plan.items.length>=4));
 const explicit=generateTrainingPlan({...p,days:3,split:'ppl'},initial());assert.equal(explicit.split,'Drücken / Ziehen / Beine');
 assert.ok(explicit.notes.some(n=>n.includes('seltener')));
});
