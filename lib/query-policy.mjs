// Local contract model only. This does not apply any hosted response header.
export function matchesReleaseQueryRule(input) {
 const url=new URL(input);
 return url.hostname==='discoverindependents.co.uk' && url.pathname==='/bishops-stortford/' && url.search.length>1;
}
