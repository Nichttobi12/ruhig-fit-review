import type {State} from './model.ts';
export const IDLE_SYNC_MS=60000;
export const EDIT_SYNC_MS=900;
export function establishedAccount(s:State|null|undefined){return !!s&&(s.setupVersion===2||!!s.guide||s.plans.length>0||s.history.length>0||!!s.active||s.custom.length>0);}
export function existingAccountState(s:State):State{return s.setupVersion===2?s:{...s,setupVersion:2};}
export function shouldOfferSetup(remoteExists:boolean,local:State){return !remoteExists&&!establishedAccount(local);}
export function syncDelay(failures:number){return Math.min(300000,IDLE_SYNC_MS*2**Math.min(3,Math.max(0,failures)));}
/** Wake on edits and reconnect; do not poll a hidden or disconnected app. */
export function createSyncScheduler(options:{run:()=>Promise<boolean|void>,available:()=>boolean,setTimer:(fn:()=>void,ms:number)=>unknown,clearTimer:(id:unknown)=>void}){
 let timer:unknown,stopped=false,failures=0,running=false,requested=false;
 const clear=()=>{if(timer!==undefined)options.clearTimer(timer);timer=undefined;};
 const arm=(delay:number)=>{clear();if(!stopped&&options.available())timer=options.setTimer(()=>{timer=undefined;void tick();},delay);};
 const tick=async()=>{if(stopped||!options.available())return;if(running){requested=true;return;}clear();running=true;try{const success=await options.run();failures=success===false?failures+1:0;}catch{failures++;}finally{running=false;if(!stopped){const again=requested&&failures===0;requested=false;arm(again?EDIT_SYNC_MS:syncDelay(failures));}}};
 return {start:()=>arm(IDLE_SYNC_MS),changed:()=>{if(running)requested=true;else arm(EDIT_SYNC_MS);},wake:()=>{failures=0;clear();if(options.available())void tick();},stop:()=>{stopped=true;clear();}};
}
