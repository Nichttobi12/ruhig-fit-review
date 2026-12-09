import {setLoadKind,itemLoadKind,type LoadKind,library,type State,type Session,type WorkItem} from './model.ts';
export type TrendPoint={id:string,time:number,name:string,weight:number,reps:number,volume:number,sets:number,pause:number|null,logs:{loadKind?:LoadKind,weight:number,reps:number,pause?:number,negative?:number,duration?:number,result?:string,loadProfile?:string}[]};
export const durationMinutes=(s:Session)=>Math.max(0,((s.end??s.start)-s.start-(s.pausedMs||0))/60000);
export const seriesKey=(i:WorkItem,side:string,kind:LoadKind=itemLoadKind(i))=>JSON.stringify([i.exerciseId,i.mode,i.machine,side,...(kind==='bodyweight'?['bodyweight']:[])]);
export function exerciseSeries(state:State){
 const map=new Map<string,{id:string,exerciseId:string,mode:string,machine:string,side:string,loadKind:LoadKind,points:TrendPoint[]}>();
 for(const s of [...state.history].sort((a,b)=>a.start-b.start))for(const i of s.items){
  const variants=new Map<string,{side:string,kind:LoadKind}>();
  for(const l of i.logs.filter(l=>l.kind==='Arbeit')){const kind=setLoadKind(i,l);variants.set(JSON.stringify([l.side,kind]),{side:l.side,kind})}
  for(const {side,kind} of variants.values()){
   const logs=i.logs.filter(l=>l.kind==='Arbeit'&&l.side===side&&setLoadKind(i,l)===kind);
   const id=seriesKey(i,side,kind),series=map.get(id)||{id,exerciseId:i.exerciseId,mode:i.mode,machine:i.machine,side,loadKind:kind,points:[]};
   const old=series.points.find(p=>p.id===s.id),all=[...(old?.logs||[]),...logs.map(l=>({loadKind:kind,weight:l.weight,reps:l.reps,pause:l.restSeconds,negative:l.negative,duration:l.duration,result:l.result,loadProfile:l.loadProfile}))],weight=Math.max(...all.map(l=>l.weight)),rests=all.filter(l=>l.pause!==undefined);
   const point={id:s.id,time:s.start,name:s.name,weight,reps:Math.max(...all.filter(l=>l.weight===weight).map(l=>l.reps)),volume:kind==='weight'&&i.mode==='Standard'&&i.exerciseId!=='pullup'?all.reduce((v,l)=>v+l.weight*l.reps,0):0,sets:all.length,pause:rests.length?rests.reduce((v,l)=>v+l.pause!,0)/rests.length:null,logs:all};
   if(old)series.points[series.points.indexOf(old)]=point;else series.points.push(point);map.set(id,series);
  }
 }
 return [...map.values()];
}
export function muscleTotals(state:State,after=0){const all=[...library,...state.custom],map=new Map<string,{name:string,reps:number,sets:number,volume:number}>();for(const s of state.history.filter(s=>s.start>=after))for(const i of s.items){const e=all.find(e=>e.id===i.exerciseId),name=e?.muscle||'Sonstige',logs=i.logs.filter(l=>l.kind==='Arbeit'),v=map.get(name)||{name,reps:0,sets:0,volume:0};v.reps+=logs.reduce((v,l)=>v+l.reps,0);v.sets+=logs.length;if(i.mode==='Standard'&&i.exerciseId!=='pullup')v.volume+=logs.reduce((v,l)=>v+l.weight*l.reps,0);map.set(name,v);}return [...map.values()].filter(x=>x.sets>0);}
export function relativeChange(points:TrendPoint[]){if(points.length<2)return null;const first=points[0].weight,last=points.at(-1)!.weight;return {kg:last-first,percent:first>0?(last-first)/first*100:null};}
/** Pair each repetition value with the actual load used in that same set. */
export function weightRepProgress(points:TrendPoint[],weight?:number){return points.flatMap(p=>{
 const logs=weight===undefined?p.logs.filter(l=>l.weight===p.weight):p.logs.filter(l=>l.weight===weight);
 if(!logs.length)return [];
 return [{...p,weight:weight??p.weight,reps:Math.max(...logs.map(l=>l.reps)),matchedSets:logs.length}];
});}
