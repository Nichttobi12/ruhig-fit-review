import type {State} from './model.ts';
export function managedHistory(state:State,planId:string){return state.guide&&!state.guide.profile.useHistory&&state.guide.planIds.includes(planId)?state.history.filter(s=>s.start>=state.guide!.createdAt):state.history;}
