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
  '    const template = rifle.projectileTemplate;\n    if (!template) return; // Wait for the original GLB arrow; never consume a phantom bolt.',
  '    const template = rifle.projectileTemplate;\n    if (!template) {\n      // A tap during GLB loading is queued instead of being silently discarded.\n      pendingCrossbowFire = true;\n      return;\n    }',
  'queued fire while the supplied bolt loads'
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
engine = replaceOnce(
  engine,
  "    reloadButton.addEventListener('click', activateTouchAction(() => triggerReload()));",
  "    reloadButton.addEventListener('pointerdown', (event) => { event.preventDefault(); event.stopPropagation(); if (state === 'playing') triggerReload(); });",
  'mobile reload pointer handler'
);
if (!engine.includes("fireButton.addEventListener('pointerdown'") ||
    !engine.includes("reserve-crossbow-ready") ||
    !engine.includes('pendingCrossbowFire = true')) {
  throw new Error('Crossbow mobile/readiness patch verification failed.');
}
writeFileSync(enginePath, engine);
console.log('Crossbow firing repaired: mobile pointer input, queued shot during GLB loading, and one real Bolt_Arrow per shot.');
