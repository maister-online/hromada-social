import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2];
const modelPath = process.argv[3];
const modulePath = process.argv[4];
if (!root || !modelPath || !modulePath || !existsSync(modelPath) || !existsSync(modulePath)) {
  throw new Error('Usage: install-zombies.mjs <unpacked-project> <zombie.glb> <zombies.ts>');
}
const replaceOnce = (source, before, after, label) => {
  if (!source.includes(before)) throw new Error('Missing patch anchor (' + label + '): ' + before.slice(0, 100));
  return source.replace(before, after);
};

const enginePath = join(root, 'src/game/engine.ts');
let engine = readFileSync(enginePath, 'utf8');
if (engine.includes("from './zombies'")) throw new Error('Zombie integration already exists; refusing to patch twice.');
engine = replaceOnce(engine,
  "import { createWeaponViewmodel } from './weaponViewmodel';",
  "import { createWeaponViewmodel } from './weaponViewmodel';\nimport { ZombieSystem } from './zombies';", 'engine import');
engine = replaceOnce(engine,
  '  const baseFlickerIntensities = allFlickerLights.map((l) => l.intensity);',
  '  const baseFlickerIntensities = allFlickerLights.map((l) => l.intensity);\n  const zombieSystem = new ZombieSystem(scene, allColliders);', 'zombie system creation');
engine = replaceOnce(engine,
  '        const hits = _raycaster.intersectObjects(allBulletBlockers, true);\n        if (hits.length > 0) {',
  '        const zombieHit = zombieSystem.intersect(_raycaster);\n        const hits = _raycaster.intersectObjects(allBulletBlockers, true);\n        if (zombieHit && (!hits.length || zombieHit.distance < hits[0].distance)) {\n          projectile.mesh.position.copy(zombieHit.point);\n          zombieSystem.hit(zombieHit.object);\n          scene.remove(projectile.mesh);\n          crossbowProjectiles.splice(i, 1);\n          continue;\n        }\n        if (hits.length > 0) {', 'projectile collision');
engine = replaceOnce(engine,
  '    camera.rotation.z = (Math.random() - 0.5) * shake * 0.018;',
  "    camera.rotation.z = (Math.random() - 0.5) * shake * 0.018;\n\n    zombieSystem.update(dt, px, py, pz, state === 'playing', (damage) => {\n      if (state !== 'playing') return;\n      health = Math.max(0, health - damage);\n      shakeTrauma = Math.min(1, shakeTrauma + 0.22);\n      if (health <= 0) {\n        health = 0;\n        state = 'gameover';\n        document.body.dataset.state = 'gameover';\n        keys.clear();\n        touchMoveX = 0;\n        touchMoveY = 0;\n        sprinting = false;\n        aiming = false;\n        draggingLook = false;\n        document.exitPointerLock?.();\n        audio.setPaused(true);\n        pushHudSnapshot();\n        window.parent.postMessage({ type: 'reserve-hunt-hospitalize' }, window.location.origin);\n      }\n    });\n    if (state !== 'playing') return;", 'player damage and death state');
engine = replaceOnce(engine, "    if (state === 'paused') return;", "    if (state !== 'playing') return;", 'freeze player after death');
engine = replaceOnce(engine,
  "    audio.unlock();\n    state = 'playing';",
  "    audio.unlock();\n    zombieSystem.unlockAudio();\n    health = 100;\n    zombieSystem.reset();\n    state = 'playing';", 'reset health and zombie wave on new game');
engine = replaceOnce(engine,
  '      audio.dispose();\n      tex.dispose();',
  '      zombieSystem.dispose();\n      audio.dispose();\n      tex.dispose();', 'engine cleanup');
writeFileSync(enginePath, engine);

const typesPath = join(root, 'src/game/types.ts');
let types = readFileSync(typesPath, 'utf8');
types = replaceOnce(types, "export type GameState = 'title' | 'playing' | 'paused';", "export type GameState = 'title' | 'playing' | 'paused' | 'gameover';", 'game state type');
writeFileSync(typesPath, types);

