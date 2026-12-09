import type {Exercise,Session} from './model.ts';
import {exerciseIconSpec} from './exercise-icon-spec.ts';
export const muscleNames={chest:'Brust',lats:'Latissimus',back:'Oberer Rücken',lowerBack:'Unterer Rücken',shoulders:'Schultern',rearShoulders:'Hintere Schultern',traps:'Nacken',biceps:'Bizeps',triceps:'Trizeps',forearms:'Unterarme',abs:'Bauch',quads:'Quadrizeps',hamstrings:'Beinbeuger',glutes:'Gesäß',abductors:'Abduktoren',adductors:'Adduktoren',calves:'Waden',shins:'Schienbein',hipFlexors:'Hüftbeuger'} as const;
export type MuscleKey=keyof typeof muscleNames;
const primaryByName:Record<string,MuscleKey[]>={Brust:['chest'],Latissimus:['lats'],Rücken:['back','lats'],Quadrizeps:['quads'],Beinbeuger:['hamstrings'],Gesäß:['glutes'],Schultern:['shoulders'],Bizeps:['biceps'],Trizeps:['triceps'],'Unterer Rücken':['lowerBack'],'Hintere Schulter':['rearShoulders'],Nacken:['traps'],Unterarme:['forearms'],Bauch:['abs'],Abduktoren:['abductors'],Adduktoren:['adductors'],Waden:['calves'],Schienbein:['shins'],Hüftbeuger:['hipFlexors']};
/** Schematic exercise-role mapping, not a measurement of recruitment or intensity. */
export function exerciseMuscles(e:Exercise):{primary:MuscleKey[];secondary:MuscleKey[]}{
 const family=exerciseIconSpec(e).family,primary=[...(primaryByName[e.muscle]||[])];
 const add=(...keys:MuscleKey[])=>primary.push(...keys);
 if(['squat','lunge','legpress','wallsit'].includes(family))add('quads','glutes');
 if(['deadlift','swing'].includes(family))add('hamstrings','glutes');
 if(['hipthrust','kickback'].includes(family))add('glutes');
 const support:Record<string,MuscleKey[]>={squat:['abs','lowerBack','adductors'],lunge:['hamstrings','abs','abductors'],legpress:['adductors'],wallsit:['calves'],press:['triceps','shoulders'],pushup:['triceps','shoulders','abs'],dip:['shoulders','triceps','chest'],overhead:['triceps','traps'],pulldown:['biceps','forearms','back'],pullup:['biceps','forearms','back'],row:['biceps','rearShoulders','forearms'],reversefly:['back'],fly:['shoulders'],pullover:['triceps','chest'],deadlift:['lowerBack','abs','forearms'],swing:['abs','lowerBack','shoulders'],hipthrust:['hamstrings','abs'],kickback:['hamstrings'],backextension:['glutes','hamstrings'],curl:['forearms'],triceps:[],calf:[],legcurl:['calves'],plank:['shoulders','glutes'],legraise:['hipFlexors'],crunch:[],twist:['hipFlexors'],carry:['forearms','traps','abs'],abduction:['glutes'],adduction:[],'lateral-raise':['traps']};
 const secondary=[...(support[family]||[])];
 if(e.pattern==='Rumpf stabilisieren'&&family!=='plank')secondary.push('abs');
 const unique=[...new Set(primary)];
 return {primary:unique,secondary:[...new Set(secondary)].filter(k=>!unique.includes(k))};
}
export function sessionMuscles(session:Session,exercises:Exercise[]){
 const primary=new Set<MuscleKey>(),secondary=new Set<MuscleKey>();let unmapped=0;
 for(const item of session.items){if(!item.logs.some(l=>l.kind==='Arbeit'||l.kind==='Dropsatz'))continue;const e=exercises.find(e=>e.id===item.exerciseId);if(!e){unmapped++;continue;}const muscles=exerciseMuscles(e);if(!muscles.primary.length){unmapped++;continue;}muscles.primary.forEach(k=>primary.add(k));muscles.secondary.forEach(k=>secondary.add(k));}
 return {primary:[...primary],secondary:[...secondary].filter(k=>!primary.has(k)),unmapped};
}
