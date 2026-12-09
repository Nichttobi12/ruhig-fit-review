import {Localized} from './i18n/language';
import type {HomeExercise} from './home-catalog';
import {OriginalExerciseDemo} from './original-exercise-demo';
/** Exercise-specific photographic sequences. These are generated illustrations, not filmed instruction. */
export function HomeIllustration({exercise,compact=false}:{exercise:HomeExercise,compact?:boolean}){
 const thumbnail=`/exercise-media/home/${exercise.id}-thumb.webp`,image=`/exercise-media/home/${exercise.id}-three-phases.webp`;
 if(compact)return <Localized><img className="home-photo-thumb" src={thumbnail} alt="" aria-hidden="true" width={96} height={96} loading="lazy" decoding="async"/></Localized>;
 return <Localized><div className="home-visual"><OriginalExerciseDemo exerciseId={'home-'+exercise.id} name={exercise.name} customMedia={{image,thumbnail,phases:['Ausgangsposition','Bewegung','Weitere Position']}} fallback={<img src={thumbnail} alt={exercise.name} width={360} height={360}/>}/></div></Localized>;
}
