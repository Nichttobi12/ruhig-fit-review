import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {library} from '../app/model.ts';
const data=JSON.parse(readFileSync('app/original-exercise-media-data.json','utf8')) as Record<string,{image:string;thumbnail:string;phases:string[]}>;
function size(file:string){const b=readFileSync('public'+file);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');const kind=b.toString('ascii',12,16);if(kind==='VP8 ')return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];if(kind==='VP8X')return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];if(kind==='VP8L'){const n=b.readUInt32LE(21);return [(n&0x3fff)+1,((n>>>14)&0x3fff)+1]}throw Error('Unsupported WebP header: '+file)}
test('every catalog variant has its own existing original animation and poster',()=>{assert.deepEqual(Object.keys(data).sort(),library.map(e=>e.id).sort());const hashes=new Set<string>();for(const e of library){const m=data[e.id];assert.equal(m.phases.length,3);for(const file of [m.image,m.thumbnail]){assert.ok(file.startsWith('/exercise-media/ruhig-fit/'));assert.ok(existsSync('public'+file),`${e.id}: ${file}`)}hashes.add(createHash('sha256').update(readFileSync('public'+m.image)).digest('hex'));}assert.equal(hashes.size,library.length,'Related variants must not silently reuse one generic animation');});
test('posters stay square and each animation contains exactly three square phases',()=>{for(const [id,m]of Object.entries(data)){assert.deepEqual(size(m.thumbnail),[256,256],id+' poster');const [w,h]=size(m.image);assert.equal(w,h*3,id+' sprite proportions');}});
