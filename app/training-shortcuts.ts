import {library,comparable,groupRound,uid,type State,type Item,type Session} from './model.ts';
import {templateFromTraining} from './free-training.ts';
export {isFreeSession} from './session-kind.ts';
export const stepKey=(i:Item)=>JSON.stringify([i.exerciseId,i.mode,i.machine]);
export function savedWeightStep(state:State,i:Item){const n=state.weightSteps?.[stepKey(i)]??i.increment;return n&&Number.isFinite(n)&&n>0&&n<=100?n:undefined;}
export function weightStep(state:State,i:Item){const saved=savedWeightStep(state,i);if(saved)return saved;const ex=[...library,...state.custom].find(e=>e.id===i.exerciseId);return ex?.equipment==='Kurzhantel'?2:/Maschine|EGYM/.test(ex?.equipment||'')?5:/Langhantel|Kabel/.test(ex?.equipment||'')?2.5:.5;}
export function saveWeightStep(state:State,i:Item,value:number):State{
 if(!Number.isFinite(value)||value<=0||value>100)throw Error('Wähle einen Gewichtsschritt zwischen 0 und 100 kg.');
 const s=structuredClone(state);s.weightSteps??={};s.weightSteps[stepKey(i)]=value;
 for(const p of s.plans)for(const entry of p.items)if(comparable(entry,i))entry.increment=value;
 if(s.active)for(const entry of s.active.items)if(comparable(entry,i))entry.increment=value;
 return s;
}
export function canDeferExercise(s:Session){
 const i=s.items[s.current];if(!i||s.paused||s.restPending)return false;
 const members=s.items.filter(x=>x.id===i.id||!!i.group&&x.group===i.group);
 if(i.group&&new Set(members.filter(x=>x.status!=='skipped').map(groupRound)).size>1)return false;
 return s.items.some(x=>!members.includes(x)&&(x.status==='pending'||x.status==='deferred'));
}
/** Postpone the exercise or complete superset together, preserving recorded sets. */
export function deferExercise(session:Session):Session{
 if(!canDeferExercise(session))return session;
 const s=structuredClone(session),i=s.items[s.current];
 const members=s.items.filter(x=>x.id===i.id||!!i.group&&x.group===i.group);
 for(const member of members)if(member.status!=='done'&&member.status!=='skipped')member.status='deferred';
 const next=s.items.findIndex(x=>!members.includes(x)&&x.status==='pending');
 s.current=next>=0?next:s.items.findIndex(x=>!members.includes(x)&&x.status==='deferred');
 s.items[s.current].status='pending';s.timerEnd=0;s.timerLeft=0;return s;
}
/** Repeat only confirmed working sets; no history, timers or log identities are reused. */
export function repeatTraining(source:Session,now=Date.now()):Session{
 const plan=templateFromTraining(source,source.name),groups=new Map<string,string>();
 if(!plan.items.length)throw Error('Dieses Training enthält noch keine Arbeitssätze.');
 return {id:uid(),planId:'',repeatOf:source.id,name:source.name,start:now,current:0,timerEnd:0,timerLeft:0,paused:false,pausedMs:0,note:'',items:plan.items.map((i,n)=>{
  if(i.sets>20)throw Error('Dieses Training enthält mehr als 20 Arbeitssätze pro Übung. Bitte als Vorlage bearbeiten.');
  if(i.group&&!groups.has(i.group))groups.set(i.group,uid());
  const old=source.items.filter(x=>x.logs.some(l=>l.kind==='Arbeit'))[n],negativeWeight=old?.logs.find(l=>l.kind==='Arbeit')?.negative??i.negativeWeight;
  return {...i,...(i.group?{group:groups.get(i.group)}:{}),negativeWeight,rest:Math.min(600,i.rest),setTargets:i.setTargets?.map(t=>({...t,rest:Math.min(600,t.rest)})),logs:[],status:'pending'};
 })};
}
/** Undo only the exact last set change, never later progress or unrelated edits. */
export function undoSetChange(current:Session,before:Session,after:Session):Session|null{
 if(current.id!==before.id||current.id!==after.id||current.paused||current.current!==after.current||current.restPending?.setId!==after.restPending?.setId||current.items.length!==after.items.length)return null;
 if(current.items.some((i,n)=>i.id!==after.items[n].id||i.status!==after.items[n].status||JSON.stringify(i.logs)!==JSON.stringify(after.items[n].logs)))return null;
 const s=structuredClone(current);s.current=before.current;s.timerEnd=before.timerEnd;s.timerLeft=before.timerLeft;s.restPending=structuredClone(before.restPending);
 s.items=s.items.map((i,n)=>({...i,logs:structuredClone(before.items[n].logs),weight:JSON.stringify(before.items[n].logs)!==JSON.stringify(after.items[n].logs)?before.items[n].weight:i.weight,status:before.items[n].status}));
 return s;
}
