import type {Item,SetLog} from './model.ts';
/** Small steps: add one rep to one of the weakest sets, within the user's range. */
export function nextRepTargets(i:Item,previous:SetLog[]){
 if(i.targetReps===undefined)return undefined;
 const goal=Math.min(i.max,Math.max(i.min,i.targetReps));
 if(previous.length!==i.sets||previous.some(l=>l.weight!==i.weight||l.side!==previous[0]?.side))return Array.from({length:i.sets},()=>goal);
 const reps=previous.map(l=>Math.min(i.max,Math.max(i.min,l.reps))),lowest=Math.min(...reps);
 if(goal>lowest){const n=reps.indexOf(lowest);reps[n]=Math.min(goal,reps[n]+1);}
 return reps;
}
