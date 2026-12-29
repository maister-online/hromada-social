import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? '.';
const enginePath = join(root, 'src/game/engine.ts');
let engine = readFileSync(enginePath, 'utf8');
const audioAnchor = '  const audio = new ReserveAudio();';
const shotAnchor = '    audio.playRifleShot(inside);';
if (engine.includes('crossbowShotAudio')) {
  console.log('Crossbow shot audio is already installed.');
  process.exit(0);
}
if (engine.split(audioAnchor).length !== 2) throw new Error('Could not uniquely locate ReserveAudio initialization.');
if (engine.split(shotAnchor).length !== 2) throw new Error('Could not uniquely locate the actual crossbow firing event.');
engine = engine.replace(audioAnchor, audioAnchor + `
  const crossbowShotAudio = new Audio(new URL('./crossbow-shot.mp3', window.location.href).href);
  crossbowShotAudio.preload = 'auto';
`);
engine = engine.replace('    const inside = isInsideManorBounds(px, pz, py) || isInsideCaveBounds(px, pz);\\n', '');
engine = engine.replace(shotAnchor, `    crossbowShotAudio.currentTime = 0;
    void crossbowShotAudio.play().catch((error) => console.warn('[Reserve Hunt] Crossbow shot audio failed:', error));`);
writeFileSync(enginePath, engine);
console.log('Crossbow audio connected to triggerFire after ammo validation and immediately before projectile creation.');
