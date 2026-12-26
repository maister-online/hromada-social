import { readFileSync, writeFileSync } from 'node:fs';

const enginePath = 'src/game/engine.ts';
let engine = readFileSync(enginePath, 'utf8');

const cloneMatch = engine.match(/const\s+([A-Za-z_$][\w$]*)\s*=\s*[^;]*projectileTemplate\.clone\(true\)\s*;/);
if (!cloneMatch) throw new Error('Crossbow projectile clone anchor not found.');
const projectileName = cloneMatch[1];
if (!engine.includes(`${projectileName}.scale.multiplyScalar(3.4);`)) {
  engine = engine.replace(cloneMatch[0], `${cloneMatch[0]}\n      ${projectileName}.scale.multiplyScalar(3.4); // Make the complete GLB bolt clearly visible in flight.`);
}

const directionMatch = engine.match(/([A-Za-z_$][\w$]*)\.getWorldDirection\(direction\);/);
if (!directionMatch) throw new Error('Camera aim direction anchor not found.');
const cameraName = directionMatch[1];
const aimCode = `${directionMatch[0]}\n      const crossbowAimOrigin = new THREE.Vector3();\n      ${cameraName}.getWorldPosition(crossbowAimOrigin);\n      const crossbowAimPoint = crossbowAimOrigin.addScaledVector(direction, 100);\n      direction.subVectors(crossbowAimPoint, ${projectileName}.position).normalize(); // Converge the bolt path on the center of the sight.\n`;
if (!engine.includes('crossbowAimPoint')) engine = engine.replace(directionMatch[0], aimCode);

if (!engine.includes('crossbowAimPoint')) throw new Error('Sight convergence patch was not applied.');
if (!/9\.81/.test(engine)) throw new Error('Expected physical gravity constant not found.');
engine = engine.replace(/9\.81/g, '2.0'); // Reduce drop so the bolt stays close to the sight line at hunting distances.

writeFileSync(enginePath, engine);
console.log('Crossbow bolt upgraded: 3.4x visual scale, sight-line convergence from muzzle, flatter flight.');
