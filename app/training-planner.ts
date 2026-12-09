import {minimizeProfileData} from './data-minimization.ts';
import {library,item,uid,comparable,type Item,type State,type Session} from './model.ts';
import {emptyExtras} from './extensions.ts';
import {baseRest} from './personal-rest.ts';
import {coachedPlan} from './training-coach.ts';
import {type PlannerProfile,type Equipment,type PainRegion,type TrainingGuide} from './planner-types.ts';
export type Slot='knee'|'hip'|'push'|'pull'|'vertical'|'core'|'shoulder'|'curl'|'triceps'|'calf';
type Candidate={id:string,slot:Slot,needs:Equipment[],zones:PainRegion[],level:number};
const upper:PainRegion[]=['shoulder','elbow','wrist'],lower:PainRegion[]=['hip','knee','ankle','back'];
const candidate=(id:string,slot:Slot,needs:Equipment[],zones:PainRegion[],level=0):Candidate=>({id,slot,needs,zones,level});
/** Deliberately curated: requirements include supports and anchors, not just the named implement. */
export const plannerCatalog:Candidate[]=[
 candidate('legpress','knee',['machine'],lower),candidate('egym-m9','knee',['egym'],lower),candidate('goblet','knee',['dumbbell'],[...lower,'shoulder','wrist'],1),candidate('squat','knee',['barbell','rack'],[...lower,...upper],2),candidate('gym-48-0','knee',[],lower),candidate('extra-trx-squat','knee',['trx'],[...lower,...upper]),candidate('extra-band-squat','knee',['band'],[...lower,'shoulder','wrist'],1),
 candidate('gym-56-0','hip',[],['hip','back','knee']),candidate('egym-m4','hip',['egym'],['hip','knee']),candidate('gym-50-0','hip',['dumbbell'],[...lower,...upper],1),candidate('rdl','hip',['barbell'],[...lower,...upper],2),candidate('extra-band-good-morning','hip',['band'],['hip','back','shoulder'],1),
 candidate('chest','push',['machine'],[...upper,'back']),candidate('egym-m5','push',['egym'],[...upper,'back']),candidate('gym-1-3','push',['dumbbell'],[...upper,'back'],1),candidate('bench','push',['barbell','bench','rack'],[...upper,'back'],2),candidate('extra-kneeling-pushup','push',[],[...upper,'back','knee']),candidate('gym-6-0','push',[],[...upper,'back'],1),candidate('extra-band-chest-press','push',['band'],[...upper,'back']),candidate('extra-trx-chest-press','push',['trx'],[...upper,'back'],1),
 candidate('row','pull',['cable'],[...upper,'back']),candidate('egym-m6','pull',['egym'],[...upper,'back']),candidate('gym-13-0','pull',['dumbbell','bench'],[...upper,'back'],1),candidate('gym-13-1','pull',['dumbbell'],[...upper,'back','hip','knee'],1),candidate('extra-band-row','pull',['band'],[...upper,'back']),candidate('extra-trx-row','pull',['trx'],[...upper,'back']),
 candidate('lat','vertical',['cable'],[...upper,'back']),candidate('egym-m7','vertical',['egym'],[...upper,'back']),candidate('extra-band-lat-pulldown','vertical',['band'],[...upper,'back']),
 candidate('gym-68-2','core',[],['hip','back']),candidate('gym-65-0','core',[],['back']),candidate('egym-m2','core',['egym'],['back','hip']),
 candidate('shoulderm','shoulder',['machine'],[...upper,'back'],1),candidate('shoulder','shoulder',['dumbbell'],[...upper,'back'],1),candidate('egym-m17','shoulder',['egym'],[...upper,'back'],1),candidate('gym-23-0','shoulder',['dumbbell'],upper,1),candidate('extra-band-lateral-raise','shoulder',['band'],upper,1),
 candidate('curl','curl',['dumbbell'],upper),candidate('extra-band-curl','curl',['band'],upper),candidate('egym-m15','curl',['egym'],upper),
 candidate('triceps','triceps',['cable'],upper),candidate('extra-band-triceps','triceps',['band'],upper),candidate('egym-m18','triceps',['egym'],upper),
 candidate('extra-bodyweight-calfraise','calf',[],['ankle','knee']),candidate('gym-62-0','calf',['dumbbell'],['ankle','knee','wrist']),candidate('egym-m16','calf',['egym'],['ankle','knee'])
];
export type PlannedDay={plan:State['plans'][number],estimatedMinutes:number,reasons:Record<string,string>,gaps:Slot[]};
export type PlanDraft={profile:PlannerProfile,days:PlannedDay[],frequency:number,split:string,notes:string[],blocked:boolean};
const slotNames:Record<Slot,string>={knee:'Kniebeuge / Beine',hip:'Hüftstreckung / Beinrückseite',push:'Drücken',pull:'Rudern',vertical:'Ziehen von oben',core:'Rumpf',shoulder:'Schulter',curl:'Bizeps',triceps:'Trizeps',calf:'Waden'};
export function normalizePlanner(p:PlannerProfile):PlannerProfile{
 if(!['new','returning','regular','advanced'].includes(p.experience)||!['Muskelaufbau','Kraft','Abnehmen','Allgemeine Fitness'].includes(p.goal)||!['Studio','Zuhause','Beides'].includes(p.place)||!['auto','full','upperlower','ppl'].includes(p.split)||!['none','mild','acute'].includes(p.painLevel))throw Error('Bitte die Auswahl prüfen.');
 if(!Number.isInteger(p.days)||p.days<1||p.days>6||![20,30,45,60,75,90].includes(p.minutes))throw Error('Trainingstage und Dauer prüfen.');
 if(p.bodyWeight!==undefined&&(!Number.isFinite(p.bodyWeight)||p.bodyWeight<20||p.bodyWeight>500))throw Error('Das freiwillige Körpergewicht bitte prüfen.');
 const allowedEquipment=['machine','cable','dumbbell','barbell','bench','rack','band','trx','egym'],allowedPain=['shoulder','elbow','wrist','back','hip','knee','ankle'];
 if(p.equipment.some(e=>!allowedEquipment.includes(e))||p.pain.some(e=>!allowedPain.includes(e)))throw Error('Ausstattung oder Einschränkungen prüfen.');
 return {...p,equipment:[...new Set(p.equipment)],pain:[...new Set(p.pain)],painLevel:p.pain.length?p.painLevel:'none',focus:p.focus.filter(x=>['Brust','Rücken','Beine','Schultern','Arme'].includes(x)).slice(0,2),restrictions:p.restrictions.trim().slice(0,1000)};
}
export function plannerAlternatives(profile:PlannerProfile,slot:Slot){const p=normalizePlanner(profile);return plannerCatalog.filter(c=>c.slot===slot&&c.needs.every(n=>p.equipment.includes(n))&&!c.zones.some(z=>p.pain.includes(z))&&(p.experience!=='new'||c.level<2)&&library.some(e=>e.id===c.id));}
export const exerciseSlot=(id:string)=>plannerCatalog.find(c=>c.id===id)?.slot;
export function estimateDay(items:Item[],minutes:number){const warmup=minutes<=30?3:5;return Math.ceil(warmup+items.reduce((n,i)=>n+(i.sets*i.max*3+Math.max(0,i.sets-1)*i.rest+45)/60,0));}
function recentItem(state:State,id:string){return [...state.history].filter(s=>s.end!==undefined&&!s.lighterTraining).sort((a,b)=>b.start-a.start).flatMap(s=>s.items).find(i=>i.exerciseId===id&&i.logs.some(l=>l.kind==='Arbeit'&&l.side==='Beide'));}
function preferred(profile:PlannerProfile,state:State,slot:Slot,variant:number){
 const options=plannerAlternatives(profile,slot).map((c,n)=>{const known=profile.useHistory&&recentItem(state,c.id);let score=n*.1+(profile.experience==='new'?c.level*5:0)-(known?8:0);if(profile.experience==='advanced'&&c.level===2)score-=3;return {c,score};}).sort((a,b)=>a.score-b.score);
 return options[profile.experience==='advanced'&&variant%2===1&&options.length>1&&options[1].score-options[0].score<1?1:0]?.c;
}
function createItem(profile:PlannerProfile,state:State,c:Candidate){
 const novice=['new','returning'].includes(profile.experience),strength=profile.goal==='Kraft'&&!novice;
 let i:Item={...item(c.id),sets:novice?2:3,min:strength?6:novice?10:8,max:strength?8:12,weight:0,usePlannedWeight:true};
 i.rest=Math.max(baseRest(i),strength?180:0);i.targetReps=i.min;
 if(profile.useHistory){const old=recentItem(state,c.id),logs=old?.logs.filter(l=>l.kind==='Arbeit'&&l.side==='Beide');if(old&&logs?.length&&logs.every(l=>l.weight===logs[0].weight))i={...i,mode:old.mode,machine:old.machine,note:old.note,weight:logs[0].weight};}
 return i;
}
export function generateTrainingPlan(profile:PlannerProfile,state:State):PlanDraft{
 const p=normalizePlanner(profile),notes:string[]=[];
 if(p.painLevel==='acute')return {profile:p,days:[],frequency:0,split:'Noch kein Trainingsentwurf',notes:['Bei akuten, stechenden oder zunehmenden Schmerzen pausieren und fachlich abklären lassen. Die App erstellt dafür keinen automatischen Plan.'],blocked:true};
 const novice=['new','returning'].includes(p.experience),frequency=novice?Math.min(4,p.days):p.days;
 if(frequency<p.days)notes.push(`Für deinen Einstieg planen wir ${frequency} Krafttage statt ${p.days}. Die übrigen Tage bleiben für Erholung oder selbst gewählte Bewegung frei.`);
 let split=p.split==='auto'?(frequency<=3?'full':frequency===4?'upperlower':'ppl'):p.split;
 if(p.split==='auto'&&split==='upperlower'&&['push','pull','vertical','shoulder','curl','triceps'].filter(slot=>plannerAlternatives(p,slot as Slot).length>0).length<3){split='full';notes.push('Für getrennte Oberkörpertage fehlt passende Ausstattung. Wir zeigen stattdessen wechselnde Ganzkörpertage mit den verfügbaren Übungen.');}
 if(split==='ppl'&&frequency<3||split==='upperlower'&&frequency<2){split='full';notes.push('Für die gewählte Wochenhäufigkeit nutzen wir Ganzkörper statt eines zu selten wiederholten Splits.');}
 if(p.pain.length)notes.push('Die gewählten Körperbereiche sind konservativ ausgeschlossen. Der Entwurf ist eingeschränkt und keine medizinische Trainingsfreigabe.');
 if(p.restrictions)notes.push('Freitext wird als private Notiz gespeichert. Fachliche Vorgaben musst du vor dem Übernehmen selbst mit dem Entwurf abgleichen.');
 if(p.goal==='Abnehmen')notes.push('Der Kraftplan unterstützt regelmäßige Bewegung und den Erhalt deiner Kraft. Er verspricht keinen bestimmten Gewichtsverlust.');
 if(frequency===1)notes.push('Eine Einheit ist ein Anfang. Wenn es später zeitlich passt, kannst du eine zweite Kraft-Einheit ergänzen.');
 if(p.equipment.includes('band')||p.equipment.includes('trx'))notes.push('Bänder und Schlingentrainer brauchen eine geeignete, sicher befestigte Verankerung.');
 const full:Slot[][]=[['knee','pull','push','hip','core','vertical','calf'],['hip','vertical','push','knee','core','pull','calf'],['knee','pull','push','hip','core','shoulder','calf']];
 const upper:Slot[]=['push','pull','vertical','shoulder','curl','triceps'],lower:Slot[]=['knee','hip','core','calf'];
 const ppl:Slot[][]=[['push','shoulder','triceps','core'],['pull','vertical','curl','core'],lower,upper,lower,['pull','push','core','calf']];
 const days=Array.from({length:frequency},(_,n):PlannedDay=>{
  let slots=[...(split==='full'?full[n%3]:split==='upperlower'?(n%2?lower:upper):ppl[frequency===6?n%3:n%6])];
  const focusSlots:Slot[]=p.focus.flatMap(f=>f==='Brust'?['push' as Slot]:f==='Rücken'?['pull' as Slot,'vertical' as Slot]:f==='Beine'?['knee' as Slot,'hip' as Slot]:f==='Schultern'?['shoulder' as Slot]:['curl' as Slot,'triceps' as Slot]);
  // Focus moves one already planned movement forward; it never removes the other foundations.
  if(!novice&&focusSlots.some(f=>slots.includes(f))){const selected=slots.find(s=>focusSlots.includes(s))!;slots=[selected,...slots.filter(s=>s!==selected)];}
  const max=p.minutes<=20?3:p.minutes<=30?4:p.minutes<=45?5:6,chosen:Candidate[]=[],gaps:Slot[]=[];
  for(const slot of slots){if(chosen.length>=max)break;const c=preferred(p,state,slot,n);if(c&&!chosen.some(x=>x.id===c.id))chosen.push(c);else if(!c)gaps.push(slot);}
  let items=chosen.map(c=>createItem(p,state,c));
  while(items.length&&estimateDay(items,p.minutes)>p.minutes){const idx=items.map((i,n)=>({i,n})).reverse().find(({i})=>i.sets>1)?.n;if(idx!==undefined)items[idx].sets--;else if(items.length>2)items.pop();else break;}
  const reasons=Object.fromEntries(items.map(i=>{const c=chosen.find(c=>c.id===i.exerciseId)!;return [i.id,`${slotNames[c.slot]} · ${p.experience==='new'?'überschaubarer Einstieg':p.goal==='Kraft'?'Kraftschwerpunkt':p.goal==='Muskelaufbau'?'Wiederholungen vor dem nächsten Gewichtsschritt':'regelmäßig und kontrolliert trainieren'}. ${c.needs.length?'Passt zu deiner ausgewählten Ausstattung.':'Ohne zusätzliches Trainingsgerät.'}${p.useHistory&&recentItem(state,c.id)?' Vorhandene Werte dieser Übung berücksichtigt.':' Das Arbeitsgewicht findest du im Training; es wird nicht aus deinem Körpergewicht berechnet.'}`];}));
  const label=split==='full'?(frequency===3?['Ganzkörper · Beine & Drücken','Ganzkörper · Rücken & Hüfte','Ganzkörper · Rumpf & Technik'][n]:'Ganzkörper'):split==='upperlower'?(n%2?'Unterkörper':'Oberkörper'):['Drücken','Ziehen','Beine','Oberkörper','Beine','Ergänzung'][frequency===6?n%3:n%6];
  return {plan:{id:uid(),name:`${label} ${String.fromCharCode(65+n)}`,items},estimatedMinutes:estimateDay(items,p.minutes),reasons,gaps};
 });
 if(days.some(d=>d.plan.items.length<2)){notes.push('Mit dieser Kombination aus Ausstattung und Einschränkungen ist kein vollständiger Entwurf möglich. Auswahl prüfen oder fachlich unterstützen lassen.');return {profile:p,days,frequency,split,notes,blocked:true};}
 const gaps=[...new Set(days.flatMap(d=>d.gaps))];if(gaps.length)notes.push(`Aktuell nicht abgedeckt: ${gaps.map(g=>slotNames[g]).join(', ')}. Der eingeschränkte Entwurf enthält nur verfügbare Übungen.`);
 if(frequency===4&&split==='upperlower')notes.unshift('Vier Tage, zwei Schwerpunkte: z. B. Montag Oberkörper, Dienstag Unterkörper, Donnerstag Oberkörper, Freitag Unterkörper. Jede große Muskelgruppe kommt wiederholt vor.');
 if(frequency===3&&split==='full')notes.unshift('Drei unterschiedliche Ganzkörpertage: z. B. Montag, Mittwoch und Freitag. Du übst die Grundbewegungen regelmäßig; der Schwerpunkt wechselt.');
 if(split==='ppl'&&frequency===3)notes.unshift('Beim 3er-Split trainierst du Drücken, Ziehen und Beine an je einem Tag. Jede Muskelgruppe wird dadurch seltener geübt als bei drei Ganzkörpertagen.');
 notes.push('Dauer ist eine Schätzung inklusive kurzer Aufwärmzeit und Satzpausen. Trainingstage möglichst mit Erholung dazwischen verteilen.');
 return {profile:p,days,frequency,split:split==='full'?'Ganzkörper':split==='upperlower'?'Ober- / Unterkörper':'Drücken / Ziehen / Beine',notes,blocked:false};
}
export function acceptTrainingPlan(state:State,draft:PlanDraft,options:{replace?:boolean,acknowledged?:boolean,now?:number}={}):State{
 if(draft.blocked||!draft.days.length)throw Error('Dieser Entwurf kann nicht übernommen werden.');const p=normalizePlanner(draft.profile);
 if((p.pain.length||p.restrictions)&&!options.acknowledged)throw Error('Bitte den eingeschränkten Entwurf und fachliche Vorgaben zuerst prüfen.');
 for(const day of draft.days)for(const i of day.plan.items){const slot=exerciseSlot(i.exerciseId);if(!slot||!plannerAlternatives(p,slot).some(c=>c.id===i.exerciseId))throw Error('Eine Übung passt nicht mehr zu deinen Angaben.');if(i.min<1||i.max<i.min||i.sets<1||i.sets>20)throw Error('Die Satzvorgaben bitte prüfen.');}
 const next=structuredClone(state),now=options.now??Date.now(),plans=draft.days.map(d=>structuredClone(d.plan));
 if(!options.replace&&next.plans.length+plans.length>26)throw Error('Es sind höchstens 26 Vorlagen möglich. Entferne Vorlagen oder sichere die bisherigen Abläufe.');
 if(options.replace&&next.active)throw Error('Beende zuerst dein laufendes Training, bevor du bestehende Vorlagen ersetzt.');
 if(options.replace&&next.plans.length){next.archivedPlans??=[];next.archivedPlans.push({id:uid(),at:now,plans:next.plans,active:null});next.plans=[];next.next=0;}
 next.plans.push(...plans);next.setupVersion=2;next.profile={...next.profile,goal:p.goal,days:draft.frequency,place:p.place};
 next.guide={version:1,profile:p,createdAt:now,planIds:plans.map(p=>p.id),help:p.experience==='new'||p.experience==='returning',tourDone:false,seenExercises:[],dismissedSuggestions:[]};
 next.extras??=emptyExtras();next.extras.experience={new:'Neu dabei',returning:'Wiedereinstieg',regular:'Regelmäßig dabei',advanced:'Fortgeschritten'}[p.experience];next.extras.minutes=p.minutes;next.extras.restrictions='';

 if(p.useHistory)next.plans=next.plans.map(plan=>next.guide!.planIds.includes(plan.id)?coachedPlan(next,plan):plan);
 return minimizeProfileData(next);
}
export function nextExerciseSuggestion(state:State){
 const guide=state.guide;if(!guide||guide.profile.pain.length||guide.profile.painLevel!=='none'||guide.profile.restrictions)return undefined;
 const recent=state.history.filter(s=>s.end!==undefined&&s.start>=guide.createdAt&&guide.planIds.includes(s.planId)).sort((a,b)=>b.start-a.start).slice(0,3);
 if(recent.length<3||recent[0].start-recent[2].start<6*86400000||recent.some(s=>s.lighterTraining||['Schwer','Erschöpft'].includes(s.feeling||'')||s.items.filter(i=>i.status!=='skipped').some(i=>i.logs.filter(l=>l.kind==='Arbeit').length<i.sets)))return undefined;
 for(const plan of state.plans.filter(p=>guide.planIds.includes(p.id))){
  const confirmations=state.history.filter(s=>s.end!==undefined&&s.start>=guide.createdAt&&s.planId===plan.id).sort((a,b)=>b.start-a.start).slice(0,3);
  if(confirmations.length<3||confirmations[0].start-confirmations[2].start<6*86400000||confirmations.some(s=>s.lighterTraining||['Schwer','Erschöpft'].includes(s.feeling||'')||!plan.items.every(i=>{const matches=s.items.filter(x=>comparable(x,i));return matches.length===1&&matches[0].logs.filter(l=>l.kind==='Arbeit'&&l.reps>=i.min&&l.rir!=='0'&&(!l.rpe||l.rpe<=9)).length>=i.sets;})))continue;
  for(const slot of ['pull','hip','core','shoulder','curl','calf'] as Slot[]){if(plan.items.some(i=>exerciseSlot(i.exerciseId)===slot))continue;const c=plannerAlternatives(guide.profile,slot).find(c=>!plan.items.some(i=>i.exerciseId===c.id)&&!guide.dismissedSuggestions.includes(plan.id+':'+c.id));if(c&&plan.items.length<7){const added=createItem(guide.profile,state,c),items=[...plan.items,added];if(estimateDay(items,guide.profile.minutes)<=guide.profile.minutes)return {key:plan.id+':'+c.id,planId:plan.id,item:added,name:library.find(e=>e.id===c.id)!.name,reason:'Drei vollständige Einheiten über mindestens eine Woche bestätigt. Wenn du dich mit deinem Ablauf wohlfühlst, kannst du diese Ergänzung ausprobieren.'};}}}
 return undefined;
}
export function calibrateTrainingLoad(session:Session,choice:'lighter'|'fits'|'heavier',step:number){
 const next=structuredClone(session),i=next.items[next.current],logs=i?.logs.filter(l=>l.kind==='Arbeit');if(!i||next.paused||!next.restPending||logs?.length!==1)throw Error('Die Gewichtswahl ist nach dem ersten bestätigten Arbeitssatz möglich.');
 const e=library.find(e=>e.id===i.exerciseId);if(!['Maschine','Kurzhantel','Langhantel','Kabelzug'].includes(e?.equipment||'')||i.mode!=='Standard'||i.loadKind==='bodyweight')throw Error('Die Belastung dieser Übung stellst du über die Ausführung oder am Gerät ein.');
 if(!Number.isFinite(step)||step<=0||step>100)throw Error('Gewichtsschritt prüfen.');
 const weight=Math.round(Math.max(0,Math.min(2000,logs[0].weight+(choice==='lighter'?-step:choice==='heavier'?step:0)))*100)/100;
 i.setTargets=Array.from({length:i.sets},(_,n)=>({...((i.setTargets?.[n])||{min:i.min,max:i.max,rest:i.rest}),weight:n<logs.length?logs[n].weight:weight}));i.weight=weight;i.usePlannedWeight=true;return next;
}
