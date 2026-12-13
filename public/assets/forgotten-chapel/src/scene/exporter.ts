import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

export interface ScenePartInfo {
  key: string;
  label: string;
  triangles: number;
  meshes: number;
}

export interface SceneStats {
  totalTriangles: number;
  totalMeshes: number;
  drawCalls: number;
  worldWidthMeters: number;
  worldDepthMeters: number;
  maxHeightMeters: number;
  parts: ScenePartInfo[];
}

export const PART_LABELS_UK: Record<string, string> = {
  Terrain_Polissya: 'Рельєф і струмок',
  Church_Main: 'Дерев’яна церква',
  Church_Graveyard: '7 могилок за церквою',
  Hut_Ruined: 'Зруйнована хатинка',
  Props_Cart_Barrels: 'Віз, бочки та ящики',
  Props_Campfires: 'Вогнища з камінням',
  Props_Fences: 'Дерев’яні огорожі',
  Props_Logs_Rocks: 'Повалені колоди і валуни',
  Trees_Conifers: 'Хвойні (сосни та ялини)',
  Trees_Deciduous: 'Листяні дерева',
  Foliage_Instanced: 'Трава, папороть і кущі',
};

function countObjectTriangles(root: THREE.Object3D): { triangles: number; meshes: number } {
  let triangles = 0;
  let meshes = 0;
  root.traverse((obj) => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      const im = obj as THREE.InstancedMesh;
      const geo = im.geometry;
      const baseTris = geo.index
        ? geo.index.count / 3
        : (geo.attributes.position?.count ?? 0) / 3;
      triangles += Math.round(baseTris * im.count);
      meshes += 1;
    } else if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      const geo = m.geometry;
      const tris = geo.index
        ? geo.index.count / 3
        : (geo.attributes.position?.count ?? 0) / 3;
      triangles += Math.round(tris);
      meshes += 1;
    }
  });
  return { triangles, meshes };
}

export function computeSceneStats(
  worldRoot: THREE.Group,
  renderer: THREE.WebGLRenderer
): SceneStats {
  const parts: ScenePartInfo[] = [];
  let totalTriangles = 0;
  let totalMeshes = 0;

  for (const child of worldRoot.children) {
    if (!PART_LABELS_UK[child.name]) continue;
    const { triangles, meshes } = countObjectTriangles(child);
    parts.push({
      key: child.name,
      label: PART_LABELS_UK[child.name],
      triangles,
      meshes,
    });
    totalTriangles += triangles;
    totalMeshes += meshes;
  }

  const box = new THREE.Box3().setFromObject(worldRoot);
  const size = new THREE.Vector3();
  box.getSize(size);

  return {
    totalTriangles,
    totalMeshes,
    drawCalls: renderer.info.render.calls,
    worldWidthMeters: Math.round(size.x * 10) / 10,
    worldDepthMeters: Math.round(size.z * 10) / 10,
    maxHeightMeters: Math.round(size.y * 10) / 10,
    parts,
  };
}

export async function exportObjectToGltf(
  target: THREE.Object3D,
  filenameBase: string,
  binary: boolean
): Promise<void> {
  const exporter = new GLTFExporter();

  // Temporarily hide non-geometry helpers or particle motes if exporting root
  const hidden: THREE.Object3D[] = [];
  target.traverse((obj) => {
    if (
      obj.name === 'Atmosphere_SunMotes' ||
      obj.name === 'Atmosphere_Sunbeams' ||
      (obj as THREE.Points).isPoints
    ) {
      if (obj.visible) {
        obj.visible = false;
        hidden.push(obj);
      }
    }
  });

  try {
    const result = await exporter.parseAsync(target, {
      binary,
      onlyVisible: true,
      maxTextureSize: 1024,
    });

    let blob: Blob;
    let ext: string;
    if (result instanceof ArrayBuffer) {
      blob = new Blob([result], { type: 'model/gltf-binary' });
      ext = 'glb';
    } else {
      const json = JSON.stringify(result, null, 2);
      blob = new Blob([json], { type: 'model/gltf+json' });
      ext = 'gltf';
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filenameBase}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  } finally {
    hidden.forEach((o) => {
      o.visible = true;
    });
  }
}
