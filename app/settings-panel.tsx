'use client';
import {Localized} from './i18n/language';
import {useFlowBack,useFlowPosition} from './planning-navigation';

import {useState,useRef,useEffect,type ReactNode} from 'react';
import {ArrowLeft,ChevronRight,UserRound,Palette,Dumbbell,Database,Settings2} from 'lucide-react';
const sections=[['profile','Dein Profil','Ziel, Trainingstage und Trainingsort',UserRound],['design','Darstellung','Design, Hell- und Dunkelmodus',Palette],['training','Training & Extras','Coach, Geräte und weitere Werkzeuge',Dumbbell],['data','Daten & Sicherung','Abgleichen, exportieren und importieren',Database],['setup','Einrichtung & App','Einrichtung, Informationen und Zurücksetzen',Settings2]] as const;
type Section=typeof sections[number][0];
export function SettingsPanel({initialPage,onPageChange,help,name,profile,design,training,data,setup,logout}:{initialPage:string|null;onPageChange:(page:string|null)=>void;help:()=>void;name:string;profile:ReactNode;design:ReactNode;training:ReactNode;data:ReactNode;setup:ReactNode;logout:ReactNode}){
 const [page,setCurrentPage]=useState<Section|null>(()=>sections.some(s=>s[0]===initialPage)?initialPage as Section:null);
 const setPage=(page:Section|null)=>{setCurrentPage(page);onPageChange(page);};
 useFlowBack(page!==null,()=>setPage(null));
 useFlowPosition(page||'settings');
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{if(page)heading.current?.focus({preventScroll:true});},[page]);
 const selected=sections.find(s=>s[0]===page);
 const contents={profile,design,training,data,setup};
 return <Localized><div className="settings-panel">{selected?<><button type="button" className="settings-back" onClick={()=>setPage(null)}><ArrowLeft size={18}/>Alle Einstellungen</button><h2 tabIndex={-1} ref={heading}>{selected[1]}</h2><div className="settings-content">{contents[selected[0]]}</div></>:<><div className="settings-account"><span className="avatar">{name.slice(0,2).toUpperCase()}</span><div><h2>{name}</h2><p>Deine Einstellungen</p></div></div><nav className="settings-menu" aria-label="Einstellungsbereiche">{sections.map(([id,title,subtitle,Icon])=><Localized><button type="button" key={id} onClick={()=>setPage(id)}><span className={'settings-symbol settings-'+id}><Icon size={21}/></span><span><b>{title}</b><small>{subtitle}</small></span><ChevronRight size={18}/></button></Localized>)}</nav></>}<button className="secondary app-help-open" onClick={help}>Hilfe & Orientierung<ChevronRight size={16}/></button><div className="settings-logout">{logout}</div></div></Localized>;
}
