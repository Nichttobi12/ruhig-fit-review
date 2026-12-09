const enc=new TextEncoder();
async function mac(secret:string,text:string){const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(text))),v=>v.toString(16).padStart(2,'0')).join('')}
export async function botChallenge(secret:string,visitor:string,now=Date.now()) {const payload=`${now}.${crypto.randomUUID()}`;return {token:payload+'.'+await mac(secret,payload+'.'+visitor),difficulty:15};}
export async function verifyBot(secret:string,visitor:string,token:unknown,nonce:unknown,now=Date.now()) {
 if(typeof token!=='string'||token.length>200||!Number.isSafeInteger(nonce)||Number(nonce)<0||Number(nonce)>10000000)return false;
 const parts=token.split('.');if(parts.length!==3)return false;const at=Number(parts[0]);if(!Number.isFinite(at)||at>now||now-at>300000)return false;
 const expected=await mac(secret,parts.slice(0,2).join('.')+'.'+visitor);if(expected.length!==parts[2].length)return false;let diff=0;for(let i=0;i<expected.length;i++)diff|=expected.charCodeAt(i)^parts[2].charCodeAt(i);if(diff)return false;
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(token+':'+nonce)));return hash[0]===0&&hash[1]<2;
}
