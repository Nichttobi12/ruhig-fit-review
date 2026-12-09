import {Localized} from './i18n/language';
import {muscleNames,type MuscleKey} from './session-muscles';
// Independent SVG regions keep both silhouettes crisp at any screen width.
const front:Partial<Record<MuscleKey,string[]>>={
 chest:['M57 64Q65 58 77 65L77 87Q65 91 55 82Z','M83 65Q95 58 103 64L105 82Q95 91 83 87Z'],
 shoulders:['M53 58Q43 61 39 76L49 81L58 66Z','M107 58Q117 61 121 76L111 81L102 66Z'],
 biceps:['M39 79L49 84L45 108L34 106Z','M121 79L111 84L115 108L126 106Z'],
 forearms:['M33 110L44 112L37 138L26 141Z','M127 110L116 112L123 138L134 141Z'],
 abs:['M66 94L77 93L77 106L65 106Z','M83 93L94 94L95 106L83 106Z','M65 110L77 110L77 122L66 122Z','M83 110L95 110L94 122L83 122Z','M67 126L77 126L77 140L72 144Z','M83 126L93 126L88 144L83 140Z','M54 91L61 98L61 125L68 144L60 137Z','M106 91L99 98L99 125L92 144L100 137Z'],
 quads:['M58 150Q66 147 73 155L74 196L67 211L58 203L53 174Z','M102 150Q94 147 87 155L86 196L93 211L102 203L107 174Z'],
 adductors:['M75 153L79 157L79 180L76 197Z','M85 153L81 157L81 180L84 197Z'],
 abductors:['M55 142L62 146L54 171L50 157Z','M105 142L98 146L106 171L110 157Z'],
 hipFlexors:['M63 142L76 147L75 154L62 149Z','M97 142L84 147L85 154L98 149Z'],
 shins:['M59 218L67 218L63 254L57 260Z','M101 218L93 218L97 254L103 260Z']
};
const back:Partial<Record<MuscleKey,string[]>>={
 traps:['M72 49L80 51L88 49L99 62L82 79L78 79L61 62Z'],
 rearShoulders:['M54 58Q43 61 39 76L49 81L61 65Z','M106 58Q117 61 121 76L111 81L99 65Z'],
 back:['M61 68L76 82L76 105L58 91Z','M99 68L84 82L84 105L102 91Z'],
 lats:['M54 84L59 95L75 110L73 132L61 139Z','M106 84L101 95L85 110L87 132L99 139Z'],
 lowerBack:['M77 107L80 101L83 107L86 137L80 144L74 137Z'],
 triceps:['M39 80L50 84L45 110L34 107Z','M121 80L110 84L115 110L126 107Z'],
 forearms:front.forearms,
 glutes:['M60 143Q69 139 78 146L78 167Q67 176 54 164Z','M100 143Q91 139 82 146L82 167Q93 176 106 164Z'],
 hamstrings:['M55 170L76 173L74 203L68 214L58 206Z','M105 170L84 173L86 203L92 214L102 206Z'],
 calves:['M58 218L72 219L69 239L61 250L56 240Z','M102 218L88 219L91 239L99 250L104 240Z'],
 abductors:['M54 143L59 142L53 165L50 157Z','M106 143L101 142L107 165L110 157Z']
};
const outline='M69 45Q60 39 62 23Q62 8 80 8Q98 8 98 23Q100 39 91 45L91 51L108 58Q119 62 124 79L129 108L140 141L137 151L131 149L128 138L118 113L110 92L105 121L110 149L107 175L106 211L103 249L104 268L111 274L109 279L91 279L88 271L88 247L83 217L80 181L77 217L72 247L72 271L69 279L51 279L49 274L56 268L57 249L54 211L53 175L50 149L55 121L50 92L42 113L32 138L29 149L23 151L20 141L31 108L36 79Q41 62 52 58L69 51Z';
export function MuscleBody({primary,secondary}:{primary:MuscleKey[];secondary:MuscleKey[]}){
 const role=(key:MuscleKey)=>primary.includes(key)?'primary':secondary.includes(key)?'secondary':'idle';
 return <Localized><div className="muscle-body-pair">{[front,back].map((zones,n)=><Localized><figure key={n}><svg viewBox="0 0 160 288" role="img" aria-label={n?'Muskelübersicht Rückseite':'Muskelübersicht Vorderseite'}><path d={outline} className="body-silhouette"/>{Object.entries(zones).map(([key,paths])=><g key={key} className={'body-muscle is-'+role(key as MuscleKey)}><title>{muscleNames[key as MuscleKey]+': '+(role(key as MuscleKey)==='primary'?'Hauptmuskel':role(key as MuscleKey)==='secondary'?'mitarbeitend':'nicht zugeordnet')}</title>{paths!.map((d,index)=><path key={index} d={d}/>)}</g>)}</svg><figcaption>{n?'Rückseite':'Vorderseite'}</figcaption></figure></Localized>)}</div></Localized>;
}
