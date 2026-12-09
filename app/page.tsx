import {Localized} from './i18n/language';
import {redirect} from 'next/navigation';
import {serverSupabase,supabaseEnabled} from '../lib/supabase/server';
import Fitness from './fitness';
import { requireChatGPTUser } from './chatgpt-auth';
export const dynamic='force-dynamic';
export default async function Home(){if(supabaseEnabled()){const client=await serverSupabase();const {data:{user}}=await client.auth.getUser();if(!user)redirect('/beta');const {data:membership}=await client.rpc('sf_own_membership');if(!membership?.active)redirect('/login');return <Localized><Fitness userId={user.id} betaMember={membership.kind==='beta'} userName={user.user_metadata?.display_name||'Dein Profil'}/></Localized>;}const user=await requireChatGPTUser('/');return <Localized><Fitness userId={user.userId}/></Localized>;}
