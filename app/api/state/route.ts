import {minimizeProfileData} from '../../data-minimization';
import {proxySupabase,supabaseEnabled} from '../../../lib/supabase/server';
import {pruneTrainingTrash} from '../../training-trash';
import {stateSchema} from '../../validation';
import { getChatGPTUser } from '../../chatgpt-auth';
import { env } from '../../../lib/netcup-cloudflare';
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(req:Request){
if(supabaseEnabled())return proxySupabase(req,'/state');
 const user=await getChatGPTUser(); if(!user)return json({error:'Bitte anmelden.'},401); const tag=req?.headers.get('if-none-match');if(tag){const version=await env.DB!.prepare('SELECT revision FROM accounts WHERE user_id = ?').bind(user.userId).first<{revision:number}>();if(version&&tag===`"rev-${version.revision}"`)return new Response(null,{status:304,headers:{'Cache-Control':'private, no-store','ETag':tag}});} const row=await env.DB!.prepare('SELECT data, revision FROM accounts WHERE user_id = ?').bind(user.userId).first<{data:string,revision:number}>(); return json({userId:user.userId,data:row?minimizeProfileData(pruneTrainingTrash(JSON.parse(row.data))):null,revision:row?.revision??0}); }
export async function PUT(req:Request){
if(supabaseEnabled())return proxySupabase(req,'/state');
const user=await getChatGPTUser();if(!user)return json({error:'Bitte anmelden.'},401); let body:any;try{body=await req.json();}catch{return json({error:'Ungültige Daten'},400)}if(!Number.isInteger(body.revision)||body.revision<0||!stateSchema.safeParse(body.data).success||JSON.stringify(body.data).length>2000000)return json({error:'Ungültige Daten'},400); body.data=minimizeProfileData(pruneTrainingTrash({...body.data,...(body.data.deletedTrainings?{deletedTrainings:body.data.deletedTrainings.map((e:any)=>({...e,deletedAt:Math.min(e.deletedAt,Date.now())}))}:{})})); const result=await env.DB!.prepare('INSERT INTO accounts (user_id,data,revision,updated_at) SELECT ?, ?, 1, ? WHERE ? = 0 OR EXISTS (SELECT 1 FROM accounts WHERE user_id = ?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data, revision=accounts.revision+1, updated_at=excluded.updated_at WHERE accounts.revision = ?').bind(user.userId,JSON.stringify(body.data),Date.now(),body.revision,user.userId,body.revision).run();if(!result.meta.changes)return json({error:'Konflikt'},409);return json({revision:body.revision+1});}
export async function DELETE(req:Request){
if(supabaseEnabled())return proxySupabase(req,'/state');
const user=await getChatGPTUser();if(!user)return json({error:'Bitte anmelden.'},401);const id=user.userId;if(env.BUCKET){let cursor:string|undefined;do{const page=await env.BUCKET.list({prefix:id+'/',cursor});if(page.objects.length)await env.BUCKET.delete(page.objects.map(x=>x.key));cursor=page.truncated?page.cursor:undefined;}while(cursor);}await env.DB!.batch([
env.DB!.prepare('DELETE FROM social_comments WHERE post_id IN (SELECT id FROM social_posts WHERE user_id=?) OR user_id=?').bind(id,id),
env.DB!.prepare('DELETE FROM social_likes WHERE post_id IN (SELECT id FROM social_posts WHERE user_id=?) OR user_id=?').bind(id,id),
env.DB!.prepare('DELETE FROM social_posts WHERE user_id=?').bind(id),
env.DB!.prepare('DELETE FROM friendships WHERE from_id=? OR to_id=?').bind(id,id),
env.DB!.prepare('DELETE FROM social_blocks WHERE user_id=? OR target_id=?').bind(id,id),
env.DB!.prepare('DELETE FROM challenge_members WHERE challenge_id IN (SELECT id FROM challenges WHERE user_id=?) OR user_id=?').bind(id,id),
env.DB!.prepare('DELETE FROM challenges WHERE user_id=?').bind(id),
env.DB!.prepare('DELETE FROM social_reports WHERE user_id=?').bind(id),
env.DB!.prepare('DELETE FROM exercise_catalog WHERE user_id=?').bind(id),
env.DB!.prepare('DELETE FROM moderation_audit WHERE user_id=?').bind(id),
env.DB!.prepare('DELETE FROM social_profiles WHERE user_id=?').bind(id),
env.DB!.prepare('DELETE FROM coach_requests WHERE user_id=?').bind(id),
env.DB!.prepare('DELETE FROM accounts WHERE user_id=?').bind(id)
]);return json({ok:true});}
