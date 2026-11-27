import {chromium} from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
 for(const width of [320,1440]) {
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.goto('http://127.0.0.1:4173/bishops-stortford/businesses/the-gents-barber-club/');
  await page.screenshot({path:'.qa/screenshots/gents-barber-club-'+width+'.png',fullPage:true});
  await page.close();
 }
 const page=await browser.newPage({viewport:{width:390,height:900}});
 await page.goto('http://127.0.0.1:4173/bishops-stortford/?q=unmatchedzzzz');
 await page.locator('#empty-state').waitFor({state:'visible'});
 await page.screenshot({path:'.qa/screenshots/empty-390.png',fullPage:true});
 await page.goto('http://127.0.0.1:4173/');
 await page.keyboard.press('Tab');
 await page.screenshot({path:'.qa/screenshots/keyboard-focus-390.png',fullPage:true});
 await page.goto('http://127.0.0.1:4173/bishops-stortford/?q=coffee+lab');
 await page.getByText('About Coffee Lab',{exact:true}).click();
 await page.locator('[data-business-id="3"] .source-record summary').click();
 await page.setViewportSize({width:320,height:900});
 await page.screenshot({path:'.qa/screenshots/original-record-320.png',fullPage:true});
 await page.goto('http://127.0.0.1:4173/bishops-stortford/?q=coffee+lab');
 await page.getByText('More filters',{exact:true}).click();
 await page.locator('#directory-search').focus();
 await page.screenshot({path:'.qa/screenshots/filters-clean-320.png',fullPage:true});
} finally { await browser.close(); }
