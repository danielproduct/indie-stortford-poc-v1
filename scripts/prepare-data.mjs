import fs from 'node:fs';
import { validateDirectory } from '../lib/data-contract.mjs';
import { validateAnalytics } from '../lib/analytics-contract.mjs';
const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url),'utf8'));
const baseline=read('../data/preservation-baseline.json');
const site=read('../data/site.json');
validateAnalytics(read('../data/analytics.json'),site);
const locations=read('../data/locations.json');
const categories=read('../data/categories.json');
const records=read('../data/businesses.json');
const allowed=new Set(locations.filter(location=>location.status==='published').map(location=>location.id));
const businesses=records.filter(row=>row.candidateIncluded && allowed.has(row.locationId) && row.publicationStatus!=='archived').map(row=>{
 const location=locations.find(l=>l.id===row.locationId);
 return {...row,locationName:location.name,locationUrl:'/'+location.slug+'/'};
});
const clientIndex=businesses.map(row=>({
 id:row.id,name:row.name,aliases:row.aliases,categoryIds:row.categoryIds,
 categoryLabels:row.categoryIds.map(id=>categories.find(c=>c.id===id)?.label || id),
 tags:row.tags,description:row.description,locationText:row.locationName,
 independence:row.independence,supported:row.supported
}));
const publishedLocations=locations.filter(location=>location.status==='published').map(location=>({
 ...location,businesses:businesses.filter(row=>row.locationId===location.id).sort((a,b)=>a.name.localeCompare(b.name,'en-GB',{sensitivity:'base'}) || a.id-b.id),
 clientIndex:clientIndex.filter(row=>businesses.find(b=>b.id===row.id).locationId===location.id),
 categories:categories.filter(cat=>businesses.some(row=>row.locationId===location.id && row.categoryIds.includes(cat.id)))
}));
const directory={schemaVersion:1,site,locations,publishedLocations,categories,records,businesses,profiles:businesses.filter(row=>row.profileEligible),clientIndex};
validateDirectory(directory,baseline);
fs.mkdirSync(new URL('../src/_data/',import.meta.url),{recursive:true});
fs.writeFileSync(new URL('../src/_data/directory.json',import.meta.url),JSON.stringify(directory,null,2)+'\n');
console.log('Prepared '+businesses.length+' candidate records, '+publishedLocations.length+' location and '+directory.profiles.length+' profiles.');
