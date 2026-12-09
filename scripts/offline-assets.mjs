import fs from 'node:fs';
import path from 'node:path';
const root='dist/client',assets=[];
function scan(dir){for(const x of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,x.name);if(x.isDirectory())scan(p);else if(/\.(js|css)$/.test(x.name))assets.push('/'+path.relative(root,p).split(path.sep).join('/'));}}
scan(path.join(root,'_next'));
fs.writeFileSync(path.join(root,'precache.json'),JSON.stringify({assets}));
console.log(`Offline asset list: ${assets.length} files`);
