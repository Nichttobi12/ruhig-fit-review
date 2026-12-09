import test from 'node:test';import assert from 'node:assert/strict';
import {translate} from '../app/i18n/translate.ts';
import {homeCatalog} from '../app/home-catalog.ts';
import {library} from '../app/model.ts';
test('German remains the original language and English changes only display text',()=>{
 const source='Freies Training starten';assert.equal(translate(source,'de'),source);assert.equal(translate(source,'en'),'Start a free workout');
 assert.equal(translate('Tobias_123','en'),'Tobias_123');assert.equal(translate('https://ruhigfit.hellbyte.de','en'),'https://ruhigfit.hellbyte.de');
 assert.equal(translate('3 Übungen · 15 Minuten','en'),'3 exercises · 15 minutes');
});
test('Every home exercise has translated names, purposes and full guidance',()=>{
 for(const e of homeCatalog)for(const text of [e.name,e.purpose,...e.guide]){const result=translate(text,'en');assert.notEqual(result,text,`${e.id}: ${text}`);assert.ok(!/[äöüßÄÖÜ]/.test(result),result);}
});
test('All exercise instructions have translated sentences without changing exercise identities',()=>{
 for(const e of library)for(const line of e.guide.split(/(?<=[.!?])\s+/)){assert.notEqual(translate(line,'en'),line,`${e.id}: ${line}`);}
 assert.equal(library.find(e=>e.id==='squat')!.name,'Kniebeuge');
});
