// Reproducible local brand artwork, no external service or network requests.
import fs from 'node:fs';
import {chromium} from '@playwright/test';
const logo=fs.readFileSync(new URL('../src/assets/brand.svg',import.meta.url)).toString('base64');
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1});
 await page.route('**/*',route=>route.abort());
 await page.setContent('<!doctype html><html><head><style>html,body{margin:0;width:1200px;height:630px;background:#F7F4EC;color:#4B327B;font-family:Arial,sans-serif}.card{box-sizing:border-box;padding:76px 88px;height:630px;border-bottom:22px solid #4B327B}img{width:530px;height:112px}h1{font-size:58px;line-height:1.08;margin:58px 0 24px;max-width:960px;letter-spacing:-1.5px}p{font-size:28px;margin:0;line-height:1.45}</style></head><body><main class="card"><img src="data:image/svg+xml;base64,'+logo+'" alt="Discover Independents"><h1>Find something different.</h1><p>Support independent.</p></main></body></html>');
 await page.screenshot({path:new URL('../src/assets/social-card.png',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1')});
} finally {await browser.close();}
