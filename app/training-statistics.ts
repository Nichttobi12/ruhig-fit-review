import {seriesKey} from './analytics.ts';
import {setLoadKind,type Session} from './model.ts';
export function trainingSignature(session:Session){return [...new Set(session.items.flatMap(i=>i.logs.filter(l=>l.kind==='Arbeit').map(l=>seriesKey(i,l.side,setLoadKind(i,l)))))].sort().join('\n');}
export function previousMatchingTraining(history:Session[],session:Session){const signature=trainingSignature(session);if(!signature)return undefined;return history.filter(s=>s.id!==session.id&&s.end!==undefined&&s.start<session.start&&trainingSignature(s)===signature).sort((a,b)=>b.start-a.start)[0];}
