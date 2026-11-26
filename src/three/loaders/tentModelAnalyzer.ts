import * as THREE from 'three';

export interface UVRect {
  uMin: number;
  uMax: number;
  vMin: number;
  vMax: number;
}

export interface TentGeometryAnalysis {
  fabricMesh: THREE.Mesh | null;
  fabricMaterial: THREE.MeshStandardMaterial | null;
  innerFabricMaterial: THREE.MeshStandardMaterial | null;
  metalMaterials: THREE.MeshStandardMaterial[];
  legMeshes: THREE.Mesh[];
  mechanismMeshes: THREE.Mesh[];
  frameBounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
    halfW: number;
    halfD: number;
    eaveY: number;
    groundY: number;
    centerX: number;
    centerZ: number;
  };
  roofUv: UVRect;
  frontValanceUv: UVRect;
  fabricNormalMap: THREE.Texture | null;
  fabricRoughnessMap: THREE.Texture | null;
  baseLuminanceCanvas: HTMLCanvasElement | null;
}

/**
 * Extracts a subtle grayscale shading canvas from the GLB's fabric_Mat_BaseColor
 * texture so custom solid colors preserve realistic stitched seams and fold shadows.
 */
function buildLuminanceCanvas(texture: THREE.Texture | null): HTMLCanvasElement | null {
  if (!texture || !texture.image) return null;
  const img = texture.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, size, size);
  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;

  // Normalize brightness around ~240..255 so white stays crisp white and seams stay subtle
  let maxLum = 1;
  const lums = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    lums[i] = lum;
    if (lum > maxLum) maxLum = lum;
  }

  for (let i = 0; i < size * size; i++) {
    // Map normalized luminance into [215..255] for gentle realistic fabric depth
    const norm = Math.min(1, lums[i] / maxLum);
    const shaded = Math.round(212 + norm * 43);
    data[i * 4] = shaded;
    data[i * 4 + 1] = shaded;
    data[i * 4 + 2] = shaded;
    data[i * 4 + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Inspects a loaded Tent GLB scene to extract its actual meshes, materials,
 * leg/eave dimensions, and exact UV bounding rectangles for roof and front valance.
 */
export function analyzeTentScene(root: THREE.Object3D): TentGeometryAnalysis {
  let fabricMesh: THREE.Mesh | null = null;
  let fabricMaterial: THREE.MeshStandardMaterial | null = null;
  let innerFabricMaterial: THREE.MeshStandardMaterial | null = null;
  const metalMaterials: THREE.MeshStandardMaterial[] = [];
  const legMeshes: THREE.Mesh[] = [];
  const mechanismMeshes: THREE.Mesh[] = [];

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.castShadow = true;
    obj.receiveShadow = true;

    const nameLower = (obj.name || '').toLowerCase();
    const parentNameLower = (obj.parent?.name || '').toLowerCase();
    const matList = Array.isArray(obj.material) ? obj.material : [obj.material];

    for (const mat of matList) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      const matName = mat.name.toLowerCase();
      if (matName.includes('fabric_mat')) {
        fabricMesh = obj;
        fabricMaterial = mat;
      } else if (matName.includes('inner_fabric')) {
        innerFabricMaterial = mat;
      } else if (matName.includes('metal_mat')) {
        if (!metalMaterials.includes(mat)) {
          metalMaterials.push(mat);
        }
      }
    }

    if (nameLower.includes('leg') || parentNameLower.includes('leg')) {
      legMeshes.push(obj);
    } else if (nameLower.includes('mechanism') || parentNameLower.includes('mechanism')) {
      mechanismMeshes.push(obj);
    }
  });

  // Compute bounding box of the leg meshes to get exact eave height and leg span
  const legBox = new THREE.Box3();
  for (const leg of legMeshes) {
    leg.updateWorldMatrix(true, false);
    legBox.expandByObject(leg);
  }
  if (legBox.isEmpty()) {
    legBox.setFromObject(root);
  }

  const minX = legBox.min.x;
  const maxX = legBox.max.x;
  const minY = legBox.min.y;
  const maxY = legBox.max.y;
  const minZ = legBox.min.z;
  const maxZ = legBox.max.z;
  const halfW = (maxX - minX) / 2;
  const halfD = (maxZ - minZ) / 2;
  const centerX = (minX + maxX) / 2;
  const centerZ = (minZ + maxZ) / 2;

  // Analyze UV bounds from the fabric mesh geometry
  let roofUv: UVRect = { uMin: 0.13, uMax: 0.87, vMin: 0.13, vMax: 0.87 };
  let frontValanceUv: UVRect = { uMin: 0.22, uMax: 0.78, vMin: 0.875, vMax: 0.975 };

  if (fabricMesh) {
    const geom = (fabricMesh as THREE.Mesh).geometry;
    const posAttr = geom.getAttribute('position');
    const uvAttr = geom.getAttribute('uv');
    if (posAttr && uvAttr) {
      let rUMin = 1,
        rUMax = 0,
        rVMin = 1,
        rVMax = 0;
      let fUMin = 1,
        fUMax = 0,
        fVMin = 1,
        fVMax = 0;
      let roofCount = 0;
      let frontCount = 0;

      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const y = posAttr.getY(i);
        const z = posAttr.getZ(i);
        const u = uvAttr.getX(i);
        const v = uvAttr.getY(i);

        // Roof vertices sit above the eave line
        if (y > maxY + 0.03) {
          roofCount++;
          if (u < rUMin) rUMin = u;
          if (u > rUMax) rUMax = u;
          if (v < rVMin) rVMin = v;
          if (v > rVMax) rVMax = v;
        } else if (z > centerZ + halfD * 0.82 && Math.abs(x - centerX) < halfW * 0.88) {
          // Straight front valance span between corner curves
          frontCount++;
          if (u < fUMin) fUMin = u;
          if (u > fUMax) fUMax = u;
          if (v < fVMin) fVMin = v;
          if (v > fVMax) fVMax = v;
        }
      }

      if (roofCount > 10) {
        roofUv = { uMin: rUMin, uMax: rUMax, vMin: rVMin, vMax: rVMax };
      }
      if (frontCount > 10) {
        frontValanceUv = { uMin: fUMin, uMax: fUMax, vMin: fVMin, vMax: fVMax };
      }
    }
  }

  const fMat = fabricMaterial as THREE.MeshStandardMaterial | null;
  const fabricNormalMap = fMat?.normalMap ?? null;
  const fabricRoughnessMap = fMat?.roughnessMap ?? null;
  const baseLuminanceCanvas = buildLuminanceCanvas(fMat?.map ?? null);

  return {
    fabricMesh,
    fabricMaterial: fMat,
    innerFabricMaterial,
    metalMaterials,
    legMeshes,
    mechanismMeshes,
    frameBounds: {
      minX,
      maxX,
      minY,
      maxY,
      minZ,
      maxZ,
      halfW,
      halfD,
      eaveY: maxY,
      groundY: minY,
      centerX,
      centerZ,
    },
    roofUv,
    frontValanceUv,
    fabricNormalMap,
    fabricRoughnessMap,
    baseLuminanceCanvas,
  };
}
