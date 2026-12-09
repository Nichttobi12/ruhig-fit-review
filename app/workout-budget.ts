import {setTarget,type State,type Item} from './model.ts';
import {homeCatalog} from './home-catalog.ts';
import type {HomePlan,HomeStep} from './home-training.ts';
type StrengthPlan=State['plans'][number];
export type BudgetChange={exerciseId:string,before:number,after:number};
/** Conservative estimate; selected set targets and rests are retained without compression. */
export function strengthMinutes(plan:StrengthPlan){return Math.ceil(5+plan.items.reduce((total,item)=>total+Array.from({length:item.sets},(_,n)=>{const target=setTarget(item,n);return target.max*3+(n<item.sets-1?target.rest:0);}).reduce((a,b)=>a+b,0)/60+.75,0));}
export function shortenStrength(plan:StrengthPlan,minutes:number){
 if(!Number.isFinite(minutes)||minutes<5)throw Error('Bitte ein gültiges Zeitbudget wählen.');
 const shortened=structuredClone(plan),groups:Item[][]=[];
 for(const item of shortened.items){const group=item.group?groups.find(g=>g[0].group===item.group):undefined;if(group)group.push(item);else groups.push([item]);}
 // Supersets/circuits remain complete; reducing a round changes every member together.
 while(strengthMinutes(shortened)>minutes){const group=[...groups].reverse().find(g=>g.every(i=>i.sets>1)&&new Set(g.map(i=>i.sets)).size===1);if(!group)break;for(const i of group){i.sets--;if(i.setTargets)i.setTargets=i.setTargets.slice(0,i.sets);}}
 while(strengthMinutes(shortened)>minutes&&groups.length>1){const removed=groups.pop()!;shortened.items=shortened.items.filter(i=>!removed.includes(i));}
 const changes=plan.items.flatMap(i=>{const after=shortened.items.find(x=>x.id===i.id)?.sets||0;return after===i.sets?[]:[{exerciseId:i.exerciseId,before:i.sets,after}];});
 return {plan:shortened,minutes:strengthMinutes(shortened),fits:!!shortened.items.length&&strengthMinutes(shortened)<=minutes,changes};
}
export function movementMinutes(plan:HomePlan){return Math.ceil(plan.steps.reduce((n,s)=>n+s.seconds,0)/60);}
/** Consecutive left/right movements are an indivisible unit. Never drop only one side. */
export function shortenHome(plan:HomePlan,minutes:number){
 if(!Number.isFinite(minutes)||minutes<1)throw Error('Bitte eine gültige Bewegungszeit wählen.');
 const copy=structuredClone(plan),units:HomeStep[][]=[];let paired=true;
 for(let n=0;n<copy.steps.length;n++){const step=copy.steps[n];if(step.side==='Beide'){units.push([step]);continue;}const other=copy.steps[n+1];if(!other||other.exerciseId!==step.exerciseId||other.side==='Beide'||other.side===step.side||other.seconds!==step.seconds){paired=false;break;}units.push([step,other]);n++;}
 if(!paired)return {plan:copy,minutes:movementMinutes(copy),fits:false,removed:0};
 const isMain=(unit:HomeStep[])=>unit[0].exerciseId!=='seated-breath';
 while(units.reduce((n,unit)=>n+unit.reduce((a,s)=>a+s.seconds,0),0)>minutes*60){
  const mains=units.filter(isMain);if(mains.length<=1)break;
  // Keep a closing breathing segment when one was part of the original plan.
  const index=units.map((unit,n)=>({unit,n})).reverse().find(({unit})=>isMain(unit))!.n;units.splice(index,1);
 }
 copy.steps=units.flat();return {plan:copy,minutes:movementMinutes(copy),fits:copy.steps.length>0&&copy.steps.reduce((n,s)=>n+s.seconds,0)<=minutes*60,removed:plan.steps.length-copy.steps.length};
}
