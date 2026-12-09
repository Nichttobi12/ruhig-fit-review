import {itemLoadKind,setLoadKind,type Session,type LoadKind} from './model.ts';
export function canRemoveLiveSet(session:Session){
 const current=session.items[session.current];if(!current||session.paused||current.status==='skipped')return false;
 const members=session.items.filter(i=>i.id===current.id||current.group&&i.group===current.group&&i.status!=='skipped');
 return members.every(i=>i.sets>Math.max(1,i.logs.filter(l=>l.kind==='Arbeit').length));
}
/** Remove only the last unperformed set (or round). Recorded sets and running rest are untouched. */
export function removeLiveSet(session:Session):Session{
 if(!canRemoveLiveSet(session))return session;
 const next=structuredClone(session),current=next.items[next.current];
 for(const i of next.items)if(i.id===current.id||current.group&&i.group===current.group&&i.status!=='skipped'){
  i.sets--;if(i.setTargets)i.setTargets=i.setTargets.slice(0,i.sets);
 }
 return next;
}
export function changeLiveLoadKind(session:Session,kind:LoadKind):Session{
 const current=session.items[session.current];if(!current||session.paused||session.restPending||current.mode!=='Standard'||itemLoadKind(current)===kind)return session;
 const next=structuredClone(session),i=next.items[next.current],last=i.logs.filter(l=>setLoadKind(i,l)==='weight').at(-1);
 i.loadKind=kind;i.weight=kind==='bodyweight'?0:last?.weight??0;i.usePlannedWeight=true;i.setTargets=undefined;
 return next;
}

/** Zero remains a numeric load; bodyweight is selected only by an explicit extra minus. */
export function stepLiveWeight(weight:number,kind:LoadKind,direction:-1|1,step:number,allowBodyweight=true){
 if(kind==='bodyweight')return {weight:0,kind:direction===1?'weight' as const:'bodyweight' as const};
 if(weight===0&&direction===-1&&allowBodyweight)return {weight:0,kind:'bodyweight' as const};
 const value=Number.isFinite(weight)?weight:0;
 return {weight:Math.min(2000,Math.max(0,Math.round((value+direction*step)*100)/100)),kind:'weight' as const};
}
