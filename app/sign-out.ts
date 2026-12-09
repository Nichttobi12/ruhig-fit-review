type SignOutActions={
 isSyncing:()=>boolean;isDirty:()=>boolean;isBlocked:()=>boolean;
 synchronize:()=>Promise<unknown>;request:()=>Promise<{ok:boolean}>;
 clearLocal:()=>void;redirect:()=>void;
};
/** Keep local training intact until synchronization and session revocation succeed. */
export async function signOutSafely(actions:SignOutActions){
 const waitForSync=async()=>{const deadline=Date.now()+12000;while(actions.isSyncing()){if(Date.now()>=deadline)throw Error('Der Datenabgleich dauert noch. Bitte versuche es gleich erneut.');await new Promise(resolve=>setTimeout(resolve,100));}};
 await waitForSync();
 if(actions.isBlocked())throw Error('Bitte löse zuerst den Datenabgleich unter „Daten & Sicherung“. Deine Änderungen bleiben gespeichert.');
 if(actions.isDirty()){await actions.synchronize();await waitForSync();}
 if(actions.isDirty()||actions.isBlocked())throw Error('Deine Änderungen sind noch nicht abgeglichen. Prüfe die Verbindung oder sichere sie unter „Daten & Sicherung“. Danach kannst du dich abmelden.');
 let response:{ok:boolean};try{response=await actions.request();}catch{throw Error('Abmelden hat nicht geklappt. Bitte prüfe deine Verbindung und versuche es erneut.');}
 if(!response.ok)throw Error('Abmelden ist gerade nicht möglich. Bitte versuche es erneut. Deine Trainingsdaten bleiben gespeichert.');
 try{actions.clearLocal();}finally{actions.redirect();}
}
