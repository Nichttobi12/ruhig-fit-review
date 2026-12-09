import {fixedLoad} from './equipment-modes.ts';
import {uid,item,type Session} from './model.ts';
import {parsePause,manualSetError} from './manual-entry.ts';
export type ManualSet={weight:string,reps:string,rest:string,negative?:string,duration?:string,result?:string,loadProfile?:string,confirmed?:boolean};
export type ManualExercise={id:string,exerciseId:string,mode?:string,machine?:string,note?:string,sets:ManualSet[]};
export type ManualDraft={name:string,start:string,minutes:string,exercises:ManualExercise[]};
export function localDateTime(time:number){const d=new Date(time);return new Date(time-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
export function manualTraining(draft:ManualDraft,now=Date.now()):Session {
 const start=Date.parse(draft.start),minutes=Number(draft.minutes),end=start+minutes*60000;
 if(!draft.name.trim()||draft.name.trim().length>200)throw Error('Gib deinem Training einen Namen (maximal 200 Zeichen).');
 if(!Number.isFinite(start)||!Number.isFinite(minutes)||minutes<1||minutes>1440||end>now)throw Error('Bitte ein vergangenes Datum und eine gültige Dauer von 1–1440 Minuten eingeben. Das Training darf nicht in der Zukunft enden.');
 if(!draft.exercises.length||draft.exercises.length>100)throw Error('Wähle mindestens eine Übung (maximal 100).');
 const session:Session={id:uid(),planId:'',name:draft.name.trim(),start,end,source:'manual',items:[],current:-1,timerEnd:0,timerLeft:0,paused:false,note:'',pausedMs:0};
 session.items=draft.exercises.map(e=>{
  if(!e.exerciseId||!e.sets.length||e.sets.length>20)throw Error('Jede Übung benötigt 1–20 Sätze.');
  const logs=e.sets.map(s=>{
   const error=manualSetError(s,e.mode);if(error)throw Error(error);if(s.confirmed===false)throw Error('Bitte jeden tatsächlich ausgeführten Satz mit dem Haken bestätigen.');
   const weight=Number(s.weight.trim().replace(',','.')),reps=Number(s.reps),rest=parsePause(s.rest);
   return {id:uid(),weight:fixedLoad(e.mode||'Standard')?weight:0,reps,kind:'Arbeit',negative:e.mode==='Exzentrisch'?Number((s.negative||'0').replace(',','.')):0,duration:Number(s.duration||'0'),result:s.result||'',loadProfile:s.loadProfile||'',side:'Beide',rir:'',time:start,...(rest!==undefined?{restSeconds:rest}:{})};
  });
  return {...item(e.exerciseId),mode:e.mode||'Standard',machine:e.machine??item(e.exerciseId).machine,note:e.note||'',id:uid(),sets:logs.length,min:logs[0].reps,max:logs[0].reps,weight:logs[0].weight,usePlannedWeight:true,logs,status:'done',setTargets:logs.map(l=>({min:l.reps,max:l.reps,weight:l.weight,rest:90}))};
 });
 return session;
}
