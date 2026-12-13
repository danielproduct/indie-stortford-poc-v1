import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import nunjucks from 'nunjucks';
import {validateAdvertising,validateFeatures,ADS_TXT} from '../lib/advertising-contract.mjs';
import {safeJson} from '../lib/data-contract.mjs';
const read=name=>JSON.parse(fs.readFileSync('data/'+name+'.json','utf8'));
test('all42 original records and their decisions match the verified engineering source',()=>{
 const original=JSON.parse(execFileSync('git',['show','9a95aa143f4bb688f696e23c37ffdb9bcc915d9c:data/businesses.json'],{encoding:'utf8'}));
 assert.deepEqual(read('businesses'),original);assert.equal(original.length,42);
 for(const file of ['site','analytics','preservation-baseline','locations','profile-slugs'])assert.deepEqual(read(file),JSON.parse(execFileSync('git',['show','9a95aa143f4bb688f696e23c37ffdb9bcc915d9c:data/'+file+'.json'],{encoding:'utf8'})));
});
test('ad serving cannot be enabled by changing a readiness flag or reusing analytics consent',()=>{
 const ad=read('advertising'),site=read('site');validateAdvertising(ad,site);
 for(const patch of [{enabled:true},{siteApproval:'ready'},{consentVerified:true},{publisherId:'ca-pub-0000000000000000'},{homeSlotId:'0000000000'}])assert.throws(()=>validateAdvertising({...ad,...patch},site));
 assert.throws(()=>validateAdvertising(ad,{...site,adsEnabled:true}));assert.throws(()=>validateFeatures({schematicMap:'false'}));
});
test('map flag restores all42 pins without changing any listing markup or directions links',()=>{
 const directory=JSON.parse(fs.readFileSync('src/_data/directory.json','utf8'));
 const template=fs.readFileSync('src/town.njk','utf8').replace(/^---[\s\S]*?---\s*/,'');
 const env=new nunjucks.Environment(new nunjucks.FileSystemLoader('src/_includes'),{autoescape:true});env.addFilter('json',safeJson);env.addFilter('categoryLabel',value=>value);
 const render=enabled=>env.renderString(template,{directory,location:directory.publishedLocations[0],features:{schematicMap:enabled}});
 const off=render(false),on=render(true);assert.doesNotMatch(off,/id="schematic-disclosure"|data-map-business-id/);
 assert.equal([...on.matchAll(/data-map-business-id=/g)].length,42);
 const cards=html=>[...html.matchAll(/<article class="business-card"[\s\S]*?<\/article>/g)].map(match=>match[0]);assert.equal(cards(off).length,42);assert.deepEqual(cards(off),cards(on));
 const directions=html=>[...html.matchAll(/href="([^"]+)"[^>]*>Find on Google Maps/g)].map(match=>match[1]);assert.deepEqual(directions(off),directions(on));assert.ok(directions(off).length>0);
});
test('actual ads.txt is plain seller text and preview remains nonindexable with no ad/CMP resources',()=>{
 assert.equal(fs.readFileSync('dist/ads.txt','utf8').trim(),ADS_TXT);
 for(const rel of fs.readdirSync('dist',{recursive:true}).filter(p=>p.endsWith('.html'))){const html=fs.readFileSync('dist/'+rel,'utf8');assert.match(html,/noindex, nofollow/);assert.doesNotMatch(html,/adsbygoogle\.js|fundingchoicesmessages|doubleclick/);}
 const headers=fs.readFileSync('dist/_headers','utf8');assert.match(headers,/frame-src 'none'/);assert.doesNotMatch(headers,/googlesyndication|fundingchoices|unsafe-inline/);
 assert.match(fs.readFileSync('dist/robots.txt','utf8'),/Disallow: \//);assert.doesNotMatch(fs.readFileSync('dist/sitemap.xml','utf8'),/<loc>/);
 const home=fs.readFileSync('dist/index.html','utf8'),town=fs.readFileSync('dist/bishops-stortford/index.html','utf8');assert.equal([...home.matchAll(/class="advertising-placement"/g)].length,1);assert.doesNotMatch(town,/class="advertising-placement"/);
});
