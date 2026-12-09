'use client';
import {Localized} from './i18n/language';

import {Check,ChevronRight,ChevronDown} from 'lucide-react';
import type {State,Session} from './model';
import {ProgressionReview} from './progression-feedback-view';
import {completedTrainings,completionMetrics} from './training-presentation';
export function TrainingCompletion({data,session,onFeeling}:{data:State,session:Session,onFeeling?:(value:string)=>void}){
 const m=completionMetrics(session);
 return <Localized><><section className="training-completion"><span className="completion-check" aria-hidden="true"><Check size={29}/></span><h2>{session.source==='manual'?'Training erfasst':'Training geschafft'}</h2><p>{session.name}</p><div className="completion-metrics"><div><strong>{m.minutes}</strong><span>Minuten</span></div><div><strong>{m.sets}</strong><span>Sätze</span></div><div><strong>{m.exercises}</strong><span>Übungen</span></div></div></section>{onFeeling&&<section className="progress-feeling"><div><b>Wie war es für dich?</b><small>Optional · du kannst deine Einschätzung ändern</small></div><div role="group" aria-label="Anstrengung des Trainings">{[{value:'Zu leicht',label:'Zu leicht'},{value:'Gut',label:'Passend'},{value:'Schwer',label:'Zu schwer'},...(session.feeling==='Erschöpft'?[{value:'Erschöpft',label:'Erschöpft'}]:[])].map(({value,label})=><Localized><button key={value} className="secondary" aria-pressed={session.feeling===value} onClick={()=>onFeeling(session.feeling===value?'':value)}>{label}</button></Localized>)}</div>{session.feeling==='Zu leicht'&&<p className="week-note">Prüfe vor dem nächsten Start die vorgeschlagenen Satzvorgaben. Deine Einschätzung allein erhöht keine Gewichte.</p>}</section>}<ProgressionReview data={data} session={session}/></></Localized>;
}
export function LastTraining({history,open}:{history:Session[],open:(s:Session)=>void}){
 const completed=completedTrainings(history);if(!completed.length)return null;
 const row=(session:Session)=>{const m=completionMetrics(session);return <Localized><button className="completed-training-row" key={session.id} onClick={()=>open(session)}><span className="last-training-check" aria-hidden="true"><Check size={20}/></span><span><b>{session.name}</b><small>{new Date(session.start).toLocaleDateString('de-DE')} · {m.sets} {m.sets===1?'Satz':'Sätze'} · {m.minutes} Min.</small></span><ChevronRight size={20}/></button></Localized>};
 return <Localized><section className="last-training-preview"><h3>Zuletzt abgeschlossen</h3>{row(completed[0])}{completed.length>1&&<details className="completed-history"><summary>Alle abgeschlossenen Trainings <span>{completed.length}</span><ChevronDown size={18}/></summary><div>{completed.slice(1).map(row)}</div></details>}</section></Localized>;
}
