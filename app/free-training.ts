import {baseRest} from './personal-rest.ts';
import {isFreeSession} from './session-kind.ts';
import {setLoadKind,item,uid,setTarget,type Session,type State,type Item} from './model.ts';

export function beginFreeTraining(now=Date.now()):Session {
 return {id:uid(),planId:'',name:'Freies Training',start:now,items:[],current:-1,timerEnd:0,timerLeft:0,paused:false,note:'',pausedMs:0};
}
export function addLiveExercise(session:Session,exerciseId:string):Session {
 if(session.items.length>=300)throw Error('Maximal 300 Übungen pro Training.');
 const s=structuredClone(session);
 const base=item(exerciseId);s.items.push({...base,rest:baseRest(base),sets:3,logs:[],status:'pending'});
 if(s.current<0)s.current=s.items.length-1;
 return s;
}
export function shouldFinishAutomatically(session:Session){return !isFreeSession(session)&&session.current<0;}
/** Snapshot actual working sets; no live logs or history references belong in a template. */
export function templateFromTraining(session:Session,name:string):State['plans'][number] {
 const splitGroups=new Set(session.items.filter(i=>new Set(i.logs.filter(l=>l.kind==='Arbeit').map(l=>setLoadKind(i,l))).size>1).map(i=>i.group).filter(Boolean));
 const items:Item[]=session.items.flatMap(i=>{
  const allLogs=i.logs.filter(l=>l.kind==='Arbeit');
  return [...new Set(allLogs.map(l=>setLoadKind(i,l)))].map(kind=>{
   const logs=allLogs.filter(l=>setLoadKind(i,l)===kind);
   const {logs:_,status:__,groupStart:___,targetReps:____,...base}=i;
   const targets=logs.map(l=>({min:l.reps,max:l.reps,weight:l.weight,rest:l.restSeconds??setTarget(i,allLogs.indexOf(l)).rest}));
   const result:Item={...base,id:uid(),loadKind:kind,sets:logs.length,min:targets[0].min,max:targets[0].max,weight:targets[0].weight,rest:targets[0].rest,usePlannedWeight:true,setTargets:targets};
   if(i.group&&splitGroups.has(i.group)){delete result.group;delete result.groupType;}
   return result;
  });
 });
 return {id:uid(),name:name.trim()||session.name,items};
}

/** Extend only a completed free-training exercise before its rest is confirmed. */
export function appendFreeSet(session:Session):Session {
 const s=structuredClone(session),i=s.items[s.current];
 if(!isFreeSession(s)||!i||!s.restPending||s.paused||i.sets>=20)return s;
 if(i.group){for(const member of s.items.filter(x=>x.group===i.group&&x.status!=='skipped')){if(member.sets>=20)return structuredClone(session);if(member.logs.filter(l=>l.kind==='Arbeit').length>=member.sets){member.sets++;member.status='pending';}}}else if(i.logs.filter(l=>l.kind==='Arbeit').length>=i.sets)i.sets++;
 return s;
}
