import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';
const origin='https://discoverindependents.co.uk';
const evidence='.qa/seo-build-2026-12-03/harold';
test.beforeEach(async({page})=>{await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());});
test('all review pages have accurate unique DOM metadata and shareable brand PNG',async({page,request})=>{
 const titles=[],descriptions=[];
 for(const route of ['/','/about/','/contact/','/privacy/','/bishops-stortford/','/business/the-gents-barber-club/','/business/fin-and-fur/']) {
  const response=await page.goto(route);expect(response.status()).toBe(200);
  titles.push(await page.title());descriptions.push(await page.locator('meta[name=description]').getAttribute('content'));
  await expect(page.locator('h1')).toHaveCount(1);await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',origin+route);
  for(const property of ['og:title','og:description','og:type','og:url','og:image','og:image:alt'])await expect(page.locator('meta[property="'+property+'"]')).toHaveCount(1);
  const graph=await page.locator('script[type="application/ld+json"]').textContent();expect(()=>JSON.parse(graph)).not.toThrow();
 }
 expect(new Set(titles).size).toBe(titles.length);expect(new Set(descriptions).size).toBe(descriptions.length);
 expect(titles.find(t=>t.startsWith('Fin'))).toBe('Fin & Fur in Bishop’s Stortford | Discover Independents');
 expect(titles.find(t=>t.includes('Gent'))).toContain("The Gent's Barber Club");expect(descriptions.at(-1)).toContain('Fin & Fur');
 const png=await request.get('/assets/social-card.png');expect(png.status()).toBe(200);expect(png.headers()['content-type']).toBe('image/png');const buffer=await png.body();expect(buffer.readUInt32BE(16)).toBe(1200);expect(buffer.readUInt32BE(20)).toBe(630);
 const sitemap=await request.get('/sitemap.xml');expect(await sitemap.text()).not.toContain('<loc>');
});
test('old profile links permanently redirect once and preserve query functionality',async({request})=>{
 for(const slug of ['the-gents-barber-club','fin-and-fur'])for(const suffix of ['','?utm_source=legacy','/','/?utm_source=legacy','/index.html','/index.html?utm_source=legacy'])for(const method of ['GET','HEAD']){
  const response=await request.fetch('/bishops-stortford/businesses/'+slug+suffix,{method,maxRedirects:0});expect(response.status()).toBe(301);expect(response.headers().location).toBe('/business/'+slug+'/'+(suffix.includes('?')?'?utm_source=legacy':''));
  const target=await request.fetch(response.headers().location,{method,maxRedirects:0});expect(target.status()).toBe(200);
 }
 for(const route of ['/business/unknown/','/harlow/','/bury-st-edmunds/','/bishops-stortford/cafes/','/bishops-stortford/barbers/']){const response=await request.get(route);expect(response.status()).toBe(404);expect(await response.text()).not.toContain('rel="canonical"');}
 const query=await request.get('/bishops-stortford/?q=coffee');expect(query.headers()['x-robots-tag']).toBeUndefined(); // Edge candidate is deliberately NOT applied locally.
});
test('mobile hero action and schematic grid are accessible without overlap',async({page})=>{
 for(const width of [320,390]){
  await page.setViewportSize({width,height:900});await page.goto('/');const reject=page.getByRole('button',{name:'Reject analytics',exact:true});if(await reject.isVisible())await reject.click();
  const action=page.locator('.hero-town-action');await expect(action).toBeVisible();expect((await action.boundingBox()).y+(await action.boundingBox()).height).toBeLessThan(900);
  await page.goto('/bishops-stortford/');await page.getByText('Explore the schematic map',{exact:true}).click();
  await expect(page.getByRole('group',{name:'Popular categories'})).toHaveCount(1);
  const boxes=await page.locator('.map-pin').evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,text:node.textContent,label:node.getAttribute('aria-label')};}));expect(boxes).toHaveLength(42);
  for(let i=0;i<boxes.length;i++){const a=boxes[i];expect(a.label).toContain(a.text);expect(a.w).toBeGreaterThanOrEqual(44);expect(a.h).toBeGreaterThanOrEqual(44);for(const b of boxes.slice(i+1))expect(a.x+a.w<=b.x || b.x+b.w<=a.x || a.y+a.h<=b.y || b.y+b.h<=a.y).toBe(true);}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();expect(axe.violations).toEqual([]);
  await page.locator('[data-map-business-id="42"]').click();await expect(page.locator('[data-business-id="42"]')).toBeFocused();
  await page.screenshot({path:path.join(evidence,'town-grid-'+width+'.png'),fullPage:true});
 }
});
test('no JavaScript retains42 records and national profile facts',async({browser,baseURL})=>{
 const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.goto(baseURL+'/bishops-stortford/');await expect(page.locator('[data-business-id]:visible')).toHaveCount(42);
 await page.getByRole('link',{name:'Fin & Fur',exact:true}).click();await expect(page.locator('h1')).toHaveText('Fin & Fur');await expect(page.locator('.business-address')).toContainText('CM23 5RG');await expect(page.locator('.business-information h3')).toHaveCount(0);await context.close();
});
test('isolated release fixture has fully rendered eligible categories and only approved visible subset',async({page})=>{
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());if(url.hostname!=='127.0.0.1')return route.abort();
  if(!url.pathname.startsWith('/assets/')){const file=path.join(evidence,'release-fixture/dist',url.pathname,url.pathname.endsWith('/')?'index.html':'');if(fs.existsSync(file))return route.fulfill({status:200,contentType:url.pathname.endsWith('.xml')?'application/xml':'text/html',body:fs.readFileSync(file)});}
  return route.continue();
 });
 await page.goto('/bishops-stortford/');await expect(page.locator('[data-business-id]')).toHaveCount(2);await expect(page.getByRole('link',{name:'Barber appointments in Bishop’s Stortford',exact:true})).toHaveCount(1);
 const townGraph=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];expect(townGraph.find(g=>g['@type']==='ItemList').numberOfItems).toBe(2);
 await page.getByRole('link',{name:'Barber appointments in Bishop’s Stortford',exact:true}).click();await expect(page.locator('h1')).toHaveText('Barber appointments in Bishop’s Stortford');await expect(page.getByRole('link',{name:"The Gent's Barber Club",exact:true})).toHaveAttribute('href','/business/the-gents-barber-club/');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','index, follow');
 await page.goto('/business/fin-and-fur/');let graph=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];expect(graph.some(g=>g['@type']==='PetStore')).toBe(true);await expect(page.locator('main')).toContainText('Business details checked');
 await page.goto('/business/the-gents-barber-club/');graph=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];expect(graph.some(g=>['LocalBusiness','HealthAndBeautyBusiness','Barber'].includes(g['@type']))).toBe(false);
});
test('hostile fixture metadata escapes once and script delimiters cannot execute',async({page})=>{
 const body=fs.readFileSync(path.join(evidence,'hostile-fixture/dist/business/fin-and-fur/index.html'));
 await page.route('**/business/fin-and-fur/',route=>route.fulfill({status:200,contentType:'text/html',body}));await page.goto('/business/fin-and-fur/');
 expect(await page.title()).toContain('Fin & Fur <script>window.__unexpected=1</script>');expect(await page.locator('meta[name=description]').getAttribute('content')).toContain('</script>');expect(await page.evaluate(()=>window.__unexpected)).toBeUndefined();
 const graph=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());expect(graph['@graph'].find(g=>g['@type']==='PetStore').name).toContain('<script>');
});
