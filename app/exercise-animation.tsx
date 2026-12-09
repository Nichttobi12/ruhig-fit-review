'use client';
import {Localized} from './i18n/language';


import {useEffect, useId, useRef, useState} from 'react';
import styles from './exercise-animation.module.css';

type Point = [number, number];
type Pose = {head:Point; shoulder:Point; hip:Point; elbows:[Point,Point]; hands:[Point,Point]; knees:[Point,Point]; feet:[Point,Point]};
type Motion = {from:Pose; to:Pose; equipment:'bar'|'dumbbells'|'cable'|'machine'|'none'; scene:'standing'|'bench'|'seat'|'legpress'|'pullup'|'row'|'hip'; phases:[string,string]};
const standing:Pose={head:[160,49],shoulder:[160,77],hip:[160,145],elbows:[[132,108],[188,108]],hands:[[132,143],[188,143]],knees:[[139,190],[181,190]],feet:[[132,229],[188,229]]};
const pose=(values:Partial<Pose>):Pose=>({...standing,...values});
const motions:Record<string,Motion>={
  squat:{from:pose({elbows:[[119,88],[201,88]],hands:[[126,69],[194,69]]}),to:pose({head:[167,99],shoulder:[166,126],hip:[150,175],elbows:[[125,137],[206,137]],hands:[[132,118],[199,118]],knees:[[119,199],[194,199]]}),equipment:'bar',scene:'standing',phases:['Aufrichten','Kontrolliert beugen']},
  goblet:{from:pose({elbows:[[139,105],[181,105]],hands:[[152,85],[168,85]]}),to:pose({head:[160,100],shoulder:[160,127],hip:[160,181],elbows:[[139,155],[181,155]],hands:[[152,136],[168,136]],knees:[[119,197],[201,197]]}),equipment:'dumbbells',scene:'standing',phases:['Aufrichten','Kontrolliert beugen']},
  legpress:{from:pose({head:[79,120],shoulder:[90,145],hip:[120,190],elbows:[[72,166],[102,175]],hands:[[86,195],[117,197]],knees:[[184,167],[196,174]],feet:[[232,126],[241,139]]}),to:pose({head:[79,120],shoulder:[90,145],hip:[120,190],elbows:[[72,166],[102,175]],hands:[[86,195],[117,197]],knees:[[159,142],[169,156]],feet:[[189,126],[201,139]]}),equipment:'machine',scene:'legpress',phases:['Beine strecken','Beine kontrolliert beugen']},
  bench:{from:pose({head:[80,177],shoulder:[107,182],hip:[180,182],elbows:[[113,132],[123,133]],hands:[[113,90],[125,90]],knees:[[208,199],[221,201]],feet:[[211,231],[234,231]]}),to:pose({head:[80,177],shoulder:[107,182],hip:[180,182],elbows:[[83,154],[139,153]],hands:[[111,155],[126,155]],knees:[[208,199],[221,201]],feet:[[211,231],[234,231]]}),equipment:'bar',scene:'bench',phases:['Hantel hochdrücken','Zur Brust absenken']},
  dbbench:{from:pose({head:[80,177],shoulder:[107,182],hip:[180,182],elbows:[[102,132],[124,133]],hands:[[99,92],[131,92]],knees:[[208,199],[221,201]],feet:[[211,231],[234,231]]}),to:pose({head:[80,177],shoulder:[107,182],hip:[180,182],elbows:[[76,165],[149,165]],hands:[[81,133],[148,133]],knees:[[208,199],[221,201]],feet:[[211,231],[234,231]]}),equipment:'dumbbells',scene:'bench',phases:['Hanteln hochdrücken','Kontrolliert absenken']},
  chest:{from:pose({head:[106,70],shoulder:[110,98],hip:[110,164],elbows:[[155,97],[155,106]],hands:[[198,97],[198,106]],knees:[[156,170],[169,170]],feet:[[158,230],[174,230]]}),to:pose({head:[106,70],shoulder:[110,98],hip:[110,164],elbows:[[119,126],[125,131]],hands:[[144,99],[146,109]],knees:[[156,170],[169,170]],feet:[[158,230],[174,230]]}),equipment:'machine',scene:'seat',phases:['Griffe nach vorn drücken','Griffe zurückführen']},
  lat:{from:pose({elbows:[[122,50],[198,50]],hands:[[116,25],[204,25]],hip:[160,160],knees:[[132,182],[188,182]],feet:[[128,229],[192,229]]}),to:pose({elbows:[[119,109],[201,109]],hands:[[123,86],[197,86]],hip:[160,160],knees:[[132,182],[188,182]],feet:[[128,229],[192,229]]}),equipment:'cable',scene:'seat',phases:['Arme kontrolliert verlängern','Griff zur oberen Brust ziehen']},
  pullup:{from:pose({head:[160,88],shoulder:[160,115],hip:[160,176],elbows:[[124,68],[196,68]],hands:[[111,26],[209,26]],knees:[[139,205],[181,205]],feet:[[132,229],[188,229]]}),to:pose({head:[160,29],shoulder:[160,56],hip:[160,118],elbows:[[116,73],[204,73]],hands:[[111,26],[209,26]],knees:[[139,150],[181,150]],feet:[[132,176],[188,176]]}),equipment:'none',scene:'pullup',phases:['Kontrolliert absenken','Körper zum Griff ziehen']},
  row:{from:pose({head:[119,77],shoulder:[120,105],hip:[120,170],elbows:[[156,113],[157,121]],hands:[[198,116],[198,124]],knees:[[176,196],[182,203]],feet:[[222,211],[228,222]]}),to:pose({head:[119,77],shoulder:[120,105],hip:[120,170],elbows:[[99,129],[101,139]],hands:[[148,140],[150,148]],knees:[[176,196],[182,203]],feet:[[222,211],[228,222]]}),equipment:'cable',scene:'row',phases:['Griff kontrolliert vorführen','Griff zum Rumpf ziehen']},
  dbrow:{from:pose({head:[118,109],shoulder:[145,124],hip:[211,140],elbows:[[124,157],[151,164]],hands:[[116,192],[150,201]],knees:[[203,183],[227,183]],feet:[[204,228],[249,228]]}),to:pose({head:[118,109],shoulder:[145,124],hip:[211,140],elbows:[[124,157],[185,133]],hands:[[116,192],[166,162]],knees:[[203,183],[227,183]],feet:[[204,228],[249,228]]}),equipment:'dumbbells',scene:'bench',phases:['Hantel kontrolliert absenken','Ellbogen Richtung Hüfte ziehen']},
  rdl:{from:pose({elbows:[[148,110],[177,110]],hands:[[142,156],[185,156]],knees:[[145,193],[177,193]]}),to:pose({head:[111,116],shoulder:[135,132],hip:[197,154],elbows:[[140,167],[159,164]],hands:[[144,208],[178,208]],knees:[[155,196],[185,196]]}),equipment:'bar',scene:'standing',phases:['Hüfte aufrichten','Hüfte nach hinten schieben']},
  hip:{from:pose({head:[73,129],shoulder:[95,147],hip:[167,146],elbows:[[129,156],[138,164]],hands:[[157,148],[181,148]],knees:[[216,153],[226,157]],feet:[[214,229],[237,229]]}),to:pose({head:[73,129],shoulder:[95,147],hip:[158,196],elbows:[[121,182],[136,182]],hands:[[150,195],[176,195]],knees:[[211,177],[229,183]],feet:[[214,229],[237,229]]}),equipment:'bar',scene:'hip',phases:['Hüfte strecken','Hüfte kontrolliert absenken']},
  shoulder:{from:pose({elbows:[[121,48],[199,48]],hands:[[126,18],[194,18]]}),to:pose({elbows:[[119,101],[201,101]],hands:[[118,69],[202,69]]}),equipment:'dumbbells',scene:'standing',phases:['Über den Kopf drücken','Auf Schulterhöhe absenken']},
  shoulderm:{from:pose({elbows:[[121,48],[199,48]],hands:[[126,18],[194,18]],hip:[160,160],knees:[[132,182],[188,182]],feet:[[128,229],[192,229]]}),to:pose({elbows:[[119,101],[201,101]],hands:[[118,69],[202,69]],hip:[160,160],knees:[[132,182],[188,182]],feet:[[128,229],[192,229]]}),equipment:'machine',scene:'seat',phases:['Griffe hochdrücken','Griffe kontrolliert absenken']},
  curl:{from:pose({elbows:[[140,110],[180,110]],hands:[[129,149],[191,149]]}),to:pose({elbows:[[140,110],[180,110]],hands:[[134,71],[186,71]]}),equipment:'dumbbells',scene:'standing',phases:['Unterarme absenken','Ellbogen beugen']},
  triceps:{from:pose({elbows:[[143,108],[177,108]],hands:[[144,149],[176,149]]}),to:pose({elbows:[[143,108],[177,108]],hands:[[146,77],[174,77]]}),equipment:'cable',scene:'standing',phases:['Unterarme nach unten strecken','Unterarme kontrolliert beugen']},
};
const patternIds:Record<string,string>={'Kniebeuge':'goblet','Horizontal drücken':'chest','Vertikal ziehen':'lat','Horizontal ziehen':'row','Hüftstreckung':'rdl','Vertikal drücken':'shoulder','Ellbogen beugen':'curl','Ellbogen strecken':'triceps'};
function interpolate(a:Point,b:Point,t:number):Point{return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
function at(m:Motion,t:number):Pose{return {head:interpolate(m.from.head,m.to.head,t),shoulder:interpolate(m.from.shoulder,m.to.shoulder,t),hip:interpolate(m.from.hip,m.to.hip,t),elbows:m.from.elbows.map((p,i)=>interpolate(p,m.to.elbows[i],t)) as [Point,Point],hands:m.from.hands.map((p,i)=>interpolate(p,m.to.hands[i],t)) as [Point,Point],knees:m.from.knees.map((p,i)=>interpolate(p,m.to.knees[i],t)) as [Point,Point],feet:m.from.feet.map((p,i)=>interpolate(p,m.to.feet[i],t)) as [Point,Point]};}

/** Original schematic illustrations: a visual companion to the written guide. */
export function ExerciseAnimation({exerciseId,pattern,name}:{exerciseId:string;pattern:string;name:string}){
  const titleId=useId();
  const [playing,setPlaying]=useState(false),[reduced,setReduced]=useState(false),[progress,setProgress]=useState(0),[seconds,setSeconds]=useState(4);
  const elapsed=useRef(0);
  const known=Boolean(motions[exerciseId]);
  const motion=motions[exerciseId]||motions[patternIds[pattern]];
  useEffect(()=>{const query=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>{setReduced(query.matches);setPlaying(!query.matches);};update();query.addEventListener('change',update);return ()=>query.removeEventListener('change',update);},[]);
  useEffect(()=>{elapsed.current=0;setProgress(0);},[exerciseId]);
  useEffect(()=>{if(!playing||reduced||!motion)return;let frame=0,last=0;const tick=(now:number)=>{if(last)elapsed.current+=Math.min(now-last,100);last=now;setProgress((1-Math.cos(elapsed.current/(seconds*1000)*Math.PI*2))/2);frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);return ()=>cancelAnimationFrame(frame);},[playing,reduced,seconds,motion]);
  if(!motion)return <Localized><div className={styles.card}><strong>{name}</strong><p>Für diese eigene Übung ist noch keine Ausführungsanimation hinterlegt. Verwende deine Übungsbeschreibung.</p></div></Localized>;
  const body=at(motion,progress);
  const line=(a:Point,b:Point,key:string)=> <Localized><line key={key} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}/></Localized>;
  const phase=progress<0.5?motion.phases[0]:motion.phases[1];
  return <Localized><figure className={styles.card}>
    <div className={styles.heading}><strong>{known?name:`Bewegungsmuster: ${pattern}`}</strong><span>Schematische Ausführung</span></div>
    <svg className={styles.canvas} viewBox="0 0 320 255" role="img" aria-labelledby={titleId}><title id={titleId}>{known?name:pattern}: {motion.phases.join(' und ')}</title>
      <g className={styles.equipment}><path d="M35 238H285"/>
        {motion.scene==='bench'&&<><path d={exerciseId==='dbrow'?'M71 199H140M83 199V235M130 199V235':'M61 195H185M75 195V235M175 195V235'}/></>}
        {motion.scene==='seat'&&<path d={exerciseId==='chest'?'M88 91V176H151M104 177V237':'M124 174H196M135 175V238M186 175V238'}/>}
        {motion.scene==='hip'&&<path d="M43 158H110M50 158V235M100 158V235"/>}
        {motion.scene==='legpress'&&<><path d="M51 124L104 207H142M61 237H254M149 202L266 92"/>{line([body.feet[0][0]-7,body.feet[0][1]-15],[body.feet[1][0]+7,body.feet[1][1]+15],'plate')}</>}
        {motion.scene==='pullup'&&<><path d="M80 235V25H240V235M96 25H224"/>{line([121,body.knees[0][1]+7],[199,body.knees[1][1]+7],'assist')}</>}
        {motion.equipment==='cable'&&<path d={exerciseId==='row'?`M285 231V79M285 119L${body.hands[0].join(' ')}`:`M274 236V9H160L${(body.hands[0][0]+body.hands[1][0])/2} ${(body.hands[0][1]+body.hands[1][1])/2}`}/>}
        {motion.equipment==='machine'&&motion.scene!=='legpress'&&<path d={exerciseId==='chest'?`M254 232V68M254 85L${body.hands[0].join(' ')}`:'M83 237V17H237V237'}/>}
      </g>
      <g className={styles.person}><circle cx={body.head[0]} cy={body.head[1]} r="13"/>{line([body.head[0],body.head[1]+13],body.shoulder,'neck')}{line(body.shoulder,body.hip,'spine')}{body.elbows.map((elbow,i)=><Localized><g key={i}>{line(body.shoulder,elbow,'upperarm')}{line(elbow,body.hands[i],'forearm')}{line(body.hip,body.knees[i],'thigh')}{line(body.knees[i],body.feet[i],'shin')}{line(body.feet[i],[body.feet[i][0]+11,body.feet[i][1]],'foot')}</g></Localized>)}</g>
      <g className={styles.joints}>{[body.shoulder,body.hip,...body.elbows,...body.knees].map((p,i)=><Localized><circle key={i} cx={p[0]} cy={p[1]} r="3.5"/></Localized>)}</g>
      <g className={styles.weight}>
        {motion.equipment==='bar'&&<>{line([body.hands[0][0]-24,body.hands[0][1]],[body.hands[1][0]+24,body.hands[1][1]],'bar')}{[0,1].map(i=><Localized><rect key={i} x={body.hands[i][0]+(i===0?-25:17)} y={body.hands[i][1]-10} width="8" height="20" rx="2"/></Localized>)}</>}
        {motion.equipment==='dumbbells'&&body.hands.map((p,i)=> exerciseId==='dbrow'&&i===0?null:<Localized><g key={i}><path d={`M${p[0]-11} ${p[1]}h22`}/><rect x={p[0]-13} y={p[1]-7} width="6" height="14" rx="2"/><rect x={p[0]+7} y={p[1]-7} width="6" height="14" rx="2"/></g></Localized>)}
        {motion.equipment==='cable'&&line(body.hands[0],body.hands[1],'handle')}
        {motion.equipment==='machine'&&motion.scene!=='legpress'&&body.hands.map((p,i)=><Localized><circle key={i} cx={p[0]} cy={p[1]} r="5"/></Localized>)}
      </g>
    </svg>
    <div className={styles.phase}>{phase}</div>
    <div className={styles.controls}>
      {!reduced&&<button type="button" aria-label={playing?'Ausführungsanimation pausieren':'Ausführungsanimation abspielen'} aria-pressed={playing} onClick={()=>setPlaying(p=>!p)}>{playing?'Pause':'Abspielen'}</button>}
      <button type="button" onClick={()=>{setPlaying(false);setProgress(p=>p<0.5?1:0);}}>Position wechseln</button>
      <label>Tempo <select aria-label="Dauer einer Demonstrationswiederholung" value={seconds} onChange={e=>setSeconds(Number(e.target.value))}><option value={4}>4 Sekunden</option><option value={6}>6 Sekunden</option><option value={8}>8 Sekunden</option></select></label>
    </div>
    <figcaption>{!known?'Allgemeines Muster für deine eigene Übung. ':''}Illustration zur Orientierung; beachte die schriftlichen Ausführungshinweise. {reduced?'Bewegung reduziert: Positionen manuell wechseln.':''}</figcaption>
  </figure></Localized>;
}
