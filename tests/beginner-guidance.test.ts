import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,item,uid,type Session} from '../app/model.ts';
import {plannerDefaults} from '../app/planner-types.ts';
import {beginBlock} from '../app/training-flow.ts';
import {beginnerStage,plannerSteps} from '../app/beginner-guidance.ts';

test('Beginner guidance counts only completed actual work under the current guide, not old imports, drafts or empty sessions',()=>{
 const data=initial(),plan={id:'new-plan',name:'Einstieg',items:[item('chest')]};
 data.plans=[plan];data.guide={version:1,profile:plannerDefaults(),createdAt:1000,planIds:[plan.id],help:true,tourDone:true,seenExercises:[],dismissedSuggestions:[]};
 const completed=(start:number,planId=plan.id):Session=>{const s=beginBlock(data,{...plan,id:planId},start);s.end=start+100;s.items[0].logs=[{id:uid(),weight:10,reps:8,negative:0,kind:'Arbeit',side:'Beide',rir:'',time:start+50}];return s;};
 const actual=completed(2000),old=completed(100),other=completed(2000,'old-plan'),draft={...completed(3000),end:undefined},empty=completed(4000);empty.items[0].logs=[];
 data.history=[actual,old,other,draft,empty];
 assert.deepEqual(beginnerStage(data,actual),{completed:1,early:true});
 assert.equal(beginnerStage(data,old),null);assert.equal(beginnerStage(data,other),null);
 data.history.push(completed(5000),completed(6000));assert.deepEqual(beginnerStage(data,actual),{completed:3,early:false});
 data.guide.help=false;assert.equal(beginnerStage(data,actual),null);
 assert.equal(beginnerStage(initial()),null);
});
test('Beginner and returning setup skips advanced preferences and keeps a valid back path from the plan',()=>{
 for(const experience of ['new','returning']){const steps=plannerSteps(experience);assert.deepEqual(steps,[0,2,3,5]);assert.equal(steps[steps.indexOf(5)-1],3);}
 for(const experience of ['regular','advanced'])assert.deepEqual(plannerSteps(experience),[0,1,2,3,4,5]);
});
