import test from 'node:test';
import assert from 'node:assert/strict';
import {beginFreeTraining,addLiveExercise} from '../app/free-training.ts';
import {completedTrainings,restFraction,latestCompleted,completionMetrics} from '../app/training-presentation.ts';
import {recordGuidedSet,toggleTrainingPause} from '../app/training-flow.ts';
import {uid} from '../app/model.ts';
const log=()=>({id:uid(),weight:12,reps:10,kind:'Arbeit',side:'Beide',negative:0,rir:'',time:1000});
test('Rest ring uses the confirmed planned pause, clamps expired or future timers and respects paused remaining time',()=>{let s=addLiveExercise(beginFreeTraining(0),'lat');s.items[0].rest=100;s=recordGuidedSet(s,log(),1000);assert.equal(restFraction(s,1000),1);assert.equal(restFraction(s,51000),.5);assert.equal(restFraction(s,200000),0);s.items[0].rest=300;assert.equal(restFraction(s,51000),.5);s=toggleTrainingPause(s,51000);assert.equal(restFraction(s,999000),.5);s.restPending!.plannedSeconds=0;assert.equal(restFraction(s),0);});
test('Last completed training excludes active drafts, chooses latest completion and leaves history order untouched',()=>{const a={...beginFreeTraining(100),end:300},b={...beginFreeTraining(200),end:400},draft=beginFreeTraining(500),history=[b,draft,a];assert.equal(latestCompleted(history),b);assert.deepEqual(history,[b,draft,a]);assert.equal(latestCompleted([draft]),undefined);});
test('Completion metrics count only real work sets and exclude paused time',()=>{const s=addLiveExercise(addLiveExercise(beginFreeTraining(1000),'lat'),'row');s.end=301000;s.pausedMs=60000;s.items[0].logs=[log(),{...log(),kind:'Aufwärmen'}];assert.deepEqual(completionMetrics(s),{sets:1,exercises:1,minutes:4});});

test('Completed history includes all units, newest completion first, without mutating source or showing active drafts',()=>{const old={...beginFreeTraining(100),end:200},latest={...beginFreeTraining(300),end:500},middle={...beginFreeTraining(210),end:400},draft=beginFreeTraining(600),history=[old,latest,draft,middle];assert.deepEqual(completedTrainings(history).map(s=>s.id),[latest.id,middle.id,old.id]);assert.deepEqual(history,[old,latest,draft,middle]);assert.deepEqual(completedTrainings([draft]),[])});
