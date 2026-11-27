import fs from 'node:fs';
import { safeHttps, validateDirectory } from '../lib/data-contract.mjs';
import { normalizeSearch } from '../lib/discovery.mjs';
const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url),'utf8'));
const baseline=read('../data/preservation-baseline.json');
if(fs.existsSync(new URL('../data/businesses.json',import.meta.url)))throw new Error('Baseline already migrated. Edit data/businesses.json; do not overwrite curated data.');
const locations=read('../data/locations.json');
const categories=read('../data/categories.json');
const mapping={
1:['food-drink','leisure'],2:['food-drink'],3:['food-drink'],4:['food-drink'],5:['shopping'],6:['home-gifts'],7:['shopping'],8:['hair-beauty'],9:['home-gifts'],10:['food-drink'],11:['food-drink'],12:['food-drink','shopping'],13:['health-wellbeing'],14:['food-drink'],15:['food-drink'],16:['food-drink'],17:['food-drink'],18:['food-drink'],19:['food-drink'],20:['food-drink'],21:['food-drink'],22:['food-drink'],23:['food-drink'],24:['food-drink'],25:['food-drink'],26:['food-drink'],27:['food-drink'],28:['food-drink','shopping'],29:['food-drink','shopping'],30:['shopping'],31:['home-gifts'],32:['shopping'],33:['shopping'],34:['home-gifts'],35:['shopping','local-services'],36:['shopping'],37:['shopping','local-services'],38:['shopping'],39:['food-drink'],40:['food-drink','shopping'],41:['hair-beauty'],42:['shopping']
};
const email='danielthenews@gmail.com';
function enquiryUrl(business) {
 const subject='Discover Independents | '+(business?'Correction: '+business.name:'Business enquiry');
 const body=business?'Listing ID: '+business.id+'\nBusiness: '+business.name+'\nWhat should we correct?\n':
 'Business name:\nBusiness address:\nBusiness website or social media:\nWhat would you like to share or correct?\n';
 return 'mailto:'+email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
}
const site={
 name:'Discover Independents',mode:'review',baseUrl:'http://127.0.0.1:4173',
 robots:'noindex, nofollow',email,operatorApproved:false,sourceCommit:baseline.sourceCommit,
 feedbackUrl:'https://docs.google.com/forms/d/e/1FAIpQLSedYda8zfHdKll_BTI8QBj7o9Xx86jO32GnyeT_-n5ucp_q-w/viewform',
 enquiryUrl:enquiryUrl(null),reviewDate:'2026-11-27',adsEnabled:false,analyticsEnabled:false
};
const businesses=baseline.businesses.map(legacy=>{
 const supported=[41,42].includes(legacy.id);
 const slug=normalizeSearch(legacy.name).replaceAll(' ','-');
 const date=legacy.id===41?'2026-11-09':legacy.id===42?'2026-11-16':null;
 const sourceUrls=[...new Set((legacy.evidence.match(/https:\/\/[^\s]+/g)||[]).map(url=>url.replace(/[.,;)]$/,'')))];
 if(legacy.id===41 && legacy.bookingUrl)sourceUrls.push(legacy.bookingUrl);
 return {
   id:legacy.id,legacyId:legacy.id,name:legacy.name,slug,aliases:[],locationId:'bishops-stortford',
   category:legacy.category,categoryIds:mapping[legacy.id],tags:legacy.category.split('/').map(s=>s.trim()),
   description:legacy.reason,classification:legacy.class,
   independence:legacy.class.toLowerCase().includes('local')?'local':legacy.class.toLowerCase().includes('regional')?'regional':'qualified',
   supported,assertionStatus:supported?'supported':'unreviewed',
   verificationLabel:legacy.id===41?'First-hand evidence recorded 9 November 2026':legacy.id===42?'Owner submission and public evidence recorded 16 November 2026':'Supporting evidence review pending',
   evidenceText:legacy.evidence,evidenceRecordedAt:date,lastReviewedAt:null,reverifiedForCandidate:false,
   sources:sourceUrls.map(url=>({label:url.includes('company-information')?'Companies House entity record':url.includes('booksy.com')?'Existing Booksy listing':'Published business source',url:safeHttps(url)})),
   address:legacy.address||null,postcode:legacy.id===42?'CM23 5RG':null,
   latitude:null,longitude:null,websiteUrl:safeHttps(legacy.websiteUrl),bookingUrl:safeHttps(legacy.bookingUrl),
   mapUrl:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(legacy.address || legacy.name+" Bishop's Stortford"),
   enquiryUrl:enquiryUrl(legacy),profileEligible:supported,
   profileUrl:supported?'/bishops-stortford/businesses/'+slug+'/':null,
   detailId:'business-'+legacy.id,x:legacy.x,y:legacy.y,conditional:legacy.conditional,
   publicationStatus:'review',candidateIncluded:true,publicationApprovedAt:null,
   legacy
 };
});
const clientIndex=businesses.map(row=>({
 id:row.id,name:row.name,aliases:row.aliases,categoryIds:row.categoryIds,
 categoryLabels:row.categoryIds.map(id=>categories.find(c=>c.id===id).label),
 tags:row.tags,description:row.description,locationText:"Bishop's Stortford",
 independence:row.independence,supported:row.supported
}));
const directory={schemaVersion:1,site,locations,publishedLocations:locations.filter(location=>location.status==='published'),categories,businesses,profiles:businesses.filter(row=>row.profileEligible),clientIndex};
validateDirectory(directory,baseline);
fs.writeFileSync(new URL('../src/_data/directory.json',import.meta.url),JSON.stringify(directory,null,2)+'\n');
const reconcile={
 sourceCommit:baseline.sourceCommit,status:'local-candidate; not a publication approval',originalRecords:42,
 originalFieldChanges:[],publicationApproved:false,
 changes:businesses.map(row=>({id:row.id,name:row.name,categoryIds:row.categoryIds,sourceClassification:row.classification,filterMembership:row.independence,evidenceBasis:row.supported?'preserved dated evidence':'legacy assertion, duplicated description is not evidence',sourceEvidenceRecordedAt:row.evidenceRecordedAt,publicationStatus:row.publicationStatus,candidateIncluded:true,requiresEditorialReview:true})),
 pendingNameChecks:[{id:9,currentName:'Stok Florist',candidateName:'Stock Florist'},{id:11,currentName:'Paise Wine Bar',candidateName:'Paisà Wine Bar'},{id:21,currentName:'Onlyra Greek Bakehouse',candidateName:'Olyra Greek Bakehouse'}],
 notes:['Original names and fields remain unchanged. Candidate name corrections are not applied.','Dated evidence for records 41 and 42 is preserved, not newly reverified.','All 42 records remain visible in the isolated candidate. Release requires separate record-level editorial approval.','Normalized categories use existing descriptions and categories. No business facts or coordinates are fabricated.']
};
fs.writeFileSync(new URL('../data/reconciliation.json',import.meta.url),JSON.stringify(reconcile,null,2)+'\n');
console.log('Prepared 42 preserved candidate records, 1 published-location target and 2 eligible profiles.');

fs.writeFileSync(new URL('../data/businesses.json',import.meta.url),JSON.stringify(businesses,null,2)+'\n');
fs.writeFileSync(new URL('../data/site.json',import.meta.url),JSON.stringify({...site,allowedLocationIds:['bishops-stortford']},null,2)+'\n');
