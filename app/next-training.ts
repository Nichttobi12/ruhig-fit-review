import type {State} from './model.ts';
import {nextWeeklySlot,type WeeklySlot} from './week-planning.ts';
import {strengthMinutes,movementMinutes} from './workout-budget.ts';
/** Shared by the start card and its action, so the preview always opens the displayed plan. */
export function nextTraining(data:State,now=Date.now()){
 const scheduled=nextWeeklySlot(data,now);
 if(scheduled)return {slot:scheduled.slot,name:scheduled.plan.name,minutes:'items' in scheduled.plan?strengthMinutes(scheduled.plan):movementMinutes(scheduled.plan),home:scheduled.slot.kind==='home',date:scheduled.date};
 const ordered=[...data.plans.slice(data.next),...data.plans.slice(0,data.next)],strength=ordered.find(p=>p.items.length);
 if(strength)return {slot:{id:'next',weekday:new Date(now).getDay(),kind:'strength',planId:strength.id} as WeeklySlot,name:strength.name,minutes:strengthMinutes(strength),home:false,date:null};
 const home=data.homePlans?.find(p=>p.steps.length);
 return home?{slot:{id:'next',weekday:new Date(now).getDay(),kind:'home',planId:home.id} as WeeklySlot,name:home.name,minutes:movementMinutes(home),home:true,date:null}:null;
}
