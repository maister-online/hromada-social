import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? '.';
const enginePath = join(root, 'src/game/engine.ts');
const naturePath = join(root, 'src/game/natureBuilder.ts');
let engine = readFileSync(enginePath, 'utf8');
let nature = readFileSync(naturePath, 'utf8');

function replaceExactlyOnce(source, from, to, label) {
  const count = source.split(from).length - 1;
  if (count !== 1) {
    throw new Error(`Expected exactly one ${label} source block, found ${count}; refusing an unsafe atmosphere patch.`);
  }
  return source.replace(from, to);
}

// Tune the actual default misty-dusk preset used by the imported game.
engine = replaceExactlyOnce(
  engine,
  `  misty_dusk: {
    fogColor: 0x4e5658,
    fogDensity: 0.0115,
    skyTop: 0x333c42,
    skyMid: 0x525c61,
    skyHorizon: 0x7c8384,
    cloudLight: 0x8e9698,
    cloudDark: 0x2d3338,
    keyColor: 0xdce2e6,
    keyIntensity: 1.55,
    hemiSky: 0x8c969c,
    hemiGround: 0x272822,
    hemiIntensity: 1.05,
    exposure: 1.08,
    wind: 0.9,
    rain: 0.0,
  },`,
  `  misty_dusk: {
    fogColor: 0x77776c,
    fogDensity: 0.0052,
    skyTop: 0x626d73,
    skyMid: 0x92958b,
    skyHorizon: 0xc49a78,
    cloudLight: 0xa99b87,
    cloudDark: 0x59615e,
    keyColor: 0xffc18b,
    keyIntensity: 1.42,
    hemiSky: 0xb6a38b,
    hemiGround: 0x3b3b2e,
    hemiIntensity: 1.08,
    exposure: 1.08,
    wind: 0.9,
    rain: 0.0,
  },`,
  'default misty-dusk lighting and distance fog'
);

nature = replaceExactlyOnce(
  nature,
  `      uTopColor: { value: new THREE.Color(0x333c42) },
      uMidColor: { value: new THREE.Color(0x525d62) },
      uHorizonColor: { value: new THREE.Color(0x7c8484) },
      uCloudColor: { value: new THREE.Color(0x8e9698) },
      uCloudDark: { value: new THREE.Color(0x2e353a) },`,
  `      uTopColor: { value: new THREE.Color(0x626d73) },
      uMidColor: { value: new THREE.Color(0x92958b) },
      uHorizonColor: { value: new THREE.Color(0xc49a78) },
      uCloudColor: { value: new THREE.Color(0xa99b87) },
      uCloudDark: { value: new THREE.Color(0x59615e) },`,
  'procedural sky gradient and cloud palette'
);

nature = replaceExactlyOnce(
  nature,
  `  const fogMat = new THREE.MeshBasicMaterial({
    map: tex.fogCloudMap,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
    color: 0x9aa2a4,
  });`,
  `  const fogMat = new THREE.MeshBasicMaterial({
    map: tex.fogCloudMap,
    transparent: true,
    opacity: 0.045,
    depthWrite: false,
    side: THREE.DoubleSide,
    color: 0x77776c,
  });`,
  'pale low-ground mist material'
);

if (engine.includes('fogDensity: 0.0115') || nature.includes('opacity: 0.24')) {
  throw new Error('Old heavy dusk fog settings remain after the source patch.');
}

writeFileSync(enginePath, engine);
writeFileSync(naturePath, nature);
console.log('Reserve atmosphere source patched: warm natural dusk, visible horizon, reduced distance fog and 81% less ground-mist opacity; original procedural sky retained, no HDR dome added.');
