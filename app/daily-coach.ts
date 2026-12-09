import {rememberedEquipment} from './equipment-modes.ts';
import {isEgym} from './egym-catalog.ts';
import {setLoadKind,library,item,comparable,setTarget,uid,type State,type Session,type Item,type Exercise} from './model.ts';
import {exerciseSeries} from './analytics.ts';
import {statisticsMuscleGroup} from './statistics-selection.ts';
import {personalRecords} from './personal-records.ts';
import {exerciseIconSpec} from './exercise-icon-spec.ts';
import {recommendations,coachLiveItem} from './training-coach.ts';
export type Readiness='Fit'|'Normal'|'Müde';
const work=(i:Session['items'][number])=>i.logs.filter(l=>l.kind==='Arbeit');
export function lighterItem(i:Item,enabled:boolean):Item{if(!enabled||isEgym(i.exerciseId)||library.some(e=>e.id===i.exerciseId&&e.equipment==='Digitaler Kabelzug')||i.mode!=='Standard'||['pullup','extra-assisted-dip-machine'].includes(i.exerciseId))return structuredClone(i);const reduce=(w:number)=>Math.max(0,Math.round(w*.9*2)/2);return {...structuredClone(i),weight:reduce(i.weight),...(i.weight>0?{usePlannedWeight:true}:{}),...(i.setTargets?{setTargets:i.setTargets.map(t=>({...t,...(t.weight!==undefined?{weight:reduce(t.weight)}:{})}))}:{})};}
export function withReadiness(session:Session,readiness:Readiness,lighter=false):Session{return {...structuredClone(session),readiness,lighterTraining:readiness==='Müde'&&lighter,items:session.items.map(i=>({...lighterItem(i,readiness==='Müde'&&lighter),logs:structuredClone(i.logs),status:i.status}))};}
export function todaySuggestions(state:State,now=Date.now()){
 const all=[...library,...state.custom],lastByMuscle=new Map<string,number>();for(const s of state.history.filter(s=>s.start<=now))for(const i of s.items.filter(i=>work(i).length)){const muscle=statisticsMuscleGroup(all.find(e=>e.id===i.exerciseId)?.muscle||'Sonstige');lastByMuscle.set(muscle,Math.max(lastByMuscle.get(muscle)||0,s.start));}
 return state.plans.filter(p=>p.items.length).map(plan=>{const muscles=[...new Set(plan.items.map(i=>statisticsMuscleGroup(all.find(e=>e.id===i.exerciseId)?.muscle||'Sonstige')))],last=muscles.map(m=>lastByMuscle.get(m)||0),mostRecent=Math.max(0,...last),lastPlan=Math.max(0,...state.history.filter(s=>s.planId===plan.id).map(s=>s.start));return {plan,muscles,lastPlan,mostRecent,score:last.reduce((n,t)=>n+(t?Math.min(60,(now-t)/86400000):61),0)/muscles.length,reason:mostRecent===0?'Für diese Muskelgruppen ist noch kein Training gespeichert.':mostRecent>now-36*3600000?'Diese Muskelgruppen hast du erst kürzlich trainiert.':`Diese Muskelgruppen hast du zuletzt vor ${Math.floor((now-mostRecent)/86400000)} Tagen trainiert.`};}).sort((a,b)=>Number(a.mostRecent>now-36*3600000)-Number(b.mostRecent>now-36*3600000)||b.score-a.score||a.lastPlan-b.lastPlan).slice(0,3);
}
export function weeklyCoach(state:State,now=Date.now()){
 const start=now-7*86400000,sessions=state.history.filter(s=>s.start>=start&&s.start<=now),previous=state.history.filter(s=>s.start>=start-7*86400000&&s.start<start),records=personalRecords(state).filter(r=>r.time>=start&&r.time<=now),series=exerciseSeries({...state,history:state.history.filter(s=>!s.lighterTraining)}),plateaus=series.filter(s=>s.mode==='Standard'&&s.points.length>=3&&s.points.at(-1)!.time>=start&&s.points.at(-1)!.time<=now).flatMap(s=>{const last=s.points.slice(-3),signature=(p:typeof last[number])=>JSON.stringify(p.logs.map(l=>[l.weight,l.reps]));if(!last.every(p=>signature(p)===signature(last[0])))return [];return [{exerciseId:s.exerciseId,machine:s.machine,side:s.side,weight:last[0].weight,reps:last[0].reps}];});
 const actions=sessions.filter(s=>!s.lighterTraining).slice().sort((a,b)=>b.start-a.start).flatMap(s=>recommendations(state,s).filter(r=>r.change&&r.canApply).map(r=>({...r,sessionId:s.id}))).filter((r,n,all)=>all.findIndex(x=>x.exerciseId===r.exerciseId)===n).slice(0,3);
 return {sessions:sessions.length,previous:previous.length,records,plateaus,actions,start,end:now};
}
export function alternativeVariants(state:State,exerciseId:string){const result:{key:string,item:Session['items'][number],time:number,side:string}[]=[];for(const s of [...state.history].sort((a,b)=>b.start-a.start))for(const i of s.items.filter(i=>i.exerciseId===exerciseId&&work(i).length))for(const side of [...new Set(work(i).map(l=>l.side))]){const key=JSON.stringify([i.machine,i.mode,side]);if(!result.some(v=>v.key===key)){const indexes=work(i).map((l,n)=>({l,n})).filter(x=>x.l.side===side);result.push({key,item:{...i,logs:indexes.map(x=>x.l),sets:Math.min(20,indexes.length),setTargets:indexes.slice(0,20).map(x=>setTarget(i,Math.min(x.n,i.sets-1)))},time:s.start,side});}}return result;}
export function alternativeItem(state:State,source:Item,exerciseId:string,variant=''):Item{
 const previous=alternativeVariants(state,exerciseId).find(v=>v.key===variant)?.item,logs=previous?work(previous):[],sets=source.sets,base={...item(exerciseId),sets,originalExerciseId:source.originalExerciseId||source.exerciseId,...(source.group?{group:source.group,groupType:source.groupType}:{})};
 if(!previous)return base;
 const targets=Array.from({length:sets},(_,n)=>{const log=logs[n]||logs.at(-1)!,target=setTarget(previous,Math.min(n,previous.sets-1));return {...target,weight:log.weight};});
 return {...base,mode:previous.mode,machine:previous.machine,note:previous.note,min:targets[0].min,max:targets[0].max,rest:targets[0].rest,weight:targets[0].weight,usePlannedWeight:true,setTargets:targets};
}
export function replaceLiveExercise(state:State,session:Session,exerciseId:string,variant=''):Session{
 const s=structuredClone(session),old=s.items[s.current];if(!old||s.paused||s.restPending)throw Error('Beende zuerst die Pause und setze das Training fort.');if(exerciseId===old.exerciseId)throw Error('Wähle eine andere Übung.');if(old.logs.length&&s.items.length>=300)throw Error('Maximal 300 Übungen pro Training.');
 const source={...old,sets:Math.max(1,old.sets-work(old).length)},replacement={...lighterItem(alternativeItem(state,source,exerciseId,variant),!!s.lighterTraining),id:uid(),logs:[],status:'pending',groupStart:0};
 if(old.group){for(const member of s.items.filter(i=>i.group===old.group))member.groupStart=work(member).length;}
 if(old.logs.length){old.status='done';delete old.group;delete old.groupType;s.items.splice(s.current+1,0,replacement);s.current++;}else s.items[s.current]=replacement;
 return s;
}

