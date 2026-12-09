import {managedHistory} from './planner-history.ts';
import {baseRest,personalRest} from './personal-rest.ts';
import {savedWeightStep} from './training-shortcuts.ts';
import {isEgym} from './egym-catalog.ts';
import {itemLoadKind,setLoadKind,library,comparable,setTarget,type State,type Session,type WorkItem,type Item} from './model.ts';
export type Recommendation={itemId?:string,exerciseId:string,name:string,reason:string,weight:number,min:number,max:number,rest:number,targetReps?:number,change:boolean,canApply:boolean,action:'increase'|'reduce'|'rest'|'keep',previousWeight:number,previousRest:number};
const work=(i:WorkItem)=>i.logs.filter(l=>l.kind==='Arbeit');
const fmt=(n:number)=>n.toLocaleString('de-DE',{maximumFractionDigits:2});
export const suggestedRest=baseRest;
export function previousComparable(state:State,session:Session,i:Item){state={...state,history:managedHistory(state,session.planId)};const index=state.history.findIndex(s=>s.id===session.id);return state.history.map((s,n)=>({s,n})).filter(({s,n})=>s.id!==session.id&&(s.start<session.start||s.start===session.start&&(index<0||n<index))).sort((a,b)=>b.s.start-a.s.start||b.n-a.n).flatMap(({s})=>{const matches=s.items.filter(x=>comparable(x,i)&&work(x).length);return matches.length===1?[{session:s,item:matches[0]}]:[];})[0];}
const rested=(i:WorkItem)=>work(i).length>=2&&work(i).slice(0,-1).every(l=>l.restSeconds!==undefined&&l.restSeconds>=(l.plannedRestSeconds??i.rest)*.8);
const upper=(i:WorkItem)=>work(i).length>=i.sets&&work(i).every((l,n)=>l.reps>=setTarget(i,n).max&&(l.rir===''||Number(l.rir)>=1)&&(!l.rpe||l.rpe<=9));
export function recommendations(state:State,session:Session):Recommendation[]{
 return session.items.filter(i=>work(i).length).map(i=>{
 const logs=work(i),last=logs[0].weight,prior=previousComparable(state,session,i)?.item;
 const sameTargets=!i.setTargets||i.setTargets.every(t=>t.min===i.min&&t.max===i.max&&t.rest===i.rest&&(t.weight===undefined||t.weight===i.setTargets?.[0].weight)),uniform=logs.every(l=>l.weight===last&&l.side===logs[0].side&&setLoadKind(i,l)===setLoadKind(i,logs[0])),unique=session.items.filter(x=>comparable(x,i)).length===1;
 const bodyweight=itemLoadKind(i)==='bodyweight'||library.some(e=>e.id===i.exerciseId&&e.equipment==='Körpergewicht')&&!['pullup','extra-assisted-dip-machine'].includes(i.exerciseId);
 const supported=!isEgym(i.exerciseId)&&!library.find(e=>e.id===i.exerciseId&&e.equipment==='Digitaler Kabelzug')&&i.mode==='Standard'&&!['pullup','extra-assisted-dip-machine'].includes(i.exerciseId)&&(last>0||bodyweight);
 const full=logs.length>=i.sets,short=logs.slice(0,-1).some(l=>l.restSeconds!==undefined&&l.restSeconds<(l.plannedRestSeconds??i.rest)*.8),anyShort=short,laterDrop=logs.length>1&&logs[0].reps>=i.min&&logs.slice(1).some(l=>l.reps<i.min);
 const ex=[...library,...state.custom].find(e=>e.id===i.exerciseId),step=savedWeightStep(state,i)??(ex?.equipment==='Kurzhantel'?(last<10?1:2):2.5);
 const loadName=bodyweight&&last===0?'Eigengewicht':`${fmt(last)} kg`;
 let weight=last,rest=i.rest,action:Recommendation['action']='keep',reason=`${bodyweight?'Bleib bei deiner kontrollierten Körpergewichtsvariante':`Bleib bei ${loadName}`} und ${i.min}–${i.max} Wiederholungen. Versuche zuerst, in allen ${i.sets} Sätzen ${i.max} Wiederholungen sauber zu erreichen.`;
 if(session.lighterTraining)reason='Diese Einheit war bewusst leichter. Deine langfristigen Vorgaben bleiben erhalten; das nächste normale Training nutzt wieder deine reguläre Planung.';
 else if(!sameTargets)reason='Du hast unterschiedliche Satzvorgaben. Gewicht und Pausen bleiben je Satz erhalten; eine pauschale Anpassung wäre hier ungenau.';
 else if(!uniform||!unique)reason='Du hast unterschiedliche Lasten, Seiten oder Übungsvarianten erfasst; die Werte unterscheiden sich innerhalb dieser Einheit. Vergleiche die einzelnen Sätze; die App verändert die Vorgaben hier nicht pauschal.';
 else if(isEgym(i.exerciseId))reason='Dein EGYM-Gerät führt die Widerstandseinstellung. Nutze die Vorgabe am Display. Die App dokumentiert deine Werte nach Gerät, Modus und Seite und verändert das Gerätegewicht nicht automatisch.';
 else if(!supported)reason='Für diese Last oder diesen Gerätemodus bleibt deine eigene Vorgabe erhalten. Die Werte werden getrennt ausgewertet.';
 else if(!full)reason=`Du hast ${logs.length} von ${i.sets} Arbeitssätzen erfasst. Für eine automatische Änderung fehlen vollständige Vergleichswerte.`;
 else if(short&&laterDrop){rest=Math.max(i.rest,Math.min(300,Math.max(i.rest+30,suggestedRest(i))));action=rest>i.rest?'rest':'keep';reason=`Bei ${loadName} gingen die Wiederholungen von ${logs[0].reps} auf ${logs.at(-1)!.reps} zurück. Die erfassten Pausen waren teilweise kürzer als geplant. Teste ${rest} Sekunden Pause bei gleichem Gewicht; die Pause kann mitwirken, ist aber nicht als Ursache bewiesen.`;}
 else if(anyShort)reason=`Die bestätigte Pause war teilweise kürzer als ${i.rest} Sekunden. Bleib bei ${loadName} und halte zunächst die geplante Pause ein.`;
 else if(['Schwer','Erschöpft'].includes(session.feeling||''))reason=`Die Einheit war anstrengend. Bleib vorerst bei ${loadName} und richte dich nach deiner Tagesform.`;
 else if(!bodyweight&&logs[0].reps<i.min){weight=Math.max(0,Math.round((last-step)*100)/100);action='reduce';reason=`Bei ${loadName} hast du schon im ersten Satz nur ${logs[0].reps} statt mindestens ${i.min} Wiederholungen geschafft. Nimm beim nächsten Mal ${fmt(weight)} kg und arbeite wieder auf ${i.min}–${i.max} Wiederholungen hin.`;}
 else if(laterDrop&&rested(i)&&i.rest<300){rest=Math.min(300,Math.max(i.rest+30,suggestedRest(i)));action='rest';reason=`Der erste Satz lag im Ziel, spätere Sätze darunter. Teste bei unveränderten ${loadName} ${rest} Sekunden Pause statt ${i.rest}. Das ist ein Versuch zur Erholung, keine sichere Erklärung für den Rückgang.`;}
 else if(!bodyweight&&upper(i)&&rested(i)&&logs.length>=2){const planned=state.plans.find(p=>p.id===session.planId)?.items.find(x=>comparable(x,i));const atKnownLoad=(planned?.weight??i.weight)>=last&&(!prior||work(prior).every(l=>l.weight===last));const reserves=atKnownLoad&&logs.every(l=>l.rir!==''&&Number(l.rir)>=2&&(!l.rpe||l.rpe<=8));const consistent=atKnownLoad&&logs.length>=3&&logs.every(l=>l.rir===''&&!l.rpe);const repeated=prior&&prior.min===i.min&&prior.max===i.max&&prior.sets===i.sets&&work(prior).every(l=>l.weight===last&&l.side===logs[0].side)&&upper(prior)&&rested(prior);if((reserves||consistent||repeated)&&last+step<=2000){weight=Math.round((last+step)*100)/100;action='increase';reason=`Mit ${loadName} hast du ${logs.map(l=>l.reps).join('/')} Wiederholungen geschafft, bei ausreichenden Pausen${reserves?' und mindestens zwei Wiederholungen Reserve':consistent?' in mindestens drei vollständigen Arbeitssätzen':' – bestätigt in zwei vergleichbaren Einheiten'}. Starte diesmal mit ${fmt(weight)} kg im Bereich ${i.min}–${i.max}.`;}else reason=`Du hast mit ${loadName} in allen Sätzen ${i.max} Wiederholungen erreicht. Bestätige das noch einmal oder erfasse deine Wiederholungsreserve; danach ist eine Steigerung besser begründet.`;}
 const known=logs.length>=2&&logs.slice(0,-1).every(l=>l.restSeconds!==undefined),canApply=!session.lighterTraining&&sameTargets&&uniform&&unique&&supported&&full&&known;
 let targetReps:number|undefined;
 if(canApply&&action==='keep'&&!['Schwer','Erschöpft'].includes(session.feeling||'')){
  const learned=personalRest(state,session,i);
  if(learned&&learned.seconds!==rest){rest=learned.seconds;action='rest';reason=`In ${learned.samples} bestätigten Satzpausen aus vergleichbaren erfolgreichen Einheiten lag dein bereinigter Durchschnitt bei ${learned.average} Sekunden. Für das nächste Training sind ${rest} statt ${i.rest} Sekunden vorbereitet. Lange Unterbrechungen und Pausen nach dem letzten Satz sind ausgenommen.`;}
  else if(logs.every(l=>l.reps>=i.min&&(l.rir===''||Number(l.rir)>=1)&&(!l.rpe||l.rpe<=9))&&!anyShort){
   const repeated=prior&&prior.min===i.min&&prior.max===i.max&&prior.sets===i.sets&&work(prior).length===prior.sets&&work(prior).every(l=>l.weight===last&&l.side===logs[0].side&&l.reps>=i.min&&(l.rir===''||Number(l.rir)>=1)&&(!l.rpe||l.rpe<=9))&&rested(prior);
   const comfortable=logs.every(l=>l.rir!==''&&Number(l.rir)>=2&&(!l.rpe||l.rpe<=8))||session.feeling==='Gut'&&logs.every(l=>l.rir!=='0'&&(!l.rpe||l.rpe<=8));
   const achieved=Math.min(...logs.map(l=>l.reps));
   if((repeated||comfortable)&&achieved<i.max){targetReps=achieved+1;reason=`${repeated?'Vergleichbare Einheiten':'Vollständige Sätze mit bestätigter Reserve oder guter Rückmeldung'} bei ${loadName}. Versuche insgesamt eine Wiederholung mehr: in einem deiner schwächeren Sätze. Gewicht und Satzpause bleiben gleich; dein Bereich ${i.min}–${i.max} bleibt erhalten.`;}
  }
 }
 if(canApply&&weight!==last)targetReps=i.min;

 return {itemId:i.id,exerciseId:i.exerciseId,name:ex?.name||'Eigene Übung',reason,weight,min:i.min,max:i.max,rest,targetReps,change:weight!==last||rest!==i.rest||targetReps!==undefined&&targetReps>Math.min(...logs.map(l=>l.reps)),canApply,action,previousWeight:last,previousRest:i.rest};
 });
}
function updateTargets(i:Item,r:Recommendation){return {...i,weight:r.weight,min:r.min,max:r.max,rest:r.rest,targetReps:r.targetReps,usePlannedWeight:true,...(i.setTargets?{setTargets:i.setTargets.map(t=>({...t,weight:r.weight,min:r.min,max:r.max,rest:r.rest}))}:{})};}
export function applyRecommendations(state:State,session:Session,chosen:Recommendation[]){const s=structuredClone(state),plan=s.plans.find(p=>p.id===session.planId);if(!plan)return s;for(const r of chosen){if(!r.canApply)continue;const source=session.items.find(i=>r.itemId?i.id===r.itemId:i.exerciseId===r.exerciseId);if(!source)continue;const matches=plan.items.filter(i=>comparable(i,source));if(matches.length!==1||matches[0].sets!==source.sets||matches[0].min!==source.min||matches[0].max!==source.max)continue;const idx=plan.items.indexOf(matches[0]);plan.items[idx]=updateTargets(matches[0],r);}return s;}
export function prepareNextTraining(state:State,session:Session){
 if(session.lighterTraining)return structuredClone(state);
 const recs=recommendations(state,session),next=applyRecommendations(state,session,recs.filter(r=>r.canApply));
 // A beginner's chosen starting load is useful even when a mixed calibration blocks progression.
 if(next.guide?.help&&next.guide.planIds.includes(session.planId)){
  const plan=next.plans.find(p=>p.id===session.planId);
  if(plan)for(const source of session.items){const logs=work(source),matches=plan.items.filter(i=>comparable(i,source));
   if(matches.length!==1||!logs.length||logs.length!==source.sets||recs.some(r=>r.itemId===source.id&&r.canApply)||source.mode!=='Standard'||isEgym(source.exerciseId))continue;
   const target=matches[0],tail=logs.slice(-Math.min(2,logs.length)),last=logs.at(-1)!;
   const stable=tail.every(l=>l.weight===last.weight&&l.side===last.side)||source.setTargets?.[logs.length-1]?.weight===last.weight&&last.reps>=source.min&&tail.every(l=>l.side===last.side);
   if(target.sets!==source.sets||target.min!==source.min||target.max!==source.max||!(target.weight===0||target.weight===logs[0].weight)||!stable)continue;
   target.weight=last.weight;target.usePlannedWeight=true;target.targetReps=Math.max(target.min,Math.min(target.max,Math.min(...tail.map(l=>l.reps))));
  }
 }
 return next;
}
export function planBriefing(state:State,plan:State['plans'][number]){state={...state,history:managedHistory(state,plan.id)};return plan.items.map(i=>{const latest=[...state.history].sort((a,b)=>b.start-a.start).find(s=>!s.lighterTraining&&s.items.filter(x=>comparable(x,i)&&work(x).length).length===1);const source=latest?.items.find(x=>comparable(x,i)&&work(x).length);const rec=latest&&source?recommendations(state,latest).find(r=>r.itemId===source.id):undefined;return {item:i,previous:source,session:latest,recommendation:rec};});}
export function coachedPlan(state:State,plan:State['plans'][number]){const copy=structuredClone(plan);for(const b of planBriefing(state,plan)){const r=b.recommendation;if(r?.canApply&&b.previous?.min===b.item.min&&b.previous?.max===b.item.max&&b.previous?.sets===b.item.sets){const n=copy.items.findIndex(i=>i.id===b.item.id);copy.items[n]=updateTargets(copy.items[n],r);}}return copy;}
export function coachLiveItem(state:State,i:Item){const plan={id:'',name:'',items:[i]},b=planBriefing(state,plan)[0],r=b.recommendation;return r?.canApply&&b.previous?.sets===i.sets&&b.previous.min===i.min&&b.previous.max===i.max?{...i,weight:r.weight,min:r.min,max:r.max,rest:r.rest,targetReps:r.targetReps,usePlannedWeight:true}:i;}
