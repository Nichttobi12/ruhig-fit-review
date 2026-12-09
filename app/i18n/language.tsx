'use client';
import {createContext,useContext,useEffect,useState,isValidElement,cloneElement,type ReactNode,type ReactElement} from 'react';
import {translate,type Language} from './translate';
const LanguageContext=createContext<{language:Language,change:(lang:Language)=>void}>({language:'de',change:()=>{}});
export function LanguageProvider({children,initial='de'}:{children:ReactNode,initial?:Language}){
 const [language,setLanguage]=useState<Language>(initial);
 const change=(lang:Language)=>{setLanguage(lang);document.documentElement.lang=lang;document.cookie=`ruhigfit-language=${lang}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol==='https:'?'; Secure':''}`;try{localStorage.setItem('ruhigfit-language',lang)}catch{}const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(history.state,'',url);};
 useEffect(()=>{document.documentElement.lang=language},[language]);
 return <LanguageContext.Provider value={{language,change}}>{children}</LanguageContext.Provider>;
}
export function LanguageSwitch(){const {language,change}=useContext(LanguageContext);return <div className="language-switch" role="group" aria-label={language==='de'?'Sprache wählen':'Choose language'}><button type="button" aria-pressed={language==='de'} onClick={()=>change('de')} lang="de">DE</button><button type="button" aria-pressed={language==='en'} onClick={()=>change('en')} lang="en">EN</button></div>}
/** Translate rendered UI only. Form values, IDs, storage and user input stay unchanged. */
export function Localized({children}:{children:ReactNode}){const {language}=useContext(LanguageContext);if(language==='de')return <>{children}</>;return <>{localize(children)}</>;}
function localize(node:ReactNode):ReactNode{
 if(typeof node==='string')return translate(node,'en');
 if(Array.isArray(node))return node.map(localize);
 if(!isValidElement(node)||node.type===Localized)return node;
 const element=node as ReactElement<Record<string,any>>,p=element.props;if(p['data-user-text']||element.type==='script'||element.type==='style'||element.type==='textarea')return node;
 const next:Record<string,any>={};
 for(const key of ['aria-label','title','alt','placeholder'])if(typeof p[key]==='string')next[key]=translate(p[key],'en');
 // Native options without an explicit value must keep their original storage value.
 if(element.type==='option'&&p.value===undefined&&typeof p.children==='string')next.value=p.children;
 if(p.children!==undefined&&typeof p.children!=='function')next.children=localize(p.children);
 return cloneElement(element,next);
}
export function useLanguage(){const context=useContext(LanguageContext);return {...context,t:(text:string)=>translate(text,context.language)};}
