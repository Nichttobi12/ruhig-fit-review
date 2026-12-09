'use client';
import {Localized} from './i18n/language';

import {useEffect,useState} from 'react';
import {syncRecoverySnapshots,type SyncRecovery} from './sync-recovery';
export function SyncRecoveryPanel({account}:{account:string}){
 const [entries,setEntries]=useState<SyncRecovery[]>([]);useEffect(()=>{void syncRecoverySnapshots(account).then(setEntries).catch(()=>{});},[account]);
 if(!entries.length)return null;
 return <Localized><details className="sync-recovery"><summary>Interne Sicherungen nach Datenabgleich</summary><p>Abweichende Stände bleiben auf diesem Gerät erhalten. Ein Export ist freiwillig.</p>{entries.map(e=><Localized><article key={e.id}><b>{new Date(e.at).toLocaleString('de-DE')}</b><small> · vor der automatischen Zusammenführung</small>{(['local','remote'] as const).map(kind=><button key={kind} type="button" className="textbutton" onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(e[kind],null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=`ruhig-fit-abgleich-${kind}.json`;a.click();URL.revokeObjectURL(url);}}>{kind==='local'?'Lokalen Stand exportieren':'Serverstand exportieren'}</button>)}</article></Localized>)}</details></Localized>;
}
