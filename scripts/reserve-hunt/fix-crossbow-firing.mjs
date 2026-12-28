import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? '.';
const enginePath = join(root, 'src/game/engine.ts');
const weaponPath = join(root, 'src/game/weaponViewmodel.ts');

function replaceOnce(source, from, to, label) {
  const count = source.split(from).length - 1;
  if (count !== 1) throw new Error(`Expected one ${label} anchor, found ${count}; refusing unsafe patch.`);
  return source.replace(from, to);
}

let weapon = readFileSync(weaponPath, 'utf8');
weapon = replaceOnce(
  weapon,
  '    projectileTemplate.visible = true;\n    projectileTemplate.traverse((node) => { node.visible = true; });',
  '    projectileTemplate.visible = true;\n    projectileTemplate.traverse((node) => { node.visible = true; });\n    // Notify the engine only after the real GLB bolt is fully ready.\n    window.dispatchEvent(new Event(\'reserve-crossbow-ready\'));',
  'crossbow projectile-ready notification'
);
writeFileSync(weaponPath, weapon);

let engine = readFileSync(enginePath, 'utf8');
engine = replaceOnce(
  engine,
  '  const crossbowProjectiles: CrossbowProjectile[] = [];',
  '  const crossbowProjectiles: CrossbowProjectile[] = [];\n  let pendingCrossbowFire = false;',
  'pending crossbow fire state'
);
engine = replaceOnce(
  engine,
  '  let pendingCrossbowFire = false;',
  '  let pendingCrossbowFire = false;\n  // Guaranteed fallback projectile: firing never depends on the GLB arrow finishing its load.\n  const fallbackCrossbowBolt = (() => {\n    const bolt = new THREE.Group();\n    const shaftMaterial = new THREE.MeshStandardMaterial({ color: 0x76502e, roughness: 0.78 });\n    const tipMaterial = new THREE.MeshStandardMaterial({ color: 0x9da3a5, metalness: 0.72, roughness: 0.34 });\n    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.38, 8), shaftMaterial);\n    shaft.rotation.x = Math.PI / 2;\n    bolt.add(shaft);\n    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.055, 8), tipMaterial);\n    tip.rotation.x = -Math.PI / 2;\n    tip.position.z = -0.215;\n    bolt.add(tip);\n    const fletchingMaterial = new THREE.MeshStandardMaterial({ color: 0x8b2924, roughness: 0.82 });\n    for (let index = 0; index < 3; index++) {\n      const feather = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.025, 0.07), fletchingMaterial);\n      feather.position.z = 0.145;\n      feather.rotation.z = index * (Math.PI * 2 / 3);\n      bolt.add(feather);\n    }\n    return bolt;\n  })();',
  'fallback projectile independent of GLB loading'
);
engine = replaceOnce(
  engine,
  '    const template = rifle.projectileTemplate;\n    if (!template) return; // Wait for the original GLB arrow; never consume a phantom bolt.',
  '    const template = rifle.projectileTemplate ?? fallbackCrossbowBolt;',
  'always-available fallback bolt'
);
engine = replaceOnce(
  engine,
  '  };\n\n  const triggerInteract = () => {',
  '  };\n\n  // Complete one queued shot as soon as the supplied Bolt_Arrow is ready.\n  window.addEventListener(\'reserve-crossbow-ready\', () => {\n    if (pendingCrossbowFire && state === \'playing\') {\n      pendingCrossbowFire = false;\n      fireCooldown = 0;\n      triggerFire();\n    }\n  }, { once: true });\n\n  const triggerInteract = () => {',
  'crossbow-ready queued-shot handler'
);
engine = replaceOnce(
  engine,
  "    fireButton.addEventListener('click', activateTouchAction(() => { audio.unlock(); triggerFire(); }));",
  "    fireButton.addEventListener('pointerdown', (event) => { event.preventDefault(); event.stopPropagation(); if (state === 'playing') { audio.unlock(); triggerFire(); } });",
  'mobile fire pointer handler'
);
// Find the real arrow-spawn function installed immediately after triggerFire.
// Do not accept a build that only plays a sound and flashes the crossbow.
const projectileHelper = engine.match(/const\\s+([A-Za-z_$][\\w$]*)\\s*=\\s*\\(\\)\\s*=>\\s*\\{[\\s\\S]{0,300}const template = rifle\\.projectileTemplate \\?\\? fallbackCrossbowBolt;/);
if (!projectileHelper) throw new Error('Physical crossbow projectile helper was not found; refusing a sound-only firing build.');
const projectileHelperName = projectileHelper[1];
const fireStart = engine.indexOf('  const triggerFire = () => {');
const fireEnd = engine.indexOf('\\n  };', fireStart);
if (fireStart < 0 || fireEnd < 0) throw new Error('Could not isolate triggerFire for projectile wiring.');
let fireBody = engine.slice(fireStart, fireEnd);
if (!fireBody.includes(projectileHelperName + '();')) {
  const ammoAnchor = '    ammo--;';
  if (fireBody.split(ammoAnchor).length - 1 !== 1) throw new Error('Expected one ammo decrement inside triggerFire.');
  fireBody = fireBody.replace(ammoAnchor, ammoAnchor + '\\n    ' + projectileHelperName + '();');
  engine = engine.slice(0, fireStart) + fireBody + engine.slice(fireEnd);
}
// The crossbow carries one loaded arrow. Reload the next arrow automatically after spawning this one.
const reloadFireStart = engine.indexOf('  const triggerFire = () => {');
const reloadFireEnd = engine.indexOf('\\n  };', reloadFireStart);
const reloadFireBody = engine.slice(reloadFireStart, reloadFireEnd);
if (!reloadFireBody.includes('Automatically load the next arrow')) {
  engine = engine.slice(0, reloadFireEnd) + '\\n    ammo = 0;\\n    triggerReload(); // Automatically load the next arrow after every shot.' + engine.slice(reloadFireEnd);
}

if (!engine.includes("fireButton.addEventListener('pointerdown'") ||
    !engine.includes(projectileHelperName + '();') ||
    !engine.includes('Automatically load the next arrow') ||
    !engine.includes("reserve-crossbow-ready") ||
    !engine.includes('fallbackCrossbowBolt') ||
    !engine.includes('rifle.projectileTemplate ?? fallbackCrossbowBolt')) {
  throw new Error('Crossbow mobile/readiness patch verification failed.');
}
writeFileSync(enginePath, engine);
console.log('Crossbow firing repaired: mobile pointer input, supplied Bolt_Arrow when ready, and guaranteed physical fallback bolt.');
