import {fixedLoad} from './equipment-modes.ts';
import type {ManualSet} from './manual-training.ts';
export function parsePause(value:string):number|undefined{
 const s=value.trim();if(!s)return undefined;
 if(/^\d+:\d{1,2}$/.test(s)){const [m,sec]=s.split(':').map(Number);if(sec<60&&m*60+sec<=600)return m*60+sec;return NaN;}
 return /^\d+$/.test(s)&&Number(s)<=600?Number(s):NaN;
}
export function pauseParts(value:string){const n=parsePause(value);return n===undefined?{minutes:'',seconds:''}:Number.isFinite(n)?{minutes:String(Math.floor(n/60)),seconds:String(n%60)}:{minutes:value.split(':')[0]||'',seconds:value.split(':')[1]||''};}
export function joinPause(minutes:string,seconds:string){return minutes===''&&seconds===''?'':`${minutes||'0'}:${(seconds||'0').padStart(2,'0')}`;}
export function manualSetError(s:ManualSet,mode='Standard'){const w=Number(s.weight.trim().replace(',','.')),r=Number(s.reps),rest=parsePause(s.rest);if(fixedLoad(mode)&&(!s.weight.trim()||!Number.isFinite(w)||w<0||w>2000))return 'Bitte ein Gewicht von 0 bis 2000 kg eintragen.';if(!s.reps.trim()||!Number.isInteger(r)||r<1||r>300)return 'Bitte 1 bis 300 ganze Wiederholungen eintragen.';if(rest!==undefined&&!Number.isFinite(rest))return 'Pause prüfen: maximal 10 Minuten, Sekunden von 0 bis 59.';if(mode==='Exzentrisch'&&(!s.negative?.trim()||!Number.isFinite(Number(s.negative.replace(',','.')))||Number(s.negative.replace(',','.'))<0||Number(s.negative.replace(',','.'))>2000))return 'Bitte den Widerstand beim Nachgeben von 0 bis 2000 kg erfassen.';if(s.duration&&(!Number.isFinite(Number(s.duration))||Number(s.duration)<0||Number(s.duration)>3600))return 'Dauer prüfen: maximal 60 Minuten.';return '';}
export function confirmManualSet(s:ManualSet,mode='Standard'):ManualSet{const error=manualSetError(s,mode);if(error)throw Error(error);return {...s,confirmed:true};}
export function copyManualSet(s?:ManualSet):ManualSet{return {weight:s?.weight||'',reps:s?.reps||'',rest:s?.rest||'',negative:s?.negative||'',duration:'',result:'',loadProfile:'',confirmed:false};}

/** Explicitly confirm the entered exercise in one action; no partial acceptance on invalid rows. */
export function confirmManualExercise(sets:ManualSet[],mode='Standard'):ManualSet[]{
 if(!sets.length)throw Error('Trage mindestens einen Satz ein.');
 return sets.map((s,n)=>{try{return confirmManualSet(s,mode)}catch(error){throw Error(`Satz ${n+1}: ${(error as Error).message}`)}});
}
