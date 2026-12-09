'use client';
import {useState} from 'react';
import {useFlowBack} from './planning-navigation';
import type {HomeKind} from './home-catalog';
import {Localized} from './i18n/language';

import {ArrowRight,Dumbbell,Flower2,NotebookPen,Sparkles} from 'lucide-react';
export function TrainingEntryChoice({template=false,manual,home,plans,help}:{template?:boolean,manual:()=>void,home:(kind?:HomeKind)=>void,plans:()=>void,help:()=>void}){
 const [strength,setStrength]=useState(false);
 useFlowBack(!template&&strength,()=>setStrength(false));
 const choices=template?[
  {title:'Hilf mir beim Trainingsplan',note:'Passende Wochenaufteilung und Übungen finden.',icon:Sparkles,action:help},
  {title:'Ich lege alles selbst fest',note:'Einen eigenen Plan mit meinen Übungen füllen.',icon:NotebookPen,action:manual},
  {title:'Plan für zu Hause',note:'Bänder, Pilates, Yoga oder Beweglichkeit.',icon:Flower2,action:()=>home()}
 ]:strength?[
  {title:'Meinen Plan wählen',note:'Eine gespeicherte Einheit ansehen und starten.',icon:NotebookPen,action:plans},
  {title:'Frei trainieren',note:'Übungen während des Trainings hinzufügen.',icon:Dumbbell,action:manual},
  {title:'Hilf mir beim Trainingsplan',note:'Einen passenden Ablauf Schritt für Schritt erstellen.',icon:Sparkles,action:help}
 ]:[
  {title:'Krafttraining',note:'Mit Plan oder frei im Studio trainieren.',icon:Dumbbell,action:()=>setStrength(true)},
  {title:'Homeworkout',note:'Körpergewicht oder deine Widerstandsbänder.',icon:Flower2,action:()=>home('strength')},
  {title:'Pilates',note:'Kontrolliert auf der Matte trainieren.',icon:Flower2,action:()=>home('pilates')},
  {title:'Yoga',note:'Haltungen und Atmung verbinden.',icon:Flower2,action:()=>home('yoga')},
  {title:'Beweglichkeit',note:'Eine ruhige Bewegungseinheit auswählen.',icon:Flower2,action:()=>home('mobility')}

 ];
 return <Localized><div className={"training-entry"+(!template&&!strength?" training-kind-entry":"")}><span className="eyebrow">{template?'DEIN NÄCHSTER PLAN':'HEUTE TRAINIEREN'}</span><h2>{template?'Wie möchtest du planen?':strength?'Wie möchtest du Kraft trainieren?':'Was möchtest du heute machen?'}</h2>{choices.map(c=><Localized><button key={c.title} className="guide-welcome-choice" onClick={c.action}><c.icon size={23}/><span><b>{c.title}</b><small>{c.note}</small></span><ArrowRight size={19}/></button></Localized>)}</div></Localized>;
}
