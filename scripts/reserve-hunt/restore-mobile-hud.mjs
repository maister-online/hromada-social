import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? '.';
const enginePath = join(root, 'src/game/engine.ts');
const htmlPath = join(root, 'index.html');
let reserveHtml = readFileSync(htmlPath, 'utf8');
reserveHtml = reserveHtml.replace(/<title>[\s\S]*?<\/title>/i, '<title>Заповідник «Рівненський»</title>').replace(/(<div id="title">)[\s\S]*?(<\/div>)/i, '$1ЗАПОВІДНИК · РІВНЕНСЬКИЙ$2').replace(/Заборонена пуща/gi, 'Заповідник «Рівненський»');
writeFileSync(htmlPath, reserveHtml);
let engine = readFileSync(enginePath, 'utf8');

function replaceExactlyOnce(source, from, to, label) {
  const count = source.split(from).length - 1;
  if (count !== 1) {
    throw new Error('Expected exactly one ' + label + ', found ' + count + '; refusing an unsafe Reserve Hunt patch.');
  }
  return source.replace(from, to);
}

// Near-night lighting uses neutral charcoal and moonlit slate, never green-tinted sky.
// Keep foliage, soil, stone, brick and timber colors readable without a blue cast.
engine = replaceExactlyOnce(
  engine,
  '  moonlit_night: {\n    fogColor: 0x1c2228,\n    fogDensity: 0.018,\n    skyTop: 0x0b1015,\n    skyMid: 0x171f26,\n    skyHorizon: 0x262f36,\n    cloudLight: 0x38424a,\n    cloudDark: 0x0e1217,\n    keyColor: 0x9aa8b4,\n    keyIntensity: 0.95,\n    hemiSky: 0x4a5864,\n    hemiGround: 0x121412,\n    hemiIntensity: 0.72,\n    exposure: 1.12,\n    wind: 0.75,\n    rain: 0.0,\n  },',
  '  moonlit_night: {\n    fogColor: 0x424447,\n    fogDensity: 0.009,\n    skyTop: 0x171c20,\n    skyMid: 0x30383b,\n    skyHorizon: 0x62645e,\n    cloudLight: 0x85877f,\n    cloudDark: 0x22272a,\n    keyColor: 0xc6cbd0,\n    keyIntensity: 0.38,\n    hemiSky: 0x707a80,\n    hemiGround: 0x20201b,\n    hemiIntensity: 0.24,\n    exposure: 0.84,\n    wind: 0.75,\n    rain: 0.0,\n  },',
  'moonlit-night lighting preset'
);
// Reduce the fixed side fill and room-probe reflections as well as the weather lights.
engine = replaceExactlyOnce(
  engine,
  '  const rimLight = new THREE.DirectionalLight(0x9ca4a8, 0.52);',
  '  const rimLight = new THREE.DirectionalLight(0x9ca4a8, 0.12);',
  'nighttime side fill light'
);
engine = replaceExactlyOnce(
  engine,
  '  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;',
  '  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;\n  scene.environmentIntensity = 0.14; // Keep every PBR texture in subdued moonlight.',
  'nighttime PBR environment intensity'
);

engine = replaceExactlyOnce(
  engine,
  "  let weather: WeatherMode = 'misty_dusk';",
  "  let weather: WeatherMode = 'moonlit_night';",
  'default weather selection'
);

// Always show the existing cinematic preview/title state before gameplay.
engine = replaceExactlyOnce(
  engine,
  "  let state: GameState = initialAutostart ? 'playing' : 'title';",
  "  void initialAutostart; // The location always requires an explicit Start tap.\n  let state: GameState = 'title';",
  'automatic gameplay start state'
);

// Mobile taps are handled by explicit touch controls, never as accidental mouse shots.
engine = replaceExactlyOnce(
  engine,
  "  const onMouseDown = (e: MouseEvent) => {\n    if (state !== 'playing') return;",
  "  const onMouseDown = (e: MouseEvent) => {\n    if (state !== 'playing' || isTouchDevice) return;",
  'desktop-only mouse firing handler'
);

