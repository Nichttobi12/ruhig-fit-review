import {library,comparable,type Item,type WorkItem,type State,type Session} from './model.ts';
const logs=(i:WorkItem)=>i.logs.filter(l=>l.kind==='Arbeit');
/** Starting points, not measurements of recovery. Existing user targets remain intact. */
export function baseRest(i:Item){const ex=library.find(e=>e.id===i.exerciseId),pattern=ex?.pattern||'';if(i.min<=6)return 180;if(/Kniebeuge|Hüftstreckung|Kreuzheben/.test(pattern))return 150;return /drücken|ziehen/.test(pattern)?120:90;}
export function personalRest(state:State,session:Session,i:WorkItem){
 if(i.group||session.lighterTraining||['Schwer','Erschöpft'].includes(session.feeling||''))return undefined;
 const current=logs(i),load=current[0]?.weight,side=current[0]?.side;
 const valid=(s:Session,x:WorkItem)=>!s.lighterTraining&&!['Schwer','Erschöpft'].includes(s.feeling||'')&&!x.group&&(!x.setTargets||x.setTargets.every(t=>t.min===i.min&&t.max===i.max&&(t.weight===undefined||t.weight===load)))&&x.sets===i.sets&&x.min===i.min&&x.max===i.max&&logs(x).length===x.sets&&logs(x).length>=2&&logs(x).every(l=>l.weight===load&&l.side===side&&l.reps>=i.min&&l.reps<=300&&(l.rir===''||Number(l.rir)>=1)&&(!l.rpe||l.rpe<=9))&&logs(x).at(-1)!.reps>=logs(x)[0].reps*.8;
 if(!valid(session,i))return undefined;
 const history=state.history.filter(s=>s.id!==session.id&&s.start<session.start).sort((a,b)=>b.start-a.start).slice(0,20);
 const units=[{s:session,x:i},...history.flatMap(s=>{const matches=s.items.filter(x=>comparable(x,i)&&logs(x).length);return matches.length===1?[{s,x:matches[0]}]:[];}).slice(0,2)];
 // Never reach past a recent incompatible or unsuccessful comparison to cherry-pick older rests.
 const matching=[] as typeof units;for(const u of units){if(!valid(u.s,u.x))break;matching.push(u);}
 if(matching.length<2)return undefined;
 const values=matching.flatMap(u=>logs(u.x).slice(0,-1).flatMap(l=>l.restSeconds!==undefined&&l.restSeconds>=30&&l.restSeconds<=300?[l.restSeconds]:[]));
 if(values.length<3)return undefined;const sorted=[...values].sort((a,b)=>a-b),median=sorted[Math.floor(sorted.length/2)],trimmed=values.filter(n=>n>=median*.5&&n<=median*1.5);if(trimmed.length<3)return undefined;
 const average=trimmed.reduce((a,b)=>a+b,0)/trimmed.length,floor=i.min<=6?150:baseRest(i)>=120?90:60;
 const target=Math.max(floor,Math.min(300,Math.round(average/15)*15));
 if(i.rest<floor||i.rest>300||Math.abs(target-i.rest)<20)return undefined;
 return {seconds:Math.round(Math.max(i.rest-30,Math.min(i.rest+30,target))/15)*15,average:Math.round(average),samples:trimmed.length};
}
