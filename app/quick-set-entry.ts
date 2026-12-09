import {uid,type Session,type SetLog} from './model.ts';
import {actualRest} from './training-flow.ts';
import {checkEditedLog} from './training-editing.ts';
export function unusualRest(session:Session,now=Date.now()){
 const p=session.restPending;if(!p)return false;
 return actualRest(session,now)>Math.max(300,(p.plannedSeconds??120)*2);
}
/** Confirm only the supplied actual sets. Entry time is never treated as rest time. */
export function recordQuickSets(session:Session,itemId:string,rows:Omit<SetLog,'id'|'time'>[],finishExercise:boolean,now=Date.now()):Session{
 if(session.paused||session.end!==undefined)throw Error('Das Training ist gerade nicht aktiv.');
 const s=structuredClone(session),i=s.items[s.current];if(!i||i.id!==itemId)throw Error('Die aktuelle Übung hat sich geändert. Bitte erneut öffnen.');
 const old=i.logs.filter(l=>l.kind==='Arbeit').length;
 if(!rows.length||old+rows.length>20)throw Error('Bitte 1 bis 20 Arbeitssätze pro Übung erfassen.');
 if(s.restPending){const pending=s.items.find(x=>x.id===s.restPending!.exerciseId)?.logs.find(l=>l.id===s.restPending!.setId);if(pending){delete pending.restSeconds;delete pending.restConfirmedAt;}s.restPending=undefined;}
 s.timerEnd=0;s.timerLeft=0;
 for(const row of rows){const log={...row,id:uid(),time:now};checkEditedLog(log);i.logs.push(log);}
 const last=i.logs.at(-1)!;i.weight=last.weight;i.loadKind=last.loadKind;
 i.sets=Math.min(20,Math.max(i.sets,old+rows.length+(finishExercise?0:1)));
 // Explicitly ending this exercise adjusts only this session, never its template or a partner.
 if(finishExercise){i.sets=old+rows.length;if(i.setTargets)i.setTargets=i.setTargets.slice(0,i.sets);}
 if(i.logs.filter(l=>l.kind==='Arbeit').length>=i.sets){i.status='done';s.current=s.items.findIndex(x=>x.status==='pending'||x.status==='deferred');}
 return s;
}
