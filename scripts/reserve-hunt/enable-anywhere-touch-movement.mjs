import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? '.';
const enginePath = join(root, 'src/game/engine.ts');
let engine = readFileSync(enginePath, 'utf8');

function replaceExactlyOnce(source, from, to, label) {
  const count = source.split(from).length - 1;
  if (count !== 1) throw new Error('Expected exactly one ' + label + ', found ' + count + '; refusing an unsafe touch-control patch.');
  return source.replace(from, to);
}

// Make the movement pad follow the finger, so movement can begin anywhere on the screen.
engine = replaceExactlyOnce(
  engine,
  "    joystick.setAttribute('aria-label', 'Сенсорний джойстик руху');",
  "    joystick.setAttribute('aria-label', 'Рух персонажа — торкнися будь-де на екрані');\n    joystick.style.pointerEvents = 'none';\n    joystick.style.opacity = '0';\n    joystick.style.bottom = 'auto';\n    joystick.style.transform = 'translate(-50%, -50%)';",
  'floating movement pad setup'
);

// Replace the fixed joystick hit area with first-finger movement and second-finger camera look.
const oldStart = engine.indexOf('    const resetJoystick = () => {');
const oldEndMarker = "    joystick.addEventListener('lostpointercapture', resetJoystick);";
const oldEnd = engine.indexOf(oldEndMarker, oldStart);
if (oldStart < 0 || oldEnd < 0) throw new Error('Could not find the old fixed joystick handlers.');
const newHandlers = [
"    const resetJoystick = () => {",
"      updateJoystickKeys(0, 0);",
"      knob.style.transform = 'translate(0px,0px)';",
"      joystick.style.opacity = '0';",
"    };",
"    let movementPointerId: number | null = null;",
"    let lookPointerId: number | null = null;",
"    let movementStartX = 0; let movementStartY = 0;",
"    let lastLookX = 0; let lastLookY = 0;",
"    const moveCharacter = (event: PointerEvent) => {",
"      const dx = event.clientX - movementStartX; const dy = event.clientY - movementStartY;",
"      const radius = 58; const distance = Math.hypot(dx, dy); const scale = distance > radius ? radius / distance : 1;",
"      const x = dx * scale / radius; const y = dy * scale / radius;",
"      knob.style.transform = 'translate(' + (dx * scale) + 'px,' + (dy * scale) + 'px)';",
"      updateJoystickKeys(x, y);",
"    };",
"    renderer.domElement.addEventListener('pointerdown', (event) => {",
"      if (event.pointerType !== 'touch' || state !== 'playing') return;",
"      event.preventDefault();",
"      if (movementPointerId === null) {",
"        movementPointerId = event.pointerId; movementStartX = event.clientX; movementStartY = event.clientY;",
"        joystick.style.left = event.clientX + 'px'; joystick.style.top = event.clientY + 'px'; joystick.style.opacity = '1';",
"        renderer.domElement.setPointerCapture(event.pointerId); moveCharacter(event);",
"      } else if (lookPointerId === null) {",
"        lookPointerId = event.pointerId; lastLookX = event.clientX; lastLookY = event.clientY;",
"        renderer.domElement.setPointerCapture(event.pointerId);",
"      }",
"    }, { passive:false });",
"    renderer.domElement.addEventListener('pointermove', (event) => {",
"      if (event.pointerId === movementPointerId) { event.preventDefault(); moveCharacter(event); return; }",
"      if (event.pointerId === lookPointerId) {",
"        event.preventDefault(); const dx = event.clientX - lastLookX; const dy = event.clientY - lastLookY;",
"        lastLookX = event.clientX; lastLookY = event.clientY;",
"        yaw -= dx * 0.0032; pitch = THREE.MathUtils.clamp(pitch - dy * 0.0032, -1.25, 1.25);",
"      }",
"    }, { passive:false });",
"    const endTouchPointer = (event: PointerEvent) => {",
"      if (event.pointerId === movementPointerId) { movementPointerId = null; resetJoystick(); }",
"      if (event.pointerId === lookPointerId) lookPointerId = null;",
"    };",
"    renderer.domElement.addEventListener('pointerup', endTouchPointer);",
"    renderer.domElement.addEventListener('pointercancel', endTouchPointer);",
"    renderer.domElement.addEventListener('lostpointercapture', endTouchPointer);"
].join('\n');
engine = engine.slice(0, oldStart) + newHandlers + engine.slice(oldEnd + oldEndMarker.length);

// Remove the previous right-side-only look handler; the second finger now controls looking anywhere.
const lookStart = engine.indexOf('    let lookTouchId: number | null = null;');
if (lookStart < 0) throw new Error('Old right-side-only camera touch handler not found.');
const touchEndMarker = "    renderer.domElement.addEventListener('touchcancel', endLookTouch, { passive:true });";
const lookEnd = engine.indexOf(touchEndMarker, lookStart);
if (lookEnd < 0) throw new Error('Could not find the end of the old camera touch handler.');
engine = engine.slice(0, lookStart) + engine.slice(lookEnd + touchEndMarker.length);

if (!engine.includes('Рух персонажа — торкнися будь-де на екрані') ||
    !engine.includes('movementPointerId') ||
    !engine.includes('lookPointerId') ||
    engine.includes('lookTouchId') ||
    engine.includes('data-reserve-reload')) {
  throw new Error('Anywhere-touch movement / two-finger camera / reload-button removal verification failed.');
}

writeFileSync(enginePath, engine);
console.log('Reserve controls updated: drag from any screen position to move; a second finger turns the camera; no fixed joystick or reload button.');
