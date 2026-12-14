export const CATEGORY_IDS = ['food-drink','shopping','hair-beauty','health-wellbeing','home-gifts','leisure','local-services'];
const INDEPENDENCE = ['all','local','regional-included'];
const VERIFICATION = ['all','supported'];
export function normalizeSearch(value) {
  return String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/&/g,' and ').replace(/['’‘]/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
}
export function isPostcodeQuery(value) {
  return /^(?:[a-z]{1,2}\d[a-z\d]?\s*\d[a-z]{2}|[a-z]{1,2}\d[a-z\d]?)$/i.test(String(value).trim());
}
export function parseState(search = '') {
  const params = search instanceof URLSearchParams ? search : new URLSearchParams(String(search).replace(/^\?/,''));
  const rawQ = (params.get('q') || '').trim();
  const state = {q:rawQ.slice(0,120), category:params.get('category') || 'all', independence:params.get('independence') || 'all', verification:params.get('verification') || 'all', issues:[]};
  if (rawQ.length > 120) state.issues.push('Your search was shortened to 120 characters.');
  if (state.category !== 'all' && !CATEGORY_IDS.includes(state.category)) {
    state.category='all'; state.issues.push('That category is not available. Showing the available categories.');
  }
  if (!INDEPENDENCE.includes(state.independence)) {
    state.independence='all';state.issues.push('That independence filter is not available.');
  }
  if (!VERIFICATION.includes(state.verification)) {
    state.verification='all';state.issues.push('That review filter is not available.');
  }
  const location=params.get('location');
  if(location && location!=='bishops-stortford') state.issues.push('Only Bishop’s Stortford is available in this directory.');
  return state;
}
export function stateToSearch(state) {
  const params=new URLSearchParams();
  if(state.q?.trim()) params.set('q',state.q.trim().slice(0,120));
  for(const key of ['category','independence','verification']) if(state[key] && state[key]!=='all') params.set(key,state[key]);
  return params.size ? '?'+params.toString() : '';
}
function score(row, query, tokens) {
  const names=[row.name,...(row.aliases || [])].map(normalizeSearch);
  const cats=normalizeSearch((row.categoryLabels || []).join(' '));
  const tags=normalizeSearch((row.tags || []).join(' '));
  const description=normalizeSearch(row.description);
  const haystack=[...names,cats,tags,description,normalizeSearch(row.locationText)].join(' ');
  if (!tokens.every(token=>haystack.includes(token))) return -1;
  if(names.includes(query)) return 100;
  if(names.some(n=>n.startsWith(query))) return 90;
  if(names.some(n=>tokens.every(t=>n.includes(t)))) return 80;
  if(tokens.every(t=>cats.includes(t))) return 60;
  if(tokens.every(t=>tags.includes(t))) return 50;
  return 20;
}
export function filterBusinesses(rows, state) {
  const query=normalizeSearch(state.q);
  const postcode=isPostcodeQuery(state.q);
  const issues=[...(state.issues || [])];
  if(postcode) return {results:[],postcode,issues};
  const scored=rows.filter(row=>{
    if(state.category && state.category!=='all' && !row.categoryIds.includes(state.category)) return false;
    if(state.independence==='local' && row.independence!=='local') return false;
    if(state.independence==='regional-included' && !['local','regional'].includes(row.independence)) return false;
    if(state.verification==='supported' && !row.supported) return false;
    return true;
  }).map(row=>({row,rank:query?score(row,query,query.split(' ')):0}))
    .filter(v=>v.rank>=0)
    .sort((a,b)=>b.rank-a.rank || a.row.name.localeCompare(b.row.name,'en-GB',{sensitivity:'base'}) || a.row.id-b.row.id);
  return {results:scored.map(v=>v.row),postcode,issues};
}
