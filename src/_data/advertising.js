import fs from 'node:fs';
import {validateAdvertising} from '../../lib/advertising-contract.mjs';
export default function(){const read=name=>JSON.parse(fs.readFileSync(new URL('../../data/'+name+'.json',import.meta.url),'utf8'));return validateAdvertising(read('advertising'),read('site'));}
