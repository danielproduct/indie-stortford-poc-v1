import {test,expect} from '@playwright/test';
import fs from 'node:fs';
const evidence='.qa/launch-2026-12-13';
for(const width of [320,390,768,1440])test('launch readiness smoke at '+width+'px',async({context,page})=>{
 const external=[],errors=[],consoleErrors=[];
 page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text());});
 await context.route('**/*',route=>{const url=new URL(route.request().url());if(url.hostname!=='127.0.0.1'){external.push(url.href);return route.abort();}return route.continue();});
 await page.setViewportSize({width,height:900});await page.goto('/');
 await expect(page.getByRole('complementary',{name:'Advertisement',exact:true})).toHaveCount(1);
 await expect(page.locator('.advertising-reservation')).toHaveText('Advertising is currently off.');
 const box=await page.locator('.advertising-reservation').boundingBox();expect(box.width).toBe(width<340?250:width<800?300:728);expect(box.height).toBe(width>=800?90:250);
 await page.getByRole('button',{name:'Reject analytics',exact:true}).click();
 await page.goto('/bishops-stortford/');await expect(page.locator('[data-business-id]')).toHaveCount(42);await expect(page.locator('[data-business-id]:visible')).toHaveCount(12);await expect(page.locator('#schematic-disclosure')).toHaveCount(0);
 await page.locator('#show-more').click();await expect(page.locator('[data-business-id]:visible')).toHaveCount(24);
 await page.locator('#show-more').click();await page.locator('#show-more').click();await expect(page.locator('[data-business-id]:visible')).toHaveCount(42);
 await page.getByLabel('Search this town').fill('Coffee Lab');await expect(page.locator('#result-count')).toHaveText('1 place');
 await page.getByText('About Coffee Lab',{exact:true}).click();await expect(page.getByRole('link',{name:/Find on Google Maps.*Coffee Lab/})).toHaveAttribute('href',/google/);
 await page.getByLabel('Search this town').fill('');await page.getByRole('button',{name:'Hair & beauty',exact:true}).click();await expect(page.locator('#result-count')).toHaveText('2 places');
 await page.goto('/business/fin-and-fur/');await expect(page.getByRole('heading',{level:1})).toHaveText('Fin & Fur');await expect(page.getByRole('link',{name:/Find on Google Maps/})).toHaveAttribute('href',/google/);
 await expect(page.getByRole('link',{name:'Suggest a correction by email',exact:true})).toHaveAttribute('href',/^mailto:danielthenews@gmail.com/);
 await page.goto('/contact/');await expect(page.locator('a[href^="mailto:"]').first()).toHaveAttribute('href',/^mailto:danielthenews@gmail.com/);
 await page.goto('/');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 fs.mkdirSync(evidence,{recursive:true});await page.screenshot({path:evidence+'/home-'+width+'.png',fullPage:true});
 fs.writeFileSync(evidence+'/network-'+width+'.json',JSON.stringify({external,errors,consoleErrors,adRequestSucceeded:false,adRendered:false,scope:'Disabled preview; no live advertising attempted'},null,2));
 expect(external).toEqual([]);expect(errors).toEqual([]);expect(consoleErrors).toEqual([]);
});
test('ads.txt returns the exact account record as text/plain',async({request})=>{
 const response=await request.get('/ads.txt');expect(response.status()).toBe(200);expect(response.headers()['content-type']).toContain('text/plain');expect((await response.text()).trim()).toBe('google.com, pub-9760543565113242, DIRECT, f08c47fec0942fa0');
});
test('analytics acceptance never grants advertising consent or loads an ad resource',async({context,page})=>{
 const requests=[];await context.route('**/*',route=>{const url=new URL(route.request().url());if(url.hostname==='127.0.0.1')return route.continue();requests.push(url.href);if(url.hostname==='www.googletagmanager.com')return route.fulfill({contentType:'text/javascript',body:'window.__analyticsProviderLoaded=true;'});return route.abort();});
 await page.goto('/');await page.getByRole('button',{name:'Accept analytics',exact:true}).click();await expect.poll(()=>page.evaluate(()=>window.__analyticsProviderLoaded)).toBe(true);
 expect(requests).toHaveLength(1);expect(requests[0]).toContain('googletagmanager.com');
 const commands=await page.evaluate(()=>window.dataLayer.filter(item=>item[0]==='consent').map(item=>item[2]));
 for(const command of commands)for(const key of ['ad_storage','ad_user_data','ad_personalization'])expect(command[key]).toBe('denied');
 await expect(page.locator('script[src*="adsbygoogle"],iframe[src*="doubleclick"],ins.adsbygoogle')).toHaveCount(0);
});
