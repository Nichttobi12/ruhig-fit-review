'use client';
import {Localized} from './i18n/language';

import {ExerciseProgressCard} from './progression-feedback-view';
import {progressionFeedback} from './progression-feedback';
import {planBriefing,suggestedRest} from './training-coach';
import {library,type State,type Session,type Item} from './model';
import {Leaf,ChevronDown} from 'lucide-react';
import {ExercisePicture} from './exercise-picture';
import {briefingSummary} from './briefing-summary';
export function PlanBriefing({data,plan}:{data:State,plan:State['plans'][number]}){
 const entries=briefingSummary(data,plan),changed=entries.filter(e=>e.changed),unchanged=entries.filter(e=>!e.changed);
 return <Localized><details className="coach-briefing coach-briefing-compact"><summary><span className="briefing-leaf" aria-hidden="true"><Leaf size={20}/></span><span className="briefing-heading"><b>{changed.length?`${changed.length} ${changed.length===1?'Übung angepasst':'Übungen angepasst'}`:'Dein Plan bleibt wie eingestellt'}</b><small>{changed.length?'Neue Ziele sind vorbereitet · Ansehen':'Coach-Hinweise ansehen'}</small></span><ChevronDown size={18}/></summary><div className="briefing-content">{changed.length>0&&<div className="briefing-changes">{changed.map(e=><Localized><article className="briefing-change" key={e.id}><div className="briefing-change-heading">{e.exercise&&<ExercisePicture exercise={e.exercise} compact/>}<h4>{e.name}</h4></div><p className="briefing-change-value">{e.changes.map((text,n)=><span key={n}>{text}</span>)}</p><details className="briefing-why"><summary>Warum diese Anpassung?</summary><p>{e.reason}</p></details></article></Localized>)}</div>}{unchanged.length>0&&(changed.length?<details className="briefing-other"><summary>{unchanged.length} weitere {unchanged.length===1?'Übung':'Übungen'} unverändert</summary><BriefingNotes entries={unchanged}/></details>:<BriefingNotes entries={unchanged}/>)}<p className="briefing-footnote">Du kannst die Werte im Training jederzeit ändern.</p></div></details></Localized>;
}
function BriefingNotes({entries}:{entries:ReturnType<typeof briefingSummary>}){return <Localized><div className="briefing-notes">{entries.map(e=><Localized><div key={e.id}><b>{e.name}</b><p>{e.note}</p></div></Localized>)}</div></Localized>;}

export function TrainingReview({data,session,itemId}:{data:State,session:Session,itemId?:string}){
 const entries=progressionFeedback(data,session).entries.filter(e=>!itemId||e.item.id===itemId);
 return <Localized><div className="progress-exercise-list">{entries.map(e=><Localized><ExerciseProgressCard key={e.item.id} entry={e}/></Localized>)}</div></Localized>;
}
export function ExerciseCoach({data,item}:{data:State,item:Item}){const b=planBriefing(data,{id:'',name:'',items:[item]})[0];return <Localized><details className="exercise-coach"><summary>Coach: {b.recommendation?.action==='increase'?'Heute etwas steigern':b.recommendation?.action==='reduce'?'Heute leichter trainieren':b.recommendation?.action==='rest'?'Mehr Erholung einplanen':'Dein Ziel für diese Übung'}</summary><p>{b.recommendation?.reason||`Orientierung: ${item.min}–${item.max} Wiederholungen und etwa ${suggestedRest(item)} Sekunden Satzpause. Bestätige nur tatsächlich ausgeführte Sätze.`}</p></details></Localized>;}
