import {createWorker} from 'tesseract.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
fs.mkdirSync('.sites-runtime/ocr-tests',{recursive:true});
const w=await createWorker('deu',1,{langPath:path.resolve('public/ocr'),cachePath:path.resolve('.sites-runtime/ocr-tests')});try{const r=await w.recognize('tests/fixtures/plan.png');assert.match(r.data.text,/Latzug/i);assert.match(r.data.text,/Brustpresse/i);assert.match(r.data.text,/8.?12/);console.log('Local OCR fixture recognized both exercise names and repetition range.');}finally{await w.terminate()}
