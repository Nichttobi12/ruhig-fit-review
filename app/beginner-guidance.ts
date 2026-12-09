import type {State,Session} from './model.ts';

/** Only the current guide's completed, actually trained sessions count as experience. */
export function beginnerStage(data:State,session?:Session){
 const guide=data.guide;
 if(!guide?.help||session&&(session.start<guide.createdAt||!guide.planIds.includes(session.planId)))return null;
 const completed=data.history.filter(s=>s.end!==undefined&&s.start>=guide.createdAt&&guide.planIds.includes(s.planId)&&s.items.some(i=>i.logs.some(l=>l.kind==='Arbeit')));
 return {completed:completed.length,early:completed.length<3};
}
export function plannerSteps(experience:string){return experience==='new'||experience==='returning'?[0,2,3,5]:[0,1,2,3,4,5];}
