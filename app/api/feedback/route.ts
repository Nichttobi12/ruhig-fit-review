import {proxySupabase} from '../../../lib/supabase/server';
export const POST=(req:Request)=>proxySupabase(req,'/feedback');