export function alternativeCandidates(all:Exercise[],sourceId:string){const source=all.find(e=>e.id===sourceId);if(!source)return [];const family=exerciseIconSpec(source).family;return all.filter(e=>e.id!==sourceId&&e.muscle===source.muscle&&(e.pattern===source.pattern||family!=='custom'&&exerciseIconSpec(e).family===family));}

export function prepareLiveItem(state:State,i:Item,lighter:boolean){let remembered=rememberedEquipment(state,i);if(remembered.mode==='Standard'&&!isEgym(remembered.exerciseId)){const last=[...state.history].sort((a,b)=>b.start-a.start).flatMap(s=>s.items).find(x=>x.exerciseId===remembered.exerciseId&&x.mode===remembered.mode&&x.machine===remembered.machine&&work(x).length);if(last){const kind=setLoadKind(last,work(last).at(-1)!);remembered={...remembered,loadKind:kind,...(kind==='bodyweight'?{weight:0}:{})};}}let target=coachLiveItem(state,remembered);if(lighter&&!target.usePlannedWeight&&!target.setTargets?.some(t=>t.weight!==undefined)){const previous=[...state.history].sort((a,b)=>b.start-a.start).flatMap(s=>s.items.filter(x=>comparable(x,target)&&work(x).length))[0];if(previous)target={...target,weight:work(previous)[0].weight,usePlannedWeight:true};}return lighterItem(target,lighter);}
