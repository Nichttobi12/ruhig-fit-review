import type {TrendPoint} from './analytics.ts';
export const defaultStatisticsPeriod='all';
/** Prefer a series with visible data, then the latest workout. Explicit selections remain stable. */
export function statisticsVariants<T extends {points:TrendPoint[]}>(series:T[],after=0):T[]{return [...series].sort((a,b)=>Number(b.points.some(p=>p.time>=after))-Number(a.points.some(p=>p.time>=after))||Math.max(0,...b.points.map(p=>p.time))-Math.max(0,...a.points.map(p=>p.time)));}
export const formatTrainingNumber=(n:number)=>n.toLocaleString('de-DE',{maximumFractionDigits:2});
export type StatisticsPeriod='all'|'7'|'30'|'90';
export const statisticsPeriod=(data:{statisticsPeriod?:StatisticsPeriod})=>data.statisticsPeriod??defaultStatisticsPeriod;
export function statisticsMuscleGroup(muscle:string){
 if(/rücken|latissimus|trapez/i.test(muscle))return 'Rücken';
 if(/quadrizeps|beinbeuger|waden|adduktoren|abduktoren|hüftbeuger|tibialis/i.test(muscle))return 'Beine';
 if(/bauch|rumpf/i.test(muscle))return 'Bauch & Rumpf';
 return muscle||'Sonstige';
}
export function statisticsExerciseGroups<E extends {id:string,name:string,muscle:string}>(exercises:E[],series:{exerciseId:string,points:TrendPoint[]}[],after=0){
 const groups=new Map<string,{name:string,exercises:{exercise:E,trainings:number,last:number}[]}>();
 for(const exercise of exercises){const points=series.filter(s=>s.exerciseId===exercise.id).flatMap(s=>s.points).filter(p=>p.time>=after);if(!points.length)continue;const name=statisticsMuscleGroup(exercise.muscle),group=groups.get(name)||{name,exercises:[]};group.exercises.push({exercise,trainings:new Set(points.map(p=>p.id)).size,last:Math.max(...points.map(p=>p.time))});groups.set(name,group);}
 return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'de')).map(g=>({...g,exercises:g.exercises.sort((a,b)=>b.last-a.last||a.exercise.name.localeCompare(b.exercise.name,'de'))}));
}
