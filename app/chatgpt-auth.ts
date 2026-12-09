import {redirect} from 'next/navigation';
export type ChatGPTUser={userId:string;displayName:string;email:string;fullName:string|null};
// Never trust caller-supplied Sites identity headers on an independent host.
export async function getChatGPTUser():Promise<ChatGPTUser|null>{return null;}
export async function requireChatGPTUser(_returnTo:string):Promise<ChatGPTUser>{redirect('/login');}
export function chatGPTSignInPath(_returnTo:string){return '/login';}
export function chatGPTSignOutPath(_returnTo='/'){return '/login';}
