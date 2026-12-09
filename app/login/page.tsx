'use client';
import {Localized} from '../i18n/language';

import {useEffect,useState} from 'react';
import {ArrowRight,Eye,EyeOff,LoaderCircle} from 'lucide-react';
import {BrandLogo} from '../brand-logo';
import {InstallApp} from '../install-app';
export default function Login(){
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[visible,setVisible]=useState(false);
 useEffect(()=>{if(new URLSearchParams(location.search).get('password')==='changed')setMessage('Dein Passwort ist geändert. Bitte melde dich neu an.');if(new URLSearchParams(location.search).get('access')==='ended'){setMessage('Dein Zugang wurde beendet. Lokale Trainingsdaten dieses Kontos wurden entfernt.')}},[]);
 return <Localized><main className="login-page"><form className="card" onSubmit={async event=>{
  event.preventDefault();if(busy)return;setBusy(true);setMessage('');const controller=new AbortController(),timeout=window.setTimeout(()=>controller.abort(),15000);
  try{const response=await fetch('/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifier:email.trim(),password}),signal:controller.signal});const result=await response.json() as any;if(!response.ok)setMessage([403,429].includes(response.status)?result.error:'Bitte prüfe deinen Benutzernamen oder deine E-Mail und das Passwort.');else location.href='/';}
  catch{setMessage('Die Verbindung hat nicht geklappt. Bitte versuche es erneut.');}
  finally{window.clearTimeout(timeout);setBusy(false);}
 }}><BrandLogo className="rf-logo-login"/><h1>Dein Trainingsraum.</h1><p>Schön, dass du da bist.</p><label className="field">E-Mail oder Benutzername<input type="text" required autoComplete="username" autoCapitalize="none" spellCheck={false} value={email} onChange={e=>setEmail(e.target.value)}/></label><label className="field">Passwort<span className="password-entry"><input type={visible?'text':'password'} required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" aria-label={visible?'Passwort verbergen':'Passwort anzeigen'} aria-pressed={visible} onClick={()=>setVisible(v=>!v)}>{visible?<EyeOff size={20}/>:<Eye size={20}/>}</button></span></label>{message&&<p className="login-error" role="alert">{message}</p>}<button className="primary" disabled={busy}>{busy?<LoaderCircle size={19} className="app-spinner"/>:<ArrowRight size={19}/>} {busy?'Anmelden …':'Anmelden'}</button><a className="textbutton" href="/konto-hilfe">Passwort oder Benutzername vergessen?</a><div className="register-switch"><span>Neu bei Ruhig Fit?</span><a className="textbutton" href="/beta">Kostenlos registrieren</a></div></form><a className="secondary demo-login" href="/demo">Ohne Anmeldung ausprobieren</a><InstallApp compact/><nav className="legal-links" aria-label="Rechtliche Informationen"><a href="/kontakt">Kontakt</a><a href="/datenschutz">Datenschutz</a><a href="/beta-bedingungen">Beta-Bedingungen</a></nav></main></Localized>;
}
