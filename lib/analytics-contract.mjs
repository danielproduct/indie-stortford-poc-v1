export function validateAnalytics(config, site) {
 if (!config || typeof config.enabled !== 'boolean') throw new Error('Analytics enabled must be a boolean');
 for (const [key, pattern] of [['containerId', /^GTM-[A-Z0-9]{6,16}$/], ['measurementId', /^G-[A-Z0-9]{6,20}$/]]) {
  const value = config[key];
  if (value !== null && (typeof value !== 'string' || !pattern.test(value) || /TEST|EXAMPLE|XXXX|PLACEHOLDER/.test(value))) throw new Error('Invalid analytics ' + key);
  if (config.enabled && !value) throw new Error('Enabled analytics requires actual Google IDs');
 }
 if (site && site.analyticsEnabled !== config.enabled) throw new Error('Site and analytics enabled flags must agree');
 if (site?.adsEnabled) throw new Error('Advertising is not approved');
 return config;
}
