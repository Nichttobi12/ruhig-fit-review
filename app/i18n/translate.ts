import english from './en.json' with {type:'json'};
export type Language='de'|'en';
const dictionary=english as Record<string,string>;
const escape=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const phrases=Object.keys(dictionary).filter(s=>s.length>1&&dictionary[s]!==s).sort((a,b)=>b.length-a.length);
const composite=new RegExp('(?<![\\p{L}])(?:'+phrases.map(escape).join('|')+')(?![\\p{L}])','gu');
/** Pure display translation; IDs, values, input and stored records are never changed. */
export function translate(text:string,language:Language):string{
 if(language==='de'||!text.trim())return text;
 const clean=text.replace(/\s+/g,' ').trim(),found=dictionary[clean];
 if(found!==undefined)return text.replace(text.trim(),found);
 return text.replace(composite,match=>dictionary[match]??match);
}
