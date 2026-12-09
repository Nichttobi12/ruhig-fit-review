import type {State} from './model.ts';
export const TRASH_RETENTION_MS=30*24*60*60*1000;
export function availableDeletedTrainings(state:Pick<State,'deletedTrainings'>,now=Date.now()){
 return (Array.isArray(state.deletedTrainings)?state.deletedTrainings:[]).filter(e=>e&&Number.isFinite(e.deletedAt)&&e.deletedAt>=0&&e.deletedAt+TRASH_RETENTION_MS>now&&e.session&&e.session.end!==undefined).sort((a,b)=>b.deletedAt-a.deletedAt);
}
/** Expired entries are discarded on load, changes and server reads/writes. */
export function pruneTrainingTrash<T extends Pick<State,'deletedTrainings'>&Partial<Pick<State,'history'>>>(state:T,now=Date.now()):T{
 if(!state.deletedTrainings)return state;
 const entries=availableDeletedTrainings(state,now);
 // A trash entry is the deletion marker, including when a just-created session
 // arrives from another tab before its earlier save finishes. Never show both.
 const deletedIds=new Set(state.deletedTrainings.filter(e=>e?.session?.end!==undefined&&Number.isFinite(e.deletedAt)&&e.deletedAt>=0).map(e=>e.session.id));
 return {...state,deletedTrainings:entries,...(Array.isArray(state.history)?{history:state.history.filter(s=>!deletedIds.has(s.id))}:{})};
}
export function restoreDeletedTraining(state:State,id:string,now=Date.now()):State{
 const entry=availableDeletedTrainings(state,now).find(e=>e.session.id===id);
 if(!entry)return pruneTrainingTrash(state,now);
 const next=structuredClone(pruneTrainingTrash(state,now));
 // Keep a running workout and any existing history entry untouched.
 if(next.active?.id===id)return next;
 if(!next.history.some(s=>s.id===id))next.history.push(entry.session);
 next.history.sort((a,b)=>a.start-b.start);
 next.deletedTrainings=next.deletedTrainings!.filter(e=>e.session.id!==id);
 return next;
}