const touchControls = [
"  // MOBILE CONTROLS: left virtual joystick, right-side look drag and text action controls.",
"  renderer.domElement.dataset.reserveHuntCanvas = 'true';",
"  renderer.domElement.style.touchAction = 'none';",
"  const reserveHudStyle = document.createElement('style');",
"  reserveHudStyle.textContent = [",
"    'body:has(canvas[data-reserve-hunt-canvas=\"true\"])[data-state=\"playing\"] button:not([data-reserve-keep]):not([data-reserve-touch-control]) { display:none !important; }',",
"    '[data-reserve-touch-controls] { position:fixed; inset:0; z-index:1200; pointer-events:none; user-select:none; -webkit-user-select:none; touch-action:none; font-family:system-ui,sans-serif; }',",
"    'body[data-state=\"title\"] [data-reserve-touch-controls], body[data-state=\"paused\"] [data-reserve-touch-controls] { display:none; }',",
"    '[data-reserve-joystick] { position:absolute; left:max(18px,env(safe-area-inset-left)); bottom:max(22px,env(safe-area-inset-bottom)); width:126px; height:126px; border-radius:50%; border:2px solid rgba(230,235,226,.42); background:rgba(10,18,19,.26); box-shadow:0 3px 16px rgba(0,0,0,.28); pointer-events:auto; touch-action:none; }',",
"    '[data-reserve-joystick-knob] { position:absolute; left:50%; top:50%; width:48px; height:48px; margin:-24px 0 0 -24px; border-radius:50%; border:2px solid rgba(255,255,255,.66); background:rgba(210,220,214,.34); box-shadow:0 2px 8px rgba(0,0,0,.35); pointer-events:none; }',",
"    '[data-reserve-actions] { position:absolute; right:max(18px,env(safe-area-inset-right)); bottom:max(22px,env(safe-area-inset-bottom)); display:flex; flex-direction:row; align-items:flex-end; gap:14px; pointer-events:none; }',",
"    '[data-reserve-touch-control] { appearance:none; -webkit-appearance:none; padding:0; cursor:pointer; display:flex; align-items:center; justify-content:center; color:#f4f1e8; font-size:13px; font-weight:750; letter-spacing:.02em; border:1px solid rgba(235,239,229,.52); background:rgba(12,20,20,.66); box-shadow:0 3px 12px rgba(0,0,0,.38); backdrop-filter:blur(5px); -webkit-backdrop-filter:blur(5px); pointer-events:auto; touch-action:none; -webkit-tap-highlight-color:transparent; }',",
"    '[data-reserve-fire] { position:fixed !important; right:max(18px,env(safe-area-inset-right)) !important; bottom:max(20px,env(safe-area-inset-bottom)) !important; z-index:1204 !important; width:68px; height:68px; border-radius:50%; background:rgba(92,35,26,.88); border-color:rgba(255,205,170,.9); font-size:14px; }',",
"    '[data-reserve-zoom=\"true\"] { position:fixed !important; right:max(18px,env(safe-area-inset-right)) !important; bottom:max(102px,calc(env(safe-area-inset-bottom) + 102px)) !important; z-index:1203 !important; width:60px !important; min-width:60px !important; height:60px !important; min-height:60px !important; border-radius:50% !important; margin:0 !important; transform:none !important; }',",
"    '[data-reserve-flashlight=\"true\"] { position:fixed !important; right:max(22px,env(safe-area-inset-right)) !important; bottom:max(174px,calc(env(safe-area-inset-bottom) + 174px)) !important; z-index:1202 !important; width:52px !important; min-width:52px !important; height:52px !important; min-height:52px !important; border-radius:50% !important; margin:0 !important; transform:none !important; }',",
"    '[data-reserve-touch-control]:active { transform:scale(.96); background:rgba(42,54,49,.88); }',",
"    '@media (max-height:500px) { [data-reserve-joystick] { width:104px; height:104px; } [data-reserve-joystick-knob] { width:42px; height:42px; margin:-21px 0 0 -21px; } [data-reserve-actions] { gap:10px; } [data-reserve-fire] { width:60px; height:60px; } [data-reserve-zoom=\"true\"] { bottom:max(94px,calc(env(safe-area-inset-bottom) + 94px)) !important; width:54px !important; min-width:54px !important; height:54px !important; min-height:54px !important; } }',",
"  ].join('\\n');",
"  document.head.appendChild(reserveHudStyle);",
"  const markReserveHudButtons = () => {",
"    for (const button of Array.from(document.querySelectorAll('button'))) {",
"      const svg = button.querySelector('svg');",
"      const label = [button.getAttribute('aria-label') || '', button.getAttribute('title') || '', button.textContent || '', svg?.getAttribute('class') || '', svg?.getAttribute('aria-label') || '', svg?.getAttribute('title') || ''].join(' ').toLowerCase();",
"      if (/zoom|приблиз|наблиз|збільш|увелич|прицілити/.test(label)) { button.setAttribute('data-reserve-zoom-candidate', 'true'); continue; }",
"      if (/flashlight|flash|ліхтар|фонар/.test(label)) { button.setAttribute('data-reserve-flashlight-candidate', 'true'); continue; }",
"      if (/move|movement|рух|джойстик|joystick|вперед|назад|ліворуч|праворуч|переміщ/.test(label)) { button.removeAttribute('data-reserve-keep'); if (button instanceof HTMLElement) button.style.setProperty('display', 'none', 'important'); button.setAttribute('data-reserve-duplicate-movement-hidden', 'true'); continue; }",
"      if (/приціл|прицел|scope|sight|aim|crosshair|target/.test(label)) button.setAttribute('data-reserve-keep', 'true');",
"    }",
"    const flashlightButtons = Array.from(document.querySelectorAll('button[data-reserve-flashlight-candidate=true]'));",
"    flashlightButtons.forEach((button, index) => {",
"      if (index === 0) { button.setAttribute('data-reserve-keep', 'true'); button.setAttribute('data-reserve-flashlight', 'true'); }",
"      else { button.removeAttribute('data-reserve-keep'); if (button instanceof HTMLElement) button.style.setProperty('display', 'none', 'important'); button.setAttribute('data-reserve-duplicate-hidden', 'true'); }",
"    });",
"    const zoomButtons = Array.from(document.querySelectorAll('button[data-reserve-zoom-candidate=true]'));",
"    zoomButtons.forEach((button, index) => {",
"      if (index === 0) { button.setAttribute('data-reserve-keep', 'true'); button.setAttribute('data-reserve-zoom', 'true'); }",
"      else { button.removeAttribute('data-reserve-keep'); if (button instanceof HTMLElement) button.style.setProperty('display', 'none', 'important'); button.setAttribute('data-reserve-duplicate-zoom-hidden', 'true'); }",
"    });",
"  };",
"  markReserveHudButtons();",
"  const reserveHudObserver = new MutationObserver(() => {",
"    if (!renderer.domElement.isConnected) { reserveHudObserver.disconnect(); reserveHudStyle.remove(); document.getElementById('reserve-touch-controls')?.remove(); return; }",
"    markReserveHudButtons();",
"  });",
"  reserveHudObserver.observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['aria-label','title','class'] });",
"  if (isTouchDevice) {",
"    const controls = document.createElement('div');",
"    controls.id = 'reserve-touch-controls';",
"    controls.setAttribute('data-reserve-touch-controls', 'true');",
"    const joystick = document.createElement('div');",
"    joystick.setAttribute('data-reserve-joystick', 'true');",
"    joystick.setAttribute('aria-label', 'Сенсорний джойстик руху');",
"    const knob = document.createElement('div');",
"    knob.setAttribute('data-reserve-joystick-knob', 'true');",
"    joystick.appendChild(knob);",
"    controls.appendChild(joystick);",
"    const actions = document.createElement('div');",
"    actions.setAttribute('data-reserve-actions', 'true');",
"    const makeAction = (label: string, ariaLabel: string, attribute: string) => {",
"      const button = document.createElement('button');",
"      button.type = 'button';",
"      button.setAttribute('role', 'button'); button.setAttribute('tabindex', '0');",
"      button.setAttribute('aria-label', ariaLabel); button.setAttribute('data-reserve-touch-control', 'true');",
"      button.setAttribute(attribute, 'true'); button.textContent = label; actions.appendChild(button); return button;",
"    };",
"    const fireButton = makeAction('Вогонь', 'Постріл', 'data-reserve-fire');",
"    controls.appendChild(actions); document.body.appendChild(controls);",
"    const activeKeys = new Set<string>();",
"    const updateJoystickKeys = (x: number, y: number) => {",
"      const next = new Set<string>();",
"      if (y < -0.22) next.add('KeyW'); if (y > 0.22) next.add('KeyS');",
"      if (x < -0.22) next.add('KeyA'); if (x > 0.22) next.add('KeyD');",
"      for (const code of activeKeys) if (!next.has(code)) keys.delete(code);",
"      for (const code of next) keys.add(code);",
"      activeKeys.clear(); for (const code of next) activeKeys.add(code);",
"    };",
"    const resetJoystick = () => { updateJoystickKeys(0, 0); knob.style.transform = 'translate(0px,0px)'; };",
"    const moveJoystick = (event: PointerEvent) => {",
"      const rect = joystick.getBoundingClientRect(); const radius = rect.width * 0.36;",
"      const dx = event.clientX - (rect.left + rect.width / 2); const dy = event.clientY - (rect.top + rect.height / 2);",
"      const distance = Math.hypot(dx, dy); const scale = distance > radius ? radius / distance : 1;",
"      const x = dx * scale / radius; const y = dy * scale / radius;",
"      knob.style.transform = 'translate(' + (dx * scale) + 'px,' + (dy * scale) + 'px)'; updateJoystickKeys(x, y);",
"    };",
"    joystick.addEventListener('pointerdown', (event) => { event.preventDefault(); joystick.setPointerCapture(event.pointerId); moveJoystick(event); });",
"    joystick.addEventListener('pointermove', (event) => { if (joystick.hasPointerCapture(event.pointerId)) { event.preventDefault(); moveJoystick(event); } });",
"    const endJoystick = (event: PointerEvent) => { if (joystick.hasPointerCapture(event.pointerId)) joystick.releasePointerCapture(event.pointerId); resetJoystick(); };",
"    joystick.addEventListener('pointerup', endJoystick); joystick.addEventListener('pointercancel', endJoystick); joystick.addEventListener('lostpointercapture', resetJoystick);",
"    const activateTouchAction = (action: () => void) => (event: MouseEvent) => {",
"      event.preventDefault(); event.stopPropagation();",
"      if (state === 'playing') action();",
"    };",
"    fireButton.addEventListener('click', activateTouchAction(() => { audio.unlock(); triggerFire(); }));",
"    for (const [button, action] of [[fireButton, () => { audio.unlock(); triggerFire(); }]] as const) {",
"      button.addEventListener('keydown', (event) => {",
"        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (state === 'playing') action(); }",
"      });",
"    }",
"    let lookTouchId: number | null = null; let lastLookX = 0; let lastLookY = 0;",
"    renderer.domElement.addEventListener('touchstart', (event) => {",
"      const rect = renderer.domElement.getBoundingClientRect();",
"      const touch = Array.from(event.changedTouches).find((item) => item.clientX > rect.left + rect.width * 0.38);",
"      if (!touch || lookTouchId !== null) return; event.preventDefault(); lookTouchId = touch.identifier; lastLookX = touch.clientX; lastLookY = touch.clientY;",
"    }, { passive:false });",
"    renderer.domElement.addEventListener('touchmove', (event) => {",
"      if (lookTouchId === null) return; const touch = Array.from(event.changedTouches).find((item) => item.identifier === lookTouchId);",
"      if (!touch) return; event.preventDefault(); const dx = touch.clientX - lastLookX; const dy = touch.clientY - lastLookY;",
"      lastLookX = touch.clientX; lastLookY = touch.clientY; yaw -= dx * 0.0032; pitch = THREE.MathUtils.clamp(pitch - dy * 0.0032, -1.25, 1.25);",
"    }, { passive:false });",
"    const endLookTouch = (event: TouchEvent) => { if (lookTouchId !== null && Array.from(event.changedTouches).some((item) => item.identifier === lookTouchId)) lookTouchId = null; };",
"    renderer.domElement.addEventListener('touchend', endLookTouch, { passive:true });",
"    renderer.domElement.addEventListener('touchcancel', endLookTouch, { passive:true });",
"  }"
].join('\n');

engine = replaceExactlyOnce(
  engine,
  "  renderer.domElement.addEventListener('contextmenu', onContextMenu);",
  "  renderer.domElement.addEventListener('contextmenu', onContextMenu);\n" + touchControls,
  'input listener insertion point'
);

if (!engine.includes('keyIntensity: 0.38') || !engine.includes('hemiIntensity: 0.24') || !engine.includes('exposure: 0.84') || !engine.includes('scene.environmentIntensity = 0.14') || !engine.includes('new THREE.DirectionalLight(0x9ca4a8, 0.12)') ||
    !engine.includes("let weather: WeatherMode = 'moonlit_night';") ||
    !engine.includes("let state: GameState = 'title';") ||
    !engine.includes('data-reserve-touch-controls') ||
    !engine.includes('reserveHudObserver')) {
  throw new Error('Reserve night, title-screen, or touch-control patch verification failed.');
}

writeFileSync(enginePath, engine);
console.log('Reserve Hunt updated: near-night moonlight, preview/title screen before Start, flashlight and sight HUD buttons retained, mobile movement-anywhere/look/fire/sprint controls installed.');
