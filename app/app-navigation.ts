/** One same-URL history entry makes Android/browser Back close the current sheet. */
export function installModalBack(win:Window,onBack:()=>boolean){
 const key='fitwarsOverlay',token=crypto.randomUUID(),url=win.location.href;
 const entry={...win.history.state,[key]:token};
 let popped=false;
 try{win.history.pushState(entry,'',url);}catch{return()=>{};}
 const pop=()=>{if(win.history.state?.[key]===token)return;popped=true;
  // Editors may handle one internal step before the outer sheet is dismissed.
  if(onBack()){win.history.pushState(entry,'',url);popped=false;}
 };
 win.addEventListener('popstate',pop);
 return()=>{win.removeEventListener('popstate',pop);if(!popped&&win.location.href===url&&win.history.state?.[key]===token)win.history.back();};
}
export class TabScrollPositions {
 private values=new Map<string,number>();
 save(tab:string,top:number){if(Number.isFinite(top)&&top>=0)this.values.set(tab,top);}
 get(tab:string){return this.values.get(tab)??0;}
}

/** The path through sheets is separate from the browser's one overlay entry. */
export class SheetTrail {
 current='';
 private trail:string[]=[];
 open(next:string){if(next===this.current)return next;if(!next)this.trail=[];else if(this.current){const at=this.trail.lastIndexOf(next);if(at>=0)this.trail=this.trail.slice(0,at);else this.trail.push(this.current);}this.current=next;return next;}
 get canBack(){return this.trail.length>0;}
 back(){this.current=this.trail.pop()||'';return this.current;}
}
