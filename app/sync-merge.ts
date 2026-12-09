import type {State} from './model.ts';
import {pruneTrainingTrash} from './training-trash.ts';
const equal=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
/** Merge independent changes only. Ambiguous edits and edit-vs-delete stay unresolved. */
export function mergeTrainingStates(base:State|null,local:State,remote:State,options:{automatic?:boolean}={}):{data:State|null,conflicts:string[]}{
 const conflicts:string[]=[];
 if(!base&&!options.automatic)return {data:null,conflicts:['Ausgangsstand fehlt']};
 if(!base)conflicts.push('Ausgangsstand fehlt');
 function merge(b:any,l:any,r:any,path:string):any{
  if(path==='Training.activeHome'&&l&&r&&l.id!==r.id){conflicts.push(path);return l;}
  if(equal(l,r))return l;if(equal(l,b))return r;if(equal(r,b))return l;
  if(b===undefined&&l&&r&&typeof l==='object'&&typeof r==='object')b=Array.isArray(l)&&Array.isArray(r)?[]:!Array.isArray(l)&&!Array.isArray(r)?{}:b;
  if(b&&l&&r&&typeof b==='object'&&typeof l==='object'&&typeof r==='object'&&!Array.isArray(b)&&!Array.isArray(l)&&!Array.isArray(r)){
   const out:Record<string,unknown>={};for(const k of new Set([...Object.keys(b),...Object.keys(l),...Object.keys(r)])){const value=merge(b[k],l[k],r[k],path+'.'+k);if(value!==undefined)out[k]=value;}return out;
  }
  if(Array.isArray(b)&&Array.isArray(l)&&Array.isArray(r)){
   const keyOf=(x:any)=>x?.id??x?.session?.id;const keyed=(xs:any[])=>xs.every(x=>x&&typeof x==='object'&&typeof keyOf(x)==='string')&&new Set(xs.map(keyOf)).size===xs.length;
   if(keyed(b)&&keyed(l)&&keyed(r)){
    const bm=new Map(b.map(x=>[keyOf(x),x])),lm=new Map(l.map(x=>[keyOf(x),x])),rm=new Map(r.map(x=>[keyOf(x),x]));
    const surviving=b.filter(x=>lm.has(keyOf(x))&&rm.has(keyOf(x))).map(keyOf),order=(xs:any[])=>xs.map(keyOf).filter(id=>surviving.includes(id));
    const lo=order(l),ro=order(r);if(!equal(lo,surviving)&&!equal(ro,surviving)&&!equal(lo,ro))conflicts.push(path+'.Reihenfolge');
    const primary=equal(lo,surviving)?r:l,secondary=primary===r?l:r,out:any[]=[];
    for(const id of new Set([...primary.map(keyOf),...secondary.map(keyOf)])){const value=merge(bm.get(id),lm.get(id),rm.get(id),path+'.'+id);if(value!==undefined)out.push(value);}return out;
   }
   if([b,l,r].every(xs=>xs.every((x:any)=>typeof x==='string'))){const removed=new Set(b.filter((x:string)=>!l.includes(x)||!r.includes(x)));return [...new Set([...r,...l])].filter(x=>!removed.has(x));}
   if(b.length===l.length&&b.length===r.length)return b.map((x:any,n:number)=>merge(x,l[n],r[n],path+'.'+n));
  }
  conflicts.push(path);return l;
 }
 const data=merge(base??{},local,remote,'Training');const next:State=pruneTrainingTrash(structuredClone(data));if(options.automatic&&next.active&&(next.history.some(s=>s.id===next.active!.id)||next.deletedTrainings?.some(e=>e.session.id===next.active!.id)))next.active=null;if(options.automatic&&next.activeHome&&next.homeHistory?.some(s=>s.id===next.activeHome!.id))next.activeHome=null;return {data:conflicts.length&&!options.automatic?null:next,conflicts};
}
