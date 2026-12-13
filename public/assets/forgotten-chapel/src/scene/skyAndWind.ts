import * as THREE from 'three';

export interface SkyAndAtmosphere {
  skyDome: THREE.Mesh;
  mistGroup: THREE.Group;
  setMode: (mode: 'golden' | 'morning' | 'overcast') => void;
  updateWindUniforms: (elapsedSec: number) => void;
  dispose: () => void;
}

export const windUniforms = {
  uTime: { value: 0 },
  uStrength: { value: 1.0 },
};

export function applyWindSwayToMaterial(
  mat: THREE.MeshStandardMaterial,
  amplitude = 0.08
): void {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniforms.uTime;
    shader.uniforms.uWindStrength = windUniforms.uStrength;

    shader.vertexShader =
      `uniform float uWindTime;\nuniform float uWindStrength;\n` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float instSeed = instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2] * 0.9;
      #else
        float instSeed = position.x + position.z;
      #endif
      float heightFactor = clamp(position.y * 1.8, 0.0, 1.2);
      float sway = sin(uWindTime * 1.75 + instSeed) * ${amplitude.toFixed(3)} * heightFactor * uWindStrength;
      transformed.x += sway;
      transformed.z += sway * 0.6;`
    );
  };
  mat.needsUpdate = true;
}

export function createSkyAndMist(scene: THREE.Scene, mobileQuality: boolean): SkyAndAtmosphere {
  // 1. Realistic Rayleigh/Mie Atmospheric Sky Dome + Animated Volumetric-Style Clouds
  const skyUniforms = {
    uTime: { value: 0 },
    uZenithColor: { value: new THREE.Color('#275b96') },
    uMidSkyColor: { value: new THREE.Color('#6697c5') },
    uHorizonColor: { value: new THREE.Color('#cfd8ca') },
    uSunColor: { value: new THREE.Color('#fff2d1') },
    uCloudLitColor: { value: new THREE.Color('#f7f6f0') },
    uCloudShadeColor: { value: new THREE.Color('#8a9bad') },
    uCloudCover: { value: 0.45 },
    uSunDir: { value: new THREE.Vector3(24, 36, -12).normalize() },
  };

  const skyGeo = new THREE.SphereGeometry(128, 36, 24);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uZenithColor;
      uniform vec3 uMidSkyColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uCloudLitColor;
      uniform vec3 uCloudShadeColor;
      uniform float uCloudCover;
      uniform vec3 uSunDir;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbmClouds(vec2 p) {
        float v = 0.0;
        float amp = 0.52;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          v += amp * noise2(p);
          p = rot * p * 2.04 + vec2(17.1, 9.2);
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // Multi-band realistic Rayleigh atmospheric sky gradient
        vec3 sky = mix(uHorizonColor, uMidSkyColor, smoothstep(0.0, 0.24, h));
        sky = mix(sky, uZenithColor, smoothstep(0.20, 0.88, h));

        // Mie forward scattering & crisp sun disc
        float sunCos = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += uSunColor * pow(sunCos, 6.0) * 0.22 * (1.0 - h * 0.55);
        sky += uSunColor * pow(sunCos, 48.0) * 0.38;
        float sunDisc = smoothstep(0.9991, 0.99975, sunCos);
        sky = mix(sky, vec3(1.0, 0.98, 0.9), sunDisc);

        // Project sky ray onto curved atmospheric cloud dome (eliminates horizon distortion)
        if (dir.y > 0.025) {
          float planeT = 1.0 / (dir.y + 0.16);
          vec2 uv = dir.xz * planeT * 1.15;

          // High wispy cirrus streaks
          vec2 cirrusUv = uv * vec2(1.4, 3.2) + vec2(uTime * 0.0045, uTime * 0.002);
          float cirrus = smoothstep(0.56, 0.88, fbmClouds(cirrusUv)) * 0.35;
          sky = mix(sky, uCloudLitColor, cirrus * smoothstep(0.04, 0.22, dir.y));

          // Billowing sunlit cumulus layer
          vec2 cumUv = uv * 1.35 + vec2(uTime * 0.009, uTime * 0.004);
          float cNoise = fbmClouds(cumUv);
          float threshold = 1.0 - uCloudCover;
          float density = smoothstep(threshold, threshold + 0.26, cNoise);

          // Sample offset toward sun for volumetric self-shadowing & bright silver-gold edges
          vec2 sunOff = normalize(uSunDir.xz + vec2(0.001)) * 0.085;
          float cLitSample = fbmClouds(cumUv + sunOff);
          float litFactor = clamp(0.58 + (cNoise - cLitSample) * 4.2 + sunCos * 0.25, 0.15, 1.0);

          vec3 cloudCol = mix(uCloudShadeColor, uCloudLitColor, litFactor);
          cloudCol += uSunColor * pow(sunCos, 10.0) * 0.22 * (1.0 - density * 0.45);

          // Fade clouds smoothly near the tree-line horizon
          float horizonFade = smoothstep(0.025, 0.17, dir.y);
          sky = mix(sky, cloudCol, density * horizonFade * 0.92);
        }

        // Subtle horizon atmospheric blend below horizon
        if (dir.y < 0.0) {
          sky = mix(uHorizonColor, uHorizonColor * 0.65, clamp(-dir.y * 4.0, 0.0, 1.0));
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.name = 'Atmosphere_SkyDome';
  scene.add(skyDome);

  // 2. Soft low forest mist layers hovering near the stream & far pines
  const mistGroup = new THREE.Group();
  mistGroup.name = 'Atmosphere_GroundMist';

  const mistCanvas = document.createElement('canvas');
  mistCanvas.width = 128;
  mistCanvas.height = 128;
  const mCtx = mistCanvas.getContext('2d')!;
  const grad = mCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(225, 236, 224, 0.24)');
  grad.addColorStop(0.55, 'rgba(198, 215, 198, 0.09)');
  grad.addColorStop(1, 'rgba(198, 215, 198, 0)');
  mCtx.fillStyle = grad;
  mCtx.fillRect(0, 0, 128, 128);

  const mistTex = new THREE.CanvasTexture(mistCanvas);
  mistTex.colorSpace = THREE.SRGBColorSpace;
  const mistMat = new THREE.MeshBasicMaterial({
    map: mistTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.36,
    side: THREE.DoubleSide,
  });

  const mistGeo = new THREE.PlaneGeometry(15, 15);
  mistGeo.rotateX(-Math.PI / 2);

  const mistCoords: Array<[number, number, number]> = [
    [-4.3, 0.45, -21.0],
    [-4.1, 0.55, -28.0],
    [-11.0, 0.85, -9.0],
    [11.5, 0.85, -10.5],
    [-10.5, 0.7, 10.5],
  ];
  const count = mobileQuality ? 3 : mistCoords.length;
  for (let i = 0; i < count; i++) {
    const [mx, my, mz] = mistCoords[i];
    const m = new THREE.Mesh(mistGeo, mistMat);
    m.position.set(mx, my, mz);
    mistGroup.add(m);
  }
  scene.add(mistGroup);

  const setMode = (mode: 'golden' | 'morning' | 'overcast') => {
    if (mode === 'golden') {
      skyUniforms.uZenithColor.value.set('#275b96');
      skyUniforms.uMidSkyColor.value.set('#6697c5');
      skyUniforms.uHorizonColor.value.set('#cfd8ca');
      skyUniforms.uSunColor.value.set('#fff2d1');
      skyUniforms.uCloudLitColor.value.set('#f7f6f0');
      skyUniforms.uCloudShadeColor.value.set('#8a9bad');
      skyUniforms.uCloudCover.value = 0.45;
      skyUniforms.uSunDir.value.set(24, 36, -12).normalize();
      mistMat.opacity = 0.34;
      windUniforms.uStrength.value = 1.0;
    } else if (mode === 'morning') {
      skyUniforms.uZenithColor.value.set('#3172b5');
      skyUniforms.uMidSkyColor.value.set('#78b2de');
      skyUniforms.uHorizonColor.value.set('#e6e8dc');
      skyUniforms.uSunColor.value.set('#fff4d8');
      skyUniforms.uCloudLitColor.value.set('#ffffff');
      skyUniforms.uCloudShadeColor.value.set('#a8bdd1');
      skyUniforms.uCloudCover.value = 0.42;
      skyUniforms.uSunDir.value.set(-20, 30, -16).normalize();
      mistMat.opacity = 0.62;
      windUniforms.uStrength.value = 0.75;
    } else {
      skyUniforms.uZenithColor.value.set('#546978');
      skyUniforms.uMidSkyColor.value.set('#778c96');
      skyUniforms.uHorizonColor.value.set('#a8b6b5');
      skyUniforms.uSunColor.value.set('#e6ecea');
      skyUniforms.uCloudLitColor.value.set('#d2dbdb');
      skyUniforms.uCloudShadeColor.value.set('#7a8890');
      skyUniforms.uCloudCover.value = 0.78;
      skyUniforms.uSunDir.value.set(10, 38, 8).normalize();
      mistMat.opacity = 0.48;
      windUniforms.uStrength.value = 1.35;
    }
  };

  const updateWindUniforms = (elapsedSec: number) => {
    windUniforms.uTime.value = elapsedSec;
    skyUniforms.uTime.value = elapsedSec;
    mistGroup.children.forEach((child, idx) => {
      child.rotation.y = elapsedSec * 0.03 * (idx % 2 === 0 ? 1 : -1);
    });
  };

  return {
    skyDome,
    mistGroup,
    setMode,
    updateWindUniforms,
    dispose: () => {
      skyGeo.dispose();
      skyMat.dispose();
      mistGeo.dispose();
      mistMat.dispose();
      mistTex.dispose();
    },
  };
}
