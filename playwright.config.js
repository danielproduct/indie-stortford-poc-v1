import { defineConfig } from '@playwright/test';
export default defineConfig({
 testDir:'./tests/browser',timeout:30000,fullyParallel:false,workers:1,
 reporter:[['list'],['json',{outputFile:'.qa/browser-results.json'}]],
 use:{baseURL:'http://127.0.0.1:4173',headless:true,channel:process.env.CI?undefined:'chrome',trace:'retain-on-failure'},
 webServer:{command:'node scripts/serve.mjs',url:'http://127.0.0.1:4173',reuseExistingServer:true,timeout:15000},
 outputDir:'.qa/browser-artifacts'
});
