// One source of truth for visibility, canonical routes and indexability.
const hasDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
export const releaseEnabled = site => site.mode === 'release' && site.operatorApproved === true;
export const publicationApproved = (row,site) => row.publicationStatus === 'published' && hasDate(row.publicationApprovedAt) && (!site || row.publicationApprovedAt<=site.reviewDate);
export function allocateProfileSlugs(records, reserved = {}) {
 const result={...reserved}, used=new Set(Object.values(result));
 if(used.size!==Object.keys(result).length) throw new Error('Duplicate reserved national profile slug');
 for(const row of [...records].sort((a,b)=>a.id-b.id)) {
  if(result[row.id]) continue;
  let slug=row.slug;
  if(used.has(slug)) slug=row.slug+'-'+row.locationId;
  if(used.has(slug)) slug += '-'+row.id;
  while(used.has(slug)) slug += '-'+row.id;
  result[row.id]=slug;used.add(slug);
 }
 return result;
}
export function pagePolicy(site,{kind='support',published=true,path}={}) {
 const error=kind==='error';
 const indexable=!error && releaseEnabled(site) && published && !['privacy','contact'].includes(kind);
 return {visible:!error && (site.mode==='review' || releaseEnabled(site) && published),indexable,robots:indexable?'index, follow':'noindex, nofollow',canonical:error?null:site.baseUrl+path};
}
export function eligibleBusiness(site,row) {
 return row.candidateIncluded && row.publicationStatus!=='archived' && (site.mode==='review' || releaseEnabled(site) && publicationApproved(row,site) && row.supported && hasDate(row.lastReviewedAt) && row.lastReviewedAt<=site.reviewDate);
}
export function categorySupportsBusiness(category,row) {
 if(category.id==='barbers')return row.category==='Barber';
 if(category.id==='cafes')return row.category.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes('cafe');
 return false; // New category semantics require an explicit contract extension.
}
export function eligibleCategory(site,category,location,businesses) {
 return releaseEnabled(site) && !!location && publicationApproved(category,site) && !!category.title?.trim() && !!category.description?.trim() && !!category.editorialContext?.trim() && category.meaningfulContentApproved===true && category.businessIds?.length>0 && category.businessIds.every(id=>businesses.some(row=>row.id===id && row.locationId===location.id && row.supported && categorySupportsBusiness(category,row) && publicationApproved(row,site) && hasDate(row.lastReviewedAt) && row.lastReviewedAt<=site.reviewDate));
}
export function businessEntity(site,row) {
 if(!releaseEnabled(site) || !eligibleBusiness(site,row) || !row.address || !row.postcode || !row.profileEligible) return null;
 const type=row.category==='Pet Shop / Pet Supplies'?'PetStore':row.category==='Barber'?'HealthAndBeautyBusiness':'LocalBusiness';
 return {'@type':type,'@id':site.baseUrl+row.profileUrl+'#business',name:row.name,url:site.baseUrl+row.profileUrl,description:row.description,address:{'@type':'PostalAddress',streetAddress:row.address,addressLocality:row.locationName,postalCode:row.postcode},...(row.websiteUrl?{sameAs:[row.websiteUrl]}:{})};
}
export function robotsText(site) {
 if(!releaseEnabled(site))return 'User-agent: *\nDisallow: /\n';
 return ['User-agent: Googlebot','User-agent: bingbot','User-agent: OAI-SearchBot','User-agent: PerplexityBot','Allow: /','','User-agent: *','Disallow: /','','User-agent: GPTBot','Disallow: /','','User-agent: ClaudeBot','Disallow: /','','User-agent: Google-Extended','Disallow: /','','User-agent: CCBot','Disallow: /','','# Named search crawlers are allowed. Training crawlers and unlisted bots remain disallowed.','Sitemap: '+site.baseUrl+'/sitemap.xml',''].join('\n');
}
