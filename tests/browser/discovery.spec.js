import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
test.beforeEach(async({page})=>{
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
});
test('national introduction leads to the local directory without a home search form',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{level:1})).toContainText('Discover independent');
 await expect(page.locator('input[type=search]')).toHaveCount(0);
 await page.getByRole('link',{name:'Explore Bishop’s Stortford',exact:true}).click();
 await expect(page).toHaveURL(/\/bishops-stortford\/$/);
 await expect(page.locator('[data-business-id]:visible')).toHaveCount(12);
 await expect(page.locator('#result-count')).toHaveText('42 places');
 await page.getByRole('button',{name:'Show 12 more places',exact:true}).click();
 await expect(page.locator('[data-business-id]:visible')).toHaveCount(24);
});
test('search, no-results, postcode and all-filter reset work',async({page})=>{
 await page.goto('/bishops-stortford/');
 const search=page.getByLabel('Search this town');
 await search.fill('Fin & Fur');await expect(page.locator('#result-count')).toHaveText('1 place');
 await expect(page.locator('[data-business-id="42"]')).toBeVisible();
 await search.fill('unmatchedzzzz');await expect(page.locator('#empty-state')).toBeVisible();
 await expect(page.locator('[data-business-id]:visible')).toHaveCount(0);
 await search.fill('CM23 5RG');await expect(page.locator('#empty-message')).toContainText('Postcode lookup is not available');
 await page.getByRole('button',{name:'Clear search and filters',exact:true}).click();
 await expect(search).toHaveValue('');await expect(page.locator('#result-count')).toHaveText('42 places');
});
test('combined filters and Back/Forward restore shared state',async({page})=>{
 await page.goto('/bishops-stortford/');
 await page.getByRole('button',{name:'Food & drink',exact:true}).click();
 await expect(page.locator('#result-count')).toHaveText('25 places');
 await page.getByRole('button',{name:'Hair & beauty',exact:true}).click();
 await expect(page.locator('#result-count')).toHaveText('2 places');
 await page.goBack();await expect(page.locator('#category-filter')).toHaveValue('food-drink');
 await page.goForward();await expect(page.locator('#category-filter')).toHaveValue('hair-beauty');
 await page.getByText('More filters',{exact:true}).click();
 await page.getByLabel('With supporting evidence',{exact:true}).check();
 await expect(page.locator('#result-count')).toHaveText('1 place');
 await page.getByRole('button',{name:'Reset all filters',exact:true}).click();
 await expect(page.locator('#category-filter')).toHaveValue('all');await expect(page.locator('#result-count')).toHaveText('42 places');
});
test('direct URLs, native details, profile links and preserved actions work',async({page})=>{
 await page.goto('/bishops-stortford/?q=coffee+lab');
 await expect(page.locator('#result-count')).toHaveText('1 place');
 await page.getByText('About Coffee Lab',{exact:true}).click();
 await expect(page.locator('[data-business-id="3"] .business-disclosure')).toHaveAttribute('open','');
 await page.goto('/bishops-stortford/businesses/the-gents-barber-club/');
 await expect(page.getByRole('heading',{level:1})).toHaveText("The Gent's Barber Club");
 await expect(page.getByRole('link',{name:/Book appointment/})).toHaveAttribute('href',/booksy.com/);
 await page.goto('/bishops-stortford/businesses/fin-and-fur/');
 await expect(page.locator('.business-address')).toContainText('CM23 5RG');
 await expect(page.getByRole('link',{name:/Visit website/})).toHaveAttribute('href','https://www.finnfur.co.uk/');
 await expect(page.getByRole('link',{name:'Suggest a correction by email',exact:true})).toHaveAttribute('href',/mailto:danielthenews@gmail.com\?subject=.*Fin/);
});
test('unknown state is recoverable and markup-looking queries stay inert',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/bishops-stortford/?category=unknown');
 await expect(page.locator('#filter-notice')).toContainText('not available');
 await expect(page.locator('#result-count')).toHaveText('42 places');
 await page.getByLabel('Search this town').fill('<img src=x onerror=alert(1)>');
 await expect(page.locator('#empty-state')).toBeVisible();expect(errors).toEqual([]);
});
test('all 42 records and useful actions remain browsable with JavaScript disabled',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false});
 const page=await context.newPage();await page.goto('http://127.0.0.1:4173/bishops-stortford/');
 await expect(page.locator('[data-business-id]:visible')).toHaveCount(42);
 await page.getByText('About Coffee Lab',{exact:true}).click();
 await expect(page.locator('[data-business-id="3"] .business-disclosure')).toHaveAttribute('open','');
 await context.close();
});
test('schematic pins reveal the corresponding record without implying coordinates',async({page})=>{
 await page.goto('/bishops-stortford/');
 await page.getByText('Explore the schematic map',{exact:true}).click();
 await expect(page.locator('.schematic-disclosure')).toContainText('not geographic coordinates');
 await page.locator('[data-map-business-id="41"]').click();
 await expect(page.locator('[data-business-id="41"]')).toBeVisible();
 await expect(page.locator('[data-business-id="41"]')).toBeFocused();
});
test('routing, source isolation, headers and outbound-only feedback are safe',async({page,request})=>{
 for(const url of ['/harlow/','/bury-st-edmunds/','/no-such-page','/data/preservation-baseline.json','/ads.txt'])expect((await request.get(url)).status()).toBe(404);
 const response=await request.get('/about.html');expect(response.status()).toBe(200);expect(response.url()).toMatch(/\/about\/$/);
 const home=await request.get('/');expect(home.headers()['content-security-policy']).toContain("default-src 'self'");
 expect(home.headers()['x-content-type-options']).toBe('nosniff');
 await page.goto('/contact/');await expect(page.locator('iframe')).toHaveCount(0);
 await expect(page.getByRole('link',{name:/Feedback/}).last()).toHaveAttribute('href',/docs.google.com\/forms/);
});
test('representative pages have no automated WCAG A/AA findings',async({page})=>{
 const findings=[];
 for(const url of ['/','/bishops-stortford/','/bishops-stortford/businesses/fin-and-fur/','/contact/','/privacy/']){
  await page.goto(url);
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
  if(result.violations.length)findings.push({url,violations:result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))});
 }
 fs.mkdirSync('.qa',{recursive:true});fs.writeFileSync('.qa/accessibility.json',JSON.stringify(findings,null,2));expect(findings).toEqual([]);
});
for(const width of [320,390,768,1440]){
 test('responsive '+width+'px screenshots and overflow checks',async({page})=>{
  await page.setViewportSize({width,height:900});
  const shots=[['home','/'],['town','/bishops-stortford/'],['fin-and-fur','/bishops-stortford/businesses/fin-and-fur/']];
  for(const[name,url]of shots){
   await page.goto(url);await page.evaluate(()=>document.fonts.ready);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   await page.screenshot({path:'.qa/screenshots/'+name+'-'+width+'.png',fullPage:true});
  }
  await page.goto('/bishops-stortford/?q=coffee+lab');await page.getByText('About Coffee Lab',{exact:true}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'.qa/screenshots/detail-expanded-'+width+'.png',fullPage:true});
  await page.getByText('More filters',{exact:true}).click();
  await page.screenshot({path:'.qa/screenshots/filters-'+width+'.png',fullPage:true});
 });
}

