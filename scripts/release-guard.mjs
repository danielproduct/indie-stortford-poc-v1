import fs from 'node:fs';
import { validateDirectory } from '../lib/data-contract.mjs';
try {
 const directory=JSON.parse(fs.readFileSync(new URL('../src/_data/directory.json',import.meta.url),'utf8'));
 const baseline=JSON.parse(fs.readFileSync(new URL('../data/preservation-baseline.json',import.meta.url),'utf8'));
 validateDirectory(directory,baseline,{release:true});
 if(directory.site.mode!=='release' || !directory.site.operatorApproved)throw new Error('Release configuration and operator/privacy approval are required.');
 console.log('Release data gate passed. Deployment still requires explicit owner approval.');
} catch(error) {console.error('RELEASE BLOCKED: '+error.message);process.exitCode=1;}
