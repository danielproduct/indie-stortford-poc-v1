import {allocateProfileSlugs,eligibleBusiness,eligibleCategory,pagePolicy,releaseEnabled,businessEntity,publicationApproved,robotsText} from './publication-policy.mjs';
export function buildDirectory({site,locations,categories,records,categoryPages=[],profileSlugs={}}) {
 for(const category of categoryPages) {
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category.slug) || !locations.some(loc=>loc.id===category.locationId))throw new Error('Unsafe/unknown category route: '+category.id);
 }
 const categoryKeys=categoryPages.map(c=>c.locationId+'/'+c.slug);
 if(new Set(categoryKeys).size!==categoryKeys.length)throw new Error('Duplicate category route');
 const slugs=allocateProfileSlugs(records,profileSlugs);
 const allowed=new Set(site.allowedLocationIds || []);
 const visibleLocations=locations.filter(loc=>allowed.has(loc.id) && loc.status==='published' && (site.mode==='review' || releaseEnabled(site) && publicationApproved({...loc,publicationStatus:loc.status},site) && records.some(row=>row.locationId===loc.id && eligibleBusiness(site,row))));
 const normalized=records.map(row=>{
  const loc=locations.find(loc=>loc.id===row.locationId);
  if(row.profileEligible && profileSlugs[row.id]!==slugs[row.id])throw new Error('Persist a national slug reservation before enabling profile: '+row.id);
  const profileUrl=row.profileEligible?'/business/'+slugs[row.id]+'/':null;
  if(row.profileEligible && row.profileUrl!==profileUrl)throw new Error('Profile URL must match reserved national route: '+row.id);
  return {...row,profileUrl,locationName:loc?.name,locationUrl:loc?'/'+loc.slug+'/':null};
 });
 const businesses=normalized.filter(row=>visibleLocations.some(loc=>loc.id===row.locationId) && eligibleBusiness(site,row));
 const clientIndex=businesses.map(row=>({id:row.id,name:row.name,aliases:row.aliases,categoryIds:row.categoryIds,categoryLabels:row.categoryIds.map(id=>categories.find(c=>c.id===id)?.label || id),tags:row.tags,description:row.description,locationText:row.locationName,independence:row.independence,supported:row.supported}));
 const publishedLocations=visibleLocations.map(loc=>({...loc,businesses:businesses.filter(row=>row.locationId===loc.id).sort((a,b)=>a.name.localeCompare(b.name,'en-GB',{sensitivity:'base'})||a.id-b.id),clientIndex:clientIndex.filter(row=>businesses.find(b=>b.id===row.id).locationId===loc.id),categories:categories.filter(cat=>businesses.some(row=>row.locationId===loc.id && row.categoryIds.includes(cat.id)))}));
 const categoryCollections=categoryPages.filter(category=>eligibleCategory(site,category,publishedLocations.find(loc=>loc.id===category.locationId),businesses)).map(category=>({...category,path:'/'+publishedLocations.find(loc=>loc.id===category.locationId).slug+'/'+category.slug+'/',location:publishedLocations.find(loc=>loc.id===category.locationId),businesses:category.businessIds.map(id=>businesses.find(row=>row.id===id))}));
 for(const loc of publishedLocations)loc.categoryPages=categoryCollections.filter(c=>c.locationId===loc.id).map(c=>({path:c.path,title:c.title}));
 const profiles=businesses.filter(row=>row.profileEligible).map(row=>({...row,entity:businessEntity(site,row)}));
 const pages=[...['/','/about/','/contact/','/privacy/'].map(path=>({path,kind:path==='/contact/'?'contact':path==='/privacy/'?'privacy':'support'})),...publishedLocations.map(loc=>({path:'/'+loc.slug+'/',kind:'town'})),...profiles.map(row=>({path:row.profileUrl,kind:'profile'})),...categoryCollections.map(c=>({path:c.path,kind:'category'}))].map(page=>({...page,...pagePolicy(site,page)}));
 const redirects=profiles.map(row=>({from:row.locationUrl+'businesses/'+row.slug+'/',to:row.profileUrl,status:301}));
 return {schemaVersion:2,site,locations,publishedLocations,categories,records:normalized,businesses,profiles,clientIndex,categoryCollections,pages,analyticsPaths:pages.map(p=>p.path),sitemap:pages.filter(p=>p.indexable),redirects,robotsText:robotsText(site)};
}
