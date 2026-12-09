export type UndoState<T>={value:T,past:T[]};
export type UndoAction<T>={type:'set',value:T|((previous:T)=>T)}|{type:'undo'}|{type:'reset',value:T};
/** Keep a bounded history in memory; undo never changes a recorded workout. */
export function planUndoReducer<T>(state:UndoState<T>,action:UndoAction<T>):UndoState<T>{
 if(action.type==='reset')return {value:action.value,past:[]};
 if(action.type==='undo')return state.past.length?{value:state.past.at(-1)!,past:state.past.slice(0,-1)}:state;
 const value=typeof action.value==='function'?(action.value as (v:T)=>T)(state.value):action.value;
 if(JSON.stringify(value)===JSON.stringify(state.value))return state;
 const past=[...state.past,state.value].slice(-15);let bytes=JSON.stringify(past).length;while(past.length>1&&bytes>2000000){past.shift();bytes=JSON.stringify(past).length;}
 return {value,past};
}
