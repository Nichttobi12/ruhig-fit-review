import test from 'node:test';
import assert from 'node:assert/strict';
import {mailConfigured,smtpOptions,handleAccountHelp,recoveryMessage} from '../supabase/functions/fitwars-api/account-mail.ts';
import {passwordGrant,validPasswordGrant} from '../lib/password-grant.ts';
const env={ACCOUNT_MAIL_ENABLED:'true',SMTP_HOST:'smtp.mail.me.com',SMTP_PORT:'587',SMTP_USER:'example@icloud.com',SMTP_PASS:'not-a-real-secret',SMTP_FROM_EMAIL:'ruhigfit@hellbyte.de',APP_ORIGIN:'https://ruhigfit.hellbyte.de'};
const request=(action:string,email='person@example.org')=>new Request('https://ruhigfit.hellbyte.de/account-help',{method:'POST',body:JSON.stringify({action,email})});
function admin(found=true){const q:any={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:found?{display_name:'Testperson',status:'active'}:null,error:null})};return {rpc:async()=>({data:true,error:null}),from:()=>q,auth:{admin:{generateLink:async()=>({data:{properties:{hashed_token:'a'.repeat(64)}},error:null})}}};}
test('SMTP is explicitly enabled and TLS/verification stay mandatory with logs disabled',()=>{assert.equal(mailConfigured({}),false);assert.equal(mailConfigured({...env,ACCOUNT_MAIL_ENABLED:'false'}),false);assert.equal(mailConfigured(env),true);const options=smtpOptions(env);assert.equal(options.requireTLS,true);assert.equal(options.tls.rejectUnauthorized,true);assert.equal(options.debug,false);assert.equal(options.logger,false);});
test('Account help does not disclose existing users and sends only to the supplied account email',async()=>{
 const mails:any[]=[];const yes=await handleAccountHelp(request('username'),admin(), 'visitor',env,async m=>{mails.push(m);});const no=await handleAccountHelp(request('username'),admin(false),'visitor',env,async()=>{throw Error('must not send');});
 assert.equal(yes.status,202);assert.equal(no.status,202);assert.deepEqual(await yes.json(),await no.json());assert.equal(mails.length,1);assert.equal(mails[0].to,'person@example.org');assert.match(mails[0].text,/Testperson/);
});
test('Password links use the configured site, one-time hash and recovery flow; transport errors retain generic public response',async()=>{
 let text='';await handleAccountHelp(request('password'),admin(),'visitor',env,async m=>{text=m.text;});assert.match(text,/https:\/\/ruhigfit\.hellbyte\.de\/auth\/confirm\?token_hash=a+&type=recovery/);
 const fail=await handleAccountHelp(request('password'),admin(),'visitor',env,async()=>{throw Error('private SMTP details');});assert.equal((await fail.json() as {message:string}).message,recoveryMessage);
 const off=await handleAccountHelp(request('password'),admin(),'visitor',{},async()=>{});assert.equal(off.status,503);
});
test('Rate limits and bounded input reject abusive mail requests before delivery',async()=>{
 const a=admin();a.rpc=async()=>({data:false,error:null});assert.equal((await handleAccountHelp(request('password'),a,'visitor',env,async()=>{})).status,429);
 assert.equal((await handleAccountHelp(request('password','bad'),admin(),'visitor',env,async()=>{})).status,400);
});
test('Password-change grants expire, bind one account and reject forged or truncated signatures',()=>{const secret='s'.repeat(48),token=passwordGrant('one',secret,1000);assert.equal(validPasswordGrant(token,'one',secret,1001),true);assert.equal(validPasswordGrant(token,'two',secret,1001),false);assert.equal(validPasswordGrant(token,'one',secret,601001),false);assert.equal(validPasswordGrant(token+'x','one',secret,1001),false);assert.equal(validPasswordGrant(token.split('.')[0],'one',secret,1001),false);});
