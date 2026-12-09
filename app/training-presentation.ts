import {remaining,type Session} from './model.ts';
export function restFraction(session:Session,now=Date.now()){const total=session.restPending?.plannedSeconds??session.items.find(i=>i.id===session.restPending?.exerciseId)?.rest??0;return total>0?Math.max(0,Math.min(1,remaining(session,now)/total)):0;}
export function latestCompleted(history:Session[]){return history.filter(s=>s.end!==undefined).reduce<Session|undefined>((latest,s)=>!latest||(s.end??s.start)>(latest.end??latest.start)?s:latest,undefined);}
export function completionMetrics(session:Session){const logs=session.items.flatMap(i=>i.logs.filter(l=>l.kind==='Arbeit'));return {sets:logs.length,exercises:session.items.filter(i=>i.logs.some(l=>l.kind==='Arbeit')).length,minutes:Math.max(0,Math.round(((session.end??session.start)-session.start-(session.pausedMs||0))/60000))};}

export function completedTrainings(history:Session[]){return history.filter(s=>s.end!==undefined).slice().sort((a,b)=>(b.end??b.start)-(a.end??a.start));}
