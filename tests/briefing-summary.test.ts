import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,item,type SetLog} from '../app/model.ts';
import {beginBlock} from '../app/training-flow.ts';
import {coachedPlan} from '../app/training-coach.ts';
import {briefingSummary,durationLabel} from '../app/briefing-summary.ts';
function fixture(){const s=initial();s.plans=[{id:'p',name:'Training',items:[{...item('lat'),sets:2,weight:50,min:8,max:12,rest:90}]}];const a=beginBlock(s,s.plans[0],1000);const l=(reps:number):SetLog=>({id:crypto.randomUUID(),weight:50,reps,kind:'Arbeit',side:'Beide',negative:0,rir:'2',time:2000,restSeconds:90});a.items[0].logs=[l(10),l(10)];a.end=3000;s.history=[a];return {s,a};}
test('A user-edited template is never advertised as an automatic coach change',()=>{const {s}=fixture();s.plans[0].items[0].weight=0;s.plans[0].items[0].sets=3;const b=briefingSummary(s,s.plans[0])[0];assert.equal(b.changed,false);assert.equal(b.target.weight,0);assert.match(b.note,/eigenen Satzvorgaben/);assert.deepEqual(b.changes,[]);});
test('Missing actual rest prevents a false adjustment even when plan and last load differ',()=>{const {s,a}=fixture();a.items[0].logs.forEach(l=>delete l.restSeconds);s.plans[0].items[0].weight=0;assert.equal(briefingSummary(s,s.plans[0])[0].changed,false);});
test('A real prepared increase is shown as an exact before/after change even after plan persistence',()=>{const {s,a}=fixture();a.items[0].logs.forEach(l=>l.reps=12);const before=JSON.stringify(s);let b=briefingSummary(s,s.plans[0])[0];assert.equal(b.changed,true);assert.deepEqual(b.changes,['50 → 52,5 kg']);assert.equal(b.target.weight,52.5);assert.equal(JSON.stringify(s),before);s.plans=[coachedPlan(s,s.plans[0])];b=briefingSummary(s,s.plans[0])[0];assert.deepEqual(b.changes,['50 → 52,5 kg']);});
test('New exercises have no adjustment badge and pause labels use readable minutes',()=>{const s=initial(),p={id:'p',name:'Neu',items:[item('lat')]};const b=briefingSummary(s,p)[0];assert.equal(b.changed,false);assert.match(b.note,/ersten Vergleichswerte/);assert.equal(durationLabel(120),'2 Min.');assert.equal(durationLabel(90),'1:30 Min.');assert.equal(durationLabel(30),'30 Sek.');});
