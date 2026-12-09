import {library,comparable,setTarget,type State,type Session,type WorkItem} from './model.ts';
import {recommendations,previousComparable,type Recommendation} from './training-coach.ts';
import {nextRepTargets} from './progression-targets.ts';
import {isEgym} from './egym-catalog.ts';
const work=(i:WorkItem)=>i.logs.filter(l=>l.kind==='Arbeit');
const num=(n:number)=>n.toLocaleString('de-DE',{maximumFractionDigits:2});
export function exerciseFeedback(state:State,session:Session,i:WorkItem,r?:Recommendation){
 const logs=work(i),previous=previousComparable(state,session,i),old=previous?work(previous.item):[],exercise=[...library,...state.custom].find(e=>e.id===i.exerciseId);
 const unique=session.items.filter(x=>comparable(x,i)&&work(x).length).length===1;
 const standard=i.mode==='Standard'&&!isEgym(i.exerciseId)&&exercise?.equipment!=='Digitaler Kabelzug'&&!['pullup','extra-assisted-dip-machine'].includes(i.exerciseId);
 const paired=unique&&standard&&old.length===logs.length&&logs.length>0&&logs.every((l,n)=>l.side===old[n].side)&&!session.lighterTraining&&!previous?.session.lighterTraining;
 const sameLoad=paired&&logs.every((l,n)=>l.weight===old[n].weight),delta=sameLoad?logs.reduce((s,l)=>s+l.reps,0)-old.reduce((s,l)=>s+l.reps,0):undefined;
 const uniform=paired&&logs.every(l=>l.weight===logs[0].weight)&&old.every(l=>l.weight===old[0].weight);
 const loadDelta=uniform?logs[0].weight-old[0].weight:undefined;
 const inTarget=logs.filter((l,n)=>l.reps>=setTarget(i,n).min).length;
 const progressed=delta!==undefined&&delta>0||loadDelta!==undefined&&loadDelta>0&&inTarget===logs.length;
 let comparison=!old.length?'Deine erste Vergleichsbasis':!paired?'Anderer Ablauf · Sätze einzeln vergleichen':sameLoad?`${delta!>0?'+':''}${delta} Wdh. bei gleicher Last`:loadDelta!==undefined?`${loadDelta>0?'+':''}${num(loadDelta)} kg · ${logs.every((l,n)=>l.reps===old[n].reps)?'gleiche Wiederholungen':'andere Wiederholungen'}`:'Andere Lasten · Sätze einzeln vergleichen';
 const matching=state.plans.find(p=>p.id===session.planId)?.items.filter(x=>comparable(x,i));
 const compatible=matching?.length===1&&matching[0].sets===i.sets&&matching[0].min===i.min&&matching[0].max===i.max;
 const historical=state.history.some(s=>s.start>session.start&&s.items.some(x=>comparable(x,i)&&work(x).length));
 const automatic=!!r?.canApply&&(!session.planId||!!compatible)&&!historical;
 const goals=r?.canApply?nextRepTargets({...i,weight:r.weight,targetReps:r.targetReps},logs):undefined;
 const blockers:string[]=[];
 if(session.lighterTraining)blockers.push('Bewusst leichter trainiert. Deine regulären Ziele bleiben erhalten.');
 else if(isEgym(i.exerciseId)||exercise?.equipment==='Digitaler Kabelzug')blockers.push('Den Widerstand am Gerät einstellen. Geräteprogramme werden getrennt ausgewertet.');
 else if(i.mode!=='Standard'||['pullup','extra-assisted-dip-machine'].includes(i.exerciseId))blockers.push('Diese Gerätevariante wird dokumentiert; das Gewicht bleibt selbst gewählt.');
 else if(!unique||logs.some(l=>l.weight!==logs[0]?.weight||l.side!==logs[0]?.side))blockers.push('Unterschiedliche Lasten oder Seiten: keine pauschale Gewichtsänderung.');
 else if(logs.length<i.sets)blockers.push(`${logs.length} von ${i.sets} Sätzen erfasst. Erst den vollständigen Ablauf bestätigen.`);
 else if(logs.length<2)blockers.push('Weitere Arbeitssätze erfassen, bevor der Coach automatisch anpasst.');
 else if(logs.slice(0,-1).some(l=>l.restSeconds===undefined))blockers.push('Satzpausen fehlen. Bestätige sie beim nächsten Training mit „Weiter“.');
 else if(!r?.canApply)blockers.push('Deine individuellen Satzvorgaben bleiben erhalten.');
 if(session.planId&&!compatible)blockers.push('Deine Vorlage wurde verändert. Ihre aktuellen Vorgaben bleiben erhalten.');
 const lastThree=[session,...state.history.filter(s=>s.id!==session.id&&s.start<session.start).sort((a,b)=>b.start-a.start)].flatMap(s=>{const matches=s.items.filter(x=>comparable(x,i)&&work(x).length);return matches.length===1&&!s.lighterTraining?[matches[0]]:[];}).slice(0,3);
 const signature=(x:WorkItem)=>JSON.stringify([x.sets,x.min,x.max,work(x).map(l=>[l.weight,l.reps,l.side])]);
 const plateau=paired&&lastThree.length===3&&lastThree.every(x=>work(x).length===x.sets&&signature(x)===signature(i));
 const title=!r?.canApply?'Eigene Vorgabe bleibt':r.action==='increase'?'Gewicht steigern':r.action==='reduce'?'Gewicht reduzieren':r.action==='rest'?(r.rest>r.previousRest?'Mehr Pause einplanen':'Pause persönlich angepasst'):goals?'Eine Wiederholung mehr':'Gewicht halten';
 const reason=blockers[0]||r?.reason||'Bestätigte Arbeitssätze liefern die Grundlage für dein nächstes Ziel.';
 return {item:i,exercise,logs,old,previous,r,inTarget,progressed,comparison,delta,loadDelta,goals,automatic,historical,plateau,title,reason,blockers};
}
export function progressionFeedback(state:State,session:Session){
 const recs=recommendations(state,session),entries=session.items.filter(i=>work(i).length).map(i=>exerciseFeedback(state,session,i,recs.find(r=>r.itemId===i.id)));
 return {entries,sets:entries.reduce((n,e)=>n+e.logs.length,0),inTarget:entries.reduce((n,e)=>n+e.inTarget,0),improved:entries.filter(e=>e.progressed).length,first:entries.filter(e=>!e.old.length).length,prepared:entries.filter(e=>e.automatic&&e.r?.change).length};
}
export function liveProgressGoal(state:State,session:Session,i:WorkItem,side='Beide'){
 const previous=previousComparable(state,session,i)?.item,logs=previous?work(previous).filter(l=>l.side===side):[],index=work(i).length,old=logs[index];
 const goals=i.usePlannedWeight?nextRepTargets(i,logs):undefined;
 const individual=i.setTargets?.some(t=>t.min!==i.min||t.max!==i.max);
 const goal=individual?undefined:goals?.[index];
 return {old,goal,range:setTarget(i,index),newWeight:!!old&&i.usePlannedWeight&&i.weight!==old.weight};
}
