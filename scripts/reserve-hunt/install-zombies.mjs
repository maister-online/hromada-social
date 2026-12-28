import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2];
const modelPath = process.argv[3];
const modulePath = process.argv[4];
if (!root || !modelPath || !modulePath || !existsSync(modelPath) || !existsSync(modulePath)) {
  throw new Error('Usage: install-zombies.mjs <unpacked-project> <zombie.glb> <zombies.ts>');
}
const enginePath = join(root, 'src/game/engine.ts');
let engine = readFileSync(enginePath, 'utf8');
if (engine.includes("from './zombies'")) throw new Error('Zombie integration already exists; refusing to patch twice.');
const replacements = [
  ["import { createWeaponViewmodel } from './weaponViewmodel';", "import { createWeaponViewmodel } from './weaponViewmodel';\nimport { ZombieSystem } from './zombies';"],
  ["  const baseFlickerIntensities = allFlickerLights.map((l) => l.intensity);", "  const baseFlickerIntensities = allFlickerLights.map((l) => l.intensity);\n  const zombieSystem = new ZombieSystem(scene, allColliders);"],
  ["        const hits = _raycaster.intersectObjects(allBulletBlockers, true);\n        if (hits.length > 0) {", "        const zombieHit = zombieSystem.intersect(_raycaster);\n        const hits = _raycaster.intersectObjects(allBulletBlockers, true);\n        if (zombieHit && (!hits.length || zombieHit.distance < hits[0].distance)) {\n          projectile.mesh.position.copy(zombieHit.point);\n          zombieSystem.hit(zombieHit.object);\n          scene.remove(projectile.mesh);\n          crossbowProjectiles.splice(i, 1);\n          continue;\n        }\n        if (hits.length > 0) {"],
  ["    camera.rotation.z = (Math.random() - 0.5) * shake * 0.018;", "    camera.rotation.z = (Math.random() - 0.5) * shake * 0.018;\n\n    zombieSystem.update(dt, px, py, pz, state === 'playing', (damage) => {\n      health = Math.max(0, health - damage);\n      shakeTrauma = Math.min(1, shakeTrauma + 0.22);\n    });"],
  ["      audio.dispose();\n      tex.dispose();", "      zombieSystem.dispose();\n      audio.dispose();\n      tex.dispose();"],
];
for (const [before, after] of replacements) {
  if (!engine.includes(before)) throw new Error('Missing engine integration point: ' + before.slice(0, 80));
  engine = engine.replace(before, after);
}
writeFileSync(enginePath, engine);

const hudPath = join(root, 'src/components/HudOverlay.tsx');
let hud = readFileSync(hudPath, 'utf8');
const hudAnchor = "            {hud.currentLandmark ?? 'Заповідник «Рівненський»'}\n          </div>\n        </div>";
const hudReplacement = "            {hud.currentLandmark ?? 'Заповідник «Рівненський»'}\n          </div>\n          <div className=\"mt-1 flex items-center gap-1.5\" aria-label=\"Здоров’я\">\n            <span className=\"text-[9px] uppercase tracking-wider text-[#d8b0a9] hud-text-shadow\">Здоров’я</span>\n            <div className=\"h-1.5 w-16 sm:w-24 bg-[#0a1012]/80 border border-[#b9ccc4]/20 overflow-hidden\">\n              <div className=\"h-full bg-[#b95d55] transition-[width] duration-150\" style={{ width: String(hud.health) + '%' }} />\n            </div>\n          </div>\n        </div>";
if (!hud.includes(hudAnchor)) throw new Error('Missing HUD health insertion point.');
hud = hud.replace(hudAnchor, hudReplacement);
writeFileSync(hudPath, hud);

mkdirSync(join(root, 'src/game'), { recursive: true });
copyFileSync(modulePath, join(root, 'src/game/zombies.ts'));
mkdirSync(join(root, 'public/zombies'), { recursive: true });
copyFileSync(modelPath, join(root, 'public/zombies/zombie.glb'));
console.log('Zombie system installed: rigged model, animation state machine, spawn, pursuit, attack, damage, projectile hits, and health HUD.');
