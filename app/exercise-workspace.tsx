'use client';
import {useState,type ReactNode} from 'react';
import {Localized} from './i18n/language';
import {useFlowBack} from './planning-navigation';
export function ExerciseWorkspace({name,count,settings,records,extras,initialSection='settings',onSection}:{initialSection?:'settings'|'records'|'extras',onSection?:(section:'settings'|'records'|'extras')=>void,name:string,count:number,settings:ReactNode,records:ReactNode,extras:ReactNode}){
 const [section,storeSection]=useState<'settings'|'records'|'extras'>(initialSection);
 const setSection=(value:'settings'|'records'|'extras')=>{storeSection(value);onSection?.(value);};
 useFlowBack(section!=='settings',()=>setSection('settings'));
 const choices=[['settings','Einstellen'],['records',`Erfasste Sätze (${count})`],['extras','Extras']] as const;
 return <Localized><section className="exercise-workspace"><header><span className="eyebrow">AKTUELLE ÜBUNG</span><h2>{name}</h2><p>Änderungen gelten für diese Einheit. Deine gespeicherte Vorlage bleibt erhalten.</p></header><div className="exercise-workspace-nav" role="group" aria-label="Übung einstellen und korrigieren">{choices.map(([id,label])=><button type="button" key={id} aria-pressed={section===id} aria-controls={`exercise-panel-${id}`} onClick={()=>setSection(id)}>{label}</button>)}</div><div id="exercise-panel-settings" hidden={section!=='settings'}>{settings}</div><div id="exercise-panel-records" hidden={section!=='records'}><h3>Bereits gespeichert</h3>{count?records:<p className="exercise-workspace-empty">Noch kein Satz erfasst. Beende deinen ersten Satz im Training; danach kannst du ihn hier korrigieren.</p>}</div><div id="exercise-panel-extras" hidden={section!=='extras'}><h3>Details & Werkzeuge</h3>{extras}</div></section></Localized>;
}
