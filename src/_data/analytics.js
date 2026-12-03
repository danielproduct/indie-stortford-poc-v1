import fs from 'node:fs';
import { validateAnalytics } from '../../lib/analytics-contract.mjs';
export default function () {
 const read = name => JSON.parse(fs.readFileSync(new URL('../../data/' + name + '.json', import.meta.url), 'utf8'));
 return validateAnalytics(read('analytics'), read('site'));
}
