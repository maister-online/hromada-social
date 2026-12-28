import { readFileSync, writeFileSync } from 'node:fs';

const enginePath = 'src/game/engine.ts';
let engine = readFileSync(enginePath, 'utf8');

// The installer names the cloned GLB node differently across its generated source.
// Select the clone whose variable or template name identifies it as the bolt/arrow.
const cloneLines = [...engine.matchAll(/const\s+([A-Za-z_$][\w$]*)\s*=\s*([^;\n]*\.clone\(true\))\s*;/g)];
// The installer clones the GLB node named Bolt_Arrow into a generic variable
// (currently "visual") from the already-resolved projectile template.
const cloneMatch = cloneLines.find((m) => /bolt|arrow|projectile/i.test(m[1] + ' ' + m[2]))
  ?? cloneLines.find((m) => /template\.clone\(true\)/i.test(m[2]));
if (!cloneMatch) {
  throw new Error('Crossbow bolt clone not found. Clone candidates: ' + cloneLines.map((m) => m[0]).join(' | '));
}
const projectileName = cloneMatch[1];
if (!engine.includes(`${projectileName}.scale.multiplyScalar(3.4);`)) {
  engine = engine.replace(cloneMatch[0], `${cloneMatch[0]}\n      ${projectileName}.scale.multiplyScalar(3.4); // Enlarge the complete GLB bolt hierarchy.`);
}

const directionMatch = engine.match(/([A-Za-z_$][\w$]*)\.getWorldDirection\((_projectileDirection)\)\.normalize\(\);/);
if (!directionMatch) {
  throw new Error('Crossbow camera aim direction was not found; refusing an unaligned arrow build.');
}
const cameraName = directionMatch[1];
const directionName = directionMatch[2];
const aimCode = `${directionMatch[0]}
      const crossbowAimOrigin = new THREE.Vector3();
      ${cameraName}.getWorldPosition(crossbowAimOrigin);
      const crossbowAimPoint = crossbowAimOrigin.addScaledVector(${directionName}, 100);
      rifle.muzzlePoint.getWorldPosition(_projectileStart);
      ${directionName}.subVectors(crossbowAimPoint, _projectileStart).normalize(); // Aim from the muzzle through the exact center of the sight.
`;
if (!engine.includes('crossbowAimPoint')) engine = engine.replace(directionMatch[0], aimCode);
if (!engine.includes('crossbowAimPoint')) throw new Error('Sight-line convergence patch was not applied.');
console.log('Crossbow arrow direction corrected: muzzle-to-center-sight trajectory.');

if (!/9\.81/.test(engine)) throw new Error('Expected projectile gravity constant not found.');
engine = engine.replace(/9\.81/g, '2.0'); // Reduce bolt drop at normal hunting distances.

writeFileSync(enginePath, engine);
console.log('Crossbow bolt upgraded: GLB projectile clone enlarged, sight-line convergence, flatter flight.');
