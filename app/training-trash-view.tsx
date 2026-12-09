'use client';
import {Localized} from './i18n/language';

import {Trash2,RotateCcw,ChevronDown} from 'lucide-react';
import type {State} from './model';
import {availableDeletedTrainings,TRASH_RETENTION_MS} from './training-trash';
export function TrainingTrash({data,restore}:{data:State;restore:(id:string)=>void}){
 const now=Date.now(),entries=availableDeletedTrainings(data,now);
 return <Localized><details className="training-trash"><summary><Trash2 size={18}/><span>Papierkorb <small>{entries.length}</small></span><ChevronDown size={18}/></summary><div className="training-trash-body"><p>Gelöschte Trainings bleiben hier 30 Tage. Danach werden sie automatisch entfernt.</p>{entries.length?<ul>{entries.map(({session,deletedAt})=><Localized><li key={session.id}><div><b>{session.name}</b><small>{new Date(session.start).toLocaleDateString('de-DE')} · noch {Math.max(1,Math.ceil((deletedAt+TRASH_RETENTION_MS-now)/86400000))} Tage</small></div><button type="button" className="secondary" onClick={()=>restore(session.id)} aria-label={`${session.name} vom ${new Date(session.start).toLocaleDateString('de-DE')} wiederherstellen`}><RotateCcw size={16}/><span>Wiederherstellen</span></button></li></Localized>)}</ul>:<div className="trash-empty">Dein Papierkorb ist leer.</div>}</div></details></Localized>;
}
