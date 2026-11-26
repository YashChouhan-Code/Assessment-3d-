import { useGLTF } from '@react-three/drei';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { getProductDefinition } from '../../features/product/productCatalog';
import { useConfiguratorStore } from '../../store/configuratorStore';
import type { PanelStyle } from '../../types/configuration';
import { analyzeTentScene } from '../loaders/tentModelAnalyzer';
import {
  applyFabricMaterialProperties,
  applyFrameMaterialProperties,
  createWallPanelMaterial,
} from '../materials/materialManager';
import { TentTextureManager } from '../textures/surfaceTextureRenderer';

function cloneSceneWithUniqueMaterials(source: THREE.Object3D): THREE.Object3D {
  const cloned = source.clone(true);
  cloned.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => m.clone());
      } else if (obj.material) {
        obj.material = obj.material.clone();
      }
    }
  });
  return cloned;
}

function createDrapedWallGeometry(width: number, height: number): THREE.PlaneGeometry {
  const geom = new THREE.PlaneGeometry(width, height, 28, 6);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Subtle vertical tension waves that fade at top/bottom edges
    const vNorm = (y + height / 2) / height;
    const edgeFade = Math.sin(vNorm * Math.PI);
    const ripple = Math.sin((x / Math.max(width, 0.1)) * Math.PI * 5) * 0.008 * edgeFade;
    pos.setZ(i, ripple);
  }
  geom.computeVertexNormals();
  return geom;
}

