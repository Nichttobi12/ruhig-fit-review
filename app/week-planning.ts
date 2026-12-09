import type {State} from './model.ts';
export type WeeklySlot={id:string,weekday:number,kind:'strength'|'home',planId:string};
export type WeekPlanning={goal:number,slots:WeeklySlot[]};
export function mondayStart(now=Date.now()){const d=new Date(now);d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d.getTime();}
const localDate=(n:number)=>{const d=new Date(n);return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;};
export function weeklyCompletions(data:State,now=Date.now()){
 const start=mondayStart(now),valid=(s:{start:number,end?:number})=>s.end!==undefined&&s.end>=s.start&&s.end>=start&&s.end<=now;
 const strength=data.history.filter(s=>valid(s)&&s.items.some(i=>i.logs.some(l=>l.kind==='Arbeit'))).map(s=>({id:s.id,planId:s.planId,kind:'strength' as const,at:s.end!}));
 const home=(data.homeHistory||[]).filter(s=>valid(s)&&s.logs.length>0).map(s=>({id:s.id,planId:s.plan.id,kind:'home' as const,at:s.end!}));
 return [...new Map([...strength,...home].map(s=>[`${s.kind}:${s.id}`,s])).values()];
}
export function nextWeeklySlot(data:State,now=Date.now()){
 const planning=data.weekPlanning;if(!planning)return null;
 const done=weeklyCompletions(data,now),today=new Date(now);
 for(let offset=0;offset<=7;offset++){
  const d=new Date(today);d.setHours(0,0,0,0);d.setDate(d.getDate()+offset);
  for(const slot of planning.slots.filter(s=>s.weekday===d.getDay())){
   const plan=slot.kind==='strength'?data.plans.find(p=>p.id===slot.planId):data.homePlans?.find(p=>p.id===slot.planId);
   if(!plan||('items' in plan&&!plan.items.length))continue;
   if(offset===0&&done.some(s=>s.kind===slot.kind&&s.planId===slot.planId&&localDate(s.at)===localDate(now)))continue;
   return {slot,plan,date:d.getTime()};
  }
 }
 return null;
}
