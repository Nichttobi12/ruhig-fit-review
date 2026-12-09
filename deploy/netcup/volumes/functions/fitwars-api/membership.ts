import {botChallenge,verifyBot} from './bot-check.ts';
import {requestBudget,runBetaCleanup} from './lifecycle.ts';
// Authorization comes from service-owned rows. Editable user metadata never grants access.
export const response=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export async function activeMembership(admin:any,userId:string){const r=await admin.rpc('sf_member_active',{member_id:userId});return !r.error&&r.data===true;}
export async function hashTicket(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),v=>v.toString(16).padStart(2,'0')).join('')}
export function newTicket(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('')}
const ticketValid=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
async function body(req:Request){const text=await req.text();if(text.length>6000)throw Error('size');const value=JSON.parse(text);if(!value||typeof value!=='object'||Array.isArray(value))throw Error('body');return value}
async function capacity(admin:any){const r=await admin.rpc('sf_beta_capacity');if(r.error||!r.data)throw Error('capacity');return {...r.data,available:Math.max(0,(Number(r.data.limit)||50)-r.data.active-r.data.reserved)}}
async function rate(admin:any,key:string){const r=await admin.rpc('sf_reserve_registration',{visitor_key:key});return !r.error&&r.data===true}
export async function betaPublic(req:Request,admin:any,rateKey:string,options?:{autoReady:boolean,direct?:boolean,botSecret?:string,send:(mail:{to:string,subject:string,text:string})=>Promise<void>,origin:string}){
 if(req.method==='GET'){try{if(new URL(req.url).searchParams.get('challenge')==='1'){if(!options?.direct||!options.botSecret)return response({error:'Registrierung momentan nicht möglich.'},503);return response(await botChallenge(options.botSecret,rateKey));}const c=await capacity(admin);return response({...c,mode:options?.direct&&c.mode==='auto'?'direct':options?.autoReady&&c.mode==='auto'?'auto':'manual'})}catch{return response({error:'Platzanzahl gerade nicht verfügbar.'},503)}}
 if(req.method!=='POST')return response({error:'Nicht verfügbar.'},405);
 let b:any;try{b=await body(req)}catch{return response({error:'Bitte Angaben prüfen.'},400)}
 if(b.action==='resend_confirmation'){
  if(!options?.autoReady||!ticketValid(b.ticket))return response({error:'Nicht verfügbar.'},400);
  if(!await rate(admin,rateKey))return response({error:'Bitte später erneut versuchen.'},429);
  const r=await admin.from('sf_beta_applications').select('user_id,email,name,status,expires_at').eq('ticket_hash',await hashTicket(b.ticket)).maybeSingle();
  if(r.error||!r.data?.user_id||r.data.status!=='approved'||!r.data.expires_at||Date.parse(r.data.expires_at)<=Date.now())return response({error:'Bitte den Zugangsstatus prüfen. Der Platz ist möglicherweise nicht mehr reserviert.'},409);
  if(!await requestBudget(admin,'confirmation:'+r.data.user_id,3,3600))return response({error:'Bitte später erneut versuchen.'},429);
  try{const link=await admin.auth.admin.generateLink({type:'magiclink',email:r.data.email}),hash=link.data?.properties?.hashed_token;if(link.error||!hash)throw Error();const url=new URL('/auth/confirm',options.origin);url.searchParams.set('token_hash',hash);url.searchParams.set('type','magiclink');await options.send({to:r.data.email,subject:'Bestätige deinen Beta-Zugang bei Ruhig Fit',text:`Hallo ${r.data.name},\n\nHier ist dein neuer einmaliger Bestätigungslink:\n${url}\n\nFragen: support@hellbyte.de\nRuhig Fit`});return response({ok:true},202);}catch{return response({error:'Die Nachricht konnte gerade nicht versendet werden. Bitte später erneut versuchen.'},503);}
 }
 if(b.action==='status'){
  if(!ticketValid(b.ticket))return response({error:'Status-Link nicht gültig.'},404);
  const {data,error}=await admin.from('sf_beta_applications').select('name,email,status,expires_at,claim_until,user_id').eq('ticket_hash',await hashTicket(b.ticket)).maybeSingle();
  if(error)return response({error:'Status momentan nicht verfügbar.'},503);
  if(!data)return response({error:'Dieser Link ist nicht gültig. Nutze den neuesten Link oder wende dich an Tobias.'},404);
  const {user_id,...status}=data;if(user_id&&status.status==='approved')status.status='email_pending';return response(status);
 }
 const email=typeof b.email==='string'?b.email.trim().toLowerCase():'',name=typeof b.name==='string'?b.name.trim():'';
 if(b.action!=='apply'||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>200||!/^[a-zA-Z0-9_-]{3,32}$/.test(name)||!['Neu dabei','Wiedereinstieg','Regelmäßig','Fortgeschritten'].includes(b.experience)||!['iPhone','Android','Anderes'].includes(b.device)||b.website||b.consent!==true)return response({error:'Bitte Benutzername, E-Mail, Erfahrung und Gerät prüfen und den Hinweisen zustimmen.'},400);
 if(typeof b.password!=='string'||b.password.length<10||b.password.length>128)return response({error:'Das Passwort benötigt 10 bis 128 Zeichen.'},400);
 const direct=options?.direct===true;if(direct&&(!options.botSecret||!await verifyBot(options.botSecret,rateKey,b.botToken,b.botNonce)||!await requestBudget(admin,'bot:'+await hashTicket(String(b.botToken)),1,600)))return response({error:'Bitte die Browserprüfung erneut versuchen.'},400);
 const c=await capacity(admin);if(direct&&c.mode!=='auto')return response({error:'Registrierung momentan nicht möglich.'},503);if(direct&&c.available<=0)return response({error:'Aktuell sind alle Plätze belegt. Bitte versuche es später erneut.'},409);const automatic=!direct&&options?.autoReady===true&&c.mode==='auto';if(c.state!=='open')return response({error:'Die Beta ist geschlossen.'},403);
 if(!await rate(admin,rateKey))return response({error:'Zu viele Bewerbungen. Bitte versuche es später erneut.'},429);
 const ticket=newTicket(),{error}=await admin.from('sf_beta_applications').insert({email,name,experience:b.experience,device:b.device,source:typeof b.source==='string'?b.source.slice(0,80):'',ticket_hash:await hashTicket(ticket),status:'registering'});
 if(error?.code==='23505')return response({ok:true,existing:true,message:'Falls für diese E-Mail schon eine Bewerbung besteht, nutze bitte deinen bisherigen Status-Link oder wende dich an Tobias.'},202);
 if(error)return response({error:'Bewerbung momentan nicht möglich.'},503);
 let createdId='';
 try{
  const auth=await admin.auth.admin.createUser({email,password:b.password,email_confirm:!automatic,user_metadata:{display_name:name},app_metadata:{fitwars_account_type:'beta',legal_version:direct?'2026-10-28-direct-draft':'2026-10-23-draft',email_verification:direct?'not-required':'legacy',legal_acknowledged_at:new Date().toISOString()}});
  if(auth.error||!auth.data?.user)throw Error('auth');createdId=auth.data.user.id;
  const profile=await admin.from('sf_profiles').insert({user_id:createdId,display_name:name,email,status:'pending',membership_kind:'beta'});if(profile.error)throw Error('profile');
  const attached=await admin.rpc('sf_beta_attach',{ticket:await hashTicket(ticket),member_id:createdId});if(attached.error||attached.data!==true)throw Error('attach');
  if(direct){const reserved=await admin.rpc('sf_beta_reserve_confirmation',{member_id:createdId});if(reserved.error||reserved.data!==true)throw Error('full');const activated=await admin.rpc('sf_beta_activate_confirmed',{member_id:createdId});if(activated.error||activated.data!==true)throw Error('activate');return response({ok:true,registered:true},201);}
  if(automatic&&options){
   const reserved=await admin.rpc('sf_beta_reserve_confirmation',{member_id:createdId});if(reserved.error)throw Error('reserve');
   if(reserved.data===true){const link=await admin.auth.admin.generateLink({type:'magiclink',email});const hash=link.data?.properties?.hashed_token;if(link.error||!hash)throw Error('confirmation');const url=new URL('/auth/confirm',options.origin);url.searchParams.set('token_hash',hash);url.searchParams.set('type','magiclink');await options.send({to:email,subject:'Bestätige deinen Beta-Zugang bei Ruhig Fit',text:`Hallo ${name},\n\nmit diesem einmaligen Link bestätigst du deine E-Mail-Adresse und aktivierst deinen kostenlosen Beta-Zugang:\n${url}\n\nDer Platz ist für 24 Stunden reserviert. Der Link selbst kann früher ablaufen. Wenn du dich nicht registriert hast, ignoriere diese Nachricht.\n\nRückfragen: support@hellbyte.de\nRuhig Fit`});return response({ok:true,ticket,email_pending:true},202);}
  }
  return response({ok:true,ticket},202);
 }catch{
  if(createdId){await admin.rpc('sf_beta_queue',{member_id:createdId});await runBetaCleanup(admin)}
  await admin.from('sf_beta_applications').delete().eq('ticket_hash',await hashTicket(ticket)).eq('status','registering');
  return response({error:'Anfrage konnte nicht eingerichtet werden. Benutzername oder E-Mail möglicherweise bereits vergeben. Bitte wende dich an Tobias.'},409);
 }
}
export async function registerMember(req:Request,admin:any,rateKey:string){
 let b:any;try{b=await body(req)}catch{return response({error:'Bitte Angaben prüfen.'},400)}
 if(b.consent!==true)return response({error:'Bitte die Beta-Bedingungen bestätigen.'},400);
 if(!ticketValid(b.ticket))return response({error:'Bitte zuerst auf der Beta-Seite bewerben und auf die Freigabe warten.'},403);
 if(typeof b.password!=='string'||b.password.length<10||b.password.length>128)return response({error:'Das Passwort benötigt 10 bis 128 Zeichen.'},400);
 if(!await rate(admin,rateKey))return response({error:'Zu viele Versuche. Bitte versuche es später erneut.'},429);
 const ticket=await hashTicket(b.ticket),claim=await admin.rpc('sf_beta_claim',{ticket});
 if(claim.error)return response({error:'Registrierung momentan nicht möglich.'},503);
 if(!claim.data)return response({error:'Dieser Zugang ist noch nicht freigegeben, bereits benutzt oder die Beta ist geschlossen.'},403);
 let createdId='';
 try{
  const a=claim.data,name=typeof b.name==='string'?b.name.trim():a.name;if(!/^[a-zA-Z0-9_-]{3,32}$/.test(name))throw Error('name');const existing=await admin.from('sf_profiles').select('id').ilike('display_name',name).limit(1);
  if(existing.error||existing.data?.length)throw Error('name');const renamed=await admin.from('sf_beta_applications').update({name}).eq('ticket_hash',ticket).eq('status','registering');if(renamed.error)throw Error('name');a.name=name;
  const {data,error}=await admin.auth.admin.createUser({email:a.email,password:b.password,email_confirm:true,user_metadata:{display_name:a.name},app_metadata:{fitwars_account_type:'beta',legal_version:'2026-10-23-draft',legal_acknowledged_at:new Date().toISOString()}});
  if(error||!data?.user)throw Error('auth');createdId=data.user.id;
  const profile=await admin.from('sf_profiles').insert({user_id:createdId,display_name:a.name,email:a.email,status:'pending',membership_kind:'beta'});if(profile.error)throw Error('profile');
  const finish=await admin.rpc('sf_beta_finish',{ticket,member_id:createdId});if(finish.error||finish.data!==true)throw Error('finish');
  return response({ok:true,message:'Dein Konto ist bereit. Du kannst dich jetzt anmelden.'},201);
 }catch{
  // Compensate only this newly created, still inactive account. Existing accounts are never deleted.
  if(createdId){const check=await admin.from('sf_profiles').select('status').eq('user_id',createdId).maybeSingle();if(!check.error&&check.data?.status==='active')return response({ok:true,message:'Dein Konto ist bereit. Du kannst dich jetzt anmelden.'},201);if(!check.error&&(!check.data||check.data.status==='pending')){await admin.rpc('sf_beta_queue',{member_id:createdId});await runBetaCleanup(admin)}}
  await admin.rpc('sf_beta_abort',{ticket});
  return response({error:'Konto konnte nicht eingerichtet werden. Vielleicht ist der Benutzername oder die E-Mail bereits vergeben. Wende dich bitte an Tobias.'},409);
 }
}
export async function manageMembers(req:Request,admin:any,user:any){
 const {data:me,error:roleError}=await admin.from('sf_social_profiles').select('role').eq('user_id',user.id).maybeSingle();
 if(roleError||me?.role!=='admin')return response({error:'Nur Tobias kann Beta-Zugänge verwalten.'},403);
 if(req.method==='GET'){
  const [legacy,applications,feedback]=await Promise.all([
   admin.from('sf_profiles').select('id,user_id,display_name,email,status,created_at').eq('membership_kind','beta').in('status',['pending','rejected']).order('created_at',{ascending:false}).limit(200),
   admin.from('sf_beta_applications').select('id,name,email,status,experience,device,source,created_at,expires_at,user_id').order('created_at',{ascending:true}).limit(500),
   admin.from('sf_beta_feedback').select('id,user_id,category,message,screen,status,created_at').eq('status','open').order('created_at',{ascending:false}).limit(100)]);
  if(legacy.error||applications.error||feedback.error)return response({error:'Beta-Verwaltung momentan nicht verfügbar.'},503);
  try{const ids=new Set((applications.data||[]).map((a:any)=>a.user_id).filter(Boolean));return response({requests:(legacy.data||[]).filter((p:any)=>!ids.has(p.user_id)),applications:applications.data||[],feedback:feedback.data||[],capacity:await capacity(admin)})}catch{return response({error:'Platzanzahl nicht verfügbar.'},503)}
 }
 if(req.method!=='POST')return response({error:'Nicht verfügbar.'},405);
 let b:any;try{b=await body(req)}catch{return response({error:'Ungültige Anfrage.'},400)}
 if(b.action==='close_beta'||b.action==='cleanup'){
  if(b.action==='close_beta'){if(b.confirm!=='BETA SCHLIESSEN')return response({error:'Bitte das Schließen ausdrücklich bestätigen.'},400);const closed=await admin.rpc('sf_beta_close',{actor:user.id});if(closed.error||closed.data!==true)return response({error:'Schließen fehlgeschlagen.'},503);}
  await runBetaCleanup(admin);return response({ok:true,capacity:await capacity(admin)});
 }
 if(typeof b.id!=='string'||!['approve','reject','invite','feedback_done'].includes(b.action))return response({error:'Ungültige Anfrage.'},400);
 if(b.action==='feedback_done'){const r=await admin.from('sf_beta_feedback').update({status:'done'}).eq('id',b.id);return r.error?response({error:'Änderung fehlgeschlagen.'},503):response({ok:true})}
 const isBeta=b.kind==='beta',ticket=b.action==='invite'?newTicket():'';
 if(!isBeta&&b.action==='invite')return response({error:'Nur für Beta-Bewerbungen verfügbar.'},400);
 const result=await admin.rpc(isBeta?'sf_beta_review':'sf_beta_legacy_review',isBeta?{actor:user.id,application_id:b.id,decision:b.action,new_hash:ticket?await hashTicket(ticket):null}:{actor:user.id,profile_id:b.id,decision:b.action});
 if(result.error)return response({error:'Freigabe momentan nicht möglich.'},503);
 if(!result.data?.ok)return response({error:result.data?.reason==='full'?'Alle Beta-Plätze sind belegt oder reserviert.':'Diese Bewerbung wurde inzwischen geändert. Bitte neu laden.'},409);
 if(b.action==='reject')await runBetaCleanup(admin);
 return response({ok:true,...(ticket?{ticket}:{})});
}
export async function sendFeedback(req:Request,admin:any,user:any){
 if(req.method!=='POST')return response({error:'Nicht verfügbar.'},405);
 let b:any;try{b=await body(req)}catch{return response({error:'Bitte Rückmeldung prüfen.'},400)}
 if(!['Fehler','Unverständlich','Idee','Test-Rückblick'].includes(b.category)||typeof b.message!=='string'||b.message.trim().length<5||b.message.length>3000)return response({error:'Bitte beschreibe deine Rückmeldung in 5 bis 3000 Zeichen.'},400);
 const r=await admin.rpc('sf_beta_send_feedback',{member_id:user.id,feedback_category:b.category,feedback_message:b.message.trim(),feedback_screen:typeof b.screen==='string'?b.screen.slice(0,100):''});
 if(r.error)return response({error:'Rückmeldung konnte nicht gesendet werden.'},503);
 return r.data===true?response({ok:true},201):response({error:'Du hast heute bereits zehn Rückmeldungen gesendet. Versuche es morgen erneut.'},429);
}
