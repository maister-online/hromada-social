import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { groundHeightAt, isInsideLakeWater, WORLD_PLAY_RADIUS } from './worldLayout';
import { resolveCircleColliders } from './rules';
import type { ColliderBox } from './types';

type ZombieState = 'idle' | 'walk' | 'run' | 'attack' | 'dead';
interface ZombieActor {
  root: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  actions: Map<string, THREE.AnimationAction>;
  state: ZombieState;
  attackCooldown: number;
  attackTime: number;
  deadTime: number;
}

/** Animated zombie encounter. It uses existing terrain/colliders and never edits the world layout. */
export class ZombieSystem {
  private readonly actors: ZombieActor[] = [];
  private template: THREE.Object3D | null = null;
  private clips: THREE.AnimationClip[] = [];
  private loadFailed = false;
  private spawnTimer = 0;
  private readonly loader = new GLTFLoader();
  private readonly _direction = new THREE.Vector3();

  constructor(private readonly scene: THREE.Scene, private readonly colliders: ColliderBox[]) {
    const modelUrl = new URL('../zombies/zombie.glb', import.meta.url).href;
    this.loader.load(modelUrl, (gltf) => {
      const model = gltf.scene;
      const bounds = new THREE.Box3().setFromObject(model);
      const height = Math.max(0.01, bounds.max.y - bounds.min.y);
      const scale = 1.78 / height;
      model.scale.setScalar(scale);
      model.position.y = -bounds.min.y * scale;
      model.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          node.castShadow = true;
          node.receiveShadow = true;
        }
      });
      this.template = model;
      this.clips = gltf.animations;
      console.info('[Reserve Hunt] Zombie rig loaded:', this.clips.map((clip) => clip.name).join(', '));
    }, undefined, (error) => {
      this.loadFailed = true;
      console.error('[Reserve Hunt] Zombie model failed to load:', error);
    });
  }

  private play(actor: ZombieActor, preferred: string, once = false) {
    const clip = this.clips.find((item) => item.name === preferred)
      ?? (preferred === 'walk' ? this.clips.find((item) => /walk|run/i.test(item.name)) : undefined)
      ?? this.clips.find((item) => /idle/i.test(item.name))
      ?? this.clips[0];
    if (!clip || (actor.state === 'dead' && !once)) return;
    const next = actor.actions.get(clip.name);
    if (!next) return;
    for (const action of actor.actions.values()) {
      if (action !== next && action.isRunning()) action.fadeOut(0.18);
    }
    next.reset();
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;
    next.fadeIn(0.18).play();
  }

  private setState(actor: ZombieActor, state: ZombieState) {
    if (actor.state === state) return;
    actor.state = state;
    const clip = state === 'idle' ? 'Idle'
      : state === 'walk' ? 'Walk_InPlace'
      : state === 'run' ? 'Run_InPlace'
      : state === 'attack' ? 'Attack'
      : 'FallingForward';
    this.play(actor, clip, state === 'attack' || state === 'dead');
  }

  private findSpawn(playerX: number, playerZ: number): THREE.Vector3 | null {
    for (let attempt = 0; attempt < 36; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 22 + Math.random() * 12;
      const x = playerX + Math.cos(angle) * distance;
      const z = playerZ + Math.sin(angle) * distance;
      if (Math.hypot(x, z + 12) > WORLD_PLAY_RADIUS - 8 || isInsideLakeWater(x, z, 1.1)) continue;
      const y = groundHeightAt(x, z);
      const resolved = resolveCircleColliders(x, y, z, 0.48, 1.78, this.colliders);
      if (Math.hypot(resolved.x - x, resolved.z - z) > 0.3) continue;
      return new THREE.Vector3(x, y, z);
    }
    return null;
  }

  private spawn(playerX: number, playerZ: number) {
    if (!this.template || this.actors.filter((actor) => actor.state !== 'dead').length >= 3) return;
    const position = this.findSpawn(playerX, playerZ);
    if (!position) return;
    const root = cloneSkeleton(this.template);
    root.position.copy(position);
    root.visible = true;
    const mixer = new THREE.AnimationMixer(root);
    const actions = new Map<string, THREE.AnimationAction>();
    for (const clip of this.clips) actions.set(clip.name, mixer.clipAction(clip));
    const actor: ZombieActor = {
      root, mixer, actions, state: 'idle',
      attackCooldown: 0.8 + Math.random(), attackTime: 0, deadTime: 0,
    };
    this.actors.push(actor);
    this.scene.add(root);
    this.play(actor, 'Idle');
  }

  update(dt: number, playerX: number, playerY: number, playerZ: number, active: boolean, onAttack: (damage: number) => void) {
    if (!active || !this.template || this.loadFailed) return;
    void playerY;
    const alive = this.actors.filter((actor) => actor.state !== 'dead').length;
    if (alive < 2) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawn(playerX, playerZ);
        this.spawnTimer = alive === 0 ? 1.5 : 7;
      }
    }

    for (let i = this.actors.length - 1; i >= 0; i--) {
      const actor = this.actors[i];
      actor.mixer.update(dt);
      if (actor.state === 'dead') {
        actor.deadTime += dt;
        if (actor.deadTime > 4.2) {
          this.scene.remove(actor.root);
          actor.mixer.stopAllAction();
          this.actors.splice(i, 1);
        }
        continue;
      }
      actor.attackCooldown = Math.max(0, actor.attackCooldown - dt);
      const dx = playerX - actor.root.position.x;
      const dz = playerZ - actor.root.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance > 0.001) actor.root.rotation.y = Math.atan2(dx, dz);

      if (distance <= 1.62) {
        if (actor.state !== 'attack') {
          this.setState(actor, 'attack');
          actor.attackTime = 0;
        }
        actor.attackTime += dt;
        if (actor.attackTime >= 0.42 && actor.attackCooldown <= 0) {
          actor.attackCooldown = 1.45;
          onAttack(8);
        }
        if (actor.attackTime > 1.05) {
          actor.attackTime = 0;
          this.setState(actor, 'walk');
        }
        continue;
      }

      if (distance < 42) {
        const running = distance > 9;
        this.setState(actor, running ? 'run' : 'walk');
        this._direction.set(dx, 0, dz).normalize();
        const speed = running ? 2.25 : 1.45;
        const y = groundHeightAt(actor.root.position.x, actor.root.position.z);
        const nx = actor.root.position.x + this._direction.x * speed * dt;
        const nz = actor.root.position.z + this._direction.z * speed * dt;
        if (isInsideLakeWater(nx, nz)) continue;
        let resolved = resolveCircleColliders(nx, y, nz, 0.43, 1.78, this.colliders);
        if (Math.hypot(resolved.x - nx, resolved.z - nz) > 0.18) {
          const axis = new THREE.Vector3(0, 1, 0);
          const sideA = this._direction.clone().applyAxisAngle(axis, 0.85);
          const sideB = this._direction.clone().applyAxisAngle(axis, -0.85);
          const a = resolveCircleColliders(actor.root.position.x + sideA.x * speed * dt, y, actor.root.position.z + sideA.z * speed * dt, 0.43, 1.78, this.colliders);
          const b = resolveCircleColliders(actor.root.position.x + sideB.x * speed * dt, y, actor.root.position.z + sideB.z * speed * dt, 0.43, 1.78, this.colliders);
          resolved = Math.hypot(playerX - a.x, playerZ - a.z) < Math.hypot(playerX - b.x, playerZ - b.z) ? a : b;
        }
        actor.root.position.x = resolved.x;
        actor.root.position.z = resolved.z;
        actor.root.position.y = groundHeightAt(resolved.x, resolved.z);
      } else {
        this.setState(actor, 'idle');
      }
    }
  }

  intersect(raycaster: THREE.Raycaster): THREE.Intersection | null {
    let nearest: THREE.Intersection | null = null;
    for (const actor of this.actors) {
      if (actor.state === 'dead') continue;
      const hit = raycaster.intersectObject(actor.root, true)[0];
      if (hit && (!nearest || hit.distance < nearest.distance)) nearest = hit;
    }
    return nearest;
  }

  hit(object: THREE.Object3D) {
    for (const actor of this.actors) {
      if (actor.state === 'dead') continue;
      let node: THREE.Object3D | null = object;
      while (node && node !== actor.root) node = node.parent;
      if (node === actor.root) {
        actor.deadTime = 0;
        this.setState(actor, 'dead');
        return true;
      }
    }
    return false;
  }

  dispose() {
    for (const actor of this.actors) {
      actor.mixer.stopAllAction();
      this.scene.remove(actor.root);
    }
    this.actors.length = 0;
    this.template = null;
  }
}
