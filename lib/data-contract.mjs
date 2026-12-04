import {eligibleBusiness,publicationApproved,releaseEnabled} from './publication-policy.mjs';
export const CATEGORY_IDS=['food-drink','shopping','hair-beauty','health-wellbeing','home-gifts','leisure','local-services'];
export const PUBLICATION_STATES=['draft','review','published','archived'];
export function safeJson(value) {
  return JSON.stringify(value).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
}
export function safeHttps(value) {
  if(value===null || value===undefined || value==='') return null;
  const url=new URL(value);
  if(url.protocol!=='https:' || url.username || url.password) throw new Error('Only credential-free HTTPS links are allowed');
  return url.href;
}
export function safeMailto(value,email) {
  const url=new URL(value);
  if(url.protocol!=='mailto:' || decodeURIComponent(url.pathname)!==email || url.hash ||
    [...url.searchParams.keys()].some(key=>!['subject','body'].includes(key)) ||
    /[\r\n]/.test(url.searchParams.get('subject') || '')) throw new Error('Only approved enquiry email links are allowed');
  return url.href;
}
export function validateDirectory(directory, baseline, {release=false}={}) {
  const errors=[], ids=new Set(), slugs=new Set();
  const releaseRequested=release || directory.site.mode==='release';
  const records=directory.records || directory.businesses;
  const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const locationSlugs=new Set(),locationKeys=new Set();
  for(const loc of directory.locations) {
    if(!slugPattern.test(loc.id) || !slugPattern.test(loc.slug) || locationKeys.has(loc.id) || locationSlugs.has(loc.slug) || !PUBLICATION_STATES.includes(loc.status)) errors.push('Invalid/duplicate location: '+loc.id);
    locationKeys.add(loc.id);locationSlugs.add(loc.slug);
  }
  try {
    const base=new URL(directory.site.baseUrl);
    const localReview=directory.site.mode==='review' && base.protocol==='http:' && ['127.0.0.1','localhost'].includes(base.hostname);
    if((base.protocol!=='https:' && !localReview) || base.username || base.password || base.pathname!=='/' || base.search || base.hash) throw new Error('Unsafe base URL');
  } catch { errors.push('Unsafe site baseUrl'); }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(directory.site.email)) errors.push('Invalid enquiry email');
  try { if(!safeHttps(directory.site.feedbackUrl)) throw new Error('Missing feedback'); } catch { errors.push('Unsafe site feedbackUrl'); }
  try { safeMailto(directory.site.enquiryUrl,directory.site.email); } catch { errors.push('Unsafe site enquiryUrl'); }
  const original=new Map(baseline.businesses.map(row=>[row.id,row]));
  const locationIds=new Set(directory.locations.map(row=>row.id));
  const categoryIds=new Set(directory.categories.map(row=>row.id));
  if(original.size!==42) errors.push('42-record preservation baseline failed');
  for(const row of records) {
    if(!Number.isInteger(row.id) || row.id<1 || ids.has(row.id) || slugs.has(row.locationId+'/'+row.slug))errors.push('Invalid/duplicate id or slug: '+row.id);
    ids.add(row.id);slugs.add(row.locationId+'/'+row.slug);
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug))errors.push('Unsafe slug: '+row.id);
    if(original.has(row.id) && JSON.stringify(row.legacy)!==JSON.stringify(original.get(row.id)))errors.push('Original field changed or missing: '+row.id);
    if(!row.name || !row.description || !row.classification)errors.push('Required business information missing: '+row.id);
    if(!row.categoryIds.length || row.categoryIds.some(id=>!categoryIds.has(id)))errors.push('Invalid categories: '+row.id);
    if(!locationIds.has(row.locationId))errors.push('Unknown business location: '+row.id);
    if(!PUBLICATION_STATES.includes(row.publicationStatus))errors.push('Invalid publication state: '+row.id);
    for(const key of ['websiteUrl','bookingUrl','mapUrl'])try{safeHttps(row[key]);}catch{errors.push('Unsafe '+key+': '+row.id);}
    for(const source of row.sources || [])try{if(!safeHttps(source.url))throw new Error('Missing source');}catch{errors.push('Unsafe source: '+row.id);}
    try { safeMailto(row.enquiryUrl,directory.site.email); } catch { errors.push('Unsafe enquiryUrl: '+row.id); }
    const location=directory.locations.find(loc=>loc.id===row.locationId);
    const expectedProfile=location && row.profileUrl && /^\/business\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(row.profileUrl) ? row.profileUrl : null;
    if(row.profileEligible ? !expectedProfile || row.profileUrl!==expectedProfile : row.profileUrl!==null) errors.push('Invalid profile URL: '+row.id);
    if(directory.site.mode==='review' && row.profileEligible && ![41,42].includes(row.id)) errors.push('Profile approval needed: '+row.id);
    if(row.detailId!=='business-'+row.id) errors.push('Invalid business anchor: '+row.id);
    const lat=row.latitude,lon=row.longitude;
    if((lat===null)!==(lon===null))errors.push('Coordinate pair required: '+row.id);
    if(lat!==null && (!Number.isFinite(lat)||lat < -90||lat>90||!Number.isFinite(lon)||lon < -180||lon>180||!row.coordinateSource||!row.coordinateVerifiedAt))errors.push('Verified coordinate source/pair required: '+row.id);
    if(!Number.isFinite(row.x)||row.x<0||row.x>100||!Number.isFinite(row.y)||row.y<0||row.y>100)errors.push('Invalid schematic position: '+row.id);
    if(row.supported && row.assertionStatus!=='supported')errors.push('Evidence state mismatch: '+row.id);
    if(row.supported && (!row.evidenceRecordedAt || !row.evidenceText))errors.push('Evidence metadata required: '+row.id);
    if([41,42].includes(row.id) && !row.supported)errors.push('Later evidence must be retained: '+row.id);
    if(original.has(row.id) && ![41,42].includes(row.id) && row.supported && !row.reviewDecision)errors.push('Evidence promotion requires an explicit editorial decision: '+row.id);
    for(const key of ['lastReviewedAt','evidenceRecordedAt','publicationApprovedAt']) {
      if(row[key] && (!/^\d{4}-\d{2}-\d{2}$/.test(row[key]) || (Number.isNaN(Date.parse(row[key])) || new Date(row[key]).toISOString().slice(0,10)!==row[key]) || row[key]>directory.site.reviewDate))errors.push('Invalid/future '+key+': '+row.id);
    }
    if(releaseRequested && row.candidateIncluded && (row.publicationStatus!=='published' || !row.publicationApprovedAt))errors.push('Editorial publication decision needed: '+row.id);
  }
  for(const row of baseline.businesses) {
    if(!ids.has(row.id)) errors.push('Missing legacy id: '+row.id);
    if(directory.site.mode==='review' && !directory.businesses.some(b=>b.id===row.id && b.candidateIncluded && b.publicationStatus!=='archived')) errors.push('Legacy candidate listing withheld: '+row.id);
  }
  const urls=directory.profiles.map(row=>row.profileUrl);
  if(new Set(urls).size!==urls.length)errors.push('Duplicate national profile URL');
  const expectedProfiles=directory.businesses.filter(row=>row.profileEligible).map(row=>row.id).sort((a,b)=>a-b);
  const actualProfiles=directory.profiles.map(row=>row.id).sort((a,b)=>a-b);
  if(JSON.stringify(expectedProfiles)!==JSON.stringify(actualProfiles)) errors.push('Profiles must match eligible candidate records');
  const allowed=new Set(directory.site.allowedLocationIds || ['bishops-stortford']);
  for(const loc of directory.publishedLocations)if(!allowed.has(loc.id))errors.push('Location publication approval needed: '+loc.id);
  for(const row of directory.businesses)if(!directory.publishedLocations.some(loc=>loc.id===row.locationId))errors.push('Draft location leaked: '+row.id);
  for(const id of directory.site.mode==='review'?[41,42]:[])if(!directory.profiles.some(row=>row.id===id))errors.push('Supported profile missing: '+id);
  if(releaseRequested) {
    if(!releaseEnabled(directory.site))errors.push('Release configuration and operator approval are required');
    // The current national/home navigation promises this explicit launch town.
    const launchId='bishops-stortford';
    const launch=directory.locations.find(loc=>loc.id===launchId);
    const visibleLaunch=directory.publishedLocations.find(loc=>loc.id===launchId);
    const approvedTown=loc=>loc && allowed.has(loc.id) && publicationApproved({...loc,publicationStatus:loc.status},directory.site);
    if(!approvedTown(launch) || !visibleLaunch || !visibleLaunch.businesses?.some(row=>row.locationId===launchId && eligibleBusiness(directory.site,row) && directory.businesses.some(visible=>visible.id===row.id && visible.locationId===launchId))) {
      errors.push('Release requires approved Bishop’s Stortford launch town with an eligible visible business selection');
    }
    for(const row of records.filter(row=>row.candidateIncluded)) {
      const town=directory.locations.find(loc=>loc.id===row.locationId);
      const visibleTown=directory.publishedLocations.find(loc=>loc.id===row.locationId);
      const visible=directory.businesses.some(item=>item.id===row.id && item.locationId===row.locationId) && visibleTown?.businesses?.some(item=>item.id===row.id);
      if(!eligibleBusiness(directory.site,row) || !approvedTown(town) || !visible)errors.push('Selected release record must be eligible and visible in an approved town: '+row.id);
    }
  }
  if(directory.site.mode!=='review' && directory.site.mode!=='release')errors.push('Unknown build mode');
  if(directory.site.mode==='review' && !directory.site.robots.includes('noindex'))errors.push('Review output must be noindex');
  if(errors.length)throw new Error(errors.join('\n'));
  return {businesses:directory.businesses.length,preservedLegacyIds:42,locations:directory.publishedLocations.length,profiles:directory.profiles.length};
}
