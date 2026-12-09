import type {Exercise} from './model.ts';
import {equipmentVocabulary,muscleVocabulary,nameVocabulary,qualifierVocabulary} from './exercise-vocabulary.ts';
export function normalizeSearch(text:string){return text.toLocaleLowerCase('de').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u').replace(/[^a-z0-9]+/g,' ').trim();}
type Searchable=Pick<Exercise,'name'|'muscle'|'pattern'|'equipment'>&{aliases?:string[]};
const stop=new Set(['mit','am','an','der','die','das','den','dem','im','in','auf','with','the','and','on','a','for']);
const knownWords=new Set([...nameVocabulary.flatMap(([name,aliases])=>[name,...aliases]),...Object.values(equipmentVocabulary).flat(),...Object.values(muscleVocabulary).flat(),...qualifierVocabulary.flatMap(([,terms])=>terms)].flatMap(t=>normalizeSearch(t).split(' ')));
const vocabulary=nameVocabulary.map(([name,aliases])=>({name:normalizeSearch(name),aliases})).sort((a,b)=>b.name.length-a.name.length);
type Index={signature:string,name:string,nameWords:string[],aliasText:string,aliasWords:string[],metaWords:string[]};
const cache=new WeakMap<object,Index>();
function build(e:Searchable):Index {
 const signature=[e.name,e.muscle,e.pattern,e.equipment,...(e.aliases||[])].join('|'),old=cache.get(e);if(old?.signature===signature)return old;
 const name=normalizeSearch(e.name),base=normalizeSearch(e.name.split('·')[0]),entry=vocabulary.find(v=>base===v.name)||vocabulary.find(v=>base.includes(v.name));
 const aliases=[...(e.aliases||[]),...(entry?.aliases||[]),...qualifierVocabulary.flatMap(([pattern,terms])=>pattern.test(e.name)?terms:[])];
 const equipment=equipmentVocabulary[e.equipment]||[],muscle=muscleVocabulary[e.muscle]||[];
 const aliasText=normalizeSearch(aliases.join(' '));const words=(s:string)=>[...new Set(normalizeSearch(s).split(' ').filter(Boolean))];
 const result={signature,name,nameWords:words(name),aliasText,aliasWords:words(aliasText),metaWords:words([e.muscle,e.pattern,e.equipment,...equipment,...muscle].join(' '))};cache.set(e,result);return result;
}
// Bounded optimal-string-alignment distance includes adjacent transpositions.
export function typoDistance(a:string,b:string,limit:number){
 if(Math.abs(a.length-b.length)>limit)return limit+1;
 let previous=Array.from({length:b.length+1},(_,i)=>i),beforePrevious:number[]=[];
 for(let i=1;i<=a.length;i++){const row=[i];let best=i;for(let j=1;j<=b.length;j++){let n=Math.min(previous[j]+1,row[j-1]+1,previous[j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])n=Math.min(n,beforePrevious[j-2]+1);row[j]=n;best=Math.min(best,n);}if(best>limit)return limit+1;beforePrevious=previous;previous=row;}return previous[b.length];
}
function tokenScore(token:string,words:string[],exact:number,prefix:number,fuzzy=true){
 if(words.includes(token))return exact;
 if(words.some(w=>w.startsWith(token)))return prefix;
 if(token.length>=3&&words.some(w=>w.includes(token)))return Math.max(2,prefix-1);
 if(!fuzzy||token.length<4)return 0;
 const limit=token.length>=6?2:1;
 let best=limit+1;for(const word of words){if(word.length<4||Math.abs(word.length-token.length)>limit)continue;best=Math.min(best,typoDistance(token,word,limit));if(best===1)break;}return best<=limit?3-best:0;
}
export function searchExercises<T extends Searchable>(exercises:T[],query:string):T[]{
 const normalized=normalizeSearch(query),tokens=normalized.split(' ').filter(t=>t&&!stop.has(t)).map(t=>t==='flies'?'fly':t.length>3&&t.endsWith('s')&&knownWords.has(t.slice(0,-1))?t.slice(0,-1):t);if(!tokens.length)return exercises;
 const indexed=exercises.map(e=>({e,item:build(e)}));
 // Never turn an existing term into its semantic opposite (e.g. incline/decline).
 const fuzzy=tokens.map(token=>!knownWords.has(token)&&!indexed.some(({item})=>[...item.nameWords,...item.aliasWords,...item.metaWords].some(w=>w.includes(token))));
 return indexed.map(({e,item},index)=>{let score=0;for(let n=0;n<tokens.length;n++){const token=tokens[n],allow=fuzzy[n];const match=Math.max(tokenScore(token,item.nameWords,14,10,allow),tokenScore(token,item.aliasWords,11,7,allow),tokenScore(token,item.metaWords,8,5,allow));if(!match)return {e,index,score:0};score+=match;}if(item.name===normalized)score+=60;else if(item.name.startsWith(normalized))score+=30;if(item.aliasText.includes(normalized))score+=15;return {e,index,score};}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.index-b.index).map(x=>x.e);
}
