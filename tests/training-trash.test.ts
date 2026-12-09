import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,item,type Session} from '../app/model.ts';
import {deleteCompletedTraining} from '../app/training-history.ts';
import {restoreDeletedTraining,availableDeletedTrainings,pruneTrainingTrash,TRASH_RETENTION_MS} from '../app/training-trash.ts';
import {stateSchema} from '../app/validation.ts';
import {sessionMuscles,exerciseMuscles} from '../app/session-muscles.ts';
import {library} from '../app/model.ts';
const workout=(id:string):Session=>({id,planId:'',name:'Mein Training',start:1000,end:2000,current:-1,timerEnd:0,timerLeft:0,paused:false,note:'Notiz',items:[{...item('chest'),status:'done',logs:[{id:'set',weight:30,reps:10,negative:0,kind:'Arbeit',side:'Beide',rir:'',time:1500,restSeconds:90}]}]});
test('Deleting is recoverable, restores exact logs once and excludes trash from active history',()=>{const s=initial();s.history=[workout('old')];s.active={...workout('running'),end:undefined};const next=deleteCompletedTraining(s,'old',5000);assert.equal(next.history.length,0);assert.equal(next.deletedTrainings?.[0].deletedAt,5000);assert.deepEqual(next.active,s.active);assert.ok(stateSchema.safeParse(next).success);const restored=restoreDeletedTraining(next,'old',6000);assert.deepEqual(restored.history,s.history);assert.equal(restored.deletedTrainings?.length,0);assert.deepEqual(restoreDeletedTraining(restored,'old',7000).history,s.history);assert.equal(s.history.length,1);});
test('Thirty-day deadline is exact; expired and future restoration cannot revive an expired session',()=>{const s=initial();s.history=[workout('old')];const next=deleteCompletedTraining(s,'old',5000);assert.equal(availableDeletedTrainings(next,5000+TRASH_RETENTION_MS-1).length,1);assert.equal(availableDeletedTrainings(next,5000+TRASH_RETENTION_MS).length,0);assert.equal(restoreDeletedTraining(next,'old',5000+TRASH_RETENTION_MS).history.length,0);assert.deepEqual(pruneTrainingTrash(next,5000+TRASH_RETENTION_MS).deletedTrainings,[]);assert.equal(pruneTrainingTrash(initial()).deletedTrainings,undefined);});
test('Only completed history sessions can enter trash; an existing history identity is never duplicated',()=>{const s=initial();s.history=[{...workout('unfinished'),end:undefined}];assert.equal(deleteCompletedTraining(s,'unfinished'),s);const next=deleteCompletedTraining({...s,history:[workout('old')]},'old',5000);next.history=[workout('old')];assert.equal(restoreDeletedTraining(next,'old',6000).history.length,1);});
test('Muscle map uses confirmed working sets, separates helpers and gives primary work precedence',()=>{const s=workout('s'),chest=library.find(e=>e.id==='chest')!;assert.ok(exerciseMuscles(chest).secondary.includes('triceps'));let muscles=sessionMuscles(s,library);assert.ok(muscles.primary.includes('chest'));assert.ok(muscles.secondary.includes('triceps'));s.items.push({...item('triceps'),status:'done',logs:structuredClone(s.items[0].logs)});muscles=sessionMuscles(s,library);assert.ok(muscles.primary.includes('triceps'));assert.ok(!muscles.secondary.includes('triceps'));s.items[0].logs=[];assert.ok(!sessionMuscles(s,library).primary.includes('chest'));s.items=[{...item('unknown'),status:'done',logs:structuredClone(s.items[1].logs)}];assert.equal(sessionMuscles(s,library).unmapped,1);});

test('A saved trash entry hides the same workout from history on load without changing the running training',()=>{
 const s=initial();s.history=[workout('deleted'),workout('keep')];s.deletedTrainings=[{session:workout('deleted'),deletedAt:5000}];s.active={...workout('running'),end:undefined};
 const next=pruneTrainingTrash(s,6000);assert.deepEqual(next.history.map(x=>x.id),['keep']);assert.deepEqual(next.active,s.active);assert.equal(next.deletedTrainings?.length,1);assert.equal(s.history.length,2);
 const restored=restoreDeletedTraining(next,'deleted',7000);assert.equal(restored.history.filter(x=>x.id==='deleted').length,1);assert.equal(restored.deletedTrainings?.length,0);
});
test('An expired trash duplicate cannot reappear in history as the trash expires',()=>{
 const s=initial();s.history=[workout('deleted')];s.deletedTrainings=[{session:workout('deleted'),deletedAt:5000}];const next=pruneTrainingTrash(s,5000+TRASH_RETENTION_MS);assert.equal(next.history.length,0);assert.equal(next.deletedTrainings?.length,0);
});
