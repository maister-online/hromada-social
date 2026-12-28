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
if (engine.includes('  const MAG_SIZE = 5;')) {
  engine = replaceOnce(engine, '  const MAG_SIZE = 5;', '  const MAG_SIZE = 1;', 'single-bolt crossbow magazine');
} else if (!engine.includes('  const MAG_SIZE = 1;')) {
  throw new Error('Crossbow magazine size is neither the expected default nor the one-bolt setting.');
}
const reloadAmmoAnchor = '        ammo += take;\\n        reserveAmmo -= take;';
if (engine.includes(reloadAmmoAnchor) && !engine.includes('if (rifle.boltArrow) rifle.boltArrow.visible = true;')) {
  engine = replaceOnce(engine, reloadAmmoAnchor, reloadAmmoAnchor + '\\n        if (rifle.boltArrow) rifle.boltArrow.visible = true;', 'restore mounted bolt after automatic reload');
}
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
  '    const template = fallbackCrossbowBolt; // Use a deterministic visible arrow; do not depend on GLB child transforms.',
  'deterministic fallback arrow independent of GLB transforms'
);

// Keep the projectile slow enough to remain visible on a phone and nearly flat toward the sight.
const speedPattern = /(velocity:\s*[A-Za-z_$][\w$]*\.clone\(\)\.multiplyScalar\()\s*[^)]+(\s*\))/;
const speedMatch = engine.match(speedPattern);
if (!speedMatch) {
  const candidates = engine.split('\n').filter((line) => /velocity:/.test(line) && /multiplyScalar/.test(line));
  throw new Error('Crossbow velocity expression not found. Candidate lines: ' + candidates.join(' | '));
}
engine = engine.replace(speedPattern, '$1' + '28' + '$2');
// improve-crossbow-bolt.mjs already lowers the installer gravity from 9.81 to 2.0.
// Do not assume a particular generated variable name or dt expression here.
engine = replaceOnce(
  engine,
  '  };\n\n  const triggerInteract = () => {',
  '  };\n\n  // Complete one queued shot as soon as the supplied Bolt_Arrow is ready.\n  window.addEventListener(\'reserve-crossbow-ready\', () => {\n    if (pendingCrossbowFire && state === \'playing\') {\n      pendingCrossbowFire = false;\n      fireCooldown = 0;\n      triggerFire();\n    }\n  }, { once: true });\n\n  const triggerInteract = () => {',
  'crossbow-ready queued-shot handler'
);
engine = replaceOnce(
  engine,
  "    fireButton.addEventListener('click', activateTouchAction(() => { audio.unlock(); triggerFire(); }));",
  "    let lastFireInputAt = -Infinity;\n    const fireFromPointer = (event: PointerEvent) => { event.preventDefault(); event.stopPropagation(); const now = performance.now(); if (now - lastFireInputAt < 420) return; lastFireInputAt = now; if (state === 'playing') { audio.unlock(); triggerFire(); } };\n    // One native Pointer Event path for Android touch and desktop pen/mouse.\n    fireButton.addEventListener('pointerdown', fireFromPointer, { passive: false });\n    // Keyboard activation remains available; ignore the synthetic click after a pointer tap.\n    fireButton.addEventListener('click', (event: MouseEvent) => { event.preventDefault(); event.stopPropagation(); if (performance.now() - lastFireInputAt < 420) return; lastFireInputAt = performance.now(); if (state === 'playing') { audio.unlock(); triggerFire(); } });",
  'mobile fire pointer and click fallback handlers'
);
// The installer replaces triggerFire itself with the full physical Bolt_Arrow spawn,
// swept-collision and projectile-physics flow. Start the next one-arrow reload after that shot.
const reloadFireStart = engine.indexOf('  const triggerFire = () => {');
const reloadFireEnd = engine.indexOf('\n  };', reloadFireStart);
if (reloadFireStart < 0 || reloadFireEnd < 0) throw new Error('Could not isolate the complete crossbow triggerFire function.');
const reloadFireBody = engine.slice(reloadFireStart, reloadFireEnd);
if (!reloadFireBody.includes('crossbowProjectiles.push({') || !reloadFireBody.includes('projectileMesh')) {
  throw new Error('triggerFire does not create a physical arrow; refusing to build a sound-only crossbow.');
}
if (!reloadFireBody.includes('Automatically load the next arrow')) {
  engine = engine.slice(0, reloadFireEnd) + '\n    triggerReload(); // Automatically load the next arrow after every shot.' + engine.slice(reloadFireEnd);
}

if (!engine.includes("fireButton.addEventListener('pointerdown'") ||
    !engine.includes("fireButton.addEventListener('click'") ||
    !engine.includes('crossbowProjectiles.push({') ||
    !engine.includes('Automatically load the next arrow') ||
    !engine.includes("reserve-crossbow-ready") ||
    !engine.includes('fallbackCrossbowBolt') ||
    !engine.includes('const template = fallbackCrossbowBolt;') ||
    !engine.includes('const MAG_SIZE = 1;') ||
    !engine.includes('if (rifle.boltArrow) rifle.boltArrow.visible = true;')) {
  throw new Error('Crossbow mobile/readiness patch verification failed.');
}
writeFileSync(enginePath, engine);
console.log('Crossbow firing repaired: deterministic visible arrow, sight-aligned flight, mobile pointer input, and automatic reload.');
