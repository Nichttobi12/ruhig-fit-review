import type {HomePlan,HomeSession,HomePreferences} from './home-training.ts';
import type {WeekPlanning} from './week-planning.ts';
import type {TrainingGuide} from './planner-types.ts';
import type {AppearancePreferences} from './appearance.ts';
import {catalogExpansion} from './catalog-expansion.ts';
import {egymExercises,egymMachine} from './egym-catalog.ts';
import {catalogCompletion} from './catalog-completion.ts';
import {additionalExercises} from './additional-exercises.ts';
import {gymExercises} from './gym-catalog.ts';
import type {Extras} from './extensions';
export const uid=()=>crypto.randomUUID();
export type Exercise={id:string,name:string,muscle:string,pattern:string,equipment:string,guide:string,difficulty?:string,type?:string,video?:string,license?:string,aliases?:string[]};
export const library:Exercise[]=[
{id:'squat',name:'Kniebeuge',muscle:'Quadrizeps',pattern:'Kniebeuge',equipment:'Langhantel',guide:'Stand etwa schulterbreit. Rumpf stabil halten, Knie in Richtung der Zehen führen. Kontrolliert beugen und gleichmäßig aufrichten.'},
{id:'legpress',name:'Beinpresse',muscle:'Quadrizeps',pattern:'Kniebeuge',equipment:'Maschine',guide:'Rücken an der Lehne halten. Kontrolliert absenken, Fersen auf der Platte lassen. Knie nicht hart durchdrücken.'},
{id:'goblet',name:'Goblet Squat',muscle:'Quadrizeps',pattern:'Kniebeuge',equipment:'Kurzhantel',guide:'Hantel vor der Brust halten. Mit stabilem Rumpf beugen. Nur so tief gehen, wie du kontrolliert arbeiten kannst.'},
{id:'bench',name:'Bankdrücken',muscle:'Brust',pattern:'Horizontal drücken',equipment:'Langhantel',guide:'Füße stabil aufstellen. Schulterblätter ruhig halten. Hantel kontrolliert zur Brust führen und gleichmäßig hochdrücken.'},
{id:'chest',name:'Brustpresse',muscle:'Brust',pattern:'Horizontal drücken',equipment:'Maschine',guide:'Sitz so einstellen, dass die Griffe etwa auf Brusthöhe sind. Kontrolliert drücken, Schultern nicht hochziehen.'},
{id:'dbbench',name:'Kurzhantel-Bankdrücken',muscle:'Brust',pattern:'Horizontal drücken',equipment:'Kurzhantel',guide:'Hanteln kontrolliert absenken. Unterarme möglichst senkrecht halten. Gleichmäßig drücken.'},
{id:'lat',name:'Latzug',muscle:'Latissimus',pattern:'Vertikal ziehen',equipment:'Kabelzug',guide:'Brust aufrichten. Griff kontrolliert zur oberen Brust ziehen. Nicht schwingen und nicht hinter den Kopf ziehen.'},
{id:'pullup',name:'Klimmzug (unterstützt)',muscle:'Latissimus',pattern:'Vertikal ziehen',equipment:'Maschine',guide:'Unterstützung passend einstellen. Körper stabil halten. Ellbogen nach unten führen. Unterstützungsgewicht separat im Gerätenotizfeld dokumentieren.'},
{id:'row',name:'Rudern am Kabel',muscle:'Rücken',pattern:'Horizontal ziehen',equipment:'Kabelzug',guide:'Rumpf stabil halten. Ellbogen nach hinten führen. Griff kontrolliert zurückführen, ohne mit dem Oberkörper zu schwingen.'},
{id:'dbrow',name:'Kurzhantel-Rudern',muscle:'Rücken',pattern:'Horizontal ziehen',equipment:'Kurzhantel',guide:'Mit einer Hand abstützen. Rücken neutral halten. Ellbogen zur Hüfte ziehen. Seiten getrennt dokumentieren.'},
{id:'rdl',name:'Rumänisches Kreuzheben',muscle:'Beinbeuger',pattern:'Hüftstreckung',equipment:'Langhantel',guide:'Knie leicht beugen, Hüfte nach hinten schieben. Hantel körpernah halten. Nur innerhalb kontrollierter Beweglichkeit absenken.'},
{id:'hip',name:'Hip Thrust',muscle:'Gesäß',pattern:'Hüftstreckung',equipment:'Langhantel',guide:'Oberen Rücken abstützen. Hüfte kontrolliert strecken. Bauchspannung halten und nicht ins Hohlkreuz ausweichen.'},
{id:'shoulder',name:'Schulterdrücken',muscle:'Schultern',pattern:'Vertikal drücken',equipment:'Kurzhantel',guide:'Rumpf stabil halten. Hanteln kontrolliert über den Kopf drücken. Nicht ins Hohlkreuz ausweichen.'},
{id:'shoulderm',name:'Schulterpresse',muscle:'Schultern',pattern:'Vertikal drücken',equipment:'Maschine',guide:'Griffe auf Schulterhöhe einstellen. Kontrolliert drücken und absenken. Schultern ruhig halten.'},
{id:'curl',name:'Bizeps-Curl',muscle:'Bizeps',pattern:'Ellbogen beugen',equipment:'Kurzhantel',guide:'Ellbogen nahe am Körper halten. Ohne Schwung beugen und kontrolliert absenken.'},
{id:'triceps',name:'Trizepsdrücken',muscle:'Trizeps',pattern:'Ellbogen strecken',equipment:'Kabelzug',guide:'Ellbogen am Körper halten. Unterarme kontrolliert strecken, Oberarme ruhig lassen.'},...gymExercises,...additionalExercises,...catalogCompletion,...egymExercises,...catalogExpansion];
export type SetTarget={min:number,max:number,rest:number,weight?:number};
export type LoadKind='weight'|'bodyweight';
export type Item={loadKind?:LoadKind,id:string,exerciseId:string,sets:number,min:number,max:number,rest:number,weight:number,mode:string,machine:string,note:string,group?:string,groupType?:string,negativeWeight?:number,increment?:number,targetReps?:number,priority?:boolean,photo?:string,originalExerciseId?:string,usePlannedWeight?:boolean,setTargets?:SetTarget[]};
export type SetLog={loadKind?:LoadKind,id:string,weight:number,reps:number,negative:number,kind:string,side:string,rir:string,time:number,duration?:number,result?:string,loadProfile?:string,rpe?:number,restSeconds?:number,plannedRestSeconds?:number,restConfirmedAt?:number};
export type WorkItem=Item & {logs:SetLog[],status:string,groupStart?:number};
export const groupRound=(i:WorkItem)=>Math.max(0,i.logs.filter(l=>l.kind==='Arbeit').length-(i.groupStart||0));
export type Session={repeatOf?:string,readiness?:'Fit'|'Normal'|'Müde',lighterTraining?:boolean,source?:'manual',id:string,planId:string,name:string,start:number,end?:number,items:WorkItem[],current:number,timerEnd:number,timerLeft:number,paused:boolean,note:string,feeling?:string,pausedAt?:number,pausedMs?:number,restPending?:{exerciseId:string,setId:string,startedAt:number,pausedMs:number,pausedAt?:number,plannedSeconds?:number}};
export type State={weekPlanning?:WeekPlanning,homePreferences?:HomePreferences,homePlans?:HomePlan[],homeHistory?:HomeSession[],activeHome?:HomeSession|null,guide?:TrainingGuide,appearance?:AppearancePreferences,schema:number,plans:{id:string,name:string,items:Item[]}[],next:number,history:Session[],deletedTrainings?:{session:Session,deletedAt:number}[],active:Session|null,profile:{goal:string,days:number,place:string,coach:string},theme:string,custom:Exercise[],extras?:Extras,statisticsPeriod?:'all'|'7'|'30'|'90',favoriteExercises?:string[],weightSteps?:Record<string,number>,setupVersion?:number,archivedPlans?:{id:string,at:number,plans:State['plans'],active:Session|null}[]};
export const item=(exerciseId:string):Item=>({id:uid(),exerciseId,sets:3,min:8,max:12,rest:90,weight:0,...(library.some(e=>e.id===exerciseId&&e.equipment==='Körpergewicht')?{loadKind:'bodyweight' as const}:{}),mode:'Standard',machine:egymMachine(exerciseId),note:''});
export const initial=():State=>({schema:1,plans:[],next:0,history:[],active:null,profile:{goal:'Allgemeine Fitness',days:3,place:'Studio',coach:'Ausgewogen'},theme:'light',custom:[]});
export const setTarget=(i:Item,index=0):SetTarget=>i.setTargets?.[index]??{min:i.min,max:i.max,rest:i.rest,weight:i.usePlannedWeight?i.weight:undefined};
export const itemLoadKind=(i:Item):LoadKind=>i.loadKind??(i.mode==='Standard'&&i.weight===0&&library.some(e=>e.id===i.exerciseId&&e.equipment==='Körpergewicht')?'bodyweight':'weight');
export const setLoadKind=(i:Item,l:Pick<SetLog,'weight'|'loadKind'>):LoadKind=>l.loadKind??(i.mode==='Standard'&&l.weight===0&&library.some(e=>e.id===i.exerciseId&&e.equipment==='Körpergewicht')?'bodyweight':'weight');
export const comparable=(a:Item,b:Item)=>a.exerciseId===b.exerciseId&&a.mode===b.mode&&a.machine===b.machine&&itemLoadKind(a)===itemLoadKind(b);
export function lastLogs(state:State,i:Item,side?:string){for(const s of [...state.history].reverse()){const e=s.items.find(e=>comparable(e,i)&&e.logs.some(l=>l.kind==='Arbeit'));if(e)return e.logs.filter(l=>l.kind==='Arbeit'&&(!side||l.side===side));}return [];}
export const volume=(s:Session)=>s.items.reduce((v,e)=>v+(e.mode==='Standard'&&e.exerciseId!=='pullup'?e.logs.filter(l=>l.kind==='Arbeit').reduce((a,l)=>a+l.weight*l.reps,0):0),0);
export const remaining=(s:Session,now=Date.now())=>s.timerEnd?Math.max(0,Math.ceil((s.timerEnd-now)/1000)):s.timerLeft;
export const alternatives=(all:Exercise[],id:string)=>all.filter(e=>e.id!==id&&e.pattern===all.find(x=>x.id===id)?.pattern);
export function advance(s:Session,status='done'):Session{const copy=structuredClone(s);if(copy.current<0)return copy;copy.items[copy.current].status=status;const deferred=copy.items.findIndex((i,n)=>i.status==='deferred'&&n!==copy.current);const ready=copy.items.findIndex(i=>i.status==='pending');copy.current=deferred>=0?deferred:ready>=0?ready:copy.items.findIndex(i=>i.status==='deferred');if(copy.current>=0)copy.items[copy.current].status='pending';copy.timerEnd=0;copy.timerLeft=0;return copy;}
export const progression=(i:WorkItem)=> i.mode==='Standard'&&i.exerciseId!=='pullup'&&i.logs.filter(l=>l.kind==='Arbeit').length>=i.sets&&i.logs.filter(l=>l.kind==='Arbeit').every(l=>l.reps>=i.max&&l.weight>0&&l.rir!==''&&Number(l.rir)>=2);
export function recordSet(session:Session,log:SetLog,editing=false){const s=structuredClone(session);if(s.current<0||s.paused)return s;const i=s.items[s.current];i.weight=log.weight;if(editing)i.logs=i.logs.map(x=>x.id===log.id?log:x);else if(!i.logs.some(x=>x.id===log.id))i.logs.push(log);else return s;s.timerEnd=Date.now()+i.rest*1000;s.timerLeft=0;
if(i.group&&i.groupType&&log.kind==='Arbeit'&&!editing){const members=s.items.map((x,n)=>({x,n})).filter(({x})=>x.group===i.group&&x.status!=='skipped');const round=groupRound(i);const pending=members.find(({x,n})=>n!==s.current&&groupRound(x)<round&&x.logs.filter(l=>l.kind==='Arbeit').length<x.sets);if(pending){s.current=pending.n;s.timerEnd=0;}else{for(const {x} of members)if(x.logs.filter(l=>l.kind==='Arbeit').length>=x.sets)x.status='done';const nextRound=members.find(({x})=>x.status!=='done');if(nextRound)s.current=nextRound.n;else{const next=advance(s);next.timerEnd=s.timerEnd;return next;}}}return s;}
