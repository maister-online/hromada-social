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

const directionMatch = engine.match(/([A-Za-z_$][\w$]*)\.getWorldDirection\(direction\);/);
if (directionMatch) {
  const cameraName = directionMatch[1];
  const aimCode = `${directionMatch[0]}\n      const crossbowAimOrigin = new THREE.Vector3();\n      ${cameraName}.getWorldPosition(crossbowAimOrigin);\n      const crossbowAimPoint = crossbowAimOrigin.addScaledVector(direction, 100);\n      direction.subVectors(crossbowAimPoint, ${projectileName}.position).normalize(); // Align the bolt path with the sight center.\n`;
  if (!engine.includes('crossbowAimPoint')) engine = engine.replace(directionMatch[0], aimCode);
  if (!engine.includes('crossbowAimPoint')) throw new Error('Sight-line convergence patch was not applied.');
  console.log('Crossbow aim direction now converges from the muzzle onto the camera sight line.');
} else {
  console.log('Sight-line convergence patch skipped: this imported build uses center-screen Raycaster aiming.');
}

if (!/9\.81/.test(engine)) throw new Error('Expected projectile gravity constant not found.');
engine = engine.replace(/9\.81/g, '2.0'); // Reduce bolt drop at normal hunting distances.

writeFileSync(enginePath, engine);
console.log('Crossbow bolt upgraded: GLB projectile clone enlarged, sight-line convergence, flatter flight.');
