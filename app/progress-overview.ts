import {exerciseSeries,type TrendPoint} from './analytics.ts';
import {library,type State} from './model.ts';
export function progressOverview(state:State,after=0){
 const all=[...library,...state.custom];
 const comparisons=exerciseSeries(state).filter(s=>s.mode==='Standard').flatMap(s=>{const points=s.points.filter(p=>p.time>=after);if(points.length<2)return [];const first=points[0],last=points.at(-1)!;
 const shared=[...new Set(first.logs.map(l=>l.weight))].filter(w=>last.logs.some(l=>l.weight===w)),repChanges=shared.map(weight=>({weight,reps:Math.max(...last.logs.filter(l=>l.weight===weight).map(l=>l.reps))-Math.max(...first.logs.filter(l=>l.weight===weight).map(l=>l.reps))})),repGain=repChanges.filter(r=>r.reps>0).sort((a,b)=>b.weight-a.weight)[0];
 // Assistance at a machine is not lifted load. Keep it outside a blanket progress claim.
 const supported=s.exerciseId!=='pullup'&&s.exerciseId!=='extra-assisted-dip-machine';
 return [{id:s.id,exerciseId:s.exerciseId,loadKind:s.loadKind,name:all.find(e=>e.id===s.exerciseId)?.name||'Eigene Übung',machine:s.machine,side:s.side,first,last,weightGain:supported&&first.weight>0?last.weight-first.weight:0,repGain:supported?repGain:undefined}];});
 return {comparisons,compared:new Set(comparisons.map(c=>c.exerciseId)).size,heavier:new Set(comparisons.filter(c=>c.weightGain>0).map(c=>c.exerciseId)).size,moreReps:new Set(comparisons.filter(c=>c.repGain).map(c=>c.exerciseId)).size,highlights:comparisons.filter(c=>c.weightGain>0||c.repGain).sort((a,b)=>b.last.time-a.last.time)};
}
