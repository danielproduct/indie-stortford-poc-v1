import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
// Synthetic IDs exist only in intercepted browser fixtures; never in production config.
const fixture = {enabled:true,containerId:'GTM-Z9Q8R7S6',measurementId:'G-Z9Q8R7S6T5'};
const google = /google-analytics\.com|googletagmanager\.com/;
const provider = `
 window.__providerEvents=[];
 document.cookie='_ga=mock; path=/';document.cookie='_ga_Z9Q8R7S6T5=mock; path=/';
 const send=item=>{if(item.event==='di_event'&&!window['ga-disable-G-Z9Q8R7S6T5']){window.__providerEvents.push(item);fetch('https://www.google-analytics.com/g/collect',{method:'POST',body:JSON.stringify(item)});}};
 for(const item of window.dataLayer)send(item);
 const push=window.dataLayer.push.bind(window.dataLayer);window.dataLayer.push=(...items)=>{for(const item of items)send(item);return push(...items);};
`;
async function configured(context, requests, holdGtm) {
 await context.route('**/*', async route => {
  const request=route.request(), url=new URL(request.url());
  if(google.test(url.hostname)){
   requests.push({url:request.url(),body:request.postData()||''});
   if(url.pathname.endsWith('.js') && holdGtm) await holdGtm;
   return route.fulfill({status:200,contentType:url.pathname.endsWith('.js')?'text/javascript':'text/plain',body:url.pathname.endsWith('.js')?provider:'ok',headers:{'access-control-allow-origin':'*'}}).catch(()=>{});
  }
  if(url.hostname!=='127.0.0.1')return route.abort();
  if(request.resourceType()!=='document')return route.continue();
  const response=await route.fetch();let body=await response.text();
  body=body.replace(/(<script id="analytics-config" type="application\/json">)([\s\S]*?)(<\/script>)/,(_,open,json,close)=>open+JSON.stringify({...JSON.parse(json),...fixture})+close);
  const headers=response.headers();delete headers['content-length'];delete headers['content-encoding'];
  headers['content-security-policy']=headers['content-security-policy'].replace("script-src 'self'", "script-src 'self' https://www.googletagmanager.com").replace("connect-src 'self'", "connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com");
  return route.fulfill({response,headers,body});
 });
}
test('unanswered and rejected consent send no Google requests, including after reload',async({context,page})=>{
 const requests=[];await configured(context,requests);await page.goto('/bishops-stortford/?q=private%40example.com#private');
 await expect(page.getByRole('button',{name:'Accept analytics',exact:true})).toBeVisible();
 expect(requests).toEqual([]);expect(await context.cookies()).toEqual([]);
 const a11y=await new AxeBuilder({page}).include('#analytics-consent').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
 expect(a11y.violations).toEqual([]);
 for(const width of [320,390,1440]) {await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 await page.setViewportSize({width:390,height:430});expect((await page.locator('#analytics-consent').boundingBox()).height).toBeLessThanOrEqual(390);
 await page.setViewportSize({width:1280,height:720});
 await page.getByRole('button',{name:'Reject analytics',exact:true}).click();await page.reload();
 await expect(page.locator('#analytics-consent')).toBeHidden();expect(requests).toEqual([]);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('di.analytics-choice.v1')).choice)).toBe('rejected');
 await expect(page.locator('#analytics-choices')).toBeVisible();
 await page.locator('#analytics-choices').click();await expect(page.locator('#consent-heading')).toBeFocused();
});
test('acceptance loads one container and one page view with redacted allowlisted events',async({context,page})=>{
 const requests=[];await configured(context,requests);await page.goto('/bishops-stortford/?q=private%40example.com#private');
 await page.evaluate(()=>{document.title='private@example.com CM23 5RG';});
 await page.getByRole('button',{name:'Accept analytics',exact:true}).click();
 await expect.poll(()=>requests.filter(r=>r.url.includes('/gtm.js')).length).toBe(1);
 await expect.poll(()=>page.evaluate(()=>window.__providerEvents?.length||0)).toBe(2);
 const search=page.getByLabel('Search this town');await search.fill('private@example.com CM23 5RG');await search.press('Enter');
 await expect.poll(()=>page.evaluate(()=>window.__providerEvents.filter(e=>e.di_event_name==='no_results').length)).toBe(1);
 const events=await page.evaluate(()=>window.__providerEvents);
 expect(events.filter(e=>e.di_event_name==='page_view')).toHaveLength(1);
 const submitted=events.find(e=>e.di_event_name==='search_submit');expect(submitted.di_result_bucket).toBe('0');expect(submitted.di_search_type).toBe('keyword');
 expect(events.every(e=>e.di_page_location==='https://discoverindependents.co.uk/bishops-stortford/'&&e.di_page_referrer==='')).toBe(true);
 expect(JSON.stringify(events)).not.toMatch(/private|example|CM23|#|\?q=/);
 expect(await page.evaluate(()=>DIAnalytics.track('page_view',{}))).toBe(false);
 expect(await page.evaluate(()=>DIAnalytics.track('business_open',{businessId:999}))).toBe(false);
 await page.getByRole('button',{name:'Analytics choices',exact:true}).click();
 await page.getByRole('button',{name:'Accept analytics',exact:true}).click();
 expect(requests.filter(r=>r.url.includes('/gtm.js'))).toHaveLength(1);
 expect(await page.evaluate(()=>window.__providerEvents.filter(e=>e.di_event_name==='page_view').length)).toBe(1);
 await page.reload();await expect.poll(()=>requests.filter(r=>r.url.includes('/gtm.js')).length).toBe(2);
 await expect.poll(()=>page.evaluate(()=>window.__providerEvents?.filter(e=>e.di_event_name==='page_view').length||0)).toBe(1);
});
test('withdrawal deletes owned GA cookies and unloads tags without a denied ping',async({context,page})=>{
 const requests=[];await configured(context,requests);await page.goto('/bishops-stortford/');
 await page.getByRole('button',{name:'Accept analytics',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>document.cookie)).toContain('_ga=');
 await context.addCookies([{name:'_ga_OTHER',value:'keep',url:page.url()},{name:'essential',value:'keep',url:page.url()}]);
 await page.getByRole('button',{name:'Analytics choices',exact:true}).click();
 const before=requests.length;
 await Promise.all([page.waitForEvent('load'),page.getByRole('button',{name:'Reject analytics',exact:true}).click()]);
 await expect(page.locator('#analytics-consent')).toBeHidden();
 expect((await context.cookies()).map(c=>c.name).sort()).toEqual(['_ga_OTHER','essential']);
 expect(requests.length).toBe(before);expect(await page.evaluate(()=>window.dataLayer)).toBeUndefined();
 expect(await page.evaluate(()=>DIAnalytics.track('category_select',{categoryId:'shopping'}))).toBe(false);
 await page.getByRole('button',{name:'Shopping',exact:true}).click();expect(requests.length).toBe(before);
});
test('configured analytics remains off with no JavaScript and all 42 places remain available',async({browser,baseURL})=>{
 const context=await browser.newContext({javaScriptEnabled:false});const requests=[];await configured(context,requests);
 const page=await context.newPage();await page.goto(baseURL+'/bishops-stortford/');
 await expect(page.locator('[data-business-id]:visible')).toHaveCount(42);await expect(page.locator('#analytics-consent')).toBeHidden();
 expect(requests).toEqual([]);expect(await context.cookies()).toEqual([]);await context.close();
});


test('unknown routes cannot initialize Google even with a stored acceptance',async({context,page})=>{
 const requests=[];await configured(context,requests);
 await context.addInitScript(()=>localStorage.setItem('di.analytics-choice.v1',JSON.stringify({version:1,choice:'accepted',at:Date.now()})));
 await page.goto('/unknown-private-email%40example.com/?q=private#private');
 await expect(page.getByRole('heading',{level:1})).toContainText('available');
 expect(requests).toEqual([]);await expect(page.locator('#analytics-consent')).toBeHidden();
 expect(await page.evaluate(()=>DIAnalytics.track('business_open',{businessId:42}))).toBe(false);
});
test('blocked browser storage never implies analytics permission',async({context,page})=>{
 const requests=[];await configured(context,requests);
 await context.addInitScript(()=>{
  Object.defineProperty(Storage.prototype,'getItem',{value(){throw new DOMException('blocked','SecurityError');}});
  Object.defineProperty(Storage.prototype,'setItem',{value(){throw new DOMException('blocked','SecurityError');}});
 });
 await page.goto('/bishops-stortford/');
 await expect(page.locator('#analytics-consent')).toBeVisible();expect(requests).toEqual([]);
 await page.getByRole('button',{name:'Reject analytics',exact:true}).click();await page.reload();
 await expect(page.locator('#analytics-consent')).toBeVisible();expect(requests).toEqual([]);
 await expect(page.locator('[data-business-id]:visible')).toHaveCount(12);
});
test('withdrawing in one tab unloads analytics in another tab',async({context,page})=>{
 const requests=[];await configured(context,requests);await page.goto('/bishops-stortford/');
 await page.getByRole('button',{name:'Accept analytics',exact:true}).click();
 const other=await context.newPage();await other.goto('/bishops-stortford/');
 await expect.poll(()=>requests.filter(r=>r.url.includes('/gtm.js')).length).toBe(2);
 await expect.poll(()=>requests.filter(r=>r.url.includes('/g/collect')).length).toBe(4);
 const before=requests.length;
 await page.getByRole('button',{name:'Analytics choices',exact:true}).click();
 await Promise.all([page.waitForEvent('load'),other.waitForEvent('load'),page.getByRole('button',{name:'Reject analytics',exact:true}).click()]);
 await expect(page.locator('#analytics-consent')).toBeHidden();await expect(other.locator('#analytics-consent')).toBeHidden();
 expect(await other.evaluate(()=>window.dataLayer)).toBeUndefined();
 expect(await other.evaluate(()=>DIAnalytics.track('category_select',{categoryId:'shopping'}))).toBe(false);
 expect(requests.length).toBe(before);expect((await context.cookies()).filter(c=>c.name.startsWith('_ga'))).toEqual([]);
});


test('clearing saved preferences in another tab revokes the loaded page',async({context,page})=>{
 const requests=[];await configured(context,requests);await page.goto('/bishops-stortford/');
 await page.getByRole('button',{name:'Accept analytics',exact:true}).click();
 await expect.poll(()=>requests.filter(r=>r.url.includes('/g/collect')).length).toBe(2);
 const other=await context.newPage();await other.goto('/privacy/');
 await expect.poll(()=>requests.filter(r=>r.url.includes('/g/collect')).length).toBe(3);
 const before=requests.length;
 await Promise.all([page.waitForEvent('load'),other.evaluate(()=>localStorage.clear())]);
 await expect(page.locator('#analytics-consent')).toBeVisible();expect(await page.evaluate(()=>window.dataLayer)).toBeUndefined();
 expect(await page.evaluate(()=>DIAnalytics.track('category_select',{categoryId:'shopping'}))).toBe(false);expect(requests.length).toBe(before);
});
test('explicit reacceptance after failed withdrawal persistence re-enables the loaded SDK once',async({context,page})=>{
 const requests=[];await configured(context,requests);await page.goto('/bishops-stortford/');
 await page.getByRole('button',{name:'Accept analytics',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.__providerEvents?.length||0)).toBe(2);
 await page.evaluate(()=>{
  const original=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){if(key==='di.analytics-choice.v1'&&JSON.parse(value).choice==='rejected')throw new DOMException('blocked','SecurityError');return original.call(this,key,value);};
 });
 await page.getByRole('button',{name:'Analytics choices',exact:true}).click();await page.getByRole('button',{name:'Reject analytics',exact:true}).click();
 await expect(page.locator('#consent-current')).toContainText('could not save');
 expect(await page.evaluate(()=>localStorage.getItem('di.analytics-choice.v1'))).toBeNull();
 expect(await page.evaluate(()=>window['ga-disable-G-Z9Q8R7S6T5'])).toBe(true);
 expect(await page.evaluate(()=>DIAnalytics.track('business_open',{businessId:42,actionType:'profile'}))).toBe(false);
 await page.getByRole('button',{name:'Accept analytics',exact:true}).click();
 expect(await page.evaluate(()=>window['ga-disable-G-Z9Q8R7S6T5'])).toBe(false);
 expect(await page.evaluate(()=>DIAnalytics.track('business_open',{businessId:42,actionType:'profile'}))).toBe(true);
 expect(requests.filter(r=>r.url.includes('/gtm.js'))).toHaveLength(1);
 expect(await page.evaluate(()=>window.__providerEvents.filter(e=>e.di_event_name==='page_view').length)).toBe(1);
});


