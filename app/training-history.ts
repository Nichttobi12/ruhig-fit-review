import {comparable,type State} from './model.ts';
import {coachedPlan,recommendations} from './training-coach.ts';
import {pruneTrainingTrash} from './training-trash.ts';

/** Remove only a completed session; never touch the running workout. */
export function deleteCompletedTraining(state:State,id:string,now=Date.now()):State{
 const deleted=state.history.find(s=>s.id===id&&s.end!==undefined);
 if(!deleted)return state;
 const next=structuredClone(pruneTrainingTrash(state,now)),recs=recommendations(state,deleted);
 next.deletedTrainings=[...(next.deletedTrainings||[]).filter(e=>e.session.id!==id),{session:structuredClone(deleted),deletedAt:now}];
 next.history=next.history.filter(s=>s.id!==id);
 if(next.extras)next.extras.weeks=next.extras.weeks.map(w=>({...w,sessionIds:w.sessionIds.filter(x=>x!==id)})).filter(w=>w.sessionIds.length);
 // Undo values still matching this session's automatic suggestion. Keep user edits.
 const latestForPlan=!state.history.some(s=>s.planId===deleted.planId&&s.start>deleted.start);
 if(latestForPlan)next.plans=next.plans.map(p=>{
  if(p.id!==deleted.planId)return p;
  const restored={...p,items:p.items.map(i=>{
   const source=deleted.items.find(x=>comparable(x,i));
   const r=source&&recs.find(r=>r.itemId===source.id&&r.canApply);
   if(!source||!r||i.weight!==r.weight||i.rest!==r.rest||i.min!==r.min||i.max!==r.max||i.sets!==source.sets)return i;
   return {...i,weight:source.weight,rest:source.rest,usePlannedWeight:source.usePlannedWeight,setTargets:source.setTargets?structuredClone(source.setTargets):undefined};
  })};
  return coachedPlan(next,restored);
 });
 return next;
}
