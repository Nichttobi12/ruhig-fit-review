'use client';
import {Localized} from './i18n/language';

import {ChevronRight,CalendarDays} from 'lucide-react';
import type {State,Session} from './model';
import {weekOverview} from './home-week';
export function HomeWeek({data,open}:{data:State,open?:(s:Session)=>void}){
 const week=weekOverview(data),trained=week.groups.filter(g=>g.sets>0);
 return <Localized><section className="card home-week-summary"><header><span><CalendarDays size={18}/>Krafttraining diese Woche</span><small>Seit Montag</small></header><div className="home-week-counts"><span><b>{week.trainings}</b>{week.trainings===1?'Training':'Trainings'}</span><span><b>{week.sets}</b>{week.sets===1?'Arbeitssatz':'Arbeitssätze'}</span></div>{trained.length?<div className="home-muscle-chips">{trained.map(g=><Localized><span key={g.name}>{g.name}<b>{g.sets}</b></span></Localized>)}</div>:<p>Noch kein abgeschlossenes Training diese Woche.</p>}<details><summary>Muskelgruppen & letzte Einheiten<ChevronRight size={17}/></summary><div>{week.groups.length?week.groups.map(g=><Localized><button key={g.name} disabled={!open} onClick={()=>{const s=data.history.find(s=>s.id===g.sessionId);if(s)open?.(s)}}><span><b>{g.name}</b><small>{g.sets?`${g.sets} Sätze diese Woche`:'Diese Woche noch nicht erfasst'}</small></span><span>{new Date(g.last).toLocaleDateString('de-DE',{day:'numeric',month:'short'})}<ChevronRight size={16}/></span></button></Localized>):<p>Deine Muskelgruppen erscheinen nach dem ersten Training.</p>}</div><small>Zuordnung zur Hauptmuskelgruppe der erfassten Übungen.</small></details></section></Localized>;
}
