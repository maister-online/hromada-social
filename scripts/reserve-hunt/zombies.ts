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
  attackApplied: boolean;
  deadTime: number;
  patrolTarget: THREE.Vector3 | null;
  patrolWait: number;
  alerted: boolean;
}

const TOTAL_ZOMBIES = 15;
const NOTICE_DISTANCE = 24;
const ATTACK_DISTANCE = 1.95;

/** Fifteen one-life zombies are distributed over the existing reserve without changing its layout. */
export class ZombieSystem {
  private readonly actors: ZombieActor[] = [];
  private template: THREE.Object3D | null = null;
  private clips: THREE.AnimationClip[] = [];
  private loadFailed = false;
  private initialized = false;
  private playerHitCooldown = 0;
  private readonly loader = new GLTFLoader();
  private readonly direction = new THREE.Vector3();
  private readonly attackAudio = new Audio(new URL('./zombies/zombie-attack.mp3', document.baseURI).href);
  private audioUnlocked = false;

  constructor(private readonly scene: THREE.Scene, private readonly colliders: ColliderBox[]) {
    const modelUrl = new URL('./zombies/zombie.glb', document.baseURI).href;
    this.attackAudio.preload = 'auto';
    this.attackAudio.loop = true;
    this.attackAudio.volume = 0;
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
    const patterns: Record<string, RegExp> = {
      Idle: /idle/i,
      Walk_InPlace: /walk/i,
      Run_InPlace: /run/i,
      Attack: /attack/i,
      FallingForward: /fall|death/i,
    };
    const clip = this.clips.find((item) => item.name === preferred)
      ?? this.clips.find((item) => patterns[preferred]?.test(item.name))
      ?? this.clips.find((item) => /idle/i.test(item.name))
      ?? this.clips[0];
    if (!clip || (actor.state === 'dead' && !once)) return;
    const next = actor.actions.get(clip.name);
    if (!next) return;
    for (const action of actor.actions.values()) {
      if (action !== next && action.isRunning()) action.fadeOut(0.2);
    }
    next.reset();
    next.enabled = true;
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;
    next.fadeIn(0.2).play();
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

  private findSpawn(playerX: number, playerZ: number, placed: THREE.Vector3[]): THREE.Vector3 | null {
    for (let attempt = 0; attempt < 1600; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.sqrt(Math.random()) * (WORLD_PLAY_RADIUS - 14);
      const x = Math.cos(angle) * radius;
      const z = -12 + Math.sin(angle) * radius;
      if (Math.hypot(x - playerX, z - playerZ) < 38 || isInsideLakeWater(x, z, 1.25)) continue;
      if (placed.some((point) => Math.hypot(point.x - x, point.z - z) < 13)) continue;
      const y = groundHeightAt(x, z);
      const resolved = resolveCircleColliders(x, y, z, 0.48, 1.78, this.colliders);
      if (Math.hypot(resolved.x - x, resolved.z - z) > 0.3) continue;
      return new THREE.Vector3(x, y, z);
    }
    return null;
  }

  private initialize(playerX: number, playerZ: number) {
    if (this.initialized || !this.template) return;
    this.initialized = true;
    const placed: THREE.Vector3[] = [];
    for (let index = 0; index < TOTAL_ZOMBIES; index++) {
      const position = this.findSpawn(playerX, playerZ, placed);
      if (!position) {
        console.warn(`[Reserve Hunt] Could place ${placed.length}/${TOTAL_ZOMBIES} zombies on valid ground.`);
        break;
      }
      placed.push(position);
      const root = cloneSkeleton(this.template);
      root.position.copy(position);
      root.visible = true;
      const mixer = new THREE.AnimationMixer(root);
      const actions = new Map<string, THREE.AnimationAction>();
      for (const clip of this.clips) actions.set(clip.name, mixer.clipAction(clip));
      const actor: ZombieActor = {
        root, mixer, actions, state: 'idle',
        attackCooldown: 1.2 + Math.random() * 1.5,
        attackTime: 0,
        attackApplied: false,
        deadTime: 0,
        patrolTarget: null,
        patrolWait: Math.random() * 2,
        alerted: false,
      };
      this.actors.push(actor);
      this.scene.add(root);
      this.play(actor, 'Idle');
    }
    console.info(`[Reserve Hunt] Spawned ${this.actors.length} one-life zombies.`);
  }

  /** Unlock the HTML audio element during the game's start-button gesture on mobile browsers. */
  unlockAudio() {
    if (this.audioUnlocked) return;
    this.attackAudio.muted = true;
    void this.attackAudio.play().then(() => {
      this.attackAudio.pause();
      this.attackAudio.currentTime = 0;
      this.attackAudio.muted = false;
      this.audioUnlocked = true;
    }).catch((error) => {
      this.attackAudio.muted = false;
      console.warn('[Reserve Hunt] Zombie audio unlock was blocked:', error);
    });
  }

  update(dt: number, playerX: number, playerY: number, playerZ: number, active: boolean, onAttack: (damage: number) => void) {
    if (!active || !this.template || this.loadFailed) return;
    void playerY;
    this.initialize(playerX, playerZ);
    this.playerHitCooldown = Math.max(0, this.playerHitCooldown - dt);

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

      if (distance <= NOTICE_DISTANCE && !actor.alerted) {
        actor.alerted = true;
      }
      if (actor.alerted && distance > 0.001) actor.root.rotation.y = Math.atan2(dx, dz);

      if (distance <= ATTACK_DISTANCE) {
        if (actor.attackCooldown <= 0) {
          if (actor.state !== 'attack') {
            this.setState(actor, 'attack');
            actor.attackTime = 0;
            actor.attackApplied = false;
          }
          actor.attackTime += dt;
          if (!actor.attackApplied && actor.attackTime >= 0.62) {
            actor.attackApplied = true;
            actor.attackCooldown = 2.15;
            if (this.playerHitCooldown <= 0) {
              this.playerHitCooldown = 1.35;
              onAttack(100);
            }
          }
          if (actor.attackTime >= 1.35) this.setState(actor, 'idle');
        } else {
          this.setState(actor, 'idle');
        }
        continue;
      }

      // Once spotted, a zombie keeps sprinting until it reaches attack range.
      if (actor.alerted) {
        this.setState(actor, 'run');
        this.direction.set(dx, 0, dz).normalize();
      } else {
        // Unalerted zombies roam the reserve rather than standing idle.
        actor.patrolWait = Math.max(0, actor.patrolWait - dt);
        if (actor.patrolTarget &&
            Math.hypot(actor.patrolTarget.x - actor.root.position.x, actor.patrolTarget.z - actor.root.position.z) < 1.1) {
          actor.patrolTarget = null;
          actor.patrolWait = 1 + Math.random() * 2;
        }
        if (!actor.patrolTarget && actor.patrolWait <= 0) {
          for (let attempt = 0; attempt < 18; attempt++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 7 + Math.random() * 17;
            const tx = THREE.MathUtils.clamp(actor.root.position.x + Math.cos(angle) * radius, -WORLD_PLAY_RADIUS + 8, WORLD_PLAY_RADIUS - 8);
            const tz = THREE.MathUtils.clamp(actor.root.position.z + Math.sin(angle) * radius, -WORLD_PLAY_RADIUS + 8, WORLD_PLAY_RADIUS - 8);
            const ty = groundHeightAt(tx, tz);
            const target = resolveCircleColliders(tx, ty, tz, 0.43, 1.78, this.colliders);
            if (!isInsideLakeWater(tx, tz, 1.2) && Math.hypot(target.x - tx, target.z - tz) < 0.3) {
              actor.patrolTarget = new THREE.Vector3(tx, ty, tz); break;
            }
          }
          if (!actor.patrolTarget) actor.patrolWait = 1 + Math.random() * 2;
        }
        if (!actor.patrolTarget) {
          this.setState(actor, 'idle');
          continue;
        }
        const pdx = actor.patrolTarget.x - actor.root.position.x;
        const pdz = actor.patrolTarget.z - actor.root.position.z;
        this.direction.set(pdx, 0, pdz).normalize();
        actor.root.rotation.y = Math.atan2(pdx, pdz);
        this.setState(actor, 'walk');
      }
      // A slow, heavy zombie should close distance without outrunning the player.
      const speed = actor.alerted ? 2.0 : 0.85;
      const y = groundHeightAt(actor.root.position.x, actor.root.position.z);
      const nx = actor.root.position.x + this.direction.x * speed * dt;
      const nz = actor.root.position.z + this.direction.z * speed * dt;
      if (isInsideLakeWater(nx, nz)) continue;
      let resolved = resolveCircleColliders(nx, y, nz, 0.43, 1.78, this.colliders);
      if (Math.hypot(resolved.x - nx, resolved.z - nz) > 0.18) {
        const sideA = this.direction.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.85);
        const sideB = this.direction.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.85);
        const a = resolveCircleColliders(actor.root.position.x + sideA.x * speed * dt, y, actor.root.position.z + sideA.z * speed * dt, 0.43, 1.78, this.colliders);
        const b = resolveCircleColliders(actor.root.position.x + sideB.x * speed * dt, y, actor.root.position.z + sideB.z * speed * dt, 0.43, 1.78, this.colliders);
        resolved = Math.hypot(playerX - a.x, playerZ - a.z) < Math.hypot(playerX - b.x, playerZ - b.z) ? a : b;
      }
      actor.root.position.x = resolved.x;
      actor.root.position.z = resolved.z;
      actor.root.position.y = groundHeightAt(resolved.x, resolved.z);
    }

    // One shared growl avoids 15 overlapping audio streams; volume follows the nearest alerted zombie.
    let nearestThreat = Infinity;
    for (const actor of this.actors) {
      if (actor.state === 'dead' || !actor.alerted) continue;
      nearestThreat = Math.min(nearestThreat, Math.hypot(playerX - actor.root.position.x, playerZ - actor.root.position.z));
    }
    if (nearestThreat <= NOTICE_DISTANCE) {
      const proximity = 1 - THREE.MathUtils.clamp(nearestThreat / NOTICE_DISTANCE, 0, 1);
      this.attackAudio.volume = THREE.MathUtils.clamp(0.06 + proximity * 0.78, 0, 0.84);
      if (this.attackAudio.paused) {
        this.attackAudio.currentTime = 0;
        void this.attackAudio.play().catch((error) => console.warn('[Reserve Hunt] Zombie attack audio could not play:', error));
      }
    } else {
      this.attackAudio.pause();
      this.attackAudio.currentTime = 0;
      this.attackAudio.volume = 0;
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

  reset() {
    for (const actor of this.actors) {
      actor.mixer.stopAllAction();
      this.scene.remove(actor.root);
    }
    this.actors.length = 0;
    this.playerHitCooldown = 0;
    this.attackAudio.pause();
    this.attackAudio.currentTime = 0;
    this.initialized = false;
  }

  dispose() {
    for (const actor of this.actors) {
      actor.mixer.stopAllAction();
      this.scene.remove(actor.root);
    }
    this.actors.length = 0;
    this.attackAudio.pause();
    this.attackAudio.removeAttribute('src');
    this.attackAudio.load();
    this.template = null;
  }
}