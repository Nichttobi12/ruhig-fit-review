'use client';
import {Localized} from './i18n/language';

import {ArrowUpRight,Check,ChevronDown,Target,Clock,Info} from 'lucide-react';
import {progressionFeedback,liveProgressGoal,type exerciseFeedback} from './progression-feedback';
import {durationLabel} from './briefing-summary';
import {setReadout} from './equipment-modes';
import {ExercisePicture} from './exercise-picture';
import type {State,Session,WorkItem} from './model';
const number=(n:number)=>n.toLocaleString('de-DE',{maximumFractionDigits:2});
type Entry=ReturnType<typeof exerciseFeedback>;
export function ExerciseProgressCard({entry:e}:{entry:Entry}){
 const r=e.r,bodyweight=(e.item.loadKind==='bodyweight'||e.exercise?.equipment==='Körpergewicht')&&e.logs.every(l=>l.weight===0);
 return <Localized><article className="progress-exercise-card">
  <header>
   {e.exercise&&<span className="progress-exercise-image"><ExercisePicture exercise={e.exercise} compact/></span>}
   <div className="progress-exercise-name"><h4>{e.exercise?.name||'Eigene Übung'}</h4><span className="progress-muscle">{e.exercise?.muscle||'Eigene Übung'}</span></div>
   <span className="progress-set-result" aria-label={`${e.inTarget} von ${e.logs.length} Sätzen im Ziel`}>{e.inTarget}/{e.logs.length}<small>im Ziel</small></span>
  </header>
  <span className={e.progressed?'progress-comparison is-positive':'progress-comparison'}>{e.progressed&&<ArrowUpRight size={15}/>} {e.comparison}</span>
  <ol className="progress-set-chips" aria-label="Deine absolvierten Arbeitssätze">{e.logs.map((l,n)=><Localized><li key={n}><small>Satz {n+1}</small><span>{bodyweight?`Eigengewicht × ${l.reps} Wdh.${l.side!=='Beide'?' · '+l.side:''}`:setReadout(e.item.mode,l)}</span></li></Localized>)}</ol>
  <div className="progress-next">
   <span><Target size={15}/>{e.historical&&r?.canApply?'Ziel aus dieser Einheit':e.title}</span>
   {r?.canApply&&<><strong>{bodyweight?'Eigengewicht':number(r.weight)+' kg'}<span> · {e.goals?e.goals.join(' / '):`${r.min}–${r.max}`} Wdh.</span></strong><small><Clock size={13}/>{durationLabel(r.rest)} Pause</small></>}
  </div>
  <details className="progress-why"><summary>Details{e.previous?' & Vergleich':''}<ChevronDown size={15}/></summary>
   <p>{r?.canApply?r.reason:e.reason}</p>
   {e.blockers.slice(1).map(t=><Localized><p key={t}>{t}</p></Localized>)}
   {r?.canApply&&<p>{e.historical?'Rückblick · aktuelle Ziele folgen deinem neuesten Training':e.automatic?'Für dein nächstes Training automatisch vorbereitet':'Empfehlung · deine eigene Vorlage bleibt erhalten'}</p>}
   {e.plateau&&<p>Drei vergleichbare Einheiten ohne Veränderung. Versuche zuerst die zusätzliche Wiederholung; prüfe sonst Pause und Ausführung.</p>}
   {e.previous&&<div className="progress-before"><small>Vorher · {new Date(e.previous.session.start).toLocaleDateString('de-DE')}</small><ol className="progress-set-chips">{e.old.map((l,n)=><Localized><li key={n}><small>Satz {n+1}</small><span>{setReadout(e.item.mode,l)}</span></li></Localized>)}</ol></div>}
   <p>„Im Ziel“ bedeutet: mindestens die eingestellte Wiederholungszahl. Die Ausführung lässt sich aus den Zahlen nicht beurteilen.</p>
  </details>
 </article></Localized>;
}

export function ProgressionReview({data,session}:{data:State,session:Session}){
 const report=progressionFeedback(data,session),limit=data.profile.coach==='Ruhig'?1:3;
 if(!report.entries.length)return null;
 return <Localized><section className="progress-review"><header><span className="progress-review-symbol"><Target size={21}/></span><div><h3>Das nimmst du mit</h3><p>{report.improved?`${report.improved} ${report.improved===1?'Übung mit':'Übungen mit'} mehr Gewicht im Ziel oder mehr Wiederholungen bei gleicher Last.`:report.first===report.entries.length?'Dein Ausgangspunkt steht. Ab jetzt können wir vergleichen.':'Dranbleiben zählt. Dein nächster Schritt steht unten.'}</p></div></header><div className="progress-target-count"><span><Check size={16}/>{report.inTarget} von {report.sets} Arbeitssätzen im Ziel</span><progress value={report.inTarget} max={report.sets} aria-label="Arbeitssätze mit mindestens der Zielwiederholungszahl"/></div><div className="progress-exercise-list">{report.entries.slice(0,limit).map(e=><Localized><ExerciseProgressCard key={e.item.id} entry={e}/></Localized>)}</div>{report.entries.length>limit&&<details className="progress-more"><summary>{report.entries.length-limit} weitere Übungen<ChevronDown size={17}/></summary><div className="progress-exercise-list">{report.entries.slice(limit).map(e=><Localized><ExerciseProgressCard key={e.item.id} entry={e}/></Localized>)}</div></details>}<details className="progress-method"><summary><Info size={16}/>So funktioniert dein Fortschritt<ChevronDown size={15}/></summary><p>Zuerst bei gleichem Gewicht die Wiederholungen steigern. Wenn alle Sätze das obere Ziel erreichen und genügend Reserve oder wiederholte Bestätigung vorliegt, bereitet der Coach den nächsten Gewichtsschritt vor. Danach beginnst du wieder am unteren Ende deines Bereichs.</p><p>Eine längere Pause kann helfen, wenn spätere Sätze stark abfallen. Fehlende Daten, veränderte Vorgaben und Geräteprogramme verhindern pauschale Anpassungen. Mehr bewegte Kilos allein beweisen keinen Muskelzuwachs.</p><p>Neue Werte sind Ziele. Speichere immer nur die Wiederholungen, die du tatsächlich ausgeführt hast.</p><a href="https://pubmed.ncbi.nlm.nih.gov/19204579/" target="_blank" rel="noreferrer">Grundlage: ACSM · Progression im Krafttraining</a></details></section></Localized>;
}
export function LiveProgressGoal({data,session,item,side}:{data:State,session:Session,item:WorkItem,side:string}){
 const {old,goal,range,newWeight}=liveProgressGoal(data,session,item,side);
 if(!old&&goal===undefined)return null;
 return <Localized><div className="live-progress-goal"><Target size={16}/><span>{old&&<small>Letztes Mal: {setReadout(item.mode,old)}</small>}<b>{goal!==undefined?`Ziel für diesen Satz: ${goal} Wdh.`:newWeight?`Neues Gewicht · ${range.min}–${range.max} Wdh. anpeilen`:`Heute: ${range.min}–${range.max} Wdh. · sauber & kontrolliert`}</b></span></div></Localized>;
}
