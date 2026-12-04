import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {releaseFixture} from '../tests/fixtures/release.mjs';
import {validateDirectory} from '../lib/data-contract.mjs';
import {buildDirectory} from '../lib/build-directory.mjs';
const repo=fileURLToPath(new URL('../',import.meta.url));
const evidence=path.join(repo,'.qa/seo-build-2026-12-03/harold');fs.mkdirSync(evidence,{recursive:true});
for(const variant of ['release-fixture','hostile-fixture']) {
 const target=path.join(evidence,variant);fs.mkdirSync(target,{recursive:true});
 for(const folder of ['src','lib','data'])fs.cpSync(path.join(repo,folder),path.join(target,folder),{recursive:true});
 for(const file of ['package.json','eleventy.config.js'])fs.copyFileSync(path.join(repo,file),path.join(target,file));
 const output=path.resolve(target,'dist');
 if(path.dirname(output)!==path.resolve(target))throw new Error('Unsafe fixture output cleanup');
 fs.rmSync(output,{recursive:true,force:true});
 const inputs=releaseFixture();
 if(variant==='hostile-fixture'){
  inputs.records.find(row=>row.id===42).name='Fin & Fur <script>window.__unexpected=1</script>';
  inputs.records.find(row=>row.id===42).description='A & B \"quoted\" </script><script>window.__unexpected=2</script> café.';
 }
 const fixture=buildDirectory(inputs);
 validateDirectory(fixture,JSON.parse(fs.readFileSync(path.join(repo,'data/preservation-baseline.json'))),{release:true});
 fs.writeFileSync(path.join(target,'src/_data/directory.json'),JSON.stringify(fixture,null,2));
 fs.writeFileSync(path.join(target,'data/site.json'),JSON.stringify(inputs.site));
 const run=spawnSync(process.execPath,[path.join(repo,'node_modules/@11ty/eleventy/cmd.cjs')],{cwd:target,encoding:'utf8'});
 fs.writeFileSync(path.join(evidence,variant+'-build.log'),run.stdout+run.stderr);
 if(run.status!==0)throw new Error(variant+' build failed: '+run.stderr);
 console.log('Built isolated '+variant+' with '+fixture.businesses.length+' visible records and '+fixture.categoryCollections.length+' category; '+fixture.sitemap.length+' indexable routes.');
}
