import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

type Stalker3DProps = {
  walking: boolean;
  facing: number;
};

/** Деталізований процедурний 3D-сталкер для 2D-мапи. */
export const Stalker3D: React.FC<Stalker3DProps> = ({ walking, facing }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const actorRef = useRef<THREE.Group | null>(null);
  const animationRef = useRef<number | null>(null);
  const walkingRef = useRef(walking);
  const facingRef = useRef(facing);

  useEffect(() => { walkingRef.current = walking; }, [walking]);
  useEffect(() => { facingRef.current = facing; }, [facing]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1.45, 1.45, 1.8, -1.8, 0.1, 60);
    camera.position.set(0, 9.2, 2.46);
    camera.lookAt(0, 0.95, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(88, 100);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xdce8e0, 0x302b20, 2.05));
    const key = new THREE.DirectionalLight(0xffe4bf, 3.1);
    key.position.set(4, 8, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    scene.add(key);
    const coolFill = new THREE.DirectionalLight(0x9db7c2, 1.35);
    coolFill.position.set(-5, 4, -4);
    scene.add(coolFill);

    const actor = new THREE.Group();
    scene.add(actor);
    actorRef.current = actor;

    const mat = (color: number, roughness = 0.88, metalness = 0) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const jacket = mat(0x343c2b);
    const jacketLight = mat(0x4b5038);
    const darkCloth = mat(0x20251f);
    const pants = mat(0x34372d);
    const boot = mat(0x171a17, 0.72);
    const leather = mat(0x51402b);
    const canvas = mat(0x6a6040);
    const metal = mat(0x555d5b, 0.35, 0.72);
    const blackMetal = mat(0x171d1d, 0.3, 0.78);
    const skin = mat(0x9b765b);
    const glass = new THREE.MeshStandardMaterial({ color: 0x111a18, roughness: 0.22, metalness: 0.5 });

    const addMesh = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, position: [number, number, number], scale?: [number, number, number]) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position);
      if (scale) mesh.scale.set(...scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const box = (parent: THREE.Object3D, size: [number, number, number], material: THREE.Material, position: [number, number, number], bevel = false) => {
      const geometry = bevel ? new THREE.BoxGeometry(...size, 2, 0.035) : new THREE.BoxGeometry(...size);
      return addMesh(parent, geometry, material, position);
    };
    const limb = (parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material, radiusEnd = radius * 0.82) => {
      const direction = new THREE.Vector3().subVectors(b, a);
      const mesh = addMesh(parent, new THREE.CylinderGeometry(radiusEnd, radius, direction.length(), 10), material, [0, 0, 0]);
      mesh.position.copy(a).add(b).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
      return mesh;
    };
    const sphere = (parent: THREE.Object3D, radius: number, material: THREE.Material, position: [number, number, number], scale: [number, number, number] = [1, 1, 1]) =>
      addMesh(parent, new THREE.SphereGeometry(radius, 14, 10), material, position, scale);

    // Черевики, гомілки та коліна — окремі рухомі сегменти.
    const leftLeg = new THREE.Group(); leftLeg.position.set(-0.22, 0.92, 0); actor.add(leftLeg);
    const rightLeg = new THREE.Group(); rightLeg.position.set(0.22, 0.92, 0); actor.add(rightLeg);
    for (const leg of [leftLeg, rightLeg]) {
      limb(leg, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.43, 0.015), 0.115, pants);
      sphere(leg, 0.12, jacketLight, [0, -0.43, 0.015], [1, 1.05, 0.95]);
      limb(leg, new THREE.Vector3(0, -0.43, 0.015), new THREE.Vector3(0, -0.79, 0.04), 0.09, pants);
      box(leg, [0.2, 0.13, 0.34], boot, [0, -0.84, 0.105], true);
      box(leg, [0.205, 0.035, 0.34], leather, [0, -0.76, 0.105]);
      for (let i = 0; i < 3; i++) box(leg, [0.19, 0.018, 0.025], blackMetal, [0, -0.9, -0.01 + i * 0.09]);
      box(leg, [0.23, 0.12, 0.08], darkCloth, [0, -0.16, 0.015]);
    }

    // Таз, корпус із шарами куртки, коміром, кишенями та ременями.
    box(actor, [0.59, 0.3, 0.34], pants, [0, 0.96, -0.005], true);
    const torso = new THREE.Group(); torso.position.set(0, 1.34, 0); actor.add(torso);
    const chest = addMesh(torso, new THREE.CapsuleGeometry(0.27, 0.43, 5, 10), jacket, [0, 0.06, 0], [1, 1, 0.72]);
    chest.rotation.z = Math.PI;
    box(torso, [0.48, 0.13, 0.045], jacketLight, [0, 0.12, 0.19], true);
    box(torso, [0.16, 0.36, 0.035], darkCloth, [0, -0.04, 0.218]);
    box(torso, [0.2, 0.13, 0.055], canvas, [-0.15, -0.03, 0.225], true);
    box(torso, [0.2, 0.13, 0.055], canvas, [0.15, -0.03, 0.225], true);
    box(torso, [0.16, 0.035, 0.025], leather, [0, -0.2, 0.23]);
    for (let i = 0; i < 4; i++) sphere(torso, 0.018, metal, [0, 0.16 - i * 0.1, 0.247]);
    // Плечові накладки, комір і шарф.
    sphere(torso, 0.15, jacketLight, [-0.27, 0.25, 0], [1.15, 0.8, 1]);
    sphere(torso, 0.15, jacketLight, [0.27, 0.25, 0], [1.15, 0.8, 1]);
    box(torso, [0.31, 0.11, 0.29], darkCloth, [0, 0.32, 0], true);
    box(torso, [0.27, 0.055, 0.23], leather, [0, 0.29, 0.02]);

    // Рюкзак за спиною: корпус, клапан, кишені, стяжки та фурнітура.
    const pack = new THREE.Group(); pack.position.set(0, 1.52, -0.23); actor.add(pack);
    box(pack, [0.42, 0.53, 0.25], canvas, [0, 0, 0], true);
    box(pack, [0.38, 0.15, 0.27], jacketLight, [0, 0.19, 0.005], true);
    box(pack, [0.19, 0.22, 0.08], leather, [-0.13, -0.08, 0.16], true);
    box(pack, [0.19, 0.22, 0.08], leather, [0.13, -0.08, 0.16], true);
    box(pack, [0.035, 0.48, 0.035], darkCloth, [-0.12, 0, 0.145]);
    box(pack, [0.035, 0.48, 0.035], darkCloth, [0.12, 0, 0.145]);
    for (const x of [-0.13, 0.13]) {
      box(pack, [0.04, 0.07, 0.045], metal, [x, -0.18, 0.18]);
      sphere(pack, 0.025, blackMetal, [x, -0.18, 0.21]);
    }
    // Зовнішня фляга й закріплений збоку інструмент.
    const flask = new THREE.Group(); flask.position.set(-0.25, -0.02, 0.03); pack.add(flask);
    addMesh(flask, new THREE.CylinderGeometry(0.055, 0.065, 0.23, 10), leather, [0, 0, 0]);
    addMesh(flask, new THREE.CylinderGeometry(0.026, 0.026, 0.035, 8), metal, [0, 0.13, 0]);

    // Голова, балаклава, капюшон/кепка, окуляри та дрібні деталі.
    const head = new THREE.Group(); head.position.set(0, 1.86, 0.025); actor.add(head);
    sphere(head, 0.19, darkCloth, [0, 0, 0], [0.9, 1.08, 0.88]);
    sphere(head, 0.145, skin, [0, -0.015, 0.075], [0.9, 0.92, 0.82]);
    sphere(head, 0.16, jacketLight, [0, 0.105, -0.025], [1.12, 0.72, 1.08]);
    box(head, [0.34, 0.045, 0.25], darkCloth, [0, 0.13, 0.09], true);
    box(head, [0.24, 0.035, 0.16], leather, [0, 0.16, 0.17], true);
    box(head, [0.22, 0.055, 0.018], glass, [0, 0.005, 0.2]);
    box(head, [0.04, 0.025, 0.025], metal, [0, 0.005, 0.22]);

    // Руки з рукавами, ліктьовими накладками та рукавицями.
    const leftArm = new THREE.Group(); leftArm.position.set(-0.32, 1.55, 0.01); actor.add(leftArm);
    const rightArm = new THREE.Group(); rightArm.position.set(0.32, 1.55, 0.01); actor.add(rightArm);
    for (const [arm, side] of [[leftArm, -1], [rightArm, 1]] as const) {
      limb(arm, new THREE.Vector3(0, 0, 0), new THREE.Vector3(side * 0.1, -0.27, 0.08), 0.105, jacket);
      sphere(arm, 0.105, jacketLight, [side * 0.1, -0.27, 0.08]);
      limb(arm, new THREE.Vector3(side * 0.1, -0.27, 0.08), new THREE.Vector3(side * 0.13, -0.47, 0.18), 0.075, jacketLight);
      sphere(arm, 0.075, darkCloth, [side * 0.13, -0.47, 0.18]);
      sphere(arm, 0.073, leather, [side * 0.13, -0.55, 0.19], [1, 0.8, 0.9]);
      box(arm, [0.2, 0.07, 0.07], darkCloth, [side * 0.1, -0.27, 0.09]);
    }
    // Ремені через груди, рація та підсумки.
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.045), leather);
    strap.position.set(-0.12, 1.37, 0.205); strap.rotation.z = -0.27; actor.add(strap);
    box(actor, [0.13, 0.19, 0.07], darkCloth, [0.28, 1.36, 0.2], true);
    box(actor, [0.11, 0.12, 0.035], metal, [0.28, 1.37, 0.245]);
    box(actor, [0.17, 0.12, 0.08], leather, [-0.3, 1.08, 0.12], true);

    // Металошукач: руків'я, телескопічна штанга, кабель, блок керування й котушка.
    const detector = new THREE.Group(); detector.position.set(0.42, 1.36, 0.08); actor.add(detector);
    const grip = addMesh(detector, new THREE.CylinderGeometry(0.035, 0.04, 0.16, 8), blackMetal, [0, -0.04, 0]);
    grip.rotation.z = -0.35;
    const rod = limb(detector, new THREE.Vector3(0.03, -0.1, 0.04), new THREE.Vector3(0.43, -0.72, 0.5), 0.025, metal, 0.018);
    const control = box(detector, [0.17, 0.11, 0.12], blackMetal, [0.11, -0.19, 0.09], true);
    box(detector, [0.11, 0.018, 0.075], glass, [0.11, -0.13, 0.105]);
    for (let i = 0; i < 3; i++) sphere(detector, 0.014, i === 0 ? mat(0x5c9c63) : metal, [0.06 + i * 0.045, -0.22, 0.16]);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.026, 8, 24), blackMetal);
    coil.rotation.x = Math.PI / 2; coil.position.set(0.43, -0.76, 0.51); detector.add(coil);
    const coilInner = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 6, 20), metal);
    coilInner.rotation.x = Math.PI / 2; coilInner.position.copy(coil.position); detector.add(coilInner);
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, -0.13, 0.04), new THREE.Vector3(0.16, -0.2, 0.09),
      new THREE.Vector3(0.18, -0.43, 0.28), new THREE.Vector3(0.4, -0.7, 0.48),
    ]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 18, 0.009, 5, false), darkCloth);
    detector.add(cable);

    // М'яка контактна тінь під ногами.
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.47, 24), new THREE.MeshBasicMaterial({ color: 0x080b08, transparent: true, opacity: 0.36, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; shadow.scale.set(0.8, 1.6, 1); scene.add(shadow);

    const clock = new THREE.Clock();
    const render = () => {
      const delta = Math.min(clock.getDelta(), 0.04);
      const t = clock.elapsedTime;
      const moving = walkingRef.current;
      const stride = moving ? Math.sin(t * 11.5) : 0;
      leftLeg.rotation.x = stride * 0.48;
      rightLeg.rotation.x = -stride * 0.48;
      leftArm.rotation.x = -stride * 0.22;
      rightArm.rotation.x = moving ? 0.08 + Math.sin(t * 11.5 + 0.5) * 0.08 : 0.08;
      torso.rotation.z = moving ? Math.sin(t * 5.75) * 0.025 : 0;
      actor.position.y = moving ? Math.abs(Math.sin(t * 11.5)) * 0.018 : 0;
      // Перед моделі спрямований уздовж локальної +Z (обличчя та передні деталі — +Z, рюкзак — -Z).
      // Камера дивиться з боку +Z, тому нульовий yaw показує перед моделі донизу екрана.
      // Мапа: 0° = вгору, 90° = вправо, 180° = вниз, 270° = вліво.
      // Перетворення 180° - facing узгоджує напрямок носа з рухом джойстика.
      const targetYaw = THREE.MathUtils.degToRad(180 - facingRef.current);
      actor.rotation.y = THREE.MathUtils.damp(actor.rotation.y, targetYaw, 12, delta);
      detector.rotation.z = moving ? Math.sin(t * 11.5) * 0.025 : 0;
      renderer.render(scene, camera);
      animationRef.current = window.requestAnimationFrame(render);
    };
    render();

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      renderer.setSize(width, height, false);
      const aspect = width / height;
      camera.left = -1.65 * aspect;
      camera.right = 1.65 * aspect;
      camera.top = 1.9;
      camera.bottom = -1.9;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    return () => {
      if (animationRef.current !== null) window.cancelAnimationFrame(animationRef.current);
      observer.disconnect();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
      actorRef.current = null;
    };
  }, []);

  return <div ref={hostRef} className="h-[88px] w-[76px] overflow-visible" aria-label="3D-модель сталкера з металошукачем" />;
};
