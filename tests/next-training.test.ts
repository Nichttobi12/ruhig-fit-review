import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,item} from '../app/model.ts';
import {nextTraining} from '../app/next-training.ts';
import {homeDraft} from '../app/home-training.ts';
import {strengthMinutes} from '../app/workout-budget.ts';
test('The start preview and action select the same nonempty plan, respecting rotation and weekly slots',()=>{
 const data=initial(),now=new Date(2026,9,30,12).getTime();
 data.plans=[{id:'empty',name:'Empty',items:[]},{id:'a',name:'A',items:[item('chest')]},{id:'b',name:'B',items:[item('lat')]}];data.next=2;
 const next=nextTraining(data,now)!;assert.equal(next.name,'B');assert.equal(next.slot.planId,'b');assert.equal(next.minutes,strengthMinutes(data.plans[2]));
 data.next=0;assert.equal(nextTraining(data,now)!.slot.planId,'a');
 data.weekPlanning={goal:2,slots:[{id:'today',weekday:5,kind:'strength',planId:'b'}]};assert.equal(nextTraining(data,now)!.slot.planId,'b');
 data.plans=data.plans.slice(0,2);assert.equal(nextTraining(data,now)!.slot.planId,'a');
});
test('Home-only and new accounts receive a usable matching entry without changing saved plans',()=>{
 const data=initial();data.plans=[];assert.equal(nextTraining(data),null);
 data.homePlans=[homeDraft({kind:'pilates',minutes:15,intensity:'light',bands:[],anchor:false,exclude:[],injury:false,cleared:false},123)];
 const before=structuredClone(data),next=nextTraining(data)!;assert.equal(next.home,true);assert.equal(next.slot.planId,data.homePlans[0].id);assert.deepEqual(data,before);
});
