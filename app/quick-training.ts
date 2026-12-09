import {managedHistory} from './planner-history.ts';
import {nextRepTargets} from './progression-targets.ts';
import {itemLoadKind,setLoadKind,comparable,setTarget,type State,type WorkItem,type Exercise} from './model.ts';
export function draftSetValues(state:State,i:WorkItem,side='Beide',free=false){
 const index=i.logs.filter(l=>l.kind==='Arbeit').length,target=setTarget(i,index);
 const own=i.logs.filter(l=>l.kind==='Arbeit'&&l.side===side&&setLoadKind(i,l)===itemLoadKind(i)).at(-1);
 const history=state.active?managedHistory(state,state.active.planId):state.history;
 const previous=[...history].sort((a,b)=>b.start-a.start).map(s=>s.items.filter(x=>comparable(x,i)).flatMap(x=>x.logs.filter(l=>l.kind==='Arbeit'&&l.side===side&&setLoadKind(i,l)===itemLoadKind(i)))).find(logs=>logs.length);
 const last=free?previous?.at(-1):previous?.[index]??previous?.at(-1);
 const goals=i.usePlannedWeight?nextRepTargets(i,previous||[]):undefined;
 const individual=!free&&i.setTargets?.some(t=>t.min!==i.min||t.max!==i.max);
 // Planned per-set loads take precedence; free sessions repeat the actual previous set.
 return {weight:itemLoadKind(i)==='bodyweight'?0:i.setTargets?.[index]?.weight??(free&&own?own.weight:target.weight??(i.usePlannedWeight?i.weight:own?.weight??last?.weight??i.weight)),reps:individual?target.min:goals?.[index]??own?.reps??(i.usePlannedWeight&&i.targetReps!==undefined?Math.min(target.max,Math.max(target.min,i.targetReps)):undefined)??last?.reps??target.min,negative:own?.negative??last?.negative??i.negativeWeight??0};
}
export function quickExercises(exercises:Exercise[],history:State['history'],favorites:string[]=[]){
 const ids=[...favorites,...[...history].sort((a,b)=>b.start-a.start).flatMap(s=>s.items.filter(i=>i.logs.some(l=>l.kind==='Arbeit')).map(i=>i.exerciseId))];
 return [...new Set(ids)].map(id=>exercises.find(e=>e.id===id)).filter((e):e is Exercise=>!!e).slice(0,10);
}
export function duplicatePlan(plan:State['plans'][number],id:()=>string){const groups=new Map<string,string>();return {...structuredClone(plan),id:id(),name:plan.name+' (Kopie)',items:plan.items.map(i=>{if(i.group&&!groups.has(i.group))groups.set(i.group,id());return {...structuredClone(i),id:id(),...(i.group?{group:groups.get(i.group)}:{})};})};}
export function connectSuperset<T extends {group?:string,groupType?:string,id:string}>(items:T[],selected:string[],group:string):T[]{
 const copy=structuredClone(items),members=copy.filter(i=>selected.includes(i.id));if(members.length!==2)return copy;
 const oldGroups=new Set(members.map(i=>i.group).filter(Boolean));for(const i of copy)if(i.group&&oldGroups.has(i.group)){delete i.group;delete i.groupType;}
 for(const i of members){i.group=group;i.groupType='Supersatz';}
 const first=copy.indexOf(members[0]);copy.splice(copy.indexOf(members[1]),1);copy.splice(first+1,0,members[1]);return copy;
}
