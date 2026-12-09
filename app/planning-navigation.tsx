'use client';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Localized} from './i18n/language';
const handlers=new Map<symbol,{priority:number,run:()=>void}>();
const changed=()=>window.dispatchEvent(new Event('ruhigfit:flow-change'));
export function requestFlowBack(){const next=[...handlers.values()].sort((a,b)=>b.priority-a.priority)[0];if(next){next.run();return true;}const event=new Event('fitwars:back',{cancelable:true});window.dispatchEvent(event);return event.defaultPrevented;}
export function useFlowBack(available:boolean,back:()=>void,priority=10){const latest=useRef(back);latest.current=back;useLayoutEffect(()=>{if(!available)return;const token=Symbol();handlers.set(token,{priority,run:()=>latest.current()});changed();return()=>{handlers.delete(token);changed();};},[available,priority]);}
export function useInnerBack(){const [available,setAvailable]=useState(false);useEffect(()=>{const update=()=>setAvailable(handlers.size>0);update();window.addEventListener('ruhigfit:flow-change',update);return()=>window.removeEventListener('ruhigfit:flow-change',update);},[]);return available;}
export function FlowLocation({step,title}:{step:string,title:string}){return <Localized><div className="flow-location"><span>{step}</span><b>{title}</b></div></Localized>;}
export function useFlowPosition(view:string){const positions=useRef(new Map<string,number[]>());useLayoutEffect(()=>{const nodes=Array.from(document.querySelectorAll<HTMLElement>('.dialog,.te-body,.te-library-scroll'));const saved=positions.current.get(view)||[];nodes.forEach((node,i)=>{node.scrollTop=saved[i]||0;});return()=>{positions.current.set(view,nodes.map(node=>node.scrollTop));};},[view]);}
