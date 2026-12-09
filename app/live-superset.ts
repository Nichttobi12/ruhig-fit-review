import {item,uid,type Session,groupRound} from './model.ts';
/** Pair from this point forward. Existing sets and a running rest remain untouched. */
export function addLiveSuperset(session:Session,exerciseId:string):Session {
 const s=structuredClone(session),current=s.items[s.current];
 if(!current||s.paused)throw Error('Wähle zuerst eine laufende Übung.');
 if(current.group)throw Error('Diese Übung ist bereits Teil einer Gruppe.');
 if(s.items.length>=300)throw Error('Maximal 300 Übungen pro Training.');
 if(exerciseId===current.exerciseId)throw Error('Wähle eine andere Übung für den Supersatz.');
 const group=current.group||uid(),members=s.items.filter(i=>i.id===current.id||i.group===group);
 const duplicate=members.some(i=>i.exerciseId===exerciseId);if(duplicate)throw Error('Diese Übung gehört bereits zum Supersatz.');
 for(const i of members){i.group=group;i.groupType='Supersatz';const pending=s.restPending?.exerciseId===i.id&&i.logs.find(l=>l.id===s.restPending?.setId)?.kind==='Arbeit';i.groupStart=Math.max(0,i.logs.filter(l=>l.kind==='Arbeit').length-(pending?1:0));}
 const remaining=Math.max(1,current.sets-(current.groupStart||0));
 const partner={...item(exerciseId),id:uid(),sets:remaining,rest:current.rest,group,groupType:'Supersatz',groupStart:0,logs:[],status:'pending'};
 // Insert after the last member, keeping the rest of the chosen template in order.
 const last=Math.max(...members.map(i=>s.items.findIndex(x=>x.id===i.id)));
 s.items.splice(last+1,0,partner);
 return s;
}
export function supersetNext(session:Session){
 const i=session.items[session.current];if(!i?.group)return undefined;
 const round=groupRound(i);
 return session.items.find(x=>x.group===i.group&&x.id!==i.id&&x.status!=='skipped'&&x.logs.filter(l=>l.kind==='Arbeit').length<x.sets&&groupRound(x)<round);
}

/** End the selected live exercise or pair without removing any recorded sets. */
export function finishLiveExercise(session:Session,itemId:string):Session {
 const s=structuredClone(session),from=s.items.find(i=>i.id===itemId);if(!from)return s;
 for(const i of s.items)if(i.id===from.id||from.group&&i.group===from.group)i.status='done';
 s.current=s.items.findIndex(i=>i.status==='pending'||i.status==='deferred');
 return s;
}

export function addLiveRound(session:Session):Session {
 const s=structuredClone(session),from=s.items[s.current];if(!from)return s;
 const members=s.items.filter(i=>i.id===from.id||from.group&&i.group===from.group&&i.status!=='skipped');
 if(members.some(i=>i.sets>=20))return s;
 for(const i of members){i.sets=Math.max(i.sets+1,i.logs.filter(l=>l.kind==='Arbeit').length+1);i.status='pending';}
 return s;
}
