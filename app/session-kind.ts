import type {Session} from './model.ts';
export const isFreeSession=(s:Session)=>!s.planId&&!s.repeatOf;
