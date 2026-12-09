/** Visual viewport coordinates are absolute measurements, never accumulated deltas. */
export function observeViewport(win:Window,doc:Document){
 const root=doc.documentElement,viewport=win.visualViewport;
 let frame=0,unobscuredHeight=viewport?.height||win.innerHeight;
 const previous=new Map<string,string>();
 const measure=(key:string,value:number)=>{const text=`${Math.round(value*100)/100}px`;if(previous.get(key)!==text){root.style.setProperty(key,text);previous.set(key,text);}};
 const reset=()=>{for(const key of ['--app-visible-height','--app-visible-width','--app-viewport-top','--app-viewport-left'])root.style.removeProperty(key);previous.clear();delete root.dataset.keyboard;};
 const editable=()=>!!doc.activeElement?.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]),textarea,[contenteditable="true"]');
 const sync=()=>{win.cancelAnimationFrame(frame);frame=win.requestAnimationFrame(()=>{
  if(viewport&&Math.abs(viewport.scale-1)>.02){reset();return;}
  const height=Math.max(1,viewport?.height||win.innerHeight),top=Math.max(0,viewport?.offsetTop||0),focused=editable();
  if(!focused)unobscuredHeight=Math.max(height,win.innerHeight);
  measure('--app-visible-height',height);measure('--app-visible-width',Math.max(1,viewport?.width||win.innerWidth||1));measure('--app-viewport-top',top);measure('--app-viewport-left',Math.max(0,viewport?.offsetLeft||0));
  const keyboard=focused&&Math.max(unobscuredHeight,win.innerHeight)-height>120?'open':'closed';if(root.dataset.keyboard!==keyboard)root.dataset.keyboard=keyboard;
 });};
 const rotate=()=>{unobscuredHeight=win.innerHeight;sync();};
 sync();viewport?.addEventListener('resize',sync);viewport?.addEventListener('scroll',sync);win.addEventListener('resize',sync);win.addEventListener('orientationchange',rotate);doc.addEventListener('focusin',sync);doc.addEventListener('focusout',sync);
 return()=>{win.cancelAnimationFrame(frame);viewport?.removeEventListener('resize',sync);viewport?.removeEventListener('scroll',sync);win.removeEventListener('resize',sync);win.removeEventListener('orientationchange',rotate);doc.removeEventListener('focusin',sync);doc.removeEventListener('focusout',sync);reset();};
}
/** overflow:hidden alone still permits Safari to pan the document behind a keyboard. */
export function lockPageScroll(win:Window,doc:Document){
 const body=doc.body,root=doc.documentElement,x=win.scrollX,y=win.scrollY;
 const saved={position:body.style.position,top:body.style.top,left:body.style.left,width:body.style.width,overflow:body.style.overflow,rootOverflow:root.style.overflow,scrollBehavior:root.style.scrollBehavior};
 body.style.position='fixed';body.style.top=`${-y}px`;body.style.left=`${-x}px`;body.style.width='100%';body.style.overflow='hidden';root.style.overflow='hidden';root.dataset.modal='open';
 return()=>{
  // Dismiss the keyboard before releasing the document, without scrolling to its field.
  const field=doc.activeElement as HTMLElement|null;
  if(field?.matches('input,textarea,select,[contenteditable="true"]'))field.blur();
  Object.assign(body.style,{position:saved.position,top:saved.top,left:saved.left,width:saved.width,overflow:saved.overflow});
  root.style.overflow=saved.rootOverflow;root.style.scrollBehavior='auto';delete root.dataset.modal;win.scrollTo(x,y);root.style.scrollBehavior=saved.scrollBehavior;
 };
}
