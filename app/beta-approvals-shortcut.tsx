'use client';
import {Localized} from './i18n/language';

import {useEffect,useState} from 'react';
import {useScreenActive} from './app-chrome';
import {UserRoundCheck,ChevronRight} from 'lucide-react';
export function BetaApprovalsShortcut({open,reviewing}:{open:()=>void,reviewing:boolean}){
 const [count,setCount]=useState<number|null>(null),screenActive=useScreenActive();
 useEffect(()=>{if(!screenActive)return;let cancelled=false;async function load(){if(document.hidden||!navigator.onLine)return;try{const r=await fetch('/api/members',{cache:'no-store'});if(!r.ok)throw Error();const d=await r.json() as any;const pending=(d.applications||[]).filter((a:any)=>['waiting','registering'].includes(a.status)).length+(d.requests||[]).filter((p:any)=>p.status==='pending').length;if(!cancelled)setCount(pending)}catch{if(!cancelled)setCount(null)}}void load();const timer=setInterval(()=>void load(),60000);window.addEventListener('focus',load);return()=>{cancelled=true;clearInterval(timer);window.removeEventListener('focus',load)}},[reviewing,screenActive]);
 return <Localized><button type="button" className="beta-approvals-shortcut" onClick={open}><span className="beta-approvals-symbol"><UserRoundCheck size={23}/></span><span><b>Registrierungen freigeben{count!==null&&count>0&&<i>{count}</i>}</b><small>{count===null?'Beta-Zugänge prüfen':count===0?'Keine neuen Registrierungen':`${count} ${count===1?'Person wartet':'Personen warten'} auf deine Freigabe`}</small></span><ChevronRight size={20}/></button></Localized>;
}