test('malformed and expired saved choices cannot grant permission',async({browser,baseURL})=>{
 for(const saved of ['{invalid',JSON.stringify({version:1,choice:'accepted',at:Date.now()-181*24*60*60*1000}),JSON.stringify({version:1,choice:'accepted',at:Date.now()+24*60*60*1000})]){
  const context=await browser.newContext();const requests=[];await configured(context,requests);
  await context.addInitScript(value=>localStorage.setItem('di.analytics-choice.v1',value),saved);
  const page=await context.newPage();await page.goto(baseURL+'/bishops-stortford/');
  await expect(page.locator('#analytics-consent')).toBeVisible();expect(requests).toEqual([]);expect(await context.cookies()).toEqual([]);await context.close();
 }
});
test('withdrawing while the GTM response is delayed prevents its queued events from executing',async({context,page})=>{
 let release;const hold=new Promise(resolve=>{release=resolve;});const requests=[];await configured(context,requests,hold);
 await page.goto('/bishops-stortford/');await page.getByRole('button',{name:'Accept analytics',exact:true}).click();
 await expect.poll(()=>requests.filter(r=>r.url.includes('/gtm.js')).length).toBe(1);
 await page.getByRole('button',{name:'Analytics choices',exact:true}).click();
 await Promise.all([page.waitForEvent('load'),page.getByRole('button',{name:'Reject analytics',exact:true}).click()]);
 release();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 expect(requests.filter(r=>r.url.includes('/g/collect'))).toEqual([]);expect(await context.cookies()).toEqual([]);
 expect(await page.evaluate(()=>window.dataLayer)).toBeUndefined();await expect(page.locator('#analytics-consent')).toBeHidden();
});
