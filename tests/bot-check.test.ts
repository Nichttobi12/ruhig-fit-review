import test from 'node:test';
import assert from 'node:assert/strict';
import {botChallenge,verifyBot} from '../supabase/functions/fitwars-api/bot-check.ts';
test('Browser proof binds signature, visitor and expiry and requires real work',async()=>{
 const at=Date.now(),secret='test-only-secret',visitor='test-visitor';const c=await botChallenge(secret,visitor,at);let nonce=0;
 while(!await verifyBot(secret,visitor,c.token,nonce,at))nonce++;
 assert.equal(await verifyBot(secret,visitor,c.token,nonce,at+1000),true);
 for(const [s,v,t,n,now] of [[secret,'other',c.token,nonce,at],['bad',visitor,c.token,nonce,at],[secret,visitor,c.token+'a',nonce,at],[secret,visitor,c.token,nonce,at+300001],[secret,visitor,c.token,-1,at],[secret,visitor,c.token,nonce,at-1]] as const)assert.equal(await verifyBot(s,v,t,n,now),false);
});
