import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const repo=fileURLToPath(new URL('../',import.meta.url));
const target=path.resolve(repo,'dist');
if(path.dirname(target)!==path.resolve(repo) || path.basename(target)!=='dist')throw new Error('Unsafe output cleanup');
fs.rmSync(target,{recursive:true,force:true});
