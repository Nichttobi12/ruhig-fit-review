'use client';
import {Localized} from './i18n/language';

import {CalendarDays,ChartNoAxesCombined,Leaf,Activity,ChevronRight} from 'lucide-react';
export function AnalysisOptions({choose}:{choose:(view:string)=>void}){
 const options=[{view:'Kalender',name:'Kalender',detail:'Trainings nach Datum',icon:CalendarDays},{view:'weeklycoach',name:'Wochenrückblick',detail:'Deine letzten 7 Tage',icon:Leaf},{view:'Berichte',name:'Monatsbericht',detail:'Dein Training pro Monat',icon:ChartNoAxesCombined},{view:'Körper & Ziele',name:'Körper & Ziele',detail:'Messwerte und Ziele',icon:Activity}];
 return <Localized><div className="analysis-options">{options.map(({view,name,detail,icon:Icon})=><Localized><button key={view} onClick={()=>choose(view)}><span className="analysis-option-icon"><Icon size={23}/></span><span><b>{name}</b><small>{detail}</small></span><ChevronRight size={19}/></button></Localized>)}</div></Localized>;
}
