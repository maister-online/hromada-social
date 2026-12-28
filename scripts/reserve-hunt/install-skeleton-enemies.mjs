import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const ep = 'src/game/engine.ts', lp = 'src/game/landmarksBuilder.ts';
let e = readFileSync(ep, 'utf8'), l = readFileSync(lp, 'utf8');
// Build a visual atlas of the exact imported mesh geometry before attempting to rig it.
const workspace = process.env.GITHUB_WORKSPACE;
if (workspace) {
  execFileSync('python3', [workspace + '/scripts/reserve-hunt/inspect-skeleton-mesh-atlas.py', process.cwd() + '/public/skeleton-model/scene.gltf', '/tmp/skeleton-mesh-atlas.svg'], { stdio: 'inherit' });
}
function rep(s, a, b, label) { if (!s.includes(a)) throw new Error('Missing anchor: ' + label); return s.replace(a, b); }
e = rep(e, "import * as THREE from 'three';\n", "import * as THREE from 'three';\nimport { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';\n", 'loader import');
l = rep(l, '  flickerLights: THREE.PointLight[];\n}', '  flickerLights: THREE.PointLight[];\n  enemyAnchors: Array<{ x: number; y: number; z: number; yaw: number; scale: number }>;\n}', 'landmark type');
l = rep(l, '  return { group, colliders, floorZones, bulletBlockers, waterUniforms, flickerLights };', '  return { group, colliders, floorZones, bulletBlockers, waterUniforms, flickerLights, enemyAnchors: crossSpots.map((s) => ({ x: s.x, y: groundHeightAt(s.x, s.z), z: s.z, yaw: s.yaw, scale: s.scale })) };', 'landmark anchors');
const types = "type SkeletonEnemyState = 'hanging' | 'falling' | 'rising' | 'chasing' | 'dead';\ninterface SkeletonEnemy { root: THREE.Group; pose: THREE.Group; anchor: { x: number; y: number; z: number; yaw: number; scale: number }; state: SkeletonEnemyState; hp: number; triggered: boolean; wakeAt: number; phase: number; attack: number; attackPose: number; startY: number; hangingY: number; groundY: number; fallenY: number; fallDirection: number; }\n";
e = rep(e, 'interface CrossbowProjectile {\n', types + 'interface CrossbowProjectile {\n', 'enemy types');
const setup = [
'  // Imported GLTF has no skin/animation clips; procedural whole-model motion is used.',
'  const skeletonEnemies: SkeletonEnemy[] = []; let wakeQueueTail = 0; let skeletonModelHeight = 0;',
'  const skeletonLoader = new GLTFLoader();',
'  const skeletonModelUrl = import.meta.env.BASE_URL + "skeleton-model/scene.gltf";',
'  skeletonLoader.load(skeletonModelUrl, (gltf) => {',
'    const bounds = new THREE.Box3().setFromObject(gltf.scene); const center = bounds.getCenter(new THREE.Vector3()); skeletonModelHeight = bounds.max.z - bounds.min.z;',
'    for (const anchor of landmarks.enemyAnchors.slice(0, 2)) {',
'      const modelScale = anchor.scale * 0.48; const modelHeight = bounds.max.z - bounds.min.z; const modelDepth = bounds.max.y - bounds.min.y; const bodyCenterZ = (bounds.min.z + bounds.max.z) * 0.5; const hingeOffset = 4.9 - bodyCenterZ;\n      const root = new THREE.Group(); const crossbarY = anchor.y + 5.28 * anchor.scale; const hangingY = crossbarY - hingeOffset * modelScale; const groundY = anchor.y + modelHeight * modelScale * 0.5 + hingeOffset * modelScale; const fallenY = anchor.y + modelDepth * modelScale * 0.5 - hingeOffset * modelScale + 0.04; root.position.set(anchor.x, hangingY, anchor.z); root.rotation.y = anchor.yaw; root.scale.setScalar(modelScale); root.userData.hingeOffset = hingeOffset;',
'      const upright = new THREE.Group(); upright.rotation.x = -Math.PI / 2; const pose = new THREE.Group();',
'      const model = gltf.scene.clone(true); model.position.set(-center.x, -center.y, -4.9); pose.position.z = hingeOffset;',
'      // Source meshes are independent but unskinned. Add geometry-centred joint pivots.',
'      const rig = { arms: [] as THREE.Group[], forearms: [] as THREE.Group[], hands: [] as THREE.Group[], thighs: [] as THREE.Group[], shins: [] as THREE.Group[], torso: null as THREE.Group | null, head: null as THREE.Group | null, pelvis: null as THREE.Group | null };',
'      const partSets: Record<string, number[]> = { arms: [9], forearms: [10, 18], hands: [8, 17, 19, 20], thighs: [13, 21], shins: [7] };',
'      const meshNodes: THREE.Mesh[] = []; model.traverse((o) => { if (o instanceof THREE.Mesh) meshNodes.push(o); });',
'      // Split disconnected bones in combined meshes for independent left/right arm posing.',
'      const articulatedMeshes: THREE.Mesh[] = [];',
'      for (const sourceMesh of meshNodes) {',
'        const sourceGeometry = sourceMesh.geometry.index ? sourceMesh.geometry : sourceMesh.geometry.toNonIndexed(); const index = sourceGeometry.index;',
'        if (!index) { articulatedMeshes.push(sourceMesh); continue; }',
'        const vertexCount = sourceGeometry.getAttribute(\'position\').count; const parentOf = Array.from({ length: vertexCount }, (_, i) => i);',
'        const findRoot = (v: number): number => { while (parentOf[v] !== v) { parentOf[v] = parentOf[parentOf[v]]; v = parentOf[v]; } return v; };',
'        const unite = (a: number, b: number) => { const ra = findRoot(a), rb = findRoot(b); if (ra !== rb) parentOf[rb] = ra; };',
'        for (let i = 0; i < index.count; i += 3) { const a = index.getX(i), b = index.getX(i + 1), d = index.getX(i + 2); unite(a, b); unite(a, d); }',
'        const triangles = new Map<number, number[]>();',
'        for (let i = 0; i < index.count; i += 3) { const rootId = findRoot(index.getX(i)); const list = triangles.get(rootId) || []; list.push(index.getX(i), index.getX(i + 1), index.getX(i + 2)); triangles.set(rootId, list); }',
'        if (triangles.size <= 1) { articulatedMeshes.push(sourceMesh); continue; }',
'        const parent = sourceMesh.parent; parent?.remove(sourceMesh);',
'        for (const triangleIndices of triangles.values()) {',
'          const partGeometry = new THREE.BufferGeometry();',
'          for (const [attributeName, attribute] of Object.entries(sourceGeometry.attributes)) { const values: number[] = []; for (const vertexIndex of triangleIndices) for (let k = 0; k < attribute.itemSize; k++) values.push(attribute.getComponent(vertexIndex, k)); partGeometry.setAttribute(attributeName, new THREE.BufferAttribute(new Float32Array(values), attribute.itemSize, attribute.normalized)); }',
'          partGeometry.computeBoundingBox(); partGeometry.computeVertexNormals(); const part = sourceMesh.clone(); part.geometry = partGeometry; part.name = sourceMesh.name; parent?.add(part); articulatedMeshes.push(part);',
'        }',
'      }',
'      for (const mesh of articulatedMeshes) {',
'        mesh.castShadow = true; mesh.receiveShadow = true;',
'        const match = mesh.name.match(/Object_(\\d+)/); if (!match) continue;',
'        const nodeId = Number(match[1]); mesh.geometry.computeBoundingBox(); const box = mesh.geometry.boundingBox; if (!box || !mesh.parent) continue;',
'        const centerLocal = box.getCenter(new THREE.Vector3());',
'        const isLimb = [9, 10, 13, 18, 21, 7].includes(nodeId);',
'        const jointPoint = isLimb ? new THREE.Vector3(centerLocal.x, centerLocal.y, box.max.z) : centerLocal.clone();',
'        mesh.updateMatrix();',
'        const pivot = new THREE.Group();',
'        pivot.position.copy(jointPoint).applyMatrix4(mesh.matrix); pivot.quaternion.copy(mesh.quaternion); pivot.scale.copy(mesh.scale);',
'        const parent = mesh.parent; parent.add(pivot);',
'        mesh.position.copy(jointPoint).negate(); mesh.quaternion.identity(); mesh.scale.set(1, 1, 1);',
'        pivot.add(mesh);',
'        const sideSign = Math.sign(centerLocal.x - center.x) || 1; pivot.userData.sideSign = sideSign;',
'        if (partSets.arms.includes(nodeId)) rig.arms.push(pivot); else if (partSets.forearms.includes(nodeId)) rig.forearms.push(pivot);',
'        else if (partSets.hands.includes(nodeId)) rig.hands.push(pivot); else if (partSets.thighs.includes(nodeId)) rig.thighs.push(pivot);',
'        else if (partSets.shins.includes(nodeId)) rig.shins.push(pivot); else if (nodeId === 14 || nodeId === 16) rig.torso = pivot;',
'        else if (nodeId === 11) rig.head = pivot; else if (nodeId === 12 || nodeId === 15) rig.pelvis = pivot;',
'      }',
 '      pose.add(model); upright.add(pose); root.add(upright); scene.add(root); root.userData.skeletonRig = rig;',
 '      // Set the crucifixion pose immediately, while the skeleton is still hanging.',
 '      root.updateMatrixWorld(true);',
  '      const setSide = (joint: THREE.Group) => { const world = joint.getWorldPosition(new THREE.Vector3()); const localPoint = upright.worldToLocal(world); joint.userData.sideSign = Math.sign(localPoint.x) || joint.userData.sideSign || 1; };',
 '      for (const joint of [...rig.arms, ...rig.forearms, ...rig.hands, ...rig.thighs, ...rig.shins]) setSide(joint);',
 '      const spreadArm = (joint: THREE.Group) => { const sideSign = joint.userData.sideSign || 1; joint.rotation.y = -sideSign * Math.PI / 2; };',
 '      for (const joint of [...rig.arms, ...rig.forearms]) spreadArm(joint);',
 '      root.updateMatrixWorld(true);',
'      const enemy = { root, pose, anchor, state: "hanging" as SkeletonEnemyState, hp: 2, triggered: false, wakeAt: 0, phase: 0, attack: 0, attackPose: 0, startY: hangingY, hangingY, groundY, fallenY, fallDirection: 1 }; skeletonEnemies.push(enemy);',
'    }',
'    console.info("[Reserve Hunt] Imported skeletons loaded: " + skeletonEnemies.length);',
'  }, undefined, (error) => console.error("[Reserve Hunt] Skeleton model load failed", error));',
].join('\n') + '\n';
e = rep(e, '  let eyeHeight = 1.68;\n', setup + '  let eyeHeight = 1.68;\n', 'player setup');
const oldHit = [
'        const hits = _raycaster.intersectObjects(allBulletBlockers, true);',
'        if (hits.length > 0) {',
'          projectile.mesh.position.copy(hits[0].point);',
'          projectile.stuck = true;',
'          projectile.age = 0;',
'          projectile.velocity.set(0, 0, 0);',
'          spawnBurst(hits[0].point, 5, 0xaaa18b, 1.3, 0.42, 0.28);',
'          impacted = true;',
'        }',
].join('\n');
const newHit = [
'        const enemyRoots = skeletonEnemies.filter((e) => e.state !== "dead").map((e) => e.root);',
'        const enemyHits = enemyRoots.length ? _raycaster.intersectObjects(enemyRoots, true) : [];',
'        const blockers = _raycaster.intersectObjects(allBulletBlockers, true);',
'        if (enemyHits.length && (!blockers.length || enemyHits[0].distance <= blockers[0].distance)) {',
'          const hit = enemyHits[0];',
'          const enemy = skeletonEnemies.find((candidate) => { let n: THREE.Object3D | null = hit.object; while (n) { if (n === candidate.root) return true; n = n.parent; } return false; });',
'          if (enemy && enemy.state !== "dead") { enemy.hp--; if (enemy.hp <= 0) { enemy.state = "dead"; enemy.root.visible = false; } spawnBurst(hit.point, 7, enemy.hp <= 0 ? 0x8b2924 : 0xc4b99f, 1.25, 0.5, 0.32); }',
'          projectile.mesh.position.copy(hit.point); projectile.stuck = true; projectile.age = 0; projectile.velocity.set(0, 0, 0); impacted = true;',
'        } else if (blockers.length) {',
'          projectile.mesh.position.copy(blockers[0].point); projectile.stuck = true; projectile.age = 0; projectile.velocity.set(0, 0, 0);',
'          spawnBurst(blockers[0].point, 5, 0xaaa18b, 1.3, 0.42, 0.28); impacted = true;',
'        }',
].join('\n');
e = rep(e, oldHit, newHit, 'projectile collision');
const ai = [
'    // 10 m awakening trigger; sequential fall, rise, pursuit and close-range attacks.',
'    for (const enemy of skeletonEnemies) {',
'      if (enemy.state === "dead") continue;',
'      const d = Math.hypot(enemy.anchor.x - px, enemy.anchor.z - pz);',
'      if (!enemy.triggered && d <= 10) { enemy.triggered = true; enemy.wakeAt = Math.max(elapsed, wakeQueueTail); wakeQueueTail = enemy.wakeAt + 1.15; }',
'      if (enemy.state === "hanging" && enemy.triggered && elapsed >= enemy.wakeAt) { enemy.state = "falling"; enemy.phase = 0; enemy.startY = enemy.root.position.y; const dx = px - enemy.root.position.x, dz = pz - enemy.root.position.z; enemy.fallDirection = dx * Math.sin(enemy.anchor.yaw) + dz * Math.cos(enemy.anchor.yaw) >= 0 ? 1 : -1; }',
'      if (enemy.state === "falling") { enemy.phase += dt; const t = THREE.MathUtils.clamp(enemy.phase / 1.05, 0, 1); enemy.root.position.y = THREE.MathUtils.lerp(enemy.startY, enemy.fallenY, t); enemy.pose.rotation.x = enemy.fallDirection * Math.sin(t * Math.PI / 2) * (Math.PI / 2); if (t >= 1) { enemy.state = "rising"; enemy.phase = 0; } }',
'      else if (enemy.state === "rising") { enemy.phase += dt; const t = THREE.MathUtils.clamp(enemy.phase / 0.85, 0, 1); enemy.root.position.y = THREE.MathUtils.lerp(enemy.fallenY, enemy.groundY, t); enemy.pose.rotation.x = enemy.fallDirection * (1 - t) * (Math.PI / 2); if (t >= 1) enemy.state = "chasing"; }',
'      else if (enemy.state === "chasing") {',
'        const dx = px - enemy.root.position.x, dz = pz - enemy.root.position.z, dist = Math.hypot(dx, dz); enemy.attack = Math.max(0, enemy.attack - dt);',
'        const rig = enemy.root.userData.skeletonRig; const walking = dist > 1.35;',
'        const stride = Math.sin(elapsed * 7.2 + enemy.anchor.x) * (walking ? 0.48 : 0.08);',
'        enemy.attackPose = Math.max(0, enemy.attackPose - dt);',
'        if (rig) {',
'          for (const joint of rig.arms) { joint.rotation.y = -joint.userData.sideSign * (Math.PI / 2 - enemy.attackPose * 0.35); joint.rotation.x = stride * 0.12; }',
'          for (const joint of rig.forearms) { joint.rotation.y = -joint.userData.sideSign * (Math.PI / 2 - enemy.attackPose * 0.22); joint.rotation.x = -stride * 0.12; }',
'          for (const joint of rig.hands) joint.rotation.x = -stride * 0.2;',
'          for (const joint of rig.thighs) joint.rotation.x = -stride * joint.userData.sideSign * 0.9;',
'          for (const joint of rig.shins) joint.rotation.x = Math.max(0, stride * joint.userData.sideSign) * 0.65;',
'          if (rig.torso) rig.torso.rotation.x = Math.sin(elapsed * 3.6) * 0.055;',
'          if (rig.head) rig.head.rotation.x = Math.sin(elapsed * 2.8) * 0.045;',
'          if (rig.pelvis) rig.pelvis.rotation.x = -stride * 0.18;',
'        }',
'        if (walking) { const step = Math.min(dist - 1.1, 1.8 * dt); enemy.root.position.x += dx / Math.max(dist, 0.001) * step; enemy.root.position.z += dz / Math.max(dist, 0.001) * step; enemy.root.position.y = groundHeightAt(enemy.root.position.x, enemy.root.position.z) + skeletonModelHeight * enemy.root.scale.x * 0.5 + (enemy.root.userData.hingeOffset || 0) * enemy.root.scale.x; enemy.groundY = enemy.root.position.y; enemy.root.rotation.y = Math.atan2(dx, dz); }',
'        else if (enemy.attack <= 0) { enemy.attackPose = 0.38; health = Math.max(0, health - 8); enemy.attack = 1.25; pushHudSnapshot(); }',
'      }',
'    }',
].join('\n') + '\n\n';
e = rep(e, '    // Update ground fog, god-rays & rain particles\n', ai + '    // Update ground fog, god-rays & rain particles\n', 'enemy simulation');
const reset = [
'    health = 100;',
'    wakeQueueTail = elapsed;',
'    for (const enemy of skeletonEnemies) { enemy.state = "hanging"; enemy.hp = 2; enemy.triggered = false; enemy.wakeAt = 0; enemy.phase = 0; enemy.attack = 0; enemy.attackPose = 0; enemy.fallDirection = 1; enemy.pose.rotation.set(0, 0, 0); enemy.root.visible = true; enemy.root.position.set(enemy.anchor.x, enemy.hangingY, enemy.anchor.z); enemy.root.rotation.set(0, enemy.anchor.yaw, 0); }',
].join('\n');
e = rep(e, '    health = 100;\n', reset, 'restart reset');
writeFileSync(lp, l); writeFileSync(ep, e);
console.log('Skeleton enemy integration installed.');
