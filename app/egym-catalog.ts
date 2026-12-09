import type {Exercise} from './model';
// Manufacturer machine families, including legacy M8/M16. Never renumber IDs.
// Source: https://knowledge.egym.com/en/manuals-and-compliance-documentation/facility-preparation-guide/define-machine-locations/machine-weights-and-dimensions
const machines:[number,string,string,string,string,string][]=[
 [1,'Beinstrecker sitzend','Quadrizeps','Knie strecken','Leg Extension','Kniegelenk auf Höhe der Geräteachse einstellen. Unterschenkel kontrolliert strecken und zurückführen.'],
 [2,'Bauchpresse sitzend','Bauch','Rumpf beugen','Abdominal Crunch','Becken stabil halten. Den Rumpf kontrolliert einrollen und langsam zurückführen.'],
 [3,'Rückenstrecker sitzend','Unterer Rücken','Hüftstreckung','Back Extension','Becken an der Auflage halten. Den Oberkörper kontrolliert aufrichten, ohne ins Hohlkreuz zu drücken.'],
 [4,'Beinbeuger sitzend','Beinbeuger','Knie beugen','Leg Curl','Kniegelenk auf Geräteachse einstellen. Oberschenkel fixieren und Unterschenkel kontrolliert beugen.'],
 [5,'Brustpresse sitzend','Brust','Horizontal drücken','Chest Press','Griffe auf Brusthöhe einstellen. Schultern stabil halten und kontrolliert drücken.'],
 [6,'Rudern sitzend','Rücken','Horizontal ziehen','Seated Row','Brust an der Auflage halten. Ellbogen kontrolliert nach hinten ziehen und langsam zurückführen.'],
 [7,'Latzug sitzend','Latissimus','Vertikal ziehen','Lat Pulldown','Oberschenkel fixieren. Griffe zur oberen Brust ziehen, ohne mit dem Rumpf zu schwingen.'],
 [8,'Gluteus / Bein nach hinten strecken','Gesäß','Hüftstreckung','Gluteus','Becken stabil halten. Ein Bein kontrolliert nach hinten führen. Links und rechts getrennt erfassen.'],
 [9,'Beinpresse','Quadrizeps','Kniebeuge','Leg Press','Rücken an der Lehne halten. Knie in Richtung der Zehen führen und nicht hart durchdrücken.'],
 [10,'Abduktion sitzend','Abduktoren','Hüfte abspreizen','Abductor','Becken an der Lehne halten und Beine kontrolliert öffnen und zurückführen.'],
 [11,'Adduktion sitzend','Adduktoren','Hüfte heranführen','Adductor','Becken stabil halten und Beine kontrolliert zusammenführen und öffnen.'],
 [12,'Rumpfdrehen sitzend','Bauch','Rumpf drehen','Rotary Torso','Becken fixieren und den Rumpf im eingestellten Bewegungsumfang kontrolliert drehen. Seiten getrennt erfassen.'],
 [13,'Butterfly / Pec Deck sitzend','Brust','Brust zusammenführen','Butterfly','Sitz und Armauflagen passend einstellen. Arme kontrolliert zusammenführen und öffnen.'],
 [14,'Reverse Butterfly sitzend','Hintere Schulter','Horizontal ziehen','Butterfly Reverse','Brust an der Auflage halten. Arme kontrolliert nach hinten öffnen, ohne die Schultern hochzuziehen.'],
 [15,'Bizeps-Curl sitzend','Bizeps','Ellbogen beugen','Biceps Curl','Oberarme an den Auflagen halten. Ellbogen ohne Schwung beugen und langsam strecken.'],
 [16,'Wadenheben / Wadenpresse','Waden','Fuß strecken','Calf Press','Vorfüße stabil aufsetzen. Fersen kontrolliert anheben und senken, ohne zu federn.'],
 [17,'Schulterpresse sitzend','Schultern','Vertikal drücken','Shoulder Press','Griffe auf Schulterhöhe einstellen. Mit stabilem Rumpf kontrolliert nach oben drücken.'],
 [18,'Trizepsdrücken sitzend','Trizeps','Ellbogen strecken','Triceps Press','Oberarme stabil an den Auflagen halten. Ellbogen kontrolliert strecken und zurückführen.'],
 [19,'Hip Thrust','Gesäß','Hüftstreckung','Hip Thrust','Beckenauflage passend einstellen. Hüfte kontrolliert strecken und absenken, ohne ins Hohlkreuz auszuweichen.'],
 [20,'Kniebeuge','Quadrizeps','Kniebeuge','Squat','Unter den Auflagen stabil stehen. Kontrolliert beugen und gleichmäßig aufrichten.']
];
export const egymExercises:Exercise[]=machines.map(([model,name,muscle,pattern,english,guide])=>({id:`egym-m${model}`,name:`${name} · EGYM`,muscle,pattern,equipment:'EGYM',type:'Kraft',aliases:[english,`EGYM ${english}`,`E Gym ${english}`,`E-Gym ${name}`,`M${model}`,`elektronisch ${name}`],guide:`${guide} Bewegungsumfang und Geräteeinstellung am Display prüfen. Trainingsmodus und tatsächlich angezeigte Werte in der App erfassen.`}));
export const isEgym=(id:string)=>/^egym-m(?:[1-9]|1\d|20)$/.test(id);
export const egymMachine=(id:string)=>isEgym(id)?`EGYM ${id.slice(5).toUpperCase()}`:'';
