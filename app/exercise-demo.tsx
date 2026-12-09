'use client';
import {Localized} from './i18n/language';

import {useEffect,useRef,useState} from 'react';
import {Play,Pause,SkipForward} from 'lucide-react';
import {originalExerciseMedia} from './original-exercise-media';
import {OriginalExerciseDemo} from './original-exercise-demo';
import mediaData from './exercise-media-data.json';
import {ExercisePicture} from './exercise-picture';
import type {Exercise} from './model';
export const exerciseMedia=mediaData as Record<string,{sourceId:string,sourceName:string,frames:string[],sequence:number[],animation:string,license:string,source:string}>;
function LegacyExerciseDemo({exerciseId,exercise}:{exerciseId:string,exercise:Pick<Exercise,'name'|'muscle'|'pattern'|'equipment'>}){
 const media=exerciseMedia[exerciseId],box=useRef<HTMLElement>(null),[playing,setPlaying]=useState(false),[step,setStep]=useState(0),[failed,setFailed]=useState(false),[visible,setVisible]=useState(false),[hidden,setHidden]=useState(false);
 useEffect(()=>{setStep(0);setFailed(false);const q=window.matchMedia('(prefers-reduced-motion: reduce)'),change=()=>setPlaying(!q.matches);change();q.addEventListener('change',change);return()=>q.removeEventListener('change',change)},[exerciseId]);
 useEffect(()=>{const update=()=>setHidden(document.hidden);update();document.addEventListener('visibilitychange',update);const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>setVisible(entries.some(e=>e.isIntersecting)),{threshold:.05}):null;if(box.current)observer?.observe(box.current);if(!observer)setVisible(true);return()=>{observer?.disconnect();document.removeEventListener('visibilitychange',update)}},[exerciseId]);
 if(!media||failed)return <Localized><><ExercisePicture exercise={{...exercise,id:undefined}}/><p className="muted">{failed?'Die Animation konnte nicht geladen werden.':'Für diese Variante ist noch keine passende freie Animation hinterlegt.'} Nutze die Ausführungsbeschreibung.</p></></Localized>;
 const active=playing&&visible&&!hidden;
 return <Localized><figure ref={box} className="exercise-demo"><div className="exercise-demo-canvas"><img key={active?'animation':String(step)} src={active?media.animation:media.frames[media.sequence[step]]} alt={`Ausführung: ${exercise.name}`} draggable={false} width={400} height={400} className="is-current" onError={()=>setFailed(true)}/><span className="exercise-demo-label">{active?'Ausführungsanimation':'Einzelbild'}</span></div><div className="exercise-demo-controls"><button type="button" className="secondary" aria-pressed={playing} onClick={()=>setPlaying(p=>!p)}>{playing?<Pause size={16}/>:<Play size={16}/>} {playing?'Pausieren':'Animation abspielen'}</button><button type="button" className="secondary" onClick={()=>{setPlaying(false);setStep(n=>(n+1)%media.sequence.length)}}><SkipForward size={16}/>Nächste Position</button></div><figcaption>Illustration zur Orientierung. Beachte die Anleitung und deine Gerätevariante; die Wiedergabe gibt kein Trainingstempo vor. <a href={media.source} target="_blank" rel="noopener noreferrer">Quelle: Flow · CC0</a></figcaption></figure></Localized>;
}

export function ExerciseDemo({exerciseId,exercise}:{exerciseId:string;exercise:Pick<Exercise,'name'|'muscle'|'pattern'|'equipment'>}){const fallback=<Localized><LegacyExerciseDemo key={exerciseId} exerciseId={exerciseId} exercise={exercise}/></Localized>;return originalExerciseMedia[exerciseId]?<Localized><OriginalExerciseDemo key={exerciseId} exerciseId={exerciseId} name={exercise.name} fallback={<p className="muted" role="status">Die Bildfolge ist gerade nicht verfügbar. Nutze die Ausführungsbeschreibung unten.</p>}/></Localized>:fallback;}
