import data from './original-exercise-media-data.json';
export type OriginalExerciseMedia={image:string;thumbnail:string;phases:readonly[string,string,string]};
/** Reviewed assets use exact catalog IDs; related variants are never substituted. */
export const originalExerciseMedia:Record<string,OriginalExerciseMedia>=Object.fromEntries(Object.entries(data).map(([id,m])=>[id,{...m,phases:[m.phases[0],m.phases[1],m.phases[2]] as const}]));
