import {homeCatalog,homeKinds,homeIntensityLabels,type HomeKind,type BandKind,type LoadZone,type HomeIntensity,type HomeFocus,type HomeExercise} from './home-catalog.ts';
export type HomePreferences={version:1,kind:HomeKind,minutes:10|15|20|30,intensity:HomeIntensity,focus:HomeFocus,experience:'new'|'regular'|'experienced',bands:BandKind[],anchor:boolean};
export const defaultHomePreferences:HomePreferences={version:1,kind:'pilates',minutes:15,intensity:'light',focus:'balanced',experience:'new',bands:[],anchor:false};
export type HomeStep={id:string,exerciseId:string,seconds:number,reps?:number,side:'Beide'|'Links'|'Rechts'};
export type HomePlan={id:string,name:string,kind:HomeKind,intensity?:HomeIntensity,focus?:HomeFocus,steps:HomeStep[],createdAt:number};
export type HomeSession={id:string,plan:HomePlan,start:number,end?:number,current:number,elapsedMs:number,runningSince:number|null,logs:{id:string,stepId:string,seconds:number,reps?:number,at:number}[]};
export type HomeOptions={kind:HomeKind,minutes:number,intensity?:HomeIntensity,focus?:HomeFocus,bands:BandKind[],anchor:boolean,exclude:LoadZone[],injury:boolean,cleared:boolean};
export type HomeBlock={id:string,exerciseId:string,sets:number,seconds:number,reps?:number};
export const homeFocusLabels:Record<HomeFocus,string>={balanced:'Ganzkörper',core:'Rumpf & Kontrolle',mobility:'Beweglich & ruhig'};
export const intensityRank:Record<HomeIntensity,number>={light:1,medium:2,hard:3};
const coreIds=new Set(['pelvic-tilt','heel-slide','knee-opening','pilates-march','deadbug-arms','pilates-chestlift','heel-press','bridge','mini-bridge','bird-dog-arm','bird-dog-full','deadbug-tap','single-bridge','side-plank-full','boat-bent']);
const mobilityIds=new Set(['seated-breath','cat-cow','mountain','seated-side','seated-turn','shoulder-circles','supported-tree','sphinx','child-pose','seated-forward','seated-eagle','standing-reach','lying-butterfly','ankle-circles','neck-turn','wrist-circles','low-lunge','down-dog','hip-switch','lunge-rotation']);
export function homeEligible(o:HomeOptions){
 if(o.injury&&!o.cleared)throw Error('Bei einer Verletzung erstellen wir erst dann einen Entwurf, wenn die erlaubten Belastungen fachlich geklärt sind.');
 const rank=intensityRank[o.intensity||'light'];
 return homeCatalog.filter(e=>e.kinds.includes(o.kind)&&intensityRank[e.difficulty||'light']<=rank&&(!e.band||o.bands.includes(e.band))&&(!e.anchor||o.anchor)&&!e.zones.some(z=>o.exclude.includes(z)));
}
export function homeDraft(o:HomeOptions,now=Date.now()):HomePlan{
 if(![10,15,20,30].includes(o.minutes))throw Error('Bitte eine verfügbare Dauer wählen.');
 const choices=homeEligible(o),level=o.intensity||'light',focus=o.focus||'balanced';
 if(choices.length<3)throw Error('Mit diesen Ausschlüssen stehen zu wenige passende Übungen bereit. Bitte keine ausgeschlossenen Belastungen nur für einen vollständigen Plan wieder einschalten.');
 if(level!=='light'&&!choices.some(e=>e.difficulty===level))throw Error('Für diese Stufe fehlen passende Übungen mit deinen Vorgaben. Ändere die Stufe oder stelle den Ablauf selbst zusammen; ausgeschlossene Belastungen bleiben ausgeschlossen.');
 let seed=(now>>>0)||1;const pool=choices.filter(e=>e.id!=='seated-breath'&&(level!=='hard'||intensityRank[e.difficulty||'light']>=2));
 if(pool.length<3)throw Error('Für diese Stufe stehen mit deinen Vorgaben zu wenige passende Hauptübungen bereit. Bitte passe die Stufe an oder erstelle einen eigenen Plan.');
 for(let i=pool.length-1;i>0;i--){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const j=(seed>>>0)%(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
 const score=(e:HomeExercise)=>(e.difficulty===level?20:0)+(focus==='core'&&coreIds.has(e.id)||focus==='mobility'&&(mobilityIds.has(e.id)||e.kinds.includes('mobility'))?10:0);
 pool.sort((a,b)=>score(b)-score(a));
 const selected=pool.slice(0,6),breath=choices.find(e=>e.id==='seated-breath');
 const steps:HomeStep[]=[],budget=o.minutes*60;let planned=0;
 const append=(e:HomeExercise)=>{const seconds=e.reps?60:Math.min(e.seconds,level==='hard'?30:45),sides:HomeStep['side'][]=e.bothSides?['Links','Rechts']:['Beide'];if(planned+seconds*sides.length>budget||steps.length+sides.length>100)return false;for(const side of sides)steps.push({id:crypto.randomUUID(),exerciseId:e.id,seconds,...(e.reps?{reps:e.reps}:{}),side});planned+=seconds*sides.length;return true;};
 if(breath)append(breath);
 for(let round=0;round<4;round++)for(const e of selected)append(e);
 if(breath)append(breath);
 if(!steps.length)throw Error('Kein passender Ablauf verfügbar.');
 return {id:crypto.randomUUID(),name:`${homeKinds[o.kind]} · ${homeIntensityLabels[level]} · ${o.minutes} Min.`,kind:o.kind,intensity:level,focus,steps,createdAt:now};
}
export function homeTemplate(o:HomeOptions,focus:HomeFocus):HomePlan{const p=homeDraft({...o,focus},['balanced','core','mobility'].indexOf(focus)*937+12345);return {...p,id:crypto.randomUUID(),createdAt:Date.now(),name:`${homeKinds[o.kind]} · ${homeFocusLabels[focus]}`};}
export function homeBlocks(plan:HomePlan):HomeBlock[]{const groups=new Map<string,HomeStep[]>();for(const step of plan.steps)groups.set(step.exerciseId,[...(groups.get(step.exerciseId)||[]),step]);return [...groups.entries()].map(([exerciseId,steps])=>({id:crypto.randomUUID(),exerciseId,sets:Math.max(1,Math.ceil(steps.length/(homeCatalog.find(e=>e.id===exerciseId)?.bothSides?2:1))),seconds:steps[0].seconds,...(steps[0].reps?{reps:steps[0].reps}:{})}));}
export function homePlanFromBlocks(name:string,o:HomeOptions,blocks:HomeBlock[],original?:HomePlan):HomePlan{
 if(!name.trim()||name.trim().length>200)throw Error('Bitte einen Plannamen mit höchstens 200 Zeichen wählen.');
 const eligible=new Set(homeEligible(o).map(e=>e.id));
 if(!blocks.length||blocks.length>20)throw Error('Wähle zwischen einer und 20 Übungen.');
 const steps:HomeStep[]=[];
 for(const b of blocks){const e=homeCatalog.find(e=>e.id===b.exerciseId);if(!e||!eligible.has(e.id))throw Error('Eine Übung passt nicht zu deiner Stufe, Ausrüstung oder den Ausschlüssen. Bitte tausche sie aus.');if(!Number.isInteger(b.sets)||b.sets<1||b.sets>8||!Number.isInteger(b.seconds)||b.seconds<10||b.seconds>600||b.reps!==undefined&&(!Number.isInteger(b.reps)||b.reps<1||b.reps>100))throw Error('Bitte Durchgänge, Sekunden und Wiederholungen prüfen.');for(let n=0;n<b.sets;n++)for(const side of (e.bothSides?['Links','Rechts']:['Beide']) as HomeStep['side'][])steps.push({id:crypto.randomUUID(),exerciseId:e.id,seconds:b.seconds,...(b.reps!==undefined?{reps:b.reps}:{}),side});}
 if(steps.length>100)throw Error('Maximal 100 Abschnitte sind möglich. Reduziere die Durchgänge.');
 return {id:original?.id||crypto.randomUUID(),name:name.trim(),kind:o.kind,intensity:o.intensity||'light',focus:o.focus||'balanced',createdAt:original?.createdAt||Date.now(),steps};
}
export function homePlanIntensity(plan:HomePlan):HomeIntensity{return plan.intensity||plan.steps.reduce<HomeIntensity>((level,step)=>{const difficulty=homeCatalog.find(e=>e.id===step.exerciseId)?.difficulty||'light';return intensityRank[difficulty]>intensityRank[level]?difficulty:level;},'light');}
export function homePlanProblem(plan:HomePlan,o:HomeOptions){try{const eligible=new Set(homeEligible({...o,kind:plan.kind,intensity:homePlanIntensity(plan)}).map(e=>e.id));return plan.steps.some(s=>!eligible.has(s.exerciseId))?'Dieser Plan enthält Übungen, die nicht zu deiner aktuellen Ausrüstung oder den Ausschlüssen passen. Bitte bearbeite den Plan.':'';}catch(e){return (e as Error).message;}}
export function beginHome(plan:HomePlan,now=Date.now()):HomeSession{return {id:crypto.randomUUID(),plan:structuredClone(plan),start:now,current:0,elapsedMs:0,runningSince:null,logs:[]};}
export function homeElapsed(s:HomeSession,now=Date.now()){return Math.max(0,s.elapsedMs+(s.runningSince===null?0:Math.max(0,now-s.runningSince)));}
export function toggleHome(s:HomeSession,now=Date.now()):HomeSession{if(s.end!==undefined)return s;return {...s,elapsedMs:homeElapsed(s,now),runningSince:s.runningSince===null?now:null};}
export function confirmHome(s:HomeSession,now=Date.now(),reps?:number):HomeSession{
 const step=s.plan.steps[s.current];if(!step||s.end!==undefined||s.logs.some(l=>l.stepId===step.id))return s;
 if(reps!==undefined&&(!Number.isInteger(reps)||reps<1||reps>100))throw Error('Bitte 1 bis 100 tatsächlich ausgeführte Wiederholungen eintragen.');
 const elapsed=homeElapsed(s,now);if(elapsed<1000)throw Error('Starte die Übung und bestätige sie erst nach der Durchführung.');
 const current=s.current+1;return {...s,current,elapsedMs:0,runningSince:null,logs:[...s.logs,{id:crypto.randomUUID(),stepId:step.id,seconds:Math.floor(elapsed/1000),...(reps!==undefined?{reps}:{}),at:now}],...(current>=s.plan.steps.length?{end:now}:{})};
}
