import test from 'node:test';
import assert from 'node:assert/strict';
import {initial} from '../app/model.ts';
import {emptyExtras,upgradeState} from '../app/extensions.ts';
import {minimizeProfileData} from '../app/data-minimization.ts';
import {plannerDefaults} from '../app/planner-types.ts';
test('Old imports lose retired sensitive profile fields without changing recorded training',()=>{
 const s=initial();s.extras=emptyExtras();s.extras.age=60;s.extras.height=180;s.extras.restrictions='private';s.extras.measurements=[{id:'m',date:'2026-10-01',weight:80,waist:90,chest:100,hip:95,note:'private'}];s.extras.health.events=[{id:'h',source:'Health',type:'Puls',value:70,unit:'bpm',start:'a',end:'b',importedAt:1}];
 s.guide={version:1,profile:{...plannerDefaults(),bodyWeight:80,pain:['knee'],painLevel:'mild',restrictions:'private'},createdAt:1,planIds:[],help:true,tourDone:false,seenExercises:[],dismissedSuggestions:[]};
 const before=JSON.stringify(s.history),next=upgradeState(s);assert.equal(next.extras!.age,null);assert.equal(next.extras!.height,null);assert.deepEqual(next.extras!.measurements,[]);assert.deepEqual(next.extras!.health,{consented:false,events:[]});assert.equal(next.guide!.profile.bodyWeight,undefined);assert.deepEqual(next.guide!.profile.pain,[]);assert.equal(next.guide!.profile.restrictions,'');assert.equal(JSON.stringify(next.history),before);assert.equal(s.extras.age,60);assert.deepEqual(minimizeProfileData(next),next);
});
