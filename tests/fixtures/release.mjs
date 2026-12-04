import fs from 'node:fs';
const read=name=>JSON.parse(fs.readFileSync(new URL('../../data/'+name+'.json',import.meta.url)));
export function releaseFixture() {
 const inputs={site:read('site'),locations:read('locations'),categories:read('categories'),records:read('businesses'),categoryPages:read('category-pages'),profileSlugs:read('profile-slugs')};
 // Synthetic permissions ONLY. Real source decisions and dates are never written.
 inputs.site={...inputs.site,mode:'release',operatorApproved:true};inputs.locations[0].publicationApprovedAt='2026-11-27';
 for(const row of inputs.records)if([41,42].includes(row.id)){row.publicationStatus='published';row.publicationApprovedAt='2026-11-27';row.lastReviewedAt='2026-11-27';}else row.candidateIncluded=false;
 inputs.categoryPages[1]={...inputs.categoryPages[1],publicationStatus:'published',publicationApprovedAt:'2026-11-27',meaningfulContentApproved:true,title:'Barber appointments in Bishop’s Stortford',description:'An editorially approved single-business appointment guide fixture.',editorialContext:'FIXTURE ONLY: one recorded barber with a booking link; this guide does not compare multiple barbers.',businessIds:[41]};
 return inputs;
}
