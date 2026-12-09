export type AppearancePreferences={style:'auto'|'apple'|'android',reduceTransparency:boolean,reduceMotion:boolean};
export const defaultAppearance:AppearancePreferences={style:'auto',reduceTransparency:false,reduceMotion:false};
export function detectInterface(userAgent:string,maxTouchPoints=0):'apple'|'android'{
 if(/Android/i.test(userAgent))return 'android';
 if(/iPhone|iPad|iPod|Macintosh|Mac OS X/i.test(userAgent))return 'apple';
 return 'android';
}
export function resolvedAppearance(preferences:AppearancePreferences|undefined,userAgent:string,maxTouchPoints=0,systemMotion=false,systemTransparency=false){
 const p=preferences??defaultAppearance;
 return {ui:p.style==='auto'?detectInterface(userAgent,maxTouchPoints):p.style,motion:p.reduceMotion||systemMotion?'reduced':'full',transparency:p.reduceTransparency||systemTransparency?'reduced':'full'} as const;
}
