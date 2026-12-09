import test from 'node:test';
import assert from 'node:assert/strict';
import {demoTemplates,demoInitial} from '../app/demo-state.ts';
import {initial,library} from '../app/model.ts';
import {stateSchema} from '../app/validation.ts';
import {readFileSync} from 'node:fs';
test('Demo starts fresh, uses editable catalog templates and keeps personal state untouched',()=>{
 const personal=initial();personal.plans=[{id:'personal',name:'Privat',items:[]}];const original=structuredClone(personal);
 const one=demoTemplates(initial(),3),two=demoTemplates(initial(),3);
 assert.equal(one.plans.length,3);assert.equal(one.history.length,0);assert.equal(one.active,null);assert.equal(one.setupVersion,2);
 assert.ok(one.plans.every(p=>p.items.length===3&&p.items.every(i=>i.sets===3&&library.some(e=>e.id===i.exerciseId))));
 assert.notEqual(one.plans[0].id,two.plans[0].id);one.plans[0].items[0].weight=50;assert.equal(two.plans[0].items[0].weight,0);
 assert.deepEqual(personal,original);assert.equal(stateSchema.safeParse(one).success,true);
});
test('Demo guards cloud sync, browser persistence, community and uploads before their side effects',()=>{
 const fitness=readFileSync('app/fitness.tsx','utf8'),tools=readFileSync('app/extra-tools.tsx','utf8');
 assert.match(fitness,/function localSave\(s:State,d=true\)\{if\(demo\)return true;/);
 assert.match(fitness,/async function synchronize\(\):Promise<boolean>\{\s*if\(demo\)\{[^}]*return true;\}/);
 assert.match(fitness,/useEffect\(\(\)=>\{if\(demo\)return;fetch\('\/api\/social'/);
 assert.match(fitness,/demo\?<section className="card">[\s\S]*?:<Community/);
 assert.match(tools,/if\(!localOnly&&navigator.onLine\)/);
 assert.match(tools,/demo\?<p>Die Verwaltung/);
});

test('Demo statistics contain realistic comparable sets, independent fresh IDs and no real data',()=>{
 const now=new Date(2026,9,21,9).getTime(),state=demoInitial(now),again=demoInitial(now);
 assert.equal(state.setupVersion,undefined);assert.equal(state.plans.length,0);assert.equal(state.history.length,12);
 assert.ok(state.history.every(s=>s.end!<=now&&s.end!>s.start&&s.note.includes('Fiktive')));
 const logs=state.history.flatMap(s=>s.items.flatMap(i=>i.logs));assert.equal(logs.length,108);
 assert.ok(logs.every(l=>l.weight>0&&l.reps>0&&l.restSeconds!>0));
 const chest=state.history.flatMap(s=>s.items).filter(i=>i.exerciseId==='chest');assert.equal(chest.length,4);assert.ok(chest.at(-1)!.logs[0].weight>chest[0].logs[0].weight);
 assert.notEqual(state.history[0].id,again.history[0].id);state.history[0].items[0].logs[0].weight=999;assert.notEqual(again.history[0].items[0].logs[0].weight,999);
 const ready=demoTemplates(again,3);assert.deepEqual(ready.history,again.history);assert.equal(stateSchema.safeParse(ready).success,true);
});
