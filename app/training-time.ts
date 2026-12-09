import type {Session} from './model.ts';
export function elapsedTrainingSeconds(session:Session,now:number){const end=session.end??(session.paused?session.pausedAt??now:now);return Math.max(0,Math.floor((end-session.start-(session.pausedMs||0))/1000));}
export const timerText=(seconds:number)=>`${Math.floor(Math.max(0,seconds)/60).toString().padStart(2,'0')}:${Math.floor(Math.max(0,seconds)%60).toString().padStart(2,'0')}`;
/** A confirmed set must release its keyboard before its input leaves the page. */
export function releaseTrainingInput(doc:Document){const field=doc.activeElement as HTMLElement|null;if(field?.matches('input,textarea,select,[contenteditable="true"]'))field.blur();}
export function canConfirmSet(session:Session|null,sessionId:string,exerciseId:string){return !!session&&session.id===sessionId&&session.items[session.current]?.id===exerciseId&&!session.paused&&!session.restPending;}
export function canConfirmRest(session:Session|null,setId:string|undefined){return !!session&&!session.paused&&!!setId&&session.restPending?.setId===setId;}
