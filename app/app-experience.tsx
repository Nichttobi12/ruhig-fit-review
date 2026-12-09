'use client';
import {useEffect,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {applyAppearance} from './appearance-controls';
import {observeInstallPrompt} from './pwa-install';
import {observeViewport,lockPageScroll} from './mobile-viewport';
export function AppExperience(){
 useEffect(()=>{if(!document.documentElement.dataset.ui)return applyAppearance();},[]);
 useEffect(()=>observeViewport(window,document),[]);
 useEffect(()=>observeInstallPrompt(window),[]);
 useEffect(()=>{
  const update=()=>{const color=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();if(color)document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach(meta=>{meta.content=color;});};
  update();const observer=new MutationObserver(update);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-ui']});return()=>observer.disconnect();
 },[]);
 return null;
}
// Keep fixed overlays outside page animations and the document's scrolling content.
export function ModalPortal({children}:{children:ReactNode}){return typeof document==='undefined'?null:createPortal(children,document.body);}
export function useDialogBodyLock(open:boolean){useEffect(()=>open?lockPageScroll(window,document):undefined,[open]);}
