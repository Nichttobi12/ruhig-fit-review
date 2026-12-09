import {itemLoadKind} from './model.ts';
import {nextRepTargets} from './progression-targets.ts';
import {coachedPlan,planBriefing} from './training-coach.ts';
import {library,type State} from './model.ts';
const number=(n:number)=>n.toLocaleString('de-DE',{maximumFractionDigits:2});
export function briefingSummary(data:State,plan:State['plans'][number]){
 const next=coachedPlan(data,plan);
 return planBriefing(data,plan).map((b,n)=>{
  const target=next.items[n],r=b.recommendation;
  const compatible=!!b.previous&&b.previous.sets===b.item.sets&&b.previous.min===b.item.min&&b.previous.max===b.item.max;
  const applied=!!r?.canApply&&compatible;
  const changes:string[]=[];
  if(applied&&r){
   if(target.weight!==r.previousWeight)changes.push(`${number(r.previousWeight)} → ${number(target.weight)} kg`);
   if(target.targetReps!==undefined&&target.targetReps>Math.min(...b.previous!.logs.filter(l=>l.kind==='Arbeit').map(l=>l.reps)))changes.push(`Nächstes Ziel: ${nextRepTargets(target,b.previous!.logs.filter(l=>l.kind==='Arbeit'))?.join(' · ')} Wiederholungen`);
   if(target.rest!==r.previousRest)changes.push(`${durationLabel(r.previousRest)} → ${durationLabel(target.rest)} Pause`);
  }
  const exercise=[...library,...data.custom].find(e=>e.id===b.item.exerciseId);
  const note=!b.previous?'Für diese Übung sammeln wir deine ersten Vergleichswerte.':!compatible?'Deine eigenen Satzvorgaben bleiben erhalten.':!applied?'Trainiere mit deinen eigenen Vorgaben.':`Bleib bei ${itemLoadKind(b.item)==='bodyweight'?'Körpergewicht':number(target.weight)+' kg'}. Arbeite auf ${target.max} saubere Wiederholungen hin.`;
  return {id:b.item.id,exercise,name:exercise?.name||'Eigene Übung',changes,changed:changes.length>0,reason:applied&&r?r.reason:note,note,target};
 });
}
export function durationLabel(seconds:number){const min=Math.floor(seconds/60),sec=Math.round(seconds%60);return min?(sec?`${min}:${String(sec).padStart(2,'0')} Min.`:`${min} Min.`):`${sec} Sek.`;}
