'use client';
import {Localized} from './i18n/language';

import {RotateCcw} from 'lucide-react';
import type {Session} from './model';
export function SetUndoNotice({before,restore,disabled}:{before:Session|null,restore:()=>void,disabled:boolean}){
 if(!before)return null;
 return <Localized><div className="set-undo-slot">{before&&<div className="set-undo-notice"><span role="status">Satz gespeichert</span><button disabled={disabled} onClick={restore}><RotateCcw size={17}/>Rückgängig</button></div>}</div></Localized>;
}
