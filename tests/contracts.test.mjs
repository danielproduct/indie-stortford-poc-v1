import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {normalizeSearch,parseState,stateToSearch,filterBusinesses,isPostcodeQuery} from '../lib/discovery.mjs';
import {validateDirectory,safeHttps,safeJson} from '../lib/data-contract.mjs';
const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url),'utf8'));
const directory=read('../src/_data/directory.json'),baseline=read('../data/preservation-baseline.json');
test('actual checked-out source matches the pinned 42-record blob',()=>{
 const source=Buffer.from(fs.readFileSync(new URL('../index.html',import.meta.url),'utf8').replace(/\r\n/g,'\n'));
 const hash=crypto.createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex');
 assert.equal(hash,'a38081a20b0e608c3710b187921ab83e43df7a1b');
});
test('every original listing field survives unchanged',()=>{
 assert.equal(directory.businesses.length,42);
 for(const row of directory.businesses)assert.deepEqual(row.legacy,baseline.businesses.find(b=>b.id===row.id));
 assert.deepEqual(directory.profiles.map(b=>b.id),[41,42]);
 assert.equal(directory.businesses.find(b=>b.id===41).bookingUrl,baseline.businesses.find(b=>b.id===41).bookingUrl);
 assert.equal(directory.businesses.find(b=>b.id===42).address,baseline.businesses.find(b=>b.id===42).address);
 assert.ok(directory.records.every(b=>b.latitude===null && b.longitude===null && !b.reverifiedForCandidate));
});
test('local/group/hybrid, regional and evidence filter distinctions are explicit',()=>{
 assert.equal(filterBusinesses(directory.clientIndex,parseState('')).results.length,42);
 assert.equal(filterBusinesses(directory.clientIndex,parseState('?independence=local')).results.length,36);
 assert.equal(filterBusinesses(directory.clientIndex,parseState('?independence=regional-included')).results.length,41);
 assert.deepEqual(filterBusinesses(directory.clientIndex,parseState('?verification=supported')).results.map(b=>b.id).sort((a,b)=>a-b),[41,42]);
 assert.equal(filterBusinesses(directory.clientIndex,parseState('?category=health-wellbeing')).results.length,1);
});
test('matching normalizes accents/punctuation and ranks names before descriptions',()=>{
 assert.equal(normalizeSearch('Caffè & Bishop’s'),'caffe and bishops');
 assert.equal(filterBusinesses(directory.clientIndex,parseState('?q=coffee+lab')).results[0].id,3);
 assert.equal(filterBusinesses(directory.clientIndex,parseState('?q=cafe+mocha')).results[0].id,4);
 assert.equal(filterBusinesses(directory.clientIndex,parseState('?q=fin+and+fur')).results[0].id,42);
 assert.equal(filterBusinesses(directory.clientIndex,parseState('?q=coffee+bishops+stortford')).results.some(b=>b.id===3),true);
 assert.equal(filterBusinesses(directory.clientIndex,parseState('?q=unmatchedzzzzz')).results.length,0);
});
test('URL state restores filters and rejects unsupported state safely',()=>{
 const state=parseState('?q=Caff%C3%A8&category=food-drink&independence=local&verification=supported&utm_source=ignored');
 const round=parseState(stateToSearch(state));assert.deepEqual(round,state);
 assert.equal(stateToSearch(parseState('')),'');
 const bad=parseState('?category=not-real&verification=fake&location=harlow&q='+encodeURIComponent('x'.repeat(140)));
 assert.equal(bad.category,'all');assert.equal(bad.verification,'all');assert.equal(bad.q.length,120);assert.equal(bad.issues.length,4);
 assert.equal(stateToSearch(bad).includes('utm_source'),false);
});
test('postcode input never pretends to geocode; numbered names stay searchable',()=>{
 for(const q of ['CM23','cm23 5rg'])assert.equal(isPostcodeQuery(q),true);
 assert.equal(isPostcodeQuery('No. 14'),false);assert.equal(isPostcodeQuery('Eat 17'),false);
 const result=filterBusinesses(directory.clientIndex,parseState('?q=CM23+5RG'));assert.equal(result.postcode,true);assert.equal(result.results.length,0);
});
test('unsafe links and embedded-script delimiters cannot become executable markup',()=>{
 for(const value of ['javascript:alert(1)','http://unsafe.example','data:text/html,x','https://user:pass@example.com'])assert.throws(()=>safeHttps(value));
 const value='</script><script>alert(1)</script>\u2028';
 const serialized=safeJson({value});assert.equal(serialized.includes('<'),false);assert.equal(JSON.parse(serialized).value,value);
});
test('validation detects source loss, duplicates, unsafe URLs and false evidence promotion',()=>{
 for(const mutate of [
   d=>{d.records.pop();},d=>{d.records[0].legacy.name='changed';},d=>{d.records[1].id=1;},
   d=>{d.records[0].websiteUrl='javascript:alert(1)';},d=>{d.records[0].supported=true;d.records[0].assertionStatus='supported';},
   d=>{d.publishedLocations.push({id:'harlow'});},d=>{d.records[0].x='0;bad';}
 ]){const copy=structuredClone(directory);mutate(copy);assert.throws(()=>validateDirectory(copy,baseline));}
});
test('new publication requires explicit editorial decisions; local build is not release approval',()=>{
 assert.throws(()=>validateDirectory(directory,baseline,{release:true}),/Editorial publication decision needed/);
 const result=spawnSync(process.execPath,['scripts/release-guard.mjs'],{cwd:new URL('../',import.meta.url),encoding:'utf8'});
 assert.notEqual(result.status,0);assert.match(result.stderr,/RELEASE BLOCKED/);
});
test('future towns use location configuration and remain unpublished by default',()=>{
 assert.deepEqual(directory.publishedLocations.map(l=>l.id),['bishops-stortford']);
 assert.equal(directory.locations.find(l=>l.id==='harlow').status,'draft');
 for(const loc of directory.publishedLocations){assert.equal(loc.businesses.length,loc.clientIndex.length);assert.ok(loc.businesses.every(b=>b.locationId===loc.id));}
 const copy=structuredClone(directory);copy.site.allowedLocationIds.push('harlow');copy.publishedLocations.push({...copy.locations.find(l=>l.id==='harlow'),status:'published',businesses:[],clientIndex:[],categories:[]});
 assert.doesNotThrow(()=>validateDirectory(copy,baseline));
});
test('build output is scoped, crawlable and contains no future-town or private source files',()=>{
 const town=fs.readFileSync(new URL('../dist/bishops-stortford/index.html',import.meta.url),'utf8');
 assert.equal((town.match(/data-business-id=/g)||[]).length,42);
 assert.equal(fs.existsSync(new URL('../dist/harlow/',import.meta.url)),false);
 assert.equal(fs.existsSync(new URL('../dist/data/preservation-baseline.json',import.meta.url)),false);
 assert.equal(fs.existsSync(new URL('../dist/docs/',import.meta.url)),false);
 assert.match(town,/noindex, nofollow/);
 const home=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.equal(home.includes('data-directory'),false);assert.equal(home.includes('type="search"'),false);
 assert.ok(home.includes('/bishops-stortford/'));
});


test('validation covers configured action links, routing, profiles and visible preservation',()=>{
 for(const mutate of [
  d=>{d.site.feedbackUrl='javascript:alert(1)';},
  d=>{d.site.enquiryUrl='mailto:other@example.com';},
  d=>{d.site.baseUrl='javascript:alert(1)';},
  d=>{d.locations[0].slug='../escape';},
  d=>{d.records[0].enquiryUrl='javascript:alert(1)';},
  d=>{d.records[40].profileUrl='//elsewhere.example/';},
  d=>{d.records[0].profileEligible=true;d.records[0].profileUrl='/bishops-stortford/businesses/ace-of-lanes/';d.profiles.push(d.records[0]);},
  d=>{d.businesses=d.businesses.filter(b=>b.id!==1);},
  d=>{d.records[0].lastReviewedAt='2026-02-31';}
 ]){const copy=structuredClone(directory);mutate(copy);assert.throws(()=>validateDirectory(copy,baseline));}
});
