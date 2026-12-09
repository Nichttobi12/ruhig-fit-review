import {seriesKey} from './analytics.ts';
import {setLoadKind,library,type State,type Session,type WorkItem,type SetLog} from './model.ts';
export type PersonalRecord={id:string,sessionId:string,exerciseId:string,name:string,loadKind?:'weight'|'bodyweight',time:number,machine:string,side:string,type:'weight'|'reps',weight:number,reps:number,previous:number,setId:string};
export function personalRecords(state:State):PersonalRecord[]{
 const best=new Map<string,{weight:number,reps:Map<number,number>}>(),events:PersonalRecord[]=[],all=[...library,...state.custom];
 for(const session of [...state.history].sort((a,b)=>a.start-b.start)){
 const groups=new Map<string,{item:WorkItem,side:string,logs:SetLog[]}>();
 for(const item of session.items){if(item.mode!=='Standard'||['pullup','extra-assisted-dip-machine'].includes(item.exerciseId))continue;
 for(const log of item.logs.filter(l=>l.kind==='Arbeit')){const key=seriesKey(item,log.side,setLoadKind(item,log)),group=groups.get(key)||{item,side:log.side,logs:[]};group.logs.push(log);groups.set(key,group);}}
 for(const [key,{item,side,logs}] of groups){const previous=best.get(key),max=Math.max(...logs.map(l=>l.weight)),heaviest=logs.filter(l=>l.weight===max).sort((a,b)=>b.reps-a.reps)[0],name=all.find(e=>e.id===item.exerciseId)?.name||'Eigene Übung';
 const add=(type:PersonalRecord['type'],log:SetLog,old:number)=>events.push({id:session.id+key+type+log.weight,sessionId:session.id,exerciseId:item.exerciseId,name,loadKind:setLoadKind(item,log),time:session.start,machine:item.machine,side,type,weight:log.weight,reps:log.reps,previous:old,setId:log.id});
 if(previous&&max>0&&max>previous.weight)add('weight',heaviest,previous.weight);
 const repBest=new Map<number,SetLog>();for(const log of logs)if(!repBest.has(log.weight)||repBest.get(log.weight)!.reps<log.reps)repBest.set(log.weight,log);
 for(const [weight,log] of repBest)if(previous?.reps.has(weight)&&log.reps>previous.reps.get(weight)!)add('reps',log,previous.reps.get(weight)!);
 best.set(key,{weight:Math.max(previous?.weight??0,max),reps:new Map([...(previous?.reps||[]),...[...repBest].map(([w,l])=>[w,Math.max(previous?.reps.get(w)??0,l.reps)] as [number,number])])});
 }}return events.sort((a,b)=>b.time-a.time);
}
export function sessionRecords(state:State,session:Session){const history=state.history.some(s=>s.id===session.id)?state.history:[...state.history,session];return personalRecords({...state,history}).filter(r=>r.sessionId===session.id);}
