import fs from 'node:fs';
import {validateFeatures} from '../../lib/advertising-contract.mjs';
export default function(){return validateFeatures(JSON.parse(fs.readFileSync(new URL('../../data/features.json',import.meta.url),'utf8')));}