export function TentAssembly() {
  const productId = useConfiguratorStore((s) => s.productId);
  const variant = useConfiguratorStore((s) => s.variant);
  const sections = useConfiguratorStore((s) => s.sections);
  const frame = useConfiguratorStore((s) => s.frame);

  const product = getProductDefinition(productId);
  const sizeVariant =
    product.sizes.find((s) => s.id === variant.size) ?? product.sizes[0];

  const gltf = useGLTF(sizeVariant.modelPath);
  const [assetLoadTick, setAssetLoadTick] = useState(0);

  const { clonedScene, analysis } = useMemo(() => {
    const cloned = cloneSceneWithUniqueMaterials(gltf.scene);
    const analyzed = analyzeTentScene(cloned);
    return { clonedScene: cloned, analysis: analyzed };
  }, [gltf.scene]);

  const textureManager = useMemo(() => new TentTextureManager(), []);

  // Wall materials referencing the procedural CanvasTextures
  const wallMaterials = useMemo(() => {
    return {
      leftPanel: createWallPanelMaterial(
        textureManager.wallTextures.leftPanel,
        analysis.fabricNormalMap,
        variant.fabric,
        productId
      ),
      rightPanel: createWallPanelMaterial(
        textureManager.wallTextures.rightPanel,
        analysis.fabricNormalMap,
        variant.fabric,
        productId
      ),
      backPanel: createWallPanelMaterial(
        textureManager.wallTextures.backPanel,
        analysis.fabricNormalMap,
        variant.fabric,
        productId
      ),
    };
  }, [textureManager, analysis.fabricNormalMap]);

  // Dispose cloned GLB resources and wall materials cleanly
  useEffect(() => {
    return () => {
      clonedScene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    };
  }, [clonedScene]);

  useEffect(() => {
    return () => {
      wallMaterials.leftPanel.dispose();
      wallMaterials.rightPanel.dispose();
      wallMaterials.backPanel.dispose();
    };
  }, [wallMaterials]);

  useEffect(() => {
    return () => {
      textureManager.dispose();
    };
  }, [textureManager]);

  // Bind fabric_Mat to our dynamic 2048x2048 CanvasTexture atlas
  useEffect(() => {
    if (analysis.fabricMaterial) {
      analysis.fabricMaterial.map = textureManager.atlasTexture;
      analysis.fabricMaterial.color.set('#FFFFFF');
      applyFabricMaterialProperties(analysis.fabricMaterial, variant.fabric, productId);
    }
    if (analysis.innerFabricMaterial) {
      analysis.innerFabricMaterial.color.set('#F1F5F9');
      analysis.innerFabricMaterial.roughness = 0.85;
      analysis.innerFabricMaterial.needsUpdate = true;
    }
    applyFabricMaterialProperties(wallMaterials.leftPanel, variant.fabric, productId);
    applyFabricMaterialProperties(wallMaterials.rightPanel, variant.fabric, productId);
    applyFabricMaterialProperties(wallMaterials.backPanel, variant.fabric, productId);
  }, [analysis, textureManager, variant.fabric, productId, wallMaterials]);

  // Update GLB frame materials & visibility
  useEffect(() => {
    applyFrameMaterialProperties(analysis.metalMaterials, frame, productId);
    analysis.legMeshes.forEach((m) => {
      m.visible = frame.visible;
    });
    analysis.mechanismMeshes.forEach((m) => {
      m.visible = frame.visible;
    });
  }, [analysis, frame, productId]);

  // Toggle roof fabric mesh visibility
  useEffect(() => {
    if (analysis.fabricMesh) {
      analysis.fabricMesh.visible = sections.roof.visible;
    }
  }, [analysis, sections.roof.visible]);

  // Synchronize 2D Zustand sections -> 3D CanvasTextures
  useEffect(() => {
    const triggerRedraw = () => setAssetLoadTick((t) => t + 1);
    textureManager.updateFabricAtlas(
      sections.roof,
      sections.frontValance,
      analysis.roofUv,
      analysis.frontValanceUv,
      analysis.baseLuminanceCanvas,
      triggerRedraw
    );
    textureManager.updateWallTexture('leftPanel', sections.leftPanel, triggerRedraw);
    textureManager.updateWallTexture('rightPanel', sections.rightPanel, triggerRedraw);
    textureManager.updateWallTexture('backPanel', sections.backPanel, triggerRedraw);
  }, [
    textureManager,
    analysis,
    sections.roof,
    sections.frontValance,
    sections.leftPanel,
    sections.rightPanel,
    sections.backPanel,
    assetLoadTick,
  ]);

  const { minX, maxX, minZ, eaveY, groundY, halfW, halfD, centerX, centerZ } =
    analysis.frameBounds;
  const fullWallHeight = Math.max(0.5, eaveY - groundY);
  const halfWallHeight = fullWallHeight * 0.5;
  const sideWidth = Math.max(0.5, halfD * 2 - 0.04);
  const backWidth = Math.max(0.5, halfW * 2 - 0.04);

  const wallGeometries = useMemo(() => {
    return {
      backFull: createDrapedWallGeometry(backWidth, fullWallHeight),
      backHalf: createDrapedWallGeometry(backWidth, halfWallHeight),
      sideFull: createDrapedWallGeometry(sideWidth, fullWallHeight),
      sideHalf: createDrapedWallGeometry(sideWidth, halfWallHeight),
    };
  }, [backWidth, sideWidth, fullWallHeight, halfWallHeight]);

  useEffect(() => {
    return () => {
      Object.values(wallGeometries).forEach((g) => g.dispose());
    };
  }, [wallGeometries]);

  const showPanel = (id: 'leftPanel' | 'rightPanel' | 'backPanel') => {
    const sec = sections[id];
    return sec.visible && sec.panelStyle !== 'none';
  };

  const getWallY = (style: PanelStyle | undefined) => {
    const h = style === 'half' ? halfWallHeight : fullWallHeight;
    return groundY + 0.02 + h / 2;
  };

  const legPositions: Array<[number, number]> = [
    [minX + 0.03, minZ + 0.03],
    [maxX - 0.03, minZ + 0.03],
    [minX + 0.03, minZ + halfD * 2 - 0.03],
    [maxX - 0.03, minZ + halfD * 2 - 0.03],
  ];

  return (
    <group
      scale={[sizeVariant.modelScale, sizeVariant.modelScale, sizeVariant.modelScale]}
      position={[0, -groundY * sizeVariant.modelScale, 0]}
    >
      {/* Actual Supplied GLB Canopy & Frame */}
      <primitive object={clonedScene} />

      {/* Back Panel (faces forward into booth & outward) */}
      {showPanel('backPanel') && (
        <mesh
          geometry={
            sections.backPanel.panelStyle === 'half'
              ? wallGeometries.backHalf
              : wallGeometries.backFull
          }
          material={wallMaterials.backPanel}
          position={[centerX, getWallY(sections.backPanel.panelStyle), minZ + 0.02]}
          castShadow
          receiveShadow
        />
      )}

      {/* Left Side Panel (-X) */}
      {showPanel('leftPanel') && (
        <mesh
          geometry={
            sections.leftPanel.panelStyle === 'half'
              ? wallGeometries.sideHalf
              : wallGeometries.sideFull
          }
          material={wallMaterials.leftPanel}
          position={[minX + 0.02, getWallY(sections.leftPanel.panelStyle), centerZ]}
          rotation={[0, -Math.PI / 2, 0]}
          castShadow
          receiveShadow
        />
      )}

      {/* Right Side Panel (+X) */}
      {showPanel('rightPanel') && (
        <mesh
          geometry={
            sections.rightPanel.panelStyle === 'half'
              ? wallGeometries.sideHalf
              : wallGeometries.sideFull
          }
          material={wallMaterials.rightPanel}
          position={[maxX - 0.02, getWallY(sections.rightPanel.panelStyle), centerZ]}
          rotation={[0, Math.PI / 2, 0]}
          castShadow
          receiveShadow
        />
      )}

      {/* Optional 4pc Sandbag Weight Kit */}
      {frame.weightKit &&
        frame.visible &&
        legPositions.map(([lx, lz], idx) => (
          <group key={idx} position={[lx, groundY + 0.09, lz]}>
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.09, 0.1, 0.18, 16]} />
              <meshStandardMaterial color="#1E293B" roughness={0.9} metalness={0.05} />
            </mesh>
            <mesh position={[0, 0.05, 0]}>
              <torusGeometry args={[0.092, 0.012, 8, 20]} />
              <meshStandardMaterial color="#F59E0B" roughness={0.6} />
            </mesh>
          </group>
        ))}
    </group>
  );
}

// Preload primary default 10x10/8x8 model cleanly
useGLTF.preload('/models/Tent_8_8.glb');
