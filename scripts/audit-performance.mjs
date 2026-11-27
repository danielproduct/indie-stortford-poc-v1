import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import fs from 'node:fs';
const output=process.env.AUDIT_DIR || '.qa/lighthouse';
fs.mkdirSync(output,{recursive:true});
const cases=process.env.AUDIT_TOWN_REPEATS ? Array.from({length:3},(_,i)=>['town','/bishops-stortford/','mobile',i+1]) : process.env.AUDIT_SUPPORT ? [['home','/','desktop',1],['town','/bishops-stortford/','desktop',1]] : [['home','/','mobile',1],['home','/','desktop',1],['town','/bishops-stortford/','mobile',1],['town','/bishops-stortford/','desktop',1]];
const results=[];
for(const [name,route,formFactor,run] of cases){
 const chromePath=process.env.CHROME_PATH || (process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined);
 const chrome=await chromeLauncher.launch({chromePath,chromeFlags:['--headless','--disable-gpu']});
 try {
  const flags={port:chrome.port,output:'html',logLevel:'error',onlyCategories:['performance','accessibility','best-practices','seo']};
  const config=formFactor==='desktop'?{extends:'lighthouse:default',settings:{formFactor:'desktop',screenEmulation:{mobile:false,width:1440,height:900,deviceScaleFactor:1,disabled:false},throttlingMethod:'simulate',throttling:{rttMs:40,throughputKbps:10240,cpuSlowdownMultiplier:1}}}:undefined;
  const result=await lighthouse('http://127.0.0.1:4173'+route,flags,config);
  const stem=output+'/'+name+'-'+formFactor+'-'+run;
  fs.writeFileSync(stem+'.html',result.report);
  fs.writeFileSync(stem+'.json',JSON.stringify(result.lhr,null,2));
  results.push({page:name,formFactor,run,fetchTime:result.lhr.fetchTime,benchmarkIndex:result.lhr.environment.benchmarkIndex,scores:Object.fromEntries(Object.entries(result.lhr.categories).map(([k,v])=>[k,Math.round(v.score*100)])),metrics:Object.fromEntries(['first-contentful-paint','largest-contentful-paint','cumulative-layout-shift','total-blocking-time','speed-index'].map(k=>[k,result.lhr.audits[k].displayValue])),warnings:result.lhr.runWarnings});
  fs.writeFileSync(output+'/summary.json',JSON.stringify(results,null,2));
  console.log(JSON.stringify(results.at(-1)));
 } finally {await chrome.kill();}
}
