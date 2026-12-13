import * as THREE from 'three';

export interface PolissyaLightingRig {
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  fillLight: THREE.DirectionalLight;
  godRaysGroup: THREE.Group;
  setTimeOfDay: (mode: 'golden' | 'morning' | 'overcast') => void;
  dispose: () => void;
}

export function createPolissyaLighting(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
  mobileQuality: boolean
): PolissyaLightingRig {
  const fogColor = new THREE.Color('#97a796');
  scene.background = fogColor.clone();
  scene.fog = new THREE.FogExp2(fogColor.getHex(), 0.005);

  // 1. Natural late-afternoon Polissya sunlight casting crisp soft clearing shadows
  const sunLight = new THREE.DirectionalLight('#ffe8c2', 2.85);
  sunLight.position.set(24, 36, -12);
  sunLight.target.position.set(0, 1.5, -1);
  scene.add(sunLight.target);

  if (!isSoftwareGl) {
    sunLight.castShadow = true;
    const shadowSize = mobileQuality ? 1024 : 2048;
    sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 115;
    const d = 42;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.024;
    sunLight.shadow.radius = 2.4;
  }
  scene.add(sunLight);

  // 2. Realistic sky / forest-floor GI hemisphere bounce
  const hemiLight = new THREE.HemisphereLight('#add0e2', '#313d23', 1.05);
  hemiLight.position.set(0, 48, 0);
  scene.add(hemiLight);

  // 3. Soft opposite bounce fill so shaded timber, graves & pine trunks reveal fine grain
  const fillLight = new THREE.DirectionalLight('#9ab8a4', 0.54);
  fillLight.position.set(-22, 16, 20);
  scene.add(fillLight);

  // 4. Subtle volumetric forest sunbeams streaming over church dome & pine clearing
  const godRaysGroup = new THREE.Group();
  godRaysGroup.name = 'Atmosphere_Sunbeams';

  const rayGeo = new THREE.ConeGeometry(5.2, 42, 16, 1, true);
  const rayMat = new THREE.MeshBasicMaterial({
    color: '#ffecc6',
    transparent: true,
    opacity: 0.032,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const rayConfigs = [
    { x: -1.8, y: 14, z: -4.5, rx: 0.34, rz: 0.42 },
    { x: 5.2, y: 15, z: -1.5, rx: 0.32, rz: 0.44 },
    { x: 0.4, y: 14, z: -10.5, rx: 0.34, rz: 0.40 },
    { x: -5.0, y: 14, z: -22.0, rx: 0.36, rz: 0.38 },
  ];
  for (const rc of rayConfigs) {
    const ray = new THREE.Mesh(rayGeo, rayMat);
    ray.position.set(rc.x, rc.y, rc.z);
    ray.rotation.set(rc.rx, 0, rc.rz);
    godRaysGroup.add(ray);
  }
  scene.add(godRaysGroup);

  const setTimeOfDay = (mode: 'golden' | 'morning' | 'overcast') => {
    if (mode === 'golden') {
      sunLight.color.set('#ffe8c2');
      sunLight.intensity = 2.85;
      sunLight.position.set(24, 36, -12);
      hemiLight.color.set('#add0e2');
      hemiLight.groundColor.set('#313d23');
      hemiLight.intensity = 1.05;
      fillLight.intensity = 0.54;
      scene.background = new THREE.Color('#97a796');
      (scene.fog as THREE.FogExp2).color.set('#97a796');
      (scene.fog as THREE.FogExp2).density = 0.005;
      rayMat.opacity = 0.032;
    } else if (mode === 'morning') {
      sunLight.color.set('#fff1d4');
      sunLight.intensity = 2.45;
      sunLight.position.set(-20, 30, -16);
      hemiLight.color.set('#bed9eb');
      hemiLight.groundColor.set('#35442b');
      hemiLight.intensity = 1.12;
      fillLight.intensity = 0.62;
      scene.background = new THREE.Color('#a6b9b1');
      (scene.fog as THREE.FogExp2).color.set('#a6b9b1');
      (scene.fog as THREE.FogExp2).density = 0.0074;
      rayMat.opacity = 0.044;
    } else {
      sunLight.color.set('#dce5e2');
      sunLight.intensity = 1.68;
      sunLight.position.set(10, 38, 8);
      hemiLight.color.set('#b9cac8');
      hemiLight.groundColor.set('#2e3828');
      hemiLight.intensity = 1.28;
      fillLight.intensity = 0.72;
      scene.background = new THREE.Color('#919e9d');
      (scene.fog as THREE.FogExp2).color.set('#919e9d');
      (scene.fog as THREE.FogExp2).density = 0.0072;
      rayMat.opacity = 0.01;
    }
  };

  return {
    sunLight,
    hemiLight,
    fillLight,
    godRaysGroup,
    setTimeOfDay,
    dispose: () => {
      rayGeo.dispose();
      rayMat.dispose();
    },
  };
}
