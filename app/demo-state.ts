import {initial,item,uid,type State,type Session} from './model.ts';
const demoExamples=[{name:'Demo · Oberkörper',exercises:['chest','lat','row']},{name:'Demo · Beine',exercises:['legpress','rdl','hip']},{name:'Demo · Schulter & Arme',exercises:['shoulderm','curl','triceps']}];
/** Synthetic local history only. Never copied from a real account. */
export function demoInitial(now=Date.now()):State{
 const state=initial(),baseWeights:Record<string,number>={chest:25,lat:30,row:25,legpress:60,rdl:30,hip:40,shoulderm:15,curl:6,triceps:15};
 state.history=Array.from({length:12},(_,n):Session=>{
  const week=Math.floor(n/3),example=demoExamples[n%3],date=new Date(now);
  date.setDate(date.getDate()-(26-week*7-(n%3)*2));date.setHours(10,0,0,0);
  const start=date.getTime();
  return {id:uid(),planId:'',name:example.name,start,end:start+40*60000,current:-1,timerEnd:0,timerLeft:0,paused:false,pausedMs:0,note:'Fiktive Demo-Daten zum Ausprobieren. Keine echten Trainingswerte.',items:example.exercises.map((id,e)=>{
   const weight=baseWeights[id]+week*(id==='curl'?1:2.5);
   return {...item(id),weight,status:'done',logs:Array.from({length:3},(_,set)=>{const time=start+(e*10+set*3+1)*60000;return {id:uid(),weight,reps:10+Math.min(week,2)-(set===2?1:0),negative:0,kind:'Arbeit',side:'Beide',rir:'2',time,restSeconds:90+e*15,plannedRestSeconds:90+e*15,restConfirmedAt:time+(90+e*15)*1000};})};
  })};
 });
 return state;
}
/** Editable sample templates; keeps demo history and test changes during this run. */
export function demoTemplates(state:State=initial(),count=3):State{
 const examples=demoExamples;
 return {...state,setupVersion:2,next:0,plans:Array.from({length:Math.max(1,Math.min(6,Math.trunc(count)||3))},(_,n)=>{const example=examples[n%examples.length];return {id:uid(),name:example.name+(n>=3?' '+(n+1):''),items:example.exercises.map(id=>({...item(id),weight:0}))};})};
}
