import {library,type State} from './model.ts';
import {statisticsMuscleGroup} from './statistics-selection.ts';
export function weekOverview(state:State,now=Date.now()){
 const monday=new Date(now);monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
 const all=[...library,...state.custom],sessions=state.history.filter(s=>s.end!==undefined&&s.start>=monday.getTime()&&s.start<=now);
 const group=(muscle:string)=>['Bizeps','Trizeps','Unterarme'].includes(muscle)?'Arme':statisticsMuscleGroup(muscle);
 const groups=new Map<string,{name:string,sets:number,last:number,sessionId:string}>();
 for(const s of state.history.filter(s=>s.end!==undefined&&s.start<=now))for(const i of s.items){const logs=i.logs.filter(l=>l.kind==='Arbeit');if(!logs.length)continue;const name=group(all.find(e=>e.id===i.exerciseId)?.muscle||'Sonstige'),value=groups.get(name)||{name,sets:0,last:0,sessionId:''};if(s.start>=monday.getTime())value.sets+=logs.length;if(s.start>value.last){value.last=s.start;value.sessionId=s.id;}groups.set(name,value);}
 return {start:monday.getTime(),trainings:sessions.length,sets:sessions.reduce((n,s)=>n+s.items.reduce((m,i)=>m+i.logs.filter(l=>l.kind==='Arbeit').length,0),0),groups:[...groups.values()].sort((a,b)=>b.sets-a.sets||b.last-a.last)};
}
