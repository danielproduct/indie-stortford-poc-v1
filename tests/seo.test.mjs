import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import nunjucks from 'nunjucks';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {buildDirectory} from '../lib/build-directory.mjs';
import {allocateProfileSlugs,pagePolicy,robotsText} from '../lib/publication-policy.mjs';
import {structuredData} from '../lib/structured-data.mjs';
import {safeJson,validateDirectory} from '../lib/data-contract.mjs';
import {matchesReleaseQueryRule} from '../lib/query-policy.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url)));
const inputs={site:read('data/site.json'),locations:read('data/locations.json'),categories:read('data/categories.json'),records:read('data/businesses.json'),categoryPages:read('data/category-pages.json'),profileSlugs:read('data/profile-slugs.json')};
const directory=buildDirectory(inputs);
function releaseFixture() {
 const fixture=structuredClone(inputs);fixture.site={...fixture.site,mode:'release',operatorApproved:true};
 fixture.locations[0].publicationApprovedAt='2026-11-27';
 for(const row of fixture.records)if([41,42].includes(row.id)){row.publicationStatus='published';row.publicationApprovedAt='2026-11-27';row.lastReviewedAt='2026-11-27';}else row.candidateIncluded=false;
 fixture.categoryPages[1]={...fixture.categoryPages[1],publicationStatus:'published',publicationApprovedAt:'2026-11-27',meaningfulContentApproved:true,title:'Barber appointments in Bishop’s Stortford',description:'An editorially approved single-business appointment guide fixture.',editorialContext:'FIXTURE ONLY: the selection contains one recorded barber with a booking link; it does not compare multiple barbers.',businessIds:[41]};
 return fixture;
}
test('real review decisions, all42 records and empty sitemap are preserved',()=>{
 assert.equal(directory.businesses.length,42);assert.equal(directory.sitemap.length,0);assert.equal(directory.categoryCollections.length,0);
 assert.equal(inputs.site.operatorApproved,false);assert.equal(inputs.site.mode,'review');
 for(const row of inputs.records){assert.equal(row.publicationStatus,'review');assert.equal(row.lastReviewedAt,null);assert.equal(row.publicationApprovedAt,null);}
 assert.equal(directory.pages.every(p=>!p.indexable && p.robots==='noindex, nofollow'),true);
 assert.equal(robotsText(inputs.site).includes('Sitemap:'),false);
});
test('release fixtures publish only explicitly approved selections and supported facts',()=>{
 const release=buildDirectory(releaseFixture());
 assert.doesNotThrow(()=>validateDirectory(release,read('data/preservation-baseline.json'),{release:true}));
 assert.deepEqual(release.businesses.map(b=>b.id),[41,42]);assert.equal(release.categoryCollections.length,1);
 assert.ok(release.sitemap.some(p=>p.path==='/business/fin-and-fur/'));
 assert.ok(release.sitemap.some(p=>p.path==='/bishops-stortford/barbers/'));
 assert.ok(release.sitemap.every(p=>p.indexable && p.canonical===release.site.baseUrl+p.path && !/[?#]/.test(p.path) && !['/privacy/','/contact/','/404.html'].includes(p.path)));
 const fin=release.profiles.find(b=>b.id===42),gent=release.profiles.find(b=>b.id===41);
 assert.equal(fin.entity['@type'],'PetStore');assert.equal(fin.entity.address.streetAddress,fin.address);assert.equal(gent.entity,null);
 assert.equal(fin.entity.sameAs[0],fin.websiteUrl);
 for(const key of ['aggregateRating','review','openingHours','geo','verifiedIndependent','foundingDate','telephone'])assert.equal(key in fin.entity,false);
 assert.match(release.robotsText,/Sitemap: https:\/\/discoverindependents.co.uk\/sitemap.xml/);
 assert.match(release.robotsText,/User-agent: GPTBot\nDisallow: \//);assert.doesNotMatch(release.robotsText,/Disallow:.*\?/);
 assert.equal(directory.profiles.every(b=>b.entity===null),true);
});
test('category editorial gate rejects absent context, unpublished selection, unsupported members and draft towns',()=>{
 for(const mutate of [f=>f.categoryPages[1].editorialContext='',f=>f.categoryPages[1].meaningfulContentApproved=false,f=>f.categoryPages[1].businessIds=[8],f=>f.categoryPages[1].businessIds=[999],f=>f.categoryPages[1].locationId='harlow',f=>f.records[40].lastReviewedAt=null,f=>f.records[40].publicationStatus='review',f=>f.site.operatorApproved=false]){
  const fixture=releaseFixture();mutate(fixture);assert.equal(buildDirectory(fixture).categoryCollections.length,0);
 }
});
test('national slug reservations survive later collisions and natural suffix collisions',()=>{
 const original=[{id:1,slug:'same',locationId:'one'}];
 const first=allocateProfileSlugs(original);
 const all=[...original,{id:2,slug:'same',locationId:'two'},{id:3,slug:'same-two',locationId:'two'},{id:4,slug:'same',locationId:'two'}];
 const allocated=allocateProfileSlugs(all,first);assert.equal(allocated[1],'same');assert.equal(new Set(Object.values(allocated)).size,4);
 assert.deepEqual(allocateProfileSlugs([...all,{id:5,slug:'same',locationId:'three'}],allocated)[1],first[1]);
 assert.throws(()=>allocateProfileSlugs(all,{1:'same',2:'same'}));
 const fixture=structuredClone(inputs);delete fixture.profileSlugs[42];assert.throws(()=>buildDirectory(fixture),/Persist/);
});
test('redirect manifest preserves old links with permanent aliases and no duplicate output',()=>{
 assert.equal(directory.redirects.length,2);
 const manifest=fs.readFileSync(new URL('../dist/_redirects',import.meta.url),'utf8');
 const rules=manifest.trim().split(/\r?\n/).map(line=>line.trim().split(/\s+/));
 assert.equal(rules.length,6);
 for(const alias of directory.redirects)for(const from of [alias.from,alias.from.slice(0,-1),alias.from+'index.html'])assert.deepEqual(rules.find(rule=>rule[0]===from),[from,alias.to,'301']);
 for(const row of directory.profiles){assert.equal(row.profileUrl,'/business/'+row.slug+'/');assert.ok(manifest.includes(row.locationUrl+'businesses/'+row.slug+'/ '+row.profileUrl+' 301'));assert.equal(fs.existsSync(new URL('../dist'+row.locationUrl+'businesses/'+row.slug+'/index.html',import.meta.url)),false);}
});
test('category fixture renders crawlable facts, internal links and matching collection schema',()=>{
 const release=buildDirectory(releaseFixture()),categoryPage=release.categoryCollections[0];
 const env=new nunjucks.Environment(null,{autoescape:true});
 const template=fs.readFileSync(new URL('../src/category.njk',import.meta.url),'utf8').replace(/^---[\s\S]*?---\s*/,'');
 const html=env.renderString(template,{categoryPage,directory:release});
 assert.ok(html.includes('/business/the-gents-barber-club/'));assert.ok(html.includes(categoryPage.editorialContext));assert.equal((html.match(/<h1>/g)||[]).length,1);assert.equal(html.includes('Hair by Elements'),false);
 const graph=structuredData({directory:release,categoryPage,page:{url:categoryPage.path},title:categoryPage.title,description:categoryPage.description})['@graph'];
 const list=graph.find(g=>g['@type']==='ItemList');assert.equal(list.numberOfItems,1);assert.equal(list.itemListElement[0].name,categoryPage.businesses[0].name);assert.ok(graph.some(g=>g['@type']==='CollectionPage'));
});
test('canonical/error policy and static metadata contain one escaped output',()=>{
 assert.equal(pagePolicy(inputs.site,{path:'/404.html',kind:'error'}).canonical,null);
 for(const row of directory.profiles){const html=fs.readFileSync(new URL('../dist'+row.profileUrl+'index.html',import.meta.url),'utf8');assert.doesNotMatch(html,/&amp;(?:amp;|#39;)/);assert.equal((html.match(/<h1[ >]/g)||[]).length,1);assert.ok(html.includes('property="og:image"'));const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);assert.ok(graph['@graph'].some(g=>g['@type']==='WebPage'));}
});
test('release-only edge contract matches exact canonical town query only; never pretends hosted state',()=>{
 for(const tail of ['?q=coffee','?category=food-drink','?q=x&category=shopping','?utm_source=x','?arbitrary=x'])assert.equal(matchesReleaseQueryRule(inputs.site.baseUrl+'/bishops-stortford/'+tail),true);
 for(const tail of ['/bishops-stortford/','/bishops-stortford/?','/assets/site.css?v=1','/assets/social-card.png?v=1','/sitemap.xml?x=1','/business/fin-and-fur/?q=1','/harlow/?q=1'])assert.equal(matchesReleaseQueryRule(inputs.site.baseUrl+tail),false);
 assert.equal(matchesReleaseQueryRule('https://www.discoverindependents.co.uk/bishops-stortford/?q=x'),false);
 const rule=read('docs/deployment/query-noindex-rule.json');assert.equal(rule.enabled,false);assert.match(rule.status,/NOT VERIFIED/);assert.equal(rule.action_parameters.headers['X-Robots-Tag'].value,'noindex');
});

test('configured release validation rejects empty launch and every selected record excluded by policy',()=>{
 const baseline=read('data/preservation-baseline.json');
 const cases=[
  ['all records excluded',f=>{for(const row of f.records)row.candidateIncluded=false;}],
  ['selected but unsupported',f=>{f.records[0].candidateIncluded=true;f.records[0].publicationStatus='published';f.records[0].publicationApprovedAt='2026-11-27';f.records[0].lastReviewedAt='2026-11-27';}],
  ['selected missing check date',f=>{f.records[40].lastReviewedAt=null;}],
  ['town not approved',f=>{f.locations[0].publicationApprovedAt=null;}],
  ['town draft',f=>{f.locations[0].status='draft';}],
  ['launch location not configured',f=>{f.locations=f.locations.filter(loc=>loc.id!=='bishops-stortford');f.categoryPages=[];}],
  ['launch location not allowed',f=>{f.site.allowedLocationIds=[];}],
  ['original independent repro',f=>{for(const row of f.records){row.candidateIncluded=true;row.publicationStatus='published';row.publicationApprovedAt='2026-11-27';row.lastReviewedAt=null;}f.locations[0].publicationApprovedAt=null;}]
 ];
 for(const [name,mutate] of cases){
  const input=releaseFixture();mutate(input);const derived=buildDirectory(input);
  assert.throws(()=>validateDirectory(derived,baseline),/Release requires approved|Selected release record/,name+' must fail normal configured-mode validation');
  assert.throws(()=>validateDirectory(derived,baseline,{release:true}),/Release requires approved|Selected release record/,name+' must fail explicit release gate');
 }
 assert.doesNotThrow(()=>validateDirectory(buildDirectory(releaseFixture()),baseline));
});
test('normal data preparation and validation scripts reject invalid release without a separate release command',()=>{
 const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'di-release-gate-'));
 try {
  for(const folder of ['lib','scripts','data'])fs.cpSync(new URL('../'+folder,import.meta.url),path.join(temporary,folder),{recursive:true});
  fs.mkdirSync(path.join(temporary,'src/_data'),{recursive:true});
  const input=releaseFixture();for(const row of input.records)row.candidateIncluded=false;
  const names={site:'site',locations:'locations',records:'businesses',categories:'categories',categoryPages:'category-pages',profileSlugs:'profile-slugs'};
  for(const [key,name] of Object.entries(names))fs.writeFileSync(path.join(temporary,'data',name+'.json'),JSON.stringify(input[key]));
  fs.writeFileSync(path.join(temporary,'src/_data/directory.json'),JSON.stringify(buildDirectory(input)));
  for(const script of ['scripts/prepare-data.mjs','scripts/validate.mjs']) {
   const run=spawnSync(process.execPath,[script],{cwd:temporary,encoding:'utf8'});
   assert.notEqual(run.status,0,script);assert.match(run.stderr,/Release requires approved/,script);
  }
 }finally{
  const resolved=path.resolve(temporary);
  if(path.dirname(resolved)!==path.resolve(os.tmpdir()) || !path.basename(resolved).startsWith('di-release-gate-'))throw new Error('Unsafe test cleanup');
  fs.rmSync(resolved,{recursive:true,force:true});
 }
});