const appPath = join(root, 'src/App.tsx');
let app = readFileSync(appPath, 'utf8');
app = replaceOnce(app,
  '      {hud.state === \'paused\' && (\n        <PauseModal\n          hud={hud}\n          onResume={() => engineRef.current?.setPaused(false)}\n          onRestart={() => engineRef.current?.restartGame()}\n          onTitle={() => engineRef.current?.returnToTitle()}\n          onSetWeather={(w) => engineRef.current?.setWeather(w)}\n          onSetQuality={(q) => engineRef.current?.setQualityTier(q)}\n        />\n      )}',
  '      {hud.state === \'paused\' && (\n        <PauseModal\n          hud={hud}\n          onResume={() => engineRef.current?.setPaused(false)}\n          onRestart={() => engineRef.current?.restartGame()}\n          onTitle={() => engineRef.current?.returnToTitle()}\n          onSetWeather={(w) => engineRef.current?.setWeather(w)}\n          onSetQuality={(q) => engineRef.current?.setQualityTier(q)}\n        />\n      )}\n\n      {hud.state === \'gameover\' && (\n        <div role="dialog" aria-modal="true" aria-label="Поразка" className="fixed inset-0 z-40 flex items-center justify-center bg-[#050708]/85 p-5">\n          <div className="hud-panel w-full max-w-md p-7 text-center text-[#e7efe9]">\n            <div className="text-xs uppercase tracking-[0.24em] text-[#c47b70]">Заповідник «Рівненський»</div>\n            <h2 className="mt-3 font-display text-4xl font-semibold">Ти загинув</h2>\n            <p className="mt-3 text-sm leading-relaxed text-[#b9c9c2]">Зомбі тебе наздогнали. Спробуй ще раз або повернися до головного меню.</p>\n            <div className="mt-7 flex flex-col gap-2 sm:flex-row">\n              <button type="button" onClick={() => engineRef.current?.restartGame()} className="flex-1 bg-[#dca24b] px-5 py-3 text-sm font-semibold uppercase tracking-wider text-[#101614]">Спробувати знову</button>\n              <button type="button" onClick={() => engineRef.current?.returnToTitle()} className="flex-1 border border-[#b9ccc4]/25 bg-[#172427] px-5 py-3 text-sm font-semibold uppercase tracking-wider text-[#e4eee8]">До меню</button>\n            </div>\n          </div>\n        </div>\n      )}', 'game over screen');
writeFileSync(appPath, app);

const hudPath = join(root, 'src/components/HudOverlay.tsx');
let hud = readFileSync(hudPath, 'utf8');
const hudAnchor = "            {hud.currentLandmark ?? 'Заповідник «Рівненський»'}\n          </div>\n        </div>";
const hudReplacement = "            {hud.currentLandmark ?? 'Заповідник «Рівненський»'}\n          </div>\n          <div className=\"mt-1 flex items-center gap-1.5\" aria-label=\"Здоров’я\">\n            <span className=\"text-[9px] uppercase tracking-wider text-[#d8b0a9] hud-text-shadow\">Здоров’я</span>\n            <div className=\"h-1.5 w-16 sm:w-24 bg-[#0a1012]/80 border border-[#b9ccc4]/20 overflow-hidden\">\n              <div className=\"h-full bg-[#b95d55] transition-[width] duration-150\" style={{ width: String(hud.health) + '%' }} />\n            </div>\n          </div>\n        </div>";
hud = replaceOnce(hud, hudAnchor, hudReplacement, 'health HUD');
writeFileSync(hudPath, hud);

const cssAnchor = "    'body[data-state=\"title\"] [data-reserve-touch-controls], body[data-state=\"paused\"] [data-reserve-touch-controls] { display:none; }',";
engine = readFileSync(enginePath, 'utf8');
engine = replaceOnce(engine, cssAnchor,
  "    'body[data-state=\"title\"] [data-reserve-touch-controls], body[data-state=\"paused\"] [data-reserve-touch-controls], body[data-state=\"gameover\"] [data-reserve-touch-controls] { display:none; }',",
  'hide touch controls after death');
writeFileSync(enginePath, engine);

mkdirSync(join(root, 'src/game'), { recursive: true });
copyFileSync(modulePath, join(root, 'src/game/zombies.ts'));
mkdirSync(join(root, 'public/zombies'), { recursive: true });
copyFileSync(modelPath, join(root, 'public/zombies/zombie.glb'));
console.log('Zombie system installed: 15 fixed one-life spawns, distance-based awareness, corrected attack/locomotion states, player death screen, and health HUD.');
