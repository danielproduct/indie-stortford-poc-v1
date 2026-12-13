export const ADS_TXT='google.com, pub-9760543565113242, DIRECT, f08c47fec0942fa0';
export function validateAdvertising(config,site) {
 if(!config||config.enabled!==false||site.adsEnabled!==false)throw new Error('Ad serving is blocked pending actual site approval, verified certified consent and owner release approval');
 if(config.publisherId!=='ca-pub-9760543565113242'||config.homeSlotId!=='4624104153')throw new Error('Advertising identifiers must match the verified account');
 if(config.siteApproval!=='getting-ready'||config.consentVerified!==false||config.accountCheckedOn!=='2026-12-13')throw new Error('Readiness cannot be asserted without a new account and consent review');
 if(typeof config.showTestPlacement!=='boolean')throw new Error('Test placement flag must be boolean');
 return config;
}
export function validateFeatures(features) {
 if(!features||Object.keys(features).join(',')!=='schematicMap'||typeof features.schematicMap!=='boolean')throw new Error('Schematic map flag must be an explicit boolean');
 return features;
}
