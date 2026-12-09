import {itemLoadKind,setLoadKind,comparable,uid,type State,type Session,type SetLog,type Item} from './model.ts';
import {coachedPlan,planBriefing} from './training-coach.ts';

export function checkEditedLog(log:SetLog){
 if(log.loadKind==='bodyweight'&&log.weight!==0)throw Error('Körpergewicht wird ohne Zusatzgewicht erfasst.');
 if(!Number.isFinite(log.weight)||log.weight<0||log.weight>2000)throw Error('Gewicht prüfen: 0 bis 2000 kg.');
 if(!Number.isInteger(log.reps)||log.reps<1||log.reps>300)throw Error('Bitte 1 bis 300 ganze Wiederholungen eingeben.');
 if(!Number.isFinite(log.negative)||log.negative<0||log.negative>2000)throw Error('Widerstand beim Nachgeben prüfen.');
 if(log.restSeconds!==undefined&&(!Number.isFinite(log.restSeconds)||log.restSeconds<0))throw Error('Satzpause prüfen.');
 if(log.duration!==undefined&&(!Number.isFinite(log.duration)||log.duration<0||log.duration>3600))throw Error('Satzdauer prüfen.');
}
/** Edit values without restarting the pause or changing the selected exercise. */
export function correctLiveSet(session:Session,itemId:string,log:SetLog){
 const source=session.items.find(i=>i.id===itemId)?.logs.find(l=>l.id===log.id);if(!source)throw Error('Dieser Satz ist nicht mehr vorhanden.');checkEditedLog(log);
 const next=structuredClone(session),i=next.items.find(i=>i.id===itemId)!;
 i.logs=i.logs.map(l=>l.id===log.id?{...l,...log,id:l.id,time:l.time}:l);
 if(i.logs.at(-1)?.id===log.id){i.weight=log.weight;i.loadKind=log.loadKind;}
 return next;
}
export function reviseCompletedSession(original:Session,edited:Session,start:number,minutes:number,now=Date.now()):Session{
 if(original.end===undefined||edited.id!==original.id)throw Error('Nur abgeschlossene Trainings lassen sich bearbeiten.');
 if(!edited.name.trim()||edited.name.trim().length>200)throw Error('Bitte einen Trainingsnamen mit maximal 200 Zeichen eingeben.');
 if(!Number.isFinite(start)||start<0||!Number.isFinite(minutes)||minutes<=0||minutes>1440)throw Error('Datum und Dauer prüfen.');
 const oldMinutes=(original.end-original.start)/60000,unchangedDuration=Math.round(minutes*100)===Math.round(oldMinutes*100);
 const end=unchangedDuration?original.end+(start-original.start):start+minutes*60000;
 if(end>now||end<=start||(edited.pausedMs||0)>end-start)throw Error('Das Training muss beendet sein. Dauer und Pausenzeiten prüfen.');
 for(const i of edited.items)for(const l of i.logs)checkEditedLog(l);
 const next=structuredClone(edited),shift=start-original.start;
 next.name=next.name.trim();next.start=start;next.end=end;
 for(const i of next.items)for(const l of i.logs){l.time+=shift;if(l.restConfirmedAt!==undefined)l.restConfirmedAt+=shift;}
 return next;
}
/** Re-evaluate only coach targets still equal to the previous automatic proposal. */
export function replaceCompletedTraining(state:State,session:Session):State{
 const old=state.history.find(s=>s.id===session.id&&s.end!==undefined);if(!old||session.end===undefined)throw Error('Dieses Training ist nicht mehr im Verlauf.');
 const next=structuredClone(state);next.history=next.history.map(s=>s.id===session.id?structuredClone(session):s).sort((a,b)=>a.start-b.start);
 if(next.extras)next.extras.weeks=next.extras.weeks.map(w=>{const sessions=next.history.filter(s=>w.sessionIds.includes(s.id));return sessions.length?{...w,start:Math.min(...sessions.map(s=>s.start)),end:Math.max(...sessions.map(s=>s.end??s.start))}:w});
 next.plans=state.plans.map(plan=>{
  const eligible=new Set<string>(),briefings=planBriefing(state,plan),restored={...structuredClone(plan),items:plan.items.map(i=>{
   const b=briefings.find(b=>b.item.id===i.id),r=b?.recommendation,source=b?.previous;
   if(!r?.canApply||!source||i.weight!==r.weight||i.rest!==r.rest||i.min!==r.min||i.max!==r.max||i.sets!==source.sets||i.targetReps!==r.targetReps)return structuredClone(i);
   eligible.add(i.id);
   return {...structuredClone(i),weight:source.weight,rest:source.rest,targetReps:undefined,usePlannedWeight:source.usePlannedWeight,setTargets:source.setTargets?structuredClone(source.setTargets):undefined};
  })};
  const recalculated=coachedPlan(next,restored);
  return {...recalculated,items:recalculated.items.map((i,n)=>eligible.has(i.id)?i:structuredClone(plan.items[n]))};
 });
 return next;
}
const structure=(items:Item[])=>items.map(i=>({exerciseId:i.exerciseId,loadKind:itemLoadKind(i),mode:i.mode,machine:i.machine,sets:i.sets,group:i.group?items.flatMap((x,n)=>x.group===i.group?[n]:[]):[],groupType:i.groupType||''}));
export function templateUpdate(state:State,session:Session){
 const plan=state.plans.find(p=>p.id===session.planId);if(!plan||session.items.some(i=>new Set(i.logs.filter(l=>l.kind==='Arbeit').map(l=>setLoadKind(i,l))).size>1))return null;
 const included=session.items.filter(i=>i.status!=='skipped');if(!included.length)return null;
 const items:Item[]=included.map(i=>{
  const {logs,status,groupStart,...base}=structuredClone(i),same=plan.items.filter(x=>comparable(x,i)),saved=same.length===1?same[0]:undefined;
  const planned=saved?{...base,weight:saved.weight,rest:saved.rest,min:saved.min,max:saved.max,usePlannedWeight:saved.usePlannedWeight,targetReps:saved.targetReps,setTargets:saved.setTargets?Array.from({length:i.sets},(_,n)=>structuredClone(saved.setTargets![Math.min(n,saved.setTargets!.length-1)])):undefined}:base;
  return {...planned,id:uid()};
 });
 for(const i of items)if(i.group&&items.filter(x=>x.group===i.group).length<2){delete i.group;delete i.groupType;}
 return JSON.stringify(structure(plan.items))===JSON.stringify(structure(items))?null:{...plan,items};
}
export function applyTemplateUpdate(state:State,session:Session){const plan=templateUpdate(state,session);if(!plan)return state;return {...state,plans:state.plans.map(p=>p.id===plan.id?plan:p)};}
