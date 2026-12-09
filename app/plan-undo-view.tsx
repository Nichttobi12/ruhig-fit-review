'use client';
import {useCallback,useReducer,type Dispatch,type SetStateAction} from 'react';
import {RotateCcw} from 'lucide-react';
import {Localized} from './i18n/language';
import {planUndoReducer,type UndoState,type UndoAction} from './plan-undo';
export function usePlanUndo<T>(initial:T|(()=>T)){
 const [state,dispatch]=useReducer((state:UndoState<T>,action:UndoAction<T>)=>planUndoReducer(state,action),undefined,()=>({value:typeof initial==='function'?(initial as ()=>T)():initial,past:[]}));
 const set:Dispatch<SetStateAction<T>>=useCallback(value=>dispatch({type:'set',value}),[]);
 return [state.value,set,{canUndo:state.past.length>0,previous:state.past.at(-1),undo:()=>dispatch({type:'undo'}),reset:(value:T)=>dispatch({type:'reset',value})}] as const;
}
export function UndoPlanChange({available,undo}:{available:boolean,undo:()=>void}){return available?<Localized><div className="plan-undo"><span>Plan geändert</span><button className="textbutton" type="button" onClick={undo}><RotateCcw size={15}/>Letzte Änderung rückgängig</button></div></Localized>:null;}
