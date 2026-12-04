import { structuredData } from './lib/structured-data.mjs';
import { safeJson } from './lib/data-contract.mjs';
export default function (config) {
  config.setNunjucksEnvironmentOptions({ autoescape: true });
  config.addFilter('json', safeJson);
  config.addFilter('structuredData', structuredData);
  config.addFilter('categoryLabel', id => ({'food-drink':'Food & drink',shopping:'Shopping','hair-beauty':'Hair & beauty','health-wellbeing':'Health & wellbeing','home-gifts':'Home & gifts',leisure:'Leisure & entertainment','local-services':'Local services'}[id] || id));
  config.addPassthroughCopy({ 'src/assets': 'assets', 'lib/discovery.mjs': 'assets/discovery.mjs' });
  return { dir: { input: 'src', output: 'dist', includes: '_includes', data: '_data' }, templateFormats: ['njk','html','11ty.js'] };
}
