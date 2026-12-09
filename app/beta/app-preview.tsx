'use client';
import {useState} from 'react';
import {ArrowRight,Dumbbell,Flower2} from 'lucide-react';
import {Localized,useLanguage} from '../i18n/language';
export function AppPreview(){
 const [view,setView]=useState<'strength'|'home'>('strength');
 const {language}=useLanguage();
 return <Localized><figure className="beta-preview">
  <div className="beta-preview-heading">Echte App. Dein nächster Schritt.</div>
  <div className="beta-preview-switch" role="group" aria-label="App-Vorschau wählen">
   <button type="button" aria-pressed={view==='strength'} aria-controls="beta-preview-image" onClick={()=>setView('strength')}><Dumbbell size={16}/>Krafttraining</button>
   <button type="button" aria-pressed={view==='home'} aria-controls="beta-preview-image" onClick={()=>setView('home')}><Flower2 size={16}/>Pilates & Yoga</button>
  </div>
  <div className="beta-preview-screen"><img id="beta-preview-image" src={`/preview/${view}-${language}.webp`} width={390} height={844} alt={view==='strength'?'Krafttraining in der Demo mit Gewicht, Wiederholungen und Satzeingabe':'Pilates-Plan in der Demo mit Schwierigkeitsgrad und Bewegungsbildern'}/></div>
  <figcaption><b>{view==='strength'?'Gewicht und Wiederholungen direkt eintragen.':'Einheiten anpassen. Bewegungen Schritt für Schritt ansehen.'}</b><small>Echte Demo-Ansicht · Beispieldaten</small><a href="/demo">Selbst ausprobieren <ArrowRight size={14}/></a></figcaption>
 </figure></Localized>;
}
