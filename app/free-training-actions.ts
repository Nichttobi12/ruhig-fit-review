import type {Session} from './model.ts';
import {isFreeSession} from './session-kind.ts';
import {addLiveExercise} from './free-training.ts';
import {confirmRest} from './training-flow.ts';
import {finishLiveExercise} from './live-superset.ts';
/** The chosen exercise starts immediately in free mode; actual sets and elapsed rest are retained. */
export function selectLiveExercise(session:Session,exerciseId:string,now=Date.now()):Session{
 if(!isFreeSession(session))return addLiveExercise(session,exerciseId);
 if(session.paused)throw Error('Setze dein Training zuerst fort.');
 const from=session.restPending?.exerciseId||session.items[session.current]?.id;
 let next=session.restPending?confirmRest(session,now):structuredClone(session);
 if(from&&session.items.find(i=>i.id===from)?.logs.length)next=finishLiveExercise(next,from);
 next=addLiveExercise(next,exerciseId);next.current=next.items.length-1;
 return next;
}
export function freeExerciseComplete(session:Session){
 const current=session.items[session.current];if(!isFreeSession(session)||!current)return false;
 const members=session.items.filter(i=>i.id===current.id||current.group&&i.group===current.group&&i.status!=='skipped');
 return members.every(i=>i.logs.filter(l=>l.kind==='Arbeit').length>=i.sets);
}
export function canAddFreeSet(session:Session){
 const current=session.items[session.current];if(!current||!freeExerciseComplete(session)||!session.restPending||session.paused)return false;
 return session.items.filter(i=>i.id===current.id||current.group&&i.group===current.group&&i.status!=='skipped').every(i=>i.sets<20);
}
