import {itemLoadKind,setLoadKind,comparable,setTarget,type State,type WorkItem,type LoadKind} from './model.ts';
import {managedHistory} from './planner-history.ts';
import {nextRepTargets} from './progression-targets.ts';
export type QuickDraft={weight:string,reps:string,loadKind:LoadKind,weightEdited:boolean,repsEdited:boolean,individualWeight:boolean,individualReps:boolean};
export function quickEntryDrafts(state:State,i:WorkItem,side='Beide',fallback?:{weight:number,reps:number}):QuickDraft[]{
 const kind=itemLoadKind(i),own=i.logs.filter(l=>l.kind==='Arbeit'&&l.side===side&&setLoadKind(i,l)===kind),done=i.logs.filter(l=>l.kind==='Arbeit').length;
 const history=state.active?managedHistory(state,state.active.planId):state.history;
 const previous=[...history].sort((a,b)=>b.start-a.start).flatMap(s=>{const matches=s.items.filter(x=>comparable(x,i));return matches.length===1?[matches[0].logs.filter(l=>l.kind==='Arbeit'&&l.side===side&&setLoadKind(i,l)===kind)]:[];}).find(logs=>logs.length)||[];
 const goals=i.usePlannedWeight?nextRepTargets(i,previous):undefined,last=own.at(-1);
 return Array.from({length:Math.max(1,Math.min(20-done,i.sets-done))},(_,n)=>{
  const index=done+n,t=setTarget(i,index),p=previous[index]??previous.at(-1),explicit=i.setTargets?.[index];
  const individualReps=!!explicit&&(explicit.min!==i.min||explicit.max!==i.max);
  const weight=kind==='bodyweight'?0:explicit?.weight??(i.usePlannedWeight?i.weight:last?.weight??p?.weight??fallback?.weight??i.weight);
  const reps=individualReps?t.min:goals?.[index]??last?.reps??p?.reps??fallback?.reps??i.min;
  return {weight:String(kind==='bodyweight'?0:n===0&&fallback?fallback.weight:weight),reps:String(n===0&&fallback?fallback.reps:reps),loadKind:kind,weightEdited:false,repsEdited:false,individualWeight:!!explicit&&explicit.weight!==undefined&&explicit.weight!==i.weight,individualReps};
 });
}
/** Carry actual edits forward only while subsequent fields are still untouched. */
export function editQuickDraft(rows:QuickDraft[],index:number,field:'weight'|'reps',value:string,kind?:LoadKind){
 let blocked=false;return rows.map((r,n)=>{
  if(n<index)return r;
  const locked=field==='weight'?(r.weightEdited||r.individualWeight):(r.repsEdited||r.individualReps);
  if(n!==index&&locked)blocked=true;if(n!==index&&blocked)return r;
  return {...r,[field]:value,...(field==='weight'&&kind?{loadKind:kind}:{}),...(n===index?{[field==='weight'?'weightEdited':'repsEdited']:true}:{})};
 });
}