test('submitted keyword searches and selected filters keep recoverable history', async ({page}) => {
 await page.goto('/bishops-stortford/');
 const search = page.getByLabel('Search this town');
 const initialHistoryLength = await page.evaluate(() => history.length);
 await search.pressSequentially('Coffee Lab');
 await search.press('Enter');
 expect(await page.evaluate(() => history.length)).toBe(initialHistoryLength + 1);
 await expect(page.locator('#result-count')).toHaveText('1 place');
 await expect(page.locator('[data-business-id="3"]')).toBeVisible();
 await search.fill('');
 await search.pressSequentially('Fin & Fur');
 await search.press('Enter');
 expect(await page.evaluate(() => history.length)).toBe(initialHistoryLength + 2);
 await expect(page.locator('[data-business-id="42"]')).toBeVisible();
 await page.goBack();
 await expect(search).toHaveValue('Coffee Lab');
 await expect(page.locator('[data-business-id="3"]')).toBeVisible();
 await expect(page.locator('#result-count')).toHaveText('1 place');
 await page.goForward();
 await expect(search).toHaveValue('Fin & Fur');
 await expect(page.locator('[data-business-id="42"]')).toBeVisible();

 await page.getByText('More filters', {exact:true}).click();
 await page.getByRole('button', {name:'Reset all filters', exact:true}).click();
 await page.locator('#category-filter').selectOption('shopping');
 await expect(page).toHaveURL(/category=shopping/);
 await page.goBack();
 await expect(page.locator('#category-filter')).toHaveValue('all');
 await expect(search).toHaveValue('');
 await page.goForward();
 await expect(page.locator('#category-filter')).toHaveValue('shopping');
 await page.getByLabel('With supporting evidence', {exact:true}).check();
 await expect(page).toHaveURL(/verification=supported/);
 await page.goBack();
 await expect(page.getByLabel('Any review status', {exact:true})).toBeChecked();
 await expect(page.locator('#category-filter')).toHaveValue('shopping');
 await page.goForward();
 await expect(page.getByLabel('With supporting evidence', {exact:true})).toBeChecked();
});



test('directory enhancement records boot duration and preserves all cards through filtering', async ({page}) => {
 await page.goto('/bishops-stortford/');
 await expect(page.locator('[data-business-id]:visible')).toHaveCount(12);
 const boot = await page.evaluate(() => {
  const entry = performance.getEntriesByName('di:enhancement')[0];
  return entry ? {durationMs:entry.duration, navigation:performance.getEntriesByType('navigation')[0]?.duration} : null;
 });
 expect(boot).not.toBeNull();
 expect(boot.durationMs).toBeGreaterThanOrEqual(0);
 fs.mkdirSync('.qa', {recursive:true});
 fs.writeFileSync('.qa/enhancement-timing.json', JSON.stringify(boot, null, 2));
 await page.getByLabel('Search this town').fill('Coffee Lab');
 await expect(page.locator('[data-business-id]:visible')).toHaveCount(1);
 await page.getByText('More filters', {exact:true}).click();
 await page.getByRole('button', {name:'Reset all filters', exact:true}).click();
 for (let count = 24; count <= 42; count = Math.min(count + 12, 42)) {
  await page.locator('#show-more').click();
  await expect(page.locator('[data-business-id]:visible')).toHaveCount(count);
  if (count === 42) break;
 }
 expect(await page.locator('[data-business-id]').evaluateAll(cards => new Set(cards.map(card => card.dataset.businessId)).size)).toBe(42);
});

test('failed enhancement restores native browsing and hides inactive controls', async ({page}) => {
 await page.route('**/assets/site.js', route => route.abort());
 await page.goto('/bishops-stortford/');
 await expect(page.locator('[data-business-id]:visible')).toHaveCount(42);
 await expect(page.locator('#discovery-form')).toBeHidden();
 await expect(page.locator('.static-browse-note')).toBeVisible();
 await page.getByText('About Coffee Lab', {exact:true}).click();
 await expect(page.locator('[data-business-id="3"] .business-disclosure')).toHaveAttribute('open', '');
});
