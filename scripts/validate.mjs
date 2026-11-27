import fs from 'node:fs';
import { validateDirectory } from '../lib/data-contract.mjs';
const directory=JSON.parse(fs.readFileSync(new URL('../src/_data/directory.json',import.meta.url),'utf8'));
const baseline=JSON.parse(fs.readFileSync(new URL('../data/preservation-baseline.json',import.meta.url),'utf8'));
console.log('Validated candidate:', validateDirectory(directory,baseline));
