'use client';
import {Localized} from './i18n/language';

import {useEffect} from 'react';
import {Check,Sparkles} from 'lucide-react';
import {defaultAppearance,resolvedAppearance,type AppearancePreferences} from './appearance';
export function useAppearance(preferences?:AppearancePreferences){
 useEffect(()=>applyAppearance(preferences),[preferences?.style,preferences?.reduceMotion,preferences?.reduceTransparency]);
}
export function applyAppearance(preferences?:AppearancePreferences){
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)'),transparency=window.matchMedia('(prefers-reduced-transparency: reduce)'),contrast=window.matchMedia('(prefers-contrast: more)');
 const update=()=>{const a=resolvedAppearance(preferences,navigator.userAgent,navigator.maxTouchPoints,motion.matches,transparency.matches||contrast.matches),root=document.documentElement;
 for(const [key,value] of Object.entries({ui:a.ui,motion:a.motion,transparency:a.transparency}))if(root.dataset[key]!==value)root.dataset[key]=value;};
 update();for(const media of [motion,transparency,contrast])media.addEventListener('change',update);
 return()=>{for(const media of [motion,transparency,contrast])media.removeEventListener('change',update);};
}
export function AppearanceControls({value,onChange}:{value?:AppearancePreferences,onChange:(v:AppearancePreferences)=>void}){
 const p=value??defaultAppearance;
 return <Localized><section className="appearance-settings"><div className="appearance-title"><Sparkles size={20}/><div><h3>Dein Design</h3><p>Gleiche Bedienung. Dein eigener Stil.</p></div></div><div className="appearance-options" role="group" aria-label="Design wählen">{(['auto','apple','android'] as const).map(style=><Localized><button key={style} className={'appearance-option preview-'+style} aria-pressed={p.style===style} onClick={()=>onChange({...p,style})}><span className="appearance-mini" aria-hidden="true"><i/><i/><i/><em/></span><b>{style==='auto'?'Automatisch':style==='apple'?'Apple':'Android'}{p.style===style&&<Check size={14}/>}</b><small>{style==='auto'?'Passend zum Gerät':style==='apple'?'Klar & gläsern':'Farbig & markant'}</small></button></Localized>)}</div><div className="appearance-switches"><label><span><b>Weniger Transparenz</b><small>Solide Flächen statt Glaseffekten</small></span><input type="checkbox" checked={p.reduceTransparency} onChange={ev=>onChange({...p,reduceTransparency:ev.target.checked})}/></label><label><span><b>Weniger Bewegung</b><small>Ruhige Übergänge ohne Animationen</small></span><input type="checkbox" checked={p.reduceMotion} onChange={ev=>onChange({...p,reduceMotion:ev.target.checked})}/></label></div></section></Localized>;
}
