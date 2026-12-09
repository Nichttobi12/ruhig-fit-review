export type Mail={to:string,subject:string,text:string};
export function mailConfigured(env:Record<string,string|undefined>){return env.ACCOUNT_MAIL_ENABLED==='true'&&!!env.SMTP_HOST&&!!env.SMTP_USER&&!!env.SMTP_PASS&&!!env.SMTP_FROM_EMAIL;}
export function smtpOptions(env:Record<string,string|undefined>){return {host:env.SMTP_HOST,port:Number(env.SMTP_PORT||587),secure:Number(env.SMTP_PORT||587)===465,requireTLS:true,tls:{minVersion:'TLSv1.2',rejectUnauthorized:true},auth:{user:env.SMTP_USER,pass:env.SMTP_PASS},connectionTimeout:15000,greetingTimeout:10000,socketTimeout:15000,logger:false,debug:false,disableFileAccess:true,disableUrlAccess:true};}
export async function sendAccountMail(env:Record<string,string|undefined>,mail:Mail){
 if(!mailConfigured(env))throw Error('Account mail is disabled');
 const packageName='npm:nodemailer@10.2.1';const module=await import(packageName);const transport=module.default.createTransport(smtpOptions(env));
 try{await transport.sendMail({from:{name:'Ruhig Fit',address:env.SMTP_FROM_EMAIL},replyTo:'support@hellbyte.de',to:mail.to,subject:mail.subject,text:mail.text});}finally{transport.close();}
}
export const recoveryMessage='Falls ein freigeschaltetes Konto mit dieser E-Mail existiert, erhältst du eine Nachricht. Prüfe auch den Spam-Ordner.';
export async function handleAccountHelp(req:Request,admin:any,rateKey:string,env:Record<string,string|undefined>,send:(mail:Mail)=>Promise<void>){
 const response=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
 if(req.method==='GET')return response({available:mailConfigured(env)});
 if(req.method!=='POST')return response({},405);
 if(!mailConfigured(env))return response({error:'Automatische E-Mails sind noch nicht eingerichtet. Bitte wende dich an support@hellbyte.de.'},503);
 let b:any;try{const text=await req.text();if(text.length>1000)throw Error();b=JSON.parse(text);}catch{return response({error:'Bitte Angaben prüfen.'},400);}
 const email=typeof b?.email==='string'?b.email.trim().toLowerCase():'';
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>200||!['password','username'].includes(b.action)||b.website)return response({error:'Bitte eine gültige E-Mail-Adresse eingeben.'},400);
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(email))),v=>v.toString(16).padStart(2,'0')).join('');
 for(const [key,max,seconds] of [['help-global',100,3600],['help-ip:'+rateKey,5,900],['help-email:'+digest,3,3600]] as const){const r=await admin.rpc('sf_request_budget',{budget_key:key,max_hits:max,window_seconds:seconds});if(r.error||r.data!==true)return response({error:'Bitte warte etwas, bevor du eine weitere Nachricht anforderst.'},429);}
 try{
  const result=await admin.from('sf_profiles').select('display_name,status').eq('email',email).eq('status','active').maybeSingle();
  if(!result.error&&result.data){
   if(b.action==='username')await send({to:email,subject:'Dein Benutzername bei Ruhig Fit',text:`Hallo,\n\ndein Benutzername bei Ruhig Fit lautet: ${result.data.display_name}\nDu kannst dich auch mit deiner E-Mail-Adresse anmelden.\n\nhttps://ruhigfit.hellbyte.de/login\n\nDu hast diese Nachricht nicht angefordert? Du musst nichts tun.\nFragen: support@hellbyte.de\n\nRuhig Fit`});
   else{
    const r=await admin.auth.admin.generateLink({type:'recovery',email});const hash=r.data?.properties?.hashed_token;
    if(!r.error&&hash){const url=new URL('/auth/confirm',env.APP_ORIGIN||'https://ruhigfit.hellbyte.de');url.searchParams.set('token_hash',hash);url.searchParams.set('type','recovery');await send({to:email,subject:'Dein Passwort bei Ruhig Fit zurücksetzen',text:`Hallo,\n\nüber diesen einmaligen Link kannst du ein neues Passwort festlegen:\n${url}\n\nDer Link ist zeitlich begrenzt gültig. Wenn du das nicht angefordert hast, ignoriere diese Nachricht. Dein Passwort bleibt unverändert.\n\nFragen: support@hellbyte.de\nRuhig Fit`});}
   }
  }
 }catch{/* Same public response for unknown accounts and delivery failures; no account enumeration. */}
 return response({ok:true,message:recoveryMessage},202);
}
