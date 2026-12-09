export const equipmentLabels={machine:'Maschinen',cable:'Kabelzug',dumbbell:'Kurzhanteln',barbell:'Langhantel',bench:'Trainingsbank',rack:'Rack / sichere Ablage',band:'Widerstandsbänder',trx:'Schlingentrainer',egym:'EGYM'} as const;
export type Equipment=keyof typeof equipmentLabels;
export const painLabels={shoulder:'Schulter',elbow:'Ellbogen',wrist:'Handgelenk',back:'Rücken',hip:'Hüfte',knee:'Knie',ankle:'Fuß / Sprunggelenk'} as const;
export type PainRegion=keyof typeof painLabels;
export type PlannerProfile={experience:'new'|'returning'|'regular'|'advanced',goal:'Muskelaufbau'|'Kraft'|'Abnehmen'|'Allgemeine Fitness',days:number,minutes:number,place:'Studio'|'Zuhause'|'Beides',equipment:Equipment[],focus:string[],split:'auto'|'full'|'upperlower'|'ppl',pain:PainRegion[],painLevel:'none'|'mild'|'acute',restrictions:string,bodyWeight?:number,useHistory:boolean};
export type TrainingGuide={version:1,profile:PlannerProfile,createdAt:number,planIds:string[],help:boolean,tourDone:boolean,seenExercises:string[],dismissedSuggestions:string[]};
export const plannerDefaults=():PlannerProfile=>({experience:'new',goal:'Allgemeine Fitness',days:2,minutes:45,place:'Studio',equipment:['machine','cable','dumbbell','bench'],focus:[],split:'auto',pain:[],painLevel:'none',restrictions:'',useHistory:false});
export const plannerScenarios:{id:string,title:string,description:string,profile:PlannerProfile}[]=[
 {id:'home',title:'Anfänger zu Hause',description:'2 Tage · 30 Minuten · Körpergewicht',profile:{...plannerDefaults(),place:'Zuhause',equipment:[],minutes:30}},
 {id:'return',title:'Wiedereinstieg',description:'3 Tage · Studio · ruhig wieder anfangen',profile:{...plannerDefaults(),experience:'returning',days:3,goal:'Muskelaufbau'}},
 {id:'advanced',title:'Fortgeschritten im Studio',description:'4 Tage · Ober- / Unterkörper · bisherige Werte',profile:{...plannerDefaults(),experience:'advanced',days:4,minutes:60,goal:'Muskelaufbau',equipment:['machine','cable','dumbbell','barbell','bench','rack','egym'],split:'upperlower',focus:['Rücken'],useHistory:true}}
];
