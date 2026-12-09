'use client';
import {Localized} from './i18n/language';

import type {WorkItem} from './model';
import {suggestedRest} from './training-coach';
export function LiveExerciseSetup({item,update,disabled}:{item:WorkItem,update:(patch:Partial<WorkItem>)=>void,disabled:boolean}) {
 const completed=item.logs.filter(l=>l.kind==='Arbeit').length;
 return <Localized><fieldset className="live-exercise-setup" disabled={disabled}><legend>Satzplanung</legend><div className="formgrid"><label className="field">Sätze<input aria-label="Geplante Sätze" type="number" min={Math.max(1,completed)} max="20" value={item.sets} onChange={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=Math.max(1,completed)&&n<=20)update({sets:n});}}/></label><label className="field">Ziel-Wiederholungen{item.min!==item.max&&<small className="set-range-hint">Aktuell: {item.min}–{item.max} Wdh.</small>}<input aria-label="Ziel-Wiederholungen" type="number" min="1" max="300" value={item.min} onChange={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=1&&n<=300)update({min:n,max:n,setTargets:undefined});}}/></label><label className="field">Satzpause<select aria-label="Geplante Satzpause" value={item.rest} onChange={e=>update({rest:Number(e.target.value),setTargets:undefined})}>{[...new Set([30,60,90,120,180,240,300,600,item.rest])].sort((a,b)=>a-b).map(n=><Localized><option value={n} key={n}>{Math.floor(n/60)}:{String(n%60).padStart(2,'0')} Min.</option></Localized>)}</select></label></div><button type="button" className="textbutton" onClick={()=>update({rest:suggestedRest(item),setTargets:undefined})}>Pausen-Startwert verwenden: {Math.floor(suggestedRest(item)/60)}:{String(suggestedRest(item)%60).padStart(2,'0')} Min.</button></fieldset></Localized>;
}
