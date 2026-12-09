import test from 'node:test';
import {existsSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
import {homeDraft,beginHome,toggleHome,confirmHome,homeElapsed,homeTemplate,homeEligible,homeBlocks,homePlanFromBlocks,homePlanProblem,homePlanIntensity,defaultHomePreferences,type HomeOptions} from '../app/home-training.ts';
import {homeCatalog,type HomeKind} from '../app/home-catalog.ts';
import {minimizeProfileData} from '../app/data-minimization.ts';
import {stateSchema} from '../app/validation.ts';
import {initial} from '../app/model.ts';
import {mergeTrainingStates} from '../app/sync-merge.ts';
const options=(kind:HomeKind='strength'):HomeOptions=>({kind,minutes:15,bands:[],anchor:false,exclude:[],injury:false,cleared:false});
test('All home modes produce bounded, exact-equipment plans without inventing gym gear',()=>{
 for(const kind of ['strength','pilates','yoga','mobility'] as const)for(const minutes of [10,15,20,30]){
  const p=homeDraft({...options(kind),minutes});assert.ok(p.steps.length>0);assert.ok(p.steps.reduce((n,s)=>n+s.seconds,0)<=minutes*60);
  assert.equal(stateSchema.safeParse({...initial(),homePlans:[p]}).success,true);
  for(const step of p.steps){const e=homeCatalog.find(e=>e.id===step.exerciseId)!;assert.ok(e.kinds.includes(kind));assert.equal(e.band,undefined);assert.ok(!e.anchor);}
 }
});
test('Flat therapy bands, loops, mini bands and handles are not silently substituted and anchors are explicit',()=>{
 for(const band of ['flat','mini','loop','tube'] as const){const p=homeDraft({...options(),bands:[band]},12345);for(const s of p.steps){const e=homeCatalog.find(e=>e.id===s.exerciseId)!;assert.ok(!e.band||e.band===band);assert.ok(!e.anchor);}}
 const withAnchor=Array.from({length:32},(_,i)=>homeDraft({...options(),bands:['tube'],anchor:true},12345+i*937));assert.ok(withAnchor.some(p=>p.steps.some(s=>s.exerciseId==='tube-row')));
});
test('Leg exclusions also remove supporting leg loads; injury planning blocks without clearance and insufficient plans stay blocked',()=>{
 assert.throws(()=>homeDraft({...options(),injury:true}),/fachlich/);
 assert.throws(()=>homeDraft({...options('pilates'),exclude:['legs','back','shoulders','hands']}),/wenige/);
 const p=homeDraft({...options(),bands:['flat'],exclude:['legs'],injury:true,cleared:true});assert.ok(p.steps.every(s=>!homeCatalog.find(e=>e.id===s.exerciseId)!.zones.includes('legs')));
 assert.equal(JSON.stringify(p).includes('injury'),false);assert.equal(JSON.stringify(p).includes('exclude'),false);
});
test('Movement records require explicit confirmation, exclude paused time and never manufacture kg or reps',()=>{
 let s=beginHome(homeDraft(options('yoga')),1000);assert.throws(()=>confirmHome(s,2000),/Starte/);
 s=toggleHome(s,2000);assert.equal(homeElapsed(s,5000),3000);s=toggleHome(s,5000);assert.equal(homeElapsed(s,99999),3000);
 s=confirmHome(s,100000);assert.equal(s.logs.length,1);assert.equal(s.logs[0].seconds,3);assert.equal(s.current,1);assert.equal(s.runningSince,null);assert.throws(()=>confirmHome(s,100001),/Starte/);
 assert.equal('weight' in s.logs[0],false);assert.equal('reps' in s.logs[0],false);assert.equal(stateSchema.safeParse({...initial(),activeHome:s}).success,true);
});
test('An older active home snapshot cannot resurrect an explicitly completed movement session',()=>{
 const b=initial(),plan=homeDraft(options('yoga')),active=beginHome(plan,1000),done={...active,end:3000};
 b.activeHome=active;const l={...b,activeHome:null,homeHistory:[done]},r={...b};const merged=mergeTrainingStates(b,l,r,{automatic:true}).data!;
 assert.equal(merged.activeHome,null);assert.equal(merged.homeHistory?.length,1);
});

test('New drafts vary their exercise selection without violating exclusions or exact equipment',()=>{
 for(const kind of ['pilates','yoga','strength','mobility'] as const){const combinations=new Set(Array.from({length:12},(_,i)=>homeDraft({...options(kind),exclude:['hands']},100000+i*937).steps.map(s=>s.exerciseId).join(',')));assert.ok(combinations.size>=6);}
 assert.equal(new Set(homeCatalog.map(e=>e.id)).size,homeCatalog.length);assert.ok(homeCatalog.length>=47);
});

test('Every selectable home exercise has its own photographic sprite and thumbnail',()=>{for(const e of homeCatalog)for(const suffix of ['-three-phases.webp','-thumb.webp']){const path=new URL('../public/exercise-media/home/'+e.id+suffix,import.meta.url);assert.ok(existsSync(path),e.id+suffix);assert.ok(statSync(path).size>1000);}});

test('Difficulty changes exercise requirements; hard main exercises never contain light variants',()=>{
 for(const kind of ['pilates','yoga','strength','mobility'] as const)for(const intensity of ['light','medium','hard'] as const){const o={...options(kind),intensity};const p=homeDraft(o,2345);const used=p.steps.map(s=>homeCatalog.find(e=>e.id===s.exerciseId)!);const rank={light:1,medium:2,hard:3};assert.ok(used.every(e=>rank[e.difficulty||'light']<=rank[intensity]));if(intensity!=='light')assert.ok(used.some(e=>e.difficulty===intensity));if(intensity==='hard')assert.ok(used.filter(e=>e.id!=='seated-breath').every(e=>e.difficulty!=='light'));assert.ok(p.steps.reduce((s,e)=>s+e.seconds,0)<=o.minutes*60);}
 assert.throws(()=>homeDraft({...options('yoga'),intensity:'hard',exclude:['legs']}),/wenige|fehlen/);
});
test('Profile preferences survive account validation without injury or exclusion fields',()=>{
 const preferences={...defaultHomePreferences,intensity:'hard',kind:'yoga',bands:['mini'],injury:true,exclude:['legs']};const result=stateSchema.parse({...initial(),homePreferences:preferences});assert.equal(result.homePreferences?.intensity,'hard');assert.deepEqual(result.homePreferences?.bands,['mini']);assert.equal('injury' in result.homePreferences!,false);assert.equal('exclude' in result.homePreferences!,false);
 assert.equal(stateSchema.safeParse({...initial(),homePreferences:{...preferences,intensity:'impossible'}}).success,false);
});
test('Templates adapt to preferences and equipment and remain deterministic for the same choices',()=>{
 const o={...options('pilates'),intensity:'medium' as const};const a=homeTemplate(o,'core'),b=homeTemplate(o,'core');assert.deepEqual(a.steps.map(s=>[s.exerciseId,s.seconds,s.reps,s.side]),b.steps.map(s=>[s.exerciseId,s.seconds,s.reps,s.side]));assert.notEqual(a.id,b.id);assert.ok(a.steps.every(s=>homeEligible(o).some(e=>e.id===s.exerciseId)));assert.equal(a.focus,'core');
});
test('Manual plans retain order, exact repetitions, times and paired sides; editing cannot mutate sessions',()=>{
 const o={...options('pilates'),intensity:'hard' as const};const blocks=[{id:'a',exerciseId:'single-bridge',sets:2,seconds:40,reps:7},{id:'b',exerciseId:'boat-bent',sets:1,seconds:25}];const p=homePlanFromBlocks(' My own plan ',o,blocks);assert.equal(p.name,'My own plan');assert.equal(p.steps.length,5);assert.deepEqual(p.steps.slice(0,4).map(s=>s.side),['Links','Rechts','Links','Rechts']);assert.ok(p.steps.slice(0,4).every(s=>s.reps===7&&s.seconds===40));assert.equal(new Set(p.steps.map(s=>s.id)).size,5);
 const active=beginHome(p),original=structuredClone(active);const changed=homePlanFromBlocks('Edited',o,[...blocks].reverse(),p);assert.equal(changed.id,p.id);assert.equal(changed.steps[0].exerciseId,'boat-bent');assert.deepEqual(active,original);assert.equal(homeBlocks(p)[0].sets,2);
 assert.throws(()=>homePlanFromBlocks('Bad',{...o,exclude:['legs']},blocks),/nicht/);assert.throws(()=>homePlanFromBlocks('Bad',o,[{...blocks[0],reps:101}]),/prüfen/);assert.throws(()=>homePlanFromBlocks('Bad',o,[{...blocks[0],seconds:0}]),/prüfen/);assert.notEqual(homePlanProblem(p,{...o,exclude:['legs']}),'');
});
test('Only explicitly entered actual repetitions are logged and completed records stay unchanged',()=>{
 const plan=homeDraft(options('pilates'),4321);let s=toggleHome(beginHome(plan,1000),2000);const logged=confirmHome(s,7000,9);assert.equal(logged.logs[0].reps,9);assert.equal(logged.logs[0].seconds,5);assert.equal(s.logs.length,0);const timeOnly=confirmHome(s,7000);assert.equal(timeOnly.logs[0].reps,undefined);assert.throws(()=>confirmHome(s,7000,0),/tatsächlich/);assert.equal(stateSchema.safeParse({...initial(),activeHome:logged}).success,true);
});

test('Legacy plans infer their actual level and do not lose access when difficulty labels are added',()=>{const p={id:'old',name:'Existing',kind:'strength' as const,steps:[{id:'one',exerciseId:'knee-pushup',seconds:60,side:'Beide' as const,reps:8}],createdAt:0};assert.equal(homePlanIntensity(p),'medium');assert.equal(homePlanProblem(p,options()),'');assert.deepEqual(p.steps[0].reps,8);});
test('Real data minimization whitelists preferences and never retains injury or exclusion metadata',()=>{const p={...defaultHomePreferences,injury:true,exclude:['legs'],diagnosis:'not-for-storage'};const s=minimizeProfileData({...initial(),homePreferences:p});assert.equal('injury' in s.homePreferences!,false);assert.equal('exclude' in s.homePreferences!,false);assert.equal('diagnosis' in s.homePreferences!,false);assert.equal(s.homePreferences?.focus,'balanced');});

test('Forgetting saved preferences synchronizes without restoring unchanged remote answers',()=>{const base={...initial(),homePreferences:structuredClone(defaultHomePreferences)},local={...base,homePreferences:undefined};const result=mergeTrainingStates(base,local,structuredClone(base),{automatic:true});assert.equal(result.data?.homePreferences,undefined);assert.equal(base.homePreferences.kind,'pilates');});

test('Personal focus changes compatible main exercise priorities rather than only the plan title',()=>{const core=homeTemplate(options('pilates'),'core'),mobility=homeTemplate(options('pilates'),'mobility');const ids=(p:typeof core)=>new Set(p.steps.filter(s=>s.exerciseId!=='seated-breath').map(s=>s.exerciseId));assert.notDeepEqual(ids(core),ids(mobility));assert.ok(mobility.steps.some(s=>homeCatalog.find(e=>e.id===s.exerciseId)?.kinds.includes('mobility')));});
