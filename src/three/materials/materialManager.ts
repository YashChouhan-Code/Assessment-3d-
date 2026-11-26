import * as THREE from 'three';
import { getProductDefinition } from '../../features/product/productCatalog';
import type { FrameConfig } from '../../types/configuration';
import type { FabricTypeId } from '../../types/product';

export function applyFabricMaterialProperties(
  material: THREE.MeshStandardMaterial,
  fabricId: FabricTypeId,
  productId: string
): void {
  const def = getProductDefinition(productId);
  const fabric = def.fabrics.find((f) => f.id === fabricId) ?? def.fabrics[0];

  material.roughness = fabric.roughness;
  material.metalness = 0.02;
  material.side = THREE.DoubleSide;
  material.needsUpdate = true;
}

export function applyFrameMaterialProperties(
  materials: THREE.MeshStandardMaterial[],
  frame: FrameConfig,
  productId: string
): void {
  const def = getProductDefinition(productId);
  const grade = def.frameGrades.find((g) => g.id === frame.grade) ?? def.frameGrades[0];

  for (const mat of materials) {
    mat.color.set(frame.color);
    mat.metalness =
      frame.finish === 'brushed-aluminum' ? Math.max(0.75, grade.metalness) : grade.metalness;
    mat.roughness =
      frame.finish === 'brushed-aluminum' ? Math.min(0.35, grade.roughness) : grade.roughness;
    mat.needsUpdate = true;
  }
}

export function createWallPanelMaterial(
  map: THREE.Texture,
  normalMap: THREE.Texture | null,
  fabricId: FabricTypeId,
  productId: string
): THREE.MeshStandardMaterial {
  const def = getProductDefinition(productId);
  const fabric = def.fabrics.find((f) => f.id === fabricId) ?? def.fabrics[0];

  return new THREE.MeshStandardMaterial({
    map,
    normalMap: normalMap ?? undefined,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: fabric.roughness,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
}
