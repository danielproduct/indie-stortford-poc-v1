(() => {
 'use strict';
 const panel = document.getElementById('analytics-consent');
 const choices = document.getElementById('analytics-choices');
 const current = document.getElementById('consent-current');
 let config;
 try { config = JSON.parse(document.getElementById('analytics-config').textContent); } catch { return; }
 const enabled = config.enabled === true && /^GTM-[A-Z0-9]{6,16}$/.test(config.containerId) && /^G-[A-Z0-9]{6,20}$/.test(config.measurementId);
 const KEY = 'di.analytics-choice.v1';
 const MAX_AGE = 180 * 24 * 60 * 60 * 1000;
 const events = new Set(['location_view','search_submit','category_select','business_open','outbound_click','suggestion_click','no_results']);
 const categories = new Set(['all','food-drink','shopping','hair-beauty','health-wellbeing','home-gifts','leisure','local-services']);
 const actions = new Set(['website','booking','map','feedback','email','suggestion','correction','profile','details']);
 let consent = 'unknown';
 let loaded = false;
 let returnFocus = null;
 const close = document.getElementById('analytics-close');
 const knownPaths = new Set(['/','/about/','/privacy/','/contact/','/404.html','/bishops-stortford/','/bishops-stortford/businesses/the-gents-barber-club/','/bishops-stortford/businesses/fin-and-fur/']);
 const bucket = count => count === 0 ? '0' : count <= 5 ? '1-5' : count <= 20 ? '6-20' : '21+';
 // Static build context is used instead of the visitor's URL, title or referrer.
 const page = {
  di_page_location: '', di_page_referrer: '', di_page_title: String(config.pageTitle || 'Discover Independents').slice(0,120),
  di_location_id: config.locationId === 'bishops-stortford' ? config.locationId : 'none'
 };
 try {
  const url = new URL(config.pageLocation);
  if (url.origin === 'https://discoverindependents.co.uk' && knownPaths.has(url.pathname) && location.pathname === url.pathname) page.di_page_location = url.origin + url.pathname;
 } catch { /* Invalid build context leaves analytics inactive. */ }
 function payload(name, params = {}) {
  if (params.businessId !== undefined && (!Number.isInteger(params.businessId) || params.businessId < 1 || params.businessId > 42)) return null;
  if (params.categoryId !== undefined && !categories.has(params.categoryId)) return null;
  if (params.actionType !== undefined && !actions.has(params.actionType)) return null;
  if (params.searchType !== undefined && !['empty','keyword','postcode'].includes(params.searchType)) return null;
  if (params.resultCount !== undefined && (!Number.isInteger(params.resultCount) || params.resultCount < 0 || params.resultCount > 42)) return null;
  return {
   event: 'di_event', di_event_name: name, ...page,
   di_business_id: params.businessId === undefined ? 'none' : String(params.businessId),
   di_category_id: params.categoryId || 'none', di_action_type: params.actionType || 'none',
   di_result_bucket: params.resultCount === undefined ? 'none' : bucket(params.resultCount), di_search_type: params.searchType || 'none'
  };
 }
 function send(name, params) {
  if (!enabled || !page.di_page_location || consent !== 'accepted' || !loaded) return false;
  const event = payload(name, params);
  if (!event) return false;
  window.dataLayer.push(event);
  return true;
 }
 window.DIAnalytics = Object.freeze({track(name, params) { return events.has(name) ? send(name, params) : false; }});
 if (!enabled || !page.di_page_location) return;
 function readChoice() {
  try {
   const saved = JSON.parse(localStorage.getItem(KEY));
   if (saved?.version === 1 && ['accepted','rejected'].includes(saved.choice) && Number.isFinite(saved.at) && saved.at <= Date.now() && Date.now() - saved.at < MAX_AGE) return saved.choice;
  } catch { /* Unavailable or invalid storage must never imply permission. */ }
  return 'unknown';
 }
 function saveChoice(choice) {
  try { localStorage.setItem(KEY, JSON.stringify({version:1, choice, at:Date.now()})); return true; } catch { return false; }
 }
 function clearCookies() {
  const names = ['_ga', '_ga_' + config.measurementId.slice(2)];
  const domains = ['', location.hostname, '.' + location.hostname];
  const parts = location.hostname.split('.');
  while (parts.length > 2) { parts.shift(); domains.push('.' + parts.join('.')); }
  for (const name of names) for (const domain of domains) {
   document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax' + (domain ? '; domain=' + domain : '');
  }
 }
 function start() {
  if (consent !== 'accepted') return;
  window['ga-disable-' + config.measurementId] = false;
  if (loaded) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  const command = function () { window.dataLayer.push(arguments); };
  command('consent', 'default', {analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  command('set', 'ads_data_redaction', true);
  command('set', 'url_passthrough', false);
  command('consent', 'update', {analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  // No All Pages tag: the Google tag must initialize only from this consented event.
  window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
  window.dataLayer.push({event:'di_analytics_ready', ...page});
  send('page_view');
  if (page.di_location_id !== 'none') send('location_view');
  if (Number.isInteger(config.businessId)) send('business_open', {businessId:config.businessId,actionType:'profile'});
  const script = document.createElement('script');
  script.id = 'di-google-container'; script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = 'https://www.googletagmanager.com/gtm.js?id=' + config.containerId;
  document.head.append(script);
 }
 function showPanel(focus = false) {
  current.textContent = consent === 'accepted' ? 'Analytics is currently accepted. Reject to withdraw permission and reload this page.' : consent === 'rejected' ? 'Analytics is currently rejected.' : '';
  panel.hidden = false;
  close.hidden = !focus;
  if (focus) { returnFocus = document.activeElement; document.getElementById('consent-heading').focus(); }
 }
 function choose(choice) {
  const wasLoaded = loaded;
  consent = choice;
  const persisted = saveChoice(choice);
  panel.hidden = true;
  if (returnFocus) { returnFocus.focus(); returnFocus = null; }
  if (choice === 'accepted') start();
  else {
   // A quota/write failure must not retain a readable old acceptance if removal works.
   if (!persisted) { try { localStorage.removeItem(KEY); } catch { /* Current-page opt-out still applies. */ } }
   window['ga-disable-' + config.measurementId] = true;
   clearCookies();
   if (wasLoaded && persisted) location.reload();
   else if (wasLoaded) {
    current.textContent = 'Analytics is off for this page. Your browser could not save this choice.';
    panel.hidden = false;
   }
  }
 }
 function cancelChoice() { panel.hidden = true; if (returnFocus) { returnFocus.focus(); returnFocus = null; } }
 close.addEventListener('click', cancelChoice);
 panel.addEventListener('keydown', event => { if (event.key === 'Escape' && returnFocus) { event.preventDefault(); cancelChoice(); } });
 choices.hidden = false;
 choices.addEventListener('click', () => showPanel(true));
 for (const button of document.querySelectorAll('[data-analytics-choice]')) button.addEventListener('click', () => choose(button.dataset.analyticsChoice));
 consent = readChoice();
 if (consent === 'accepted') start();
 else { clearCookies(); if (consent === 'unknown') showPanel(); }
 // Consent revoked in another tab also stops this page and unloads its tags.
 window.addEventListener('storage', event => {
  if (event.key !== KEY && event.key !== null) return;
  const next = readChoice();
  if (next !== 'accepted' && loaded) {
   consent = next; window['ga-disable-' + config.measurementId] = true; clearCookies(); location.reload();
  }
 });
 document.addEventListener('click', event => {
  const link = event.target.closest('a[data-analytics-action]');
  if (!link) return;
  const action = link.dataset.analyticsAction;
  if (action === 'profile') return; // Profile page load records the open once.
  const id = Number(link.closest('[data-business-id], [data-profile-business-id]')?.dataset.businessId || link.closest('[data-profile-business-id]')?.dataset.profileBusinessId);
  const params = {actionType:action};
  if (id) params.businessId = id;
  send(['suggestion','correction','email'].includes(action) ? 'suggestion_click' : action === 'profile' ? 'business_open' : 'outbound_click', params);
 });
 document.addEventListener('toggle', event => {
  if (event.target.matches?.('.business-disclosure[open]')) send('business_open', {businessId:Number(event.target.closest('[data-business-id]').dataset.businessId),actionType:'details'});
 }, true);
})();
