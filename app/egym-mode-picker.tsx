'use client';
import {Localized} from './i18n/language';

import {ChevronDown} from 'lucide-react';
import {isEgym} from './egym-catalog';
import {trainingModes} from './equipment-modes';

/** Keep this shortcut specific to the EGYM catalog; ordinary machines stay unchanged. */
export function EgymModePicker({exerciseId,mode,disabled=false,onChange}:{exerciseId:string;mode:string;disabled?:boolean;onChange:(mode:string)=>void}){
 if(!isEgym(exerciseId))return null;
 return <Localized><label className="egym-mode-picker" title={disabled?'Für einen anderen Modus die Übung erneut hinzufügen.':'Wähle den Modus, der am EGYM-Gerät aktiv ist.'}>
  <span>Modus</span>
  <span className="egym-mode-control"><select aria-label="EGYM-Trainingsmodus" value={mode} disabled={disabled} onChange={event=>onChange(event.target.value)}>{trainingModes.map(value=><Localized><option key={value} value={value}>{value==='Standard'?'Klassisch':value}</option></Localized>)}</select><ChevronDown size={16} aria-hidden="true"/></span>
 </label></Localized>;
}
