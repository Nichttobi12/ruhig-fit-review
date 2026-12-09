import {proxySupabase} from '../../../lib/supabase/server';
export const GET=(req:Request)=>proxySupabase(req,'/members');
export const POST=(req:Request)=>proxySupabase(req,'/members');
