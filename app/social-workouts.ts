import {setLoadKind,library,type State,type Session} from './model.ts';
import {exerciseSeries,durationMinutes} from './analytics.ts';
export function publicProgress(state:State,now=Date.now()){
 const history=state.history.filter(s=>s.end&&s.items.some(i=>i.logs.length)),all=[...library,...state.custom];
 const series=exerciseSeries({...state,history}).map((s,n)=>{
  const first=s.points[0],last=s.points.at(-1)!,ex=all.find(e=>e.id===s.exerciseId);
  // Machine names may contain private notes. Keep variants separate without exposing them.
  return {id:String(n),name:ex?.name||'Eigene Übung',muscle:ex?.muscle||'Sonstige',mode:s.mode,loadKind:s.loadKind,side:s.side,variant:n+1,total:s.points.length,firstWeight:first.weight,lastWeight:last.weight,firstReps:first.reps,lastReps:last.reps,bestWeight:Math.max(...s.points.map(p=>p.weight)),points:s.points.slice(-30).map(p=>({id:p.id,time:p.time,weight:p.weight,reps:p.reps,sets:p.sets}))};
 });
 return {total:history.length,recent:history.filter(s=>s.start>=now-28*86400000&&s.start<=now).length,minutes:Math.round(history.reduce((v,s)=>v+durationMinutes(s),0)),sets:history.reduce((v,s)=>v+s.items.reduce((n,i)=>n+i.logs.filter(l=>l.kind==='Arbeit').length,0),0),series};
}
/** Explicit sharing projection: never return a user's complete state, notes or media. */
export function publicTraining(session:Session,state:State){
 const all=[...library,...(state.custom||[])];
 return {id:session.id,name:session.name,start:session.start,end:session.end,source:session.source,duration:Math.max(0,((session.end||session.start)-session.start-(session.pausedMs||0))/60000),exercises:session.items.filter(i=>i.logs.length).map(i=>({id:i.id,exerciseId:i.exerciseId,name:all.find(x=>x.id===i.exerciseId)?.name||'Eigene Übung',muscle:all.find(x=>x.id===i.exerciseId)?.muscle||'Sonstige',mode:i.mode,sets:i.logs.map(l=>({loadKind:setLoadKind(i,l),weight:l.weight,reps:l.reps,kind:l.kind,side:l.side,negative:l.negative,...(l.restSeconds!==undefined?{restSeconds:l.restSeconds}:{})}))}))};
}
