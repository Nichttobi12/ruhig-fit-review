'use client';
import {Localized} from './i18n/language';

import {useState,useRef} from 'react';
import {LogOut,LoaderCircle} from 'lucide-react';
export function LogoutButton({onSignOut}:{onSignOut:()=>Promise<void>}){
 const [pending,setPending]=useState(false),[error,setError]=useState(''),running=useRef(false);
 return <Localized><div className="logout-control"><button type="button" className="settings-logout-button" disabled={pending} aria-busy={pending} aria-describedby={error?'logout-error':undefined} onClick={async()=>{if(running.current)return;running.current=true;setPending(true);setError('');try{await onSignOut();}catch(e){setError(e instanceof Error?e.message:'Abmelden hat nicht geklappt. Bitte versuche es erneut.');}finally{running.current=false;setPending(false);}}}>{pending?<LoaderCircle size={21} className="app-spinner"/>:<LogOut size={21}/>}<span>{pending?'Abmelden …':'Abmelden'}</span></button>{error&&<p className="logout-error" id="logout-error" role="alert">{error}</p>}</div></Localized>;
}
