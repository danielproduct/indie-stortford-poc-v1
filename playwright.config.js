import { defineConfig } from '@playwright/test';
const port=Number(process.env.PORT || 4173);
if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Invalid browser preview port');
const baseURL='http://127.0.0.1:'+port;
export default defineConfig({
 testDir:'./tests/browser',timeout:30000,fullyParallel:false,workers:1,
 reporter:[['list'],['json',{outputFile:'.qa/browser-results.json'}]],
 use:{baseURL,headless:true,channel:process.env.CI?undefined:'chrome',trace:'retain-on-failure'},
 webServer:{command:'node scripts/serve.mjs',url:baseURL,reuseExistingServer:false,timeout:15000},
 outputDir:'.qa/browser-artifacts'
});
