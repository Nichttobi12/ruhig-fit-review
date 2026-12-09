import type {State} from './model.ts';
/** Strip retired body/health fields, including old imports and archived guide drafts. */
export function minimizeProfileData<T extends State>(state:T):T {
 const next=structuredClone(state);
 if(next.homePreferences){const p=next.homePreferences;next.homePreferences={version:1,kind:p.kind,minutes:p.minutes,intensity:p.intensity,focus:p.focus,experience:p.experience,bands:[...new Set(p.bands)],anchor:p.anchor&&p.bands.includes('tube')};}
 if(next.extras){next.extras.measurements=[];next.extras.health={consented:false,events:[]};next.extras.height=null;next.extras.age=null;next.extras.restrictions='';}
 if(next.guide?.profile){delete next.guide.profile.bodyWeight;next.guide.profile.pain=[];next.guide.profile.painLevel='none';next.guide.profile.restrictions='';}
 return next;
}
