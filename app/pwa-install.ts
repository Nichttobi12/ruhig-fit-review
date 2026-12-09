export type InstallPrompt=Event&{prompt:()=>Promise<void>,userChoice:Promise<{outcome:'accepted'|'dismissed'}>};
let deferred:InstallPrompt|null=null;
const subscribers=new Set<()=>void>();
export const getInstallPrompt=()=>deferred;
export function subscribeInstallPrompt(listener:()=>void){subscribers.add(listener);return()=>{subscribers.delete(listener);};}
export function clearInstallPrompt(){deferred=null;subscribers.forEach(fn=>fn());}
/** Capture at app startup; the settings screen may be opened much later. */
export function observeInstallPrompt(win:Window){const before=(event:Event)=>{event.preventDefault();deferred=event as InstallPrompt;subscribers.forEach(fn=>fn());},installed=()=>clearInstallPrompt();win.addEventListener('beforeinstallprompt',before);win.addEventListener('appinstalled',installed);return()=>{win.removeEventListener('beforeinstallprompt',before);win.removeEventListener('appinstalled',installed);clearInstallPrompt();};}
