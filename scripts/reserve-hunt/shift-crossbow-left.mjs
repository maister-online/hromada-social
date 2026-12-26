import { readFileSync, writeFileSync } from 'node:fs';

const path = 'src/game/weaponViewmodel.ts';
let source = readFileSync(path, 'utf8');
const from = 'crossbowMount.position.set(0.22, -0.18, -0.72);';
const to = 'crossbowMount.position.set(-0.08, -0.18, -0.72);';
if (!source.includes(from)) throw new Error('Expected crossbow mount position not found; refusing to patch.');
source = source.replace(from, to);
writeFileSync(path, source);
console.log('Crossbow viewmodel shifted left: x=0.22 -> x=-0.08 (0.30 world units).');
