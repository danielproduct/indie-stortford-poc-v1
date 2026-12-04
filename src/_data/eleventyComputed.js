import {pagePolicy} from '../../lib/publication-policy.mjs';
export default {
 title: data=> data.business ? data.business.name+' in '+data.business.locationName : data.categoryPage ? data.categoryPage.title : data.location ? 'Independent businesses in '+data.location.name : data.title,
 description: data=>data.business?.description || data.categoryPage?.description || data.location?.description || data.description,
 seo: data=>pagePolicy(data.directory.site,{path:data.page.url,kind:data.page.url==='/404.html'?'error':data.page.url==='/privacy/'?'privacy':data.page.url==='/contact/'?'contact':'support'})
};
