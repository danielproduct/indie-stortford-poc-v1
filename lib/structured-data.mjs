export function structuredData(data) {
 const {directory,business,location,categoryPage,page,title}=data,site=directory.site,base=site.baseUrl,path=page.url;
 if(path==='/404.html')return {'@context':'https://schema.org','@graph':[]};
 const url=base+path,website=base+'/#website',organization=base+'/#organization';
 const graph=[{'@type':'Organization','@id':organization,name:site.name,url:base+'/'},{'@type':'WebSite','@id':website,name:site.name,url:base+'/',publisher:{'@id':organization}}];
 const crumbs=[{name:'Home',item:base+'/'}];
 if(business)crumbs.push({name:business.locationName,item:base+business.locationUrl},{name:business.name,item:url});
 else if(categoryPage)crumbs.push({name:categoryPage.location.name,item:base+'/'+categoryPage.location.slug+'/'},{name:categoryPage.title,item:url});
 else if(path!=='/')crumbs.push({name:title,item:url});
 if(path!=='/')graph.push({'@type':'BreadcrumbList','@id':url+'#breadcrumbs',itemListElement:crumbs.map((c,i)=>({'@type':'ListItem',position:i+1,...c}))});
 const collection=categoryPage || (data.isDirectory?location:null);
 if(collection) {
  const listId=url+'#list';
  graph.push({'@type':'CollectionPage','@id':url+'#page',url,name:title,description:data.description,isPartOf:{'@id':website},mainEntity:{'@id':listId}});
  graph.push({'@type':'ItemList','@id':listId,name:title,numberOfItems:collection.businesses.length,itemListElement:collection.businesses.map((row,i)=>({'@type':'ListItem',position:i+1,name:row.name,url:base+(row.profileEligible?row.profileUrl:row.locationUrl+'#business-'+row.id)}))});
 }else graph.push({'@type':'WebPage','@id':url+'#page',url,name:title,description:data.description,isPartOf:{'@id':website},...(business?.entity?{mainEntity:{'@id':business.entity['@id']}}:{})});
 if(business?.entity)graph.push(business.entity);
 return {'@context':'https://schema.org','@graph':graph};
}
