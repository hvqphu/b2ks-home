/**
 * ============================================================================
 * B2KS 3D LOW-POLY ISOMETRIC SCENE RENDERER (Three.js via CDN)
 * ============================================================================
 * Module này chuyên dựng toàn bộ thế giới 3D phong cách Low-poly Isometric:
 * - Camera trực giao (OrthographicCamera) nghiêng 45 độ + bóng đổ mềm (Soft Shadows)
 * - Bảng màu Pastel tươi sáng, không viền đen (Zero black outlines)
 * - Khu phố 3D (đường nhựa vạch vàng, vỉa hè lát gạch, cỏ xanh mạ, cây, đèn đường, xe cộ, 15+ công trình)
 * - Nội thất Nhà phố 3D nhiều tầng & Phòng riêng 3D
 * - Nhân vật Chibi 3D đầu to thân nhỏ (12 kiểu tóc, trang phục, bóng tròn, xoay hướng mượt)
 * - Thú cưng 3D đồng hành (10 loài + trứng + tiến hóa + phụ kiện)
 */

import { buildCatalogItem3D, buildProceduralLabItem3D } from './itemModels3d';
import {
  MAP_FENCE_Y,
  STREET_WORLD,
  getNeighborhoodSurfaceAt,
  getParkingLotAccessRoadRects,
  getParkingLotSlots,
  getRiverCenterYAtX,
  getTerrainLayoutConfig,
  isPointInBlockedWater,
  normalizeMapTerrainTheme,
  resolveEditableLandmarks,
  sampleBridgeProfileAtU,
} from './constants.ts';
import {
  getActiveMemberVehicle,
  getGaragePart,
  getVehicleVisualSignature,
  isFlyingVehicle,
  isScooterVehicle,
  resolveVehicleColors,
} from './garageSystem.ts';

export {
  buildCatalogItem3D,
  buildProceduralLabItem3D,
  buildTownhouse3D,
  buildShopBuilding3D,
  buildOutdoorLandmark3D,
  buildChibiCharacter3D,
  buildForeignNpc3D,
  buildHelperRobot3D,
  buildCustomVehicle3D,
  buildGaragePart3D,
  buildDecorativeBuilding3D,
  buildVehicle3D,
};
export const WORLD_SCALE = 0.05; // 100px (2D) = 5 đơn vị 3D
const CAMERA_MODE_STORAGE_KEY = 'b2ks_camera_mode_v1';

export const PASTEL_PALETTE = {
  grassMain: '#63C13B',
  grassAlt: '#4FA92B',
  grassSnow: '#D2F2DC',
  hillFar: '#72CB4E',
  sidewalk: '#E3BA91',
  sidewalkTile: '#BA8552',
  asphalt: '#334155',
  roadLine: '#FBBF24',
  crosswalk: '#F8FAFC',
  wallCream: '#FFF3DA',
  wallTeal: '#0D9488',
  tealLight: '#14B8A6',
  accentOrange: '#F97316',
  accentYellow: '#FACC15',
  accentCoral: '#F43F5E',
  roofTerracotta: '#DC4C3E',
  woodWarm: '#B47B48',
  woodDark: '#7C4D2B',
  glassDay: '#7DD3FC',
  glassNight: '#FEF08A',
  skyDay: '#BAE6FD',
  skyDawn: '#FDBA74',
  skySunset: '#FB7185',
  skyNight: '#050A18',
  skyRain: '#94A3B8',
};

// Reusable math objects (zero GC allocations in animation loop)
let _THREE = null;
const _tmpVec3 = { x: 0, y: 0, z: 0 };

function createSeededRandom(seed) {
  let s = (seed || 1) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Phát hiện GPU phần mềm (SwiftShader/llvmpipe) để tự động tối ưu shadow & pixelRatio
 */
export function detectSoftwareWebGL() {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

/**
 * Tạo texture cỏ pastel, vỉa hè lát gạch, mặt đường, sân bóng & bóng tròn mềm
 */
export function createProceduralTextures(THREE, maxAnisotropy = 1) {
  // 1. Grass subtle checkerboard / blades texture
  const grassCanvas = document.createElement('canvas');
  grassCanvas.width = 256;
  grassCanvas.height = 256;
  const gCtx = grassCanvas.getContext('2d');
  gCtx.fillStyle = PASTEL_PALETTE.grassMain;
  gCtx.fillRect(0, 0, 256, 256);
  gCtx.fillStyle = PASTEL_PALETTE.grassAlt;
  gCtx.globalAlpha = 0.34;
  gCtx.fillRect(0, 0, 128, 128);
  gCtx.fillRect(128, 128, 128, 128);
  gCtx.globalAlpha = 0.42;
  for (let i = 0; i < 90; i++) {
    const gx = (i * 73) % 256;
    const gy = (i * 137) % 256;
    gCtx.fillStyle = i % 2 === 0 ? '#7EE054' : '#3E9421';
    gCtx.fillRect(gx, gy, 4, 8);
  }
  const grassTex = new THREE.CanvasTexture(grassCanvas);
  grassTex.wrapS = THREE.RepeatWrapping;
  grassTex.wrapT = THREE.RepeatWrapping;
  grassTex.repeat.set(22, 16);
  grassTex.colorSpace = THREE.SRGBColorSpace;
  grassTex.anisotropy = maxAnisotropy;

  // 2. Sidewalk warm light-brown brick paving texture
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 256;
  swCanvas.height = 256;
  const sCtx = swCanvas.getContext('2d');
  sCtx.fillStyle = PASTEL_PALETTE.sidewalkTile;
  sCtx.fillRect(0, 0, 256, 256);
  const brickShades = ['#E8C29B', '#DFB68C', '#E4BE96', '#D9AE82'];
  const brickH = 64;
  const brickW = 128;
  for (let row = 0; row < 4; row++) {
    const offsetX = row % 2 === 1 ? brickW / 2 : 0;
    for (let col = -1; col < 3; col++) {
      const bx = col * brickW + offsetX;
      const by = row * brickH;
      sCtx.fillStyle = brickShades[(row * 3 + col + 4) % brickShades.length];
      sCtx.fillRect(bx + 3, by + 3, brickW - 6, brickH - 6);
      sCtx.fillStyle = 'rgba(255, 248, 238, 0.28)';
      sCtx.fillRect(bx + 4, by + 4, brickW - 8, 5);
    }
  }
  const sidewalkTex = new THREE.CanvasTexture(swCanvas);
  sidewalkTex.wrapS = THREE.RepeatWrapping;
  sidewalkTex.wrapT = THREE.RepeatWrapping;
  sidewalkTex.repeat.set(24, 2.2);
  sidewalkTex.colorSpace = THREE.SRGBColorSpace;
  sidewalkTex.anisotropy = maxAnisotropy;

  const sidewalkVTex = sidewalkTex.clone();
  sidewalkVTex.needsUpdate = true;
  sidewalkVTex.wrapS = THREE.RepeatWrapping;
  sidewalkVTex.wrapT = THREE.RepeatWrapping;
  sidewalkVTex.repeat.set(2.2, 16);
  sidewalkVTex.colorSpace = THREE.SRGBColorSpace;
  sidewalkVTex.anisotropy = maxAnisotropy;

  // 3. Soft radial contact shadow disc
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 64;
  shCanvas.height = 64;
  const shCtx = shCanvas.getContext('2d');
  const grad = shCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.2)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 64, 64);
  const shadowTex = new THREE.CanvasTexture(shCanvas);
  shadowTex.colorSpace = THREE.SRGBColorSpace;

  // 4. Warm honey-oak wood plank floor texture (shared between house rooms & private room)
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 128;
  woodCanvas.height = 128;
  const wCtx = woodCanvas.getContext('2d');
  wCtx.fillStyle = '#E5AA6C';
  wCtx.fillRect(0, 0, 128, 128);
  wCtx.fillStyle = '#DB9B59';
  wCtx.fillRect(0, 32, 128, 32);
  wCtx.fillRect(0, 96, 128, 32);
  wCtx.fillStyle = '#C47D3B';
  for (let y = 0; y < 128; y += 32) {
    wCtx.fillRect(0, y, 128, 2);
    wCtx.fillRect((y * 2 + 24) % 128, y, 2, 32);
  }
  const woodTex = new THREE.CanvasTexture(woodCanvas);
  woodTex.wrapS = THREE.RepeatWrapping;
  woodTex.wrapT = THREE.RepeatWrapping;
  woodTex.repeat.set(8, 5);
  woodTex.colorSpace = THREE.SRGBColorSpace;
  woodTex.anisotropy = maxAnisotropy;

  // 5. Sleek Energy Charging Aircraft brand decal
  const enCanvas = document.createElement('canvas');
  enCanvas.width = 256;
  enCanvas.height = 96;
  const eCtx = enCanvas.getContext('2d');
  const bgGrad = eCtx.createLinearGradient(0, 0, 256, 96);
  bgGrad.addColorStop(0, '#0F172A');
  bgGrad.addColorStop(0.55, '#064E3B');
  bgGrad.addColorStop(1, '#0C4A6E');
  eCtx.fillStyle = bgGrad;
  eCtx.fillRect(0, 0, 256, 96);
  eCtx.strokeStyle = '#22D3EE';
  eCtx.lineWidth = 4;
  eCtx.strokeRect(4, 4, 248, 88);
  eCtx.fillStyle = '#FACC15';
  eCtx.beginPath();
  eCtx.moveTo(42, 16);
  eCtx.lineTo(24, 52);
  eCtx.lineTo(39, 52);
  eCtx.lineTo(31, 80);
  eCtx.lineTo(56, 42);
  eCtx.lineTo(40, 42);
  eCtx.closePath();
  eCtx.fill();
  eCtx.fillStyle = '#ECFEFF';
  eCtx.font = 'bold 31px sans-serif';
  eCtx.textAlign = 'left';
  eCtx.textBaseline = 'middle';
  eCtx.fillText('ENERGY', 66, 39);
  eCtx.fillStyle = '#34D399';
  eCtx.font = 'bold 17px sans-serif';
  eCtx.fillText('E-CHARGE', 66, 70);
  const energyBrandTex = new THREE.CanvasTexture(enCanvas);
  energyBrandTex.colorSpace = THREE.SRGBColorSpace;
  energyBrandTex.anisotropy = maxAnisotropy;

  return { grassTex, sidewalkTex, sidewalkVTex, shadowTex, woodTex, energyBrandTex };
}

/**
 * Helper tạo vật liệu PBR chuẩn Low-Poly (không viền đen, chia roughness rõ khối)
 */
export function createMaterialCache(THREE) {
  const cache = new Map();
  return {
    get(color, opts = {}) {
      const emInt = opts.emissiveIntensity ?? (opts.emissive ? 0.65 : 0);
      const sideVal = opts.side ?? THREE.FrontSide;
      const key = `${color}|${opts.roughness ?? 0.72}|${opts.metalness ?? 0.04}|${opts.emissive ?? 0}|${emInt}|${opts.opacity ?? 1}|${opts.flatShading ? 1 : 0}|${sideVal}`;
      if (cache.has(key)) return cache.get(key);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        roughness: opts.roughness ?? 0.72,
        metalness: opts.metalness ?? 0.04,
        flatShading: opts.flatShading ?? false,
        transparent: opts.transparent ?? (opts.opacity !== undefined && opts.opacity < 1),
        opacity: opts.opacity ?? 1,
        emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
        emissiveIntensity: emInt,
        side: sideVal,
      });
      cache.set(key, mat);
      return mat;
    },
    disposeAll() {
      cache.forEach((m) => m.dispose());
      cache.clear();
    },
  };
}

function makeBox(THREE, w, h, d, mat, castShadow = true, receiveShadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  return m;
}

function makeCyl(THREE, rt, rb, h, segs, mat, castShadow = true, receiveShadow = true) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  return m;
}

function makeSphere(THREE, r, ws, hs, mat, castShadow = true, receiveShadow = true) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), mat);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  return m;
}

function makeCone(THREE, r, h, radialSegs, mat, castShadow = true, receiveShadow = true) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, radialSegs), mat);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  return m;
}

/**
 * Dựng 5 loại cây Low-poly 3D chi tiết (nhiều tán, cành nhánh, bồn cây/quả)
 */
function buildTree3D(THREE, mats, kind, x, z, withPlanter = false) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const rand = createSeededRandom(Math.round(x * 13 + z * 7));
  const scaleVar = 0.9 + rand() * 0.22;
  group.scale.setScalar(scaleVar);

  if (withPlanter) {
    const curb = makeCyl(THREE, 0.95, 1.05, 0.28, 8, mats.get('#CBD5E1', { roughness: 0.78 }), false, true);
    curb.position.y = 0.14;
    const soil = makeCyl(THREE, 0.78, 0.78, 0.3, 8, mats.get('#78350F', { roughness: 0.92 }), false, true);
    soil.position.y = 0.15;
    group.add(curb, soil);
  }

  const canopyGroup = new THREE.Group();
  group.add(canopyGroup);
  group.userData.canopy = canopyGroup;
  group.userData.swayPhase = x * 0.2 + z * 0.15;

  if (kind === 'pine') {
    const trunk = makeCyl(THREE, 0.2, 0.34, 1.4, 8, mats.get('#6D3E21', { roughness: 0.88 }));
    trunk.position.y = 0.7;
    group.add(trunk);

    const tiers = [
      { r: 1.52, h: 1.7, y: 1.85, col: '#15803D' },
      { r: 1.2, h: 1.55, y: 2.75, col: '#16A34A' },
      { r: 0.88, h: 1.4, y: 3.6, col: '#22C55E' },
      { r: 0.52, h: 1.05, y: 4.3, col: '#4ADE80' },
    ];
    tiers.forEach((t, idx) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(t.r, t.h, 7),
        mats.get(t.col, { roughness: 0.76, flatShading: true })
      );
      cone.position.y = t.y;
      cone.rotation.y = idx * 0.45;
      cone.castShadow = true;
      cone.receiveShadow = true;
      canopyGroup.add(cone);
    });
  } else if (kind === 'sakura') {
    const barkMat = mats.get('#5C3A2E', { roughness: 0.88 });
    const trunk = makeCyl(THREE, 0.22, 0.36, 1.65, 8, barkMat);
    trunk.position.y = 0.82;
    const brL = makeCyl(THREE, 0.1, 0.15, 0.95, 6, barkMat);
    brL.position.set(-0.32, 1.55, 0.1);
    brL.rotation.z = 0.58;
    const brR = makeCyl(THREE, 0.1, 0.14, 0.9, 6, barkMat);
    brR.position.set(0.32, 1.6, -0.08);
    brR.rotation.z = -0.52;
    group.add(trunk, brL, brR);

    const puffs = [
      [0, 2.42, 0, 1.24, '#F472B6'],
      [-0.82, 2.08, 0.36, 0.85, '#F9A8D4'],
      [0.8, 2.15, -0.28, 0.88, '#EC4899'],
      [0.18, 2.95, 0.24, 0.8, '#FBCFE8'],
      [-0.25, 2.65, -0.58, 0.72, '#F472B6'],
    ];
    puffs.forEach(([px, py, pz, pr, col]) => {
      const sph = makeSphere(THREE, pr, 10, 8, mats.get(col, { roughness: 0.74, flatShading: true }));
      sph.position.set(px, py, pz);
      canopyGroup.add(sph);
    });
  } else if (kind === 'palm') {
    const trunkMat = mats.get('#A16207', { roughness: 0.86 });
    const ringMat = mats.get('#78350F', { roughness: 0.88 });
    for (let i = 0; i < 5; i++) {
      const seg = makeCyl(THREE, 0.19 - i * 0.018, 0.24 - i * 0.018, 0.68, 8, i % 2 === 0 ? trunkMat : ringMat);
      seg.position.set(i * 0.09, 0.34 + i * 0.62, 0);
      seg.rotation.z = -0.09;
      group.add(seg);
    }
    const crownX = 0.42;
    const crownY = 3.32;
    const cocoMat = mats.get('#78350F', { roughness: 0.6 });
    [[-0.18, 0.16], [0.2, -0.12], [0.02, 0.22]].forEach(([cx, cz]) => {
      const coco = makeSphere(THREE, 0.17, 8, 6, cocoMat);
      coco.position.set(crownX + cx, crownY - 0.18, cz);
      canopyGroup.add(coco);
    });
    const frondMat = mats.get('#22C55E', { roughness: 0.68, flatShading: true });
    const tipMat = mats.get('#4ADE80', { roughness: 0.68, flatShading: true });
    for (let a = 0; a < 7; a++) {
      const ang = (a * Math.PI * 2) / 7;
      const frondGroup = new THREE.Group();
      frondGroup.position.set(crownX, crownY, 0);
      frondGroup.rotation.y = ang;
      const inner = makeBox(THREE, 1.0, 0.1, 0.42, frondMat);
      inner.position.set(0.5, 0.06, 0);
      inner.rotation.z = -0.14;
      const outer = makeBox(THREE, 0.78, 0.08, 0.3, tipMat);
      outer.position.set(1.22, -0.12, 0);
      outer.rotation.z = -0.45;
      frondGroup.add(inner, outer);
      canopyGroup.add(frondGroup);
    }
  } else if (kind === 'orange') {
    const barkMat = mats.get('#78350F', { roughness: 0.86 });
    const trunk = makeCyl(THREE, 0.21, 0.34, 1.55, 8, barkMat);
    trunk.position.y = 0.77;
    const root = makeCyl(THREE, 0.28, 0.46, 0.35, 7, barkMat);
    root.position.y = 0.17;
    group.add(trunk, root);

    const leaves = makeSphere(THREE, 1.24, 10, 8, mats.get('#16A34A', { roughness: 0.76, flatShading: true }));
    leaves.position.y = 2.28;
    const sub1 = makeSphere(THREE, 0.86, 9, 7, mats.get('#22C55E', { roughness: 0.74, flatShading: true }));
    sub1.position.set(0.56, 2.48, 0.38);
    const sub2 = makeSphere(THREE, 0.72, 9, 7, mats.get('#4ADE80', { roughness: 0.72, flatShading: true }));
    sub2.position.set(-0.55, 2.35, -0.35);
    canopyGroup.add(leaves, sub1, sub2);

    const orangeMat = mats.get('#F97316', { roughness: 0.42 });
    [
      [-0.82, 2.15, 0.78],
      [0.78, 2.3, 0.86],
      [0.12, 2.75, 0.96],
      [-0.45, 1.98, -0.92],
      [0.52, 2.82, -0.35],
    ].forEach(([ox, oy, oz]) => {
      const fruit = makeSphere(THREE, 0.17, 7, 6, orangeMat);
      fruit.position.set(ox, oy, oz);
      canopyGroup.add(fruit);
    });
  } else {
    const barkMat = mats.get('#7C4D2B', { roughness: 0.86 });
    const trunk = makeCyl(THREE, 0.22, 0.36, 1.65, 8, barkMat);
    trunk.position.y = 0.82;
    const br = makeCyl(THREE, 0.1, 0.15, 0.85, 6, barkMat);
    br.position.set(-0.3, 1.48, 0.2);
    br.rotation.z = 0.52;
    group.add(trunk, br);

    const puffs = [
      [0, 2.32, 0, 1.28, '#16A34A'],
      [-0.64, 2.52, 0.44, 0.86, '#22C55E'],
      [0.68, 2.22, -0.32, 0.82, '#15803D'],
      [0.12, 2.9, 0.12, 0.76, '#4ADE80'],
    ];
    puffs.forEach(([px, py, pz, pr, col]) => {
      const sp = makeSphere(THREE, pr, 10, 8, mats.get(col, { roughness: 0.75, flatShading: true }));
      sp.position.set(px, py, pz);
      canopyGroup.add(sp);
    });
  }

  return group;
}

/**
 * Dựng cụm hoa 3D pastel có viền gỗ/đá nhẹ
 */
function buildFlowerCluster3D(THREE, mats, x, z, color, kind) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const bed = makeCyl(THREE, 0.68, 0.75, 0.12, 8, mats.get('#A16207', { roughness: 0.85 }), false, true);
  bed.position.y = 0.06;
  const soil = makeCyl(THREE, 0.56, 0.56, 0.14, 8, mats.get('#57534E', { roughness: 0.92 }), false, true);
  soil.position.y = 0.07;
  g.add(bed, soil);

  const leafMat = mats.get('#22C55E', { roughness: 0.8 });
  const stemMat = mats.get('#16A34A', { roughness: 0.8 });
  const petalCol = kind === 'sunflower' ? '#FACC15' : kind === 'lavender' ? '#A855F7' : color;
  const petalMat = mats.get(petalCol, { roughness: 0.52 });
  const centerMat = mats.get(kind === 'sunflower' ? '#78350F' : '#FEF08A', { roughness: 0.45 });

  [[-0.26, 0.14, 0.92], [0.24, -0.16, 1.08], [0.02, 0.25, 0.84], [-0.14, -0.22, 0.9]].forEach(([ox, oz, s]) => {
    const leaf = makeCyl(THREE, 0.18 * s, 0.22 * s, 0.06, 6, leafMat, false, true);
    leaf.position.set(ox, 0.14, oz);
    g.add(leaf);

    const stem = makeCyl(THREE, 0.035, 0.04, 0.34 * s, 5, stemMat, false, false);
    stem.position.set(ox, 0.14 + 0.17 * s, oz);
    g.add(stem);

    const head = makeSphere(THREE, 0.15 * s, 7, 6, petalMat, true, false);
    head.scale.y = 0.65;
    head.position.set(ox, 0.14 + 0.36 * s, oz);
    g.add(head);

    const core = makeSphere(THREE, 0.065 * s, 6, 5, centerMat, false, false);
    core.position.set(ox, 0.14 + 0.42 * s, oz);
    g.add(core);
  });
  return g;
}

/**
 * Dựng đèn đường 3D cổ điển hiện đại (tay đèn đôi trang trí & chóa phản quang)
 */
function buildStreetLamp3D(THREE, mats, x, z, isNight) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const poleMat = mats.get('#1E293B', { roughness: 0.4, metalness: 0.45 });
  const goldMat = mats.get('#F59E0B', { roughness: 0.35, metalness: 0.5 });

  const base = makeCyl(THREE, 0.22, 0.34, 0.36, 8, poleMat);
  base.position.y = 0.18;
  const collar = makeCyl(THREE, 0.16, 0.22, 0.14, 8, goldMat);
  collar.position.y = 0.42;
  const post = makeCyl(THREE, 0.08, 0.12, 2.65, 8, poleMat);
  post.position.y = 1.75;
  const arm = makeBox(THREE, 0.62, 0.09, 0.09, poleMat);
  arm.position.set(0.28, 2.98, 0);
  const brace = makeBox(THREE, 0.42, 0.06, 0.06, goldMat);
  brace.position.set(0.18, 2.8, 0);
  brace.rotation.z = 0.65;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.2, 8), poleMat);
  cap.position.set(0.54, 3.02, 0);
  g.add(base, collar, post, arm, brace, cap);

  const bulb = makeSphere(
    THREE,
    0.2,
    10,
    8,
    mats.get(isNight ? '#FEF08A' : '#F8FAFC', {
      roughness: 0.16,
      emissive: isNight ? '#FDE047' : null,
      emissiveIntensity: isNight ? 2.8 : 0,
    }),
    false,
    false
  );
  bulb.position.set(0.54, 2.82, 0);
  g.add(bulb);

  if (isNight) {
    const lightCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.85, 2.75, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.11,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    lightCone.position.set(0.54, 1.52, 0);
    const outerGlow = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 20),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    outerGlow.rotation.x = -Math.PI / 2;
    outerGlow.position.set(0.54, 0.168, 0);
    const innerGlow = new THREE.Mesh(
      new THREE.CircleGeometry(1.45, 16),
      new THREE.MeshBasicMaterial({
        color: 0xfef9c3,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    innerGlow.rotation.x = -Math.PI / 2;
    innerGlow.position.set(0.54, 0.174, 0);
    g.add(lightCone, outerGlow, innerGlow);
  }
  return g;
}

/**
 * Dựng ghế băng công viên vỉa hè
 */
function buildParkBench3D(THREE, mats, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0.14, z);
  g.rotation.y = rotY;
  const woodMat = mats.get('#D97706', { roughness: 0.72 });
  const ironMat = mats.get('#334155', { roughness: 0.45, metalness: 0.45 });

  [-0.85, 0.85].forEach((lx) => {
    const leg = makeBox(THREE, 0.14, 0.44, 0.62, ironMat);
    leg.position.set(lx, 0.22, 0);
    const arm = makeBox(THREE, 0.12, 0.24, 0.56, ironMat);
    arm.position.set(lx, 0.54, 0.02);
    g.add(leg, arm);
  });
  const seat = makeBox(THREE, 2.0, 0.1, 0.58, woodMat);
  seat.position.set(0, 0.44, 0.06);
  const back = makeBox(THREE, 2.0, 0.46, 0.1, woodMat);
  back.position.set(0, 0.76, -0.22);
  back.rotation.x = -0.14;
  g.add(seat, back);
  return g;
}

/**
 * Helper dựng cửa sổ có khung trắng, bậu cửa & kính phản chiếu rõ khối
 */
function addFramedWindow3D(THREE, mats, parent, x, y, z, w, h, frameMat, winMat, rotY = 0) {
  const wg = new THREE.Group();
  wg.position.set(x, y, z);
  wg.rotation.y = rotY;
  const frame = makeBox(THREE, w + 0.22, h + 0.22, 0.14, frameMat, false, true);
  const pane = makeBox(THREE, w, h, 0.18, winMat, false, false);
  const mullionV = makeBox(THREE, 0.08, h + 0.04, 0.2, frameMat, false, false);
  const mullionH = makeBox(THREE, w + 0.04, 0.08, 0.2, frameMat, false, false);
  const sill = makeBox(THREE, w + 0.34, 0.1, 0.28, frameMat, true, true);
  sill.position.set(0, -h / 2 - 0.12, 0.08);
  wg.add(frame, pane, mullionV, mullionH, sill);
  parent.add(wg);
  return wg;
}

/**
 * Helper dựng cửa ra vào thụt khung, bậc tam cấp & tay nắm kim loại
 */
function addRecessedDoor3D(THREE, mats, parent, x, y, z, w, h, frameMat, doorMat, handleMat) {
  const dg = new THREE.Group();
  dg.position.set(x, y, z);
  const frame = makeBox(THREE, w + 0.32, h + 0.18, 0.2, frameMat, true, true);
  const leaf = makeBox(THREE, w, h, 0.24, doorMat, true, true);
  const step = makeBox(THREE, w + 0.6, 0.14, 0.65, mats.get('#CBD5E1', { roughness: 0.78 }), true, true);
  step.position.set(0, -h / 2 + 0.06, 0.32);
  const handle = makeSphere(THREE, 0.08, 8, 6, handleMat || mats.get('#FACC15', { roughness: 0.25, metalness: 0.65 }), false, false);
  handle.position.set(w * 0.32, -0.08, 0.16);
  dg.add(frame, leaf, step, handle);
  parent.add(dg);
  return dg;
}

/**
 * Dựng các khối mái/tháp trang trí cho 4 hình dáng building (classic / modern / pavilion / castle)
 */
function addBuildingShapeDecor3D(THREE, mats, group, shape, width, height, depth) {
  if (shape === 'modern') {
    const frameMat = mats.get('#0F172A', { roughness: 0.35, metalness: 0.3 });
    const ledMat = mats.get('#38BDF8', { roughness: 0.2, emissive: '#38BDF8', emissiveIntensity: 0.75 });
    const leftFin = makeBox(THREE, 0.45, height + 0.8, depth + 0.4, frameMat);
    leftFin.position.set(-width / 2 - 0.25, (height + 0.8) / 2, 0);
    const rightFin = makeBox(THREE, 0.45, height + 0.8, depth + 0.4, frameMat);
    rightFin.position.set(width / 2 + 0.25, (height + 0.8) / 2, 0);
    const topLed = makeBox(THREE, width + 1.0, 0.22, depth + 0.6, ledMat);
    topLed.position.set(0, height + 0.45, 0);
    group.add(leftFin, rightFin, topLed);
  } else if (shape === 'pavilion') {
    const pillarMat = mats.get('#DC2626', { roughness: 0.55 });
    const goldMat = mats.get('#FACC15', { roughness: 0.35, metalness: 0.45 });
    [-width / 2 - 0.2, width / 2 + 0.2].forEach((px) => {
      const col = makeCyl(THREE, 0.18, 0.2, height, 8, pillarMat);
      col.position.set(px, height / 2, depth / 2 - 0.2);
      const base = makeBox(THREE, 0.5, 0.25, 0.5, goldMat);
      base.position.set(px, 0.125, depth / 2 - 0.2);
      group.add(col, base);
    });
    const pagoda = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(width, depth) * 0.72, 1.5, 4),
      mats.get('#EF4444', { roughness: 0.55, flatShading: true })
    );
    pagoda.rotation.y = Math.PI / 4;
    pagoda.position.set(0, height + 0.85, 0);
    pagoda.castShadow = true;
    const finial = makeSphere(THREE, 0.24, 8, 8, goldMat);
    finial.position.set(0, height + 1.65, 0);
    group.add(pagoda, finial);
  } else if (shape === 'castle') {
    const stoneMat = mats.get('#CBD5E1', { roughness: 0.82 });
    const spireMat = mats.get('#6366F1', { roughness: 0.55, flatShading: true });
    const flagMat = mats.get('#F43F5E', { roughness: 0.5 });
    [-width / 2 - 0.35, width / 2 + 0.35].forEach((tx) => {
      const turret = makeCyl(THREE, 0.65, 0.72, height + 1.4, 8, stoneMat);
      turret.position.set(tx, (height + 1.4) / 2, 0);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.6, 8), spireMat);
      spire.position.set(tx, height + 2.15, 0);
      spire.castShadow = true;
      const flag = makeBox(THREE, 0.6, 0.32, 0.06, flagMat);
      flag.position.set(tx + 0.3, height + 2.85, 0);
      group.add(turret, spire, flag);
    });
    // Battlements across roof
    for (let bx = -width / 2 + 0.4; bx <= width / 2 - 0.4; bx += 0.9) {
      const merlon = makeBox(THREE, 0.45, 0.45, 0.45, stoneMat);
      merlon.position.set(bx, height + 0.22, depth / 2 - 0.2);
      group.add(merlon);
    }
  } else if (shape === 'christmas') {
    const snowMat = mats.get('#F8FAFC', { roughness: 0.78 });
    const pineMat = mats.get('#15803D', { roughness: 0.75 });
    const redBowMat = mats.get('#DC2626', { roughness: 0.45 });
    const snowCap = makeBox(THREE, width + 0.65, 0.26, depth + 0.65, snowMat);
    snowCap.position.set(0, height + 0.22, 0);
    const garland = makeBox(THREE, width + 0.55, 0.24, 0.24, pineMat);
    garland.position.set(0, height - 0.08, depth / 2 + 0.22);
    group.add(snowCap, garland);
    [-width / 2 + 0.25, 0, width / 2 - 0.25].forEach((rx) => {
      const bow = makeBox(THREE, 0.42, 0.36, 0.28, redBowMat);
      bow.position.set(rx, height - 0.08, depth / 2 + 0.34);
      group.add(bow);
    });
    const bulbPalette = ['#FACC15', '#EF4444', '#22C55E', '#38BDF8'];
    let bi = 0;
    for (let bx = -width / 2 + 0.35; bx <= width / 2 - 0.35; bx += 0.75) {
      const col = bulbPalette[bi % bulbPalette.length];
      bi++;
      const bulb = makeSphere(
        THREE,
        0.13,
        6,
        6,
        mats.get(col, { emissive: col, emissiveIntensity: 1.35 }),
        false,
        false
      );
      bulb.position.set(bx, height - 0.25, depth / 2 + 0.36);
      group.add(bulb);
    }
  }
}

/**
 * Dựng Nhà Phố Gia Đình 3D (nền đá tương phản, phào chỉ tầng, ban công kính, mái hiên, ống khói & vườn hoa)
 */
function buildTownhouse3D(THREE, mats, x, z, style, shape, isNight, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY || 0;

  let wallCol = '#FFF8EE';
  let wainscotCol = '#D97706';
  let trimCol = '#FB923C';
  let roofCol = '#C2410C';
  if (style === 'modern') {
    wallCol = '#F8FAFC';
    wainscotCol = '#334155';
    trimCol = '#0EA5E9';
    roofCol = '#1E293B';
  } else if (style === 'pastel') {
    wallCol = '#ECFDF5';
    wainscotCol = '#0F766E';
    trimCol = '#2DD4BF';
    roofCol = '#EAB308';
  }
  if (shape === 'castle') {
    wallCol = '#F1F5F9';
    wainscotCol = '#475569';
    trimCol = '#6366F1';
    roofCol = '#4338CA';
  } else if (shape === 'modern') {
    wallCol = '#F8FAFC';
    wainscotCol = '#1E293B';
    trimCol = '#0284C7';
    roofCol = '#0F172A';
  } else if (shape === 'pavilion') {
    wallCol = '#FFFBEB';
    wainscotCol = '#991B1B';
    trimCol = '#F59E0B';
    roofCol = '#DC2626';
  } else if (shape === 'christmas') {
    wallCol = '#FFFDF7';
    wainscotCol = '#14532D';
    trimCol = '#DC2626';
    roofCol = '#1E293B';
  }

  // Front paved courtyard & stone border curb
  const yard = makeBox(THREE, 11.2, 0.14, 8.0, mats.get('#E2E8F0', { roughness: 0.85 }), false, true);
  yard.position.set(0, 0.07, 0.85);
  const path = makeBox(THREE, 2.2, 0.16, 2.5, mats.get('#CBD5E1', { roughness: 0.82 }), false, true);
  path.position.set(0, 0.08, 3.6);
  g.add(yard, path);

  // Main 3-story building body + high-contrast lower plinth
  const W = 8.2;
  const H = 8.4;
  const D = 5.4;
  const plinth = makeBox(THREE, W + 0.3, 0.9, D + 0.3, mats.get(wainscotCol, { roughness: 0.72 }));
  plinth.position.set(0, 0.52, -0.4);
  const body = makeBox(THREE, W, H, D, mats.get(wallCol, { roughness: 0.75 }));
  body.position.set(0, H / 2 + 0.14, -0.4);
  g.add(plinth, body);

  // Contrasting side chimney stack
  const chimney = makeBox(THREE, 0.75, 3.2, 0.75, mats.get('#78350F', { roughness: 0.8 }));
  chimney.position.set(W / 2 - 1.0, H + 0.6, -1.6);
  const chimCap = makeBox(THREE, 0.98, 0.2, 0.98, mats.get('#451A03', { roughness: 0.7 }));
  chimCap.position.set(W / 2 - 1.0, H + 2.2, -1.6);
  g.add(chimney, chimCap);

  const trimMat = mats.get(trimCol, { roughness: 0.52 });
  const frameMat = mats.get('#FFFFFF', { roughness: 0.45 });
  const winMat = mats.get(isNight ? PASTEL_PALETTE.glassNight : PASTEL_PALETTE.glassDay, {
    roughness: 0.14,
    metalness: 0.18,
    emissive: isNight ? '#FBBF24' : null,
    emissiveIntensity: isNight ? 1.95 : 0,
  });

  // Floor ledges, glass balconies, and framed windows with flower boxes
  [2.9, 5.7].forEach((fy) => {
    const band = makeBox(THREE, W + 0.48, 0.3, D + 0.48, trimMat);
    band.position.set(0, fy, -0.4);
    g.add(band);

    const railPostMat = mats.get('#1E293B', { roughness: 0.4, metalness: 0.35 });
    const balcDeck = makeBox(THREE, 5.6, 0.16, 1.05, trimMat);
    balcDeck.position.set(0, fy + 0.18, D / 2 - 0.05);
    const balcGlass = makeBox(THREE, 5.3, 0.62, 0.1, mats.get('#7DD3FC', { roughness: 0.2, transparent: true, opacity: 0.55 }));
    balcGlass.position.set(0, fy + 0.56, D / 2 + 0.4);
    const balcRail = makeBox(THREE, 5.6, 0.08, 0.14, railPostMat);
    balcRail.position.set(0, fy + 0.88, D / 2 + 0.4);
    g.add(balcDeck, balcGlass, balcRail);

    [-2.05, 0, 2.05].forEach((wx) => {
      addFramedWindow3D(THREE, mats, g, wx, fy + 1.38, D / 2 - 0.38, 1.35, 1.35, frameMat, winMat);
    });
  });

  // Ground floor windows & recessed front door with porch columns
  [-2.55, 2.55].forEach((wx) => {
    addFramedWindow3D(THREE, mats, g, wx, 1.55, D / 2 - 0.38, 1.35, 1.35, frameMat, winMat);
    const planter = makeBox(THREE, 1.45, 0.32, 0.45, mats.get('#92400E', { roughness: 0.8 }));
    planter.position.set(wx, 0.45, D / 2 - 0.18);
    const bush = makeSphere(THREE, 0.32, 7, 6, mats.get('#22C55E', { roughness: 0.78 }));
    bush.scale.set(1.8, 0.75, 0.8);
    bush.position.set(wx, 0.68, D / 2 - 0.18);
    g.add(planter, bush);
  });

  addRecessedDoor3D(
    THREE,
    mats,
    g,
    0,
    1.28,
    D / 2 - 0.38,
    1.6,
    2.2,
    frameMat,
    mats.get(shape === 'castle' ? '#78350F' : '#6D28D9', { roughness: 0.55 })
  );
  const canopy = makeBox(THREE, 2.8, 0.24, 1.25, mats.get(roofCol, { roughness: 0.55 }));
  canopy.position.set(0, 2.6, D / 2 + 0.16);
  [-1.15, 1.15].forEach((cx) => {
    const post = makeCyl(THREE, 0.1, 0.12, 2.4, 8, frameMat);
    post.position.set(cx, 1.34, D / 2 + 0.62);
    g.add(post);
  });
  g.add(canopy);

  // Roof by shape
  if (shape === 'modern') {
    const roof = makeBox(THREE, W + 0.9, 0.65, D + 0.9, mats.get(roofCol, { roughness: 0.45 }));
    roof.position.set(0, H + 0.45, -0.4);
    const pent = makeBox(THREE, 4.4, 1.15, 3.2, mats.get('#0284C7', { roughness: 0.4 }));
    pent.position.set(-0.6, H + 1.28, -0.6);
    g.add(roof, pent);
  } else if (shape === 'classic' || shape === 'christmas') {
    const eaves = makeBox(THREE, W + 0.9, 0.28, D + 0.9, trimMat);
    eaves.position.set(0, H + 0.26, -0.4);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(6.5, 2.75, 4),
      mats.get(roofCol, { roughness: 0.64, flatShading: true })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, H + 1.7, -0.4);
    roof.castShadow = true;
    const dormer = makeBox(THREE, 1.5, 1.1, 1.3, mats.get(wallCol, { roughness: 0.72 }));
    dormer.position.set(0, H + 1.0, 1.4);
    g.add(eaves, roof, dormer);
    if (shape === 'christmas') {
      const snowMat = mats.get('#F8FAFC', { roughness: 0.78 });
      const pineMat = mats.get('#15803D', { roughness: 0.75 });
      const snowEave = makeBox(THREE, W + 1.05, 0.22, D + 1.05, snowMat);
      snowEave.position.set(0, H + 0.44, -0.4);
      const snowRoofCap = new THREE.Mesh(
        new THREE.ConeGeometry(5.6, 2.15, 4),
        snowMat
      );
      snowRoofCap.rotation.y = Math.PI / 4;
      snowRoofCap.position.set(0, H + 2.02, -0.4);
      const dormerSnow = makeBox(THREE, 1.75, 0.2, 1.45, snowMat);
      dormerSnow.position.set(0, H + 1.62, 1.4);
      const giftCols = ['#EF4444', '#22C55E', '#3B82F6', '#FACC15'];
      [
        { x: -2.1, z: 3.1, s: 0.72, c: giftCols[0] },
        { x: 2.0, z: 3.1, s: 0.68, c: giftCols[1] },
        { x: 2.65, z: 2.7, s: 0.55, c: giftCols[2] },
      ].forEach((gf) => {
        const box = makeBox(THREE, gf.s, gf.s * 0.85, gf.s, mats.get(gf.c, { roughness: 0.48 }));
        box.position.set(gf.x, gf.s * 0.42 + 0.14, gf.z);
        const rib = makeBox(THREE, gf.s + 0.05, gf.s * 0.9, 0.12, mats.get('#FACC15', { roughness: 0.35 }));
        rib.position.set(gf.x, gf.s * 0.42 + 0.14, gf.z);
        g.add(box, rib);
      });
      const miniTree = makeCone(THREE, 0.8, 2.1, 8, pineMat);
      miniTree.position.set(-3.2, 1.25, 3.0);
      const star = makeSphere(THREE, 0.18, 6, 6, mats.get('#FACC15', { emissive: '#FDE047', emissiveIntensity: 1.8 }), false, false);
      star.position.set(-3.2, 2.38, 3.0);
      g.add(snowEave, snowRoofCap, dormerSnow, miniTree, star);
    }
  }
  addBuildingShapeDecor3D(THREE, mats, g, shape, W, H + 0.14, D);
  if (isNight) {
    const porchLamp = makeSphere(
      THREE,
      0.18,
      8,
      6,
      mats.get('#FEF08A', { emissive: '#FDE047', emissiveIntensity: 2.4 }),
      false,
      false
    );
    porchLamp.position.set(0, 2.38, D / 2 + 0.48);
    const yardGlow = new THREE.Mesh(
      new THREE.CircleGeometry(3.8, 18),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    yardGlow.rotation.x = -Math.PI / 2;
    yardGlow.position.set(0, 0.17, 3.6);
    g.add(porchLamp, yardGlow);
  }
  return g;
}

/**
 * Dựng 10 công trình cửa hàng / khu chức năng 3D sắc nét, tương phản rõ & thể hiện đúng chức năng
 */
function buildShopBuilding3D(THREE, mats, x, z, type, shape, isNight, rotY = 0, extraTex = null) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY || 0;

  // Paved terrace + dark curb rim for contrast
  const curb = makeBox(THREE, 11.2, 0.1, 8.0, mats.get('#94A3B8', { roughness: 0.85 }), false, true);
  curb.position.set(0, 0.05, 0.5);
  const terrace = makeBox(THREE, 10.8, 0.16, 7.6, mats.get('#F1F5F9', { roughness: 0.85 }), false, true);
  terrace.position.set(0, 0.08, 0.5);
  g.add(curb, terrace);

  const frameMat = mats.get('#FFFFFF', { roughness: 0.45 });
  const darkFrameMat = mats.get('#1E293B', { roughness: 0.45 });
  const winMat = mats.get(isNight ? '#FEF08A' : '#7DD3FC', {
    roughness: 0.14,
    metalness: 0.15,
    emissive: isNight ? '#FBBF24' : null,
    emissiveIntensity: isNight ? 1.9 : 0,
  });

  if (type === 'supermarket') {
    const plinth = makeBox(THREE, 9.6, 0.85, 5.5, mats.get('#C2410C', { roughness: 0.7 }));
    plinth.position.set(0, 0.55, -0.3);
    const body = makeBox(THREE, 9.2, 4.1, 5.2, mats.get('#FFFDF5', { roughness: 0.76 }));
    body.position.set(0, 2.25, -0.3);
    const fascia = makeBox(
      THREE,
      9.8,
      1.15,
      5.7,
      mats.get('#EA580C', { roughness: 0.5, emissive: isNight ? '#EA580C' : null, emissiveIntensity: isNight ? 0.52 : 0 })
    );
    fascia.position.set(0, 4.82, -0.3);
    const roofRim = makeBox(THREE, 10.1, 0.25, 6.0, mats.get('#9A3412', { roughness: 0.5 }));
    roofRim.position.set(0, 5.48, -0.3);
    g.add(plinth, body, fascia, roofRim);

    // Striped canopy awning
    for (let i = 0; i < 8; i++) {
      const stripe = makeBox(
        THREE,
        1.12,
        0.32,
        1.35,
        mats.get(i % 2 === 0 ? '#EF4444' : '#FFFFFF', { roughness: 0.55 })
      );
      stripe.position.set(-3.92 + i * 1.12, 3.35, 2.75);
      stripe.rotation.x = 0.26;
      g.add(stripe);
    }

    // Sliding glass double doors + flanked display windows
    addRecessedDoor3D(THREE, mats, g, 0, 1.45, 2.28, 2.5, 2.4, darkFrameMat, winMat);
    [-3.05, 3.05].forEach((wx) => addFramedWindow3D(THREE, mats, g, wx, 1.8, 2.28, 1.9, 1.5, frameMat, winMat));

    // Giant 3D Shopping Cart Roof Sign!
    const cartMat = mats.get('#FACC15', { roughness: 0.3, metalness: 0.45 });
    const basket = makeBox(THREE, 1.75, 0.95, 1.15, cartMat);
    basket.position.set(0, 6.3, 0.5);
    const handle = makeBox(THREE, 0.22, 0.8, 1.15, mats.get('#EF4444', { roughness: 0.45 }));
    handle.position.set(-0.98, 6.55, 0.5);
    [-0.55, 0.55].forEach((cx) => {
      const wheel = makeCyl(THREE, 0.2, 0.2, 0.16, 10, darkFrameMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(cx, 5.72, 0.9);
      g.add(wheel);
    });
    g.add(basket, handle);

    // Produce crates beside front terrace
    ['#EF4444', '#22C55E', '#FACC15'].forEach((fc, fi) => {
      const crate = makeBox(THREE, 0.82, 0.45, 0.72, mats.get('#92400E', { roughness: 0.8 }));
      crate.position.set(-3.4 + fi * 0.95, 0.38, 3.05);
      const fruit = makeSphere(THREE, 0.26, 8, 6, mats.get(fc, { roughness: 0.45 }));
      fruit.position.set(-3.4 + fi * 0.95, 0.66, 3.05);
      g.add(crate, fruit);
    });

    addBuildingShapeDecor3D(THREE, mats, g, shape, 9.2, 5.5, 5.2);
  } else if (type === 'cross_world') {
    const plinth = makeBox(THREE, 10.2, 0.45, 6.4, mats.get('#1E1B4B', { roughness: 0.6 }));
    plinth.position.set(0, 0.35, -0.2);
    const body = makeBox(THREE, 9.2, 4.5, 5.2, mats.get('#312E81', { roughness: 0.55 }));
    body.position.set(0, 2.7, -0.3);
    const roofTrim = makeBox(THREE, 9.8, 0.55, 5.8, mats.get('#F59E0B', { roughness: 0.3, metalness: 0.5 }));
    roofTrim.position.set(0, 5.15, -0.3);
    g.add(plinth, body, roofTrim);

    const goldMat = mats.get('#FACC15', { roughness: 0.25, metalness: 0.6 });
    [-3.7, 3.7].forEach((px) => {
      const pil = makeCyl(THREE, 0.42, 0.52, 4.6, 8, goldMat);
      pil.position.set(px, 2.75, 2.35);
      const orb = makeSphere(THREE, 0.46, 10, 8, mats.get('#38BDF8', { emissive: '#38BDF8', emissiveIntensity: 0.9 }));
      orb.position.set(px, 5.4, 2.35);
      g.add(pil, orb);
    });

    const portalRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.62, 0.24, 10, 24),
      mats.get('#FACC15', { roughness: 0.25, metalness: 0.6, emissive: '#F59E0B', emissiveIntensity: 0.65 })
    );
    portalRing.position.set(0, 2.68, 2.52);
    const portalCore = new THREE.Mesh(
      new THREE.CircleGeometry(1.42, 20),
      mats.get('#38BDF8', { roughness: 0.1, emissive: '#7C3AED', emissiveIntensity: 0.95, side: THREE.DoubleSide })
    );
    portalCore.position.set(0, 2.68, 2.48);
    // Floating diamond crystal above portal
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.78, 0),
      mats.get('#22D3EE', { roughness: 0.15, emissive: '#06B6D4', emissiveIntensity: 0.8 })
    );
    crystal.position.set(0, 6.45, 0.6);
    g.userData.portalRing = portalRing;
    g.userData.floatingCrystal = crystal;
    g.add(portalRing, portalCore, crystal);
    addBuildingShapeDecor3D(THREE, mats, g, shape, 9.2, 5.2, 5.2);
  } else if (type === 'pet_shop') {
    const plinth = makeBox(THREE, 9.4, 0.75, 5.6, mats.get('#0F766E', { roughness: 0.7 }));
    plinth.position.set(0, 0.5, -0.3);
    const body = makeBox(THREE, 9.0, 4.0, 5.2, mats.get('#FFF7ED', { roughness: 0.76 }));
    body.position.set(0, 2.2, -0.3);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(6.8, 1.9, 4),
      mats.get('#F59E0B', { roughness: 0.55, flatShading: true })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 5.15, -0.3);
    roof.castShadow = true;
    const fascia = makeBox(THREE, 9.5, 0.55, 5.6, mats.get('#0D9488', { roughness: 0.5 }));
    fascia.position.set(0, 4.25, -0.3);
    g.add(plinth, body, fascia, roof);

    for (let i = 0; i < 6; i++) {
      const aw = makeBox(THREE, 1.45, 0.28, 1.2, mats.get(i % 2 === 0 ? '#FBBF24' : '#F472B6', { roughness: 0.55 }));
      aw.position.set(-3.62 + i * 1.45, 3.2, 2.72);
      aw.rotation.x = 0.24;
      g.add(aw);
    }
    addRecessedDoor3D(THREE, mats, g, 0, 1.4, 2.28, 1.8, 2.25, frameMat, mats.get('#EC4899', { roughness: 0.55 }));
    [-2.8, 2.8].forEach((wx) => addFramedWindow3D(THREE, mats, g, wx, 1.75, 2.28, 1.8, 1.4, frameMat, winMat));

    // Giant roof paw emblem + floating golden pet egg
    const pawPad = makeCyl(THREE, 0.65, 0.65, 0.28, 12, mats.get('#F472B6', { roughness: 0.45 }));
    pawPad.rotation.x = Math.PI / 2;
    pawPad.position.set(-2.2, 4.65, 2.58);
    g.add(pawPad);
    [-0.5, 0, 0.5].forEach((px, pi) => {
      const toe = makeSphere(THREE, 0.22, 8, 6, mats.get('#F472B6', { roughness: 0.45 }));
      toe.position.set(-2.2 + px, 5.25 + (pi === 1 ? 0.14 : 0), 2.62);
      g.add(toe);
    });
    const egg = makeSphere(THREE, 0.78, 12, 10, mats.get('#FDE047', { roughness: 0.3 }));
    egg.scale.set(0.85, 1.25, 0.85);
    egg.position.set(2.2, 5.7, 0.6);
    g.userData.floatingEgg = egg;
    g.add(egg);

    // Outdoor doghouse beside entrance!
    const dhBase = makeBox(THREE, 1.15, 0.9, 1.15, mats.get('#B45309', { roughness: 0.78 }));
    dhBase.position.set(-3.7, 0.6, 3.15);
    const dhRoof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.7, 4), mats.get('#EF4444', { roughness: 0.6, flatShading: true }));
    dhRoof.rotation.y = Math.PI / 4;
    dhRoof.position.set(-3.7, 1.35, 3.15);
    g.add(dhBase, dhRoof);

    addBuildingShapeDecor3D(THREE, mats, g, shape, 9.0, 4.9, 5.2);
  } else if (type === 'arcade') {
    const body = makeBox(THREE, 9.0, 4.8, 5.4, mats.get('#0F172A', { roughness: 0.42, metalness: 0.2 }));
    body.position.set(0, 2.54, -0.3);
    const sideAccent = makeBox(THREE, 9.3, 0.7, 5.7, mats.get('#7C3AED', { roughness: 0.35, emissive: '#6D28D9', emissiveIntensity: isNight ? 1.05 : 0.4 }));
    sideAccent.position.set(0, 5.1, -0.3);
    const marquee = makeBox(THREE, 8.2, 1.05, 0.72, mats.get('#F43F5E', { roughness: 0.3, emissive: '#E11D48', emissiveIntensity: isNight ? 1.35 : 0.6 }));
    marquee.position.set(0, 4.45, 2.48);
    const screen = makeBox(THREE, 5.4, 1.85, 0.25, mats.get('#14B8A6', { roughness: 0.15, emissive: '#2DD4BF', emissiveIntensity: isNight ? 1.25 : 0.55 }));
    screen.position.set(0, 2.7, 2.44);
    const deck = makeBox(THREE, 7.2, 0.42, 1.15, mats.get('#FACC15', { roughness: 0.4 }));
    deck.position.set(0, 1.48, 2.8);
    g.add(body, sideAccent, marquee, screen, deck);

    // Giant 3D Joystick & buttons on roof!
    const jBase = makeBox(THREE, 2.4, 0.36, 1.6, mats.get('#334155', { roughness: 0.4 }));
    jBase.position.set(0, 5.6, 0.4);
    const jStick = makeCyl(THREE, 0.14, 0.16, 1.15, 8, mats.get('#E2E8F0', { metalness: 0.6, roughness: 0.25 }));
    jStick.position.set(-0.55, 6.25, 0.4);
    const jBall = makeSphere(THREE, 0.42, 10, 8, mats.get('#EF4444', { roughness: 0.25, emissive: '#EF4444', emissiveIntensity: 0.3 }));
    jBall.position.set(-0.55, 6.95, 0.4);
    g.add(jBase, jStick, jBall);

    ['#EF4444', '#38BDF8', '#4ADE80'].forEach((bc, bi) => {
      const btn = makeCyl(THREE, 0.24, 0.24, 0.26, 10, mats.get(bc, { roughness: 0.3, emissive: bc, emissiveIntensity: 0.45 }));
      btn.position.set(-2.1 + bi * 0.72, 1.78, 2.95);
      g.add(btn);
    });
    addRecessedDoor3D(THREE, mats, g, 2.4, 1.25, 2.42, 1.45, 2.1, mats.get('#38BDF8', { emissive: '#0EA5E9', emissiveIntensity: 0.4 }), mats.get('#1E293B'));
    addBuildingShapeDecor3D(THREE, mats, g, shape, 9.0, 5.3, 5.4);
  } else if (type === 'lab') {
    const plinth = makeBox(THREE, 9.5, 0.7, 5.7, mats.get('#0F172A', { roughness: 0.45, metalness: 0.2 }));
    plinth.position.set(0, 0.45, -0.3);
    const body = makeBox(THREE, 9.0, 3.8, 5.4, mats.get('#F8FAFC', { roughness: 0.55 }));
    body.position.set(0, 2.1, -0.3);
    const band = makeBox(THREE, 9.4, 0.85, 5.7, mats.get('#0284C7', { roughness: 0.4 }));
    band.position.set(0, 4.15, -0.3);
    const dome = makeSphere(
      THREE,
      2.35,
      14,
      10,
      mats.get('#38BDF8', { roughness: 0.14, transparent: true, opacity: 0.62, emissive: '#0284C7', emissiveIntensity: 0.32 })
    );
    dome.position.set(-0.8, 4.55, -0.3);
    const mast = makeCyl(THREE, 0.08, 0.12, 1.5, 8, mats.get('#94A3B8', { metalness: 0.7, roughness: 0.3 }));
    mast.position.set(-0.8, 7.25, -0.3);
    const beacon = makeSphere(THREE, 0.3, 10, 8, mats.get('#22D3EE', { emissive: '#22D3EE', emissiveIntensity: 1.1 }));
    beacon.position.set(-0.8, 8.0, -0.3);
    g.userData.beacon = beacon;

    // Giant bubbling green Erlenmeyer flask on right roof wing!
    const flaskBody = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 1.35, 12),
      mats.get('#4ADE80', { roughness: 0.25, emissive: '#22C55E', emissiveIntensity: 0.45 })
    );
    flaskBody.position.set(2.6, 5.2, 0.2);
    const flaskNeck = makeCyl(THREE, 0.24, 0.28, 0.75, 10, mats.get('#E0F2FE', { roughness: 0.2, transparent: true, opacity: 0.75 }));
    flaskNeck.position.set(2.6, 6.05, 0.2);
    g.add(plinth, body, band, dome, mast, beacon, flaskBody, flaskNeck);

    addRecessedDoor3D(THREE, mats, g, 0, 1.35, 2.38, 1.9, 2.3, darkFrameMat, winMat);
    [-2.9, 2.9].forEach((wx) => addFramedWindow3D(THREE, mats, g, wx, 2.25, 2.38, 1.8, 1.4, darkFrameMat, winMat));
    addBuildingShapeDecor3D(THREE, mats, g, shape, 9.0, 4.6, 5.4);
  } else if (type === 'flea_market') {
    const deck = makeBox(THREE, 9.8, 0.38, 6.0, mats.get('#FEF3C7', { roughness: 0.85 }));
    deck.position.set(0, 0.28, -0.2);
    g.add(deck);
    const stallCols = ['#FB923C', '#34D399', '#38BDF8', '#F472B6'];
    const crateCols = ['#EF4444', '#FACC15', '#8B5CF6', '#EC4899'];
    for (let i = 0; i < 4; i++) {
      const sx = -3.3 + i * 2.2;
      const counter = makeBox(THREE, 1.88, 1.15, 1.45, mats.get('#B47B48', { roughness: 0.82 }));
      counter.position.set(sx, 0.9, 0.8);
      const cloth = makeBox(THREE, 1.94, 0.28, 1.5, mats.get(stallCols[i], { roughness: 0.6 }));
      cloth.position.set(sx, 1.48, 0.8);
      const goods = makeSphere(THREE, 0.28, 8, 6, mats.get(crateCols[i], { roughness: 0.5 }));
      goods.position.set(sx - 0.35, 1.75, 0.85);
      const box2 = makeBox(THREE, 0.45, 0.38, 0.45, mats.get('#FDE047', { roughness: 0.55 }));
      box2.position.set(sx + 0.38, 1.78, 0.8);

      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.48, 1.15, 4),
        mats.get(stallCols[i], { roughness: 0.62, flatShading: true })
      );
      canopy.rotation.y = Math.PI / 4;
      canopy.position.set(sx, 3.2, 0.4);
      canopy.castShadow = true;
      const post = makeCyl(THREE, 0.08, 0.08, 2.6, 6, mats.get('#78350F', { roughness: 0.85 }));
      post.position.set(sx, 1.75, 0.1);
      g.add(counter, cloth, goods, box2, canopy, post);
    }
    const signFrame = makeBox(THREE, 9.4, 1.56, 0.44, mats.get('#FACC15', { roughness: 0.35, emissive: '#F59E0B', emissiveIntensity: isNight ? 1.15 : 0.22 }));
    signFrame.position.set(0, 4.68, 1.65);
    const signBacking = makeBox(THREE, 9.0, 1.32, 0.48, mats.get('#451A03', { roughness: 0.45 }));
    signBacking.position.set(0, 4.68, 1.67);
    g.add(signFrame, signBacking);
    [-4.15, 4.15].forEach((px) => {
      const pole = makeCyl(THREE, 0.11, 0.13, 3.6, 8, mats.get('#78350F', { roughness: 0.7 }));
      pole.position.set(px, 2.2, 1.65);
      g.add(pole);
    });
    if (extraTex) {
      const ledScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(8.72, 1.16),
        new THREE.MeshBasicMaterial({ map: extraTex })
      );
      ledScreen.position.set(0, 4.68, 1.92);
      g.add(ledScreen);
    }
    if (isNight) {
      for (let bi = -3.6; bi <= 3.6; bi += 1.2) {
        const festoon = makeSphere(THREE, 0.14, 7, 6, mats.get('#FEF08A', { emissive: '#FACC15', emissiveIntensity: 2.3 }), false, false);
        festoon.position.set(bi, 3.72, 1.68);
        g.add(festoon);
      }
    }
  } else if (type === 'english') {
    const plinth = makeBox(THREE, 9.5, 0.72, 5.6, mats.get('#0F766E', { roughness: 0.7 }));
    plinth.position.set(0, 0.46, -0.3);
    const body = makeBox(THREE, 9.0, 4.2, 5.2, mats.get('#F8FAFC', { roughness: 0.76 }));
    body.position.set(0, 2.25, -0.3);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(6.9, 2.2, 4),
      mats.get('#0F766E', { roughness: 0.6, flatShading: true })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 5.45, -0.3);
    roof.castShadow = true;
    g.add(plinth, body, roof);

    const colMat = mats.get('#FFFFFF', { roughness: 0.55 });
    [-3.7, -1.7, 1.7, 3.7].forEach((cx) => {
      const col = makeCyl(THREE, 0.24, 0.28, 3.9, 8, colMat);
      col.position.set(cx, 2.3, 2.38);
      g.add(col);
    });
    addRecessedDoor3D(THREE, mats, g, 0, 1.4, 2.28, 1.85, 2.3, mats.get('#0F766E'), mats.get('#D97706', { roughness: 0.6 }));
    [-2.7, 2.7].forEach((wx) => addFramedWindow3D(THREE, mats, g, wx, 2.3, 2.28, 1.25, 1.6, mats.get('#0F766E'), winMat));

    // Clock cupola + open giant book crest!
    const clockRim = makeCyl(THREE, 0.78, 0.78, 0.22, 16, mats.get('#F59E0B', { roughness: 0.35, metalness: 0.5 }));
    clockRim.rotation.x = Math.PI / 2;
    clockRim.position.set(0, 5.05, 2.34);
    const clockFace = makeCyl(THREE, 0.62, 0.62, 0.26, 16, mats.get('#FFFFFF', { roughness: 0.35 }));
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.set(0, 5.05, 2.36);
    const gradCap = makeBox(THREE, 1.5, 0.16, 1.5, mats.get('#1E293B', { roughness: 0.45 }));
    gradCap.position.set(0, 6.65, -0.3);
    gradCap.rotation.y = Math.PI / 4;
    g.add(clockRim, clockFace, gradCap);
    addBuildingShapeDecor3D(THREE, mats, g, shape, 9.0, 4.5, 5.2);
  } else if (type === 'fashion') {
    const plinth = makeBox(THREE, 9.3, 0.65, 5.4, mats.get('#9D174D', { roughness: 0.65 }));
    plinth.position.set(0, 0.4, -0.3);
    const body = makeBox(THREE, 8.8, 4.3, 5.0, mats.get('#FFF1F2', { roughness: 0.75 }));
    body.position.set(0, 2.3, -0.3);
    const header = makeBox(THREE, 9.4, 0.92, 5.45, mats.get('#DB2777', { roughness: 0.48 }));
    header.position.set(0, 4.82, -0.3);
    const crown = makeCyl(THREE, 0.95, 0.68, 0.8, 6, mats.get('#FACC15', { roughness: 0.25, metalness: 0.6 }));
    crown.position.set(0, 5.65, 0.8);
    const carpet = makeBox(THREE, 2.0, 0.06, 2.2, mats.get('#E11D48', { roughness: 0.8 }), false, true);
    carpet.position.set(0, 0.18, 3.2);
    g.add(plinth, body, header, crown, carpet);

    addRecessedDoor3D(THREE, mats, g, 0, 1.38, 2.18, 1.65, 2.25, mats.get('#FACC15'), winMat);
    // Display windows with mini mannequins inside!
    [-2.55, 2.55].forEach((wx, wi) => {
      const showcase = makeBox(THREE, 2.1, 2.45, 0.45, winMat);
      showcase.position.set(wx, 1.75, 2.24);
      const mannequin = makeCyl(
        THREE,
        0.22,
        0.48,
        1.25,
        8,
        mats.get(wi === 0 ? '#EC4899' : '#8B5CF6', { roughness: 0.5 })
      );
      mannequin.position.set(wx, 1.5, 2.46);
      const mHead = makeSphere(THREE, 0.2, 8, 6, mats.get('#FDE68A', { roughness: 0.5 }));
      mHead.position.set(wx, 2.3, 2.46);
      g.add(showcase, mannequin, mHead);
    });
    addBuildingShapeDecor3D(THREE, mats, g, shape, 8.8, 5.2, 5.0);
  } else if (type === 'salon') {
    const plinth = makeBox(THREE, 9.0, 0.65, 5.4, mats.get('#5B21B6', { roughness: 0.65 }));
    plinth.position.set(0, 0.4, -0.3);
    const body = makeBox(THREE, 8.6, 4.2, 5.0, mats.get('#FAF5FF', { roughness: 0.74 }));
    body.position.set(0, 2.25, -0.3);
    const header = makeBox(THREE, 9.2, 0.92, 5.45, mats.get('#7C3AED', { roughness: 0.48 }));
    header.position.set(0, 4.72, -0.3);
    g.add(plinth, body, header);

    addRecessedDoor3D(THREE, mats, g, 0, 1.38, 2.18, 1.65, 2.25, frameMat, winMat);
    [-2.45, 2.45].forEach((wx) => addFramedWindow3D(THREE, mats, g, wx, 1.9, 2.18, 1.9, 1.5, frameMat, winMat));

    // Twin spinning Barber Poles!
    [-4.55, 4.55].forEach((bx, bi) => {
      const poleGroup = new THREE.Group();
      poleGroup.position.set(bx, 2.2, 2.3);
      const pCore = makeCyl(THREE, 0.24, 0.24, 1.95, 10, mats.get('#FFFFFF', { roughness: 0.35 }));
      const rBand = makeCyl(THREE, 0.26, 0.26, 0.38, 10, mats.get('#EF4444', { roughness: 0.4 }));
      rBand.position.y = 0.48;
      const bBand = makeCyl(THREE, 0.26, 0.26, 0.38, 10, mats.get('#3B82F6', { roughness: 0.4 }));
      bBand.position.y = -0.48;
      const capTop = makeSphere(THREE, 0.26, 8, 6, mats.get('#CBD5E1', { metalness: 0.6, roughness: 0.3 }));
      capTop.position.y = 1.05;
      poleGroup.add(pCore, rBand, bBand, capTop);
      if (bi === 0) g.userData.barberPole = poleGroup;
      g.add(poleGroup);
    });
    // Giant mirror roof crest
    const mirrorRim = makeCyl(THREE, 0.85, 0.85, 0.22, 16, mats.get('#FACC15', { metalness: 0.55, roughness: 0.25 }));
    mirrorRim.rotation.x = Math.PI / 2;
    mirrorRim.position.set(0, 5.65, 0.8);
    const mirrorGlass = makeCyl(THREE, 0.68, 0.68, 0.26, 16, mats.get('#BAE6FD', { roughness: 0.1, metalness: 0.4 }));
    mirrorGlass.rotation.x = Math.PI / 2;
    mirrorGlass.position.set(0, 5.65, 0.82);
    g.add(mirrorRim, mirrorGlass);

    addBuildingShapeDecor3D(THREE, mats, g, shape, 8.6, 5.1, 5.0);
  } else if (type === 'mini_garage') {
    const plinth = makeBox(THREE, 9.6, 0.72, 5.7, mats.get('#334155', { roughness: 0.72 }));
    plinth.position.set(0, 0.44, -0.3);
    const body = makeBox(THREE, 9.1, 4.15, 5.2, mats.get('#F1F5F9', { roughness: 0.62 }));
    body.position.set(0, 2.25, -0.3);
    const orangeHeader = makeBox(THREE, 9.5, 0.92, 5.5, mats.get('#EA580C', { roughness: 0.45 }));
    orangeHeader.position.set(0, 4.68, -0.3);
    const darkRoof = makeBox(THREE, 9.2, 0.35, 5.25, mats.get('#1E293B', { roughness: 0.55 }));
    darkRoof.position.set(0, 5.26, -0.3);
    g.add(plinth, body, orangeHeader, darkRoof);

    // Hazard stripe trim above garage door
    for (let si = -3.8; si <= 3.8; si += 0.95) {
      const stripe = makeBox(
        THREE,
        0.52,
        0.22,
        0.16,
        mats.get(Math.round((si + 4) * 2) % 2 === 0 ? '#FACC15' : '#0F172A', { roughness: 0.4 })
      );
      stripe.position.set(si, 4.02, 2.38);
      g.add(stripe);
    }

    // Metallic Roll-Up Garage Door Bay
    const bayFrame = makeBox(THREE, 4.6, 3.05, 0.34, mats.get('#0F172A', { roughness: 0.5 }));
    bayFrame.position.set(0, 1.85, 2.26);
    g.add(bayFrame);
    for (let r = 0; r < 6; r++) {
      const slat = makeBox(THREE, 4.1, 0.36, 0.14, mats.get(r % 2 === 0 ? '#64748B' : '#475569', { roughness: 0.42, metalness: 0.35 }));
      slat.position.set(0, 0.8 + r * 0.42, 2.4);
      g.add(slat);
    }

    // Side workshop windows + Beta Experimental rooftop beacon & rotating wheel sign
    [-3.15, 3.15].forEach((wx) => addFramedWindow3D(THREE, mats, g, wx, 2.05, 2.28, 1.45, 1.45, darkFrameMat, winMat));

    const betaBoard = makeBox(
      THREE,
      5.2,
      0.72,
      0.34,
      mats.get('#0F172A', { roughness: 0.35, emissive: '#F59E0B', emissiveIntensity: isNight ? 0.45 : 0.12 })
    );
    betaBoard.position.set(0, 5.82, 1.25);
    const beacon = makeSphere(
      THREE,
      0.26,
      10,
      8,
      mats.get('#F97316', { emissive: '#FB923C', emissiveIntensity: isNight ? 2.2 : 0.9 })
    );
    beacon.position.set(-2.3, 6.28, 1.25);
    g.userData.beacon = beacon;

    const wheelSign = new THREE.Group();
    wheelSign.position.set(2.3, 6.1, 1.2);
    const tireRing = makeCyl(THREE, 0.68, 0.68, 0.28, 14, mats.get('#0F172A', { roughness: 0.75 }));
    tireRing.rotation.x = Math.PI / 2;
    const hubRim = makeCyl(THREE, 0.38, 0.38, 0.32, 10, mats.get('#FACC15', { roughness: 0.3, metalness: 0.6 }));
    hubRim.rotation.x = Math.PI / 2;
    wheelSign.add(tireRing, hubRim);
    g.userData.garageWheel = wheelSign;
    g.add(betaBoard, beacon, wheelSign);

    // Outdoor tool rack & display wheel beside door
    const rack = makeBox(THREE, 0.9, 1.25, 0.6, mats.get('#DC2626', { roughness: 0.45 }));
    rack.position.set(-3.4, 0.9, 2.75);
    const spareTire = makeCyl(THREE, 0.42, 0.42, 0.24, 12, mats.get('#1E293B', { roughness: 0.85 }));
    spareTire.rotation.z = Math.PI / 2;
    spareTire.position.set(3.4, 0.7, 2.75);
    g.add(rack, spareTire);

    addBuildingShapeDecor3D(THREE, mats, g, shape, 9.1, 5.1, 5.2);
  } else if (type === 'coffee_shop') {
    // Cozy Brew Café: cream walls, sage-mint trim, warm espresso roof, steaming cup topper, & 3 striped patio umbrellas
    const plinth = makeBox(THREE, 9.5, 0.7, 5.6, mats.get('#A7F3D0', { roughness: 0.72 }));
    plinth.position.set(0, 0.44, -0.3);
    const body = makeBox(THREE, 9.0, 4.1, 5.1, mats.get('#FFFBEB', { roughness: 0.74 }));
    body.position.set(0, 2.25, -0.3);
    const mintBand = makeBox(THREE, 9.25, 0.35, 5.3, mats.get('#6EE7B7', { roughness: 0.55 }));
    mintBand.position.set(0, 4.12, -0.3);
    const roofTrim = makeBox(THREE, 9.5, 0.85, 5.5, mats.get('#78350F', { roughness: 0.5 }));
    roofTrim.position.set(0, 4.72, -0.3);
    const roofCap = makeBox(THREE, 9.1, 0.28, 5.15, mats.get('#451A03', { roughness: 0.6 }));
    roofCap.position.set(0, 5.24, -0.3);
    g.add(plinth, body, mintBand, roofTrim, roofCap);

    // Striped caramel-cream entrance awning
    for (let i = 0; i < 8; i++) {
      const stripe = makeBox(
        THREE,
        1.1,
        0.26,
        1.32,
        mats.get(i % 2 === 0 ? '#D97706' : '#FFF7ED', { roughness: 0.52 })
      );
      stripe.position.set(-3.85 + i * 1.1, 3.22, 2.75);
      stripe.rotation.x = 0.25;
      g.add(stripe);
    }

    // Center wood glass door + flanked pastry/barista showcase windows
    addRecessedDoor3D(THREE, mats, g, 0, 1.45, 2.25, 1.9, 2.35, mats.get('#78350F', { roughness: 0.5 }), winMat);
    [-2.95, 2.95].forEach((wx) => addFramedWindow3D(THREE, mats, g, wx, 1.75, 2.25, 1.95, 1.45, frameMat, winMat));

    // Glowing "Cozy Brew" rooftop signboard + giant coffee mug with cream foam
    const signBoard = makeBox(
      THREE,
      4.6,
      0.72,
      0.32,
      mats.get('#451A03', { roughness: 0.4, emissive: '#F59E0B', emissiveIntensity: isNight ? 0.58 : 0.16 })
    );
    signBoard.position.set(0, 5.65, 1.55);
    const mug = makeCyl(THREE, 0.72, 0.56, 1.15, 14, mats.get('#D97706', { roughness: 0.38 }));
    mug.position.set(-2.6, 5.88, 0.9);
    const foam = makeSphere(THREE, 0.68, 10, 8, mats.get('#FFFBEB', { roughness: 0.45 }));
    foam.scale.set(1, 0.45, 1);
    foam.position.set(-2.6, 6.48, 0.9);
    const mugHandle = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.09, 8, 14),
      mats.get('#D97706', { roughness: 0.38 })
    );
    mugHandle.position.set(-1.95, 5.88, 0.9);
    g.add(signBoard, mug, foam, mugHandle);

    // 3 Iconic Cozy Brew Striped Patio Umbrellas & Bistro Tables on front terrace
    const umbrellaColors = ['#EF4444', '#38BDF8', '#FACC15'];
    [-2.9, 0, 2.9].forEach((px, pi) => {
      const pz = 3.65;
      const tblTop = makeCyl(THREE, 0.62, 0.62, 0.08, 12, mats.get('#FFFBEB', { roughness: 0.45 }));
      tblTop.position.set(px, 0.85, pz);
      const pole = makeCyl(THREE, 0.06, 0.08, 2.35, 8, darkFrameMat);
      pole.position.set(px, 1.25, pz);
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.12, 0.45, 8),
        mats.get(umbrellaColors[pi], { roughness: 0.52 })
      );
      canopy.position.set(px, 2.48, pz);
      const trim = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 0.47, 8),
        mats.get('#FFFFFF', { roughness: 0.5 })
      );
      trim.position.set(px, 2.5, pz);
      g.add(tblTop, pole, canopy, trim);
    });

    addBuildingShapeDecor3D(THREE, mats, g, shape, 9.0, 5.1, 5.1);
  } else if (type === 'zoo') {
    // Detailed Safari Zoo Compound with stone arch gate, striped awning, giraffe beside acacia tree, elephant, lion & pond
    const grassMat = mats.get('#86EFAC', { roughness: 0.88 });
    const dirtPathMat = mats.get('#FDE68A', { roughness: 0.9 });
    const lawn = makeBox(THREE, 13.6, 0.2, 9.2, grassMat, false, true);
    lawn.position.set(0, 0.1, -0.35);
    const walkway = makeBox(THREE, 3.2, 0.22, 5.2, dirtPathMat, false, true);
    walkway.position.set(0, 0.12, 1.4);
    const lionRock = makeCyl(THREE, 1.5, 1.9, 0.42, 8, mats.get('#CBD5E1', { roughness: 0.85 }), true, true);
    lionRock.position.set(3.2, 0.28, -2.0);
    const pond = makeCyl(THREE, 1.65, 1.75, 0.14, 18, mats.get('#38BDF8', { roughness: 0.14, metalness: 0.12 }), false, true);
    pond.position.set(0.3, 0.16, -2.1);
    const pondRim = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.16, 7, 18), mats.get('#94A3B8', { roughness: 0.85 }));
    pondRim.rotation.x = Math.PI / 2;
    pondRim.position.set(0.3, 0.2, -2.1);
    g.add(lawn, walkway, lionRock, pond, pondRim);

    // Timber log palisade fence wrapping front, left, and right
    const postMat = mats.get('#78350F', { roughness: 0.84 });
    const railMat = mats.get('#B45309', { roughness: 0.82 });
    for (let fx = -6.2; fx <= 6.2; fx += 1.24) {
      if (Math.abs(fx) < 2.15) continue;
      const post = makeCyl(THREE, 0.16, 0.18, 1.4, 7, postMat);
      post.position.set(fx, 0.72, 4.0);
      g.add(post);
    }
    [-4.35, 4.35].forEach((rx) => {
      [0.58, 1.05].forEach((ry) => {
        const hRail = makeBox(THREE, 4.0, 0.14, 0.12, railMat);
        hRail.position.set(rx, ry, 4.0);
        g.add(hRail);
      });
    });
    [-6.4, 6.4].forEach((sx) => {
      for (let fz = -4.2; fz <= 3.8; fz += 1.6) {
        const sp = makeCyl(THREE, 0.15, 0.17, 1.35, 7, postMat);
        sp.position.set(sx, 0.7, fz);
        g.add(sp);
      }
      const sRail = makeBox(THREE, 0.12, 0.14, 8.2, railMat);
      sRail.position.set(sx, 0.95, -0.2);
      g.add(sRail);
    });

    // Grand Safari Entrance Gate with "ZOO" board & striped awning
    const stonePillarMat = mats.get('#A8A29E', { roughness: 0.8 });
    [-2.45, 2.45].forEach((px) => {
      const base = makeBox(THREE, 1.15, 0.65, 1.15, stonePillarMat);
      base.position.set(px, 0.35, 3.6);
      const col = makeBox(THREE, 0.85, 3.8, 0.85, postMat);
      col.position.set(px, 2.35, 3.6);
      const cap = makeBox(THREE, 1.08, 0.28, 1.08, mats.get('#FACC15', { roughness: 0.45 }));
      cap.position.set(px, 4.32, 3.6);
      g.add(base, col, cap);
    });
    const archBeam = makeBox(THREE, 6.5, 1.18, 1.05, mats.get('#15803D', { roughness: 0.58 }));
    archBeam.position.set(0, 4.88, 3.6);
    const archTrim = makeBox(THREE, 6.85, 0.22, 1.2, mats.get('#FACC15', { roughness: 0.45 }));
    archTrim.position.set(0, 5.5, 3.6);
    g.add(archBeam, archTrim);
    // "ZOO" CanvasTexture Plaque
    const zCanvas = document.createElement('canvas');
    zCanvas.width = 512;
    zCanvas.height = 128;
    const zc = zCanvas.getContext('2d');
    if (zc) {
      zc.fillStyle = '#14532D';
      zc.fillRect(0, 0, 512, 128);
      zc.strokeStyle = '#FACC15';
      zc.lineWidth = 8;
      zc.strokeRect(8, 8, 496, 112);
      zc.fillStyle = '#FEF08A';
      zc.font = 'bold 74px sans-serif';
      zc.textAlign = 'center';
      zc.textBaseline = 'middle';
      zc.fillText('SAFARI ZOO', 256, 66);
    }
    const zTex = new THREE.CanvasTexture(zCanvas);
    zTex.colorSpace = THREE.SRGBColorSpace;
    const zPlaque = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.96), new THREE.MeshStandardMaterial({ map: zTex, roughness: 0.4 }));
    zPlaque.position.set(0, 4.88, 4.14);
    g.add(zPlaque);
    for (let ai = 0; ai < 6; ai++) {
      const aw = makeBox(THREE, 0.72, 0.18, 1.0, mats.get(ai % 2 === 0 ? '#EF4444' : '#FFFFFF', { roughness: 0.5 }));
      aw.position.set(-1.8 + ai * 0.72, 3.95, 4.28);
      aw.rotation.x = 0.35;
      g.add(aw);
    }

    // Acacia Safari Tree on Left
    const aTrunk = makeCyl(THREE, 0.2, 0.32, 2.7, 7, postMat);
    aTrunk.position.set(-4.9, 1.35, -2.5);
    const aCanopy1 = makeCyl(THREE, 1.9, 1.2, 0.55, 10, mats.get('#16A34A', { roughness: 0.72 }));
    aCanopy1.position.set(-4.9, 2.95, -2.5);
    const aCanopy2 = makeCyl(THREE, 1.25, 0.85, 0.45, 9, mats.get('#4ADE80', { roughness: 0.7 }));
    aCanopy2.position.set(-4.1, 3.25, -2.1);
    g.add(aTrunk, aCanopy1, aCanopy2);

    // 1. Detailed Spotted Giraffe (-3.2, z=0.2)
    const girMat = mats.get('#FBBF24', { roughness: 0.65 });
    const spotMat = mats.get('#92400E', { roughness: 0.75 });
    const gBody = makeSphere(THREE, 0.58, 10, 8, girMat);
    gBody.scale.set(0.88, 0.85, 1.4);
    gBody.position.set(-3.4, 1.28, -0.2);
    [[-3.7, 0.4], [-3.1, 0.4], [-3.7, -0.75], [-3.1, -0.75]].forEach(([lx, lz]) => {
      const gl = makeCyl(THREE, 0.08, 0.07, 1.1, 7, girMat);
      gl.position.set(lx, 0.62, lz);
      g.add(gl);
    });
    const gNeck = makeCyl(THREE, 0.14, 0.22, 1.95, 8, girMat);
    gNeck.position.set(-3.4, 2.35, 0.45);
    gNeck.rotation.x = 0.18;
    const gHead = makeSphere(THREE, 0.24, 10, 8, girMat);
    gHead.scale.set(0.9, 0.85, 1.45);
    gHead.position.set(-3.4, 3.32, 0.74);
    [-0.08, 0.08].forEach((hx) => {
      const oss = makeCyl(THREE, 0.03, 0.035, 0.22, 6, spotMat);
      oss.position.set(-3.4 + hx, 3.55, 0.64);
      g.add(oss);
    });
    [[-3.68, 1.4, 0.1], [-3.1, 1.35, -0.45], [-3.35, 2.25, 0.58], [-3.46, 2.75, 0.6]].forEach(([sx, sy, sz]) => {
      const sp = makeSphere(THREE, 0.11, 7, 6, spotMat);
      sp.position.set(sx, sy, sz);
      g.add(sp);
    });
    g.add(gBody, gNeck, gHead);

    // 2. Cute Grey Elephant with Big Ears, White Tusks & Curved Trunk (center-right)
    const eleMat = mats.get('#94A3B8', { roughness: 0.7 });
    const tuskMat = mats.get('#FFFBEB', { roughness: 0.35 });
    const eBody = makeSphere(THREE, 0.72, 12, 9, eleMat);
    eBody.scale.set(1.0, 0.92, 1.25);
    eBody.position.set(0.35, 1.05, 0.15);
    [[-0.02, 0.65], [0.72, 0.65], [-0.02, -0.35], [0.72, -0.35]].forEach(([lx, lz]) => {
      const el = makeCyl(THREE, 0.17, 0.19, 0.72, 8, eleMat);
      el.position.set(lx, 0.44, lz);
      g.add(el);
    });
    const eHead = makeSphere(THREE, 0.5, 12, 9, eleMat);
    eHead.position.set(0.35, 1.32, 0.92);
    [-0.14, 0.84].forEach((ex) => {
      const ear = makeCyl(THREE, 0.42, 0.38, 0.1, 10, eleMat);
      ear.rotation.z = Math.PI / 2;
      ear.rotation.y = ex < 0.35 ? 0.35 : -0.35;
      ear.position.set(ex, 1.38, 0.82);
      g.add(ear);
    });
    const eTrunk = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.35, 1.22, 1.35),
          new THREE.Vector3(0.35, 0.98, 1.65),
          new THREE.Vector3(0.35, 0.72, 1.55),
          new THREE.Vector3(0.35, 0.82, 1.82),
        ]),
        10,
        0.11,
        7,
        false
      ),
      eleMat
    );
    [-0.18, 0.18].forEach((tx) => {
      const tusk = makeCone(THREE, 0.055, 0.36, 7, tuskMat);
      tusk.rotation.x = Math.PI * 0.42;
      tusk.position.set(0.35 + tx, 1.06, 1.46);
      g.add(tusk);
    });
    g.add(eBody, eHead, eTrunk);

    // 3. Golden-Maned Lion resting on Boulder (right)
    const lionMat = mats.get('#F59E0B', { roughness: 0.65 });
    const maneMat = mats.get('#9A3412', { roughness: 0.75 });
    const lBody = makeSphere(THREE, 0.46, 10, 8, lionMat);
    lBody.scale.set(0.95, 0.82, 1.35);
    lBody.position.set(3.2, 0.86, -1.9);
    const lMane = makeSphere(THREE, 0.44, 10, 8, maneMat);
    lMane.position.set(3.2, 1.18, -1.28);
    const lHead = makeSphere(THREE, 0.3, 10, 8, lionMat);
    lHead.position.set(3.2, 1.18, -1.12);
    g.add(lBody, lMane, lHead);
  } else if (type === 'church') {
    // Clean Protestant Church across architectural shapes:
    // ONLY "TIN LÀNH" signboard at peak + empty Golden Cross directly above, ZERO images/icons/statues.
    const whiteMat = mats.get('#FFFFFF', { roughness: 0.62 });
    const creamStoneMat = mats.get('#F1F5F9', { roughness: 0.72 });
    const trimMat = mats.get('#CBD5E1', { roughness: 0.68 });
    const slateRoofMat = mats.get(
      shape === 'modern' ? '#1E293B' : shape === 'pavilion' || shape === 'christmas' ? '#991B1B' : shape === 'castle' ? '#312E81' : '#334155',
      { roughness: 0.68 }
    );
    const darkSignMat = mats.get('#0F172A', { roughness: 0.4 });
    const brassMat = mats.get('#FACC15', { roughness: 0.22, metalness: 0.7 });
    const doorWoodMat = mats.get('#78350F', { roughness: 0.68 });
    const hedgeMat = mats.get('#16A34A', { roughness: 0.78 });

    // Larger stepped stone entrance & wide courtyard plinth
    const basePad = makeBox(THREE, 12.0, 0.32, 7.6, creamStoneMat);
    basePad.position.set(0, 0.22, -0.2);
    const step1 = makeBox(THREE, 5.2, 0.22, 1.6, trimMat);
    step1.position.set(0, 0.2, 3.7);
    const step2 = makeBox(THREE, 4.2, 0.22, 1.1, trimMat);
    step2.position.set(0, 0.4, 3.25);
    g.add(basePad, step1, step2);

    // Main Sanctuary Hall (larger & grander)
    const sanctuary = makeBox(THREE, 10.6, 4.9, 6.2, whiteMat);
    sanctuary.position.set(0, 2.75, -0.45);
    const cornice = makeBox(THREE, 11.1, 0.28, 6.65, trimMat);
    cornice.position.set(0, 5.22, -0.45);
    g.add(sanctuary, cornice);

    // Clear Frosted Lancet/Atrium Nave Windows (zero icons/images)
    [-3.6, 3.6].forEach((wx) => {
      addFramedWindow3D(THREE, mats, g, wx, 2.75, 2.66, 1.4, 2.6, slateRoofMat, winMat);
      addFramedWindow3D(THREE, mats, g, wx > 0 ? 5.32 : -5.32, 2.75, -0.45, 1.35, 2.4, slateRoofMat, winMat, Math.PI / 2);
    });
    addRecessedDoor3D(THREE, mats, g, 0, 1.78, 2.66, 2.35, 2.75, darkSignMat, doorWoodMat);

    // Flanking Cypress Hedges & Sanctuary Lamps
    [-4.9, 4.9].forEach((hx) => {
      const pot = makeBox(THREE, 0.9, 0.38, 0.9, trimMat);
      pot.position.set(hx, 0.45, 3.3);
      const cyp = makeCone(THREE, 0.42, 1.65, 8, hedgeMat);
      cyp.position.set(hx, 1.38, 3.3);
      const lampPost = makeCyl(THREE, 0.08, 0.11, 2.1, 7, darkSignMat);
      lampPost.position.set(hx * 0.56, 1.3, 3.25);
      const lampBulb = makeSphere(
        THREE,
        0.18,
        8,
        8,
        mats.get(isNight ? '#FEF08A' : '#F8FAFC', {
          emissive: isNight ? '#FDE047' : null,
          emissiveIntensity: isNight ? 2.4 : 0,
        }),
        false,
        false
      );
      lampBulb.position.set(hx * 0.56, 2.45, 3.25);
      g.add(pot, cyp, lampPost, lampBulb);
      if (isNight) {
        const stepGlow = new THREE.Mesh(
          new THREE.CircleGeometry(2.1, 14),
          new THREE.MeshBasicMaterial({
            color: 0xfde047,
            transparent: true,
            opacity: 0.24,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        stepGlow.rotation.x = -Math.PI / 2;
        stepGlow.position.set(hx * 0.56, 0.24, 3.25);
        g.add(stepGlow);
      }
    });

    let signY = 7.95;
    let signZ = 1.85;
    let crossY = 9.4;

    if (shape === 'modern') {
      // Modern Glass Atrium + Asymmetrical Cantilever Canopy & Tall Minimalist Tower
      const timberMat = mats.get('#B45309', { roughness: 0.65 });
      const atriumGlass = makeBox(THREE, 4.4, 4.4, 0.45, winMat);
      atriumGlass.position.set(0, 3.05, 2.58);
      const canopyRoof = makeBox(THREE, 12.2, 0.34, 7.6, slateRoofMat);
      canopyRoof.position.set(0, 5.48, -0.2);
      canopyRoof.rotation.z = -0.045;
      [-4.8, -2.2, 2.2, 4.8].forEach((bx) => {
        const fin = makeBox(THREE, 0.3, 5.3, 0.65, timberMat);
        fin.position.set(bx, 2.85, 2.85);
        g.add(fin);
      });
      const tower = makeBox(THREE, 3.8, 3.0, 2.1, creamStoneMat);
      tower.position.set(0, 6.75, 1.7);
      const towerCap = makeBox(THREE, 4.2, 0.25, 2.4, slateRoofMat);
      towerCap.position.set(0, 8.32, 1.7);
      g.add(atriumGlass, canopyRoof, tower, towerCap);
      signY = 8.95;
      signZ = 1.9;
      crossY = 10.45;
    } else if (shape === 'pavilion') {
      // Colonial Domed Sanctuary with Arched Portico Columns & Octagonal White Cupola
      const porticoRoof = makeBox(THREE, 6.4, 0.32, 1.9, slateRoofMat);
      porticoRoof.position.set(0, 4.45, 3.3);
      [-2.5, -1.35, 1.35, 2.5].forEach((cx) => {
        const col = makeCyl(THREE, 0.19, 0.22, 4.0, 10, whiteMat);
        col.position.set(cx, 2.35, 3.85);
        g.add(col);
      });
      const hipRoof = makeCone(THREE, 6.4, 2.0, 4, slateRoofMat);
      hipRoof.rotation.y = Math.PI / 4;
      hipRoof.scale.set(1.45, 1.0, 0.94);
      hipRoof.position.set(0, 6.18, -0.45);
      const drum = makeCyl(THREE, 2.15, 2.3, 1.85, 8, whiteMat);
      drum.position.set(0, 7.15, 0.85);
      const dome = makeSphere(THREE, 2.1, 14, 10, slateRoofMat);
      dome.scale.set(1, 0.72, 1);
      dome.position.set(0, 8.05, 0.85);
      g.add(porticoRoof, hipRoof, drum, dome);
      signY = 8.75;
      signZ = 1.85;
      crossY = 10.25;
    } else if (shape === 'castle') {
      // Twin-Spire Reformed Grand Sanctuary
      const gable = makeCone(THREE, 5.8, 2.55, 4, slateRoofMat);
      gable.rotation.y = Math.PI / 4;
      gable.scale.set(1.46, 1.0, 0.92);
      gable.position.set(0, 6.42, -0.45);
      g.add(gable);
      [-5.1, 5.1].forEach((tx) => {
        const towerBody = makeBox(THREE, 1.75, 7.2, 2.1, creamStoneMat);
        towerBody.position.set(tx, 3.85, 2.15);
        const spire = makeCone(THREE, 1.35, 2.6, 4, slateRoofMat);
        spire.rotation.y = Math.PI / 4;
        spire.position.set(tx, 8.75, 2.15);
        g.add(towerBody, spire);
      });
      const centerPeak = makeBox(THREE, 3.9, 2.6, 2.2, whiteMat);
      centerPeak.position.set(0, 6.3, 1.65);
      const centerRoof = makeCone(THREE, 2.7, 1.75, 4, slateRoofMat);
      centerRoof.rotation.y = Math.PI / 4;
      centerRoof.position.set(0, 8.4, 1.65);
      g.add(centerPeak, centerRoof);
      signY = 8.95;
      signZ = 2.05;
      crossY = 10.45;
    } else if (shape === 'christmas') {
      // Festive Christmas Protestant Sanctuary — snow-draped crimson nave, pine garlands & warm string lights; ONLY TIN LÀNH + Plain Golden Cross
      const snowMat = mats.get('#F8FAFC', { roughness: 0.76 });
      const pineGarlandMat = mats.get('#15803D', { roughness: 0.75 });
      const warmLightMat = mats.get('#FEF08A', { emissive: '#FACC15', emissiveIntensity: isNight ? 2.2 : 1.1 });
      [-2.35, -1.3, 1.3, 2.35].forEach((cx) => {
        const col = makeCyl(THREE, 0.17, 0.21, 4.5, 10, whiteMat);
        col.position.set(cx, 2.6, 3.15);
        const cap = makeBox(THREE, 0.48, 0.2, 0.48, trimMat);
        cap.position.set(cx, 4.9, 3.15);
        g.add(col, cap);
      });
      const porticoLintel = makeBox(THREE, 5.9, 0.38, 1.45, whiteMat);
      porticoLintel.position.set(0, 5.12, 3.05);
      const porticoGarland = makeBox(THREE, 6.0, 0.24, 0.26, pineGarlandMat);
      porticoGarland.position.set(0, 4.9, 3.78);
      for (let lx = -2.6; lx <= 2.6; lx += 0.65) {
        const bulb = makeSphere(THREE, 0.1, 6, 6, warmLightMat, false, false);
        bulb.position.set(lx, 4.78, 3.88);
        g.add(bulb);
      }
      const gableRoof = makeCone(THREE, 5.8, 2.5, 4, slateRoofMat);
      gableRoof.rotation.y = Math.PI / 4;
      gableRoof.scale.set(1.45, 1.0, 0.94);
      gableRoof.position.set(0, 6.4, -0.45);
      const snowNaveCap = makeCone(THREE, 5.1, 1.95, 4, snowMat);
      snowNaveCap.rotation.y = Math.PI / 4;
      snowNaveCap.scale.set(1.42, 1.0, 0.92);
      snowNaveCap.position.set(0, 6.72, -0.45);
      const roofEaveSnow = makeBox(THREE, 11.4, 0.2, 6.9, snowMat);
      roofEaveSnow.position.set(0, 5.38, -0.45);
      const steepleBase = makeBox(THREE, 3.8, 2.4, 2.2, whiteMat);
      steepleBase.position.set(0, 6.3, 1.55);
      const steepleCap = makeBox(THREE, 4.2, 0.26, 2.5, snowMat);
      steepleCap.position.set(0, 7.56, 1.55);
      const steepleUpper = makeBox(THREE, 2.6, 1.25, 1.75, creamStoneMat);
      steepleUpper.position.set(0, 8.2, 1.55);
      g.add(porticoLintel, porticoGarland, gableRoof, snowNaveCap, roofEaveSnow, steepleBase, steepleCap, steepleUpper);
      signY = 8.45;
      signZ = 1.85;
      crossY = 9.95;
    } else {
      // 'classic' — Columned White Front Portico + Pitched Nave + Stepped Spire Tower
      [-2.35, -1.3, 1.3, 2.35].forEach((cx) => {
        const col = makeCyl(THREE, 0.17, 0.21, 4.5, 10, whiteMat);
        col.position.set(cx, 2.6, 3.15);
        const cap = makeBox(THREE, 0.48, 0.2, 0.48, trimMat);
        cap.position.set(cx, 4.9, 3.15);
        g.add(col, cap);
      });
      const porticoLintel = makeBox(THREE, 5.8, 0.35, 1.35, whiteMat);
      porticoLintel.position.set(0, 5.12, 3.05);
      const gableRoof = makeCone(THREE, 5.8, 2.5, 4, slateRoofMat);
      gableRoof.rotation.y = Math.PI / 4;
      gableRoof.scale.set(1.45, 1.0, 0.94);
      gableRoof.position.set(0, 6.4, -0.45);
      const steepleBase = makeBox(THREE, 3.8, 2.4, 2.2, whiteMat);
      steepleBase.position.set(0, 6.3, 1.55);
      const steepleCap = makeBox(THREE, 4.1, 0.25, 2.45, slateRoofMat);
      steepleCap.position.set(0, 7.55, 1.55);
      const steepleUpper = makeBox(THREE, 2.6, 1.25, 1.75, creamStoneMat);
      steepleUpper.position.set(0, 8.2, 1.55);
      g.add(porticoLintel, gableRoof, steepleBase, steepleCap, steepleUpper);
      signY = 8.45;
      signZ = 1.85;
      crossY = 9.95;
    }

    // Top Steeple Signboard: STRICTLY ONLY the 2 words "TIN LÀNH"
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const sCtx = signCanvas.getContext('2d');
    if (sCtx) {
      sCtx.fillStyle = '#0F172A';
      sCtx.fillRect(0, 0, 512, 128);
      sCtx.strokeStyle = '#FACC15';
      sCtx.lineWidth = 7;
      sCtx.strokeRect(8, 8, 496, 112);
      sCtx.fillStyle = '#FACC15';
      sCtx.font = 'bold 68px sans-serif';
      sCtx.textAlign = 'center';
      sCtx.textBaseline = 'middle';
      sCtx.fillText('TIN LÀNH', 256, 66);
    }
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signPlateMat = new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.35,
      emissive: isNight ? new THREE.Color('#FACC15') : new THREE.Color(0x000000),
      emissiveMap: isNight ? signTex : null,
      emissiveIntensity: isNight ? 0.65 : 0,
    });
    const signBack = makeBox(THREE, 3.7, 0.98, 0.24, darkSignMat);
    signBack.position.set(0, signY, signZ);
    const signFront = new THREE.Mesh(new THREE.PlaneGeometry(3.52, 0.86), signPlateMat);
    signFront.position.set(0, signY, signZ + 0.13);
    const signRear = new THREE.Mesh(new THREE.PlaneGeometry(3.52, 0.86), signPlateMat);
    signRear.rotation.y = Math.PI;
    signRear.position.set(0, signY, signZ - 0.13);
    g.add(signBack, signFront, signRear);

    // Plain Golden Cross (Thập tự giá) directly above "TIN LÀNH" — zero images/icons/statues
    const crossMat = isNight
      ? mats.get('#FEF08A', { roughness: 0.22, metalness: 0.4, emissive: '#FACC15', emissiveIntensity: 0.85 })
      : brassMat;
    const crossVert = makeBox(THREE, 0.26, 2.0, 0.24, crossMat);
    crossVert.position.set(0, crossY, signZ);
    const crossHoriz = makeBox(THREE, 1.32, 0.26, 0.24, crossMat);
    crossHoriz.position.set(0, crossY + 0.35, signZ);
    g.add(crossVert, crossHoriz);
  }
  if (isNight) {
    const spillColor =
      type === 'arcade'
        ? 0xe879f9
        : type === 'cross_world'
          ? 0x38bdf8
          : type === 'lab'
            ? 0x22d3ee
            : type === 'fashion'
              ? 0xf472b6
              : type === 'salon'
                ? 0xa78bfa
                : 0xfbbf24;
    const frontSpill = new THREE.Mesh(
      new THREE.CircleGeometry(4.4, 20),
      new THREE.MeshBasicMaterial({
        color: spillColor,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    frontSpill.rotation.x = -Math.PI / 2;
    frontSpill.position.set(0, 0.175, type === 'zoo' ? 4.3 : 3.2);
    g.add(frontSpill);
  }
  return g;
}

/**
 * Dựng 4 khu vực ngoài trời: Công viên Tiếng Anh, Đài Phun Nước, Góc Đọc Sách, Sân Bóng Đá
 */
function buildOutdoorLandmark3D(THREE, mats, type, x, z, isNight = false, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY || 0;

  if (type === 'eng_park') {
    // Lush vibrant English Park: manicured lawn, stone circle plaza, octagonal gazebo, chalkboard, 5 varied trees, flowerbeds & butterflies
    const lawn = makeCyl(THREE, 5.2, 5.35, 0.16, 24, mats.get('#4ADE80', { roughness: 0.88 }), false, true);
    lawn.position.y = 0.08;
    const innerPlaza = makeCyl(THREE, 3.65, 3.75, 0.2, 22, mats.get('#FEF3C7', { roughness: 0.82 }), false, true);
    innerPlaza.position.y = 0.1;
    const stoneTrim = new THREE.Mesh(new THREE.TorusGeometry(3.72, 0.14, 7, 24), mats.get('#CBD5E1', { roughness: 0.78 }));
    stoneTrim.rotation.x = Math.PI / 2;
    stoneTrim.position.y = 0.2;
    g.add(lawn, innerPlaza, stoneTrim);

    // Teal Octagonal Park Gazebo on Back Left
    const gazX = -2.2;
    const gazZ = -2.0;
    const woodMat = mats.get('#92400E', { roughness: 0.75 });
    const gazDeck = makeCyl(THREE, 1.75, 1.85, 0.28, 8, mats.get('#E2E8F0', { roughness: 0.78 }));
    gazDeck.position.set(gazX, 0.24, gazZ);
    g.add(gazDeck);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const post = makeCyl(THREE, 0.08, 0.09, 2.25, 7, woodMat);
      post.position.set(gazX + Math.cos(ang) * 1.45, 1.45, gazZ + Math.sin(ang) * 1.45);
      g.add(post);
    }
    const gazRoof = makeCone(THREE, 2.05, 1.25, 8, mats.get('#0EA5E9', { roughness: 0.55 }));
    gazRoof.position.set(gazX, 3.15, gazZ);
    const gazFin = makeSphere(THREE, 0.16, 8, 8, mats.get('#FACC15', { roughness: 0.3 }));
    gazFin.position.set(gazX, 3.82, gazZ);
    g.add(gazDeck, gazRoof, gazFin);

    // Readable "SPEAK ENGLISH!" Chalkboard Sign on Right
    const boardPostL = makeBox(THREE, 0.2, 2.35, 0.2, woodMat);
    boardPostL.position.set(0.3, 1.2, -1.2);
    const boardPostR = makeBox(THREE, 0.2, 2.35, 0.2, woodMat);
    boardPostR.position.set(3.1, 1.2, -1.2);
    const boardFrame = makeBox(THREE, 3.25, 1.65, 0.2, mats.get('#B45309', { roughness: 0.7 }));
    boardFrame.position.set(1.7, 2.0, -1.2);
    const eCanvas = document.createElement('canvas');
    eCanvas.width = 512;
    eCanvas.height = 256;
    const ec = eCanvas.getContext('2d');
    if (ec) {
      ec.fillStyle = '#14532D';
      ec.fillRect(0, 0, 512, 256);
      ec.fillStyle = '#FEF08A';
      ec.font = 'bold 54px sans-serif';
      ec.textAlign = 'center';
      ec.fillText('ENGLISH PARK', 256, 98);
      ec.fillStyle = '#FFFFFF';
      ec.font = 'bold 36px sans-serif';
      ec.fillText('Hello! Speak & Play', 256, 175);
    }
    const eTex = new THREE.CanvasTexture(eCanvas);
    eTex.colorSpace = THREE.SRGBColorSpace;
    const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.32), new THREE.MeshStandardMaterial({ map: eTex, roughness: 0.55 }));
    boardFace.position.set(1.7, 2.0, -1.08);
    g.add(boardPostL, boardPostR, boardFrame, boardFace);

    // 5 Diverse Lush Trees & 4 Raised Flowerbeds + 2 Benches + 2 Park Lamps
    [
      [-4.2, 1.1, 'sakura'],
      [4.2, -1.2, 'oak'],
      [3.9, 2.4, 'orange'],
      [-3.9, -3.5, 'pine'],
      [1.2, -4.1, 'sakura'],
    ].forEach(([tx, tz, tk]) => {
      const tr = buildTree3D(THREE, mats, tk, tx, tz, false);
      tr.scale.setScalar(0.88);
      g.add(tr);
    });
    [
      [-2.6, 2.7, '#F43F5E', 'tulip'],
      [2.6, 2.7, '#FACC15', 'sunflower'],
      [0, -3.3, '#A855F7', 'lavender'],
    ].forEach(([fx, fz, col, kind]) => g.add(buildFlowerCluster3D(THREE, mats, fx, fz, col, kind)));
    g.add(buildParkBench3D(THREE, mats, -0.4, 2.25, 0));
    g.add(buildParkBench3D(THREE, mats, 2.6, 1.15, -Math.PI / 3));
    g.add(buildStreetLamp3D(THREE, mats, -3.5, 3.0, isNight));
    g.add(buildStreetLamp3D(THREE, mats, 3.6, 0.2, isNight));
    if (isNight) {
      const gazLantern = makeSphere(
        THREE,
        0.22,
        8,
        6,
        mats.get('#FEF08A', { emissive: '#FDE047', emissiveIntensity: 2.5 }),
        false,
        false
      );
      gazLantern.position.set(gazX, 2.48, gazZ);
      const gazGlow = new THREE.Mesh(
        new THREE.CircleGeometry(2.6, 16),
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.22,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      gazGlow.rotation.x = -Math.PI / 2;
      gazGlow.position.set(gazX, 0.39, gazZ);
      g.add(gazLantern, gazGlow);
    }

    // Animated fluttering butterflies
    const butterflies = [];
    ['#F472B6', '#FACC15', '#38BDF8', '#A855F7'].forEach((bCol, bi) => {
      const bf = new THREE.Group();
      const bMat = mats.get(bCol, { roughness: 0.35, side: THREE.DoubleSide });
      const wL = makeBox(THREE, 0.16, 0.02, 0.12, bMat, false, false);
      wL.position.x = -0.08;
      const wR = makeBox(THREE, 0.16, 0.02, 0.12, bMat, false, false);
      wR.position.x = 0.08;
      bf.add(wL, wR);
      bf.userData = { angle: bi * 1.6, radius: 1.5 + bi * 0.45, baseY: 1.45 + bi * 0.2 };
      g.add(bf);
      butterflies.push(bf);
    });
    g.userData.butterflies = butterflies;
  } else if (type === 'fountain_plaza') {
    // Grand 3-Tier Marble Fountain with arching water jets & rising/falling droplets
    const plaza = makeCyl(THREE, 7.2, 7.45, 0.18, 28, mats.get('#FEF3C7', { roughness: 0.82 }), false, true);
    plaza.position.y = 0.09;
    const innerRing = makeCyl(THREE, 4.9, 4.9, 0.2, 28, mats.get('#E2E8F0', { roughness: 0.78 }), false, true);
    innerRing.position.y = 0.1;
    const marbleMat = mats.get('#F8FAFC', { roughness: 0.45 });
    const stoneTrimMat = mats.get('#CBD5E1', { roughness: 0.58 });
    const waterMat = mats.get('#0EA5E9', {
      roughness: 0.1,
      metalness: 0.15,
      emissive: isNight ? '#0284C7' : null,
      emissiveIntensity: isNight ? 0.65 : 0,
      transparent: true,
      opacity: 0.86,
    });
    const streamMat = mats.get('#BAE6FD', {
      roughness: 0.08,
      emissive: '#38BDF8',
      emissiveIntensity: isNight ? 1.15 : 0.42,
      transparent: true,
      opacity: 0.88,
    });

    const basinOuter = makeCyl(THREE, 3.65, 3.9, 0.78, 22, stoneTrimMat);
    basinOuter.position.y = 0.46;
    const basinLip = new THREE.Mesh(new THREE.TorusGeometry(3.68, 0.16, 8, 24), marbleMat);
    basinLip.rotation.x = Math.PI / 2;
    basinLip.position.y = 0.86;
    const waterPool = makeCyl(THREE, 3.4, 3.4, 0.62, 22, waterMat);
    waterPool.position.y = 0.48;

    // Central Column & 2 Upper Catch Bowls
    const basePed = makeCyl(THREE, 0.72, 0.95, 1.55, 14, marbleMat);
    basePed.position.y = 1.15;
    const midBowl = makeCyl(THREE, 1.85, 0.72, 0.52, 18, marbleMat);
    midBowl.position.y = 2.02;
    const midWater = makeCyl(THREE, 1.65, 1.65, 0.16, 18, waterMat);
    midWater.position.y = 2.24;
    const upperPed = makeCyl(THREE, 0.42, 0.58, 1.25, 12, marbleMat);
    upperPed.position.y = 2.82;
    const topBowl = makeCyl(THREE, 1.05, 0.38, 0.38, 16, marbleMat);
    topBowl.position.y = 3.45;
    const topFinial = makeSphere(THREE, 0.34, 10, 8, mats.get('#E0F2FE', { roughness: 0.25 }));
    topFinial.position.y = 3.72;
    g.add(plaza, innerRing, basinOuter, basinLip, waterPool, basePed, midBowl, midWater, upperPed, topBowl, topFinial);

    // Tall Central Vertical Water Jet Plume & Splash Froth
    const mainPlume = makeCyl(THREE, 0.22, 0.12, 1.85, 10, streamMat, false, false);
    mainPlume.position.y = 4.68;
    const sprayCrown = makeSphere(THREE, 0.62, 10, 8, mats.get('#F0F9FF', { roughness: 0.15, emissive: '#BAE6FD', emissiveIntensity: 0.45, transparent: true, opacity: 0.88 }), false, false);
    sprayCrown.position.y = 5.55;
    g.userData.waterSpray = sprayCrown;
    g.add(mainPlume, sprayCrown);

    // Curved Parabolic Water Streams: 8 Top->Mid + 12 Mid->Pool
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.22, 3.85, Math.sin(a) * 0.22),
        new THREE.Vector3(Math.cos(a) * 0.92, 4.35, Math.sin(a) * 0.92),
        new THREE.Vector3(Math.cos(a) * 1.48, 2.28, Math.sin(a) * 1.48),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.052, 6, false), streamMat));
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.15;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 1.68, 2.26, Math.sin(a) * 1.68),
        new THREE.Vector3(Math.cos(a) * 2.45, 2.58, Math.sin(a) * 2.45),
        new THREE.Vector3(Math.cos(a) * 2.95, 0.78, Math.sin(a) * 2.95),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.056, 6, false), streamMat));
    }

    // Animated Water Droplets & Ripple Rings
    const waterDroplets = [];
    for (let d = 0; d < 16; d++) {
      const drop = makeSphere(THREE, 0.1, 7, 6, streamMat, false, false);
      drop.userData = { phase: (d / 16) * Math.PI * 2, ang: (d / 16) * Math.PI * 2 * 3, radius: 0.45 + (d % 4) * 0.68 };
      g.add(drop);
      waterDroplets.push(drop);
    }
    g.userData.waterDroplets = waterDroplets;

    const waterRipples = [1.85, 2.65].map((rr, ri) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(rr, rr + 0.14, 24), streamMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.81;
      ring.userData = { phase: ri * Math.PI };
      g.add(ring);
      return ring;
    });
    g.userData.waterRipples = waterRipples;

    // 4 Benches + 4 Flower Urns + 4 Plaza Lamps around perimeter
    [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ang) => {
      g.add(buildParkBench3D(THREE, mats, Math.sin(ang) * 5.65, Math.cos(ang) * 5.65, ang));
    });
    [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4].forEach((ang) => {
      g.add(buildFlowerCluster3D(THREE, mats, Math.sin(ang) * 5.65, Math.cos(ang) * 5.65, '#F43F5E', 'tulip'));
      g.add(buildStreetLamp3D(THREE, mats, Math.sin(ang) * 6.5, Math.cos(ang) * 6.5, isNight));
    });
  } else if (type === 'reading_corner') {
    // Rich Outdoor Reading Corner: Timber Pergola with climbing vines & fairy lights, stocked colorful Bookcase, Study Table with open book & mug, cushioned benches
    const timberMat = mats.get('#B45309', { roughness: 0.78 });
    const darkWoodMat = mats.get('#78350F', { roughness: 0.78 });
    const deck = makeBox(THREE, 11.8, 0.2, 7.4, mats.get('#FDE68A', { roughness: 0.8 }), false, true);
    deck.position.y = 0.1;
    const deckTrim = makeBox(THREE, 12.2, 0.14, 7.8, timberMat, false, true);
    deckTrim.position.y = 0.07;
    const rug = makeBox(THREE, 6.2, 0.04, 4.4, mats.get('#99F6E4', { roughness: 0.88 }), false, true);
    rug.position.set(0.4, 0.22, 0.4);
    g.add(deckTrim, deck, rug);

    // Timber Pergola Frame + Vines & Warm Fairy Bulbs
    [[-4.4, -2.5], [4.4, -2.5], [-4.4, 2.5], [4.4, 2.5]].forEach(([px, pz]) => {
      const post = makeBox(THREE, 0.28, 3.6, 0.28, darkWoodMat);
      post.position.set(px, 1.9, pz);
      g.add(post);
    });
    [-2.5, 2.5].forEach((rz) => {
      const beam = makeBox(THREE, 9.6, 0.24, 0.28, darkWoodMat);
      beam.position.set(0, 3.7, rz);
      g.add(beam);
    });
    for (let rx = -4.0; rx <= 4.0; rx += 1.0) {
      const rafter = makeBox(THREE, 0.16, 0.2, 5.6, timberMat);
      rafter.position.set(rx, 3.9, 0);
      g.add(rafter);
      if (Math.abs(rx) % 2 === 0) {
        const bulb = makeSphere(
          THREE,
          0.11,
          7,
          6,
          mats.get('#FEF08A', { emissive: '#FACC15', emissiveIntensity: isNight ? 2.2 : 0.9 }),
          false,
          false
        );
        bulb.position.set(rx, 3.68, 2.45);
        g.add(bulb);
      }
    }
    // Climbing Vine Greenery across top
    [[-3.6, 4.05, -1.6], [-2.2, 4.08, 1.2], [2.4, 4.08, -1.4], [3.5, 4.05, 1.5]].forEach(([vx, vy, vz]) => {
      const vine = makeSphere(THREE, 0.62, 8, 6, mats.get('#22C55E', { roughness: 0.78 }));
      vine.scale.set(1.5, 0.45, 1.2);
      vine.position.set(vx, vy, vz);
      g.add(vine);
    });

    // Multi-Shelf Bookcase Filled with Colorful Individual Books & Miniature Globe
    const caseBody = makeBox(THREE, 3.6, 2.75, 0.78, darkWoodMat);
    caseBody.position.set(-2.45, 1.55, -1.75);
    g.add(caseBody);
    const bookCols = ['#EF4444', '#3B82F6', '#FACC15', '#22C55E', '#A855F7', '#F97316', '#EC4899'];
    [0.85, 1.55, 2.25].forEach((sy, rowIdx) => {
      const shelfPlank = makeBox(THREE, 3.3, 0.08, 0.84, timberMat);
      shelfPlank.position.set(-2.45, sy, -1.72);
      g.add(shelfPlank);
      for (let bi = 0; bi < 10; bi++) {
        const bh = 0.4 + ((bi + rowIdx) % 3) * 0.08;
        const book = makeBox(THREE, 0.24, bh, 0.42, mats.get(bookCols[(bi + rowIdx * 2) % bookCols.length], { roughness: 0.55 }));
        book.position.set(-3.8 + bi * 0.3, sy + 0.04 + bh / 2, -1.52);
        g.add(book);
      }
    });
    const globeStand = makeCyl(THREE, 0.14, 0.18, 0.16, 8, mats.get('#FACC15', { roughness: 0.35 }));
    globeStand.position.set(-3.4, 3.02, -1.75);
    const globe = makeSphere(THREE, 0.28, 10, 8, mats.get('#0EA5E9', { roughness: 0.4 }));
    globe.position.set(-3.4, 3.35, -1.75);
    g.add(globeStand, globe);

    // Study Table with Open Curved Book, Tea Mug & Warm Reading Lamp
    const tableTop = makeBox(THREE, 2.8, 0.14, 1.65, mats.get('#D97706', { roughness: 0.65 }));
    tableTop.position.set(1.85, 0.96, 0.25);
    [[0.65, -0.45], [3.05, -0.45], [0.65, 0.95], [3.05, 0.95]].forEach(([lx, lz]) => {
      const leg = makeCyl(THREE, 0.07, 0.07, 0.82, 7, darkWoodMat);
      leg.position.set(lx, 0.55, lz);
      g.add(leg);
    });
    const pageMat = mats.get('#FFFBEB', { roughness: 0.6 });
    const coverMat = mats.get('#0284C7', { roughness: 0.55 });
    const bookCover = makeBox(THREE, 1.04, 0.06, 0.72, coverMat);
    bookCover.position.set(1.65, 1.06, 0.25);
    [-0.24, 0.24].forEach((px) => {
      const page = makeBox(THREE, 0.45, 0.08, 0.64, pageMat);
      page.position.set(1.65 + px, 1.11, 0.25);
      page.rotation.z = px < 0 ? 0.16 : -0.16;
      g.add(page);
    });
    const lampBase = makeCyl(THREE, 0.14, 0.16, 0.08, 8, mats.get('#FACC15', { roughness: 0.35 }));
    lampBase.position.set(2.75, 1.07, -0.2);
    const lampNeck = makeCyl(THREE, 0.03, 0.03, 0.48, 6, mats.get('#FACC15', { roughness: 0.35 }));
    lampNeck.position.set(2.75, 1.32, -0.2);
    const lampShade = makeCone(
      THREE,
      0.24,
      0.24,
      10,
      mats.get('#FDE047', { emissive: '#FACC15', emissiveIntensity: isNight ? 1.85 : 0.55 })
    );
    lampShade.position.set(2.68, 1.56, -0.15);
    const mug = makeCyl(THREE, 0.1, 0.09, 0.18, 10, mats.get('#F43F5E', { roughness: 0.4 }));
    mug.position.set(0.85, 1.12, 0.45);
    g.add(tableTop, bookCover, lampBase, lampNeck, lampShade, mug);
    if (isNight) {
      const deckGlow = new THREE.Mesh(
        new THREE.CircleGeometry(4.2, 18),
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.2,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      deckGlow.rotation.x = -Math.PI / 2;
      deckGlow.position.set(0.8, 0.25, 0.4);
      g.add(deckGlow);
    }

    // 2 Cushioned Benches + Potted Ferns
    g.add(buildParkBench3D(THREE, mats, 1.85, 1.95, 0));
    g.add(buildParkBench3D(THREE, mats, -2.3, 1.25, Math.PI * 0.25));
    [[-5.0, 2.7, '#EC4899', 'hibiscus'], [5.0, -2.6, '#FACC15', 'sunflower']].forEach(([fx, fz, col, kind]) =>
      g.add(buildFlowerCluster3D(THREE, mats, fx, fz, col, kind))
    );
  } else if (type === 'soccer') {
    const W = 17.0;
    const D = 10.5;
    for (let i = 0; i < 8; i++) {
      const strip = makeBox(
        THREE,
        W / 8,
        0.1,
        D,
        mats.get(i % 2 === 0 ? '#16A34A' : '#22C55E', { roughness: 0.88 }),
        false,
        true
      );
      strip.position.set(-W / 2 + (i + 0.5) * (W / 8), 0.05, 0);
      g.add(strip);
    }
    const lineMat = mats.get('#FFFFFF', { roughness: 0.6 });
    const topLine = makeBox(THREE, W, 0.04, 0.18, lineMat, false, true);
    topLine.position.set(0, 0.11, -D / 2 + 0.1);
    const botLine = makeBox(THREE, W, 0.04, 0.18, lineMat, false, true);
    botLine.position.set(0, 0.11, D / 2 - 0.1);
    const midLine = makeBox(THREE, 0.18, 0.04, D, lineMat, false, true);
    midLine.position.set(0, 0.11, 0);
    const centerRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.68, 24), lineMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.12;
    g.add(topLine, botLine, midLine, centerRing);

    // 4 Stadium Floodlight Towers at corners
    const towerMat = mats.get('#475569', { roughness: 0.4, metalness: 0.45 });
    const floodMat = mats.get('#FEF9C3', { emissive: '#FEF08A', emissiveIntensity: isNight ? 2.5 : 0.9 });
    [
      [-W / 2 - 0.6, -D / 2 - 0.6],
      [W / 2 + 0.6, -D / 2 - 0.6],
      [-W / 2 - 0.6, D / 2 + 0.6],
      [W / 2 + 0.6, D / 2 + 0.6],
    ].forEach(([tx, tz]) => {
      const mast = makeCyl(THREE, 0.14, 0.18, 4.2, 8, towerMat);
      mast.position.set(tx, 2.1, tz);
      const panel = makeBox(THREE, 0.9, 0.45, 0.25, floodMat);
      panel.position.set(tx, 4.25, tz);
      g.add(mast, panel);
      if (isNight) {
        const pitchGlow = new THREE.Mesh(
          new THREE.CircleGeometry(5.6, 18),
          new THREE.MeshBasicMaterial({
            color: 0xfef9c3,
            transparent: true,
            opacity: 0.16,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        pitchGlow.rotation.x = -Math.PI / 2;
        pitchGlow.position.set(tx * 0.48, 0.125, tz * 0.48);
        g.add(pitchGlow);
      }
    });

    // 3D Goal Frames (Left & Right)
    const postMat = mats.get('#F8FAFC', { roughness: 0.35 });
    const netMat = mats.get('#E2E8F0', { roughness: 0.7, transparent: true, opacity: 0.45 });
    [-W / 2 - 0.4, W / 2 + 0.4].forEach((gx) => {
      const cross = makeBox(THREE, 0.16, 0.16, 3.2, postMat);
      cross.position.set(gx, 1.5, 0);
      const p1 = makeBox(THREE, 0.16, 1.5, 0.16, postMat);
      p1.position.set(gx, 0.75, -1.55);
      const p2 = makeBox(THREE, 0.16, 1.5, 0.16, postMat);
      p2.position.set(gx, 0.75, 1.55);
      const net = makeBox(THREE, 0.8, 1.4, 3.0, netMat, false, false);
      net.position.set(gx + (gx < 0 ? -0.35 : 0.35), 0.75, 0);
      g.add(cross, p1, p2, net);
    });

    const ball = makeSphere(THREE, 0.38, 12, 10, mats.get('#FFFFFF', { roughness: 0.4 }));
    ball.position.set(0, 0.45, 0);
    g.userData.soccerBall = ball;
    g.add(ball);
  } else if (type === 'magic_portal') {
    const stoneMat = mats.get('#475569', { roughness: 0.72 });
    const runeStoneMat = mats.get('#4C1D95', { roughness: 0.55, metalness: 0.18 });
    const crystalMat = mats.get('#38BDF8', { emissive: '#0EA5E9', emissiveIntensity: isNight ? 2.4 : 1.1, roughness: 0.2 });
    const ringMat = mats.get('#A855F7', { emissive: '#9333EA', emissiveIntensity: isNight ? 2.2 : 1.0, roughness: 0.25 });

    const baseStep1 = makeCyl(THREE, 4.4, 4.7, 0.24, 16, stoneMat, false, true);
    baseStep1.position.y = 0.12;
    const baseStep2 = makeCyl(THREE, 3.6, 3.85, 0.22, 16, runeStoneMat, false, true);
    baseStep2.position.y = 0.35;
    const runeDisc = new THREE.Mesh(
      new THREE.CircleGeometry(3.15, 24),
      mats.get('#0EA5E9', { emissive: '#38BDF8', emissiveIntensity: isNight ? 1.4 : 0.65, roughness: 0.3 })
    );
    runeDisc.rotation.x = -Math.PI / 2;
    runeDisc.position.y = 0.47;
    g.add(baseStep1, baseStep2, runeDisc);

    [-2.05, 2.05].forEach((px) => {
      const pillar = makeBox(THREE, 0.75, 4.4, 0.85, runeStoneMat);
      pillar.position.set(px, 2.55, 0);
      const cap = makeBox(THREE, 0.95, 0.35, 1.05, stoneMat);
      cap.position.set(px, 4.85, 0);
      const orb = makeSphere(THREE, 0.28, 10, 8, crystalMat, false, false);
      orb.position.set(px, 5.25, 0);
      g.add(pillar, cap, orb);
    });

    const archTop = makeBox(THREE, 5.1, 0.65, 0.95, runeStoneMat);
    archTop.position.set(0, 5.05, 0);
    const centerGem = makeBox(THREE, 0.7, 0.7, 0.5, crystalMat, false, false);
    centerGem.rotation.z = Math.PI / 4;
    centerGem.position.set(0, 5.65, 0);
    g.add(archTop, centerGem);

    const portalCore = new THREE.Mesh(
      new THREE.CircleGeometry(1.72, 28),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: isNight ? 0.62 : 0.45,
        side: THREE.DoubleSide,
      })
    );
    portalCore.position.set(0, 2.75, 0);
    g.add(portalCore);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.17, 10, 28), ringMat);
    ring.position.set(0, 2.75, 0);
    g.userData.portalRing = ring;
    g.add(ring);

    const outerGlowRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.08, 8, 28), crystalMat);
    outerGlowRing.position.set(0, 2.75, 0);
    g.add(outerGlowRing);
  } else if (type === 'parking_lot') {
    const lotW = 290 * WORLD_SCALE;
    const lotD = 190 * WORLD_SCALE;
    const tarmacMat = mats.get('#334155', { roughness: 0.88 });
    const curbMat = mats.get('#CBD5E1', { roughness: 0.72 });
    const yellowMat = mats.get('#FACC15', { roughness: 0.45 });
    const darkStopMat = mats.get('#1E293B', { roughness: 0.65 });
    const pylonMat = mats.get('#0EA5E9', { roughness: 0.35, metalness: 0.35 });
    const signBoardMat = mats.get('#1E3A8A', {
      roughness: 0.3,
      emissive: '#1D4ED8',
      emissiveIntensity: isNight ? 0.9 : 0.2,
    });
    const lampMat = mats.get('#FEF08A', {
      emissive: '#FDE047',
      emissiveIntensity: isNight ? 2.6 : 0.35,
    });

    const pad = makeBox(THREE, lotW, 0.16, lotD, tarmacMat, false, true);
    pad.position.set(0, 0.08, 0);
    g.add(pad);

    // Concrete curbs (north back wall, west/east sides, south side with central entry gap)
    const curbBack = makeBox(THREE, lotW + 0.5, 0.30, 0.42, curbMat, true, true);
    curbBack.position.set(0, 0.16, -lotD * 0.5 - 0.12);
    const curbLeft = makeBox(THREE, 0.42, 0.30, lotD + 0.5, curbMat, true, true);
    curbLeft.position.set(-lotW * 0.5 - 0.12, 0.16, 0);
    const curbRight = curbLeft.clone();
    curbRight.position.x = lotW * 0.5 + 0.12;
    const wingW = (lotW - 3.6) * 0.5;
    const curbFrontL = makeBox(THREE, wingW, 0.30, 0.42, curbMat, true, true);
    curbFrontL.position.set(-lotW * 0.5 + wingW * 0.5, 0.16, lotD * 0.5 + 0.12);
    const curbFrontR = curbFrontL.clone();
    curbFrontR.position.x = lotW * 0.5 - wingW * 0.5;
    g.add(curbBack, curbLeft, curbRight, curbFrontL, curbFrontR);

    // 4 marked parking bays (-96, -32, +32, +96 world-px offsets = -4.8, -1.6, +1.6, +4.8 3D units)
    const bayWidth = 3.2;
    const bayDepth = 5.4;
    const bayStartZ = -lotD * 0.5 + 0.55;
    [-6.4, -3.2, 0, 3.2, 6.4].forEach((lx) => {
      const divider = makeBox(THREE, 0.13, 0.03, bayDepth, yellowMat, false, false);
      divider.position.set(lx, 0.175, bayStartZ + bayDepth * 0.5);
      g.add(divider);
    });
    [-4.8, -1.6, 1.6, 4.8].forEach((bx, bayIdx) => {
      const wStop = makeBox(THREE, 1.95, 0.18, 0.32, bayIdx % 2 === 0 ? yellowMat : darkStopMat, true, false);
      wStop.position.set(bx, 0.22, bayStartZ + 0.55);
      const backMarker = makeBox(THREE, 1.25, 0.03, 0.42, yellowMat, false, false);
      backMarker.position.set(bx, 0.172, bayStartZ + bayDepth - 0.45);
      g.add(wStop, backMarker);
    });

    // Overhead Parking Gantry Arch at south entrance
    [-2.05, 2.05].forEach((px) => {
      const post = makeCyl(THREE, 0.16, 0.19, 3.6, 8, pylonMat);
      post.position.set(px, 1.8, lotD * 0.5 - 0.15);
      const bulb = makeSphere(THREE, 0.2, 8, 6, lampMat, false, false);
      bulb.position.set(px, 3.7, lotD * 0.5 - 0.15);
      g.add(post, bulb);
    });
    const header = makeBox(THREE, 4.8, 0.85, 0.42, signBoardMat, true, false);
    header.position.set(0, 3.45, lotD * 0.5 - 0.15);
    const pBadge = makeBox(THREE, 0.9, 0.65, 0.48, yellowMat, false, false);
    pBadge.position.set(-1.65, 3.45, lotD * 0.5 - 0.15);
    g.add(header, pBadge);

    // Compact parking ticket / booth kiosk on right apron
    const kiosk = makeBox(THREE, 1.45, 2.1, 1.45, mats.get('#F8FAFC', { roughness: 0.55 }), true, true);
    kiosk.position.set(lotW * 0.5 - 1.15, 1.05, lotD * 0.5 - 1.25);
    const kioskRoof = makeBox(THREE, 1.75, 0.28, 1.75, pylonMat, true, false);
    kioskRoof.position.set(lotW * 0.5 - 1.15, 2.22, lotD * 0.5 - 1.25);
    const kioskGlass = makeBox(THREE, 1.5, 0.72, 1.05, mats.get(isNight ? '#FEF08A' : '#7DD3FC', { emissive: isNight ? '#FBBF24' : null, emissiveIntensity: 0.8 }), false, false);
    kioskGlass.position.set(lotW * 0.5 - 1.15, 1.45, lotD * 0.5 - 1.25);
    g.add(kiosk, kioskRoof, kioskGlass);
  }

  return g;
}

/**
 * Dựng phương tiện giao thông 3D Low-poly chi tiết (mâm xe bạc, kính chắn gió, gương hậu, đèn pha/hậu, người lái)
 */
function buildVehicle3D(THREE, mats, carData, isNight = false) {
  const g = new THREE.Group();
  const kind = carData.kind || 'car';
  const bodyMat = mats.get(carData.color || '#FF6B6B', { roughness: 0.36, metalness: 0.16 });
  const tireMat = mats.get('#0F172A', { roughness: 0.85 });
  const rimMat = mats.get('#E2E8F0', { roughness: 0.28, metalness: 0.65 });
  const glassMat = isNight
    ? mats.get('#FDE68A', { roughness: 0.14, emissive: '#F59E0B', emissiveIntensity: 0.45 })
    : mats.get('#BAE6FD', { roughness: 0.12, metalness: 0.22 });
  const bumperMat = mats.get('#CBD5E1', { roughness: 0.4, metalness: 0.35 });
  const headLightMat = mats.get(isNight ? '#FEF9C3' : '#FEF08A', {
    emissive: '#FDE047',
    emissiveIntensity: isNight ? 2.8 : 0.75,
  });
  const tailLightMat = mats.get('#EF4444', {
    emissive: '#DC2626',
    emissiveIntensity: isNight ? 2.2 : 0.6,
  });

  const addWheel = (wx, wz, r = 0.33, width = 0.22) => {
    const wg = new THREE.Group();
    wg.position.set(wx, r, wz);
    const tire = makeCyl(THREE, r, r, width, 12, tireMat);
    tire.rotation.x = Math.PI / 2;
    const rim = makeCyl(THREE, r * 0.56, r * 0.56, width + 0.03, 10, rimMat);
    rim.rotation.x = Math.PI / 2;
    wg.add(tire, rim);
    g.add(wg);
  };

  let frontX = 1.55;
  let rearX = -1.55;
  let beamSpread = 1.1;

  if (kind === 'bus') {
    frontX = 2.02;
    rearX = -2.02;
    beamSpread = 1.35;
    const skirt = makeBox(THREE, 4.05, 0.25, 1.68, bumperMat);
    skirt.position.y = 0.38;
    const hull = makeBox(THREE, 3.9, 1.48, 1.58, bodyMat);
    hull.position.y = 1.15;
    const roofTrim = makeBox(THREE, 3.6, 0.14, 1.38, mats.get('#FFFFFF', { roughness: 0.5 }));
    roofTrim.position.y = 1.94;
    const sideWin = makeBox(THREE, 3.25, 0.62, 1.62, isNight ? mats.get('#FEF08A', { emissive: '#FBBF24', emissiveIntensity: 1.25 }) : glassMat);
    sideWin.position.y = 1.4;
    const windshield = makeBox(THREE, 0.16, 0.72, 1.38, glassMat);
    windshield.position.set(1.92, 1.36, 0);
    const hl = makeBox(THREE, 0.12, 0.2, 1.2, headLightMat, false, false);
    hl.position.set(1.98, 0.68, 0);
    const tl = makeBox(THREE, 0.12, 0.2, 1.2, tailLightMat, false, false);
    tl.position.set(-1.98, 0.68, 0);
    g.add(skirt, hull, roofTrim, sideWin, windshield, hl, tl);
    [-1.25, 1.25].forEach((wx) => [-0.8, 0.8].forEach((wz) => addWheel(wx, wz, 0.37, 0.24)));
  } else if (kind === 'truck') {
    frontX = 1.86;
    rearX = -1.86;
    beamSpread = 1.3;
    const chassis = makeBox(THREE, 3.6, 0.22, 1.4, mats.get('#334155', { roughness: 0.6 }));
    chassis.position.set(0.05, 0.44, 0);
    const cargo = makeBox(THREE, 2.35, 1.55, 1.62, mats.get('#F8FAFC', { roughness: 0.58 }));
    cargo.position.set(-0.68, 1.28, 0);
    const cargoStripe = makeBox(THREE, 2.38, 0.24, 1.64, bodyMat);
    cargoStripe.position.set(-0.68, 1.25, 0);
    const cab = makeBox(THREE, 1.25, 1.22, 1.5, bodyMat);
    cab.position.set(1.18, 1.05, 0);
    const cabGlass = makeBox(THREE, 0.62, 0.55, 1.54, glassMat);
    cabGlass.position.set(1.36, 1.28, 0);
    const bumper = makeBox(THREE, 0.18, 0.22, 1.56, bumperMat);
    bumper.position.set(1.82, 0.48, 0);
    const hl = makeBox(THREE, 0.12, 0.2, 1.18, headLightMat, false, false);
    hl.position.set(1.82, 0.72, 0);
    const tl = makeBox(THREE, 0.12, 0.18, 1.2, tailLightMat, false, false);
    tl.position.set(-1.86, 0.68, 0);
    g.add(chassis, cargo, cargoStripe, cab, cabGlass, bumper, hl, tl);
    [-1.18, 1.18].forEach((wx) => [-0.78, 0.78].forEach((wz) => addWheel(wx, wz, 0.36, 0.24)));
  } else if (kind === 'moto' || kind === 'bike') {
    frontX = 0.62;
    rearX = -0.62;
    beamSpread = 0.55;
    const frame = makeBox(THREE, 1.28, 0.36, 0.34, bodyMat);
    frame.position.set(0, 0.62, 0);
    const seat = makeBox(THREE, 0.54, 0.14, 0.34, tireMat);
    seat.position.set(-0.14, 0.85, 0);
    const fork = makeCyl(THREE, 0.05, 0.05, 0.68, 6, rimMat);
    fork.position.set(0.42, 0.68, 0);
    fork.rotation.z = 0.28;
    const handleBar = makeBox(THREE, 0.1, 0.08, 0.66, rimMat);
    handleBar.position.set(0.32, 0.98, 0);
    const lamp = makeSphere(THREE, 0.11, 8, 6, headLightMat, false, false);
    lamp.position.set(0.55, 0.82, 0);
    const tLamp = makeSphere(THREE, 0.075, 6, 6, tailLightMat, false, false);
    tLamp.position.set(-0.62, 0.72, 0);

    const riderBody = makeBox(THREE, 0.42, 0.58, 0.42, mats.get('#2563EB', { roughness: 0.7 }));
    riderBody.position.set(-0.14, 1.16, 0);
    riderBody.rotation.z = -0.18;
    const riderArm = makeBox(THREE, 0.46, 0.12, 0.46, mats.get('#3B82F6', { roughness: 0.7 }));
    riderArm.position.set(0.14, 1.12, 0);
    riderArm.rotation.z = 0.22;
    const helm = makeSphere(THREE, 0.27, 10, 8, mats.get(kind === 'moto' ? '#FACC15' : '#EF4444', { roughness: 0.38 }));
    helm.position.set(-0.04, 1.62, 0);
    const visor = makeBox(THREE, 0.12, 0.14, 0.36, mats.get('#0F172A', { roughness: 0.2 }));
    visor.position.set(0.18, 1.62, 0);
    g.add(frame, seat, fork, handleBar, lamp, tLamp, riderBody, riderArm, helm, visor);
    [-0.56, 0.56].forEach((wx) => addWheel(wx, 0, 0.29, 0.14));
  } else {
    // Detailed Sedan / Coupe
    const chassis = makeBox(THREE, 3.05, 0.74, 1.48, bodyMat);
    chassis.position.y = 0.66;
    const fBumper = makeBox(THREE, 0.16, 0.22, 1.5, bumperMat);
    fBumper.position.set(1.54, 0.4, 0);
    const rBumper = makeBox(THREE, 0.16, 0.22, 1.5, bumperMat);
    rBumper.position.set(-1.54, 0.4, 0);
    const cabin = makeBox(THREE, 1.62, 0.58, 1.3, glassMat);
    cabin.position.set(-0.1, 1.3, 0);
    const roof = makeBox(THREE, 1.34, 0.14, 1.28, bodyMat);
    roof.position.set(-0.1, 1.64, 0);
    const grille = makeBox(THREE, 0.08, 0.22, 0.68, mats.get('#1E293B', { roughness: 0.4 }));
    grille.position.set(1.53, 0.62, 0);
    const hl = makeBox(THREE, 0.1, 0.18, 1.15, headLightMat, false, false);
    hl.position.set(1.52, 0.72, 0);
    const tl = makeBox(THREE, 0.1, 0.18, 1.15, tailLightMat, false, false);
    tl.position.set(-1.52, 0.72, 0);
    // Side mirrors
    [-0.82, 0.82].forEach((mz) => {
      const mirror = makeBox(THREE, 0.18, 0.12, 0.16, bodyMat);
      mirror.position.set(0.55, 1.08, mz);
      g.add(mirror);
    });
    g.add(chassis, fBumper, rBumper, cabin, roof, grille, hl, tl);
    [-0.95, 0.95].forEach((wx) => [-0.74, 0.74].forEach((wz) => addWheel(wx, wz, 0.32, 0.2)));
  }

  if (isNight) {
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beamOffsets = kind === 'moto' || kind === 'bike' ? [0] : [-beamSpread * 0.38, beamSpread * 0.38];
    beamOffsets.forEach((bz) => {
      const beamCone = new THREE.Mesh(new THREE.ConeGeometry(beamSpread * 0.72, 4.4, 8, 1, true), beamMat);
      beamCone.rotation.z = Math.PI / 2;
      beamCone.scale.set(0.28, 1, 1);
      beamCone.position.set(frontX + 2.0, 0.22, bz);
      g.add(beamCone);
    });
    const tailGlow = new THREE.Mesh(
      new THREE.CircleGeometry(beamSpread * 0.65, 12),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    tailGlow.rotation.x = -Math.PI / 2;
    tailGlow.position.set(rearX - 0.65, 0.09, 0);
    g.add(tailGlow);
  }

  return g;
}

/**
 * Tạo khối đúc 3D có bo cạnh (chamfer/bevel) từ mặt cắt 2D [z, y], đối xứng quanh X = 0, hướng mũi +Z
 */
function makeExtrudeZShapeToX(
  THREE,
  ptsZY,
  widthX,
  bevelSize,
  bevelThickness,
  mat,
  castShadow = true,
  receiveShadow = true
) {
  const cleanPts = [];
  if (Array.isArray(ptsZY)) {
    for (let i = 0; i < ptsZY.length; i++) {
      const pt = ptsZY[i];
      if (!pt || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) continue;
      const prev = cleanPts[cleanPts.length - 1];
      if (prev && Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) < 0.004) continue;
      cleanPts.push(pt);
    }
    if (
      cleanPts.length > 2 &&
      Math.hypot(cleanPts[0][0] - cleanPts[cleanPts.length - 1][0], cleanPts[0][1] - cleanPts[cleanPts.length - 1][1]) < 0.004
    ) {
      cleanPts.pop();
    }
  }
  if (cleanPts.length < 3) {
    return makeBox(THREE, Math.max(0.05, widthX || 0.2), 0.1, 0.2, mat, castShadow, receiveShadow);
  }

  let geo;
  try {
    const shape = new THREE.Shape();
    shape.moveTo(cleanPts[0][0], cleanPts[0][1]);
    for (let i = 1; i < cleanPts.length; i++) {
      shape.lineTo(cleanPts[i][0], cleanPts[i][1]);
    }
    shape.closePath();

    const innerDepth = Math.max(0.02, widthX - bevelThickness * 2);
    geo = new THREE.ExtrudeGeometry(shape, {
      depth: innerDepth,
      bevelEnabled: bevelSize > 0 && bevelThickness > 0,
      bevelSize,
      bevelThickness,
      bevelSegments: 1,
      curveSegments: 4,
    });
    geo.translate(0, 0, -innerDepth / 2);
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
  } catch {
    return makeBox(THREE, Math.max(0.05, widthX || 0.2), 0.2, 0.4, mat, castShadow, receiveShadow);
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

/**
 * Tạo ống uốn cong 3D theo đường spline (tay lái, ống xả, khung bảo vệ bullbar, khung chống lật)
 */
function makeTubeCurve3D(
  THREE,
  ptsXYZ,
  radius,
  tubularSegs,
  radialSegs,
  mat,
  closed = false,
  castShadow = true
) {
  const curve = new THREE.CatmullRomCurve3(
    ptsXYZ.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    closed
  );
  const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, closed);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = false;
  return mesh;
}

/**
 * Tạo lò xo xoắn ốc 3D thực tế cho giảm xóc Offroad & Scooter
 */
function makeHelixSpring3D(THREE, coilRadius, height, turns, wireRadius, mat) {
  const steps = Math.max(14, Math.round(turns * 6));
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = t * turns * Math.PI * 2;
    pts.push([Math.cos(ang) * coilRadius, (t - 0.5) * height, Math.sin(ang) * coilRadius]);
  }
  return makeTubeCurve3D(THREE, pts, wireRadius, steps, 4, mat, false, false);
}

/**
 * Tạo hình tròn xoay LatheGeometry 3D (loa kèn tăng áp V8, họng tên lửa DeLaval, chóa đèn)
 */
function makeLatheProfile3D(THREE, pairsRY, radialSegs, mat, castShadow = true) {
  const pts = pairsRY.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Dựng bánh xe 3D điêu khắc chi tiết (dùng chung BufferGeometry giữa các bánh cùng cỡ để spawn xe ô tô tức thì)
 */
function makeDetailedWheel3D(THREE, mats, radius, width, whTag, wheelColMat, darkMetal, tireMat, isNight, sharedGeos = null) {
  const wg = new THREE.Group();
  const geoKey = `${radius.toFixed(3)}|${width.toFixed(3)}|${whTag}`;
  const geos = sharedGeos && sharedGeos[geoKey] ? sharedGeos[geoKey] : null;
  const cached = geos || {};
  if (sharedGeos && !sharedGeos[geoKey]) {
    sharedGeos[geoKey] = cached;
  }

  // Bo tròn thành lốp bằng TorusGeometry (giữ castShadow chỉ ở lốp chính để GPU nhẹ)
  const tubeR = radius * 0.23;
  const torusR = Math.max(0.05, radius - tubeR);
  if (!cached.tireGeo) cached.tireGeo = new THREE.TorusGeometry(torusR, tubeR, 8, 16);
  const tire = new THREE.Mesh(cached.tireGeo, tireMat);
  tire.rotation.y = Math.PI / 2;
  const widthScale = Math.max(0.65, width / (tubeR * 1.95));
  tire.scale.set(1, 1, widthScale);
  tire.castShadow = true;
  tire.receiveShadow = false;
  wg.add(tire);

  // Vành hông lốp màu xám đậm tạo độ sâu bậc lốp
  if (!cached.beadGeo) cached.beadGeo = new THREE.TorusGeometry(radius * 0.69, radius * 0.045, 6, 14);
  const beadMat = mats.get('#1E293B', { roughness: 0.72 });
  [-1, 1].forEach((side) => {
    const bead = new THREE.Mesh(cached.beadGeo, beadMat);
    bead.rotation.y = Math.PI / 2;
    bead.position.x = side * width * 0.44;
    wg.add(bead);
  });

  if (whTag === 'monster') {
    const treadMat = mats.get('#020617', { roughness: 0.92 });
    if (!cached.lugGeo) cached.lugGeo = new THREE.BoxGeometry(width * 0.94, radius * 0.13, radius * 0.21);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const lug = new THREE.Mesh(cached.lugGeo, treadMat);
      lug.position.set((i % 2 === 0 ? 0.02 : -0.02) * width, Math.sin(a) * radius * 0.99, Math.cos(a) * radius * 0.99);
      lug.rotation.x = -a;
      wg.add(lug);
    }
  } else {
    const ribMat = mats.get('#020617', { roughness: 0.9 });
    if (!cached.ribGeo) cached.ribGeo = new THREE.TorusGeometry(radius * 0.985, radius * 0.018, 5, 14);
    [-width * 0.18, width * 0.18].forEach((rx) => {
      const rib = new THREE.Mesh(cached.ribGeo, ribMat);
      rib.rotation.y = Math.PI / 2;
      rib.position.x = rx;
      wg.add(rib);
    });
  }

  const wheelHex = wheelColMat.color ? `#${wheelColMat.color.getHexString()}` : '#94A3B8';
  const rimMat = whTag === 'neon'
    ? mats.get(wheelHex, {
        emissive: wheelHex,
        emissiveIntensity: isNight ? 2.2 : 0.9,
        roughness: 0.18,
        metalness: 0.45,
      })
    : mats.get(wheelHex, { roughness: 0.22, metalness: 0.62 });

  // Lòng mâm tối sâu bên trong + Đĩa phanh + Cùm phanh (không cast shadow để tránh phình shader/pass)
  if (!cached.barrelGeo) cached.barrelGeo = new THREE.CylinderGeometry(radius * 0.66, radius * 0.66, width * 0.78, 12);
  const barrel = new THREE.Mesh(cached.barrelGeo, darkMetal);
  barrel.rotation.z = Math.PI / 2;
  wg.add(barrel);

  if (!cached.rotorGeo) cached.rotorGeo = new THREE.CylinderGeometry(radius * 0.49, radius * 0.49, width * 0.36, 12);
  const rotor = new THREE.Mesh(cached.rotorGeo, mats.get('#CBD5E1', { roughness: 0.2, metalness: 0.88 }));
  rotor.rotation.z = Math.PI / 2;
  const caliperMat = mats.get(whTag === 'neon' ? '#22D3EE' : '#EF4444', {
    roughness: 0.3,
    metalness: 0.25,
    emissive: whTag === 'neon' && isNight ? '#06B6D4' : null,
    emissiveIntensity: whTag === 'neon' && isNight ? 0.9 : 0,
  });
  if (!cached.caliperGeo) cached.caliperGeo = new THREE.BoxGeometry(width * 0.56, radius * 0.28, radius * 0.2);
  const caliper = new THREE.Mesh(cached.caliperGeo, caliperMat);
  caliper.position.set(0, radius * 0.28, -radius * 0.18);
  wg.add(rotor, caliper);

  // Viền lip mâm kim loại bậc thang ngoài cùng
  const rimLipMat = whTag === 'neon' ? rimMat : mats.get('#E2E8F0', { roughness: 0.18, metalness: 0.82 });
  if (!cached.lipGeo) cached.lipGeo = new THREE.TorusGeometry(radius * 0.64, radius * 0.042, 6, 14);
  [-1, 1].forEach((side) => {
    const lip = new THREE.Mesh(cached.lipGeo, rimLipMat);
    lip.rotation.y = Math.PI / 2;
    lip.position.x = side * width * 0.43;
    wg.add(lip);
  });

  if (whTag === 'classic') {
    if (!cached.whiteWallGeo) cached.whiteWallGeo = new THREE.TorusGeometry(radius * 0.72, radius * 0.032, 6, 14);
    const wwMat = mats.get('#F8FAFC', { roughness: 0.48 });
    [-1, 1].forEach((side) => {
      const ww = new THREE.Mesh(cached.whiteWallGeo, wwMat);
      ww.rotation.y = Math.PI / 2;
      ww.position.x = side * width * 0.46;
      wg.add(ww);
    });
    if (!cached.dishGeo) cached.dishGeo = new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width * 0.86, 12);
    const dish = new THREE.Mesh(cached.dishGeo, rimMat);
    dish.rotation.z = Math.PI / 2;
    if (!cached.moonCapGeo) cached.moonCapGeo = new THREE.SphereGeometry(radius * 0.32, 8, 6);
    const moonMat = mats.get('#F1F5F9', { roughness: 0.15, metalness: 0.88 });
    const moonL = new THREE.Mesh(cached.moonCapGeo, moonMat);
    moonL.scale.set(0.45, 1, 1);
    moonL.position.x = width * 0.44;
    const moonR = moonL.clone();
    moonR.position.x = -width * 0.44;
    wg.add(dish, moonL, moonR);
  } else if (whTag === 'sport') {
    if (!cached.sportSpokeGeo) cached.sportSpokeGeo = new THREE.BoxGeometry(width * 0.88, radius * 0.52, radius * 0.068);
    for (let s = 0; s < 5; s++) {
      const baseA = (s / 5) * Math.PI * 2;
      [-0.17, 0.17].forEach((off) => {
        const a = baseA + off;
        const spoke = new THREE.Mesh(cached.sportSpokeGeo, rimMat);
        const midR = radius * 0.38;
        spoke.position.set(0, Math.sin(a) * midR, Math.cos(a) * midR);
        spoke.rotation.x = -(a - Math.PI / 2 - off * 0.8);
        wg.add(spoke);
      });
    }
  } else if (whTag === 'monster') {
    if (!cached.monSpokeGeo) cached.monSpokeGeo = new THREE.BoxGeometry(width * 0.92, radius * 0.52, radius * 0.12);
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(cached.monSpokeGeo, rimMat);
      spoke.position.set(0, Math.sin(a) * radius * 0.38, Math.cos(a) * radius * 0.38);
      spoke.rotation.x = -(a - Math.PI / 2);
      wg.add(spoke);
    }
    const boltMat = mats.get('#E2E8F0', { roughness: 0.25, metalness: 0.8 });
    if (!cached.boltGeo) cached.boltGeo = new THREE.CylinderGeometry(radius * 0.032, radius * 0.032, width * 0.96, 6);
    for (let b = 0; b < 8; b++) {
      const a = (b / 8) * Math.PI * 2;
      const bolt = new THREE.Mesh(cached.boltGeo, boltMat);
      bolt.rotation.z = Math.PI / 2;
      bolt.position.set(0, Math.sin(a) * radius * 0.62, Math.cos(a) * radius * 0.62);
      wg.add(bolt);
    }
  } else if (whTag === 'neon') {
    if (!cached.bladeGeo) cached.bladeGeo = new THREE.BoxGeometry(width * 0.88, radius * 0.52, radius * 0.095);
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      const blade = new THREE.Mesh(cached.bladeGeo, rimMat);
      blade.position.set(0, Math.sin(a) * radius * 0.39, Math.cos(a) * radius * 0.39);
      blade.rotation.x = -(a - Math.PI / 2 + 0.42);
      wg.add(blade);
    }
    if (!cached.neonGlowGeo) cached.neonGlowGeo = new THREE.TorusGeometry(radius * 0.65, radius * 0.048, 6, 14);
    const neonGlowRing = new THREE.Mesh(cached.neonGlowGeo, rimMat);
    neonGlowRing.rotation.y = Math.PI / 2;
    neonGlowRing.position.x = width * 0.47;
    const neonGlowRing2 = neonGlowRing.clone();
    neonGlowRing2.position.x = -width * 0.47;
    wg.add(neonGlowRing, neonGlowRing2);
  } else {
    if (!cached.scSpokeGeo) cached.scSpokeGeo = new THREE.BoxGeometry(width * 0.88, radius * 0.52, radius * 0.11);
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI * 2;
      const spoke = new THREE.Mesh(cached.scSpokeGeo, rimMat);
      spoke.position.set(0, Math.sin(a) * radius * 0.38, Math.cos(a) * radius * 0.38);
      spoke.rotation.x = -(a - Math.PI / 2);
      wg.add(spoke);
    }
  }

  // Trục tâm + 5 ốc tắc kê sáng bóng
  const hubMat = mats.get('#F8FAFC', { roughness: 0.2, metalness: 0.85 });
  if (!cached.hubGeo) cached.hubGeo = new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, width * 0.98, 10);
  const hub = new THREE.Mesh(cached.hubGeo, hubMat);
  hub.rotation.z = Math.PI / 2;
  wg.add(hub);
  const lugNutMat = mats.get('#CBD5E1', { metalness: 0.8, roughness: 0.2 });
  if (!cached.lugNutGeo) cached.lugNutGeo = new THREE.CylinderGeometry(radius * 0.028, radius * 0.028, width * 1.01, 5);
  for (let l = 0; l < 5; l++) {
    const la = (l / 5) * Math.PI * 2;
    const lugNut = new THREE.Mesh(cached.lugNutGeo, lugNutMat);
    lugNut.rotation.z = Math.PI / 2;
    lugNut.position.set(0, Math.sin(la) * radius * 0.12, Math.cos(la) * radius * 0.12);
    wg.add(lugNut);
  }

  return wg;
}

/**
 * Dựng xe tự lắp ghép từ Mini Garage theo tham số (+Z là mũi xe để khớp hướng nhân vật)
 * - Scooter: đúng 2 bánh đặt thẳng hàng X = 0, phuộc ống lồng, tay lái cong, hộp CVT, pô vát nhiệt, lò xo xoắn
 * - 4 dòng Ô tô: vỏ điêu khắc ExtrudeGeometry bo cạnh theo từng dòng khung & mui, nội thất ghế + vô lăng qua kính trong
 * @param {any} THREE
 * @param {any} mats
 * @param {any} shadowTex
 * @param {any} vehicleCfg
 * @param {boolean} [isNight]
 * @param {{ isDraft?: boolean; unownedSlots?: Partial<Record<string, boolean>> } | null} [previewOpts]
 */
function buildCustomVehicle3D(THREE, mats, shadowTex, vehicleCfg, isNight = false, previewOpts = null) {
  const g = new THREE.Group();
  const isDraft = Boolean(previewOpts?.isDraft);
  const unownedSlots = previewOpts?.unownedSlots || {};
  const ch = getGaragePart(vehicleCfg.chassisId);
  const bd = getGaragePart(vehicleCfg.bodyId);
  const wh = getGaragePart(vehicleCfg.wheelsId);
  const eng = getGaragePart(vehicleCfg.engineId);
  const ad = getGaragePart(vehicleCfg.addonId);
  const colors = resolveVehicleColors(vehicleCfg);

  const hasCh = isDraft ? Boolean(ch && ch.slot === 'chassis') : true;
  const hasBd = isDraft ? Boolean(bd && bd.slot === 'body') : true;
  const hasWh = isDraft ? Boolean(wh && wh.slot === 'wheels') : true;
  const hasEng = isDraft ? Boolean(eng && eng.slot === 'engine') : true;
  const hasAd = isDraft ? Boolean(ad && ad.slot === 'addon' && ad.styleTag !== 'none') : true;

  if (isDraft && !hasCh && !hasBd && !hasWh && !hasEng && !hasAd) {
    // Clean empty drafting platform wireframe for blank workshop start
    const platMat = mats.get('#38BDF8', { transparent: true, opacity: 0.25, roughness: 0.6 });
    const plat = makeBox(THREE, 2.2, 0.05, 3.2, platMat, false, false);
    plat.position.y = 0.04;
    g.add(plat);
    g.userData = { wheels: [], frontKnuckles: [], isDraftBlank: true };
    return g;
  }

  const lenScale = (ch?.lengthFactor || 1.0) * (vehicleCfg.lengthScale || 1.0);
  const htScale = vehicleCfg.heightScale || 1.0;
  const whScale = vehicleCfg.wheelScale || 1.0;
  const chTag = ch?.styleTag || 'mini';
  const bdTag = bd?.styleTag || 'open';
  const whTag = wh?.styleTag || 'classic';
  const engTag = eng?.styleTag || 'eco';
  const adTag = ad?.styleTag || 'none';
  const isScooter = isScooterVehicle(vehicleCfg);
  const isFlying = isFlyingVehicle(vehicleCfg);

  const makeSlotMat = (slot, hex, opts) => {
    if (unownedSlots[slot]) {
      return mats.get('#64748B', {
        roughness: 0.85,
        metalness: 0.1,
        transparent: true,
        opacity: 0.45,
      });
    }
    return mats.get(hex, opts);
  };

  const chMat = makeSlotMat('chassis', colors.chassisColor, { roughness: 0.38, metalness: 0.42 });
  const bdMat = makeSlotMat('body', colors.bodyColor, { roughness: 0.16, metalness: 0.36 });
  const whMat = makeSlotMat('wheels', colors.wheelsColor, { roughness: 0.22, metalness: 0.60 });
  const engMat = makeSlotMat('engine', colors.engineColor, { roughness: 0.20, metalness: 0.78 });
  const adMat = makeSlotMat('addon', colors.addonColor, { roughness: 0.28, metalness: 0.35 });

  const darkMetal = mats.get('#1E293B', { roughness: 0.58, metalness: 0.32 });
  const gunMetal = mats.get('#334155', { roughness: 0.42, metalness: 0.56 });
  const chromeMat = mats.get('#F1F5F9', { roughness: 0.14, metalness: 0.88 });
  const tireMat = unownedSlots.wheels
    ? mats.get('#475569', { roughness: 0.9, transparent: true, opacity: 0.48 })
    : mats.get('#0F172A', { roughness: 0.88 });
  const leatherMat = mats.get('#1F2937', { roughness: 0.74 });
  const glassMat = mats.get(isNight ? '#FEF3C7' : '#BAE6FD', {
    roughness: 0.08,
    metalness: 0.22,
    transparent: true,
    opacity: unownedSlots.body ? 0.22 : 0.32,
  });
  const headMat = mats.get(bdTag === 'cyber' || isFlying ? '#67E8F9' : '#FEF9C3', {
    emissive: bdTag === 'cyber' || isFlying ? '#06B6D4' : '#FDE047',
    emissiveIntensity: unownedSlots.body ? 0.15 : isNight ? 2.8 : 0.9,
  });
  const tailMat = mats.get('#EF4444', { emissive: '#DC2626', emissiveIntensity: unownedSlots.body ? 0.15 : isNight ? 2.2 : 0.65 });

  const addGroundShadow = (sw, sl) => {
    if (!shadowTex) return null;
    const sp = new THREE.Mesh(
      new THREE.PlaneGeometry(sw, sl),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.48 })
    );
    sp.rotation.x = -Math.PI / 2;
    sp.position.y = 0.04;
    g.add(sp);
    return sp;
  };

  const wheelGeoCache = {};

  // ==================== BRANCH 0: ZERO-WHEEL FUTURISTIC FLYING CRAFT ====================
  if (isFlying) {
    const craftLen = (chTag === 'aerocraft' ? 3.55 : 3.25) * lenScale;
    const craftWid = 1.48;
    const hoverY = 0.44 * htScale;
    const hullTopY = hoverY + 0.50 * htScale;
    const seatY = hoverY + 0.06 * htScale;
    const seatZ = -craftLen * 0.04;
    const groundShadow = addGroundShadow(craftWid * 1.45, craftLen * 1.15);

    const repulsorMat = mats.get('#22D3EE', {
      emissive: '#06B6D4',
      emissiveIntensity: unownedSlots.chassis ? 0.2 : isNight ? 2.6 : 1.35,
      roughness: 0.15,
    });
    const wingLedLeftMat = mats.get('#EF4444', { emissive: '#EF4444', emissiveIntensity: isNight ? 2.2 : 1.0 });
    const wingLedRightMat = mats.get('#22D3EE', { emissive: '#06B6D4', emissiveIntensity: isNight ? 2.2 : 1.0 });

    if (hasCh) {
      // Anti-gravity twin lower hover rails (zero wheels!)
      const keel = makeExtrudeZShapeToX(
        THREE,
        [
          [-craftLen * 0.45, hoverY - 0.06],
          [craftLen * 0.44, hoverY - 0.04],
          [craftLen * 0.52, hoverY + 0.10],
          [-craftLen * 0.47, hoverY + 0.12],
        ],
        craftWid * 0.72,
        0.03,
        0.025,
        chMat
      );
      g.add(keel);

      [-craftLen * 0.26, craftLen * 0.26].forEach((rz) => {
        const podHousing = makeCyl(THREE, 0.36, 0.42, 0.09, 14, darkMetal);
        podHousing.position.set(0, hoverY - 0.06, rz);
        const padGlow = makeCyl(THREE, 0.28, 0.32, 0.05, 14, repulsorMat, false, false);
        padGlow.position.set(0, hoverY - 0.10, rz);
        g.add(podHousing, padGlow);
      });

      if (chTag === 'aerocraft') {
        [-1, 1].forEach((side) => {
          const canard = makeBox(THREE, 0.38, 0.05, 0.34, adMat);
          canard.position.set(side * (craftWid * 0.48), hoverY + 0.16, craftLen * 0.34);
          canard.rotation.y = side * -0.35;
          g.add(canard);
        });
      }
    }

    let steerWheelInner = null;
    if (hasBd) {
      // Sculpted aerodynamic jet fuselage
      const fuselageProfile =
        bdTag === 'starwing'
          ? [
              [-craftLen * 0.48, hoverY + 0.04],
              [craftLen * 0.42, hoverY + 0.04],
              [craftLen * 0.58, hoverY + 0.22],
              [craftLen * 0.24, hullTopY - 0.02],
              [-craftLen * 0.36, hullTopY + 0.04],
              [-craftLen * 0.49, hoverY + 0.26],
            ]
          : [
              [-craftLen * 0.46, hoverY + 0.04],
              [craftLen * 0.40, hoverY + 0.04],
              [craftLen * 0.54, hoverY + 0.20],
              [craftLen * 0.22, hullTopY - 0.02],
              [-craftLen * 0.34, hullTopY + 0.02],
              [-craftLen * 0.46, hoverY + 0.24],
            ];
      const hull = makeExtrudeZShapeToX(THREE, fuselageProfile, craftWid * 0.94, 0.04, 0.035, bdMat);
      g.add(hull);

      // Cockpit floor tub, pilot seat & futuristic flight yoke
      const cockpitFloor = makeBox(THREE, craftWid * 0.58, 0.06, craftLen * 0.36, darkMetal);
      cockpitFloor.position.set(0, hoverY + 0.16, seatZ + 0.10);
      const seatBack = makeBox(THREE, 0.48, 0.48 * htScale, 0.12, leatherMat);
      seatBack.rotation.x = -0.18;
      seatBack.position.set(0, seatY + 0.38 * htScale, seatZ - 0.24);
      const headrest = makeBox(THREE, 0.28, 0.16, 0.10, adMat);
      headrest.position.set(0, seatY + 0.66 * htScale, seatZ - 0.29);
      const yokeCol = makeCyl(THREE, 0.035, 0.035, 0.38 * htScale, 8, gunMetal);
      yokeCol.rotation.x = 0.55;
      yokeCol.position.set(0, hullTopY - 0.04, seatZ + 0.42);
      steerWheelInner = new THREE.Group();
      steerWheelInner.position.set(0, hullTopY + 0.08 * htScale, seatZ + 0.34);
      steerWheelInner.rotation.x = -0.32;
      const yokeBar = makeBox(THREE, 0.38, 0.055, 0.05, chromeMat);
      const yokeCore = makeBox(THREE, 0.12, 0.09, 0.07, mats.get('#22D3EE', { emissive: '#06B6D4', emissiveIntensity: 1.2 }), false, false);
      const gripL = makeBox(THREE, 0.05, 0.16, 0.06, leatherMat);
      gripL.position.x = -0.18;
      const gripR = makeBox(THREE, 0.05, 0.16, 0.06, leatherMat);
      gripR.position.x = 0.18;
      steerWheelInner.add(yokeBar, yokeCore, gripL, gripR);
      g.add(cockpitFloor, seatBack, headrest, yokeCol, steerWheelInner);

      // Wrap-around aerodynamic canopy glass
      const canopy = makeExtrudeZShapeToX(
        THREE,
        [
          [-craftLen * 0.26, hullTopY - 0.02],
          [craftLen * 0.30, hullTopY - 0.02],
          [craftLen * 0.10, hullTopY + 0.44 * htScale],
          [-craftLen * 0.18, hullTopY + 0.42 * htScale],
        ],
        craftWid * 0.68,
        0.045,
        0.04,
        glassMat,
        false,
        false
      );
      g.add(canopy);

      // Canopy arch spine trim
      const arch = makeBox(THREE, 0.08, 0.06, craftLen * 0.34, darkMetal);
      arch.position.set(0, hullTopY + 0.41 * htScale, seatZ - 0.02);
      g.add(arch);

      // 2 SMALL SWEPT WINGS (left + right) with upturned winglets & nav LEDs
      const wingSpan = 0.72 * Math.max(0.78, Math.min(1.32, 0.85 + whScale * 0.22));
      [-1, 1].forEach((side) => {
        const wing = new THREE.Group();
        wing.position.set(side * (craftWid * 0.46), hoverY + 0.24 * htScale, -craftLen * 0.06);
        const wingBlade = makeBox(THREE, wingSpan, 0.075, 0.86, bdMat);
        wingBlade.position.set(side * (wingSpan * 0.46), 0, -0.06);
        wingBlade.rotation.y = side * -0.34;
        const wingStripe = makeBox(THREE, wingSpan * 0.88, 0.082, 0.14, repulsorMat, false, false);
        wingStripe.position.set(side * (wingSpan * 0.48), 0.004, 0.18);
        wingStripe.rotation.y = side * -0.34;
        const winglet = makeBox(THREE, 0.07, 0.28 * htScale, 0.48, bdMat);
        winglet.position.set(side * (wingSpan * 0.92), 0.12 * htScale, -0.22);
        winglet.rotation.z = side * -0.26;
        const tipLed = makeBox(THREE, 0.08, 0.06, 0.18, side < 0 ? wingLedLeftMat : wingLedRightMat, false, false);
        tipLed.position.set(side * (wingSpan * 0.94), 0.24 * htScale, -0.20);
        wing.add(wingBlade, wingStripe, winglet, tipLed);
        g.add(wing);
      });

      // Sleek forward LED light blade
      const noseLed = makeBox(THREE, craftWid * 0.72, 0.08, 0.08, headMat, false, false);
      noseLed.position.set(0, hoverY + 0.20 * htScale, craftLen * 0.52);
      g.add(noseLed);
    }

    // VISIBLE REAR THRUSTER ENGINES ("động cơ đẩy") + animated exhaust plumes
    const thrusterFlames = [];
    if (hasEng) {
      const isPlasma = engTag === 'plasma';
      const nozzleOffsets = isPlasma
        ? [
            [-0.42, hoverY + 0.28 * htScale],
            [0.42, hoverY + 0.28 * htScale],
            [-0.18, hoverY + 0.14 * htScale],
            [0.18, hoverY + 0.14 * htScale],
          ]
        : [
            [-0.28, hoverY + 0.22 * htScale],
            [0.28, hoverY + 0.22 * htScale],
          ];
      const flameColor = isPlasma ? '#C084FC' : '#38BDF8';
      const flameMat = mats.get(flameColor, {
        emissive: isPlasma ? '#A855F7' : '#0EA5E9',
        emissiveIntensity: unownedSlots.engine ? 0.2 : 2.1,
        transparent: true,
        opacity: 0.85,
      });
      const coreFlameMat = mats.get('#FFFFFF', {
        emissive: '#E0F2FE',
        emissiveIntensity: unownedSlots.engine ? 0.2 : 2.5,
      });

      nozzleOffsets.forEach(([nx, ny]) => {
        const pod = makeLatheProfile3D(
          THREE,
          [
            [0.16, 0.42],
            [0.18, 0.10],
            [0.11, -0.05],
            [0.20, -0.28],
          ],
          14,
          engMat
        );
        pod.rotation.x = Math.PI / 2;
        pod.position.set(nx, ny, -craftLen * 0.48);
        const nozzleRing = makeCyl(THREE, 0.16, 0.16, 0.05, 12, flameMat, false, false);
        nozzleRing.rotation.x = Math.PI / 2;
        nozzleRing.position.set(nx, ny, -craftLen * 0.48 - 0.26);

        const outerFlame = makeCone(THREE, 0.15, isPlasma ? 0.62 : 0.48, 10, flameMat, false, false);
        outerFlame.rotation.x = -Math.PI / 2;
        outerFlame.position.set(nx, ny, -craftLen * 0.48 - 0.50);

        const innerCore = makeCone(THREE, 0.08, isPlasma ? 0.38 : 0.28, 8, coreFlameMat, false, false);
        innerCore.rotation.x = -Math.PI / 2;
        innerCore.position.set(nx, ny, -craftLen * 0.48 - 0.40);

        g.add(pod, nozzleRing, outerFlame, innerCore);
        thrusterFlames.push(outerFlame, innerCore);
      });
    }

    let lightbarL = null;
    let lightbarR = null;
    if (hasAd) {
      if (adTag === 'spoiler') {
        [-0.36, 0.36].forEach((fx) => {
          const fin = makeBox(THREE, 0.07, 0.44 * htScale, 0.54, adMat);
          fin.position.set(fx, hullTopY + 0.20 * htScale, -craftLen * 0.36);
          fin.rotation.z = fx < 0 ? 0.22 : -0.22;
          g.add(fin);
        });
      } else if (adTag === 'lightbar') {
        const barBase = makeBox(THREE, 0.84, 0.06, 0.22, darkMetal);
        barBase.position.set(0, hullTopY + 0.44 * htScale, seatZ - 0.06);
        lightbarL = makeBox(THREE, 0.36, 0.14, 0.20, mats.get('#EF4444', { emissive: '#EF4444', emissiveIntensity: 1.8 }), false, false);
        lightbarL.position.set(-0.22, hullTopY + 0.51 * htScale, seatZ - 0.06);
        lightbarR = makeBox(THREE, 0.36, 0.14, 0.20, mats.get('#3B82F6', { emissive: '#3B82F6', emissiveIntensity: 1.8 }), false, false);
        lightbarR.position.set(0.22, hullTopY + 0.51 * htScale, seatZ - 0.06);
        g.add(barBase, lightbarL, lightbarR);
      } else if (adTag === 'rocket') {
        const fMat = mats.get('#FB923C', { emissive: '#F97316', emissiveIntensity: 2.0 });
        [-0.50, 0.50].forEach((rx) => {
          const aux = makeCyl(THREE, 0.11, 0.14, 0.65, 10, adMat);
          aux.rotation.x = Math.PI / 2;
          aux.position.set(rx, hullTopY + 0.08 * htScale, -craftLen * 0.38);
          const fl = makeCone(THREE, 0.11, 0.42, 8, fMat, false, false);
          fl.rotation.x = -Math.PI / 2;
          fl.position.set(rx, hullTopY + 0.08 * htScale, -craftLen * 0.38 - 0.48);
          g.add(aux, fl);
          thrusterFlames.push(fl);
        });
      }
    }

    const roofTopY = hullTopY + 0.48 * htScale;
    g.userData = {
      wheels: [],
      frontKnuckles: [],
      steerWheelInner,
      isScooter: false,
      isFlying: true,
      poseStyle: 'flying',
      seatY,
      seatZ,
      hoverBaseY: hoverY,
      groundShadow,
      thrusterFlames,
      cockpitEyePos: {
        x: 0,
        y: seatY + 0.85 * htScale,
        z: seatZ + 0.14,
      },
      roofTopY,
      lightbarL,
      lightbarR,
    };
    return g;
  }

  // ==================== BRANCH A: 2-WHEEL SCOOTER ====================
  if (isScooter) {
    const wheelR = Math.max(0.22, Math.min(0.56, (wh?.wheelRadius || 0.30) * whScale));
    const wheelW = (whTag === 'monster' ? 0.24 : 0.18) * Math.min(1.25, 0.8 + whScale * 0.2);
    const bikeLen = 2.15 * lenScale;
    const wheelZ = bikeLen * 0.39;
    const deckY = wheelR * 0.90 + 0.18 * htScale;
    const seatY = deckY + 0.34 * htScale;
    const seatZ = -bikeLen * 0.15;

    addGroundShadow(0.95, bikeLen * 1.15);

    const wheels = [];
    const frontKnuckles = [];
    if (hasWh) {
      const frontWheelPivot = new THREE.Group();
      frontWheelPivot.position.set(0, wheelR, wheelZ);
      const frontWheel = makeDetailedWheel3D(THREE, mats, wheelR, wheelW, whTag, whMat, darkMetal, tireMat, isNight, wheelGeoCache);
      frontWheelPivot.add(frontWheel);
      const rearWheel = makeDetailedWheel3D(THREE, mats, wheelR, wheelW, whTag, whMat, darkMetal, tireMat, isNight, wheelGeoCache);
      rearWheel.position.set(0, wheelR, -wheelZ);
      g.add(frontWheelPivot, rearWheel);
      wheels.push(frontWheel, rearWheel);
      frontKnuckles.push(frontWheelPivot);
    }

    // Sàn để chân điêu khắc (step-through monocoque floorboard) + gờ chống trượt
    const floorProfile = [
      [-bikeLen * 0.18, deckY - 0.06],
      [bikeLen * 0.22, deckY - 0.05],
      [bikeLen * 0.28, deckY + 0.06],
      [-bikeLen * 0.22, deckY + 0.07],
    ];
    const floorboard = makeExtrudeZShapeToX(THREE, floorProfile, 0.56, 0.025, 0.02, chMat);
    const gripPad = makeBox(THREE, 0.44, 0.025, bikeLen * 0.38, darkMetal, false, false);
    gripPad.position.set(0, deckY + 0.075, 0.03);
    // Chân chống giữa gập dưới gầm
    const centerStand = makeTubeCurve3D(
      THREE,
      [
        [-0.18, deckY - 0.04, -0.08],
        [-0.20, wheelR * 0.45, -0.26],
        [0.20, wheelR * 0.45, -0.26],
        [0.18, deckY - 0.04, -0.08],
      ],
      0.02,
      12,
      6,
      darkMetal
    );
    g.add(floorboard, gripPad, centerStand);

    // Thân sau liền khối bo cong Vespa / Sport
    const rearCowlPts = bdTag === 'cyber'
      ? [
          [-wheelZ - 0.24, deckY + 0.10],
          [-wheelZ + 0.14, deckY + 0.06],
          [-0.08, deckY + 0.04],
          [-0.04, seatY - 0.02],
          [-wheelZ - 0.05, seatY + 0.05],
          [-wheelZ - 0.28, seatY - 0.08],
        ]
      : [
          [-wheelZ - 0.22, deckY + 0.12],
          [-wheelZ + 0.08, deckY + 0.04],
          [-0.06, deckY + 0.03],
          [-0.02, seatY - 0.02],
          [-wheelZ * 0.52, seatY + 0.04],
          [-wheelZ - 0.14, seatY - 0.02],
          [-wheelZ - 0.26, deckY + 0.22],
        ];
    const rearBody = makeExtrudeZShapeToX(THREE, rearCowlPts, 0.54, 0.045, 0.035, bdMat);
    g.add(rearBody);

    // Yên da 2 tầng điêu khắc + đường chỉ khâu tương phản + tay dắt sau bằng crom
    const saddlePts = [
      [-wheelZ - 0.04, seatY - 0.01],
      [0.02, seatY - 0.02],
      [0.04, seatY + 0.08 * htScale],
      [-wheelZ * 0.36, seatY + 0.09 * htScale],
      [-wheelZ * 0.58, seatY + 0.15 * htScale],
      [-wheelZ - 0.02, seatY + 0.13 * htScale],
    ];
    const saddle = makeExtrudeZShapeToX(THREE, saddlePts, 0.42, 0.03, 0.025, leatherMat);
    const saddleStitch = makeBox(THREE, 0.43, 0.025, bikeLen * 0.32, chMat, false, false);
    saddleStitch.position.set(0, seatY + 0.03, seatZ);
    const grabRail = makeTubeCurve3D(
      THREE,
      [
        [-0.18, seatY + 0.04, -wheelZ * 0.72],
        [-0.21, seatY + 0.09, -wheelZ - 0.12],
        [0.0, seatY + 0.10, -wheelZ - 0.18],
        [0.21, seatY + 0.09, -wheelZ - 0.12],
        [0.18, seatY + 0.04, -wheelZ * 0.72],
      ],
      0.026,
      16,
      8,
      chromeMat
    );
    g.add(saddle, saddleStitch, grabRail);

    // Hộp truyền động CVT bên trái + lốc máy sau
    const cvtCover = makeExtrudeZShapeToX(
      THREE,
      [
        [-wheelZ - 0.04, wheelR - 0.04],
        [-wheelZ * 0.36, wheelR - 0.05],
        [-wheelZ * 0.32, wheelR + 0.12],
        [-wheelZ - 0.02, wheelR + 0.11],
      ],
      0.16,
      0.02,
      0.015,
      gunMetal
    );
    cvtCover.position.x = -0.19;
    const cvtCap = makeCyl(THREE, 0.075, 0.075, 0.05, 10, chromeMat, false, false);
    cvtCap.rotation.z = Math.PI / 2;
    cvtCap.position.set(-0.27, wheelR + 0.03, -wheelZ * 0.92);
    g.add(cvtCover, cvtCap);

    // Cặp lò xo giảm xóc xoắn ốc thực tế ở bánh sau
    [-0.19, 0.19].forEach((sx) => {
      const spring = makeHelixSpring3D(THREE, 0.042, 0.28 * htScale, 5.5, 0.013, adMat);
      spring.rotation.x = 0.26;
      spring.position.set(sx, wheelR + 0.16 * htScale, -wheelZ * 0.78);
      const damperRod = makeCyl(THREE, 0.018, 0.018, 0.31 * htScale, 8, chromeMat);
      damperRod.rotation.x = 0.26;
      damperRod.position.copy(spring.position);
      g.add(spring, damperRod);
    });

    // Phuộc trước ống lồng kép + bao cao su giảm chấn + dè chắn bùn cong ôm bánh
    [-0.135, 0.135].forEach((fx) => {
      const upperFork = makeCyl(THREE, 0.032, 0.032, 0.68 * htScale, 8, chromeMat);
      upperFork.rotation.x = -0.28;
      upperFork.position.set(fx, wheelR + 0.26 * htScale, wheelZ - 0.11);
      const lowerSlider = makeCyl(THREE, 0.045, 0.042, 0.30 * htScale, 8, gunMetal);
      lowerSlider.rotation.x = -0.28;
      lowerSlider.position.set(fx, wheelR + 0.08 * htScale, wheelZ - 0.04);
      g.add(upperFork, lowerSlider);
    });
    const fenderArc = makeExtrudeZShapeToX(
      THREE,
      [
        [wheelZ - wheelR * 0.75, wheelR * 1.45],
        [wheelZ - wheelR * 0.2, wheelR * 2.02],
        [wheelZ + wheelR * 0.45, wheelR * 2.04],
        [wheelZ + wheelR * 0.85, wheelR * 1.55],
        [wheelZ + wheelR * 0.75, wheelR * 1.40],
        [wheelZ + wheelR * 0.35, wheelR * 1.88],
        [wheelZ - wheelR * 0.15, wheelR * 1.88],
        [wheelZ - wheelR * 0.62, wheelR * 1.38],
      ],
      0.26,
      0.018,
      0.015,
      bdMat
    );
    g.add(fenderArc);

    // Yếm trước bo cong khí động học + cà vạt crom mũi xe + dải LED định vị DRL
    const shieldPts = bdTag === 'cyber'
      ? [
          [wheelZ * 0.46, deckY + 0.05],
          [wheelZ * 0.72, deckY + 0.06],
          [wheelZ * 0.96, deckY + 0.40 * htScale],
          [wheelZ * 0.66, deckY + 0.68 * htScale],
          [wheelZ * 0.42, deckY + 0.62 * htScale],
        ]
      : [
          [wheelZ * 0.46, deckY + 0.04],
          [wheelZ * 0.76, deckY + 0.10],
          [wheelZ * 0.94, deckY + 0.36 * htScale],
          [wheelZ * 0.70, deckY + 0.66 * htScale],
          [wheelZ * 0.48, deckY + 0.64 * htScale],
        ];
    const legShield = makeExtrudeZShapeToX(THREE, shieldPts, 0.54, 0.04, 0.03, bdMat);
    const hornTie = makeBox(THREE, 0.11, 0.40 * htScale, 0.06, chromeMat);
    hornTie.rotation.x = -0.32;
    hornTie.position.set(0, deckY + 0.38 * htScale, wheelZ * 0.84);
    g.add(legShield, hornTie);

    // Đầu đèn bo tròn / góc cạnh + tay lái cong TubeGeometry (gắn vào steerAssemblyPivot để xoay mượt khi rẽ)
    const steerY = deckY + 0.68 * htScale;
    const steerZ = wheelZ * 0.56;
    const handlebarPivot = new THREE.Group();
    handlebarPivot.position.set(0, 0, steerZ);
    const handlebarInner = new THREE.Group();
    handlebarInner.position.set(0, 0, -steerZ);
    handlebarPivot.add(handlebarInner);
    g.add(handlebarPivot);

    const cowlPts = [
      [steerZ - 0.09, steerY - 0.08],
      [steerZ + 0.14, steerY - 0.07],
      [steerZ + 0.18, steerY + 0.06],
      [steerZ - 0.04, steerY + 0.11],
      [steerZ - 0.13, steerY + 0.04],
    ];
    const cowl = makeExtrudeZShapeToX(THREE, cowlPts, 0.38, 0.03, 0.025, bdMat);
    const bezel = makeCyl(THREE, 0.115, 0.125, 0.06, 14, chromeMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(0, steerY - 0.01, steerZ + 0.17);
    const headlight = makeSphere(THREE, 0.098, 12, 10, headMat, false, false);
    headlight.scale.set(1.1, 0.95, 0.55);
    headlight.position.set(0, steerY - 0.01, steerZ + 0.20);
    const dashPod = makeBox(THREE, 0.20, 0.04, 0.12, mats.get('#0EA5E9', { emissive: '#0284C7', emissiveIntensity: 0.75 }), false, false);
    dashPod.rotation.x = 0.45;
    dashPod.position.set(0, steerY + 0.10, steerZ + 0.02);

    const handlebar = makeTubeCurve3D(
      THREE,
      [
        [-0.44, steerY + 0.01, steerZ - 0.08],
        [-0.22, steerY + 0.04, steerZ + 0.02],
        [0, steerY + 0.04, steerZ + 0.03],
        [0.22, steerY + 0.04, steerZ + 0.02],
        [0.44, steerY + 0.01, steerZ - 0.08],
      ],
      0.025,
      18,
      8,
      chromeMat
    );
    handlebarInner.add(cowl, bezel, headlight, dashPod, handlebar);

    [-1, 1].forEach((side) => {
      const gx = side * 0.36;
      const grip = makeCyl(THREE, 0.04, 0.04, 0.18, 10, darkMetal);
      grip.rotation.z = Math.PI / 2;
      grip.rotation.y = side * 0.35;
      grip.position.set(gx, steerY + 0.018, steerZ - 0.04);
      const lever = makeBox(THREE, 0.14, 0.018, 0.03, chromeMat, false, false);
      lever.rotation.y = side * 0.42;
      lever.position.set(side * 0.34, steerY + 0.015, steerZ + 0.02);
      const stalk = makeTubeCurve3D(
        THREE,
        [
          [side * 0.22, steerY + 0.05, steerZ + 0.02],
          [side * 0.28, steerY + 0.16, steerZ + 0.02],
          [side * 0.35, steerY + 0.23, steerZ],
        ],
        0.014,
        8,
        6,
        chromeMat
      );
      const mirror = makeBox(THREE, 0.13, 0.075, 0.04, darkMetal);
      mirror.position.set(side * 0.38, steerY + 0.23, steerZ);
      handlebarInner.add(grip, lever, stalk, mirror);
    });

    // Biến thể vỏ đầu / đuôi cho Scooter theo bodyId
    if (bdTag === 'hatch') {
      const windscreen = makeBox(THREE, 0.42, 0.36 * htScale, 0.04, glassMat);
      windscreen.rotation.x = -0.25;
      windscreen.position.set(0, steerY + 0.24 * htScale, steerZ + 0.12);
      const topBox = makeBox(THREE, 0.44, 0.28 * htScale, 0.38, bdMat);
      topBox.position.set(0, seatY + 0.18 * htScale, -wheelZ - 0.12);
      const boxLatch = makeBox(THREE, 0.36, 0.06, 0.04, tailMat, false, false);
      boxLatch.position.set(0, seatY + 0.18 * htScale, -wheelZ - 0.32);
      g.add(windscreen, topBox, boxLatch);
    } else if (bdTag === 'sport') {
      const sportVisor = makeBox(THREE, 0.34, 0.22 * htScale, 0.04, darkMetal);
      sportVisor.rotation.x = -0.52;
      sportVisor.position.set(0, steerY + 0.16 * htScale, steerZ + 0.11);
      const soloCowl = makeExtrudeZShapeToX(
        THREE,
        [
          [-wheelZ * 0.96, seatY + 0.10],
          [-wheelZ * 0.45, seatY + 0.11],
          [-wheelZ * 0.62, seatY + 0.24],
          [-wheelZ * 0.94, seatY + 0.20],
        ],
        0.38,
        0.025,
        0.02,
        bdMat
      );
      g.add(sportVisor, soloCowl);
    } else if (bdTag === 'pickup') {
      const cargoCrate = makeBox(THREE, 0.54, 0.34 * htScale, 0.48, chMat);
      cargoCrate.position.set(0, seatY + 0.20 * htScale, -wheelZ - 0.08);
      const crateLid = makeBox(THREE, 0.57, 0.06, 0.51, bdMat);
      crateLid.position.set(0, seatY + 0.38 * htScale, -wheelZ - 0.08);
      g.add(cargoCrate, crateLid);
    } else if (bdTag === 'cyber') {
      const cyberVisor = makeBox(
        THREE,
        0.40,
        0.16 * htScale,
        0.05,
        mats.get('#22D3EE', { emissive: '#06B6D4', emissiveIntensity: isNight ? 1.5 : 0.6 }),
        false,
        false
      );
      cyberVisor.rotation.x = -0.45;
      cyberVisor.position.set(0, steerY + 0.15 * htScale, steerZ + 0.12);
      const cyberFin = makeExtrudeZShapeToX(
        THREE,
        [
          [-wheelZ * 0.95, seatY + 0.12],
          [-wheelZ * 0.52, seatY + 0.12],
          [-wheelZ * 0.98, seatY + 0.34],
        ],
        0.08,
        0.01,
        0.01,
        mats.get('#06B6D4', { emissive: '#0891B2', emissiveIntensity: 0.7 })
      );
      g.add(cyberVisor, cyberFin);
    }

    const taillight = makeBox(THREE, 0.24, 0.09, 0.06, tailMat, false, false);
    taillight.position.set(0, deckY + 0.24 * htScale, -wheelZ - 0.26);
    g.add(taillight);

    if (isNight) {
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.66, 3.6, 8, 1, true), beamMat);
      cone.rotation.x = -Math.PI / 2;
      cone.scale.set(1, 1, 0.25);
      cone.position.set(0, Math.max(0.24, steerY - 0.18), wheelZ + 1.85);
      g.add(cone);
    }

    // Cổ ống xả uốn cong + lon pô vát chéo có ốp chống bỏng (Engine)
    const makeScooterExhaust = (sideX) => {
      const hdr = makeTubeCurve3D(
        THREE,
        [
          [sideX * 0.45, deckY, -0.05],
          [sideX * 0.92, wheelR * 0.65, -wheelZ * 0.28],
          [sideX * 1.0, wheelR * 0.85, -wheelZ * 0.56],
        ],
        0.03,
        10,
        6,
        chromeMat
      );
      const can = makeCyl(THREE, 0.068, 0.058, 0.52, 10, engMat);
      can.rotation.x = Math.PI / 2 - 0.16;
      can.position.set(sideX, wheelR * 0.98, -wheelZ * 0.82);
      const shield = makeBox(THREE, 0.04, 0.08, 0.36, darkMetal, false, false);
      shield.rotation.x = -0.16;
      shield.position.set(sideX * 1.15, wheelR * 0.99, -wheelZ * 0.80);
      g.add(hdr, can, shield);
    };
    makeScooterExhaust(0.24);
    if (engTag === 'turbo' || engTag === 'hyper') {
      makeScooterExhaust(-0.24);
    }
    if (engTag === 'hyper') {
      const cylHead = makeBox(THREE, 0.36, 0.18, 0.32, engMat);
      cylHead.position.set(0, deckY + 0.12, -0.1);
      g.add(cylHead);
    }

    let lightbarL = null;
    let lightbarR = null;
    if (hasAd) {
      if (adTag === 'bumper') {
        const crashBar = makeTubeCurve3D(
          THREE,
          [
            [-0.27, deckY + 0.18 * htScale, wheelZ * 0.48],
            [-0.30, deckY + 0.22 * htScale, wheelZ + 0.12],
            [0, deckY + 0.24 * htScale, wheelZ + 0.19],
            [0.30, deckY + 0.22 * htScale, wheelZ + 0.12],
            [0.27, deckY + 0.18 * htScale, wheelZ * 0.48],
          ],
          0.028,
          16,
          8,
          adMat
        );
        g.add(crashBar);
      } else if (adTag === 'spoiler') {
        const wing = makeBox(THREE, 0.68, 0.05, 0.19, adMat);
        wing.rotation.x = 0.15;
        wing.position.set(0, seatY + 0.16, -wheelZ - 0.16);
        [-0.22, 0.22].forEach((sx) => {
          const pylon = makeBox(THREE, 0.04, 0.14, 0.12, darkMetal);
          pylon.position.set(sx, seatY + 0.09, -wheelZ - 0.14);
          g.add(pylon);
        });
        g.add(wing);
      } else if (adTag === 'lightbar') {
        const pod = makeBox(THREE, 0.44, 0.05, 0.16, darkMetal);
        pod.position.set(0, seatY + 0.14, -wheelZ - 0.06);
        lightbarL = makeBox(THREE, 0.18, 0.12, 0.14, mats.get('#EF4444', { emissive: '#EF4444', emissiveIntensity: 1.5 }), false, false);
        lightbarL.position.set(-0.11, seatY + 0.22, -wheelZ - 0.06);
        lightbarR = makeBox(THREE, 0.18, 0.12, 0.14, mats.get('#3B82F6', { emissive: '#3B82F6', emissiveIntensity: 1.5 }), false, false);
        lightbarR.position.set(0.11, seatY + 0.22, -wheelZ - 0.06);
        g.add(pod, lightbarL, lightbarR);
      } else if (adTag === 'rocket') {
        [-0.19, 0.19].forEach((rx) => {
          const nozzle = makeLatheProfile3D(
            THREE,
            [
              [0.09, 0.24],
              [0.10, 0.06],
              [0.05, -0.04],
              [0.11, -0.22],
            ],
            14,
            adMat
          );
          nozzle.rotation.x = Math.PI / 2;
          nozzle.position.set(rx, deckY + 0.28, -wheelZ - 0.24);
          const flame = makeCone(THREE, 0.08, 0.30, 8, mats.get('#F97316', { emissive: '#FB923C', emissiveIntensity: 2.2 }), false, false);
          flame.rotation.x = -Math.PI / 2;
          flame.position.set(rx, deckY + 0.28, -wheelZ - 0.56);
          g.add(nozzle, flame);
        });
      }
    }

    g.userData = {
      wheels,
      frontKnuckles,
      handlebarPivot,
      isScooter: true,
      poseStyle: 'scooter',
      seatY: seatY - 0.28,
      seatZ,
      cockpitEyePos: { x: 0, y: seatY + 1.02, z: seatZ + 0.24 },
      roofTopY: steerY + 0.35,
      lightbarL,
      lightbarR,
    };
    return g;
  }

  // ==================== BRANCH B: 4-WHEEL DIFFERENTIATED CARS ====================
  const isOffroad = chTag === 'offroad';
  const isSuper = chTag === 'super';
  const isSedan = chTag === 'sedan';
  const isMini = chTag === 'mini';

  const wheelR = Math.max(0.24, Math.min(0.74, (wh?.wheelRadius || 0.34) * whScale));
  const wheelW = (whTag === 'monster' ? 0.34 : 0.24) * Math.min(1.3, 0.8 + whScale * 0.25);
  const rideLift = (isOffroad ? 0.34 : isSuper ? 0.09 : isSedan ? 0.17 : 0.19) * htScale;
  const hullLen = (isMini ? 2.42 : isSedan ? 2.94 : isSuper ? 3.04 : 2.82) * lenScale;
  const hullW = isSuper ? 1.62 : isOffroad ? 1.58 : isMini ? 1.40 : 1.50;
  const hullH = (isSuper ? 0.38 : isMini ? 0.54 : 0.48) * htScale;
  const hullBaseY = wheelR * 0.82 + rideLift;
  const deckTopY = hullBaseY + hullH;
  const hullCenterY = hullBaseY + hullH * 0.5;
  const frontZ = hullLen * 0.5;
  const rearZ = -hullLen * 0.5;

  addGroundShadow(hullW * 1.45, hullLen * 1.25);

  // Sát-xi gầm dưới + cản trước/sau đúc riêng
  const underFrame = makeBox(THREE, hullW * 0.88, 0.11 * htScale, hullLen * 0.94, chMat);
  underFrame.position.y = hullBaseY + 0.03;
  const frontBumper = makeBox(THREE, hullW * 1.03, 0.13 * htScale, 0.14, chMat);
  frontBumper.position.set(0, hullBaseY + 0.10 * htScale, frontZ + 0.03);
  const rearBumper = frontBumper.clone();
  rearBumper.position.z = rearZ - 0.03;
  g.add(underFrame, frontBumper, rearBumper);

  // Thân xe điêu khắc ExtrudeGeometry — khoét khoang lái chìm rõ ràng cho siêu xe thấp & mui trần!
  const hasOpenCockpit = isSuper || bdTag === 'open';
  const cabinRearZ = -hullLen * 0.21;
  const cabinFrontZ = hullLen * 0.19;
  const seatZ = bdTag === 'pickup' ? hullLen * 0.06 : -hullLen * 0.06;
  const tubFloorY = hullBaseY + 0.12 * htScale;

  if (hasBd) {
    if (hasOpenCockpit) {
      // 1) Mũi xe trước khoang lái (từ cabinFrontZ -> frontZ)
      const nosePts = isSuper
        ? [
            [cabinFrontZ, hullBaseY + 0.02],
            [frontZ * 0.86, hullBaseY + 0.02],
            [frontZ * 1.03, hullBaseY + 0.13 * htScale],
            [frontZ * 0.88, hullBaseY + hullH * 0.72],
            [frontZ * 0.38, deckTopY],
            [cabinFrontZ, deckTopY + 0.02],
          ]
        : [
            [cabinFrontZ, hullBaseY + 0.04],
            [frontZ * 0.90, hullBaseY + 0.04],
            [frontZ * 1.02, hullBaseY + hullH * 0.55],
            [frontZ * 0.90, deckTopY * 0.96],
            [cabinFrontZ, deckTopY],
          ];
      const noseHull = makeExtrudeZShapeToX(THREE, nosePts, hullW, 0.035, 0.025, bdMat);

      // 2) Đuôi xe / nắp máy sau khoang lái (từ rearZ -> cabinRearZ)
      const tailPts = isSuper
        ? [
            [rearZ, hullBaseY + 0.04],
            [cabinRearZ, hullBaseY + 0.04],
            [cabinRearZ, deckTopY + 0.08 * htScale],
            [rearZ * 0.96, deckTopY + 0.04 * htScale],
            [rearZ * 1.02, hullBaseY + hullH * 0.65],
          ]
        : [
            [rearZ * 0.96, hullBaseY + 0.05],
            [cabinRearZ, hullBaseY + 0.05],
            [cabinRearZ, deckTopY + 0.04],
            [rearZ * 0.98, deckTopY * 0.97],
            [rearZ * 1.02, hullBaseY + hullH * 0.5],
          ];
      const tailHull = makeExtrudeZShapeToX(THREE, tailPts, hullW, 0.035, 0.025, bdMat);

      // 3) Sàn khoang lái hạ thấp + 2 thành cửa hông nhô cao bao quanh người lái!
      const floorPan = makeBox(THREE, hullW * 0.94, 0.11 * htScale, cabinFrontZ - cabinRearZ + 0.08, darkMetal);
      floorPan.position.set(0, hullBaseY + 0.06 * htScale, (cabinFrontZ + cabinRearZ) * 0.5);
      const sillH = hullH + 0.12 * htScale;
      const sideSillL = makeBox(THREE, 0.21, sillH, cabinFrontZ - cabinRearZ + 0.08, bdMat);
      sideSillL.position.set(-hullW * 0.5 + 0.10, hullBaseY + sillH * 0.5, (cabinFrontZ + cabinRearZ) * 0.5);
      const sideSillR = sideSillL.clone();
      sideSillR.position.x = hullW * 0.5 - 0.10;
      g.add(noseHull, tailHull, floorPan, sideSillL, sideSillR);
    } else {
      let hullProfileZY;
      if (isMini) {
        hullProfileZY = [
          [rearZ * 0.92, hullBaseY + 0.04],
          [frontZ * 0.88, hullBaseY + 0.04],
          [frontZ * 1.02, hullBaseY + hullH * 0.44],
          [frontZ * 0.92, hullBaseY + hullH * 0.88],
          [frontZ * 0.46, deckTopY],
          [rearZ * 0.64, deckTopY],
          [rearZ * 0.98, hullBaseY + hullH * 0.76],
        ];
      } else if (isSedan) {
        hullProfileZY = [
          [rearZ * 0.96, hullBaseY + 0.05],
          [frontZ * 0.94, hullBaseY + 0.04],
          [frontZ * 1.02, hullBaseY + hullH * 0.56],
          [frontZ * 0.92, hullBaseY + hullH * 0.88],
          [frontZ * 0.36, deckTopY],
          [rearZ * 0.68, deckTopY],
          [rearZ * 0.98, hullBaseY + hullH * 0.88],
          [rearZ * 1.02, hullBaseY + hullH * 0.45],
        ];
      } else {
        hullProfileZY = [
          [rearZ * 0.96, hullBaseY + 0.06],
          [frontZ * 0.92, hullBaseY + 0.06],
          [frontZ * 1.01, hullBaseY + hullH * 0.45],
          [frontZ * 0.95, deckTopY - 0.02],
          [rearZ * 0.96, deckTopY],
          [rearZ * 1.01, hullBaseY + hullH * 0.6],
        ];
      }
      const mainHull = makeExtrudeZShapeToX(THREE, hullProfileZY, hullW, 0.04, 0.03, bdMat);
      g.add(mainHull);
    }

    // Nẹp hông thân xe theo màu Khung + Lưới tản nhiệt nan dọc/ngang
    const beltStrip = makeBox(THREE, hullW + 0.035, Math.max(0.065, 0.09 * htScale), hullLen * 0.86, chMat);
    beltStrip.position.y = hullCenterY - hullH * 0.05;
    const grilleW = hullW * (isSuper ? 0.58 : isMini ? 0.44 : 0.52);
    const grille = makeBox(THREE, grilleW, hullH * 0.42, 0.06, darkMetal);
    grille.position.set(0, hullCenterY - hullH * 0.08, frontZ + 0.01);
    g.add(beltStrip, grille);
    for (let gi = -1.5; gi <= 1.5; gi += 1) {
      const slat = makeBox(THREE, grilleW * 0.88, 0.022, 0.075, chromeMat, false, false);
      slat.position.set(0, hullCenterY - hullH * 0.08 + gi * 0.048 * htScale, frontZ + 0.015);
      g.add(slat);
    }
  }

  // Phụ kiện đặc trưng riêng theo từng khung xe
  if (hasCh && isSuper) {
    const splitter = makeBox(THREE, hullW * 1.09, 0.045, 0.30, darkMetal);
    splitter.position.set(0, hullBaseY + 0.02, frontZ + 0.08);
    g.add(splitter);
    [-hullW * 0.51, hullW * 0.51].forEach((sx) => {
      const skirt = makeBox(THREE, 0.11, 0.06, hullLen * 0.58, chMat);
      skirt.position.set(sx, hullBaseY + 0.04, 0);
      const canard = makeBox(THREE, 0.12, 0.03, 0.22, adMat);
      canard.rotation.x = 0.22;
      canard.position.set(sx, hullBaseY + 0.16 * htScale, frontZ * 0.84);
      g.add(skirt, canard);
    });
    for (let fi = -1.5; fi <= 1.5; fi += 1) {
      const fin = makeBox(THREE, 0.04, 0.16 * htScale, 0.18, darkMetal);
      fin.position.set(fi * (hullW * 0.18), hullBaseY + 0.08, rearZ - 0.04);
      g.add(fin);
    }
  } else if (hasCh && isOffroad) {
    const skidPlate = makeBox(THREE, hullW * 0.64, 0.06, 0.24, chromeMat);
    skidPlate.rotation.x = -0.35;
    skidPlate.position.set(0, hullBaseY + 0.04, frontZ + 0.04);
    g.add(skidPlate);
    [-hullW * 0.53, hullW * 0.53].forEach((rx) => {
      const slider = makeTubeCurve3D(
        THREE,
        [
          [rx * 0.9, hullBaseY + 0.04, -hullLen * 0.24],
          [rx * 1.04, hullBaseY + 0.02, -hullLen * 0.20],
          [rx * 1.04, hullBaseY + 0.02, hullLen * 0.20],
          [rx * 0.9, hullBaseY + 0.04, hullLen * 0.24],
        ],
        0.032,
        14,
        6,
        chMat
      );
      g.add(slider);
    });
    if (bdTag !== 'pickup' && hasWh) {
      const spare = makeDetailedWheel3D(THREE, mats, wheelR * 0.68, 0.22, whTag, whMat, darkMetal, tireMat, isNight, wheelGeoCache);
      spare.rotation.y = Math.PI / 2;
      spare.position.set(0, deckTopY - 0.04, rearZ - 0.13);
      g.add(spare);
    }
  }

  // 4 Bánh xe chi tiết (dùng chung geometry) + Vòm vè ôm bánh (1 ExtrudeGeometry dùng chung) + Phuộc lò xo xoắn
  const wheels = [];
  const frontKnuckles = [];
  const wheelX = hullW * (isOffroad ? 0.555 : 0.515);
  const wheelZ = hullLen * (isMini ? 0.32 : 0.33);
  let sharedArchGeo = null;
  if (hasBd) {
    const archPts = [
      [-wheelR * 1.08, wheelR * 1.25],
      [-wheelR * 0.62, wheelR * 1.88 + rideLift * 0.38],
      [wheelR * 0.62, wheelR * 1.88 + rideLift * 0.38],
      [wheelR * 1.08, wheelR * 1.25],
      [wheelR * 0.84, wheelR * 1.18],
      [wheelR * 0.50, wheelR * 1.71 + rideLift * 0.36],
      [-wheelR * 0.50, wheelR * 1.71 + rideLift * 0.36],
      [-wheelR * 0.84, wheelR * 1.18],
    ];
    const tmpArch = makeExtrudeZShapeToX(THREE, archPts, 0.20, 0.012, 0.01, isOffroad ? chMat : bdMat, false, false);
    sharedArchGeo = tmpArch.geometry;
  }
  const archMat = isOffroad ? chMat : bdMat;
  [-wheelZ, wheelZ].forEach((wz) => {
    [-wheelX, wheelX].forEach((wx) => {
      if (hasWh) {
        const knuckle = new THREE.Group();
        knuckle.position.set(wx, wheelR, wz);
        const wg = makeDetailedWheel3D(THREE, mats, wheelR, wheelW, whTag, whMat, darkMetal, tireMat, isNight, wheelGeoCache);
        knuckle.add(wg);
        g.add(knuckle);
        wheels.push(wg);
        if (wz > 0) frontKnuckles.push(knuckle);
      }

      if (hasBd && sharedArchGeo) {
        const archMesh = new THREE.Mesh(sharedArchGeo, archMat);
        archMesh.position.set(wx * 0.94, 0, wz);
        archMesh.castShadow = false;
        archMesh.receiveShadow = false;
        g.add(archMesh);
      }

      if (hasCh && isOffroad) {
        const coil = makeHelixSpring3D(THREE, 0.055, rideLift + 0.24, 5, 0.016, mats.get('#F59E0B', { roughness: 0.28, metalness: 0.3 }));
        coil.position.set(wx * 0.74, wheelR + rideLift * 0.45, wz);
        const shockCore = makeCyl(THREE, 0.025, 0.025, rideLift + 0.28, 6, chromeMat, false, false);
        shockCore.position.copy(coil.position);
        g.add(coil, shockCore);
      }
    });
  });

  // Đèn pha & Đèn hậu
  if (hasBd) {
    if (bdTag === 'cyber') {
      const frontBar = makeBox(THREE, hullW * 0.90, 0.09 * htScale, 0.08, headMat, false, false);
      frontBar.position.set(0, hullCenterY + 0.06, frontZ + 0.03);
      const rearBar = makeBox(THREE, hullW * 0.90, 0.09 * htScale, 0.08, tailMat, false, false);
      rearBar.position.set(0, hullCenterY + 0.06, rearZ - 0.03);
      g.add(frontBar, rearBar);
    } else {
      [-hullW * 0.36, hullW * 0.36].forEach((lx) => {
        const hl = isMini
          ? makeSphere(THREE, 0.115, 10, 8, headMat, false, false)
          : makeBox(THREE, 0.26, 0.14 * htScale, 0.08, headMat, false, false);
        hl.position.set(lx, hullCenterY + 0.05, frontZ + 0.02);
        if (isMini) hl.scale.set(1, 1, 0.55);
        const tl = makeBox(THREE, 0.26, 0.14 * htScale, 0.08, tailMat, false, false);
        tl.position.set(lx, hullCenterY + 0.05, rearZ - 0.02);
        g.add(hl, tl);
      });
    }

    if (isNight && !unownedSlots.body) {
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      [-hullW * 0.32, hullW * 0.32].forEach((bx) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.64, 3.7, 8, 1, true), beamMat);
        cone.rotation.x = -Math.PI / 2;
        cone.scale.set(1, 1, 0.25);
        cone.position.set(bx, Math.max(0.22, hullCenterY - 0.15), frontZ + 1.85);
        g.add(cone);
      });
    }
  }

  // Cabin điêu khắc + Nội thất khoét sâu 2 ghế ôm người (Visible Bucket Seats + Center Console + Vô lăng)
  const cabH = (isSuper ? 0.58 : isMini ? 0.78 : 0.72) * htScale;
  let roofTopY = deckTopY + 0.45;
  let finalSeatZ = seatZ;

  const poseStyle = bdTag === 'open'
    ? 'open'
    : chTag === 'super' || bdTag === 'sport' || bdTag === 'cyber'
      ? 'sport'
      : chTag === 'offroad' || bdTag === 'pickup'
        ? 'truck'
        : 'sedan';
  // Recessed driver seating height so Chibi pelvis & legs rest INSIDE the cockpit & bucket seat!
  const seatY = hasOpenCockpit
    ? tubFloorY - 0.28
    : poseStyle === 'truck'
      ? deckTopY - 0.28
      : poseStyle === 'sport'
        ? deckTopY - 0.40
        : deckTopY - 0.36;

  let steerWheelInner = null;
  if (hasBd) {
    const interiorBaseY = hasOpenCockpit ? tubFloorY : deckTopY;
    const centerConsole = makeBox(THREE, 0.16, 0.22 * htScale, hullLen * 0.36, gunMetal);
    centerConsole.position.set(0, interiorBaseY + 0.11 * htScale, seatZ + 0.08);
    const gearStick = makeCyl(THREE, 0.02, 0.028, 0.16, 8, chromeMat);
    gearStick.position.set(0, interiorBaseY + 0.25 * htScale, seatZ + 0.12);
    g.add(centerConsole, gearStick);

    // Sculpted Two-Tone Bucket Seats (Base cushion + Backrest + Side Bolsters + Racing Headrest)
    const seatSpacing = hullW >= 1.5 ? 0.30 : 0.25;
    [-seatSpacing, seatSpacing].forEach((sx, sIdx) => {
      const seatBase = makeBox(THREE, 0.34, 0.09 * htScale, 0.36, leatherMat);
      seatBase.position.set(sx, interiorBaseY + 0.055 * htScale, seatZ + 0.04);
      const seatTrim = makeBox(THREE, 0.35, 0.04, 0.34, chMat);
      seatTrim.position.set(sx, interiorBaseY + 0.095 * htScale, seatZ + 0.04);
      const seatBack = makeBox(THREE, 0.32, 0.42 * htScale, 0.10, leatherMat);
      seatBack.rotation.x = 0.26;
      seatBack.position.set(sx, interiorBaseY + 0.26 * htScale, seatZ - 0.15);
      // Raised side bolsters on driver/passenger bucket seats
      [-0.145, 0.145].forEach((bx) => {
        const bolster = makeBox(THREE, 0.06, 0.34 * htScale, 0.14, chMat);
        bolster.rotation.x = 0.24;
        bolster.position.set(sx + bx, interiorBaseY + 0.22 * htScale, seatZ - 0.11);
        g.add(bolster);
      });
      const seatHead = makeBox(THREE, 0.21, 0.15 * htScale, 0.09, sIdx === 0 ? adMat : chMat);
      seatHead.position.set(sx, interiorBaseY + 0.50 * htScale, seatZ - 0.22);
      g.add(seatBase, seatTrim, seatBack, seatHead);
    });

    const dashY = interiorBaseY + 0.25 * htScale;
    const dash = makeBox(THREE, hullW * 0.78, 0.18 * htScale, 0.24, darkMetal);
    dash.position.set(0, dashY, seatZ + 0.34);
    const steerWheelCol = new THREE.Group();
    steerWheelCol.position.set(0, dashY + 0.16 * htScale, seatZ + 0.22);
    steerWheelCol.rotation.x = Math.PI / 3;
    steerWheelInner = new THREE.Group();
    const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.024, 6, 16), darkMetal);
    const steerHub = makeCyl(THREE, 0.038, 0.038, 0.03, 8, chromeMat);
    steerHub.rotation.x = Math.PI / 2;
    const steerSpokeH = makeBox(THREE, 0.26, 0.022, 0.018, chromeMat, false, false);
    const steerSpokeV = makeBox(THREE, 0.022, 0.13, 0.018, chromeMat, false, false);
    steerSpokeV.position.y = -0.065;
    steerWheelInner.add(steerWheel, steerHub, steerSpokeH, steerSpokeV);
    steerWheelCol.add(steerWheelInner);
    g.add(dash, steerWheelCol);

    if (bdTag === 'open') {
      const windshield = makeBox(THREE, hullW * 0.86, 0.48 * htScale, 0.05, glassMat);
      windshield.position.set(0, deckTopY + 0.23 * htScale, cabinFrontZ - 0.02);
      windshield.rotation.x = -0.48;
      const wFrame = makeTubeCurve3D(
        THREE,
        [
          [-hullW * 0.43, deckTopY + 0.02, cabinFrontZ + 0.08],
          [-hullW * 0.41, deckTopY + 0.44 * htScale, cabinFrontZ - 0.10],
          [hullW * 0.41, deckTopY + 0.44 * htScale, cabinFrontZ - 0.10],
          [hullW * 0.43, deckTopY + 0.02, cabinFrontZ + 0.08],
        ],
        0.03,
        14,
        6,
        chromeMat
      );
      [-seatSpacing, seatSpacing].forEach((rx) => {
        const hoop = makeTubeCurve3D(
          THREE,
          [
            [rx - 0.12, deckTopY + 0.02, cabinRearZ - 0.06],
            [rx, deckTopY + 0.44 * htScale, cabinRearZ - 0.06],
            [rx + 0.12, deckTopY + 0.02, cabinRearZ - 0.06],
          ],
          0.028,
          12,
          6,
          chromeMat
        );
        g.add(hoop);
      });
      g.add(windshield, wFrame);
      roofTopY = deckTopY + 0.56 * htScale;
    } else if (bdTag === 'pickup') {
    const cabPts = [
      [-hullLen * 0.08, deckTopY - 0.02],
      [hullLen * 0.28, deckTopY - 0.02],
      [hullLen * 0.18, deckTopY + cabH],
      [-hullLen * 0.08, deckTopY + cabH],
    ];
    const cabShell = makeExtrudeZShapeToX(THREE, cabPts, hullW * 0.86, 0.03, 0.025, bdMat);
    const cabGlass = makeBox(THREE, hullW * 0.89, cabH * 0.56, hullLen * 0.28, glassMat);
    cabGlass.position.set(0, deckTopY + cabH * 0.52, hullLen * 0.10);
    const bedWallL = makeBox(THREE, 0.11, 0.36 * htScale, hullLen * 0.43, bdMat);
    bedWallL.position.set(-hullW * 0.43, deckTopY + 0.18 * htScale, -hullLen * 0.27);
    const bedWallR = bedWallL.clone();
    bedWallR.position.x = hullW * 0.43;
    const bedTail = makeBox(THREE, hullW * 0.88, 0.36 * htScale, 0.11, chMat);
    bedTail.position.set(0, deckTopY + 0.18 * htScale, rearZ + 0.04);
    const rollBar = makeTubeCurve3D(
      THREE,
      [
        [-hullW * 0.40, deckTopY + 0.30 * htScale, -hullLen * 0.30],
        [-hullW * 0.38, deckTopY + cabH * 0.92, -hullLen * 0.13],
        [hullW * 0.38, deckTopY + cabH * 0.92, -hullLen * 0.13],
        [hullW * 0.40, deckTopY + 0.30 * htScale, -hullLen * 0.30],
      ],
      0.036,
      16,
      8,
      chMat
    );
    [-0.22, 0.22].forEach((px) => {
      const pod = makeCyl(THREE, 0.075, 0.075, 0.08, 10, headMat, false, false);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(px, deckTopY + cabH * 0.98, -hullLen * 0.11);
      g.add(pod);
    });
    g.add(cabShell, cabGlass, bedWallL, bedWallR, bedTail, rollBar);
    roofTopY = deckTopY + cabH;
    finalSeatZ = hullLen * 0.06;
  } else if (bdTag === 'cyber') {
    const cyberPts = [
      [-hullLen * 0.42, deckTopY - 0.02],
      [hullLen * 0.38, deckTopY - 0.02],
      [-hullLen * 0.04, deckTopY + cabH * 0.92],
      [-hullLen * 0.34, deckTopY + cabH * 0.72],
    ];
    const cyberShell = makeExtrudeZShapeToX(THREE, cyberPts, hullW * 0.86, 0.02, 0.02, bdMat);
    const cyberGlass = makeExtrudeZShapeToX(
      THREE,
      [
        [-hullLen * 0.32, deckTopY + cabH * 0.16],
        [hullLen * 0.28, deckTopY + cabH * 0.10],
        [-hullLen * 0.04, deckTopY + cabH * 0.76],
        [-hullLen * 0.28, deckTopY + cabH * 0.58],
      ],
      hullW * 0.89,
      0.01,
      0.01,
      mats.get('#22D3EE', {
        emissive: '#0891B2',
        emissiveIntensity: isNight ? 1.15 : 0.45,
        transparent: true,
        opacity: 0.62,
      })
    );
    g.add(cyberShell, cyberGlass);
    roofTopY = deckTopY + cabH * 0.92;
  } else if (bdTag === 'sport') {
    const sportPts = [
      [-hullLen * 0.44, deckTopY - 0.02],
      [hullLen * 0.30, deckTopY - 0.02],
      [hullLen * 0.10, deckTopY + cabH * 0.86],
      [-hullLen * 0.16, deckTopY + cabH * 0.86],
    ];
    const sportRoof = makeExtrudeZShapeToX(THREE, sportPts, hullW * 0.82, 0.035, 0.03, bdMat);
    const sportGlass = makeExtrudeZShapeToX(
      THREE,
      [
        [-hullLen * 0.34, deckTopY + cabH * 0.14],
        [hullLen * 0.26, deckTopY + cabH * 0.10],
        [hullLen * 0.09, deckTopY + cabH * 0.72],
        [-hullLen * 0.14, deckTopY + cabH * 0.72],
      ],
      hullW * 0.85,
      0.01,
      0.01,
      glassMat
    );
    [-hullW * 0.505, hullW * 0.505].forEach((ix) => {
      const scoop = makeBox(THREE, 0.09, hullH * 0.44, hullLen * 0.26, chMat);
      scoop.position.set(ix, hullCenterY + 0.04, -hullLen * 0.12);
      g.add(scoop);
    });
    g.add(sportRoof, sportGlass);
    roofTopY = deckTopY + cabH * 0.86;
  } else {
    const cabBackZ = isSedan ? -hullLen * 0.34 : -hullLen * 0.41;
    const cabFrontZ = isSedan ? hullLen * 0.22 : hullLen * 0.27;
    const hatchPts = [
      [cabBackZ, deckTopY - 0.02],
      [cabFrontZ, deckTopY - 0.02],
      [cabFrontZ - hullLen * 0.12, deckTopY + cabH],
      [cabBackZ + hullLen * 0.10, deckTopY + cabH],
    ];
    const cab = makeExtrudeZShapeToX(THREE, hatchPts, hullW * 0.86, 0.035, 0.03, bdMat);
    const glassWrap = makeExtrudeZShapeToX(
      THREE,
      [
        [cabBackZ + 0.06, deckTopY + cabH * 0.16],
        [cabFrontZ - 0.04, deckTopY + cabH * 0.14],
        [cabFrontZ - hullLen * 0.12, deckTopY + cabH * 0.82],
        [cabBackZ + hullLen * 0.10, deckTopY + cabH * 0.82],
      ],
      hullW * 0.89,
      0.01,
      0.01,
      glassMat
    );
    [-hullW * 0.33, hullW * 0.33].forEach((rx) => {
      const rail = makeBox(THREE, 0.055, 0.055, (cabFrontZ - cabBackZ) * 0.56, chMat);
      rail.position.set(rx, deckTopY + cabH + 0.025, (cabFrontZ + cabBackZ) * 0.5);
      g.add(rail);
    });
    g.add(cab, glassWrap);
    roofTopY = deckTopY + cabH;
  }

    // Cặp gương chiếu hậu khí động học
    [-1, 1].forEach((side) => {
      const mx = side * hullW * 0.51;
      const stalk = makeBox(THREE, 0.09, 0.03, 0.04, darkMetal);
      stalk.position.set(mx * 0.94, deckTopY + 0.18 * htScale, hullLen * 0.14);
      const mirror = makeBox(THREE, 0.12, 0.08, 0.11, chMat);
      mirror.position.set(mx, deckTopY + 0.21 * htScale, hullLen * 0.13);
      g.add(stalk, mirror);
    });
  }

  // Động cơ (engMat)
  if (hasEng && engTag === 'eco') {
    const singlePipe = makeCyl(THREE, 0.055, 0.065, 0.28, 10, engMat);
    singlePipe.rotation.x = Math.PI / 2;
    singlePipe.position.set(-0.28, hullBaseY + 0.12, rearZ - 0.11);
    g.add(singlePipe);
  } else if (hasEng) {
    const pipes = engTag === 'turbo' ? [-0.20, 0.20] : [-0.32, -0.18, 0.18, 0.32];
    pipes.forEach((ex) => {
      const pipe = makeCyl(THREE, 0.062, 0.072, 0.38, 10, engMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, hullBaseY + 0.13, rearZ - 0.12);
      g.add(pipe);
    });
    if (engTag === 'turbo') {
      const intercooler = makeBox(THREE, hullW * 0.44, hullH * 0.28, 0.10, engMat);
      intercooler.position.set(0, hullBaseY + 0.14, frontZ + 0.04);
      const hoodVent = makeExtrudeZShapeToX(
        THREE,
        [
          [frontZ - 0.62, deckTopY - 0.01],
          [frontZ - 0.26, deckTopY - 0.01],
          [frontZ - 0.32, deckTopY + 0.11 * htScale],
          [frontZ - 0.58, deckTopY + 0.05 * htScale],
        ],
        0.44,
        0.018,
        0.015,
        engMat
      );
      g.add(intercooler, hoodVent);
    }
  }
  if (hasEng && engTag === 'hyper') {
    const blower = makeBox(THREE, 0.48, 0.26 * htScale, 0.48, engMat);
    blower.position.set(0, deckTopY + 0.13 * htScale, frontZ - 0.42);
    const hat = makeBox(THREE, 0.40, 0.11, 0.24, mats.get('#EF4444', { roughness: 0.32 }));
    hat.position.set(0, deckTopY + 0.28 * htScale, frontZ - 0.38);
    g.add(blower, hat);
    [-0.12, 0, 0.12].forEach((tx) => {
      const trumpet = makeLatheProfile3D(
        THREE,
        [
          [0.028, 0],
          [0.032, 0.08],
          [0.055, 0.14],
        ],
        10,
        chromeMat
      );
      trumpet.rotation.x = Math.PI / 2;
      trumpet.position.set(tx, deckTopY + 0.28 * htScale, frontZ - 0.26);
      g.add(trumpet);
    });
  }

  // Phụ kiện (adMat)
  let lightbarL = null;
  let lightbarR = null;
  if (hasAd) {
    if (adTag === 'bumper') {
      const bullBar = makeTubeCurve3D(
        THREE,
        [
          [-hullW * 0.42, hullBaseY + 0.10, frontZ + 0.06],
          [-hullW * 0.38, hullCenterY + 0.18 * htScale, frontZ + 0.18],
          [0, hullCenterY + 0.20 * htScale, frontZ + 0.21],
          [hullW * 0.38, hullCenterY + 0.18 * htScale, frontZ + 0.18],
          [hullW * 0.42, hullBaseY + 0.10, frontZ + 0.06],
        ],
        0.045,
        18,
        8,
        adMat
      );
      const crossBeam = makeBox(THREE, hullW * 0.78, 0.06, 0.06, adMat);
      crossBeam.position.set(0, hullCenterY + 0.02, frontZ + 0.18);
      [-0.22, 0.22].forEach((fx) => {
        const fog = makeCyl(THREE, 0.075, 0.075, 0.06, 10, headMat, false, false);
        fog.rotation.x = Math.PI / 2;
        fog.position.set(fx, hullCenterY + 0.07, frontZ + 0.21);
        g.add(fog);
      });
      g.add(bullBar, crossBeam);
    } else if (adTag === 'spoiler') {
      [-hullW * 0.34, hullW * 0.34].forEach((sx) => {
        const strut = makeExtrudeZShapeToX(
          THREE,
          [
            [rearZ + 0.18, deckTopY - 0.02],
            [rearZ + 0.32, deckTopY - 0.02],
            [rearZ + 0.16, deckTopY + 0.36 * htScale],
            [rearZ + 0.06, deckTopY + 0.36 * htScale],
          ],
          0.07,
          0.01,
          0.01,
          darkMetal
        );
        strut.position.x = sx;
        g.add(strut);
      });
      const wing = makeBox(THREE, hullW * 1.04, 0.07, 0.32, adMat);
      wing.rotation.x = 0.16;
      wing.position.set(0, deckTopY + 0.38 * htScale, rearZ + 0.10);
      [-hullW * 0.52, hullW * 0.52].forEach((ex) => {
        const plate = makeBox(THREE, 0.04, 0.19 * htScale, 0.36, adMat);
        plate.position.set(ex, deckTopY + 0.37 * htScale, rearZ + 0.10);
        g.add(plate);
      });
      g.add(wing);
    } else if (adTag === 'lightbar') {
      const barBaseY = bdTag === 'open' ? deckTopY + 0.48 * htScale : roofTopY + 0.08;
      const barZ = bdTag === 'open' ? -hullLen * 0.24 : 0;
      const mount = makeBox(THREE, 0.78, 0.055, 0.22, darkMetal);
      mount.position.set(0, barBaseY - 0.05, barZ);
      lightbarL = makeBox(
        THREE,
        0.34,
        0.15,
        0.22,
        mats.get('#EF4444', { emissive: '#EF4444', emissiveIntensity: 1.5 }),
        false,
        false
      );
      lightbarL.position.set(-0.20, barBaseY, barZ);
      lightbarR = makeBox(
        THREE,
        0.34,
        0.15,
        0.22,
        mats.get('#3B82F6', { emissive: '#3B82F6', emissiveIntensity: 1.5 }),
        false,
        false
      );
      lightbarR.position.set(0.20, barBaseY, barZ);
      g.add(mount, lightbarL, lightbarR);
    } else if (adTag === 'rocket') {
      [-0.26, 0.26].forEach((rx) => {
        const pod = makeLatheProfile3D(
          THREE,
          [
            [0.14, 0.40],
            [0.15, 0.06],
            [0.08, -0.05],
            [0.16, -0.26],
          ],
          16,
          adMat
        );
        pod.rotation.x = Math.PI / 2;
        pod.position.set(rx, deckTopY + 0.12, rearZ - 0.14);
        const flameOuter = makeCone(
          THREE,
          0.13,
          0.40,
          10,
          mats.get('#F97316', { emissive: '#FB923C', emissiveIntensity: 2.0 }),
          false,
          false
        );
        flameOuter.rotation.x = -Math.PI / 2;
        flameOuter.position.set(rx, deckTopY + 0.12, rearZ - 0.56);
        const flameCore = makeCone(
          THREE,
          0.07,
          0.24,
          8,
          mats.get('#FEF08A', { emissive: '#FDE047', emissiveIntensity: 2.6 }),
          false,
          false
        );
        flameCore.rotation.x = -Math.PI / 2;
        flameCore.position.set(rx, deckTopY + 0.12, rearZ - 0.48);
        g.add(pod, flameOuter, flameCore);
      });
    }
  }

  g.userData = {
    wheels,
    frontKnuckles,
    steerWheelInner,
    isScooter: false,
    poseStyle,
    seatY,
    seatZ,
    cockpitEyePos: {
      x: 0,
      y: deckTopY + (poseStyle === 'sport' ? 0.62 : poseStyle === 'truck' ? 0.84 : 0.72) * htScale,
      z: seatZ + 0.06,
    },
    roofTopY,
    lightbarL,
    lightbarR,
  };
  return g;
}

/**
 * Dựng mô hình 3D độc lập cho từng phụ tùng Mini Garage (hiển thị trong Thư viện 2D/3D Admin & Xưởng)
 */
function buildGaragePart3D(THREE, mats, part, colorHex = '', isNight = false) {
  const g = new THREE.Group();
  if (!part) return g;
  const col = colorHex || (part.slot === 'chassis' ? '#334155' : part.slot === 'engine' ? '#CBD5E1' : part.slot === 'wheels' ? '#F59E0B' : part.slot === 'addon' ? '#FACC15' : '#3B82F6');
  const mainMat = mats.get(col, { roughness: 0.22, metalness: 0.52 });
  const darkMetal = mats.get('#1E293B', { roughness: 0.56, metalness: 0.35 });
  const chromeMat = mats.get('#F1F5F9', { roughness: 0.15, metalness: 0.86 });
  const tireMat = mats.get('#0F172A', { roughness: 0.88 });
  const glassMat = mats.get(isNight ? '#FEF3C7' : '#BAE6FD', {
    roughness: 0.08,
    metalness: 0.2,
    transparent: true,
    opacity: 0.48,
  });

  // Đế trưng bày nhỏ gọn
  const plinth = makeCyl(THREE, 0.92, 1.02, 0.10, 20, mats.get('#334155', { roughness: 0.45, metalness: 0.45 }), false, true);
  plinth.position.y = 0.05;
  g.add(plinth);

  if (part.slot === 'wheels') {
    const r = Math.max(0.48, (part.wheelRadius || 0.34) * 1.65);
    const w = r * 0.68;
    const wheel = makeDetailedWheel3D(THREE, mats, r, w, part.styleTag || 'classic', mainMat, darkMetal, tireMat, isNight);
    wheel.position.set(0, 0.12 + r, 0);
    g.add(wheel);
    g.userData = { wheels: [wheel] };
  } else if (part.slot === 'chassis') {
    const tag = part.styleTag || 'mini';
    if (tag === 'scooter') {
      const spine = makeTubeCurve3D(
        THREE,
        [
          [0, 0.36, -0.78],
          [0, 0.24, -0.25],
          [0, 0.24, 0.36],
          [0, 0.88, 0.56],
        ],
        0.048,
        18,
        8,
        mainMat
      );
      const deck = makeBox(THREE, 0.46, 0.08, 0.72, mainMat);
      deck.position.set(0, 0.26, 0.05);
      [-0.12, 0.12].forEach((fx) => {
        const fork = makeCyl(THREE, 0.028, 0.028, 0.62, 8, chromeMat);
        fork.rotation.x = -0.28;
        fork.position.set(fx, 0.56, 0.65);
        const spring = makeHelixSpring3D(THREE, 0.036, 0.28, 5, 0.012, chromeMat);
        spring.rotation.x = 0.24;
        spring.position.set(fx * 1.4, 0.34, -0.62);
        g.add(fork, spring);
      });
      const bar = makeTubeCurve3D(
        THREE,
        [
          [-0.40, 0.92, 0.48],
          [0, 0.95, 0.57],
          [0.40, 0.92, 0.48],
        ],
        0.024,
        12,
        6,
        chromeMat
      );
      g.add(spine, deck, bar);
    } else if (tag === 'skyframe' || tag === 'aerocraft') {
      const len = tag === 'aerocraft' ? 2.25 : 1.98;
      const keels = makeBox(THREE, 0.92, 0.12, len, mainMat);
      keels.position.set(0, 0.36, 0);
      g.add(keels);
      const glowMat = mats.get('#22D3EE', { emissive: '#06B6D4', emissiveIntensity: 1.5 });
      [-len * 0.30, len * 0.30].forEach((rz) => {
        const pad = makeCyl(THREE, 0.32, 0.36, 0.08, 14, glowMat, false, false);
        pad.position.set(0, 0.26, rz);
        g.add(pad);
      });
      if (tag === 'aerocraft') {
        [-1, 1].forEach((side) => {
          const canard = makeBox(THREE, 0.34, 0.05, 0.28, chromeMat);
          canard.position.set(side * 0.56, 0.40, len * 0.34);
          canard.rotation.y = side * -0.35;
          g.add(canard);
        });
      }
    } else {
      const len = tag === 'mini' ? 1.8 : tag === 'super' ? 2.25 : 2.05;
      const wid = tag === 'offroad' ? 1.05 : 0.95;
      [-wid * 0.36, wid * 0.36].forEach((rx) => {
        const rail = makeBox(THREE, 0.10, 0.12, len, mainMat);
        rail.position.set(rx, 0.36, 0);
        g.add(rail);
      });
      [-len * 0.35, 0, len * 0.35].forEach((cz) => {
        const cross = makeBox(THREE, wid * 0.82, 0.09, 0.10, mainMat);
        cross.position.set(0, 0.36, cz);
        g.add(cross);
      });
      [-len * 0.34, len * 0.34].forEach((az) => {
        const axle = makeCyl(THREE, 0.042, 0.042, wid * 1.15, 8, darkMetal);
        axle.rotation.z = Math.PI / 2;
        axle.position.set(0, 0.28, az);
        g.add(axle);
        [-wid * 0.45, wid * 0.45].forEach((sx) => {
          const coil = makeHelixSpring3D(THREE, 0.048, tag === 'offroad' ? 0.34 : 0.22, 5, 0.014, chromeMat);
          coil.position.set(sx, 0.46, az);
          g.add(coil);
        });
      });
      if (tag === 'super') {
        const splitter = makeBox(THREE, wid * 1.12, 0.05, 0.26, mainMat);
        splitter.position.set(0, 0.22, len * 0.52);
        g.add(splitter);
      }
    }
  } else if (part.slot === 'body') {
    const tag = part.styleTag || 'hatch';
    if (tag === 'scooter') {
      const cowl = makeExtrudeZShapeToX(
        THREE,
        [
          [-0.78, 0.28],
          [0.64, 0.26],
          [0.80, 0.86],
          [0.52, 0.88],
          [0.42, 0.38],
          [-0.14, 0.38],
          [-0.22, 0.64],
          [-0.74, 0.62],
        ],
        0.52,
        0.04,
        0.03,
        mainMat
      );
      g.add(cowl);
    } else if (tag === 'open') {
      const tub = makeExtrudeZShapeToX(
        THREE,
        [
          [-0.86, 0.22],
          [0.88, 0.22],
          [0.92, 0.52],
          [0.44, 0.60],
          [-0.72, 0.60],
          [-0.90, 0.46],
        ],
        1.16,
        0.04,
        0.03,
        mainMat
      );
      const ws = makeBox(THREE, 0.98, 0.36, 0.05, glassMat);
      ws.rotation.x = -0.45;
      ws.position.set(0, 0.72, 0.28);
      g.add(tub, ws);
    } else if (tag === 'pickup') {
      const shell = makeExtrudeZShapeToX(
        THREE,
        [
          [-0.92, 0.22],
          [0.92, 0.22],
          [0.94, 0.58],
          [0.45, 0.62],
          [0.24, 1.08],
          [-0.12, 1.08],
          [-0.14, 0.62],
          [-0.92, 0.62],
        ],
        1.16,
        0.035,
        0.03,
        mainMat
      );
      const glass = makeBox(THREE, 1.20, 0.32, 0.42, glassMat);
      glass.position.set(0, 0.84, 0.14);
      g.add(shell, glass);
    } else if (tag === 'cyber') {
      const shell = makeExtrudeZShapeToX(
        THREE,
        [
          [-0.96, 0.22],
          [0.96, 0.22],
          [0.92, 0.54],
          [-0.06, 1.06],
          [-0.88, 0.66],
        ],
        1.18,
        0.02,
        0.02,
        mainMat
      );
      const led = makeBox(THREE, 1.06, 0.08, 0.08, mats.get('#22D3EE', { emissive: '#06B6D4', emissiveIntensity: 1.5 }), false, false);
      led.position.set(0, 0.44, 0.96);
      g.add(shell, led);
    } else if (tag === 'hoverjet' || tag === 'starwing') {
      const hull = makeExtrudeZShapeToX(
        THREE,
        [
          [-0.92, 0.28],
          [0.88, 0.28],
          [1.08, 0.46],
          [0.36, 0.78],
          [-0.78, 0.78],
          [-0.96, 0.52],
        ],
        1.04,
        0.035,
        0.03,
        mainMat
      );
      const canopy = makeExtrudeZShapeToX(
        THREE,
        [
          [-0.45, 0.74],
          [0.52, 0.72],
          [0.18, 1.10],
          [-0.30, 1.08],
        ],
        0.72,
        0.04,
        0.03,
        glassMat,
        false,
        false
      );
      g.add(hull, canopy);
      [-1, 1].forEach((side) => {
        const wMesh = makeBox(THREE, 0.56, 0.07, 0.68, mainMat);
        wMesh.position.set(side * 0.72, 0.50, -0.10);
        wMesh.rotation.y = side * -0.32;
        g.add(wMesh);
      });
    } else {
      const isSport = tag === 'sport';
      const shell = makeExtrudeZShapeToX(
        THREE,
        isSport
          ? [
              [-0.94, 0.22],
              [0.94, 0.22],
              [0.96, 0.50],
              [0.44, 0.62],
              [0.14, 0.98],
              [-0.30, 0.98],
              [-0.92, 0.62],
            ]
          : [
              [-0.90, 0.22],
              [0.90, 0.22],
              [0.92, 0.56],
              [0.42, 0.62],
              [0.18, 1.08],
              [-0.64, 1.08],
              [-0.90, 0.62],
            ],
        1.16,
        0.035,
        0.03,
        mainMat
      );
      const win = makeBox(THREE, 1.20, 0.30, isSport ? 0.66 : 0.84, glassMat);
      win.position.set(0, 0.80, isSport ? -0.10 : -0.18);
      g.add(shell, win);
    }
  } else if (part.slot === 'engine') {
    const tag = part.styleTag || 'eco';
    const stand = makeBox(THREE, 0.84, 0.10, 0.72, darkMetal);
    stand.position.set(0, 0.15, 0);
    g.add(stand);

    if (tag === 'ion' || tag === 'plasma') {
      const isPlasma = tag === 'plasma';
      const fMat = mats.get(isPlasma ? '#C084FC' : '#38BDF8', { emissive: isPlasma ? '#A855F7' : '#0EA5E9', emissiveIntensity: 1.9 });
      const offsets = isPlasma ? [[-0.28, 0.42], [0.28, 0.42], [-0.28, 0.76], [0.28, 0.76]] : [[-0.26, 0.54], [0.26, 0.54]];
      offsets.forEach(([px, py]) => {
        const pod = makeLatheProfile3D(THREE, [[0.14, 0.42], [0.16, 0.08], [0.09, -0.06], [0.18, -0.30]], 12, mainMat);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(px, py, 0.08);
        const plume = makeCone(THREE, 0.13, 0.44, 10, fMat, false, false);
        plume.rotation.x = -Math.PI / 2;
        plume.position.set(px, py, -0.42);
        g.add(pod, plume);
      });
    } else if (tag === 'eco') {
      const block = makeBox(THREE, 0.54, 0.50, 0.64, mainMat);
      block.position.set(0, 0.45, 0);
      const valveCover = makeBox(THREE, 0.42, 0.14, 0.54, chromeMat);
      valveCover.position.set(0, 0.76, 0);
      const pulley = makeCyl(THREE, 0.14, 0.14, 0.08, 12, darkMetal);
      pulley.rotation.x = Math.PI / 2;
      pulley.position.set(0, 0.42, 0.36);
      const exhaust = makeCyl(THREE, 0.06, 0.07, 0.52, 10, chromeMat);
      exhaust.rotation.x = Math.PI / 2;
      exhaust.position.set(0.32, 0.34, -0.16);
      g.add(block, valveCover, pulley, exhaust);
    } else if (tag === 'turbo') {
      const block = makeBox(THREE, 0.62, 0.52, 0.68, mainMat);
      block.position.set(0, 0.46, -0.06);
      const turboSnail = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.07, 10, 18), chromeMat);
      turboSnail.position.set(0.32, 0.62, 0.24);
      const chargePipe = makeTubeCurve3D(
        THREE,
        [
          [0.32, 0.76, 0.24],
          [0.18, 0.86, 0.36],
          [0, 0.52, 0.44],
        ],
        0.04,
        10,
        8,
        chromeMat
      );
      const intercooler = makeBox(THREE, 0.76, 0.30, 0.12, chromeMat);
      intercooler.position.set(0, 0.34, 0.46);
      g.add(block, turboSnail, chargePipe, intercooler);
    } else {
      // Hyper V8 Supercharged: 2 dãy xi lanh chữ V + bộ siêu nạp nóc + 3 loa kèn nạp + 4 ống xả
      const crank = makeBox(THREE, 0.52, 0.38, 0.74, darkMetal);
      crank.position.set(0, 0.38, 0);
      [-1, 1].forEach((side) => {
        const bank = makeBox(THREE, 0.28, 0.36, 0.68, mainMat);
        bank.rotation.z = side * -0.45;
        bank.position.set(side * 0.24, 0.56, 0);
        g.add(bank);
        [-0.14, 0.14].forEach((hz) => {
          const hdr = makeTubeCurve3D(
            THREE,
            [
              [side * 0.34, 0.62, hz],
              [side * 0.54, 0.48, hz - 0.12],
              [side * 0.44, 0.28, -0.48],
            ],
            0.035,
            10,
            6,
            chromeMat
          );
          g.add(hdr);
        });
      });
      const blower = makeBox(THREE, 0.44, 0.26, 0.52, chromeMat);
      blower.position.set(0, 0.86, 0);
      const scoop = makeBox(THREE, 0.36, 0.12, 0.22, mats.get('#EF4444', { roughness: 0.3 }));
      scoop.position.set(0, 1.04, 0.08);
      g.add(crank, blower, scoop);
      [-0.11, 0, 0.11].forEach((tx) => {
        const t = makeLatheProfile3D(THREE, [[0.03, 0], [0.035, 0.09], [0.06, 0.16]], 10, chromeMat);
        t.rotation.x = Math.PI / 2;
        t.position.set(tx, 1.04, 0.22);
        g.add(t);
      });
    }
  } else if (part.slot === 'addon') {
    const tag = part.styleTag || 'spoiler';
    if (tag === 'bumper') {
      const bar = makeTubeCurve3D(
        THREE,
        [
          [-0.64, 0.26, 0.12],
          [-0.58, 0.66, 0.24],
          [0, 0.72, 0.28],
          [0.58, 0.66, 0.24],
          [0.64, 0.26, 0.12],
        ],
        0.055,
        18,
        8,
        mainMat
      );
      const cross = makeBox(THREE, 1.16, 0.07, 0.07, mainMat);
      cross.position.set(0, 0.44, 0.24);
      [-0.24, 0.24].forEach((fx) => {
        const lamp = makeCyl(THREE, 0.10, 0.10, 0.08, 12, mats.get('#FEF08A', { emissive: '#FDE047', emissiveIntensity: 0.9 }));
        lamp.rotation.x = Math.PI / 2;
        lamp.position.set(fx, 0.56, 0.26);
        g.add(lamp);
      });
      g.add(bar, cross);
    } else if (tag === 'spoiler') {
      [-0.45, 0.45].forEach((sx) => {
        const pylon = makeBox(THREE, 0.08, 0.52, 0.16, darkMetal);
        pylon.rotation.x = -0.22;
        pylon.position.set(sx, 0.38, 0);
        const endplate = makeBox(THREE, 0.05, 0.24, 0.46, mainMat);
        endplate.position.set(sx * 1.48, 0.64, 0);
        g.add(pylon, endplate);
      });
      const wing = makeBox(THREE, 1.38, 0.08, 0.38, mainMat);
      wing.rotation.x = 0.16;
      wing.position.set(0, 0.66, 0);
      g.add(wing);
    } else if (tag === 'lightbar') {
      const mount = makeBox(THREE, 1.12, 0.10, 0.30, darkMetal);
      mount.position.set(0, 0.28, 0);
      const lRed = makeBox(THREE, 0.46, 0.22, 0.28, mats.get('#EF4444', { emissive: '#EF4444', emissiveIntensity: 1.5 }));
      lRed.position.set(-0.28, 0.40, 0);
      const lBlue = makeBox(THREE, 0.46, 0.22, 0.28, mats.get('#3B82F6', { emissive: '#3B82F6', emissiveIntensity: 1.5 }));
      lBlue.position.set(0.28, 0.40, 0);
      g.add(mount, lRed, lBlue);
      g.userData = { lightbarL: lRed, lightbarR: lBlue };
    } else if (tag === 'rocket') {
      [-0.32, 0.32].forEach((rx) => {
        const nozzle = makeLatheProfile3D(
          THREE,
          [
            [0.16, 0.48],
            [0.18, 0.08],
            [0.09, -0.06],
            [0.20, -0.32],
          ],
          16,
          mainMat
        );
        nozzle.rotation.x = Math.PI / 2;
        nozzle.position.set(rx, 0.44, 0.08);
        const flame = makeCone(THREE, 0.14, 0.42, 10, mats.get('#F97316', { emissive: '#FB923C', emissiveIntensity: 1.8 }), false, false);
        flame.rotation.x = -Math.PI / 2;
        flame.position.set(rx, 0.44, -0.44);
        g.add(nozzle, flame);
      });
    }
  }

  return g;
}

function syncActorVehicle3D(
  THREE,
  mats,
  shadowTex,
  entry,
  actorData,
  inNeighborhood,
  isNight,
  isMoving,
  nowMs,
  deltaSec,
  steerNormalized = 0,
  hideDriverBody = false,
  altitude = 0,
  pitchRad = 0,
  rollRad = 0
) {
  const ud = entry.mesh.userData;
  const activeVehicle = inNeighborhood && actorData.isDrivingVehicle
    ? (actorData.activeVehicle !== undefined ? actorData.activeVehicle : getActiveMemberVehicle(actorData))
    : null;
  const vehSig = getVehicleVisualSignature(activeVehicle, Boolean(activeVehicle));
  const fullSig = activeVehicle ? `${vehSig}|${isNight ? 1 : 0}` : 'none';

  if (entry.vehSig !== fullSig) {
    if (entry.vehMesh) {
      entry.mesh.remove(entry.vehMesh);
      entry.vehMesh = null;
    }
    entry.vehSig = fullSig;
    if (activeVehicle) {
      let vm = null;
      try {
        vm = buildCustomVehicle3D(THREE, mats, shadowTex, activeVehicle, isNight);
      } catch {
        vm = new THREE.Group();
        const fallbackBody = makeBox(THREE, 1.4, 0.65, 2.4, mats.get('#EF4444'));
        fallbackBody.position.y = 0.55;
        vm.add(fallbackBody);
        vm.userData = { wheels: [], frontKnuckles: [], isScooter: false, isFlying: false, poseStyle: 'sedan', seatY: 0.5, seatZ: 0, roofTopY: 1.3 };
      }
      entry.mesh.add(vm);
      entry.vehMesh = vm;
    }
  }

  if (entry.vehMesh && activeVehicle) {
    const vud = entry.vehMesh.userData;
    const poseStyle = vud.poseStyle || (vud.isFlying ? 'flying' : vud.isScooter ? 'scooter' : 'sedan');
    const steerVal = Math.max(-1, Math.min(1, steerNormalized || 0));

    entry.vehMesh.rotation.order = 'YXZ';
    entry.vehMesh.rotation.y = ud.currentYaw;
    if (vud.isFlying) {
      entry.vehMesh.rotation.x = THREE.MathUtils.damp(entry.vehMesh.rotation.x || 0, pitchRad || 0, 10, deltaSec);
      entry.vehMesh.rotation.z = THREE.MathUtils.damp(entry.vehMesh.rotation.z || 0, rollRad || 0, 10, deltaSec);
      if (vud.groundShadow) {
        const curAlt = Math.max(0, altitude || 0);
        vud.groundShadow.position.y = 0.04 - curAlt;
        const shScale = Math.max(0.45, 1 - curAlt * 0.032);
        vud.groundShadow.scale.set(shScale, shScale, 1);
      }
      if (Array.isArray(vud.thrusterFlames)) {
        const thrustScale = (isMoving || (altitude || 0) > 0.25 ? 1.35 : 0.72) + Math.sin(nowMs * 0.025) * 0.22;
        vud.thrusterFlames.forEach((fl) => {
          fl.scale.set(1, Math.max(0.45, thrustScale), 1);
        });
      }
    } else {
      entry.vehMesh.rotation.x = THREE.MathUtils.damp(entry.vehMesh.rotation.x || 0, pitchRad || 0, 16, deltaSec);
      entry.vehMesh.rotation.z = THREE.MathUtils.damp(entry.vehMesh.rotation.z || 0, rollRad || 0, 16, deltaSec);
    }
    ud.bodyRoot.visible = !hideDriverBody;

    const sZ = vud.seatZ || 0;
    const sY = vud.seatY ?? 0.35;
    const curPitch = entry.vehMesh.rotation.x || 0;
    const curRoll = entry.vehMesh.rotation.z || 0;
    const cosP = Math.cos(curPitch);
    const sinP = Math.sin(curPitch);
    const localSeatY = sY * cosP - sZ * sinP;
    const localSeatZ = sY * sinP + sZ * cosP;
    ud.bodyRoot.position.set(
      Math.sin(ud.currentYaw) * localSeatZ,
      localSeatY,
      Math.cos(ud.currentYaw) * localSeatZ
    );
    ud.bodyRoot.rotation.order = 'YXZ';
    ud.bodyRoot.rotation.x = curPitch;
    ud.bodyRoot.rotation.z = curRoll;
    if (ud.contactShadow) ud.contactShadow.visible = false;

    const speedBob = vud.isFlying
      ? Math.sin(nowMs * 0.0045) * 0.024
      : isMoving
        ? Math.sin(nowMs * 0.012) * 0.014
        : Math.sin(nowMs * 0.005) * 0.008;
    if (poseStyle === 'flying') {
      if (ud.leftLegPivot) {
        ud.leftLegPivot.visible = true;
        ud.leftLegPivot.scale.set(0.95, 0.70, 0.95);
        ud.leftLegPivot.rotation.set(-1.46, 0, -0.05);
      }
      if (ud.rightLegPivot) {
        ud.rightLegPivot.visible = true;
        ud.rightLegPivot.scale.set(0.95, 0.70, 0.95);
        ud.rightLegPivot.rotation.set(-1.46, 0, 0.05);
      }
      if (ud.upperGroup) {
        ud.upperGroup.position.y = 0.48 + speedBob;
        ud.upperGroup.rotation.set(-0.14, steerVal * 0.06, -steerVal * 0.09);
      }
      if (ud.headGroup) ud.headGroup.rotation.y = -steerVal * 0.22;
      if (ud.leftArmPivot) ud.leftArmPivot.rotation.set(-1.26 + steerVal * 0.16, 0.2, 0.08);
      if (ud.rightArmPivot) ud.rightArmPivot.rotation.set(-1.26 - steerVal * 0.16, -0.2, -0.08);
    } else if (poseStyle === 'scooter') {
      // Straddle scooter seat, lean slightly forward gripping wide handlebars
      if (ud.leftLegPivot) {
        ud.leftLegPivot.visible = true;
        ud.leftLegPivot.scale.set(1, 0.94, 1);
        ud.leftLegPivot.rotation.set(-1.12, 0.14, -0.22);
      }
      if (ud.rightLegPivot) {
        ud.rightLegPivot.visible = true;
        ud.rightLegPivot.scale.set(1, 0.94, 1);
        ud.rightLegPivot.rotation.set(-1.12, -0.14, 0.22);
      }
      if (ud.upperGroup) {
        ud.upperGroup.position.y = 0.48 + speedBob;
        ud.upperGroup.rotation.set(0.18, steerVal * 0.06, -steerVal * 0.14);
      }
      if (ud.headGroup) ud.headGroup.rotation.y = -steerVal * 0.18;
      if (ud.leftArmPivot) ud.leftArmPivot.rotation.set(-1.18 + steerVal * 0.14, -0.06, 0.12);
      if (ud.rightArmPivot) ud.rightArmPivot.rotation.set(-1.18 - steerVal * 0.14, 0.06, -0.12);
    } else if (poseStyle === 'sport') {
      // Low reclined super/sport bucket seat posture with arms stretched to steering wheel
      if (ud.leftLegPivot) {
        ud.leftLegPivot.visible = true;
        ud.leftLegPivot.scale.set(0.95, 0.68, 0.95);
        ud.leftLegPivot.rotation.set(-1.52, 0, -0.04);
      }
      if (ud.rightLegPivot) {
        ud.rightLegPivot.visible = true;
        ud.rightLegPivot.scale.set(0.95, 0.68, 0.95);
        ud.rightLegPivot.rotation.set(-1.52, 0, 0.04);
      }
      if (ud.upperGroup) {
        ud.upperGroup.position.y = 0.48 + speedBob;
        ud.upperGroup.rotation.set(-0.22, steerVal * 0.05, -steerVal * 0.07);
      }
      if (ud.headGroup) ud.headGroup.rotation.y = -steerVal * 0.2;
      if (ud.leftArmPivot) ud.leftArmPivot.rotation.set(-1.32 + steerVal * 0.16, 0.22, 0.05);
      if (ud.rightArmPivot) ud.rightArmPivot.rotation.set(-1.32 - steerVal * 0.16, -0.22, -0.05);
    } else if (poseStyle === 'open') {
      // Open-top convertible cruiser: clearly visible seated driver legs + relaxed arms steering
      if (ud.leftLegPivot) {
        ud.leftLegPivot.visible = true;
        ud.leftLegPivot.scale.set(0.96, 0.74, 0.96);
        ud.leftLegPivot.rotation.set(-1.42, 0, -0.05);
      }
      if (ud.rightLegPivot) {
        ud.rightLegPivot.visible = true;
        ud.rightLegPivot.scale.set(0.96, 0.74, 0.96);
        ud.rightLegPivot.rotation.set(-1.42, 0, 0.05);
      }
      if (ud.upperGroup) {
        ud.upperGroup.position.y = 0.48 + speedBob;
        ud.upperGroup.rotation.set(-0.08, steerVal * 0.05, -steerVal * 0.06);
      }
      if (ud.headGroup) ud.headGroup.rotation.y = -steerVal * 0.22;
      if (ud.leftArmPivot) ud.leftArmPivot.rotation.set(-1.16 + steerVal * 0.18, 0.2, 0.08);
      if (ud.rightArmPivot) ud.rightArmPivot.rotation.set(-1.16 - steerVal * 0.18, -0.2, -0.08);
    } else if (poseStyle === 'truck') {
      // High commanding upright 4x4/pickup stance
      if (ud.leftLegPivot) {
        ud.leftLegPivot.visible = true;
        ud.leftLegPivot.scale.set(0.96, 0.72, 0.96);
        ud.leftLegPivot.rotation.set(-1.36, 0, -0.06);
      }
      if (ud.rightLegPivot) {
        ud.rightLegPivot.visible = true;
        ud.rightLegPivot.scale.set(0.96, 0.72, 0.96);
        ud.rightLegPivot.rotation.set(-1.36, 0, 0.06);
      }
      if (ud.upperGroup) {
        ud.upperGroup.position.y = 0.48 + speedBob;
        ud.upperGroup.rotation.set(0.04, steerVal * 0.05, -steerVal * 0.05);
      }
      if (ud.headGroup) ud.headGroup.rotation.y = -steerVal * 0.18;
      if (ud.leftArmPivot) ud.leftArmPivot.rotation.set(-1.04 + steerVal * 0.16, 0.18, 0.14);
      if (ud.rightArmPivot) ud.rightArmPivot.rotation.set(-1.04 - steerVal * 0.16, -0.18, -0.14);
    } else {
      // Sedan / Hatchback upright driving pose visible through clear cabin windows
      if (ud.leftLegPivot) {
        ud.leftLegPivot.visible = true;
        ud.leftLegPivot.scale.set(0.95, 0.70, 0.95);
        ud.leftLegPivot.rotation.set(-1.45, 0, -0.04);
      }
      if (ud.rightLegPivot) {
        ud.rightLegPivot.visible = true;
        ud.rightLegPivot.scale.set(0.95, 0.70, 0.95);
        ud.rightLegPivot.rotation.set(-1.45, 0, 0.04);
      }
      if (ud.upperGroup) {
        ud.upperGroup.position.y = 0.48 + speedBob;
        ud.upperGroup.rotation.set(-0.06, steerVal * 0.05, -steerVal * 0.05);
      }
      if (ud.headGroup) ud.headGroup.rotation.y = -steerVal * 0.18;
      if (ud.leftArmPivot) ud.leftArmPivot.rotation.set(-1.12 + steerVal * 0.16, 0.18, 0.06);
      if (ud.rightArmPivot) ud.rightArmPivot.rotation.set(-1.12 - steerVal * 0.16, -0.18, -0.06);
    }

    // Turn steering wheel / handlebars & front wheels visibly
    if (vud.handlebarPivot) {
      vud.handlebarPivot.rotation.y = THREE.MathUtils.damp(vud.handlebarPivot.rotation.y, -steerVal * 0.34, 14, deltaSec);
    }
    if (vud.steerWheelInner) {
      vud.steerWheelInner.rotation.z = THREE.MathUtils.damp(vud.steerWheelInner.rotation.z, -steerVal * 0.82, 14, deltaSec);
    }
    if (Array.isArray(vud.frontKnuckles)) {
      vud.frontKnuckles.forEach((kn) => {
        kn.rotation.y = THREE.MathUtils.damp(kn.rotation.y, -steerVal * 0.34, 14, deltaSec);
      });
    }

    if (isMoving && Array.isArray(vud.wheels)) {
      vud.wheels.forEach((wg) => {
        wg.rotation.x += deltaSec * 12;
      });
    }
    if (vud.lightbarL && vud.lightbarR) {
      const flash = Math.floor(nowMs / 240) % 2 === 0;
      vud.lightbarL.visible = flash;
      vud.lightbarR.visible = !flash;
    }
    return Math.max(2.6, (vud.roofTopY || 1.5) + 1.05);
  }

  ud.bodyRoot.visible = true;
  ud.bodyRoot.position.set(0, 0, 0);
  ud.bodyRoot.rotation.order = 'YXZ';
  ud.bodyRoot.rotation.x = 0;
  ud.bodyRoot.rotation.z = 0;
  if (ud.upperGroup) ud.upperGroup.rotation.set(0, 0, 0);
  if (ud.headGroup) ud.headGroup.rotation.y = 0;
  if (ud.leftLegPivot) {
    ud.leftLegPivot.visible = true;
    ud.leftLegPivot.scale.set(1, 1, 1);
    ud.leftLegPivot.rotation.y = 0;
    ud.leftLegPivot.rotation.z = 0;
  }
  if (ud.rightLegPivot) {
    ud.rightLegPivot.visible = true;
    ud.rightLegPivot.scale.set(1, 1, 1);
    ud.rightLegPivot.rotation.y = 0;
    ud.rightLegPivot.rotation.z = 0;
  }
  if (ud.leftArmPivot) {
    ud.leftArmPivot.rotation.y = 0;
    ud.leftArmPivot.rotation.z = 0;
  }
  if (ud.rightArmPivot) {
    ud.rightArmPivot.rotation.y = 0;
    ud.rightArmPivot.rotation.z = 0;
  }
  if (ud.contactShadow) ud.contactShadow.visible = true;
  return 2.45;
}

/**
 * Dựng các tòa nhà trang trí (không chức năng) làm đẹp khu phố theo phong cách XCity & tự đổi chỗ khi bố mẹ dời công trình
 */
function buildDecorativeBuilding3D(THREE, mats, def, isNight) {
  const variant = def.variant || 'apt_tall';
  if (variant === 'parking_lot') {
    return buildOutdoorLandmark3D(THREE, mats, 'parking_lot', (def.x || 0) * WORLD_SCALE, (def.y || 0) * WORLD_SCALE, isNight, def.rotY || 0);
  }
  const g = new THREE.Group();
  g.position.set(def.x * WORLD_SCALE, 0, def.y * WORLD_SCALE);
  g.rotation.y = def.rotY || 0;

  const rng = createSeededRandom(def.seed || 101);
  const pal = def.palette || { wall: '#F8FAFC', accent: '#3B82F6', roof: '#475569' };

  const curb = makeBox(THREE, 9.8, 0.1, 7.0, mats.get('#94A3B8', { roughness: 0.85 }), false, true);
  curb.position.set(0, 0.05, 0.3);
  const pad = makeBox(THREE, 9.4, 0.14, 6.6, mats.get('#E2E8F0', { roughness: 0.86 }), false, true);
  pad.position.set(0, 0.08, 0.3);
  g.add(curb, pad);

  const wallMat = mats.get(pal.wall, { roughness: 0.74 });
  const accentMat = mats.get(pal.accent, { roughness: 0.52 });
  const roofMat = mats.get(pal.roof, { roughness: 0.62 });
  const darkTrimMat = mats.get('#1E293B', { roughness: 0.45 });
  const frameMat = mats.get('#FFFFFF', { roughness: 0.48 });

  const winLitMat = mats.get(isNight ? '#FEF08A' : '#7DD3FC', {
    roughness: 0.14,
    metalness: 0.14,
    emissive: isNight ? '#FBBF24' : null,
    emissiveIntensity: isNight ? 2.05 : 0,
  });
  const winWarmMat = mats.get(isNight ? '#FDBA74' : '#BAE6FD', {
    roughness: 0.14,
    metalness: 0.14,
    emissive: isNight ? '#F97316' : null,
    emissiveIntensity: isNight ? 1.4 : 0,
  });
  const winDarkMat = mats.get('#0F172A', { roughness: 0.24, metalness: 0.22 });

  const pickWinMat = () => {
    if (!isNight) return winLitMat;
    const r = rng();
    if (r < 0.58) return winLitMat;
    if (r < 0.84) return winWarmMat;
    return winDarkMat;
  };

  if (variant === 'apt_tall') {
    const W = 7.4;
    const D = 4.8;
    const floors = def.floors || 4;
    const H = floors * 2.15 + 0.6;
    const plinth = makeBox(THREE, W + 0.35, 0.75, D + 0.35, darkTrimMat);
    plinth.position.set(0, 0.48, -0.35);
    const body = makeBox(THREE, W, H, D, wallMat);
    body.position.set(0, H / 2 + 0.14, -0.35);
    const topRim = makeBox(THREE, W + 0.45, 0.38, D + 0.45, roofMat);
    topRim.position.set(0, H + 0.22, -0.35);
    const acBox = makeBox(THREE, 1.4, 0.75, 1.1, mats.get('#CBD5E1', { roughness: 0.55 }));
    acBox.position.set(-1.6, H + 0.75, -0.5);
    const tank = makeCyl(THREE, 0.58, 0.62, 1.05, 10, mats.get('#94A3B8', { roughness: 0.4, metalness: 0.45 }));
    tank.position.set(1.8, H + 0.9, -0.6);
    g.add(plinth, body, topRim, acBox, tank);

    for (let fl = 0; fl < floors; fl++) {
      const fy = 1.65 + fl * 2.15;
      const band = makeBox(THREE, W + 0.24, 0.18, D + 0.24, accentMat);
      band.position.set(0, fy - 0.78, -0.35);
      g.add(band);
      [-2.15, 0, 2.15].forEach((wx) => {
        if (fl === 0 && wx === 0) return;
        addFramedWindow3D(THREE, mats, g, wx, fy, D / 2 - 0.32, 1.15, 1.15, frameMat, pickWinMat());
      });
      [-1.3, 1.3].forEach((wz) => {
        addFramedWindow3D(THREE, mats, g, W / 2 + 0.02, fy, wz - 0.35, 1.05, 1.1, frameMat, pickWinMat(), Math.PI / 2);
        addFramedWindow3D(THREE, mats, g, -W / 2 - 0.02, fy, wz - 0.35, 1.05, 1.1, frameMat, pickWinMat(), -Math.PI / 2);
      });
    }
    addRecessedDoor3D(THREE, mats, g, 0, 1.25, D / 2 - 0.32, 1.4, 2.05, darkTrimMat, winLitMat);
    const canopy = makeBox(THREE, 2.6, 0.2, 1.1, accentMat);
    canopy.position.set(0, 2.45, D / 2 + 0.25);
    g.add(canopy);
  } else if (variant === 'cafe') {
    const W = 7.8;
    const D = 4.9;
    const H = 4.6;
    const body = makeBox(THREE, W, H, D, wallMat);
    body.position.set(0, H / 2 + 0.14, -0.45);
    const fascia = makeBox(THREE, W + 0.45, 0.85, D + 0.45, accentMat);
    fascia.position.set(0, H + 0.2, -0.45);
    g.add(body, fascia);
    for (let i = 0; i < 6; i++) {
      const stripe = makeBox(THREE, 1.22, 0.24, 1.25, mats.get(i % 2 === 0 ? pal.accent : '#FFFFFF', { roughness: 0.55 }));
      stripe.position.set(-3.05 + i * 1.22, 2.85, D / 2 + 0.1);
      stripe.rotation.x = 0.25;
      g.add(stripe);
    }
    addRecessedDoor3D(THREE, mats, g, 0, 1.35, D / 2 - 0.42, 1.5, 2.1, darkTrimMat, winLitMat);
    [-2.4, 2.4].forEach((wx) => addFramedWindow3D(THREE, mats, g, wx, 1.65, D / 2 - 0.42, 1.6, 1.4, frameMat, winLitMat));
    // Outdoor cafe bistro tables & glowing menu sign
    [-2.5, 2.5].forEach((tx) => {
      const tblTop = makeCyl(THREE, 0.55, 0.55, 0.08, 10, mats.get('#FFFFFF', { roughness: 0.45 }));
      tblTop.position.set(tx, 0.85, D / 2 + 0.85);
      const tblLeg = makeCyl(THREE, 0.08, 0.12, 0.72, 8, darkTrimMat);
      tblLeg.position.set(tx, 0.48, D / 2 + 0.85);
      g.add(tblTop, tblLeg);
    });
    const cup = makeCyl(THREE, 0.55, 0.42, 0.95, 10, mats.get('#D97706', { roughness: 0.45 }));
    cup.position.set(0, H + 1.1, 0.2);
    g.add(cup);
  } else if (variant === 'studio_glass') {
    const W = 7.6;
    const D = 5.0;
    const H = 9.2;
    const frameBody = makeBox(THREE, W, H, D, roofMat);
    frameBody.position.set(0, H / 2 + 0.14, -0.35);
    const glassCurtain = makeBox(THREE, W - 0.7, H - 1.1, D + 0.12, winLitMat);
    glassCurtain.position.set(0, H / 2 + 0.35, -0.35);
    g.add(frameBody, glassCurtain);
    [2.6, 4.9, 7.2].forEach((by) => {
      const mull = makeBox(THREE, W + 0.22, 0.22, D + 0.26, accentMat);
      mull.position.set(0, by, -0.35);
      g.add(mull);
    });
    const crown = makeBox(THREE, W - 1.6, 0.55, D - 1.4, accentMat);
    crown.position.set(0, H + 0.42, -0.35);
    g.add(crown);
  } else if (variant === 'bakery_shop' || variant === 'market_corner') {
    const W = 7.6;
    const D = 4.8;
    const H = 5.2;
    const body = makeBox(THREE, W, H, D, wallMat);
    body.position.set(0, H / 2 + 0.14, -0.35);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(5.6, 2.2, 4),
      roofMat
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, H + 1.2, -0.35);
    roof.castShadow = true;
    const chimney = makeBox(THREE, 0.65, 2.0, 0.65, darkTrimMat);
    chimney.position.set(2.1, H + 1.1, -1.2);
    g.add(body, roof, chimney);
    [-2.1, 0, 2.1].forEach((wx) => addFramedWindow3D(THREE, mats, g, wx, 3.85, D / 2 - 0.32, 1.1, 1.05, frameMat, pickWinMat()));
    addRecessedDoor3D(THREE, mats, g, 0, 1.32, D / 2 - 0.32, 1.5, 2.05, frameMat, accentMat);
    [-2.25, 2.25].forEach((wx) => addFramedWindow3D(THREE, mats, g, wx, 1.55, D / 2 - 0.32, 1.5, 1.3, frameMat, winLitMat));
  } else if (variant === 'flower_shop') {
    const W = 7.4;
    const D = 4.8;
    const H = 3.9;
    const baseWall = makeBox(THREE, W, 1.35, D, wallMat);
    baseWall.position.set(0, 0.8, -0.35);
    const glassHouse = makeBox(THREE, W - 0.35, H - 1.1, D - 0.35, winLitMat);
    glassHouse.position.set(0, 2.75, -0.35);
    const roofCap = makeBox(THREE, W + 0.4, 0.28, D + 0.4, accentMat);
    roofCap.position.set(0, 4.25, -0.35);
    g.add(baseWall, glassHouse, roofCap);
    for (let i = 0; i < 6; i++) {
      const awning = makeBox(THREE, 1.18, 0.2, 1.15, mats.get(i % 2 === 0 ? pal.accent : '#FFFFFF', { roughness: 0.5 }));
      awning.position.set(-2.95 + i * 1.18, 2.35, D / 2 + 0.05);
      awning.rotation.x = 0.25;
      g.add(awning);
    }
    const flowerCols = ['#F43F5E', '#FACC15', '#EC4899', '#A855F7'];
    [-2.7, -1.6, 1.6, 2.7].forEach((fx, fi) => {
      const pot = makeBox(THREE, 0.85, 0.45, 0.65, mats.get('#9A3412', { roughness: 0.75 }));
      pot.position.set(fx, 0.35, D / 2 + 0.45);
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.45, 0),
        mats.get(flowerCols[fi % flowerCols.length], { roughness: 0.55 })
      );
      bush.position.set(fx, 0.75, D / 2 + 0.45);
      g.add(pot, bush);
    });
    addRecessedDoor3D(THREE, mats, g, 0, 1.25, D / 2 - 0.35, 1.4, 1.95, darkTrimMat, winLitMat);
  } else if (variant === 'clock_tower') {
    const base = makeBox(THREE, 5.4, 1.6, 5.4, mats.get('#64748B', { roughness: 0.72 }));
    base.position.set(0, 0.9, -0.2);
    const shaft = makeBox(THREE, 3.8, 7.6, 3.8, wallMat);
    shaft.position.set(0, 5.3, -0.2);
    const band = makeBox(THREE, 4.2, 0.45, 4.2, accentMat);
    band.position.set(0, 9.2, -0.2);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.2, 3.4, 4), roofMat);
    spire.rotation.y = Math.PI / 4;
    spire.position.set(0, 11.1, -0.2);
    spire.castShadow = true;
    g.add(base, shaft, band, spire);
    const clockFaceMat = mats.get(isNight ? '#FEF9C3' : '#FFFFFF', {
      roughness: 0.25,
      emissive: isNight ? '#FDE047' : null,
      emissiveIntensity: isNight ? 1.55 : 0,
    });
    [
      [0, 7.6, 1.78, 0],
      [0, 7.6, -2.18, Math.PI],
      [1.98, 7.6, -0.2, Math.PI / 2],
      [-1.98, 7.6, -0.2, -Math.PI / 2],
    ].forEach(([cx, cy, cz, ry]) => {
      const face = makeCyl(THREE, 0.95, 0.95, 0.14, 16, clockFaceMat);
      face.rotation.x = Math.PI / 2;
      face.rotation.z = ry;
      face.position.set(cx, cy, cz);
      const rim = makeBox(THREE, 2.05, 2.05, 0.08, darkTrimMat);
      rim.rotation.y = ry;
      rim.position.set(cx, cy, cz);
      g.add(rim, face);
    });
    addRecessedDoor3D(THREE, mats, g, 0, 1.05, 2.52, 1.35, 1.75, darkTrimMat, accentMat);
  } else if (variant === 'gazebo') {
    const deck = makeCyl(THREE, 3.8, 4.1, 0.42, 6, mats.get('#CBD5E1', { roughness: 0.72 }));
    deck.position.set(0, 0.32, 0);
    g.add(deck);
    const pillarMat = mats.get('#FFFFFF', { roughness: 0.55 });
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const pil = makeCyl(THREE, 0.16, 0.2, 3.2, 8, pillarMat);
      pil.position.set(Math.cos(a) * 3.1, 2.05, Math.sin(a) * 3.1);
      g.add(pil);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.5, 2.4, 6), roofMat);
    roof.position.set(0, 4.85, 0);
    roof.castShadow = true;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), accentMat);
    finial.position.set(0, 6.1, 0);
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 10, 8),
      mats.get(isNight ? '#FEF08A' : '#FDE68A', {
        roughness: 0.2,
        emissive: isNight ? '#FBBF24' : '#F59E0B',
        emissiveIntensity: isNight ? 2.2 : 0.35,
      })
    );
    lantern.position.set(0, 3.35, 0);
    const bench = makeCyl(THREE, 1.2, 1.2, 0.45, 6, mats.get('#D97706', { roughness: 0.7 }));
    bench.position.set(0, 0.75, 0);
    g.add(roof, finial, lantern, bench);
  } else if (variant === 'playground') {
    const turf = makeBox(THREE, 8.8, 0.16, 6.0, mats.get('#4ADE80', { roughness: 0.88 }), false, true);
    turf.position.set(0, 0.22, 0.25);
    const tower = makeBox(THREE, 2.4, 3.1, 2.4, mats.get('#F59E0B', { roughness: 0.55 }));
    tower.position.set(-2.0, 1.8, -0.6);
    const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.6, 4), accentMat);
    towerRoof.rotation.y = Math.PI / 4;
    towerRoof.position.set(-2.0, 4.15, -0.6);
    const slide = makeBox(THREE, 1.15, 0.18, 3.4, mats.get('#EF4444', { roughness: 0.35 }));
    slide.position.set(-2.0, 1.35, 1.45);
    slide.rotation.x = 0.58;
    const swingTop = makeBox(THREE, 3.8, 0.22, 0.22, roofMat);
    swingTop.position.set(2.1, 3.25, -0.2);
    [-1.6, 1.6].forEach((dx) => {
      const legA = makeBox(THREE, 0.18, 3.3, 0.18, roofMat);
      legA.position.set(2.1 + dx, 1.65, -0.8);
      legA.rotation.x = 0.24;
      const legB = makeBox(THREE, 0.18, 3.3, 0.18, roofMat);
      legB.position.set(2.1 + dx, 1.65, 0.4);
      legB.rotation.x = -0.24;
      g.add(legA, legB);
    });
    [-0.65, 0.65].forEach((sx) => {
      const seat = makeBox(THREE, 0.75, 0.12, 0.45, mats.get('#38BDF8', { roughness: 0.45 }));
      seat.position.set(2.1 + sx, 1.1, -0.2);
      g.add(seat);
    });
    g.add(turf, tower, towerRoof, slide, swingTop);
  } else if (variant === 'lotus_pond') {
    const stoneRim = makeCyl(THREE, 4.2, 4.4, 0.36, 18, mats.get('#94A3B8', { roughness: 0.78 }));
    stoneRim.position.set(0, 0.24, 0.2);
    const water = makeCyl(THREE, 3.85, 3.85, 0.4, 18, mats.get(isNight ? '#0284C7' : '#38BDF8', {
      roughness: 0.12,
      metalness: 0.25,
      emissive: isNight ? '#0369A1' : null,
      emissiveIntensity: isNight ? 0.55 : 0,
    }));
    water.position.set(0, 0.25, 0.2);
    const bridge = makeBox(THREE, 1.4, 0.22, 4.6, mats.get('#9A3412', { roughness: 0.75 }));
    bridge.position.set(0, 0.62, 0.2);
    g.add(stoneRim, water, bridge);
    const padMat = mats.get('#16A34A', { roughness: 0.65 });
    const lotusMat = mats.get('#F472B6', {
      roughness: 0.4,
      emissive: isNight ? '#EC4899' : null,
      emissiveIntensity: isNight ? 0.8 : 0,
    });
    [
      [-1.8, -0.6], [-2.2, 1.2], [1.9, -0.9], [2.1, 1.3], [-1.3, 2.0], [1.5, 0.4],
    ].forEach(([lx, lz], idx) => {
      const leaf = makeCyl(THREE, 0.48, 0.48, 0.06, 10, padMat);
      leaf.position.set(lx, 0.48, lz + 0.2);
      g.add(leaf);
      if (idx % 2 === 0) {
        const flower = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.32, 6), lotusMat);
        flower.rotation.x = Math.PI;
        flower.position.set(lx, 0.66, lz + 0.2);
        g.add(flower);
      }
    });
  } else if (variant === 'xmas_tree') {
    // Giant Landmark Christmas Tree (~12.4 units tall): lush frosted tiers, spiral fairy garland, sparkling LEDs & glowing star halo
    const decorTwinkles = [];
    const decorPulses = [];
    const snowMat = mats.get('#F8FAFC', {
      roughness: 0.72,
      emissive: isNight ? '#DBEAFE' : null,
      emissiveIntensity: isNight ? 0.14 : 0,
    });
    const snowBase = makeCyl(THREE, 4.45, 4.75, 0.36, 24, snowMat);
    snowBase.position.set(0, 0.22, 0.15);
    const rimRing = makeCyl(THREE, 4.72, 4.86, 0.24, 24, mats.get('#B91C1C', { roughness: 0.42 }));
    rimRing.position.set(0, 0.18, 0.15);
    const goldTrimMat = mats.get('#FACC15', { roughness: 0.24, metalness: 0.65, emissive: '#F59E0B', emissiveIntensity: isNight ? 0.55 : 0.12 });
    const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(4.42, 0.09, 8, 28), goldTrimMat);
    skirtTrim.rotation.x = Math.PI / 2;
    skirtTrim.position.set(0, 0.4, 0.15);
    const trunk = makeCyl(THREE, 0.68, 0.88, 2.35, 12, mats.get('#78350F', { roughness: 0.85 }));
    trunk.position.set(0, 1.32, 0.15);
    g.add(rimRing, snowBase, skirtTrim, trunk);

    const pineA = mats.get('#166534', { roughness: 0.68, flatShading: true });
    const pineB = mats.get('#15803D', { roughness: 0.66, flatShading: true });
    const tiers = [
      { r: 4.25, h: 3.3, y: 3.1, mat: pineA },
      { r: 3.55, h: 2.95, y: 4.95, mat: pineB },
      { r: 2.8, h: 2.6, y: 6.7, mat: pineA },
      { r: 2.05, h: 2.3, y: 8.3, mat: pineB },
      { r: 1.28, h: 2.0, y: 9.75, mat: pineA },
    ];
    const orbCols = ['#FACC15', '#EF4444', '#38BDF8', '#EC4899', '#F8FAFC', '#A855F7'];
    tiers.forEach((tr, ti) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tr.r, tr.h, 14), tr.mat);
      cone.position.set(0, tr.y, 0.15);
      cone.castShadow = true;
      cone.receiveShadow = true;
      const frost = new THREE.Mesh(new THREE.ConeGeometry(tr.r * 1.025, 0.44, 14), snowMat);
      frost.position.set(0, tr.y - tr.h * 0.44, 0.15);
      g.add(cone, frost);

      // Glossy metallic baubles hung around each tier
      const count = 9 - ti;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + ti * 0.48;
        const cHex = orbCols[(i + ti) % orbCols.length];
        const orbMat = mats.get(cHex, {
          roughness: 0.16,
          metalness: 0.58,
          emissive: cHex,
          emissiveIntensity: isNight ? 2.15 : 0.65,
        });
        const orb = makeSphere(THREE, 0.25, 10, 10, orbMat, false, false);
        orb.position.set(
          Math.cos(ang) * (tr.r * 0.86),
          tr.y - tr.h * 0.24,
          0.15 + Math.sin(ang) * (tr.r * 0.86)
        );
        g.add(orb);
      }
    });

    // Helical golden fairy-light garland wrapping smoothly from bottom to top
    const spiralPts = [];
    const totalTurns = 4.6;
    const spiralSteps = 64;
    for (let s = 0; s <= spiralSteps; s++) {
      const u = s / spiralSteps;
      const ang = u * Math.PI * 2 * totalTurns;
      const r = 4.05 * (1 - u * 0.84) + 0.16;
      const py = 1.9 + u * 8.45;
      spiralPts.push(new THREE.Vector3(Math.cos(ang) * r, py, 0.15 + Math.sin(ang) * r));
    }
    const spiralCurve = new THREE.CatmullRomCurve3(spiralPts);
    const garlandWire = new THREE.Mesh(
      new THREE.TubeGeometry(spiralCurve, 72, 0.055, 6, false),
      mats.get('#FDE047', {
        roughness: 0.25,
        metalness: 0.5,
        emissive: '#FACC15',
        emissiveIntensity: isNight ? 2.4 : 0.8,
      })
    );
    g.add(garlandWire);

    // 8 animated phase materials for twinkling wave across 44 micro-LED fairy lights
    const ledPalette = ['#FEF08A', '#F43F5E', '#38BDF8', '#4ADE80', '#F472B6', '#FBBF24', '#E0F2FE', '#C084FC'];
    const phaseMats = ledPalette.map((hex, pi) => {
      const m = new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex),
        emissive: new THREE.Color(hex),
        emissiveIntensity: isNight ? 3.2 : 1.0,
        roughness: 0.15,
        metalness: 0.1,
      });
      decorTwinkles.push({
        mat: m,
        minIntensity: isNight ? 0.65 : 0.35,
        maxIntensity: isNight ? 4.4 : 1.5,
        speed: 0.0046 + (pi % 4) * 0.0014,
        phase: pi * 0.85,
      });
      return m;
    });

    const totalBulbs = 44;
    for (let b = 0; b < totalBulbs; b++) {
      const u = (b + 0.5) / totalBulbs;
      const pt = spiralCurve.getPointAt(u);
      const bulbMat = phaseMats[b % phaseMats.length];
      const bulb = makeSphere(THREE, 0.145, 8, 8, bulbMat, false, false);
      bulb.position.copy(pt);
      g.add(bulb);
    }

    // Crisp 5-point extruded 3D Golden Star Topper + shimmering additive halo & cross rays
    const starShape = new THREE.Shape();
    for (let p = 0; p < 10; p++) {
      const a = (p / 10) * Math.PI * 2 + Math.PI / 2;
      const rad = p % 2 === 0 ? 1.02 : 0.44;
      const sx = Math.cos(a) * rad;
      const sy = Math.sin(a) * rad;
      if (p === 0) starShape.moveTo(sx, sy);
      else starShape.lineTo(sx, sy);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    starGeo.translate(0, 0, -0.12);
    const starMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FEF9C3'),
      roughness: 0.15,
      metalness: 0.55,
      emissive: new THREE.Color('#FACC15'),
      emissiveIntensity: isNight ? 4.2 : 1.65,
    });
    decorTwinkles.push({
      mat: starMat,
      minIntensity: isNight ? 2.9 : 1.2,
      maxIntensity: isNight ? 5.2 : 2.1,
      speed: 0.0042,
      phase: 0.4,
    });
    const starMesh = new THREE.Mesh(starGeo, starMat);
    starMesh.position.set(0, 11.45, 0.15);
    g.add(starMesh);

    if (isNight) {
      const haloMat = new THREE.MeshBasicMaterial({
        color: '#FEF08A',
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const starHalo = makeSphere(THREE, 1.38, 12, 10, haloMat, false, false);
      starHalo.position.set(0, 11.45, 0.15);
      decorPulses.push({ mesh: starHalo, baseScale: 1.0, amp: 0.22, speed: 0.0045, phase: 0, spinY: 0.0012 });

      const rayMat = new THREE.MeshBasicMaterial({
        color: '#FDE047',
        transparent: true,
        opacity: 0.26,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const starRay = new THREE.Mesh(new THREE.OctahedronGeometry(1.75, 0), rayMat);
      starRay.scale.set(1.2, 1.2, 0.12);
      starRay.position.set(0, 11.45, 0.15);
      decorPulses.push({ mesh: starRay, baseScale: 1.0, amp: 0.18, speed: 0.0038, phase: 1.1, spinY: 0.0016 });

      const snowGlowMat = new THREE.MeshBasicMaterial({
        color: '#FDE68A',
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const snowGlow = new THREE.Mesh(new THREE.CircleGeometry(5.6, 28), snowGlowMat);
      snowGlow.rotation.x = -Math.PI / 2;
      snowGlow.position.set(0, 0.42, 0.15);
      decorPulses.push({ mesh: snowGlow, baseScale: 1.0, amp: 0.06, speed: 0.0028, phase: 0.6, spinY: 0 });
      g.add(starHalo, starRay, snowGlow);
    }

    // Wrapped gift boxes with crossed ribbons & bows circling tree base
    const giftColors = ['#EF4444', '#2563EB', '#FACC15', '#10B981', '#EC4899', '#8B5CF6'];
    for (let gi = 0; gi < 6; gi++) {
      const ang = (gi / 6) * Math.PI * 2 + 0.35;
      const gx = Math.cos(ang) * 2.65;
      const gz = 0.15 + Math.sin(ang) * 2.65;
      const bw = 0.94 + (gi % 2) * 0.26;
      const bh = 0.78 + ((gi + 1) % 2) * 0.26;
      const gBox = makeBox(THREE, bw, bh, bw, mats.get(giftColors[gi], { roughness: 0.38 }));
      gBox.position.set(gx, 0.39 + bh / 2, gz);
      gBox.rotation.y = ang;
      const ribA = makeBox(THREE, bw + 0.05, bh + 0.05, 0.16, goldTrimMat);
      ribA.position.copy(gBox.position);
      ribA.rotation.y = ang;
      const ribB = makeBox(THREE, 0.16, bh + 0.05, bw + 0.05, goldTrimMat);
      ribB.position.copy(gBox.position);
      ribB.rotation.y = ang;
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 6, 12), goldTrimMat);
      bow.position.set(gx, 0.42 + bh, gz);
      bow.rotation.x = Math.PI / 2;
      g.add(gBox, ribA, ribB, bow);
    }
    g.userData.decorTwinkles = decorTwinkles;
    g.userData.decorPulses = decorPulses;
    g.userData.hasDecorAnimation = true;
  } else if (variant === 'xmas_snowman') {
    // Giant Festive Snowman Monument (~10.5 units tall) with Top Hat, Red Scarf, Gift Boxes & Vintage Lantern
    const snowMat = mats.get('#FFFFFF', { roughness: 0.78 });
    const snowPlinth = makeCyl(THREE, 4.0, 4.35, 0.42, 18, mats.get('#F1F5F9', { roughness: 0.8 }));
    snowPlinth.position.set(0, 0.24, 0.15);
    const bot = makeSphere(THREE, 2.25, 16, 12, snowMat);
    bot.scale.set(1.06, 0.92, 1.06);
    bot.position.set(0, 2.25, 0.1);
    const mid = makeSphere(THREE, 1.62, 14, 10, snowMat);
    mid.position.set(0, 4.75, 0.1);
    const head = makeSphere(THREE, 1.15, 14, 10, snowMat);
    head.position.set(0, 6.9, 0.1);
    g.add(snowPlinth, bot, mid, head);

    const redMat = mats.get('#DC2626', { roughness: 0.52 });
    const scarfRing = makeCyl(THREE, 1.08, 1.12, 0.48, 14, redMat);
    scarfRing.position.set(0, 5.9, 0.1);
    const scarfTail = makeBox(THREE, 0.52, 1.9, 0.24, redMat);
    scarfTail.position.set(0.68, 4.95, 1.38);
    scarfTail.rotation.z = -0.22;
    scarfTail.rotation.x = -0.18;
    const hatMat = mats.get('#0F172A', { roughness: 0.45 });
    const hatBrim = makeCyl(THREE, 1.48, 1.48, 0.16, 16, hatMat);
    hatBrim.position.set(0, 7.9, 0.1);
    hatBrim.rotation.z = -0.06;
    const hatRibbon = makeCyl(THREE, 0.98, 0.98, 0.28, 16, redMat);
    hatRibbon.position.set(0, 8.12, 0.1);
    hatRibbon.rotation.z = -0.06;
    const hatTop = makeCyl(THREE, 0.92, 0.95, 1.35, 16, hatMat);
    hatTop.position.set(0.05, 8.85, 0.1);
    hatTop.rotation.z = -0.06;
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.95, 8),
      mats.get('#F97316', { roughness: 0.5 })
    );
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 6.88, 1.48);
    const coalMat = mats.get('#1E293B', { roughness: 0.65 });
    [-0.38, 0.38].forEach((ex) => {
      const eye = makeSphere(THREE, 0.13, 8, 8, coalMat);
      eye.position.set(ex, 7.22, 1.15);
      g.add(eye);
    });
    [5.3, 4.6, 3.9].forEach((by) => {
      const btn = makeSphere(THREE, 0.16, 8, 8, coalMat);
      btn.position.set(0, by, 1.65);
      g.add(btn);
    });
    const twigMat = mats.get('#78350F', { roughness: 0.85 });
    [-1, 1].forEach((sd) => {
      const arm = makeCyl(THREE, 0.1, 0.12, 2.35, 6, twigMat);
      arm.position.set(sd * 2.15, 5.15, 0.1);
      arm.rotation.z = sd * 1.05;
      const mitten = makeSphere(THREE, 0.32, 8, 8, redMat);
      mitten.position.set(sd * 3.15, 5.75, 0.1);
      g.add(arm, mitten);
    });
    const lampPost = makeCyl(THREE, 0.12, 0.15, 4.4, 8, hatMat);
    lampPost.position.set(-3.1, 2.4, 1.7);
    const lanternGlass = makeBox(
      THREE,
      0.58,
      0.72,
      0.58,
      mats.get('#FEF08A', { emissive: '#FACC15', emissiveIntensity: isNight ? 2.5 : 1.0 }),
      false,
      false
    );
    lanternGlass.position.set(-3.1, 4.7, 1.7);
    const miniPine = makeCone(THREE, 1.15, 2.9, 8, mats.get('#15803D', { roughness: 0.76 }));
    miniPine.position.set(3.05, 1.75, -0.8);
    g.add(scarfRing, scarfTail, hatBrim, hatRibbon, hatTop, nose, lampPost, lanternGlass, miniPine);
  } else if (variant === 'xmas_sleigh') {
    // Sculpted Curved Crimson & Gold Santa Sleigh + Plush Santa + Organic Smooth Reindeer & Sparkles
    const decorTwinkles = [];
    const decorPulses = [];
    const snowMat = mats.get('#F8FAFC', {
      roughness: 0.72,
      emissive: isNight ? '#DBEAFE' : null,
      emissiveIntensity: isNight ? 0.14 : 0,
    });
    const snowMound = makeCyl(THREE, 5.25, 5.55, 0.28, 28, snowMat, false, true);
    snowMound.scale.set(1.02, 1, 0.64);
    snowMound.position.set(0.15, 0.16, 0.2);
    g.add(snowMound);

    const redMat = mats.get('#DC2626', { roughness: 0.3, metalness: 0.12 });
    const darkRedMat = mats.get('#991B1B', { roughness: 0.42 });
    const velvetSeatMat = mats.get('#065F46', { roughness: 0.85 });
    const furMat = mats.get('#F8FAFC', { roughness: 0.9 });
    const goldMat = mats.get('#FACC15', {
      roughness: 0.2,
      metalness: 0.72,
      emissive: '#F59E0B',
      emissiveIntensity: isNight ? 0.48 : 0.1,
    });

    // Smooth S-curve Sleigh Side Cheeks (ExtrudeGeometry)
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(-3.45, 0.85);
    cheekShape.bezierCurveTo(-3.95, 1.55, -3.95, 2.55, -3.55, 2.95);
    cheekShape.bezierCurveTo(-3.15, 3.05, -2.65, 2.35, -2.05, 1.95);
    cheekShape.bezierCurveTo(-1.45, 1.65, -0.75, 1.65, -0.25, 2.05);
    cheekShape.bezierCurveTo(0.15, 2.35, 0.45, 2.38, 0.45, 1.75);
    cheekShape.bezierCurveTo(0.45, 1.15, 0.05, 0.75, -0.55, 0.72);
    cheekShape.lineTo(-2.95, 0.72);
    cheekShape.quadraticCurveTo(-3.3, 0.72, -3.45, 0.85);
    cheekShape.closePath();

    const cheekGeo = new THREE.ExtrudeGeometry(cheekShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.06,
      bevelSegments: 3,
      curveSegments: 20,
    });
    cheekGeo.translate(0, 0, -0.09);

    [-0.96, 1.36].forEach((cz) => {
      const cheek = new THREE.Mesh(cheekGeo, redMat);
      cheek.castShadow = true;
      cheek.receiveShadow = true;
      cheek.position.set(0, 0, cz);
      g.add(cheek);

      // Curved gold gunwale rim along upper sleigh cheek
      const rimCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.55, 2.98, cz),
        new THREE.Vector3(-2.85, 2.55, cz),
        new THREE.Vector3(-1.85, 1.85, cz),
        new THREE.Vector3(-0.65, 1.82, cz),
        new THREE.Vector3(0.35, 2.18, cz),
      ]);
      const rimTube = new THREE.Mesh(new THREE.TubeGeometry(rimCurve, 26, 0.075, 8, false), goldMat);
      g.add(rimTube);

      // Graceful scrolled golden runner
      const runnerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.65, 0.56, cz),
        new THREE.Vector3(-3.2, 0.34, cz),
        new THREE.Vector3(-0.35, 0.34, cz),
        new THREE.Vector3(0.55, 0.48, cz),
        new THREE.Vector3(1.02, 0.92, cz),
        new THREE.Vector3(0.86, 1.24, cz),
        new THREE.Vector3(0.54, 1.12, cz),
      ]);
      const runner = new THREE.Mesh(new THREE.TubeGeometry(runnerCurve, 34, 0.085, 8, false), goldMat);
      runner.castShadow = true;
      g.add(runner);

      const strutBack = makeCyl(THREE, 0.07, 0.07, 0.55, 8, goldMat);
      strutBack.position.set(-2.95, 0.62, cz);
      strutBack.rotation.z = 0.14;
      const strutFront = makeCyl(THREE, 0.07, 0.07, 0.55, 8, goldMat);
      strutFront.position.set(-0.35, 0.62, cz);
      strutFront.rotation.z = -0.14;
      g.add(strutBack, strutFront);
    });

    // Sleigh floor cabin, curved backrest, bow hood & plush tufted seat
    const sleighFloor = makeBox(THREE, 3.35, 0.24, 2.15, darkRedMat);
    sleighFloor.position.set(-1.55, 0.92, 0.2);
    const sleighBackRest = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.26, 20, 1, false, 0, Math.PI), redMat);
    sleighBackRest.rotation.y = Math.PI / 2;
    sleighBackRest.rotation.x = Math.PI / 2;
    sleighBackRest.position.set(-3.38, 2.1, 0.2);
    const frontApron = makeCyl(THREE, 1.08, 1.08, 1.25, 20, redMat);
    frontApron.scale.set(0.55, 1, 1.02);
    frontApron.position.set(-0.15, 1.48, 0.2);
    const frontHood = makeCyl(THREE, 1.06, 1.06, 0.16, 20, goldMat);
    frontHood.scale.set(0.56, 1, 1.04);
    frontHood.position.set(-0.15, 2.12, 0.2);
    const plushSeat = makeBox(THREE, 1.35, 0.45, 2.04, velvetSeatMat);
    plushSeat.position.set(-1.3, 1.28, 0.2);
    g.add(sleighFloor, sleighBackRest, frontApron, frontHood, plushSeat);

    // Friendly Santa Claus seated warmly in front bench holding golden reins
    const santaSkin = mats.get('#FDE2C8', { roughness: 0.65 });
    const bootMat = mats.get('#1E293B', { roughness: 0.45 });
    const santaTorso = makeSphere(THREE, 0.56, 14, 12, redMat);
    santaTorso.scale.set(0.95, 1.12, 1.05);
    santaTorso.position.set(-1.12, 1.85, 0.2);
    const beltRing = makeCyl(THREE, 0.54, 0.56, 0.16, 14, bootMat);
    beltRing.position.set(-1.12, 1.72, 0.2);
    const buckle = makeBox(THREE, 0.1, 0.22, 0.24, goldMat);
    buckle.position.set(-0.6, 1.72, 0.2);
    const santaHead = makeSphere(THREE, 0.34, 12, 10, santaSkin);
    santaHead.position.set(-1.05, 2.58, 0.2);
    const santaBeard = makeSphere(THREE, 0.3, 12, 10, furMat);
    santaBeard.scale.set(0.85, 1.12, 0.95);
    santaBeard.position.set(-0.84, 2.38, 0.2);
    const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 8, 16), furMat);
    hatBrim.rotation.x = Math.PI / 2;
    hatBrim.position.set(-1.06, 2.8, 0.2);
    const hatCone = makeCone(THREE, 0.32, 0.68, 12, redMat);
    hatCone.position.set(-1.16, 3.12, 0.2);
    hatCone.rotation.z = 0.26;
    const hatPom = makeSphere(THREE, 0.12, 8, 8, furMat);
    hatPom.position.set(-1.32, 3.44, 0.2);
    [-0.4, 0.8].forEach((az) => {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.36, 6, 10), redMat);
      arm.rotation.z = 1.05;
      arm.position.set(-0.76, 1.98, az);
      const glove = makeSphere(THREE, 0.13, 8, 8, furMat);
      glove.position.set(-0.48, 1.92, az);
      g.add(arm, glove);
    });
    g.add(santaTorso, beltRing, buckle, santaHead, santaBeard, hatBrim, hatCone, hatPom);

    // Quilted burgundy velvet gift sack + ribboned presents behind Santa
    const sackMat = mats.get('#7F1D1D', { roughness: 0.7 });
    const sackMain = makeSphere(THREE, 0.92, 14, 12, sackMat);
    sackMain.scale.set(1.02, 1.16, 1.08);
    sackMain.position.set(-2.5, 1.92, 0.2);
    const sackTop = makeCyl(THREE, 0.36, 0.22, 0.32, 12, sackMat);
    sackTop.position.set(-2.55, 2.95, 0.2);
    const sackTie = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 6, 14), goldMat);
    sackTie.rotation.x = Math.PI / 2;
    sackTie.position.set(-2.55, 2.82, 0.2);
    g.add(sackMain, sackTop, sackTie);

    const giftBoxes = [
      { x: -2.05, y: 1.55, z: -0.45, w: 0.72, h: 0.68, c: '#2563EB' },
      { x: -1.95, y: 1.52, z: 0.85, w: 0.68, h: 0.62, c: '#10B981' },
      { x: -2.65, y: 2.38, z: 0.78, w: 0.56, h: 0.54, c: '#EC4899' },
      { x: -2.68, y: 2.42, z: -0.42, w: 0.58, h: 0.54, c: '#F59E0B' },
    ];
    giftBoxes.forEach((gb, idx) => {
      const box = makeBox(THREE, gb.w, gb.h, gb.w, mats.get(gb.c, { roughness: 0.36 }));
      box.position.set(gb.x, gb.y, gb.z);
      box.rotation.y = idx * 0.45;
      const rib = makeBox(THREE, gb.w + 0.04, gb.h + 0.04, 0.12, goldMat);
      rib.position.copy(box.position);
      rib.rotation.y = box.rotation.y;
      g.add(box, rib);
    });

    // Twin warm brass coach lanterns mounted on sleigh prow
    const lanternGlassMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FEF9C3'),
      emissive: new THREE.Color('#FDE047'),
      emissiveIntensity: isNight ? 3.8 : 1.1,
      roughness: 0.15,
    });
    decorTwinkles.push({
      mat: lanternGlassMat,
      minIntensity: isNight ? 2.8 : 0.9,
      maxIntensity: isNight ? 4.6 : 1.3,
      speed: 0.005,
      phase: 0.2,
    });
    [-0.98, 1.38].forEach((lz) => {
      const post = makeCyl(THREE, 0.045, 0.055, 0.42, 8, goldMat);
      post.position.set(0.32, 2.32, lz);
      const glass = makeCyl(THREE, 0.14, 0.11, 0.26, 8, lanternGlassMat, false, false);
      glass.position.set(0.32, 2.58, lz);
      const cap = makeCone(THREE, 0.18, 0.16, 8, goldMat);
      cap.position.set(0.32, 2.76, lz);
      g.add(post, glass, cap);
      if (isNight) {
        const lHalo = makeSphere(
          THREE,
          0.42,
          10,
          8,
          new THREE.MeshBasicMaterial({
            color: '#FDE68A',
            transparent: true,
            opacity: 0.28,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
          false,
          false
        );
        lHalo.position.copy(glass.position);
        decorPulses.push({ mesh: lHalo, baseScale: 1.0, amp: 0.16, speed: 0.0042, phase: lz, spinY: 0 });
        g.add(lHalo);
      }
    });

    // Twin Organic Smooth Reindeer with branching curved antlers, jingle-bell collars & Rudolph glow
    const deerCoatMat = mats.get('#A16207', { roughness: 0.58 });
    const deerBellyMat = mats.get('#FEF3C7', { roughness: 0.72 });
    const antlerMat = mats.get('#FDE68A', { roughness: 0.45 });
    const eyeMat = mats.get('#0F172A', { roughness: 0.15, metalness: 0.3 });
    const hoofMat = mats.get('#1E293B', { roughness: 0.38 });
    const collarMat = mats.get('#DC2626', { roughness: 0.35 });

    [
      { x: 2.85, z: -0.78, isRudolph: true },
      { x: 2.58, z: 1.14, isRudolph: false },
    ].forEach((rd, rIdx) => {
      const deer = new THREE.Group();
      deer.position.set(rd.x, 0, rd.z);

      // Smooth rounded capsule torso & chest ruff
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.88, 8, 16), deerCoatMat);
      torso.rotation.z = Math.PI / 2;
      torso.scale.set(1.06, 1.0, 0.94);
      torso.position.set(0, 1.38, 0);
      torso.castShadow = true;
      const chestRuff = makeSphere(THREE, 0.34, 12, 10, deerBellyMat);
      chestRuff.scale.set(0.85, 1.08, 0.85);
      chestRuff.position.set(0.42, 1.44, 0);
      const tailTuft = makeSphere(THREE, 0.15, 8, 8, deerBellyMat);
      tailTuft.scale.set(1.2, 0.9, 0.8);
      tailTuft.position.set(-0.68, 1.56, 0);

      // Smooth curved neck + rounded head + soft muzzle
      const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.56, 6, 12), deerCoatMat);
      neck.position.set(0.62, 1.98, 0);
      neck.rotation.z = -0.44;
      neck.castShadow = true;

      const dHead = makeSphere(THREE, 0.28, 14, 12, deerCoatMat);
      dHead.scale.set(1.36, 0.96, 0.92);
      dHead.position.set(0.92, 2.48, 0);
      dHead.castShadow = true;
      const muzzle = makeSphere(THREE, 0.18, 12, 10, deerBellyMat);
      muzzle.scale.set(1.22, 0.84, 0.86);
      muzzle.position.set(1.2, 2.4, 0);

      // Ears & expressive glossy eyes
      [-0.22, 0.22].forEach((ez) => {
        const ear = makeSphere(THREE, 0.12, 8, 8, deerCoatMat);
        ear.scale.set(0.55, 1.45, 0.72);
        ear.position.set(0.76, 2.66, ez);
        ear.rotation.z = 0.55;
        ear.rotation.x = ez > 0 ? 0.35 : -0.35;
        const eye = makeSphere(THREE, 0.055, 8, 8, eyeMat, false, false);
        eye.position.set(1.06, 2.55, ez * 0.92);
        deer.add(ear, eye);
      });

      // Red festive collar + 3 golden jingle bells
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), collarMat);
      collar.rotation.y = Math.PI / 2;
      collar.rotation.z = -0.44;
      collar.position.set(0.58, 1.82, 0);
      [-0.16, 0, 0.16].forEach((bz, bi) => {
        const bell = makeSphere(THREE, 0.065, 8, 8, goldMat, false, false);
        bell.position.set(0.78 - Math.abs(bz) * 0.2, 1.66 + bi * 0.02, bz);
        deer.add(bell);
      });

      // Glowing Rudolph Nose + soft additive halo
      if (rd.isRudolph) {
        const rudolphMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#F87171'),
          emissive: new THREE.Color('#EF4444'),
          emissiveIntensity: isNight ? 3.8 : 1.4,
          roughness: 0.15,
        });
        decorTwinkles.push({
          mat: rudolphMat,
          minIntensity: isNight ? 2.6 : 1.1,
          maxIntensity: isNight ? 4.8 : 1.7,
          speed: 0.006,
          phase: 0.5,
        });
        const rNose = makeSphere(THREE, 0.135, 12, 10, rudolphMat, false, false);
        rNose.position.set(1.38, 2.44, 0);
        deer.add(rNose);
        if (isNight) {
          const noseHalo = makeSphere(
            THREE,
            0.34,
            10,
            8,
            new THREE.MeshBasicMaterial({
              color: '#EF4444',
              transparent: true,
              opacity: 0.34,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            }),
            false,
            false
          );
          noseHalo.position.copy(rNose.position);
          decorPulses.push({ mesh: noseHalo, baseScale: 1.0, amp: 0.24, speed: 0.0055, phase: 0, spinY: 0 });
          deer.add(noseHalo);
        }
      } else {
        const blkNose = makeSphere(THREE, 0.095, 8, 8, hoofMat, false, false);
        blkNose.position.set(1.37, 2.43, 0);
        deer.add(blkNose);
      }

      // Graceful curved multi-tine antlers (TubeGeometry)
      [-1, 1].forEach((side) => {
        const beamCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.84, 2.7, side * 0.12),
          new THREE.Vector3(0.78, 3.05, side * 0.24),
          new THREE.Vector3(0.68, 3.38, side * 0.34),
          new THREE.Vector3(0.75, 3.62, side * 0.28),
        ]);
        const tineACurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.78, 3.05, side * 0.24),
          new THREE.Vector3(0.98, 3.24, side * 0.32),
        ]);
        const tineBCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.71, 3.28, side * 0.32),
          new THREE.Vector3(0.88, 3.52, side * 0.42),
        ]);
        deer.add(
          new THREE.Mesh(new THREE.TubeGeometry(beamCurve, 12, 0.036, 6, false), antlerMat),
          new THREE.Mesh(new THREE.TubeGeometry(tineACurve, 6, 0.025, 5, false), antlerMat),
          new THREE.Mesh(new THREE.TubeGeometry(tineBCurve, 6, 0.024, 5, false), antlerMat)
        );
      });

      // Slender tapered articulated legs + hooves in lively trot stance
      [
        { lx: -0.46, lz: -0.18, tilt: rIdx === 0 ? 0.22 : -0.14 },
        { lx: -0.46, lz: 0.18, tilt: rIdx === 0 ? -0.14 : 0.2 },
        { lx: 0.44, lz: -0.18, tilt: rIdx === 0 ? -0.26 : 0.18 },
        { lx: 0.44, lz: 0.18, tilt: rIdx === 0 ? 0.18 : -0.22 },
      ].forEach((lg) => {
        const legGrp = new THREE.Group();
        legGrp.position.set(lg.lx, 1.15, lg.lz);
        legGrp.rotation.z = lg.tilt;
        const legMesh = makeCyl(THREE, 0.085, 0.06, 0.96, 8, deerCoatMat);
        legMesh.position.y = -0.44;
        const hoof = makeCyl(THREE, 0.068, 0.08, 0.14, 8, hoofMat);
        hoof.position.y = -0.94;
        legGrp.add(legMesh, hoof);
        deer.add(legGrp);
      });

      deer.add(torso, chestRuff, tailTuft, neck, dHead, muzzle, collar);
      g.add(deer);

      // Curved golden reins connecting Santa's hands smoothly to each reindeer's collar
      const reinSideZ = rd.z < 0.2 ? -0.34 : 0.74;
      const reinCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.48, 1.92, reinSideZ),
        new THREE.Vector3(0.95, 1.48, (reinSideZ + rd.z) * 0.5),
        new THREE.Vector3(rd.x + 0.58, 1.82, rd.z),
      ]);
      const reinTube = new THREE.Mesh(new THREE.TubeGeometry(reinCurve, 22, 0.032, 6, false), goldMat);
      g.add(reinTube);

      // Harness trace bar connecting sleigh prow to reindeer chests
      const traceCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.35, 1.32, rd.z * 0.55 + 0.1),
        new THREE.Vector3(1.5, 1.18, rd.z * 0.85),
        new THREE.Vector3(rd.x + 0.42, 1.42, rd.z),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(traceCurve, 16, 0.035, 6, false), goldMat));
    });

    // Sparkly twinkling fairy-light string along sleigh rim & night snow aura
    const sleighBulbCols = ['#FEF08A', '#F43F5E', '#38BDF8', '#4ADE80'];
    const sleighLedMats = sleighBulbCols.map((hex, idx) => {
      const lm = new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex),
        emissive: new THREE.Color(hex),
        emissiveIntensity: isNight ? 3.2 : 0.9,
        roughness: 0.15,
      });
      decorTwinkles.push({
        mat: lm,
        minIntensity: isNight ? 0.7 : 0.35,
        maxIntensity: isNight ? 4.3 : 1.4,
        speed: 0.0052 + idx * 0.001,
        phase: idx * 1.1,
      });
      return lm;
    });
    const fairyCoords = [
      [-3.4, 2.85, -0.96], [-2.5, 2.25, -0.96], [-1.5, 1.8, -0.96], [-0.4, 1.9, -0.96],
      [-3.4, 2.85, 1.36], [-2.5, 2.25, 1.36], [-1.5, 1.8, 1.36], [-0.4, 1.9, 1.36],
      [0.95, 1.48, -0.55], [1.75, 1.42, -0.68], [0.95, 1.48, 0.95], [1.75, 1.42, 1.05],
    ];
    fairyCoords.forEach(([fx, fy, fz], fi) => {
      const fb = makeSphere(THREE, 0.1, 8, 8, sleighLedMats[fi % sleighLedMats.length], false, false);
      fb.position.set(fx, fy, fz);
      g.add(fb);
    });

    if (isNight) {
      const sleighAuraMat = new THREE.MeshBasicMaterial({
        color: '#FDE68A',
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const sleighAura = new THREE.Mesh(new THREE.CircleGeometry(4.9, 28), sleighAuraMat);
      sleighAura.rotation.x = -Math.PI / 2;
      sleighAura.scale.set(1.12, 0.72, 1);
      sleighAura.position.set(0.2, 0.33, 0.2);
      decorPulses.push({ mesh: sleighAura, baseScale: 1.0, amp: 0.06, speed: 0.003, phase: 0.4, spinY: 0 });
      g.add(sleighAura);
    }

    g.userData.decorTwinkles = decorTwinkles;
    g.userData.decorPulses = decorPulses;
    g.userData.hasDecorAnimation = true;
  } else {
    // Cozy Residential Cottage
    const W = 7.2;
    const D = 4.8;
    const H = 3.8;
    const body = makeBox(THREE, W, H, D, wallMat);
    body.position.set(0, H / 2 + 0.14, -0.35);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(5.4, 2.35, 4),
      mats.get(pal.roof, { roughness: 0.65, flatShading: true })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, H + 1.25, -0.35);
    roof.castShadow = true;
    const porch = makeBox(THREE, 2.6, 0.22, 1.2, accentMat);
    porch.position.set(0, 2.45, D / 2 + 0.18);
    g.add(body, roof, porch);
    addRecessedDoor3D(THREE, mats, g, 0, 1.28, D / 2 - 0.32, 1.35, 2.0, frameMat, accentMat);
    [-2.1, 2.1].forEach((wx) => addFramedWindow3D(THREE, mats, g, wx, 1.65, D / 2 - 0.32, 1.25, 1.2, frameMat, pickWinMat()));
  }

  if (isNight) {
    const frontSpill = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 16),
      new THREE.MeshBasicMaterial({
        color: variant === 'studio_glass' ? 0xfef08a : 0xfbbf24,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    frontSpill.rotation.x = -Math.PI / 2;
    frontSpill.position.set(0, 0.165, 3.1);
    g.add(frontSpill);
  }

  return g;
}

/**
 * Tạo vòm bầu trời (Sky Dome) gradient bình minh / ngày / hoàng hôn / đêm sao nhấp nháy
 */
function buildSkyDome(THREE) {
  const geo = new THREE.SphereGeometry(285, 32, 20);
  const uniforms = {
    uTopColor: { value: new THREE.Color('#0284C7') },
    uHorizonColor: { value: new THREE.Color('#BAE6FD') },
    uBottomColor: { value: new THREE.Color('#63C13B') },
    uSunColor: { value: new THREE.Color('#FEF08A') },
    uSunDir: { value: new THREE.Vector3(0.55, 0.42, -0.72).normalize() },
    uSunsetGlow: { value: 0.0 },
    uNightFactor: { value: 0.0 },
    uTime: { value: 0.0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uSunsetGlow;
      uniform float uNightFactor;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -1.0, 1.0);
        vec3 col;
        if (h >= 0.0) {
          float t = pow(clamp(h, 0.0, 1.0), 0.58);
          col = mix(uHorizonColor, uTopColor, t);
        } else {
          float b = pow(clamp(-h, 0.0, 1.0), 0.48);
          col = mix(uHorizonColor, uBottomColor, b);
        }

        // Warm horizon band for dawn / sunset
        float horizonBand = exp(-abs(h) * 8.0) * uSunsetGlow;
        col = mix(col, uSunColor, clamp(horizonBand * 0.52, 0.0, 0.65));

        // Sun / Moon atmospheric disc glow
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float sunHalo = pow(sunDot, 22.0) * (0.45 + uSunsetGlow * 0.45);
        float sunDisc = smoothstep(0.9972, 0.9992, sunDot);
        col += uSunColor * (sunHalo * 0.5 + sunDisc * (1.0 - uNightFactor * 0.35));

        // Crisp procedural stars at night above horizon
        if (uNightFactor > 0.08 && h > 0.03) {
          vec2 uv = vec2(atan(dir.z, dir.x) * 32.0, asin(clamp(dir.y, -1.0, 1.0)) * 58.0);
          vec2 id = floor(uv);
          vec2 f = fract(uv) - 0.5;
          float rnd = hash21(id);
          if (rnd > 0.915) {
            float d = length(f - vec2(fract(rnd * 17.3) - 0.5, fract(rnd * 31.7) - 0.5) * 0.45);
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.6 + rnd * 40.0);
            float star = smoothstep(0.14, 0.02, d) * twinkle * smoothstep(0.03, 0.16, h) * uNightFactor;
            col += vec3(0.92, 0.96, 1.0) * star * 1.15;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return { mesh, uniforms, mat };
}

/**
 * Dựng nhân vật Chibi 3D đầu to thân nhỏ chi tiết cao
 * - Tai, lông mày, mắt long lanh, má hồng
 * - 12 kiểu tóc có tóc mái & khối đuôi/bím rõ nét
 * - Trang phục phân lớp (cổ áo, gile, họa tiết tim/sao, váy xếp ly, giày sneaker đế trắng)
 * - Thân người mềm mại (Capsule/Lathe) phân biệt rõ Bố / Mẹ / Con cái
 * - 12 kiểu tóc mềm mại tự nhiên, không viền đen, không khối vuông cứng
 * - 7 phụ kiện đội đầu / đeo cổ / ba lô chi tiết
 */
function buildChibiCharacter3D(THREE, mats, shadowTex, member, isMe) {
  const root = new THREE.Group();
  const isDad = member.role === 'Bố' || member.id === 'dad';
  const isMom = member.role === 'Mẹ' || member.id === 'mom';
  const isKid = !isDad && !isMom;
  const bodyScale = isDad ? 1.15 : isMom ? 1.07 : 0.9;

  // Soft round contact shadow disc beneath feet
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 1.55),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: isMe ? 0.58 : 0.42 })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.04;
  root.add(contactShadow);

  const bodyRoot = new THREE.Group();
  bodyRoot.scale.setScalar(bodyScale);
  root.add(bodyRoot);

  const skinToneHex = member.skinTone || (isDad ? '#FAD3AC' : '#FFE3C6');
  const skinMat = mats.get(skinToneHex, { roughness: 0.90 });
  const shirtMat = mats.get(member.shirtColor || '#38BDF8', { roughness: 0.72 });
  const pantsMat = mats.get(member.pantsColor || '#334155', { roughness: 0.76 });
  const shoeMat = mats.get(isDad ? '#475569' : isMom ? '#EC4899' : '#EF4444', { roughness: 0.48 });
  const soleMat = mats.get('#FFFFFF', { roughness: 0.42 });
  const hairMat = mats.get(member.hairColor || '#1E293B', { roughness: 0.52 });
  const whiteMat = mats.get('#FFFFFF', { roughness: 0.62 });

  // Soft sculpted legs pivoted at hip (y = 0.48)
  const hipSpacing = isDad ? 0.175 : isMom ? 0.15 : 0.155;
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-hipSpacing, 0.48, 0);
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(hipSpacing, 0.48, 0);

  const pStyle = member.pantsStyle || 'pants';
  const makeLegParts = (pivot) => {
    const legGeo = new THREE.CapsuleGeometry(isDad ? 0.108 : 0.098, 0.18, 6, 12);
    const legMesh = new THREE.Mesh(legGeo, pStyle === 'skirt' || pStyle === 'shorts' ? skinMat : pantsMat);
    legMesh.position.y = -0.17;
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;

    const sockBand = makeCyl(THREE, 0.104, 0.102, 0.06, 12, whiteMat);
    sockBand.position.y = -0.32;

    // Rounded organic sneaker / shoe (Capsule + rounded toe sphere)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.39, 0.05);
    const shoeBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.13, 6, 12), shoeMat);
    shoeBody.rotation.x = Math.PI / 2;
    shoeBody.scale.set(1.0, 1.0, 0.72);
    shoeBody.castShadow = true;
    const shoeSole = new THREE.Mesh(new THREE.CapsuleGeometry(0.122, 0.135, 6, 12), soleMat);
    shoeSole.rotation.x = Math.PI / 2;
    shoeSole.scale.set(1.0, 1.0, 0.34);
    shoeSole.position.y = -0.055;
    shoeGroup.add(shoeBody, shoeSole);
    if (isKid) {
      const toeCap = makeSphere(THREE, 0.095, 10, 8, whiteMat);
      toeCap.scale.set(1.0, 0.65, 0.85);
      toeCap.position.set(0, -0.02, 0.12);
      shoeGroup.add(toeCap);
    }

    pivot.add(legMesh, sockBand, shoeGroup);
  };
  makeLegParts(leftLegPivot);
  makeLegParts(rightLegPivot);
  bodyRoot.add(leftLegPivot, rightLegPivot);

  // Upper torso group (organic LatheGeometry silhouette differentiated for Bố / Mẹ / Con)
  const upperGroup = new THREE.Group();
  upperGroup.position.set(0, 0.48, 0);
  bodyRoot.add(upperGroup);

  if (pStyle === 'skirt' || isMom) {
    if (pStyle === 'skirt') {
      const skirtPts = [
        new THREE.Vector2(0.01, -0.12),
        new THREE.Vector2(0.42, -0.11),
        new THREE.Vector2(0.36, 0.02),
        new THREE.Vector2(0.24, 0.17),
        new THREE.Vector2(0.01, 0.17),
      ];
      const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 18), pantsMat);
      skirt.scale.set(1.04, 1.0, 0.86);
      skirt.castShadow = true;
      skirt.receiveShadow = true;
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.025, 8, 18), whiteMat);
      trim.rotation.x = Math.PI / 2;
      trim.scale.set(1.04, 0.86, 1.0);
      trim.position.y = -0.1;
      upperGroup.add(skirt, trim);
    } else {
      const hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.14, 8, 14), pantsMat);
      hips.rotation.z = Math.PI / 2;
      hips.scale.set(0.82, 1.0, 0.72);
      hips.position.y = 0.07;
      hips.castShadow = true;
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.028, 8, 18), mats.get('#A855F7', { roughness: 0.45 }));
      belt.rotation.x = Math.PI / 2;
      belt.scale.set(1.18, 0.82, 1.0);
      belt.position.y = 0.16;
      upperGroup.add(hips, belt);
    }
  } else {
    const hips = new THREE.Mesh(new THREE.CapsuleGeometry(isDad ? 0.25 : 0.23, isDad ? 0.16 : 0.13, 8, 14), pantsMat);
    hips.rotation.z = Math.PI / 2;
    hips.scale.set(0.76, 1.0, 0.76);
    hips.position.y = 0.07;
    hips.castShadow = true;
    const belt = new THREE.Mesh(new THREE.TorusGeometry(isDad ? 0.245 : 0.225, 0.028, 8, 18), mats.get('#78350F', { roughness: 0.55 }));
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.2, 0.84, 1.0);
    belt.position.y = 0.15;
    const buckle = makeSphere(THREE, 0.055, 8, 8, mats.get('#FACC15', { roughness: 0.28, metalness: 0.55 }));
    buckle.scale.set(1.1, 0.9, 0.45);
    buckle.position.set(0, 0.15, 0.205);
    upperGroup.add(hips, belt, buckle);
  }

  // Smooth sculpted Lathe torso
  const torsoPts = isDad
    ? [
        new THREE.Vector2(0.01, 0.13),
        new THREE.Vector2(0.27, 0.15),
        new THREE.Vector2(0.295, 0.34),
        new THREE.Vector2(0.325, 0.54),
        new THREE.Vector2(0.25, 0.65),
        new THREE.Vector2(0.01, 0.67),
      ]
    : isMom
      ? [
          new THREE.Vector2(0.01, 0.13),
          new THREE.Vector2(0.25, 0.15),
          new THREE.Vector2(0.22, 0.32),
          new THREE.Vector2(0.265, 0.51),
          new THREE.Vector2(0.21, 0.63),
          new THREE.Vector2(0.01, 0.65),
        ]
      : [
          new THREE.Vector2(0.01, 0.13),
          new THREE.Vector2(0.265, 0.15),
          new THREE.Vector2(0.275, 0.34),
          new THREE.Vector2(0.245, 0.53),
          new THREE.Vector2(0.19, 0.62),
          new THREE.Vector2(0.01, 0.64),
        ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 20), shirtMat);
  torso.scale.set(1.06, 1.0, 0.78);
  torso.castShadow = true;
  torso.receiveShadow = true;
  upperGroup.add(torso);

  // Soft neck bridge connecting torso cleanly to chibi head
  const neck = makeCyl(THREE, 0.095, 0.115, 0.16, 12, skinMat);
  neck.position.y = 0.69;
  upperGroup.add(neck);

  // Curved Shirt accent patterns (collar / star / heart / stripe / vest)
  const pat = member.shirtPattern || 'collar';
  if (pat === 'stripe') {
    const stripeRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 20), whiteMat);
    stripeRing.rotation.x = Math.PI / 2;
    stripeRing.scale.set(1.12, 0.84, 1.0);
    stripeRing.position.y = 0.36;
    upperGroup.add(stripeRing);
  } else if (pat === 'star' || pat === 'heart') {
    const badgeCol = pat === 'star' ? '#FACC15' : '#F472B6';
    const badge = makeSphere(THREE, 0.088, 10, 8, mats.get(badgeCol, { roughness: 0.36, emissive: badgeCol, emissiveIntensity: 0.22 }));
    badge.scale.set(1.05, 1.05, 0.45);
    badge.position.set(0, 0.41, 0.22);
    upperGroup.add(badge);
  } else if (pat === 'vest') {
    const vestMat = mats.get('#1E293B', { roughness: 0.68 });
    [-0.14, 0.14].forEach((vx) => {
      const lapel = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.28, 6, 10), vestMat);
      lapel.scale.set(0.95, 1.0, 0.6);
      lapel.position.set(vx, 0.39, 0.13);
      lapel.rotation.z = vx < 0 ? -0.12 : 0.12;
      upperGroup.add(lapel);
    });
    const tie = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.28, 8), mats.get('#EF4444', { roughness: 0.45 }));
    tie.rotation.x = Math.PI;
    tie.position.set(0, 0.4, 0.225);
    upperGroup.add(tie);
  } else {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.036, 8, 16), whiteMat);
    collar.rotation.x = Math.PI / 2 + 0.12;
    collar.scale.set(1.1, 0.88, 1.0);
    collar.position.set(0, 0.61, 0.02);
    const button = makeSphere(THREE, 0.032, 8, 6, mats.get('#FACC15', { roughness: 0.38 }));
    button.position.set(0, 0.48, 0.23);
    upperGroup.add(collar, button);
  }

  // Smooth Rounded Arms pivoted at shoulders
  const shoulderX = isDad ? 0.38 : isMom ? 0.31 : 0.32;
  const shoulderY = isDad ? 0.56 : 0.53;
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-shoulderX, shoulderY, 0);
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(shoulderX, shoulderY, 0);
  [
    [leftArmPivot, -1],
    [rightArmPivot, 1],
  ].forEach(([ap, side]) => {
    const shoulderCap = makeSphere(THREE, isDad ? 0.115 : 0.095, 10, 8, shirtMat);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(isDad ? 0.088 : 0.078, 0.19, 6, 12), shirtMat);
    arm.position.set(side * 0.02, -0.14, 0);
    arm.rotation.z = side * 0.1;
    arm.castShadow = true;
    const hand = makeSphere(THREE, isDad ? 0.092 : 0.085, 10, 8, skinMat);
    hand.position.set(side * 0.035, -0.31, 0.02);
    ap.add(shoulderCap, arm, hand);
  });
  upperGroup.add(leftArmPivot, rightArmPivot);

  // Cute Soft Chibi Head (higher relative proportion for Kids!)
  const headGroup = new THREE.Group();
  const headScale = isKid ? 1.05 : isMom ? 0.96 : 0.94;
  headGroup.position.set(0, isDad ? 1.12 : 1.08, 0);
  headGroup.scale.setScalar(headScale);
  upperGroup.add(headGroup);

  const head = makeSphere(THREE, 0.46, 20, 16, skinMat);
  head.scale.set(1.06, 0.97, 1.01);
  headGroup.add(head);

  // Soft sculpted Ears + Optional Mom pearl earrings
  [-0.46, 0.46].forEach((ex) => {
    const ear = makeSphere(THREE, 0.105, 10, 8, skinMat);
    ear.scale.set(0.6, 0.98, 0.72);
    ear.position.set(ex, -0.02, 0.01);
    headGroup.add(ear);
    if (isMom) {
      const pearl = makeSphere(THREE, 0.042, 8, 8, mats.get('#FEF3C7', { roughness: 0.25, metalness: 0.2, emissive: '#FDE68A', emissiveIntensity: 0.15 }));
      pearl.position.set(ex * 1.02, -0.11, 0.04);
      headGroup.add(pearl);
    }
  });

  // Customizable eyes, cheeks, mouth & face accessories
  const eyeStyle = member.eyeStyle || (isMom || member.role === 'Con gái' ? 'lashes' : 'classic');
  const eyeColorHex = member.eyeColor || '#1E293B';
  const mouthStyle = member.mouthStyle || 'smile';
  const cheekStyle = member.cheekStyle || 'blush';
  const faceAccessory = member.faceAccessory !== undefined ? member.faceAccessory : isDad ? 'mustache' : 'none';

  const eyeMat = mats.get(eyeColorHex, { roughness: 0.16 });
  const darkEyeMat = mats.get('#0F172A', { roughness: 0.18 });
  const cheekMat = mats.get('#FDA4AF', { roughness: 0.78 });
  const freckleMat = mats.get('#B45309', { roughness: 0.85 });
  const browMat = hairMat;

  [-0.165, 0.165].forEach((ex, idx) => {
    const isRightEye = idx === 1;
    if (eyeStyle === 'happy' || (eyeStyle === 'wink' && isRightEye)) {
      const happyCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ex - 0.06, 0.005, 0.435),
        new THREE.Vector3(ex, 0.048, 0.455),
        new THREE.Vector3(ex + 0.06, 0.005, 0.435),
      ]);
      const arc = new THREE.Mesh(new THREE.TubeGeometry(happyCurve, 10, 0.015, 6, false), darkEyeMat);
      headGroup.add(arc);
    } else {
      const eyeR = eyeStyle === 'sparkle' ? 0.082 : isKid ? 0.074 : 0.068;
      const eye = makeSphere(THREE, eyeR, 10, 10, eyeMat, false, false);
      eye.scale.set(0.92, eyeStyle === 'cool' ? 0.88 : 1.24, 0.65);
      eye.position.set(ex, eyeStyle === 'cool' ? 0.008 : 0.02, 0.425);
      headGroup.add(eye);

      if (eyeStyle === 'cool') {
        const lid = makeBox(THREE, 0.15, 0.045, 0.05, skinMat, false, false);
        lid.position.set(ex, 0.052, 0.448);
        headGroup.add(lid);
      } else {
        const sparkle = makeSphere(THREE, eyeStyle === 'sparkle' ? 0.028 : 0.024, 8, 8, mats.get('#FFFFFF', { emissive: '#FFFFFF', emissiveIntensity: 0.55 }), false, false);
        sparkle.position.set(ex - 0.018, 0.052, 0.468);
        const sparkle2 = makeSphere(THREE, eyeStyle === 'sparkle' ? 0.016 : 0.012, 6, 6, mats.get('#FFFFFF', { emissive: '#FFFFFF', emissiveIntensity: 0.45 }), false, false);
        sparkle2.position.set(ex + 0.02, -0.01, 0.465);
        headGroup.add(sparkle, sparkle2);
      }

      if (eyeStyle === 'lashes' || (eyeStyle === 'sparkle' && (isMom || member.role === 'Con gái'))) {
        const lash = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.045, 4, 6), darkEyeMat);
        lash.position.set(ex + (ex < 0 ? -0.06 : 0.06), 0.068, 0.44);
        lash.rotation.z = ex < 0 ? 0.65 : -0.65;
        headGroup.add(lash);
      }
    }

    const browCurve = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.085, 4, 8), browMat);
    browCurve.rotation.z = Math.PI / 2 + (eyeStyle === 'cool' ? (ex < 0 ? -0.14 : 0.14) : ex < 0 ? 0.1 : -0.1);
    browCurve.position.set(ex, 0.145, 0.43);
    headGroup.add(browCurve);

    if (cheekStyle === 'blush') {
      const cheek = makeSphere(THREE, isKid ? 0.076 : 0.064, 10, 8, cheekMat, false, false);
      cheek.scale.set(1.25, 0.65, 0.42);
      cheek.position.set(ex * 1.56, -0.085, 0.395);
      headGroup.add(cheek);
    } else if (cheekStyle === 'freckles') {
      [[-0.03, 0.01], [0, -0.015], [0.03, 0.012]].forEach(([fx, fy]) => {
        const dot = makeSphere(THREE, 0.014, 6, 6, freckleMat, false, false);
        dot.position.set(ex * 1.48 + fx, -0.08 + fy, 0.432);
        headGroup.add(dot);
      });
    }
  });

  const nose = makeSphere(THREE, 0.036, 8, 6, mats.get('#FDBA74', { roughness: 0.62 }), false, false);
  nose.position.set(0, -0.028, 0.468);
  headGroup.add(nose);

  const lipMat = mats.get(isMom ? '#F43F5E' : '#BE123C', { roughness: 0.45 });
  if (mouthStyle === 'grin') {
    const mouthOpen = makeSphere(THREE, 0.056, 10, 8, lipMat, false, false);
    mouthOpen.scale.set(1.35, 0.72, 0.4);
    mouthOpen.position.set(0, -0.125, 0.448);
    const teeth = makeBox(THREE, 0.095, 0.025, 0.02, whiteMat, false, false);
    teeth.position.set(0, -0.108, 0.462);
    headGroup.add(mouthOpen, teeth);
  } else if (mouthStyle === 'cat') {
    const catCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.078, -0.105, 0.436),
      new THREE.Vector3(-0.04, -0.132, 0.452),
      new THREE.Vector3(0, -0.108, 0.458),
      new THREE.Vector3(0.04, -0.132, 0.452),
      new THREE.Vector3(0.078, -0.105, 0.436),
    ]);
    headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(catCurve, 14, 0.013, 6, false), lipMat));
  } else if (mouthStyle === 'surprised') {
    const oRing = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.012, 8, 14), lipMat);
    oRing.position.set(0, -0.125, 0.454);
    headGroup.add(oRing);
  } else {
    const dipY = mouthStyle === 'gentle' ? -0.118 : -0.132;
    const spanX = mouthStyle === 'gentle' ? 0.055 : 0.075;
    const smileCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-spanX, -0.105, 0.438),
      new THREE.Vector3(0, dipY, 0.455),
      new THREE.Vector3(spanX, -0.105, 0.438),
    ]);
    headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 10, 0.013, 6, false), lipMat));
  }

  if (faceAccessory === 'mustache' || faceAccessory === 'beard_neat') {
    const stacheCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.12, -0.085, 0.442),
      new THREE.Vector3(-0.05, -0.055, 0.466),
      new THREE.Vector3(0, -0.066, 0.472),
      new THREE.Vector3(0.05, -0.055, 0.466),
      new THREE.Vector3(0.12, -0.085, 0.442),
    ]);
    const stache = new THREE.Mesh(new THREE.TubeGeometry(stacheCurve, 12, 0.024, 7, false), hairMat);
    headGroup.add(stache);
    if (faceAccessory === 'beard_neat') {
      const chinBeard = makeSphere(THREE, 0.14, 10, 8, hairMat, false, false);
      chinBeard.scale.set(1.3, 0.9, 0.72);
      chinBeard.position.set(0, -0.25, 0.34);
      headGroup.add(chinBeard);
    }
  } else if (faceAccessory === 'glasses_round') {
    const rimMat = mats.get('#334155', { roughness: 0.25, metalness: 0.6 });
    const bridge = makeBox(THREE, 0.14, 0.018, 0.02, rimMat, false, false);
    bridge.position.set(0, 0.03, 0.475);
    [-0.165, 0.165].forEach((gx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.014, 8, 18), rimMat);
      ring.position.set(gx, 0.02, 0.47);
      headGroup.add(ring);
    });
    headGroup.add(bridge);
  } else if (faceAccessory === 'glasses_cool' && (member.outfit || '') !== '🕶️') {
    const coolMat = mats.get('#0F172A', { roughness: 0.15, metalness: 0.5 });
    const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.16, 4, 8), coolMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.05, 0.475);
    [-0.17, 0.17].forEach((lx) => {
      const lens = makeSphere(THREE, 0.115, 10, 8, coolMat);
      lens.scale.set(1.1, 0.72, 0.3);
      lens.position.set(lx, 0.025, 0.468);
      headGroup.add(lens);
    });
    headGroup.add(bridge);
  }

  // ==================== SOFT SCULPTED NATURAL HAIRSTYLES (12 STYLES — ABOVE BROWS/EYES) ====================
  const hStyle = member.hairStyle || 'short';
  const hairCap = makeSphere(THREE, 0.485, 22, 16, hairMat);
  hairCap.scale.set(1.04, 0.84, 1.02);
  hairCap.position.set(0, 0.175, -0.09);
  headGroup.add(hairCap);

  // Soft side temple strands tucked beside ears so face & eyes stay completely open
  [-0.435, 0.435].forEach((tx) => {
    const temple = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(tx * 0.88, 0.24, 0.12),
          new THREE.Vector3(tx, 0.08, 0.05),
          new THREE.Vector3(tx * 0.96, -0.08, 0.02),
        ]),
        8,
        0.068,
        8,
        false
      ),
      hairMat
    );
    temple.castShadow = true;
    headGroup.add(temple);
  });

  // Helper to build flowing arched bang locks kept cleanly at high hairline (y >= 0.24, zero eye overlap)
  const addSoftArchStrand = (pts, radius = 0.075) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const lock = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, radius, 8, false), hairMat);
    lock.castShadow = true;
    headGroup.add(lock);
  };

  if (hStyle === 'sidepart') {
    addSoftArchStrand(
      [
        [-0.36, 0.24, 0.25],
        [-0.1, 0.35, 0.35],
        [0.2, 0.34, 0.32],
        [0.41, 0.2, 0.15],
      ],
      0.095
    );
    addSoftArchStrand(
      [
        [-0.14, 0.36, 0.31],
        [-0.29, 0.29, 0.26],
        [-0.41, 0.17, 0.13],
      ],
      0.072
    );
  } else if (hStyle === 'undercut') {
    const quiffCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.39, -0.18),
      new THREE.Vector3(0.0, 0.51, 0.08),
      new THREE.Vector3(0.08, 0.42, 0.32),
    ]);
    const quiff = new THREE.Mesh(new THREE.TubeGeometry(quiffCurve, 12, 0.165, 10, false), hairMat);
    quiff.scale.set(1.25, 0.86, 1.0);
    quiff.castShadow = true;
    headGroup.add(quiff);
  } else {
    // Soft feathered parted curtain bangs arched smoothly away from center forehead (keeps brows/eyes 100% clear)
    addSoftArchStrand(
      [
        [-0.02, 0.36, 0.33],
        [-0.2, 0.32, 0.31],
        [-0.39, 0.21, 0.16],
      ],
      0.078
    );
    addSoftArchStrand(
      [
        [0.02, 0.36, 0.33],
        [0.2, 0.32, 0.31],
        [0.39, 0.21, 0.16],
      ],
      0.078
    );
    const crownSoft = makeSphere(THREE, 0.16, 12, 10, hairMat);
    crownSoft.scale.set(1.65, 0.65, 0.85);
    crownSoft.position.set(0, 0.38, 0.18);
    headGroup.add(crownSoft);
  }

  if (hStyle === 'short') {
    const backNape = makeSphere(THREE, 0.38, 14, 10, hairMat);
    backNape.scale.set(1.1, 0.68, 0.72);
    backNape.position.set(0, -0.02, -0.26);
    headGroup.add(backNape);
  } else if (hStyle === 'spiky') {
    // Smooth tapered swept-up hair locks (replaces rigid sharp cones)
    [
      [[-0.22, 0.38, 0.08], [-0.28, 0.52, 0.05], [-0.32, 0.62, -0.02]],
      [[-0.07, 0.42, 0.16], [-0.08, 0.58, 0.14], [-0.09, 0.7, 0.04]],
      [[0.1, 0.42, 0.15], [0.13, 0.58, 0.11], [0.16, 0.69, 0.01]],
      [[0.24, 0.38, 0.06], [0.3, 0.52, 0.02], [0.34, 0.61, -0.05]],
      [[0, 0.4, -0.14], [0, 0.56, -0.18], [0, 0.66, -0.24]],
    ].forEach((pts) => addSoftArchStrand(pts, 0.088));
  } else if (hStyle === 'long' || hStyle === 'wavy' || hStyle === 'bob') {
    // Organic curved Lathe back veil + smooth side draping locks (zero square slabs!)
    const veilH = hStyle === 'bob' ? 0.52 : 0.88;
    const veilPts = [
      new THREE.Vector2(0.01, -veilH),
      new THREE.Vector2(hStyle === 'bob' ? 0.52 : 0.56, -veilH + 0.08),
      new THREE.Vector2(0.5, -veilH * 0.42),
      new THREE.Vector2(0.49, 0.14),
      new THREE.Vector2(0.01, 0.28),
    ];
    const backVeil = new THREE.Mesh(new THREE.LatheGeometry(veilPts, 18, Math.PI * 0.58, Math.PI * 0.84), hairMat);
    backVeil.position.set(0, 0.06, -0.04);
    backVeil.castShadow = true;
    headGroup.add(backVeil);

    // Flowing side locks curved along neck/shoulders
    [-0.43, 0.43].forEach((sx) => {
      const sideCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.18, 0.02),
        new THREE.Vector3(sx * 1.06, -0.12, -0.05),
        new THREE.Vector3(sx * (hStyle === 'wavy' ? 1.14 : 1.04), hStyle === 'bob' ? -0.34 : -0.58, -0.1),
      ]);
      const sideStrand = new THREE.Mesh(new THREE.TubeGeometry(sideCurve, 12, 0.115, 8, false), hairMat);
      sideStrand.castShadow = true;
      headGroup.add(sideStrand);
      if (hStyle === 'wavy') {
        const curlTip = makeSphere(THREE, 0.155, 10, 8, hairMat);
        curlTip.position.set(sx * 1.1, -0.58, -0.12);
        headGroup.add(curlTip);
      }
    });
  } else if (hStyle === 'pigtails') {
    [-0.5, 0.5].forEach((px) => {
      const tie = makeSphere(THREE, 0.075, 8, 8, mats.get('#F43F5E', { roughness: 0.42 }));
      tie.position.set(px * 0.88, 0.16, -0.04);
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(px * 0.88, 0.14, -0.05),
        new THREE.Vector3(px * 1.12, -0.04, -0.08),
        new THREE.Vector3(px * 1.16, -0.3, -0.12),
      ]);
      const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 10, 0.135, 10, false), hairMat);
      const tip = makeSphere(THREE, 0.135, 10, 8, hairMat);
      tip.position.set(px * 1.16, -0.32, -0.12);
      tail.castShadow = true;
      headGroup.add(tie, tail, tip);
    });
  } else if (hStyle === 'bun') {
    [-0.36, 0.36].forEach((px) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.035, 8, 16), mats.get('#EF4444', { roughness: 0.45 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(px, 0.39, -0.04);
      const puff = makeSphere(THREE, 0.21, 14, 10, hairMat);
      puff.scale.set(1.02, 0.92, 1.02);
      puff.position.set(px, 0.49, -0.06);
      headGroup.add(ring, puff);
    });
  } else if (hStyle === 'ponytail') {
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.036, 8, 14), mats.get('#EC4899', { roughness: 0.42 }));
    tie.position.set(0, 0.24, -0.45);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.24, -0.46),
      new THREE.Vector3(0, 0.12, -0.64),
      new THREE.Vector3(0, -0.18, -0.68),
      new THREE.Vector3(0, -0.44, -0.6),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.14, 10, false), hairMat);
    const tip = makeSphere(THREE, 0.13, 10, 8, hairMat);
    tip.position.set(0, -0.46, -0.6);
    tail.castShadow = true;
    headGroup.add(tie, tail, tip);
  } else if (hStyle === 'curly') {
    [
      [-0.36, 0.34, 0.12],
      [0.36, 0.34, 0.12],
      [0, 0.5, 0.08],
      [-0.45, 0.06, -0.06],
      [0.45, 0.06, -0.06],
      [-0.25, 0.44, -0.22],
      [0.25, 0.44, -0.22],
      [-0.35, -0.14, -0.22],
      [0.35, -0.14, -0.22],
      [0, 0.18, -0.42],
    ].forEach(([cx, cy, cz]) => {
      const curl = makeSphere(THREE, 0.21, 12, 10, hairMat);
      curl.position.set(cx, cy, cz);
      headGroup.add(curl);
    });
  } else if (hStyle === 'braids') {
    [-0.46, 0.46].forEach((bx) => {
      [0.04, -0.13, -0.3, -0.46].forEach((by, bi) => {
        const seg = makeSphere(THREE, 0.108 - bi * 0.012, 10, 8, hairMat);
        seg.scale.set(1.0, 1.15, 0.92);
        seg.position.set(bx, by, -0.04);
        headGroup.add(seg);
      });
      const bow = makeSphere(THREE, 0.065, 8, 8, mats.get('#EC4899', { roughness: 0.4 }));
      bow.position.set(bx, -0.56, -0.04);
      headGroup.add(bow);
    });
  }

  // Detailed Hat / Accessory 3D (smooth rounded capsules/cylinders)
  const outfit = member.outfit || '';
  if (outfit === '👑') {
    const goldMat = mats.get('#FACC15', { roughness: 0.22, metalness: 0.65 });
    const crownBand = makeCyl(THREE, 0.28, 0.24, 0.16, 12, goldMat);
    crownBand.position.set(0, 0.56, 0);
    headGroup.add(crownBand);
    for (let a = 0; a < 5; a++) {
      const ang = (a * Math.PI * 2) / 5;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 8), goldMat);
      tip.position.set(Math.sin(ang) * 0.22, 0.71, Math.cos(ang) * 0.22);
      headGroup.add(tip);
    }
    const gem = makeSphere(THREE, 0.065, 8, 8, mats.get('#EF4444', { emissive: '#EF4444', emissiveIntensity: 0.35 }));
    gem.position.set(0, 0.58, 0.26);
    headGroup.add(gem);
  } else if (outfit === '🧢') {
    const cap = makeSphere(THREE, 0.5, 16, 10, mats.get('#2563EB', { roughness: 0.58 }));
    cap.scale.set(1.06, 0.56, 1.06);
    cap.position.set(0, 0.31, -0.02);
    const visor = makeCyl(THREE, 0.34, 0.36, 0.055, 16, mats.get('#1D4ED8', { roughness: 0.52 }));
    visor.scale.set(1.0, 1.0, 0.78);
    visor.position.set(0, 0.26, 0.38);
    const topBtn = makeSphere(THREE, 0.06, 8, 8, whiteMat);
    topBtn.position.set(0, 0.58, -0.02);
    headGroup.add(cap, visor, topBtn);
  } else if (outfit === '🎩') {
    const brim = makeCyl(THREE, 0.48, 0.48, 0.06, 18, mats.get('#1E293B', { roughness: 0.48 }));
    brim.position.set(0, 0.46, 0);
    const band = makeCyl(THREE, 0.3, 0.29, 0.1, 18, mats.get('#EF4444', { roughness: 0.45 }));
    band.position.set(0, 0.54, 0);
    const top = makeCyl(THREE, 0.29, 0.27, 0.42, 18, mats.get('#0F172A', { roughness: 0.48 }));
    top.position.set(0, 0.72, 0);
    headGroup.add(brim, band, top);
  } else if (outfit === '🎀') {
    const bowMat = mats.get('#EC4899', { roughness: 0.4 });
    const lWing = makeSphere(THREE, 0.12, 10, 8, bowMat);
    lWing.scale.set(1.3, 0.85, 0.55);
    lWing.position.set(-0.15, 0.52, 0.12);
    lWing.rotation.z = 0.25;
    const rWing = makeSphere(THREE, 0.12, 10, 8, bowMat);
    rWing.scale.set(1.3, 0.85, 0.55);
    rWing.position.set(0.15, 0.52, 0.12);
    rWing.rotation.z = -0.25;
    const knot = makeSphere(THREE, 0.075, 8, 8, mats.get('#BE185D', { roughness: 0.38 }));
    knot.position.set(0, 0.52, 0.14);
    headGroup.add(lWing, rWing, knot);
  } else if (outfit === '🕶️') {
    const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.16, 4, 8), mats.get('#0F172A', { roughness: 0.25 }));
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.06, 0.47);
    [-0.17, 0.17].forEach((lx) => {
      const lens = makeSphere(THREE, 0.12, 10, 8, mats.get('#1E293B', { roughness: 0.15, metalness: 0.45 }));
      lens.scale.set(1.1, 0.75, 0.32);
      lens.position.set(lx, 0.03, 0.465);
      headGroup.add(lens);
    });
    headGroup.add(bridge);
  } else if (outfit === '🧣') {
    const scarfMat = mats.get('#EF4444', { roughness: 0.76 });
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 8, 18), scarfMat);
    wrap.rotation.x = Math.PI / 2;
    wrap.position.set(0, 0.64, 0);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.24, 6, 8), scarfMat);
    tail.position.set(0.15, 0.46, 0.22);
    tail.rotation.z = -0.18;
    upperGroup.add(wrap, tail);
  } else if (outfit === '🎒') {
    const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.22, 8, 12), mats.get('#F97316', { roughness: 0.65 }));
    pack.scale.set(1.1, 1.0, 0.68);
    pack.position.set(0, 0.38, -0.28);
    const pocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.08, 6, 10), mats.get('#FACC15', { roughness: 0.62 }));
    pocket.scale.set(1.05, 0.85, 0.5);
    pocket.position.set(0, 0.28, -0.4);
    upperGroup.add(pack, pocket);
  }

  root.userData = {
    bodyRoot,
    upperGroup,
    headGroup,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    contactShadow,
    targetYaw: 0,
    currentYaw: 0,
  };

  return root;
}

/**
 * Dựng NPC Người Nước Ngoài 3D (Mr. Alex & Ms. Emma) đi dạo học Speaking
 */
function buildForeignNpc3D(THREE, mats, shadowTex, npc) {
  const isFemale = npc.gender === 'female';
  const proxyMember = {
    id: npc.id,
    name: npc.name,
    role: isFemale ? 'Mẹ' : 'Bố',
    hairStyle: isFemale ? 'wavy' : 'sidepart',
    hairColor: isFemale ? '#B45309' : '#CA8A04',
    shirtColor: isFemale ? '#EC4899' : '#2563EB',
    shirtPattern: isFemale ? 'heart' : 'collar',
    pantsColor: isFemale ? '#F8FAFC' : '#78716C',
    pantsStyle: isFemale ? 'skirt' : 'pants',
    outfit: isFemale ? '🎀' : '🕶️',
  };
  return buildChibiCharacter3D(THREE, mats, shadowTex, proxyMember, false);
}

/**
 * Helper tạo khối bo tròn mềm (ExtrudeGeometry + Bevel) cho Robot hoạt hình
 */
function makeRoundedExtrude(THREE, width, height, radius, depth, bevel, mat) {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.9, hh * 0.9);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 8,
  });
  geo.center();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Dựng Robot Giúp Đỡ 3D phong cách nhân vật hoạt hình mềm mại, sinh động, chiều cao tương đương các con (~1.88 đơn vị)
 * - Skins: 'doraemon' (Mèo máy tròn trĩnh + chong chóng tre), 'doraemi' (Mèo vàng nơ đỏ + túi hồng), 'gundam' (SD Chibi Mecha bo tròn), 'walle' (Pixar WALL-E bo góc)
 */
function buildHelperRobot3D(THREE, mats, shadowTex, skin, bannerTex) {
  const root = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  const actor = new THREE.Group();
  root.add(actor);

  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  let propeller = null;
  let ribbonBow = null;

  const whiteMat = mats.get('#FFFFFF', { roughness: 0.42 });
  const darkMat = mats.get('#1E293B', { roughness: 0.35 });
  const goldMat = mats.get('#FACC15', { roughness: 0.22, metalness: 0.55 });
  const shineWhiteMat = mats.get('#FFFFFF', { emissive: '#FFFFFF', emissiveIntensity: 0.55, roughness: 0.15 });

  if (skin === 'doraemon') {
    const blueMat = mats.get('#0EA5E9', { roughness: 0.32 });
    const redMat = mats.get('#EF4444', { roughness: 0.36 });

    // Soft oval cartoon paws grounded at y = 0
    [-0.18, 0.18].forEach((fx) => {
      const foot = makeSphere(THREE, 0.165, 14, 10, whiteMat);
      foot.scale.set(1.0, 0.52, 1.32);
      foot.position.set(fx, 0.085, 0.05);
      actor.add(foot);
    });

    // Plump pear-shaped Lathe cartoon body (y = 0.13 .. 1.00)
    const bodyPts = [
      new THREE.Vector2(0.01, 0.13),
      new THREE.Vector2(0.32, 0.15),
      new THREE.Vector2(0.43, 0.36),
      new THREE.Vector2(0.42, 0.62),
      new THREE.Vector2(0.34, 0.88),
      new THREE.Vector2(0.24, 1.0),
      new THREE.Vector2(0.01, 1.02),
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 20), blueMat);
    body.castShadow = true;
    body.receiveShadow = true;

    // Soft bulging belly + crescent 4D pocket
    const belly = makeSphere(THREE, 0.335, 16, 12, whiteMat);
    belly.scale.set(1.02, 1.04, 0.52);
    belly.position.set(0, 0.56, 0.26);

    const pocketArch = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.022, 8, 18, Math.PI), mats.get('#38BDF8', { roughness: 0.4 }));
    pocketArch.rotation.z = Math.PI;
    pocketArch.position.set(0, 0.53, 0.435);
    const pocketTop = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.35, 4, 8), mats.get('#38BDF8', { roughness: 0.4 }));
    pocketTop.rotation.z = Math.PI / 2;
    pocketTop.position.set(0, 0.53, 0.435);

    // Cute red bobtail at the back
    const tail = makeSphere(THREE, 0.085, 10, 8, redMat);
    tail.position.set(0, 0.32, -0.44);

    // Vivid red collar + shiny gold bell
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.042, 10, 20), redMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.01;
    const bell = makeSphere(THREE, 0.075, 12, 10, goldMat);
    bell.position.set(0, 0.96, 0.29);
    const bellRing = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.014, 6, 14), goldMat);
    bellRing.rotation.x = Math.PI / 2;
    bellRing.position.set(0, 0.96, 0.29);

    // Big expressive cartoon head (center y = 1.44, top crown ~1.89 — matches kids!)
    const head = makeSphere(THREE, 0.45, 22, 16, blueMat);
    head.scale.set(1.04, 0.99, 1.0);
    head.position.y = 1.44;
    const face = makeSphere(THREE, 0.385, 18, 14, whiteMat);
    face.scale.set(1.03, 0.92, 0.58);
    face.position.set(0, 1.40, 0.245);

    // Cherry-red shiny nose + highlight
    const nose = makeSphere(THREE, 0.062, 12, 10, redMat);
    nose.position.set(0, 1.46, 0.465);
    const noseGlint = makeSphere(THREE, 0.018, 6, 6, shineWhiteMat, false, false);
    noseGlint.position.set(-0.02, 1.485, 0.515);

    // Friendly smile & whiskers
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.015, 6, 16, Math.PI * 0.8), darkMat);
    smile.rotation.z = Math.PI * 1.1;
    smile.position.set(0, 1.35, 0.435);
    const philtrum = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.09, 4, 6), darkMat);
    philtrum.position.set(0, 1.36, 0.455);

    [-1, 1].forEach((side) => {
      [-0.14, 0, 0.14].forEach((ang, wi) => {
        const whisk = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.16, 4, 6), darkMat);
        whisk.rotation.z = Math.PI / 2 + side * (ang - 0.04);
        whisk.position.set(side * 0.22, 1.40 - (wi - 1) * 0.048, 0.43);
        actor.add(whisk);
      });
    });

    // Large cartoon oval eyes with pupils & twin sparkles
    [-0.088, 0.088].forEach((ex) => {
      const eyeW = makeSphere(THREE, 0.088, 12, 10, whiteMat);
      eyeW.scale.set(0.86, 1.18, 0.52);
      eyeW.position.set(ex, 1.56, 0.405);
      const pupil = makeSphere(THREE, 0.036, 10, 8, darkMat, false, false);
      pupil.scale.set(0.9, 1.2, 0.7);
      pupil.position.set(ex * 0.72, 1.56, 0.445);
      const glint = makeSphere(THREE, 0.015, 6, 6, shineWhiteMat, false, false);
      glint.position.set(ex * 0.72 - 0.012, 1.585, 0.468);
      actor.add(eyeW, pupil, glint);
    });

    // Playful Bamboo Copter (Take-copter) spinning on top of head
    const copterStem = makeCyl(THREE, 0.025, 0.032, 0.09, 8, goldMat);
    copterStem.position.set(0, 1.90, 0);
    propeller = new THREE.Group();
    propeller.position.set(0, 1.95, 0);
    const blade = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.34, 4, 8), goldMat);
    blade.rotation.z = Math.PI / 2;
    const hub = makeSphere(THREE, 0.042, 8, 8, redMat);
    propeller.add(blade, hub);
    actor.add(copterStem, propeller);

    actor.add(body, belly, pocketArch, pocketTop, tail, collar, bell, bellRing, head, face, nose, noseGlint, smile, philtrum);

    leftArmPivot.position.set(-0.41, 0.87, 0);
    rightArmPivot.position.set(0.41, 0.87, 0);
    [
      [leftArmPivot, -1],
      [rightArmPivot, 1],
    ].forEach(([ap, side]) => {
      const shoulderCap = makeSphere(THREE, 0.1, 10, 8, blueMat);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.24, 6, 12), blueMat);
      arm.position.set(side * 0.04, -0.17, 0);
      arm.rotation.z = side * 0.18;
      arm.castShadow = true;
      const hand = makeSphere(THREE, 0.105, 12, 10, whiteMat);
      hand.position.set(side * 0.08, -0.35, 0.02);
      ap.add(shoulderCap, arm, hand);
    });
  } else if (skin === 'doraemi') {
    const yellowMat = mats.get('#FACC15', { roughness: 0.34 });
    const collarBlueMat = mats.get('#0EA5E9', { roughness: 0.34 });
    const bowRedMat = mats.get('#EF4444', { roughness: 0.34 });
    const bowDarkRedMat = mats.get('#DC2626', { roughness: 0.38 });
    const pinkMat = mats.get('#F472B6', { roughness: 0.38 });
    const cheekMat = mats.get('#FDA4AF', { roughness: 0.72 });

    // Soft white oval paws grounded at y = 0
    [-0.18, 0.18].forEach((fx) => {
      const foot = makeSphere(THREE, 0.16, 14, 10, whiteMat);
      foot.scale.set(1.0, 0.52, 1.32);
      foot.position.set(fx, 0.085, 0.05);
      actor.add(foot);
    });

    // Plump golden-yellow pear-shaped Lathe cartoon body (y = 0.13 .. 1.00)
    const bodyPts = [
      new THREE.Vector2(0.01, 0.13),
      new THREE.Vector2(0.32, 0.15),
      new THREE.Vector2(0.43, 0.36),
      new THREE.Vector2(0.42, 0.62),
      new THREE.Vector2(0.34, 0.88),
      new THREE.Vector2(0.24, 1.0),
      new THREE.Vector2(0.01, 1.02),
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 20), yellowMat);
    body.castShadow = true;
    body.receiveShadow = true;

    // White belly + signature Doraemi checkered/pink-trimmed 4D pocket
    const belly = makeSphere(THREE, 0.335, 16, 12, whiteMat);
    belly.scale.set(1.02, 1.04, 0.52);
    belly.position.set(0, 0.56, 0.26);

    const pocketFill = makeSphere(THREE, 0.175, 14, 10, pinkMat);
    pocketFill.scale.set(1.04, 0.82, 0.32);
    pocketFill.position.set(0, 0.47, 0.405);
    const pocketArch = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.022, 8, 18, Math.PI), bowRedMat);
    pocketArch.rotation.z = Math.PI;
    pocketArch.position.set(0, 0.53, 0.438);
    const pocketTop = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.35, 4, 8), bowRedMat);
    pocketTop.rotation.z = Math.PI / 2;
    pocketTop.position.set(0, 0.53, 0.438);

    // Cute red tulip-flower tail at the back
    const tailStem = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.12, 4, 6), mats.get('#22C55E', { roughness: 0.5 }));
    tailStem.rotation.x = -0.65;
    tailStem.position.set(0, 0.32, -0.43);
    const tailFlower = makeSphere(THREE, 0.082, 10, 8, bowRedMat);
    tailFlower.scale.set(1.0, 1.15, 0.85);
    tailFlower.position.set(0, 0.35, -0.50);

    // Sky-blue collar + shiny gold bell
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.042, 10, 20), collarBlueMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.01;
    const bell = makeSphere(THREE, 0.075, 12, 10, goldMat);
    bell.position.set(0, 0.96, 0.29);
    const bellRing = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.014, 6, 14), goldMat);
    bellRing.rotation.x = Math.PI / 2;
    bellRing.position.set(0, 0.96, 0.29);

    // Round golden-yellow head (center y = 1.44) + crisp white face mask
    const head = makeSphere(THREE, 0.445, 22, 16, yellowMat);
    head.scale.set(1.04, 0.99, 1.0);
    head.position.y = 1.44;
    const face = makeSphere(THREE, 0.382, 18, 14, whiteMat);
    face.scale.set(1.03, 0.92, 0.58);
    face.position.set(0, 1.40, 0.245);

    // Pink-red shiny nose + highlight + rosy cheeks
    const nose = makeSphere(THREE, 0.056, 12, 10, pinkMat);
    nose.position.set(0, 1.46, 0.465);
    const noseGlint = makeSphere(THREE, 0.017, 6, 6, shineWhiteMat, false, false);
    noseGlint.position.set(-0.018, 1.482, 0.51);

    [-0.22, 0.22].forEach((cx) => {
      const cheek = makeSphere(THREE, 0.068, 10, 8, cheekMat, false, false);
      cheek.scale.set(1.25, 0.72, 0.35);
      cheek.position.set(cx, 1.38, 0.405);
      actor.add(cheek);
    });

    // Sweet smile & fine whiskers
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.015, 6, 16, Math.PI * 0.8), darkMat);
    smile.rotation.z = Math.PI * 1.1;
    smile.position.set(0, 1.35, 0.435);
    const philtrum = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.088, 4, 6), darkMat);
    philtrum.position.set(0, 1.36, 0.455);

    [-1, 1].forEach((side) => {
      [-0.14, 0.14].forEach((ang, wi) => {
        const whisk = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.15, 4, 6), darkMat);
        whisk.rotation.z = Math.PI / 2 + side * (ang - 0.04);
        whisk.position.set(side * 0.22, 1.41 - wi * 0.055, 0.425);
        actor.add(whisk);
      });
    });

    // Large cartoon oval eyes + delicate curved eyelashes + twin sparkles
    [-0.088, 0.088].forEach((ex) => {
      const eyeW = makeSphere(THREE, 0.088, 12, 10, whiteMat);
      eyeW.scale.set(0.86, 1.18, 0.52);
      eyeW.position.set(ex, 1.56, 0.405);
      const pupil = makeSphere(THREE, 0.036, 10, 8, darkMat, false, false);
      pupil.scale.set(0.9, 1.2, 0.7);
      pupil.position.set(ex * 0.72, 1.56, 0.445);
      const glint = makeSphere(THREE, 0.015, 6, 6, shineWhiteMat, false, false);
      glint.position.set(ex * 0.72 - 0.012, 1.585, 0.468);
      const lash = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.045, 4, 6), darkMat);
      lash.position.set(ex + (ex < 0 ? -0.068 : 0.068), 1.63, 0.425);
      lash.rotation.z = ex < 0 ? 0.62 : -0.62;
      actor.add(eyeW, pupil, glint, lash);
    });

    // Iconic Giant Red Ribbon Bow Ears on top of head!
    ribbonBow = new THREE.Group();
    ribbonBow.position.set(0, 1.88, -0.02);
    [-1, 1].forEach((side) => {
      const wing = makeRoundedExtrude(THREE, 0.34, 0.24, 0.095, 0.12, 0.035, bowRedMat);
      wing.position.set(side * 0.21, 0.05, 0);
      wing.rotation.set(0.14, side * 0.18, side * 0.32);
      const pleat = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.12, 4, 8), bowDarkRedMat);
      pleat.rotation.z = Math.PI / 2 + side * 0.32;
      pleat.position.set(side * 0.14, 0.03, 0.065);
      ribbonBow.add(wing, pleat);
    });
    const bowKnot = makeSphere(THREE, 0.095, 12, 10, bowDarkRedMat);
    bowKnot.scale.set(1.05, 0.9, 0.85);
    ribbonBow.add(bowKnot);
    actor.add(ribbonBow);

    actor.add(body, belly, pocketFill, pocketArch, pocketTop, tailStem, tailFlower, collar, bell, bellRing, head, face, nose, noseGlint, smile, philtrum);

    leftArmPivot.position.set(-0.41, 0.87, 0);
    rightArmPivot.position.set(0.41, 0.87, 0);
    [
      [leftArmPivot, -1],
      [rightArmPivot, 1],
    ].forEach(([ap, side]) => {
      const shoulderCap = makeSphere(THREE, 0.1, 10, 8, yellowMat);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.24, 6, 12), yellowMat);
      arm.position.set(side * 0.04, -0.17, 0);
      arm.rotation.z = side * 0.18;
      arm.castShadow = true;
      const hand = makeSphere(THREE, 0.105, 12, 10, whiteMat);
      hand.position.set(side * 0.08, -0.35, 0.02);
      ap.add(shoulderCap, arm, hand);
    });
  } else if (skin === 'gundam') {
    // SD / Chibi Animated Hero Mecha (rounded beveled silhouette, height ~1.90)
    const mechaBlue = mats.get('#2563EB', { roughness: 0.32, metalness: 0.18 });
    const mechaRed = mats.get('#EF4444', { roughness: 0.35 });
    const skyVisor = mats.get('#38BDF8', { emissive: '#38BDF8', emissiveIntensity: 0.78, roughness: 0.18 });
    const slateJoint = mats.get('#475569', { roughness: 0.45 });

    // Rounded cushioned mecha thruster boots + sculpted greaves
    [-0.17, 0.17].forEach((lx) => {
      const boot = makeRoundedExtrude(THREE, 0.22, 0.15, 0.06, 0.28, 0.025, mechaRed);
      boot.position.set(lx, 0.095, 0.05);
      const sole = makeRoundedExtrude(THREE, 0.23, 0.05, 0.04, 0.3, 0.015, slateJoint);
      sole.position.set(lx, 0.032, 0.05);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.26, 8, 12), whiteMat);
      shin.position.set(lx, 0.34, 0);
      shin.castShadow = true;
      const knee = makeSphere(THREE, 0.095, 10, 8, mechaBlue);
      knee.scale.set(0.95, 1.15, 0.65);
      knee.position.set(lx, 0.47, 0.09);
      actor.add(sole, boot, shin, knee);
    });

    // Sculpted hero torso (LatheGeometry waist + rounded beveled chest armor)
    const waistPts = [
      new THREE.Vector2(0.01, 0.50),
      new THREE.Vector2(0.28, 0.52),
      new THREE.Vector2(0.23, 0.68),
      new THREE.Vector2(0.27, 0.80),
      new THREE.Vector2(0.01, 0.82),
    ];
    const waist = new THREE.Mesh(new THREE.LatheGeometry(waistPts, 18), whiteMat);
    waist.castShadow = true;
    const beltCore = makeSphere(THREE, 0.085, 10, 8, goldMat);
    beltCore.scale.set(1.2, 0.9, 0.55);
    beltCore.position.set(0, 0.58, 0.24);

    const chest = makeRoundedExtrude(THREE, 0.52, 0.38, 0.12, 0.28, 0.045, mechaBlue);
    chest.position.set(0, 0.88, 0);
    const chestCore = makeRoundedExtrude(THREE, 0.22, 0.2, 0.06, 0.1, 0.025, mechaRed);
    chestCore.position.set(0, 0.88, 0.16);
    [-0.14, 0.14].forEach((vx) => {
      const vent = makeRoundedExtrude(THREE, 0.1, 0.075, 0.025, 0.05, 0.012, goldMat);
      vent.position.set(vx, 0.91, 0.18);
      actor.add(vent);
    });

    // Soft rounded jetpack + swept hero winglet fins
    const pack = makeRoundedExtrude(THREE, 0.38, 0.3, 0.09, 0.14, 0.03, slateJoint);
    pack.position.set(0, 0.88, -0.23);
    [-1, 1].forEach((side) => {
      const wing = makeRoundedExtrude(THREE, 0.34, 0.14, 0.05, 0.04, 0.018, whiteMat);
      wing.position.set(side * 0.29, 0.97, -0.27);
      wing.rotation.set(0.18, -side * 0.28, side * 0.42);
      const wingTrim = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.22, 4, 8), mechaBlue);
      wingTrim.rotation.z = Math.PI / 2 + side * 0.42;
      wingTrim.position.set(side * 0.31, 1.03, -0.26);
      actor.add(wing, wingTrim);
    });

    // Expressive SD Anime Rounded Helmet (center y = 1.44, top crest ~1.90)
    const helm = makeSphere(THREE, 0.43, 20, 16, whiteMat);
    helm.scale.set(1.06, 0.96, 1.02);
    helm.position.y = 1.44;
    const crest = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.22, 6, 10), mechaRed);
    crest.rotation.x = Math.PI / 2;
    crest.position.set(0, 1.81, 0.02);
    const chinGuard = makeSphere(THREE, 0.16, 12, 10, mechaRed);
    chinGuard.scale.set(0.95, 0.55, 0.72);
    chinGuard.position.set(0, 1.24, 0.34);

    // Friendly glowing anime cyan visor with twin bright eye sparkles
    const visorBase = makeRoundedExtrude(THREE, 0.36, 0.13, 0.055, 0.08, 0.02, darkMat);
    visorBase.position.set(0, 1.43, 0.39);
    const visorGlow = makeRoundedExtrude(THREE, 0.31, 0.095, 0.042, 0.04, 0.012, skyVisor);
    visorGlow.position.set(0, 1.43, 0.42);
    [-0.085, 0.085].forEach((ex) => {
      const eyeSpark = makeSphere(THREE, 0.026, 8, 8, shineWhiteMat, false, false);
      eyeSpark.position.set(ex, 1.445, 0.45);
      actor.add(eyeSpark);
    });

    // Rounded side ear-pods + graceful swept Golden V-Fin
    [-0.45, 0.45].forEach((px) => {
      const pod = makeSphere(THREE, 0.11, 10, 8, mechaBlue);
      pod.scale.set(0.55, 1.05, 0.95);
      pod.position.set(px, 1.43, 0);
      actor.add(pod);
    });
    const finGem = makeSphere(THREE, 0.065, 10, 8, mechaRed);
    finGem.scale.set(1.0, 1.15, 0.7);
    finGem.position.set(0, 1.66, 0.38);
    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.3, 6, 10), goldMat);
      fin.position.set(side * 0.18, 1.78, 0.37);
      fin.rotation.z = -side * 0.95;
      actor.add(fin);
    });

    actor.add(waist, beltCore, chest, chestCore, pack, helm, crest, chinGuard, visorBase, visorGlow, finGem);

    leftArmPivot.position.set(-0.4, 0.97, 0);
    rightArmPivot.position.set(0.4, 0.97, 0);
    [
      [leftArmPivot, -1],
      [rightArmPivot, 1],
    ].forEach(([ap, side]) => {
      const pauldron = makeSphere(THREE, 0.145, 12, 10, whiteMat);
      pauldron.scale.set(1.15, 0.88, 1.1);
      pauldron.position.set(side * 0.04, 0.04, 0);
      const pauldronTrim = makeSphere(THREE, 0.105, 10, 8, mechaBlue);
      pauldronTrim.scale.set(1.1, 0.5, 1.05);
      pauldronTrim.position.set(side * 0.06, -0.02, 0);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.26, 8, 12), whiteMat);
      arm.position.set(side * 0.03, -0.22, 0);
      arm.castShadow = true;
      const hand = makeSphere(THREE, 0.098, 10, 8, slateJoint);
      hand.position.set(side * 0.04, -0.4, 0.02);
      ap.add(pauldron, pauldronTrim, arm, hand);
    });
  } else {
    // WALL-E Pixar Cartoon Companion (soft beveled rounded chassis + arched swan neck + expressive tilted eyes, height ~1.88)
    const walleAmber = mats.get('#F59E0B', { roughness: 0.42, metalness: 0.12 });
    const walleWarm = mats.get('#FBBF24', { roughness: 0.38, metalness: 0.14 });
    const steelMat = mats.get('#CBD5E1', { roughness: 0.3, metalness: 0.45 });
    const slateMat = mats.get('#475569', { roughness: 0.45 });
    const lensMat = mats.get('#38BDF8', { emissive: '#0284C7', emissiveIntensity: 0.72, roughness: 0.12 });
    const solarGlow = mats.get('#4ADE80', { emissive: '#22C55E', emissiveIntensity: 0.75 });

    // Rounded Beveled Caterpillar Treads grounded flush at y = 0
    [-0.31, 0.31].forEach((tx) => {
      const tread = makeRoundedExtrude(THREE, 0.19, 0.3, 0.08, 0.44, 0.03, darkMat);
      tread.position.set(tx, 0.18, 0.01);
      [-0.14, 0.14].forEach((wz) => {
        const wheel = makeCyl(THREE, 0.09, 0.09, 0.24, 12, steelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(tx, 0.16, wz);
        actor.add(wheel);
      });
      actor.add(tread);
    });

    // Smoothly Beveled Rounded Golden-Amber Chassis (y = 0.34 .. 1.08)
    const chassis = makeRoundedExtrude(THREE, 0.56, 0.66, 0.14, 0.44, 0.055, walleAmber);
    chassis.position.set(0, 0.71, 0);
    const chestPanel = makeRoundedExtrude(THREE, 0.42, 0.34, 0.08, 0.06, 0.02, slateMat);
    chestPanel.position.set(0, 0.74, 0.25);

    // Friendly glowing solar battery charge indicator + cute top lid
    const sunDot = makeSphere(THREE, 0.05, 10, 8, goldMat);
    sunDot.scale.set(1.0, 1.0, 0.45);
    sunDot.position.set(-0.11, 0.76, 0.295);
    [0, 1, 2].forEach((bi) => {
      const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.09, 4, 8), bi < 2 ? solarGlow : goldMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0.06, 0.7 + bi * 0.052, 0.295);
      actor.add(bar);
    });

    const lidTop = makeRoundedExtrude(THREE, 0.46, 0.06, 0.03, 0.38, 0.02, walleWarm);
    lidTop.position.set(0, 1.07, 0);

    // Graceful Curved Swan-Neck bringing binocular head up to child height (~1.88)
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.07, -0.02),
      new THREE.Vector3(0, 1.28, -0.08),
      new THREE.Vector3(0, 1.48, -0.01),
      new THREE.Vector3(0, 1.62, 0.05),
    ]);
    const neckTube = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 14, 0.072, 10, false), steelMat);
    neckTube.castShadow = true;
    const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 16), walleAmber);
    neckCollar.rotation.x = Math.PI / 2;
    neckCollar.position.set(0, 1.12, -0.02);

    // Expressive Pixar Twin Tilted Binocular Eyes (top ~1.88)
    const headBridge = makeRoundedExtrude(THREE, 0.24, 0.1, 0.04, 0.14, 0.02, slateMat);
    headBridge.position.set(0, 1.65, 0.04);

    [-1, 1].forEach((side) => {
      const eyePod = new THREE.Group();
      eyePod.position.set(side * 0.175, 1.67, 0.06);
      eyePod.rotation.z = -side * 0.14; // Puppy-dog soulful tilt!

      const housing = makeRoundedExtrude(THREE, 0.25, 0.23, 0.095, 0.26, 0.035, steelMat);
      const innerRim = makeRoundedExtrude(THREE, 0.19, 0.17, 0.075, 0.06, 0.015, darkMat);
      innerRim.position.z = 0.145;
      const lens = makeSphere(THREE, 0.086, 12, 10, lensMat, false, false);
      lens.scale.set(1.05, 0.95, 0.42);
      lens.position.z = 0.17;
      const glint1 = makeSphere(THREE, 0.026, 8, 8, shineWhiteMat, false, false);
      glint1.position.set(-0.024, 0.03, 0.205);
      const glint2 = makeSphere(THREE, 0.013, 6, 6, shineWhiteMat, false, false);
      glint2.position.set(0.026, -0.02, 0.202);
      const brow = makeRoundedExtrude(THREE, 0.21, 0.04, 0.02, 0.18, 0.01, walleWarm);
      brow.position.set(0, 0.14, 0.03);

      eyePod.add(housing, innerRim, lens, glint1, glint2, brow);
      actor.add(eyePod);
    });

    actor.add(chassis, chestPanel, sunDot, lidTop, neckTube, neckCollar, headBridge);

    leftArmPivot.position.set(-0.37, 0.9, 0.02);
    rightArmPivot.position.set(0.37, 0.9, 0.02);
    [
      [leftArmPivot, -1],
      [rightArmPivot, 1],
    ].forEach(([ap, side]) => {
      const shoulderJoint = makeSphere(THREE, 0.088, 10, 8, walleWarm);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.28, 6, 10), steelMat);
      arm.position.set(side * 0.02, -0.19, 0.03);
      arm.castShadow = true;
      const palm = makeRoundedExtrude(THREE, 0.12, 0.11, 0.045, 0.13, 0.02, walleAmber);
      palm.position.set(side * 0.02, -0.37, 0.05);
      ap.add(shoulderJoint, arm, palm);
    });
  }

  actor.add(leftArmPivot, rightArmPivot);

  // Overhead scrolling reminder banner cleanly above the 1.90 head crown
  const bannerHolder = new THREE.Group();
  bannerHolder.position.set(0, 2.28, 0.12);
  bannerHolder.visible = false;
  const boardRim = makeRoundedExtrude(THREE, 2.84, 0.72, 0.14, 0.06, 0.025, mats.get('#FACC15', { roughness: 0.3 }));
  boardRim.position.z = -0.02;
  const boardFrame = makeRoundedExtrude(THREE, 2.7, 0.6, 0.11, 0.08, 0.02, mats.get('#0F172A', { roughness: 0.35 }));
  const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex });
  const bannerScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.54, 0.48), bannerMat);
  bannerScreen.position.z = 0.062;
  bannerHolder.add(boardRim, boardFrame, bannerScreen);
  actor.add(bannerHolder);

  root.userData = {
    actor,
    leftArmPivot,
    rightArmPivot,
    bannerHolder,
    propeller,
    ribbonBow,
    currentYaw: 0.35,
  };
  return root;
}

/**
 * Helpers tạo hình khối điêu khắc 3D cho cánh, lông vũ & vây thú cưng (không dùng khối hộp phẳng)
 */
const _petGeoCache = new Map();

function getCachedPetGeo(key, factory) {
  if (!_petGeoCache.has(key)) {
    _petGeoCache.set(key, factory());
  }
  return _petGeoCache.get(key);
}

/**
 * Cánh lông vũ điêu khắc 3 chóp cong mềm mại (Corgi tia chớp, Cú tuyết, Kỳ lân Pegasus, Phượng hoàng)
 */
function getFeatheredWingGeo(THREE, span = 0.64, chord = 0.34, depth = 0.045) {
  const key = `fwing:${span}:${chord}:${depth}`;
  return getCachedPetGeo(key, () => {
    const s = new THREE.Shape();
    s.moveTo(0, chord * 0.06);
    s.quadraticCurveTo(span * 0.42, chord * 0.85, span * 0.98, chord * 0.52);
    // 3 ngọn lông vũ sơ cấp uốn lượn
    s.quadraticCurveTo(span * 1.04, chord * 0.25, span * 0.82, chord * 0.14);
    s.quadraticCurveTo(span * 0.88, -chord * 0.02, span * 0.62, -chord * 0.08);
    s.quadraticCurveTo(span * 0.66, -chord * 0.22, span * 0.38, -chord * 0.2);
    s.quadraticCurveTo(span * 0.16, -chord * 0.22, 0, -chord * 0.14);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 2,
      curveSegments: 10,
    });
    geo.translate(0, 0, -depth * 0.5);
    return geo;
  });
}

/**
 * Cánh bướm / cánh tiên bo tròn uyển chuyển (Mèo tiên, Thỏ ngọc)
 */
function getButterflyWingGeo(THREE, isUpper = true, w = 0.46, h = 0.38) {
  const key = `bwing:${isUpper ? 'u' : 'l'}:${w}:${h}`;
  return getCachedPetGeo(key, () => {
    const s = new THREE.Shape();
    if (isUpper) {
      s.moveTo(0, 0);
      s.bezierCurveTo(w * 0.22, h * 0.98, w * 0.95, h * 1.05, w, h * 0.44);
      s.bezierCurveTo(w * 1.02, h * 0.06, w * 0.65, -h * 0.18, 0, -h * 0.08);
    } else {
      s.moveTo(0, 0);
      s.bezierCurveTo(w * 0.5, h * 0.16, w * 0.98, -h * 0.08, w * 0.88, -h * 0.55);
      s.bezierCurveTo(w * 0.72, -h * 0.98, w * 0.18, -h * 0.82, 0, -h * 0.16);
    }
    s.closePath();
    const depth = 0.022;
    const geo = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 12,
    });
    geo.translate(0, 0, -depth * 0.5);
    return geo;
  });
}

/**
 * Màng cánh dơi rồng có 3 cung lượn sắc sảo
 */
function getDragonMembraneGeo(THREE, span = 0.68, chord = 0.42) {
  const key = `dwing:${span}:${chord}`;
  return getCachedPetGeo(key, () => {
    const s = new THREE.Shape();
    s.moveTo(0, chord * 0.08);
    s.quadraticCurveTo(span * 0.48, chord * 0.62, span, chord * 0.42);
    // 3 vòm màng cánh dơi
    s.quadraticCurveTo(span * 0.84, chord * 0.02, span * 0.72, -chord * 0.24);
    s.quadraticCurveTo(span * 0.58, -chord * 0.02, span * 0.42, -chord * 0.26);
    s.quadraticCurveTo(span * 0.26, -chord * 0.04, 0, -chord * 0.2);
    s.closePath();
    const depth = 0.024;
    const geo = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 10,
    });
    geo.translate(0, 0, -depth * 0.5);
    return geo;
  });
}

/**
 * Vây cánh cụt / lông đuôi cong giọt nước mềm mại
 */
function getTeardropFeatherGeo(THREE, length = 0.44, width = 0.16, depth = 0.045) {
  const key = `tfeather:${length}:${width}:${depth}`;
  return getCachedPetGeo(key, () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(width * 0.9, length * 0.18, width * 0.82, length * 0.78, 0, length);
    s.bezierCurveTo(-width * 0.62, length * 0.72, -width * 0.7, length * 0.16, 0, 0);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.014,
      bevelSegments: 2,
      curveSegments: 10,
    });
    geo.translate(0, 0, -depth * 0.5);
    return geo;
  });
}

/**
 * Gắn cặp cánh đối xứng có pivot để vỗ cánh mượt (không bị ngược mặt pháp tuyến)
 */
function attachWingPair(THREE, actor, root, {
  shoulderX = 0.28,
  shoulderY = 0.64,
  shoulderZ = -0.06,
  sweepY = 0.52,
  liftZ = 0.28,
  tiltX = -0.1,
  flapAmp = 0.22,
  flapSpeed = 0.009,
  buildOneSide,
}) {
  const createPivot = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * shoulderX, shoulderY, shoulderZ);
    pivot.rotation.set(tiltX, side * sweepY, side * liftZ);
    pivot.userData.baseZ = side * liftZ;
    pivot.userData.flapAmp = flapAmp;
    pivot.userData.flapSpeed = flapSpeed;

    const holder = new THREE.Group();
    if (side < 0) holder.rotation.y = Math.PI;
    buildOneSide(holder);
    pivot.add(holder);
    actor.add(pivot);
    return pivot;
  };
  root.userData.leftWingPivot = createPivot(-1);
  root.userData.rightWingPivot = createPivot(1);
}

/**
 * Dựng Máy bay Sạc Năng Lượng 3D hiện đại (nhìn thấy rõ cả trong xe 1P và ngoài xe 3P/3D)
 */
function buildChargingDrone3D(THREE, mats, textures) {
  const root = new THREE.Group();
  const craft = new THREE.Group();
  root.add(craft);

  const hullMat = mats.get('#F8FAFC', { roughness: 0.2, metalness: 0.35 });
  const slateMat = mats.get('#0F172A', { roughness: 0.36, metalness: 0.55 });
  const tealCoreMat = mats.get('#06B6D4', {
    emissive: '#22D3EE',
    emissiveIntensity: 1.45,
    roughness: 0.16,
    metalness: 0.2,
  });
  const emeraldGlowMat = mats.get('#10B981', {
    emissive: '#34D399',
    emissiveIntensity: 1.35,
    roughness: 0.18,
    metalness: 0.18,
  });
  const canopyMat = mats.get('#38BDF8', {
    emissive: '#0EA5E9',
    emissiveIntensity: 0.72,
    roughness: 0.08,
    metalness: 0.28,
    transparent: true,
    opacity: 0.86,
  });
  const rotorDiscMat = mats.get('#67E8F9', {
    emissive: '#22D3EE',
    emissiveIntensity: 1.2,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });

  // 1. Fuselage + lower slate battery bay
  const body = makeBox(THREE, 0.78, 0.36, 1.48, hullMat, true, false);
  body.position.set(0, 0.05, 0);
  const nose = makeCone(THREE, 0.36, 0.52, 8, hullMat, true, false);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.03, 0.96);
  const underPod = makeBox(THREE, 0.56, 0.16, 1.04, slateMat, true, false);
  underPod.position.set(0, -0.16, -0.04);
  const canopy = makeBox(THREE, 0.52, 0.22, 0.68, canopyMat, false, false);
  canopy.position.set(0, 0.26, 0.24);
  const dorsalBeacon = makeCyl(THREE, 0.12, 0.15, 0.08, 12, emeraldGlowMat, false, false);
  dorsalBeacon.position.set(0, 0.28, -0.32);
  craft.add(body, nose, underPod, canopy, dorsalBeacon);

  // 2. Energy brand livery panels (left/right fuselage + top wing)
  const brandMat = new THREE.MeshStandardMaterial({
    map: textures.energyBrandTex,
    emissive: '#0EA5E9',
    emissiveMap: textures.energyBrandTex,
    emissiveIntensity: 0.55,
    roughness: 0.28,
    metalness: 0.15,
  });
  const plateGeo = new THREE.PlaneGeometry(0.92, 0.32);
  const leftPlate = new THREE.Mesh(plateGeo, brandMat);
  leftPlate.position.set(-0.402, 0.06, -0.05);
  leftPlate.rotation.y = -Math.PI / 2;
  const rightPlate = new THREE.Mesh(plateGeo, brandMat);
  rightPlate.position.set(0.402, 0.06, -0.05);
  rightPlate.rotation.y = Math.PI / 2;
  const topPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.26), brandMat);
  topPlate.position.set(0, 0.382, 0.24);
  topPlate.rotation.x = -Math.PI / 2;
  craft.add(leftPlate, rightPlate, topPlate);

  // 3. Swept modern wings + glowing energy wingtips + twin shrouded VTOL rotors
  const rotors = [];
  [-1, 1].forEach((side) => {
    const wing = makeBox(THREE, 1.02, 0.07, 0.48, hullMat, true, false);
    wing.position.set(side * 0.78, 0.06, -0.06);
    wing.rotation.y = side * -0.22;
    const stripe = makeBox(THREE, 0.88, 0.085, 0.09, emeraldGlowMat, false, false);
    stripe.position.set(side * 0.82, 0.07, 0.02);
    stripe.rotation.y = side * -0.22;
    const shroud = makeCyl(THREE, 0.36, 0.38, 0.12, 18, slateMat, false, false);
    shroud.position.set(side * 1.18, 0.09, -0.14);
    const shroudRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.032, 8, 20), tealCoreMat);
    shroudRing.rotation.x = Math.PI / 2;
    shroudRing.position.set(side * 1.18, 0.15, -0.14);
    const rotorHub = new THREE.Group();
    rotorHub.position.set(side * 1.18, 0.11, -0.14);
    const blade1 = makeBox(THREE, 0.58, 0.02, 0.07, tealCoreMat, false, false);
    const blade2 = makeBox(THREE, 0.07, 0.02, 0.58, tealCoreMat, false, false);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.32, 16), rotorDiscMat);
    disc.rotation.x = -Math.PI / 2;
    rotorHub.add(blade1, blade2, disc);
    rotors.push(rotorHub);

    // Rear tail stabilizer fins + thruster cones
    const tailFin = makeBox(THREE, 0.07, 0.32, 0.34, slateMat, false, false);
    tailFin.position.set(side * 0.28, 0.25, -0.62);
    tailFin.rotation.z = side * -0.35;
    const thruster = makeCone(THREE, 0.11, 0.26, 10, tealCoreMat, false, false);
    thruster.rotation.x = -Math.PI / 2;
    thruster.position.set(side * 0.2, 0.04, -0.84);
    craft.add(wing, stripe, shroud, shroudRing, rotorHub, tailFin, thruster);
  });

  // 4. Underneath charging emitter nozzle & orb
  const emitterCollar = makeCyl(THREE, 0.14, 0.1, 0.12, 12, slateMat, false, false);
  emitterCollar.position.set(0, -0.26, 0.05);
  const emitterOrb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), tealCoreMat);
  emitterOrb.position.set(0, -0.34, 0.05);
  craft.add(emitterCollar, emitterOrb);

  // 5. Dynamic energy tether beam + traveling pulse rings + receiver port halo
  const beamGroup = new THREE.Group();
  const beamCoreMat = mats.get('#67E8F9', {
    emissive: '#22D3EE',
    emissiveIntensity: 2.0,
    transparent: true,
    opacity: 0.88,
  });
  const beamGlowMat = mats.get('#34D399', {
    emissive: '#10B981',
    emissiveIntensity: 1.4,
    transparent: true,
    opacity: 0.36,
  });
  const beamCore = makeCyl(THREE, 0.045, 0.045, 1, 10, beamCoreMat, false, false);
  beamCore.position.y = 0.5;
  const beamGlow = makeCyl(THREE, 0.12, 0.12, 1, 12, beamGlowMat, false, false);
  beamGlow.position.y = 0.5;
  beamGroup.add(beamCore, beamGlow);

  const pulseRings = [0, 1, 2].map(() => {
    const rMesh = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.026, 8, 16), emeraldGlowMat);
    rMesh.rotation.x = Math.PI / 2;
    beamGroup.add(rMesh);
    return rMesh;
  });

  const portDisc = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 22), emeraldGlowMat);
  portDisc.rotation.x = Math.PI / 2;

  root.add(beamGroup, portDisc);
  root.userData = {
    craft,
    rotors,
    emitterOrb,
    beamGroup,
    beamCore,
    beamGlow,
    pulseRings,
    portDisc,
    brandMat,
    plateGeo,
  };
  return root;
}

/**
 * Dựng Thú Cưng 3D Low-poly (10 loài đúng nguyên mẫu + trứng + tiến hóa cấp 1-4 + 6 phụ kiện)
 */
export function buildPet3D(THREE, mats, shadowTex, pet, species, resolvedColors) {
  const root = new THREE.Group();
  const stageDef = species.stages.find((s) => s.stage === pet.stage) || species.stages[0];
  const scale = (stageDef.scale || 0.85) * 0.78;

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.38 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const variant = pet.variant || 'classic';
  const auraHex = resolvedColors.auraColor || resolvedColors.primary || '#FACC15';

  // Variant / Stage 4 aura ring on ground
  if (pet.hatched && (pet.stage >= 4 || variant !== 'classic')) {
    const auraMat = mats.get(auraHex, {
      emissive: auraHex,
      emissiveIntensity: pet.stage >= 4 ? 0.72 : 0.45,
      transparent: true,
      opacity: pet.stage >= 4 ? 0.78 : 0.56,
      side: THREE.DoubleSide,
    });
    const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.54, 0.72, 24), auraMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.05;
    root.add(auraRing);
    root.userData.auraRing = auraRing;
  }

  const actor = new THREE.Group();
  actor.scale.setScalar(scale);
  root.add(actor);
  root.userData.actor = actor;

  const isGoldVariant = variant === 'golden';
  const c1Mat = mats.get(resolvedColors.primary, { roughness: isGoldVariant ? 0.25 : 0.56, metalness: isGoldVariant ? 0.55 : 0.04 });
  const cSecMat = mats.get(resolvedColors.secondary || resolvedColors.primary, { roughness: isGoldVariant ? 0.28 : 0.58, metalness: isGoldVariant ? 0.48 : 0.04 });
  const c2Mat = mats.get(resolvedColors.accent, { roughness: 0.58 });
  const cTrimMat = mats.get(resolvedColors.trim || '#FACC15', { roughness: 0.3, metalness: 0.45 });
  const whiteMat = mats.get('#FFFFFF', { roughness: 0.62 });
  const creamMat = mats.get('#FEF3C7', { roughness: 0.58 });
  const darkMat = mats.get('#1E293B', { roughness: 0.35 });
  const eyeMat = variant === 'cosmic' ? mats.get('#22D3EE', { roughness: 0.12, emissive: '#06B6D4', emissiveIntensity: 0.55 }) : mats.get('#0F172A', { roughness: 0.12 });
  const pinkMat = mats.get('#F9A8D4', { roughness: 0.55 });
  const goldMat = mats.get('#FACC15', { roughness: 0.24, metalness: 0.6 });
  const flameMat = mats.get(
    variant === 'cosmic' ? '#38BDF8' : variant === 'pastel' ? '#F472B6' : variant === 'royal' ? '#A855F7' : variant === 'golden' ? '#FDE047' : '#FB923C',
    { roughness: 0.34, emissive: variant === 'cosmic' ? '#0284C7' : variant === 'royal' ? '#7C3AED' : '#EA580C', emissiveIntensity: 0.48 }
  );

  // 1. Trứng chưa nở (có tổ rơm + họa tiết riêng theo loài)
  if (!pet.hatched) {
    const nest = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.11, 8, 16), mats.get('#D97706', { roughness: 0.85 }));
    nest.rotation.x = Math.PI / 2;
    nest.position.y = 0.11;
    const egg = makeSphere(THREE, 0.44, 14, 12, c2Mat);
    egg.scale.set(0.86, 1.24, 0.86);
    egg.position.y = 0.56;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 8, 18), c1Mat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.54;
    actor.add(nest, egg, band);

    if (species.id === 'pet_dragon' || species.id === 'pet_phoenix') {
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const crest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 5), c1Mat);
        crest.position.set(Math.cos(ang) * 0.28, 0.78, Math.sin(ang) * 0.28);
        crest.rotation.z = -Math.cos(ang) * 0.45;
        crest.rotation.x = Math.sin(ang) * 0.45;
        actor.add(crest);
      }
    } else if (species.id === 'pet_unicorn') {
      const topCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldMat);
      topCrystal.position.set(0, 1.16, 0);
      actor.add(topCrystal);
    } else {
      [-0.18, 0.18].forEach((sx, i) => {
        const spot = makeSphere(THREE, 0.1, 8, 6, c1Mat);
        spot.position.set(sx, 0.65 + (i ? 0.1 : -0.05), 0.3);
        actor.add(spot);
      });
    }
    if (variant === 'royal') {
      const miniCrown = makeCyl(THREE, 0.14, 0.11, 0.1, 8, goldMat);
      miniCrown.position.set(0, 1.12, 0);
      actor.add(miniCrown);
    } else if (variant === 'cosmic') {
      const eRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.032, 6, 20), cTrimMat);
      eRing.rotation.set(1.25, 0.35, 0);
      eRing.position.set(0, 0.58, 0);
      actor.add(eRing);
    } else if (variant === 'golden') {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 6, 18), goldMat);
      halo.rotation.x = Math.PI / 2 - 0.2;
      halo.position.set(0, 1.24, 0);
      actor.add(halo);
    }
    return root;
  }

  const sp = species.id;
  const stage = pet.stage || 1;

  // Helper add quadruped legs
  const addLegs = (legMat, pawMat, w = 0.14, h = 0.24, xSpan = 0.2, zFront = 0.22, zBack = -0.22) => {
    [
      [-xSpan, zFront],
      [xSpan, zFront],
      [-xSpan, zBack],
      [xSpan, zBack],
    ].forEach(([lx, lz]) => {
      const leg = makeCyl(THREE, w * 0.55, w * 0.48, h, 8, legMat);
      leg.position.set(lx, h * 0.5 + 0.04, lz);
      const paw = makeSphere(THREE, w * 0.62, 8, 6, pawMat);
      paw.scale.set(1.05, 0.65, 1.25);
      paw.position.set(lx, 0.06, lz + 0.03);
      actor.add(leg, paw);
    });
  };

  // Helper add eyes + white specular shine
  const addEyes = (exSpan, ey, ez, radius = 0.06, irisMat = eyeMat) => {
    [-exSpan, exSpan].forEach((ex) => {
      const eye = makeSphere(THREE, radius, 10, 8, irisMat, false, false);
      eye.position.set(ex, ey, ez);
      const shine = makeSphere(THREE, radius * 0.36, 6, 6, whiteMat, false, false);
      shine.position.set(ex + 0.015, ey + 0.018, ez + radius * 0.78);
      actor.add(eye, shine);
    });
  };

  let headTopY = 1.32;
  let headZ = 0.24;
  let neckY = 0.74;
  let neckZ = 0.16;

  // ==================== 10 LOÀI THÚ CƯNG CHUYÊN BIỆT ====================
  if (sp === 'pet_corgi') {
    // Thân corgi dài mũm mĩm, ức trắng bồng bềnh, tai vểnh, cánh thiên thần tia chớp điêu khắc (cấp 3+)
    const body = makeSphere(THREE, 0.4, 14, 10, c1Mat);
    body.scale.set(1.0, 0.86, 1.42);
    body.position.set(0, 0.44, -0.02);
    const chest = makeSphere(THREE, 0.31, 10, 8, whiteMat);
    chest.scale.set(0.96, 0.9, 0.92);
    chest.position.set(0, 0.45, 0.28);
    addLegs(c1Mat, whiteMat, 0.14, 0.2, 0.22, 0.24, -0.26);

    const head = makeSphere(THREE, 0.36, 14, 10, c1Mat);
    head.position.set(0, 0.88, 0.28);
    const blaze = makeSphere(THREE, 0.08, 8, 6, whiteMat);
    blaze.scale.set(0.75, 1.8, 0.45);
    blaze.position.set(0, 1.0, 0.59);
    const muzzle = makeSphere(THREE, 0.18, 10, 8, whiteMat);
    muzzle.scale.set(1.08, 0.82, 1.1);
    muzzle.position.set(0, 0.8, 0.56);
    const nose = makeSphere(THREE, 0.055, 8, 6, darkMat);
    nose.position.set(0, 0.85, 0.72);
    [-0.19, 0.19].forEach((bx) => {
      const blush = makeSphere(THREE, 0.05, 8, 6, pinkMat, false, false);
      blush.scale.set(1.2, 0.7, 0.4);
      blush.position.set(bx, 0.84, 0.55);
      actor.add(blush);
    });
    addEyes(0.14, 0.93, 0.58, 0.055);

    [-0.21, 0.21].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 6), c1Mat);
      ear.position.set(ex, 1.24, 0.24);
      ear.rotation.z = ex < 0 ? 0.22 : -0.22;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 5), pinkMat);
      inner.position.set(ex, 1.23, 0.28);
      inner.rotation.z = ear.rotation.z;
      actor.add(ear, inner);
    });
    const stubTail = makeSphere(THREE, 0.14, 8, 6, whiteMat);
    stubTail.scale.set(0.95, 1.15, 1.15);
    stubTail.position.set(0, 0.56, -0.58);
    actor.add(body, chest, head, blaze, muzzle, nose, stubTail);

    if (stage >= 2) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 16), mats.get('#EF4444', { roughness: 0.45 }));
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.68, 0.2);
      const tag = makeSphere(THREE, 0.06, 8, 6, goldMat);
      tag.position.set(0, 0.65, 0.43);
      actor.add(collar, tag);
    }
    if (stage >= 3) {
      // Cánh lông vũ ánh sáng 2 tầng bo cong mềm mại thay cho thanh gỗ phẳng
      const mainGeo = getFeatheredWingGeo(THREE, 0.56, 0.3, 0.04);
      const innerGeo = getFeatheredWingGeo(THREE, 0.4, 0.22, 0.05);
      attachWingPair(THREE, actor, root, {
        shoulderX: 0.27,
        shoulderY: 0.62,
        shoulderZ: -0.02,
        sweepY: 0.58,
        liftZ: 0.32,
        flapAmp: 0.24,
        buildOneSide: (holder) => {
          const joint = makeSphere(THREE, 0.08, 8, 6, creamMat);
          const mainWing = new THREE.Mesh(mainGeo, goldMat);
          const covert = new THREE.Mesh(innerGeo, creamMat);
          covert.position.set(0.03, 0.03, 0.012);
          holder.add(joint, mainWing, covert);
        },
      });
    }
    headTopY = 1.24;
    headZ = 0.28;
    neckY = 0.68;
    neckZ = 0.2;
  } else if (sp === 'pet_kitty') {
    // Mèo tiên thanh thoát, ria mép, ngọc trán (cấp 2+), 4 cánh bướm pastel bo tròn óng ánh (cấp 3+)
    const body = makeSphere(THREE, 0.35, 14, 10, c1Mat);
    body.scale.set(0.92, 0.96, 1.2);
    body.position.set(0, 0.46, 0);
    const belly = makeSphere(THREE, 0.24, 10, 8, c2Mat);
    belly.position.set(0, 0.44, 0.18);
    addLegs(c1Mat, whiteMat, 0.11, 0.24, 0.17, 0.2, -0.2);

    const head = makeSphere(THREE, 0.34, 14, 10, c1Mat);
    head.scale.set(1.06, 0.94, 1.0);
    head.position.set(0, 0.9, 0.24);
    const nose = makeSphere(THREE, 0.045, 8, 6, pinkMat);
    nose.position.set(0, 0.87, 0.57);
    [-0.19, 0.19].forEach((bx) => {
      const blush = makeSphere(THREE, 0.055, 8, 6, pinkMat, false, false);
      blush.scale.set(1.3, 0.7, 0.5);
      blush.position.set(bx, 0.85, 0.52);
      actor.add(blush);
    });
    // Ria mép mèo thanh mảnh
    [-1, 1].forEach((side) => {
      [-0.025, 0.025].forEach((wy, idx) => {
        const whisker = makeCyl(THREE, 0.008, 0.006, 0.22, 5, darkMat, false, false);
        whisker.rotation.z = Math.PI / 2 + side * (idx === 0 ? 0.12 : -0.1);
        whisker.position.set(side * 0.29, 0.86 + wy, 0.49);
        actor.add(whisker);
      });
    });
    addEyes(0.13, 0.93, 0.54, 0.058);

    [-0.2, 0.2].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 5), c1Mat);
      ear.position.set(ex, 1.22, 0.22);
      ear.rotation.z = ex < 0 ? 0.2 : -0.2;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 5), pinkMat);
      inner.position.set(ex, 1.21, 0.25);
      inner.rotation.z = ear.rotation.z;
      actor.add(ear, inner);
    });
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 14, Math.PI * 1.15), c1Mat);
    tail.rotation.y = Math.PI / 2;
    tail.position.set(0, 0.62, -0.45);
    const tailTip = makeSphere(THREE, 0.075, 8, 6, whiteMat);
    tailTip.position.set(0, 0.84, -0.52);
    actor.add(body, belly, head, nose, tail, tailTip);

    if (stage >= 2) {
      const foreheadGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), goldMat);
      foreheadGem.position.set(0, 1.07, 0.52);
      const starGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), goldMat);
      starGem.position.set(0, 0.66, 0.36);
      actor.add(foreheadGem, starGem);
    }
    if (stage >= 3) {
      // Đôi cánh bướm 4 cánh cong uốn lượn + chấm ngọc phát sáng nhẹ
      const topWingGeo = getButterflyWingGeo(THREE, true, 0.48, 0.4);
      const botWingGeo = getButterflyWingGeo(THREE, false, 0.34, 0.32);
      const bTopMat = mats.get('#F472B6', { roughness: 0.28, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
      const bBotMat = mats.get('#C084FC', { roughness: 0.28, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
      attachWingPair(THREE, actor, root, {
        shoulderX: 0.22,
        shoulderY: 0.62,
        shoulderZ: -0.14,
        sweepY: 0.65,
        liftZ: 0.12,
        flapAmp: 0.32,
        flapSpeed: 0.011,
        buildOneSide: (holder) => {
          const topWing = new THREE.Mesh(topWingGeo, bTopMat);
          topWing.position.set(0, 0.04, 0);
          const spot = makeSphere(THREE, 0.055, 8, 6, creamMat, false, false);
          spot.scale.set(1.1, 1.1, 0.65);
          spot.position.set(0.28, 0.2, 0);
          const botWing = new THREE.Mesh(botWingGeo, bBotMat);
          botWing.position.set(0.02, -0.02, -0.01);
          holder.add(topWing, spot, botWing);
        },
      });
    }
    headTopY = 1.24;
    headZ = 0.24;
    neckY = 0.68;
    neckZ = 0.16;
  } else if (sp === 'pet_owl') {
    // Cú tuyết tròn trịa, đĩa mặt tròn quanh mắt hổ phách, vuốt 3 ngón, đuôi quạt 3 lông & đôi cánh lông vũ xếp lớp
    const body = makeSphere(THREE, 0.42, 14, 10, c1Mat);
    body.scale.set(1.0, 1.12, 0.96);
    body.position.set(0, 0.52, 0);
    const belly = makeSphere(THREE, 0.34, 10, 8, c2Mat);
    belly.scale.set(0.95, 1.0, 0.75);
    belly.position.set(0, 0.48, 0.22);

    const head = makeSphere(THREE, 0.38, 14, 10, c1Mat);
    head.scale.set(1.08, 0.92, 0.95);
    head.position.set(0, 0.96, 0.14);

    // Đĩa mặt trắng đặc trưng của cú + mắt hổ phách
    [-0.14, 0.14].forEach((ex) => {
      const disc = makeCyl(THREE, 0.15, 0.15, 0.05, 14, c2Mat);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(ex, 0.98, 0.46);
      const iris = makeSphere(THREE, 0.075, 8, 8, goldMat, false, false);
      iris.position.set(ex, 0.98, 0.48);
      const pupil = makeSphere(THREE, 0.042, 8, 6, eyeMat, false, false);
      pupil.position.set(ex, 0.98, 0.53);
      const shine = makeSphere(THREE, 0.018, 6, 6, whiteMat, false, false);
      shine.position.set(ex + 0.016, 1.0, 0.56);
      actor.add(disc, iris, pupil, shine);

      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 5), c1Mat);
      tuft.position.set(ex * 1.65, 1.27, 0.1);
      tuft.rotation.z = ex < 0 ? 0.55 : -0.55;
      actor.add(tuft);
    });
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 6), mats.get('#F59E0B', { roughness: 0.4 }));
    beak.rotation.x = Math.PI * 0.62;
    beak.position.set(0, 0.91, 0.54);

    // Vuốt chim 3 ngón tự nhiên
    const talonMat = mats.get('#F59E0B', { roughness: 0.48 });
    [-0.14, 0.14].forEach((fx) => {
      [-0.25, 0, 0.25].forEach((ang) => {
        const toe = makeCyl(THREE, 0.025, 0.018, 0.16, 6, talonMat);
        toe.rotation.x = Math.PI / 2;
        toe.rotation.z = -ang;
        toe.position.set(fx + Math.sin(ang) * 0.05, 0.055, 0.12 + Math.cos(ang) * 0.04);
        actor.add(toe);
      });
    });

    // Đuôi quạt 3 lông vũ bo cong
    const tailFeatherGeo = getTeardropFeatherGeo(THREE, 0.34, 0.13, 0.04);
    [-0.28, 0, 0.28].forEach((ang, idx) => {
      const feather = new THREE.Mesh(tailFeatherGeo, idx === 1 ? c2Mat : c1Mat);
      feather.position.set(0, 0.28, -0.34);
      feather.rotation.x = -Math.PI * 0.64;
      feather.rotation.z = ang;
      actor.add(feather);
    });
    actor.add(body, belly, head, beak);

    // Cánh lông vũ xếp 2 tầng (khép gọn cấp 1-2, sải rộng uy nghi cấp 3+)
    const owlSpan = stage >= 3 ? 0.64 : 0.38;
    const owlChord = stage >= 3 ? 0.34 : 0.26;
    const owlMainGeo = getFeatheredWingGeo(THREE, owlSpan, owlChord, 0.048);
    const owlInnerGeo = getFeatheredWingGeo(THREE, owlSpan * 0.72, owlChord * 0.74, 0.054);
    attachWingPair(THREE, actor, root, {
      shoulderX: 0.34,
      shoulderY: 0.6,
      shoulderZ: 0.02,
      sweepY: stage >= 3 ? 0.45 : 1.08,
      liftZ: stage >= 3 ? 0.2 : -0.45,
      flapAmp: stage >= 3 ? 0.28 : 0.12,
      flapSpeed: 0.0085,
      buildOneSide: (holder) => {
        const shoulder = makeSphere(THREE, 0.09, 8, 6, c1Mat);
        const wMain = new THREE.Mesh(owlMainGeo, c1Mat);
        const wCover = new THREE.Mesh(owlInnerGeo, c2Mat);
        wCover.position.set(0.02, 0.02, 0.012);
        holder.add(shoulder, wMain, wCover);
      },
    });

    if (stage >= 2) {
      // Kính học giả tròn gọng vàng thanh mảnh
      [-0.14, 0.14].forEach((gx) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 6, 16), goldMat);
        rim.position.set(gx, 0.98, 0.52);
        actor.add(rim);
      });
      const bridge = makeCyl(THREE, 0.014, 0.014, 0.09, 6, goldMat);
      bridge.rotation.z = Math.PI / 2;
      bridge.position.set(0, 0.99, 0.52);
      actor.add(bridge);
    }
    headTopY = 1.32;
    headZ = 0.14;
    neckY = 0.72;
    neckZ = 0.14;
  } else if (sp === 'pet_unicorn') {
    // Kỳ lân dáng ngựa con thon gọn, sừng xoắn pha lê vàng, bờm bảy sắc (cấp 2+), cánh Pegasus lông vũ (cấp 3+)
    const body = makeSphere(THREE, 0.38, 14, 10, c2Mat);
    body.scale.set(0.88, 0.92, 1.36);
    body.position.set(0, 0.52, -0.02);
    addLegs(c2Mat, goldMat, 0.12, 0.32, 0.18, 0.24, -0.24);

    const neck = makeCyl(THREE, 0.16, 0.21, 0.42, 10, c2Mat);
    neck.position.set(0, 0.8, 0.26);
    neck.rotation.x = -0.35;
    const head = makeSphere(THREE, 0.28, 14, 10, c2Mat);
    head.scale.set(0.92, 0.95, 1.22);
    head.position.set(0, 1.04, 0.38);
    const snout = makeSphere(THREE, 0.17, 10, 8, pinkMat);
    snout.scale.set(0.9, 0.75, 1.0);
    snout.position.set(0, 0.98, 0.62);
    addEyes(0.14, 1.07, 0.52, 0.052);

    // Sừng pha lê xoắn nhiều vòng vàng óng
    const hornGrp = new THREE.Group();
    hornGrp.position.set(0, 1.22, 0.42);
    hornGrp.rotation.x = 0.25;
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.42, 10), goldMat);
    horn.position.y = 0.18;
    hornGrp.add(horn);
    for (let r = 0; r < 3; r++) {
      const hRing = new THREE.Mesh(new THREE.TorusGeometry(0.056 - r * 0.013, 0.013, 6, 12), creamMat);
      hRing.rotation.x = Math.PI / 2 - 0.18;
      hRing.position.y = 0.07 + r * 0.09;
      hornGrp.add(hRing);
    }
    actor.add(hornGrp);

    [-0.15, 0.15].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 6), c2Mat);
      ear.position.set(ex, 1.28, 0.32);
      actor.add(ear);
    });

    // Bờm & Đuôi bồng bềnh (bảy sắc cầu vồng từ cấp 2+)
    const rainbowCols = ['#EF4444', '#F59E0B', '#22C55E', '#0EA5E9', '#8B5CF6', '#EC4899'];
    for (let i = 0; i < 5; i++) {
      const maneMat = stage >= 2 ? mats.get(rainbowCols[i % rainbowCols.length], { roughness: 0.45 }) : c1Mat;
      const tuft = makeSphere(THREE, 0.11, 8, 6, maneMat);
      tuft.position.set(0, 1.22 - i * 0.1, 0.24 - i * 0.04);
      actor.add(tuft);
    }
    const tailGeo = getTeardropFeatherGeo(THREE, 0.5, 0.16, 0.06);
    const tailPrimary = new THREE.Mesh(tailGeo, stage >= 2 ? mats.get('#EC4899', { roughness: 0.45 }) : c1Mat);
    tailPrimary.position.set(0, 0.58, -0.5);
    tailPrimary.rotation.x = -Math.PI * 0.72;
    actor.add(body, neck, head, snout, tailPrimary);
    if (stage >= 2) {
      const tailSub = new THREE.Mesh(getTeardropFeatherGeo(THREE, 0.42, 0.13, 0.05), mats.get('#38BDF8', { roughness: 0.45 }));
      tailSub.position.set(0.05, 0.54, -0.52);
      tailSub.rotation.x = -Math.PI * 0.78;
      tailSub.rotation.z = -0.22;
      actor.add(tailSub);
    }

    if (stage >= 3) {
      // Cánh thiên thần Pegasus 2 lớp lông vũ trắng ngọc + viền vàng kim
      const pWingGeo = getFeatheredWingGeo(THREE, 0.68, 0.36, 0.045);
      const pCoverGeo = getFeatheredWingGeo(THREE, 0.48, 0.25, 0.052);
      attachWingPair(THREE, actor, root, {
        shoulderX: 0.28,
        shoulderY: 0.7,
        shoulderZ: -0.02,
        sweepY: 0.56,
        liftZ: 0.34,
        flapAmp: 0.25,
        buildOneSide: (holder) => {
          const joint = makeSphere(THREE, 0.09, 8, 6, whiteMat);
          const outer = new THREE.Mesh(pWingGeo, whiteMat);
          const covert = new THREE.Mesh(pCoverGeo, goldMat);
          covert.position.set(0.02, 0.03, 0.014);
          holder.add(joint, outer, covert);
        },
      });
    }
    headTopY = 1.34;
    headZ = 0.36;
    neckY = 0.78;
    neckZ = 0.28;
  } else if (sp === 'pet_dragon') {
    // Rồng lửa mõm bo tròn có lỗ mũi, cặp sừng vàng, vảy lưng gai nhọn, đuôi lửa và đôi cánh dơi điêu khắc có xương cánh!
    const body = makeSphere(THREE, 0.4, 14, 10, c1Mat);
    body.scale.set(0.95, 0.95, 1.34);
    body.position.set(0, 0.48, 0);
    const belly = makeSphere(THREE, 0.29, 10, 8, c2Mat);
    belly.scale.set(0.88, 0.9, 1.15);
    belly.position.set(0, 0.43, 0.14);
    addLegs(c1Mat, goldMat, 0.14, 0.24, 0.21, 0.22, -0.22);

    const head = makeSphere(THREE, 0.32, 14, 10, c1Mat);
    head.position.set(0, 0.94, 0.28);
    // Mõm rồng bo tròn mềm mại thay cho khối hộp
    const snout = makeSphere(THREE, 0.2, 12, 8, c1Mat);
    snout.scale.set(1.04, 0.78, 1.24);
    snout.position.set(0, 0.88, 0.52);
    const jaw = makeSphere(THREE, 0.16, 10, 8, c2Mat);
    jaw.scale.set(0.92, 0.5, 1.12);
    jaw.position.set(0, 0.81, 0.5);
    [-0.075, 0.075].forEach((nx) => {
      const nostril = makeSphere(THREE, 0.028, 6, 6, darkMat, false, false);
      nostril.position.set(nx, 0.92, 0.73);
      actor.add(nostril);
    });
    addEyes(0.14, 1.0, 0.48, 0.056, goldMat);

    // Sừng rồng cong ra sau
    [-0.18, 0.18].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, stage >= 2 ? 0.34 : 0.24, 7), goldMat);
      horn.position.set(hx, 1.24, 0.18);
      horn.rotation.x = -0.45;
      horn.rotation.z = hx < 0 ? 0.25 : -0.25;
      actor.add(horn);
    });
    // Gai lưng + đuôi dài có ngọn lửa
    for (let s = 0; s < 4; s++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 5), goldMat);
      spike.position.set(0, 0.84 - s * 0.08, 0.02 - s * 0.2);
      spike.rotation.x = -0.3;
      actor.add(spike);
    }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.72, 8), c1Mat);
    tail.position.set(0, 0.44, -0.68);
    tail.rotation.x = -Math.PI * 0.56;
    const tailFlame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 7), flameMat);
    tailFlame.position.set(0, 0.56, -1.0);
    tailFlame.rotation.x = -0.35;
    actor.add(body, belly, head, snout, jaw, tail, tailFlame);

    // Đôi cánh dơi rồng có màng cánh 3 cung + nan xương cánh (từ cấp 1, sải rộng cấp 3+)
    const wingSpan = stage >= 3 ? 0.74 : 0.48;
    const wingChord = stage >= 3 ? 0.44 : 0.3;
    const memGeo = getDragonMembraneGeo(THREE, wingSpan, wingChord);
    const wingMemMat = mats.get(resolvedColors.trim || '#FB923C', { roughness: 0.34, emissive: resolvedColors.auraColor || '#EA580C', emissiveIntensity: 0.38, side: THREE.DoubleSide });
    attachWingPair(THREE, actor, root, {
      shoulderX: 0.27,
      shoulderY: 0.68,
      shoulderZ: -0.04,
      sweepY: 0.56,
      liftZ: 0.36,
      flapAmp: 0.26,
      flapSpeed: 0.0095,
      buildOneSide: (holder) => {
        const shoulder = makeSphere(THREE, 0.07, 8, 6, c1Mat);
        const armLen = wingSpan * 0.58;
        const arm = makeCyl(THREE, 0.036, 0.028, armLen, 6, cSecMat);
        arm.rotation.z = -Math.PI * 0.38;
        arm.position.set(armLen * 0.44, armLen * 0.22, 0);
        const elbow = makeSphere(THREE, 0.048, 7, 6, cTrimMat);
        elbow.position.set(armLen * 0.88, armLen * 0.44, 0);
        const thumbClaw = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.11, 5), cTrimMat);
        thumbClaw.position.set(armLen * 0.9, armLen * 0.54, 0.02);
        const tipLen = wingSpan * 0.62;
        const tipBone = makeCyl(THREE, 0.028, 0.016, tipLen, 6, cSecMat);
        tipBone.rotation.z = -Math.PI * 0.56;
        tipBone.position.set(armLen * 0.86 + tipLen * 0.48, armLen * 0.4, 0);
        const rib1 = makeCyl(THREE, 0.02, 0.012, wingChord * 0.82, 5, cSecMat);
        rib1.rotation.z = -0.58;
        rib1.position.set(armLen * 0.86, armLen * 0.16, 0);
        const rib2 = makeCyl(THREE, 0.018, 0.01, wingChord * 0.68, 5, cSecMat);
        rib2.rotation.z = -0.35;
        rib2.position.set(armLen * 0.56, armLen * 0.06, 0);
        const mem = new THREE.Mesh(memGeo, wingMemMat);
        holder.add(shoulder, arm, elbow, thumbClaw, tipBone, rib1, rib2, mem);
      },
    });
    headTopY = 1.26;
    headZ = 0.28;
    neckY = 0.72;
    neckZ = 0.22;
  } else if (sp === 'pet_bunny') {
    // Thỏ ngọc tai dài bo tròn, đuôi bông gòn, má hồng, nơ kép mềm mại (cấp 2+) & cánh tiên óng ánh (cấp 3+)
    const body = makeSphere(THREE, 0.38, 14, 10, c1Mat);
    body.scale.set(0.98, 1.0, 1.15);
    body.position.set(0, 0.44, 0);
    const belly = makeSphere(THREE, 0.26, 10, 8, c2Mat);
    belly.position.set(0, 0.42, 0.22);
    [-0.17, 0.17].forEach((px) => {
      const foot = makeSphere(THREE, 0.13, 8, 6, c2Mat);
      foot.scale.set(0.95, 0.6, 1.45);
      foot.position.set(px, 0.08, 0.24);
      actor.add(foot);
    });

    const head = makeSphere(THREE, 0.35, 14, 10, c1Mat);
    head.position.set(0, 0.88, 0.2);
    const nose = makeSphere(THREE, 0.045, 8, 6, pinkMat);
    nose.position.set(0, 0.85, 0.54);
    [-0.18, 0.18].forEach((bx) => {
      const blush = makeSphere(THREE, 0.055, 8, 6, pinkMat, false, false);
      blush.scale.set(1.25, 0.72, 0.45);
      blush.position.set(bx, 0.84, 0.49);
      actor.add(blush);
    });
    addEyes(0.13, 0.92, 0.5, 0.055);

    // Đôi tai thỏ dài bo tròn thanh tú
    [-0.14, 0.14].forEach((ex, idx) => {
      const ear = makeSphere(THREE, 0.09, 10, 8, c1Mat);
      ear.scale.set(0.9, 3.2, 0.68);
      ear.position.set(ex, 1.38, 0.18);
      ear.rotation.z = idx === 0 ? 0.14 : -0.18;
      ear.rotation.x = idx === 1 && stage === 1 ? 0.25 : -0.05;
      const inner = makeSphere(THREE, 0.055, 8, 6, pinkMat, false, false);
      inner.scale.set(0.85, 3.3, 0.5);
      inner.position.set(ex, 1.36, 0.22);
      inner.rotation.z = ear.rotation.z;
      inner.rotation.x = ear.rotation.x;
      actor.add(ear, inner);
    });
    const cottonTail = makeSphere(THREE, 0.16, 8, 6, whiteMat);
    cottonTail.position.set(0, 0.36, -0.45);
    actor.add(body, belly, head, nose, cottonTail);

    if (stage >= 2) {
      // Nơ vàng kép bo cong dễ thương
      [-0.08, 0.08].forEach((bx) => {
        const loop = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.15, 7), goldMat);
        loop.rotation.z = bx < 0 ? -Math.PI / 2 : Math.PI / 2;
        loop.scale.set(0.7, 1.0, 0.55);
        loop.position.set(bx, 1.18, 0.36);
        actor.add(loop);
      });
      const knot = makeSphere(THREE, 0.048, 8, 6, pinkMat);
      knot.position.set(0, 1.18, 0.38);
      actor.add(knot);
    }
    if (stage >= 3) {
      // Cánh tiên pha lê 2 đôi lấp lánh
      const fTopGeo = getButterflyWingGeo(THREE, true, 0.44, 0.34);
      const fBotGeo = getButterflyWingGeo(THREE, false, 0.3, 0.26);
      const fairyMat = mats.get('#FDE68A', { roughness: 0.25, transparent: true, opacity: 0.86, emissive: '#FACC15', emissiveIntensity: 0.25, side: THREE.DoubleSide });
      attachWingPair(THREE, actor, root, {
        shoulderX: 0.24,
        shoulderY: 0.62,
        shoulderZ: -0.12,
        sweepY: 0.62,
        liftZ: 0.16,
        flapAmp: 0.3,
        flapSpeed: 0.011,
        buildOneSide: (holder) => {
          const topW = new THREE.Mesh(fTopGeo, fairyMat);
          const botW = new THREE.Mesh(fBotGeo, fairyMat);
          const sparkle = makeSphere(THREE, 0.045, 6, 6, whiteMat, false, false);
          sparkle.position.set(0.24, 0.15, 0);
          holder.add(topW, botW, sparkle);
        },
      });
    }
    headTopY = 1.25;
    headZ = 0.2;
    neckY = 0.66;
    neckZ = 0.14;
  } else if (sp === 'pet_penguin') {
    // Chim cánh cụt mũm mĩm lưng xanh, bụng trắng tròn, vây bo giọt nước, chân màng cam & mũ hiệp sĩ mào cong
    const body = makeSphere(THREE, 0.42, 14, 10, c1Mat);
    body.scale.set(1.0, 1.15, 0.94);
    body.position.set(0, 0.5, 0);
    const belly = makeSphere(THREE, 0.34, 10, 8, whiteMat);
    belly.scale.set(0.94, 1.08, 0.72);
    belly.position.set(0, 0.48, 0.24);

    const head = makeSphere(THREE, 0.35, 14, 10, c1Mat);
    head.position.set(0, 0.96, 0.1);
    const faceMask = makeSphere(THREE, 0.27, 10, 8, whiteMat);
    faceMask.scale.set(1.0, 0.88, 0.7);
    faceMask.position.set(0, 0.92, 0.24);
    addEyes(0.12, 0.96, 0.42, 0.052);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 7), mats.get('#F97316', { roughness: 0.45 }));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.9, 0.49);

    // Bàn chân vịt tam giác bo tròn cam
    const footMat = mats.get('#F97316', { roughness: 0.5 });
    [-0.16, 0.16].forEach((fx) => {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.06, 3), footMat);
      foot.position.set(fx, 0.04, 0.15);
      foot.scale.set(1.0, 0.8, 1.35);
      actor.add(foot);
    });

    // Vây bơi bo cong giọt nước mượt mà có hoạt ảnh vẫy
    const flipperGeo = getTeardropFeatherGeo(THREE, 0.42, 0.16, 0.055);
    attachWingPair(THREE, actor, root, {
      shoulderX: 0.36,
      shoulderY: 0.66,
      shoulderZ: 0.04,
      sweepY: 0.25,
      liftZ: -2.15,
      flapAmp: 0.16,
      flapSpeed: 0.008,
      buildOneSide: (holder) => {
        const fin = new THREE.Mesh(flipperGeo, c1Mat);
        holder.add(fin);
      },
    });
    actor.add(body, belly, head, faceMask, beak);

    if (stage >= 2) {
      const scarfMat = mats.get('#EF4444', { roughness: 0.6 });
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.065, 8, 16), scarfMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(0, 0.74, 0.1);
      const scarfTail = new THREE.Mesh(getTeardropFeatherGeo(THREE, 0.26, 0.09, 0.03), scarfMat);
      scarfTail.position.set(0.18, 0.72, 0.3);
      scarfTail.rotation.x = Math.PI * 0.88;
      scarfTail.rotation.z = 0.25;
      actor.add(scarf, scarfTail);
    }
    if (stage >= 3) {
      const helm = makeSphere(THREE, 0.36, 12, 8, mats.get('#CBD5E1', { roughness: 0.3, metalness: 0.65 }), false, false);
      helm.scale.set(1.04, 0.65, 1.04);
      helm.position.set(0, 1.12, 0.1);
      // Mào mũ hiệp sĩ uốn cung mềm mại
      const plumeArc = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 14, Math.PI), mats.get('#EF4444', { roughness: 0.48 }));
      plumeArc.rotation.y = Math.PI / 2;
      plumeArc.position.set(0, 1.24, 0.08);
      actor.add(helm, plumeArc);
    }
    headTopY = 1.32;
    headZ = 0.1;
    neckY = 0.74;
    neckZ = 0.1;
  } else if (sp === 'pet_panda') {
    // Gấu trúc tròn mập dùng c1Mat (mình) & cSecMat (đai vai/tai/mắt/chân) nên biến thể đổi màu rõ nét!
    const body = makeSphere(THREE, 0.42, 14, 10, c1Mat);
    body.scale.set(1.04, 1.0, 1.15);
    body.position.set(0, 0.48, 0);
    const chestBand = makeCyl(THREE, 0.36, 0.4, 0.22, 12, cSecMat);
    chestBand.position.set(0, 0.62, 0.02);
    addLegs(cSecMat, cSecMat, 0.15, 0.24, 0.21, 0.22, -0.22);

    const head = makeSphere(THREE, 0.38, 14, 10, c1Mat);
    head.scale.set(1.08, 0.96, 1.0);
    head.position.set(0, 0.96, 0.2);
    [-0.28, 0.28].forEach((ex) => {
      const ear = makeSphere(THREE, 0.13, 8, 8, cSecMat);
      ear.position.set(ex, 1.28, 0.16);
      actor.add(ear);
    });
    [-0.14, 0.14].forEach((ex) => {
      const patch = makeSphere(THREE, 0.11, 10, 8, cSecMat);
      patch.scale.set(1.05, 1.25, 0.45);
      patch.position.set(ex, 0.98, 0.52);
      patch.rotation.z = ex < 0 ? 0.25 : -0.25;
      const iris = makeSphere(THREE, 0.042, 8, 6, whiteMat, false, false);
      iris.position.set(ex, 0.99, 0.57);
      const pupil = makeSphere(THREE, 0.022, 6, 6, eyeMat, false, false);
      pupil.position.set(ex, 0.99, 0.6);
      const blush = makeSphere(THREE, 0.052, 8, 6, pinkMat, false, false);
      blush.scale.set(1.25, 0.7, 0.45);
      blush.position.set(ex * 1.45, 0.88, 0.51);
      actor.add(patch, iris, pupil, blush);
    });
    const nose = makeSphere(THREE, 0.055, 8, 6, cSecMat);
    nose.position.set(0, 0.89, 0.58);
    const tail = makeSphere(THREE, 0.11, 8, 6, cSecMat);
    tail.position.set(0, 0.44, -0.48);
    actor.add(body, chestBand, head, nose, tail);

    if (stage >= 2) {
      const bandMat = mats.get('#EF4444', { roughness: 0.5 });
      const headband = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 16), bandMat);
      headband.rotation.x = Math.PI / 2;
      headband.position.set(0, 1.12, 0.2);
      // 2 dải băng bay phía sau
      [-0.08, 0.08].forEach((rx) => {
        const ribbon = new THREE.Mesh(getTeardropFeatherGeo(THREE, 0.24, 0.06, 0.02), bandMat);
        ribbon.position.set(rx, 1.1, -0.14);
        ribbon.rotation.x = -Math.PI * 0.75;
        ribbon.rotation.z = rx * 2.5;
        actor.add(ribbon);
      });
      actor.add(headband);
    }
    if (stage >= 3) {
      const bambooMat = mats.get('#16A34A', { roughness: 0.48 });
      const leafMat = mats.get('#22C55E', { roughness: 0.42, side: THREE.DoubleSide });
      const staffGrp = new THREE.Group();
      staffGrp.position.set(0.45, 0.62, 0.06);
      staffGrp.rotation.x = 0.6;
      staffGrp.rotation.z = 0.4;
      const bamboo = makeCyl(THREE, 0.044, 0.044, 1.05, 8, bambooMat);
      staffGrp.add(bamboo);
      [-0.28, 0, 0.28].forEach((ny) => {
        const node = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.01, 6, 10), creamMat);
        node.rotation.x = Math.PI / 2;
        node.position.y = ny;
        staffGrp.add(node);
      });
      const leaf = new THREE.Mesh(getTeardropFeatherGeo(THREE, 0.24, 0.08, 0.02), leafMat);
      leaf.position.set(0.03, 0.42, 0);
      leaf.rotation.z = -0.55;
      staffGrp.add(leaf);
      actor.add(staffGrp);
    }
    headTopY = 1.32;
    headZ = 0.2;
    neckY = 0.72;
    neckZ = 0.16;
  } else if (sp === 'pet_fox') {
    // Cáo lửa Kitsune mõm nhọn, chùm lông má, tai tam giác lớn, ức kem & quạt 7 đuôi rực rỡ (cấp 3+)
    const body = makeSphere(THREE, 0.36, 14, 10, c1Mat);
    body.scale.set(0.92, 0.92, 1.28);
    body.position.set(0, 0.46, 0);
    const ruff = makeSphere(THREE, 0.28, 10, 8, c2Mat);
    ruff.position.set(0, 0.54, 0.24);
    addLegs(c1Mat, darkMat, 0.12, 0.26, 0.18, 0.22, -0.22);

    const head = makeSphere(THREE, 0.34, 14, 10, c1Mat);
    head.scale.set(1.06, 0.92, 1.04);
    head.position.set(0, 0.9, 0.26);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.28, 8), c2Mat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.85, 0.62);
    const nose = makeSphere(THREE, 0.042, 8, 6, darkMat);
    nose.position.set(0, 0.85, 0.76);
    // Chùm lông má đặc trưng của cáo
    [-0.28, 0.28].forEach((cx) => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 5), c2Mat);
      tuft.position.set(cx, 0.84, 0.34);
      tuft.rotation.z = cx < 0 ? 1.15 : -1.15;
      actor.add(tuft);
    });
    addEyes(0.13, 0.94, 0.54, 0.052);

    [-0.2, 0.2].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 6), c1Mat);
      ear.position.set(ex, 1.24, 0.22);
      ear.rotation.z = ex < 0 ? 0.22 : -0.22;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 6), darkMat);
      tip.position.set(ex * 1.15, 1.34, 0.22);
      tip.rotation.z = ear.rotation.z;
      actor.add(ear, tip);
    });

    // Đuôi cáo (1 đuôi lớn cấp 1, 3 đuôi cấp 2, Quạt 7 Đuôi Kitsune ở cấp 3-4!)
    const tailCount = stage >= 3 ? 7 : stage === 2 ? 3 : 1;
    for (let t = 0; t < tailCount; t++) {
      const spread = tailCount === 1 ? 0 : ((t / (tailCount - 1)) - 0.5) * 1.5;
      const tGrp = new THREE.Group();
      tGrp.position.set(0, 0.48, -0.44);
      tGrp.rotation.y = spread;
      tGrp.rotation.x = 0.58 - Math.abs(spread) * 0.12;
      const fTail = makeSphere(THREE, 0.17, 10, 8, c1Mat);
      fTail.scale.set(0.85, 0.85, 1.65);
      fTail.position.set(0, 0.18, -0.22);
      const tTip = makeSphere(THREE, 0.13, 8, 6, stage >= 2 ? flameMat : whiteMat);
      tTip.position.set(0, 0.26, -0.42);
      tGrp.add(fTail, tTip);
      actor.add(tGrp);
    }
    actor.add(body, ruff, head, snout, nose);
    headTopY = 1.24;
    headZ = 0.26;
    neckY = 0.68;
    neckZ = 0.2;
  } else {
    // 'pet_phoenix' — Phượng Hoàng rực lửa, mào lông 3 chóp, mỏ vàng, đôi cánh lông vũ 3 tầng rực rỡ & đuôi lụa uốn cong
    const body = makeSphere(THREE, 0.36, 14, 10, c1Mat);
    body.scale.set(0.92, 1.16, 1.12);
    body.position.set(0, 0.56, 0);
    const chest = makeSphere(THREE, 0.26, 10, 8, goldMat);
    chest.position.set(0, 0.54, 0.22);

    const head = makeSphere(THREE, 0.31, 14, 10, c1Mat);
    head.position.set(0, 1.0, 0.2);
    addEyes(0.13, 1.04, 0.45, 0.052, goldMat);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6), goldMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.96, 0.54);

    // Mào phượng hoàng 3 chóp
    [-0.12, 0, 0.12].forEach((cx, idx) => {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.055, idx === 1 ? 0.36 : 0.26, 6), idx === 1 ? goldMat : flameMat);
      crest.position.set(cx, 1.32, 0.12 - Math.abs(cx) * 0.2);
      crest.rotation.x = -0.5;
      crest.rotation.z = -cx * 1.4;
      actor.add(crest);
    });

    // Cánh chim lửa 2 lớp lông vũ điêu khắc dùng bảng màu biến thể rõ rệt + vỗ cánh mượt
    const phSpan = stage >= 3 ? 0.78 : 0.52;
    const phChord = stage >= 3 ? 0.4 : 0.28;
    const phOuterGeo = getFeatheredWingGeo(THREE, phSpan, phChord, 0.045);
    const phMidGeo = getFeatheredWingGeo(THREE, phSpan * 0.72, phChord * 0.74, 0.052);
    attachWingPair(THREE, actor, root, {
      shoulderX: 0.28,
      shoulderY: 0.72,
      shoulderZ: -0.02,
      sweepY: 0.52,
      liftZ: 0.34,
      flapAmp: 0.28,
      flapSpeed: 0.01,
      buildOneSide: (holder) => {
        const joint = makeSphere(THREE, 0.085, 8, 6, cTrimMat);
        const outer = new THREE.Mesh(phOuterGeo, stage >= 2 ? cTrimMat : c1Mat);
        const inner = new THREE.Mesh(phMidGeo, flameMat);
        inner.position.set(0.02, 0.03, 0.012);
        holder.add(joint, outer, inner);
      },
    });

    // Đuôi dải lụa lửa 3 nhánh uốn lượn
    const tailRibbonGeo = getTeardropFeatherGeo(THREE, 0.72, 0.15, 0.036);
    [-0.3, 0, 0.3].forEach((ang, idx) => {
      const plume = new THREE.Mesh(tailRibbonGeo, idx === 1 ? cTrimMat : flameMat);
      plume.position.set(0, 0.44, -0.34);
      plume.rotation.x = -Math.PI * 0.62;
      plume.rotation.z = ang;
      actor.add(plume);
    });
    actor.add(body, chest, head, beak);
    headTopY = 1.34;
    headZ = 0.2;
    neckY = 0.76;
    neckZ = 0.16;
  }

  // ==================== ĐẶC TRƯNG HÌNH DÁNG 3D RIÊNG CHO TỪNG BIẾN THỂ ====================
  if (variant === 'pastel') {
    // Pastel kẹo ngọt: vòng cổ mây bồng bềnh 6 múi + 2 ăng-ten kẹo tròn trên đầu
    for (let pi = 0; pi < 6; pi++) {
      const a = (pi / 6) * Math.PI * 2;
      const puff = makeSphere(THREE, 0.11, 8, 6, pi % 2 === 0 ? c2Mat : cTrimMat);
      puff.position.set(Math.sin(a) * 0.26, neckY - 0.02, neckZ + Math.cos(a) * 0.24);
      actor.add(puff);
    }
    [-0.17, 0.17].forEach((ax, idx) => {
      const stalk = makeCyl(THREE, 0.016, 0.02, 0.24, 6, c2Mat);
      stalk.position.set(ax, headTopY + 0.08, headZ + 0.04);
      stalk.rotation.z = ax < 0 ? 0.28 : -0.28;
      const candy = makeSphere(THREE, 0.082, 9, 8, idx === 0 ? pinkMat : cTrimMat);
      candy.position.set(ax * 1.32, headTopY + 0.22, headZ + 0.04);
      actor.add(stalk, candy);
    });
  } else if (variant === 'royal') {
    // Royal hoàng gia: áo choàng nhung tím viền vàng + vương miện hoàng gia đính hồng ngọc
    const capeMat = mats.get('#4C1D95', { roughness: 0.48, side: THREE.DoubleSide });
    const capeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, neckY + 0.02, neckZ - 0.15),
      new THREE.Vector3(0, neckY - 0.22, neckZ - 0.56),
      new THREE.Vector3(0, 0.14, -0.78),
    ]);
    const cape = new THREE.Mesh(new THREE.TubeGeometry(capeCurve, 10, 0.34, 8, false), capeMat);
    cape.scale.set(1.25, 1.0, 0.22);
    const clasp = makeSphere(THREE, 0.075, 8, 6, goldMat);
    clasp.position.set(0, neckY - 0.02, neckZ + 0.26);
    const crownBand = makeCyl(THREE, 0.18, 0.15, 0.13, 10, goldMat);
    crownBand.position.set(0, headTopY + 0.05, headZ);
    actor.add(cape, clasp, crownBand);
    for (let c = 0; c < 6; c++) {
      const ca = (c / 6) * Math.PI * 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.14, 5), goldMat);
      point.position.set(Math.cos(ca) * 0.14, headTopY + 0.16, headZ + Math.sin(ca) * 0.14);
      actor.add(point);
    }
    const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mats.get('#EC4899', { roughness: 0.15, emissive: '#DB2777', emissiveIntensity: 0.35 }));
    ruby.position.set(0, headTopY + 0.18, headZ);
    actor.add(ruby);
  } else if (variant === 'cosmic') {
    // Cosmic ngân hà: vành đai Sao Thổ nghiêng phát sáng + 2 ngôi sao quay quanh + trăng lưỡi liềm trên trán
    const orbitGrp = new THREE.Group();
    orbitGrp.position.set(0, 0.62, 0);
    const saturnRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.036, 8, 28),
      mats.get('#22D3EE', { roughness: 0.2, emissive: '#06B6D4', emissiveIntensity: 0.72 })
    );
    saturnRing.rotation.set(1.22, 0.32, 0);
    orbitGrp.add(saturnRing);
    [0, Math.PI].forEach((ang, si) => {
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.095, 0),
        mats.get(si === 0 ? '#FDE047' : '#38BDF8', { emissive: si === 0 ? '#FACC15' : '#0284C7', emissiveIntensity: 0.7 })
      );
      star.position.set(Math.cos(ang) * 0.8, Math.sin(ang) * 0.2, Math.sin(ang) * 0.8);
      orbitGrp.add(star);
    });
    actor.add(orbitGrp);
    root.userData.variantOrbit = orbitGrp;

    const moonArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.028, 7, 14, Math.PI * 1.25),
      mats.get('#FEF08A', { emissive: '#FACC15', emissiveIntensity: 0.65 })
    );
    moonArc.position.set(0, headTopY + 0.11, headZ + 0.04);
    moonArc.rotation.z = -0.35;
    actor.add(moonArc);
  } else if (variant === 'golden') {
    // Golden hào quang mặt trời: bánh xe 8 tia sáng sau lưng quay chậm + vầng thái dương trên đầu
    const wheelGrp = new THREE.Group();
    wheelGrp.position.set(0, 0.78, -0.38);
    const sunRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.54, 0.032, 8, 24),
      mats.get('#FDE047', { roughness: 0.2, metalness: 0.6, emissive: '#F59E0B', emissiveIntensity: 0.55 })
    );
    wheelGrp.add(sunRing);
    for (let r = 0; r < 8; r++) {
      const ra = (r / 8) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 5), goldMat);
      ray.position.set(Math.cos(ra) * 0.68, Math.sin(ra) * 0.68, 0);
      ray.rotation.z = ra - Math.PI / 2;
      wheelGrp.add(ray);
    }
    actor.add(wheelGrp);
    root.userData.variantWheel = wheelGrp;

    const sunGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mats.get('#FEF08A', { emissive: '#F59E0B', emissiveIntensity: 0.65 }));
    sunGem.position.set(0, headTopY + 0.12, headZ + 0.04);
    actor.add(sunGem);
  }

  // ==================== VƯƠNG MIỆN CẤP 4 & 6 PHỤ KIỆN THÚ CƯNG ====================
  const acc = pet.accessoryId;
  if ((pet.stage >= 4 || acc === 'pacc_crown') && variant !== 'royal') {
    const crownBand = makeCyl(THREE, 0.17, 0.14, 0.12, 8, goldMat);
    crownBand.position.set(0, headTopY + 0.05, headZ);
    actor.add(crownBand);
    for (let c = 0; c < 5; c++) {
      const ca = (c / 5) * Math.PI * 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.11, 4), goldMat);
      point.position.set(Math.cos(ca) * 0.125, headTopY + 0.14, headZ + Math.sin(ca) * 0.125);
      actor.add(point);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), mats.get('#EC4899', { roughness: 0.2 }));
    gem.position.set(0, headTopY + 0.16, headZ);
    actor.add(gem);
  }
  if (acc === 'pacc_bow') {
    const bowCol = mats.get('#EC4899', { roughness: 0.45 });
    const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.16, 7), bowCol);
    bowL.rotation.z = -Math.PI / 2;
    bowL.scale.set(0.7, 1.0, 0.55);
    bowL.position.set(-0.085, headTopY + 0.03, headZ + 0.05);
    const bowR = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.16, 7), bowCol);
    bowR.rotation.z = Math.PI / 2;
    bowR.scale.set(0.7, 1.0, 0.55);
    bowR.position.set(0.085, headTopY + 0.03, headZ + 0.05);
    const knot = makeSphere(THREE, 0.045, 8, 6, goldMat);
    knot.position.set(0, headTopY + 0.03, headZ + 0.06);
    actor.add(bowL, bowR, knot);
  } else if (acc === 'pacc_bell') {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16), mats.get('#EF4444', { roughness: 0.5 }));
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, neckY, neckZ);
    const bell = makeSphere(THREE, 0.08, 8, 8, goldMat);
    bell.position.set(0, neckY - 0.04, neckZ + 0.25);
    actor.add(strap, bell);
  } else if (acc === 'pacc_glasses') {
    const gCol = mats.get('#0F172A', { roughness: 0.18, metalness: 0.45 });
    [-0.13, 0.13].forEach((gx) => {
      const lens = makeCyl(THREE, 0.085, 0.085, 0.03, 12, gCol);
      lens.rotation.x = Math.PI / 2;
      lens.scale.set(1.15, 1.0, 0.78);
      lens.position.set(gx, headTopY - 0.34, headZ + 0.34);
      actor.add(lens);
    });
    const bridge = makeCyl(THREE, 0.015, 0.015, 0.1, 6, goldMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, headTopY - 0.33, headZ + 0.34);
    actor.add(bridge);
  } else if (acc === 'pacc_scarf') {
    const scarfMat = mats.get('#EF4444', { roughness: 0.65 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.065, 8, 16), scarfMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, neckY, neckZ);
    const tail = new THREE.Mesh(getTeardropFeatherGeo(THREE, 0.28, 0.1, 0.032), scarfMat);
    tail.position.set(0.14, neckY - 0.04, neckZ + 0.24);
    tail.rotation.x = Math.PI * 0.88;
    tail.rotation.z = 0.25;
    actor.add(ring, tail);
  } else if (acc === 'pacc_wizard') {
    const wizMat = mats.get('#4338CA', { roughness: 0.55 });
    const brim = makeCyl(THREE, 0.32, 0.32, 0.04, 16, wizMat);
    brim.position.set(0, headTopY + 0.02, headZ);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 12), wizMat);
    cone.position.set(0, headTopY + 0.23, headZ);
    const band = makeCyl(THREE, 0.21, 0.21, 0.06, 12, goldMat);
    band.position.set(0, headTopY + 0.07, headZ);
    const starTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), goldMat);
    starTip.position.set(0, headTopY + 0.45, headZ);
    actor.add(brim, cone, band, starTip);
  }

  return root;
}

/**
 * Bảng màu giường / chăn / thảm / tranh đồng bộ giữa Nhà Phố (tổng quan) và Phòng Riêng
 */
function getPrivateRoomTheme(room, rooms = []) {
  if (!room || room.id === 'f2_parents') {
    return { bed: '#7C3AED', blanket: '#DDD6FE', rug: '#FBCFE8', poster: '#FDE047' };
  }
  const kidThemes = [
    { bed: '#0284C7', blanket: '#BAE6FD', rug: '#E0F2FE', poster: '#FDE047' },
    { bed: '#16A34A', blanket: '#BBF7D0', rug: '#DCFCE7', poster: '#FDBA74' },
    { bed: '#DB2777', blanket: '#FBCFE8', rug: '#FCE7F3', poster: '#BAE6FD' },
    { bed: '#D97706', blanket: '#FDE68A', rug: '#FEF3C7', poster: '#A7F3D0' },
    { bed: '#7C3AED', blanket: '#DDD6FE', rug: '#EDE9FE', poster: '#FBCFE8' },
    { bed: '#0D9488', blanket: '#99F6E4', rug: '#CCFBF1', poster: '#FDE047' },
  ];
  const kidRooms = (rooms || []).filter((r) => !r.id.startsWith('f1_') && !r.id.startsWith('f2_') && !r.isDisabled);
  const idx = Math.max(0, kidRooms.findIndex((r) => r.id === room.id));
  return kidThemes[idx % kidThemes.length];
}

function createBedroomFloorMat(THREE, textures) {
  return new THREE.MeshStandardMaterial({ map: textures.woodTex, roughness: 0.72, metalness: 0.05 });
}

/**
 * Dựng nội thất Nhà Phố 3D (Mở mặt cắt Isometric, cửa 2 cánh, nội thất đồng bộ với Phòng Riêng)
 */
function buildHouseInterior3D(THREE, mats, textures, rooms, state, wardrobeOpenedRoomId, isNight, findAnyCatalogItem, roomDecorSlots = []) {
  const group = new THREE.Group();
  const yShift = Math.max(0, (rooms.find((r) => r.id === 'f1_living')?.y || 570) - 570);
  const W = 1120 * WORLD_SCALE;
  const H = (800 + yShift) * WORLD_SCALE;

  const baseMat = mats.get('#1E293B', { roughness: 0.85 });
  const trimMat = mats.get('#FFFFFF', { roughness: 0.5 });
  const woodDark = mats.get('#78350F', { roughness: 0.72 });
  const woodMid = mats.get('#B47B48', { roughness: 0.68 });
  const woodDoor = mats.get('#92400E', { roughness: 0.62 });
  const woodDoorPanel = mats.get('#B45309', { roughness: 0.65 });
  const goldMat = mats.get('#FACC15', { roughness: 0.25, metalness: 0.6 });
  const bedroomFloorMat = createBedroomFloorMat(THREE, textures);

  // Outer foundation plinth
  const base = makeBox(THREE, W + 4.4, 0.45, H + 4.4, baseMat, false, true);
  base.position.set(W / 2, -0.22, H / 2);
  group.add(base);

  // Center corridor & staircase runner
  const hallW = 120 * WORLD_SCALE;
  const hallX = 560 * WORLD_SCALE;
  const hallFloor = makeBox(THREE, hallW, 0.12, H - 10 * WORLD_SCALE, mats.get('#E2E8F0', { roughness: 0.8 }), false, true);
  hallFloor.position.set(hallX, 0.06, H / 2);
  const hallRunner = makeBox(THREE, hallW * 0.46, 0.13, H - 24 * WORLD_SCALE, mats.get('#CBD5E1', { roughness: 0.78 }), false, true);
  hallRunner.position.set(hallX, 0.07, H / 2);
  group.add(hallFloor, hallRunner);

  for (let sy = 175; sy < 720 + yShift; sy += 30) {
    const step = makeBox(THREE, 3.3, 0.16, 0.72, mats.get('#94A3B8', { roughness: 0.68 }), false, true);
    step.position.set(hallX, 0.13, sy * WORLD_SCALE);
    group.add(step);
  }

  // Exit mat ("RA PHỐ") + Front Porch Arch Frame
  const exitMat = makeBox(THREE, 4.2, 0.14, 2.0, mats.get('#7C3AED', { roughness: 0.55 }));
  exitMat.position.set(hallX, 0.09, (735 + yShift) * WORLD_SCALE);
  const exitTrim = makeBox(THREE, 4.6, 0.12, 2.4, mats.get('#DDD6FE', { roughness: 0.6 }));
  exitTrim.position.set(hallX, 0.07, (735 + yShift) * WORLD_SCALE);
  group.add(exitTrim, exitMat);

  // Helper add hinged 3D wardrobe (double doors swing open when isOpen)
  const addWardrobe3D = (wx, wz, isOpen) => {
    const wGrp = new THREE.Group();
    wGrp.position.set(wx, 0.1, wz);
    const body = makeBox(THREE, 2.4, 2.6, 1.15, woodDark);
    body.position.y = 1.3;
    const crown = makeBox(THREE, 2.55, 0.16, 1.25, woodMid);
    crown.position.y = 2.66;
    wGrp.add(body, crown);

    if (isOpen) {
      const interior = makeBox(THREE, 2.1, 2.25, 0.9, mats.get('#FEF3C7', { roughness: 0.85 }));
      interior.position.set(0, 1.28, 0.16);
      const rod = makeCyl(THREE, 0.04, 0.04, 1.9, 8, mats.get('#94A3B8', { metalness: 0.7 }));
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0, 2.05, 0.2);
      wGrp.add(interior, rod);
      ['#EF4444', '#38BDF8', '#22C55E', '#FACC15'].forEach((sc, idx) => {
        const shirt = makeBox(THREE, 0.34, 0.72, 0.2, mats.get(sc, { roughness: 0.65 }));
        shirt.position.set(-0.62 + idx * 0.42, 1.62, 0.22);
        wGrp.add(shirt);
      });
      [-1, 1].forEach((side) => {
        const doorPivot = new THREE.Group();
        doorPivot.position.set(side * 1.12, 1.28, 0.58);
        doorPivot.rotation.y = side * 1.35;
        const leaf = makeBox(THREE, 1.08, 2.32, 0.1, woodMid);
        leaf.position.set(side * -0.54, 0, 0);
        doorPivot.add(leaf);
        wGrp.add(doorPivot);
      });
    } else {
      [-0.56, 0.56].forEach((dx) => {
        const doorLeaf = makeBox(THREE, 1.06, 2.34, 0.12, woodMid);
        doorLeaf.position.set(dx, 1.28, 0.58);
        const knob = makeSphere(THREE, 0.06, 8, 6, goldMat);
        knob.position.set(dx * 0.35, 1.25, 0.68);
        wGrp.add(doorLeaf, knob);
      });
    }
    group.add(wGrp);
  };

  // Helper add framed interior window
  const addInteriorWindow = (x, y, z, rotY) => {
    const wG = new THREE.Group();
    wG.position.set(x, y, z);
    wG.rotation.y = rotY;
    const frame = makeBox(THREE, 2.4, 1.65, 0.42, trimMat);
    const glass = makeBox(
      THREE,
      2.05,
      1.3,
      0.46,
      mats.get(isNight ? '#1E293B' : '#7DD3FC', {
        emissive: isNight ? '#312E81' : '#38BDF8',
        emissiveIntensity: isNight ? 0.35 : 0.22,
      })
    );
    const mullion = makeBox(THREE, 0.1, 1.3, 0.48, trimMat);
    wG.add(frame, glass, mullion);
    group.add(wG);
  };

  // Rooms with clear partition walls, doorway cut-outs, jambs & symmetrical 2-leaf double doors
  const wallH = 3.25;
  const dividerH = 1.05;
  rooms.forEach((r) => {
    const rx = (r.x + r.w / 2) * WORLD_SCALE;
    const rz = (r.y + r.h / 2) * WORLD_SCALE;
    const rw = r.w * WORLD_SCALE;
    const rd = r.h * WORLD_SCALE;
    const isBedroom = !r.isDisabled && (r.id === 'f2_parents' || (!r.id.startsWith('f1_') && !r.id.startsWith('f2_')));

    const floorMesh = makeBox(
      THREE,
      rw - 0.12,
      0.12,
      rd - 0.12,
      r.isDisabled
        ? mats.get('#94A3B8', { roughness: 0.8 })
        : isBedroom
          ? bedroomFloorMat
          : mats.get(r.floor || '#E5AA6C', { roughness: 0.74 }),
      false,
      true
    );
    floorMesh.position.set(rx, 0.06, rz);
    group.add(floorMesh);

    const ownerMember = isBedroom && r.ownerIds?.length ? state.members.find((m) => m.id === r.ownerIds[0]) : null;
    const wallCol = r.isDisabled ? '#CBD5E1' : (ownerMember && ownerMember.roomWall) || r.wall || '#FFF3DA';
    const wallMat = mats.get(wallCol, { roughness: 0.78 });
    const wainscotMat = mats.get(isBedroom ? wallCol : '#F1F5F9', { roughness: 0.76 });
    const isOpaquePrivateRoom = isBedroom || r.isDisabled;

    // Back North wall + baseboard trim
    const nWall = makeBox(THREE, rw, wallH, 0.32, wallMat);
    nWall.position.set(rx, wallH / 2, rz - rd / 2);
    const nTrim = makeBox(THREE, rw + 0.05, 0.35, 0.38, trimMat);
    nTrim.position.set(rx, 0.18, rz - rd / 2);
    group.add(nWall, nTrim);

    // Outer West/East wall + window (shared rooms on outer wall)
    const outerX = r.doorSide === 'right' ? rx - rw / 2 : rx + rw / 2;
    const sWall = makeBox(THREE, 0.32, wallH, rd, wallMat);
    sWall.position.set(outerX, wallH / 2, rz);
    const sTrim = makeBox(THREE, 0.38, 0.35, rd + 0.05, trimMat);
    sTrim.position.set(outerX, 0.18, rz);
    group.add(sWall, sTrim);
    if (!isOpaquePrivateRoom) {
      addInteriorWindow(outerX, 1.95, rz - rd * 0.08, Math.PI / 2);
    }

    // South wall: full height + privacy roof cap on private bedrooms so interior stays hidden from hallway; cutaway divider on shared rooms
    const sDivH = isOpaquePrivateRoom ? wallH : dividerH;
    const southDiv = makeBox(THREE, rw, sDivH, 0.24, wainscotMat);
    southDiv.position.set(rx, sDivH / 2, rz + rd / 2);
    const southCap = makeBox(THREE, rw + 0.08, 0.14, 0.32, trimMat);
    southCap.position.set(rx, sDivH + 0.04, rz + rd / 2);
    group.add(southDiv, southCap);

    // Hallway Partition Wall with doorway cut-out
    const partX = (r.doorSide === 'right' ? r.x + r.w : r.x) * WORLD_SCALE;
    const doorTop2D = r.y + r.h - 95;
    const doorBot2D = r.y + r.h - 5;
    const upperWallLen = Math.max(0.2, (doorTop2D - r.y) * WORLD_SCALE);
    const upperWallZ = (r.y + (doorTop2D - r.y) / 2) * WORLD_SCALE;

    const partWall = makeBox(THREE, 0.3, wallH, upperWallLen, wallMat);
    partWall.position.set(partX, wallH / 2, upperWallZ);
    const partTrim = makeBox(THREE, 0.36, 0.35, upperWallLen, trimMat);
    partTrim.position.set(partX, 0.18, upperWallZ);
    group.add(partWall, partTrim);

    // Doorway frame (lintel + 2 wooden jamb posts + threshold)
    const doorSpanZ = (doorBot2D - doorTop2D) * WORLD_SCALE;
    const doorCenterZ = ((doorTop2D + doorBot2D) / 2) * WORLD_SCALE;
    const lintelH = 0.72;
    const lintel = makeBox(THREE, 0.32, lintelH, doorSpanZ + 0.35, wallMat);
    lintel.position.set(partX, wallH - lintelH / 2, doorCenterZ);
    const postTop = makeBox(THREE, 0.4, 2.55, 0.26, woodDark);
    postTop.position.set(partX, 1.28, doorTop2D * WORLD_SCALE);
    const postBot = makeBox(THREE, 0.4, 2.55, 0.26, woodDark);
    postBot.position.set(partX, 1.28, doorBot2D * WORLD_SCALE);
    const headerBar = makeBox(THREE, 0.42, 0.22, doorSpanZ + 0.36, woodDark);
    headerBar.position.set(partX, 2.55, doorCenterZ);
    const threshold = makeBox(THREE, 0.45, 0.13, doorSpanZ, woodMid);
    threshold.position.set(partX, 0.07, doorCenterZ);
    group.add(lintel, postTop, postBot, headerBar, threshold);

    // Symmetrical 2-leaf Double Door ("Cửa 2 cánh")
    const isLockedOrClosed = Boolean(r.isDisabled || (r.ownerIds?.length > 0 && !r.isUnlocked));
    const leafLen = Math.max(0.75, (doorSpanZ - 0.34) * 0.5);
    const leafMat = r.isDisabled ? mats.get('#64748B', { roughness: 0.7 }) : woodDoor;
    const insetMat = r.isDisabled ? mats.get('#475569', { roughness: 0.72 }) : woodDoorPanel;
    const knobSide = r.doorSide === 'right' ? 0.1 : -0.1;

    [-1, 1].forEach((side) => {
      const pivot = new THREE.Group();
      pivot.position.set(
        partX,
        0.12,
        side === -1 ? doorTop2D * WORLD_SCALE + 0.14 : doorBot2D * WORLD_SCALE - 0.14
      );
      const leaf = makeBox(THREE, 0.13, 2.36, leafLen, leafMat);
      leaf.position.set(0, 1.18, -side * (leafLen / 2));
      const panelTop = makeBox(THREE, 0.16, 0.85, leafLen * 0.66, insetMat);
      panelTop.position.set(0, 1.72, -side * (leafLen / 2));
      const panelBot = makeBox(THREE, 0.16, 0.75, leafLen * 0.66, insetMat);
      panelBot.position.set(0, 0.68, -side * (leafLen / 2));
      const handle = makeSphere(THREE, 0.07, 8, 6, goldMat);
      handle.position.set(knobSide, 1.14, -side * (leafLen - 0.22));
      pivot.add(leaf, panelTop, panelBot, handle);

      if (isLockedOrClosed) {
        pivot.rotation.y = 0;
      } else {
        pivot.rotation.y = r.doorSide === 'right' ? side * 1.28 : -side * 1.28;
      }
      group.add(pivot);
    });

    if (isLockedOrClosed) {
      const lockBadge = makeBox(THREE, 0.24, 0.32, 0.26, goldMat);
      lockBadge.position.set(partX, 1.26, doorCenterZ);
      group.add(lockBadge);
    }

    // Privacy ceiling enclosure for private bedrooms & disabled rooms so furniture is hidden from hallway view
    if (isOpaquePrivateRoom) {
      const roofCap = makeBox(
        THREE,
        rw - 0.18,
        0.16,
        rd - 0.18,
        mats.get(r.isDisabled ? '#94A3B8' : wallCol, { roughness: 0.72 }),
        false,
        true
      );
      roofCap.position.set(rx, wallH - 0.08, rz);
      const roofBorder = makeBox(THREE, rw + 0.06, 0.08, rd + 0.06, trimMat);
      roofBorder.position.set(rx, wallH + 0.02, rz);
      group.add(roofCap, roofBorder);
    }
  });

  // 1. PHÒNG KHÁCH (f1_living): Sofa chữ L, bàn trà, TV + kệ sát tường Bắc, Bảng nhiệm vụ sát tường Bắc
  const f1LivingTopZ = (560 + yShift) * WORLD_SCALE + 0.16;
  const sofaBase = makeBox(THREE, 5.2, 0.65, 2.1, mats.get('#F43F5E', { roughness: 0.72 }));
  sofaBase.position.set(200 * WORLD_SCALE, 0.42, (690 + yShift) * WORLD_SCALE);
  const sofaBack = makeBox(THREE, 5.2, 0.65, 0.55, mats.get('#E11D48', { roughness: 0.72 }));
  sofaBack.position.set(200 * WORLD_SCALE, 0.92, (704 + yShift) * WORLD_SCALE);
  const sofaSide = makeBox(THREE, 1.5, 0.65, 2.6, mats.get('#F43F5E', { roughness: 0.72 }));
  sofaSide.position.set(162 * WORLD_SCALE, 0.42, (662 + yShift) * WORLD_SCALE);
  [-1.6, 0, 1.6].forEach((px, idx) => {
    const cush = makeBox(THREE, 1.1, 0.42, 0.36, mats.get(idx === 1 ? '#FDE047' : '#FFFFFF', { roughness: 0.8 }));
    cush.position.set(200 * WORLD_SCALE + px, 0.9, (695 + yShift) * WORLD_SCALE);
    group.add(cush);
  });
  const coffeeTbl = makeBox(THREE, 2.8, 0.48, 1.4, woodMid);
  coffeeTbl.position.set(235 * WORLD_SCALE, 0.34, (652 + yShift) * WORLD_SCALE);
  const livingRug = makeBox(THREE, 5.8, 0.06, 3.4, mats.get('#DBEAFE', { roughness: 0.9 }), false, true);
  livingRug.position.set(225 * WORLD_SCALE, 0.13, (662 + yShift) * WORLD_SCALE);

  const tvConsole = makeBox(THREE, 3.4, 0.7, 0.85, woodDark);
  tvConsole.position.set(320 * WORLD_SCALE, 0.45, f1LivingTopZ + 0.44);
  const tvFrame = makeBox(THREE, 2.7, 1.65, 0.25, mats.get('#0F172A', { roughness: 0.28 }));
  tvFrame.position.set(320 * WORLD_SCALE, 1.68, f1LivingTopZ + 0.16);
  const tvScreen = makeBox(THREE, 2.42, 1.38, 0.28, mats.get('#38BDF8', { emissive: '#0284C7', emissiveIntensity: 0.45 }));
  tvScreen.position.set(320 * WORLD_SCALE, 1.68, f1LivingTopZ + 0.16);

  const boardFrame = makeBox(THREE, 2.5, 1.7, 0.18, woodMid);
  boardFrame.position.set(427 * WORLD_SCALE, 1.75, f1LivingTopZ + 0.1);
  const boardFace = makeBox(THREE, 2.25, 1.45, 0.22, mats.get('#FDE68A', { roughness: 0.7 }));
  boardFace.position.set(427 * WORLD_SCALE, 1.75, f1LivingTopZ + 0.1);
  [-0.6, 0.1, 0.7].forEach((nx, i) => {
    const note = makeBox(THREE, 0.45, 0.45, 0.24, mats.get(['#FB7185', '#4ADE80', '#38BDF8'][i], { roughness: 0.6 }));
    note.position.set(427 * WORLD_SCALE + nx, 1.82 + (i === 1 ? -0.32 : 0.12), f1LivingTopZ + 0.11);
    group.add(note);
  });
  group.add(livingRug, sofaBase, sofaBack, sofaSide, coffeeTbl, tvConsole, tvFrame, tvScreen, boardFrame, boardFace);

  // 2. PHÒNG BẾP & ĂN (f1_dining): Bàn ăn 4 ghế + quầy bếp sát tường Bắc + tủ lạnh sát góc Đông-Bắc
  const dx = 830 * WORLD_SCALE;
  const dz = (675 + yShift) * WORLD_SCALE;
  const tableTop = makeCyl(THREE, 2.4, 2.4, 0.22, 16, woodMid);
  tableTop.position.set(dx, 0.96, dz);
  const runner = makeBox(THREE, 3.6, 0.04, 1.1, mats.get('#FB7185', { roughness: 0.8 }));
  runner.position.set(dx, 1.09, dz);
  const tableLeg = makeCyl(THREE, 0.45, 0.75, 0.9, 10, woodDark);
  tableLeg.position.set(dx, 0.48, dz);
  group.add(tableTop, runner, tableLeg);

  [
    [-2.7, 0],
    [2.7, 0],
    [0, -2.7],
    [0, 2.7],
  ].forEach(([cx, cz]) => {
    const seat = makeBox(THREE, 1.05, 0.16, 1.05, mats.get('#38BDF8', { roughness: 0.65 }));
    seat.position.set(dx + cx, 0.62, dz + cz);
    const leg = makeCyl(THREE, 0.12, 0.12, 0.55, 6, woodDark);
    leg.position.set(dx + cx, 0.34, dz + cz);
    group.add(seat, leg);
  });

  const counterZ = f1LivingTopZ + 0.72;
  const counter = makeBox(THREE, 6.4, 1.2, 1.4, mats.get('#F8FAFC', { roughness: 0.5 }));
  counter.position.set(820 * WORLD_SCALE, 0.68, counterZ);
  const counterTop = makeBox(THREE, 6.5, 0.14, 1.5, mats.get('#CBD5E1', { roughness: 0.4 }));
  counterTop.position.set(820 * WORLD_SCALE, 1.32, counterZ);
  const sink = makeBox(THREE, 1.4, 0.08, 0.9, mats.get('#94A3B8', { metalness: 0.5 }));
  sink.position.set(790 * WORLD_SCALE, 1.4, counterZ);
  const fridgeX = 1020 * WORLD_SCALE - 0.18 - 1.02;
  const fridgeZ = f1LivingTopZ + 0.78;
  const fridge = makeBox(THREE, 2.0, 3.0, 1.5, mats.get('#34D399', { roughness: 0.38 }));
  fridge.position.set(fridgeX, 1.6, fridgeZ);
  const fridgeLine = makeBox(THREE, 2.04, 0.08, 1.54, mats.get('#FFFFFF', { roughness: 0.4 }));
  fridgeLine.position.set(fridgeX, 2.1, fridgeZ);
  group.add(counter, counterTop, sink, fridge, fridgeLine);

  // 3. PHÒNG SINH HOẠT CHUNG (f2_common): Tủ sách sát tường Bắc + thảm tròn + gối lười đọc sách
  const f2Common = rooms.find((r) => r.id === 'f2_common');
  const f2CommonTopZ = (f2Common ? f2Common.y : 340 + yShift) * WORLD_SCALE + 0.16;
  const shelfX = 225 * WORLD_SCALE;
  const shelfZ = f2CommonTopZ + 0.58;
  const rug = makeCyl(THREE, 3.8, 3.8, 0.07, 22, mats.get('#FCE7F3', { roughness: 0.9 }), false, true);
  rug.position.set(shelfX + 3.2, 0.12, f2CommonTopZ + 4.8);
  const bookshelf = makeBox(THREE, 5.2, 3.0, 1.1, woodDark);
  bookshelf.position.set(shelfX, 1.55, shelfZ);
  const bookCols = ['#EF4444', '#F59E0B', '#22C55E', '#38BDF8', '#A855F7', '#EC4899'];
  for (let row = 0; row < 3; row++) {
    for (let b = 0; b < 6; b++) {
      const book = makeBox(THREE, 0.62, 0.56, 0.8, mats.get(bookCols[(row + b) % bookCols.length], { roughness: 0.6 }));
      book.position.set(shelfX - 1.9 + b * 0.76, 0.65 + row * 0.88, shelfZ + 0.22);
      group.add(book);
    }
  }
  const beanbag = makeSphere(THREE, 1.05, 10, 8, mats.get('#FB923C', { roughness: 0.85 }));
  beanbag.scale.set(1.15, 0.65, 1.15);
  beanbag.position.set(shelfX + 3.4, 0.45, f2CommonTopZ + 5.0);
  group.add(rug, bookshelf, beanbag);

  // Only render placed decor that sits inside open shared rooms (never on doorways or inside hidden bedrooms)
  const sharedFloorIds = new Set(['f1_living', 'f1_dining', 'f2_common']);
  const sharedRooms = rooms.filter((rm) => sharedFloorIds.has(rm.id));
  state.members.forEach((m) => {
    (m.roomDecor || []).forEach((d) => {
      if (d.id === 'd_bookshelf') return;
      const dy = d.y + yShift;
      const inShared = sharedRooms.some((rm) => d.x >= rm.x + 25 && d.x <= rm.x + rm.w - 25 && dy >= rm.y + 25 && dy <= rm.y + rm.h - 20);
      if (!inShared) return;
      const decorMesh = buildDecorProp3D(THREE, mats, d.id, findAnyCatalogItem);
      decorMesh.position.set(d.x * WORLD_SCALE, 0.1, dy * WORLD_SCALE);
      group.add(decorMesh);
    });
  });

  return group;
}

/**
 * Dựng 1 món đồ trang trí 3D cho phòng riêng / phòng khách
 */
function buildDecorProp3D(THREE, mats, decorId, findAnyCatalogItem) {
  return buildCatalogItem3D(THREE, mats, decorId, findAnyCatalogItem);
}

/**
 * Dựng Phòng Riêng 3D (đồng bộ 100% thiết kế với phòng trong Nhà Phố + cửa 2 cánh + toàn bộ không gian 760x420)
 */
function buildPrivateRoom3D(THREE, mats, textures, room, houseRooms, ownerMember, wardrobeOpenedRoomId, isNight, roomDecorSlots, findAnyCatalogItem) {
  const g = new THREE.Group();
  const W = 760 * WORLD_SCALE;
  const H = 420 * WORLD_SCALE;
  const wallCol = (ownerMember && ownerMember.roomWall) || (room && room.wall) || '#D5F5E3';
  const theme = getPrivateRoomTheme(room, houseRooms);

  const floorMat = createBedroomFloorMat(THREE, textures);
  const floor = makeBox(THREE, W, 0.2, H, floorMat, false, true);
  floor.position.set(W / 2, -0.05, H / 2);
  g.add(floor);

  const wallMat = mats.get(wallCol, { roughness: 0.78 });
  const trimMat = mats.get('#FFFFFF', { roughness: 0.5 });
  const woodDark = mats.get('#78350F', { roughness: 0.72 });
  const woodMid = mats.get('#B47B48', { roughness: 0.68 });
  const woodDoor = mats.get('#92400E', { roughness: 0.62 });
  const woodDoorPanel = mats.get('#B45309', { roughness: 0.65 });
  const goldMat = mats.get('#FACC15', { roughness: 0.25, metalness: 0.6 });

  const doorSide = room?.doorSide === 'right' ? 'right' : 'left';
  const doorTopZ = 265 * WORLD_SCALE;
  const doorBotZ = 355 * WORLD_SCALE;
  const doorSpanZ = doorBotZ - doorTopZ;
  const doorCenterZ = (doorTopZ + doorBotZ) / 2;

  const wallH = 5.4;
  const nWall = makeBox(THREE, W + 0.6, wallH, 0.45, wallMat);
  nWall.position.set(W / 2, wallH / 2, -0.225);
  const nTrim = makeBox(THREE, W + 0.5, 0.42, 0.5, trimMat);
  nTrim.position.set(W / 2, 0.22, -0.18);
  g.add(nWall, nTrim);

  // Build West & East walls: side WITHOUT exit door is solid; side WITH exit door has doorway cut-out matching hallway!
  const addSolidSideWall = (wx) => {
    const sw = makeBox(THREE, 0.45, wallH, H, wallMat);
    sw.position.set(wx, wallH / 2, H / 2);
    const st = makeBox(THREE, 0.5, 0.42, H, trimMat);
    st.position.set(wx, 0.22, H / 2);
    g.add(sw, st);
  };

  const addDoorSideWall = (wx, inwardSign) => {
    // Upper section (from z = 0 to doorTopZ)
    const upperLen = doorTopZ;
    const uWall = makeBox(THREE, 0.45, wallH, upperLen, wallMat);
    uWall.position.set(wx, wallH / 2, upperLen / 2);
    const uTrim = makeBox(THREE, 0.5, 0.42, upperLen, trimMat);
    uTrim.position.set(wx, 0.22, upperLen / 2);
    g.add(uWall, uTrim);

    // Lower section (from doorBotZ to H)
    const lowerLen = Math.max(0.2, H - doorBotZ);
    const lWall = makeBox(THREE, 0.45, wallH, lowerLen, wallMat);
    lWall.position.set(wx, wallH / 2, doorBotZ + lowerLen / 2);
    const lTrim = makeBox(THREE, 0.5, 0.42, lowerLen, trimMat);
    lTrim.position.set(wx, 0.22, doorBotZ + lowerLen / 2);
    g.add(lWall, lTrim);

    // Doorway lintel, jamb posts, header & threshold
    const lintelH = wallH - 2.65;
    const lintel = makeBox(THREE, 0.45, lintelH, doorSpanZ + 0.4, wallMat);
    lintel.position.set(wx, wallH - lintelH / 2, doorCenterZ);
    const postTop = makeBox(THREE, 0.52, 2.65, 0.28, woodDark);
    postTop.position.set(wx, 1.325, doorTopZ);
    const postBot = makeBox(THREE, 0.52, 2.65, 0.28, woodDark);
    postBot.position.set(wx, 1.325, doorBotZ);
    const headerBar = makeBox(THREE, 0.54, 0.22, doorSpanZ + 0.4, woodDark);
    headerBar.position.set(wx, 2.65, doorCenterZ);
    const threshold = makeBox(THREE, 0.9, 0.14, doorSpanZ + 0.1, woodMid);
    threshold.position.set(wx + inwardSign * 0.15, 0.07, doorCenterZ);
    g.add(lintel, postTop, postBot, headerBar, threshold);

    // Symmetrical 2-leaf Double Exit Door swinging inward
    const exitLeafLen = Math.max(0.9, (doorSpanZ - 0.34) * 0.5);
    [-1, 1].forEach((side) => {
      const piv = new THREE.Group();
      piv.position.set(
        wx + inwardSign * 0.08,
        0.12,
        side === -1 ? doorTopZ + 0.14 : doorBotZ - 0.14
      );
      piv.rotation.y = inwardSign > 0 ? -side * 1.26 : side * 1.26;
      const leaf = makeBox(THREE, 0.14, 2.48, exitLeafLen, woodDoor);
      leaf.position.set(0, 1.24, -side * (exitLeafLen / 2));
      const panel = makeBox(THREE, 0.17, 1.85, exitLeafLen * 0.68, woodDoorPanel);
      panel.position.set(0, 1.28, -side * (exitLeafLen / 2));
      const handle = makeSphere(THREE, 0.08, 8, 6, goldMat);
      handle.position.set(inwardSign * 0.11, 1.18, -side * (exitLeafLen - 0.24));
      piv.add(leaf, panel, handle);
      g.add(piv);
    });
  };

  if (doorSide === 'right') {
    addSolidSideWall(-0.225);
    addDoorSideWall(W + 0.225, -1);
  } else {
    addDoorSideWall(-0.225, 1);
    addSolidSideWall(W + 0.225);
  }

  // Centered Window on North wall with mullions
  const winFrame = makeBox(THREE, 4.6, 2.9, 0.55, trimMat);
  winFrame.position.set(380 * WORLD_SCALE, 3.25, -0.15);
  const winGlass = makeBox(
    THREE,
    4.1,
    2.4,
    0.6,
    mats.get(isNight ? '#1E293B' : '#7DD3FC', { emissive: isNight ? '#312E81' : '#38BDF8', emissiveIntensity: isNight ? 0.35 : 0.22 })
  );
  winGlass.position.set(380 * WORLD_SCALE, 3.25, -0.15);
  const winMullion = makeBox(THREE, 0.14, 2.4, 0.64, trimMat);
  winMullion.position.set(380 * WORLD_SCALE, 3.25, -0.15);
  g.add(winFrame, winGlass, winMullion);

  // Framed wall poster next to window
  const posterFrame = makeBox(THREE, 2.2, 1.55, 0.14, woodMid);
  posterFrame.position.set(535 * WORLD_SCALE, 3.25, 0.04);
  const posterArt = makeBox(THREE, 1.85, 1.22, 0.16, mats.get(theme.poster, { roughness: 0.6 }));
  posterArt.position.set(535 * WORLD_SCALE, 3.25, 0.05);
  g.add(posterFrame, posterArt);

  // Bed + Headboard + Nightstand & Lamp FLUSH in upper-left corner (North x West inner walls)
  const headboard = makeBox(THREE, 6.0, 2.1, 0.35, woodDark);
  headboard.position.set(3.04, 1.05, 0.2);
  const bedBase = makeBox(THREE, 5.8, 0.9, 4.2, mats.get(theme.bed, { roughness: 0.72 }));
  bedBase.position.set(2.94, 0.45, 2.45);
  const pillow = makeBox(THREE, 3.8, 0.35, 0.9, trimMat);
  pillow.position.set(2.94, 1.0, 0.88);
  const blanket = makeBox(THREE, 5.4, 0.32, 2.75, mats.get(theme.blanket, { roughness: 0.82 }));
  blanket.position.set(2.94, 0.96, 3.12);
  const nightstand = makeBox(THREE, 1.45, 1.05, 1.25, woodMid);
  nightstand.position.set(6.82, 0.52, 0.66);
  const lampShade = makeCyl(THREE, 0.3, 0.48, 0.5, 10, mats.get('#FDE047', { emissive: '#FACC15', emissiveIntensity: isNight ? 1.85 : 0.45 }));
  lampShade.position.set(6.82, 1.45, 0.66);
  g.add(bedBase, headboard, blanket, pillow, nightstand, lampShade);

  // Double-door Hinged Wardrobe FLUSH in upper-right corner (North x East inner walls)
  const isOpen = Boolean(room && wardrobeOpenedRoomId === room.id);
  const wardGroup = new THREE.Group();
  wardGroup.position.set(W - 1.94, 0.1, 0.84);
  const wardBody = makeBox(THREE, 3.8, 4.0, 1.6, woodDark);
  wardBody.position.y = 2.0;
  const wardCrown = makeBox(THREE, 4.0, 0.22, 1.75, woodMid);
  wardCrown.position.y = 4.1;
  wardGroup.add(wardBody, wardCrown);
  if (isOpen) {
    const inner = makeBox(THREE, 3.4, 3.5, 1.2, mats.get('#FEF3C7', { roughness: 0.85 }));
    inner.position.set(0, 1.9, 0.25);
    const rod = makeCyl(THREE, 0.06, 0.06, 3.0, 8, mats.get('#94A3B8', { metalness: 0.7 }));
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, 3.1, 0.28);
    wardGroup.add(inner, rod);
    ['#EF4444', '#38BDF8', '#22C55E', '#FACC15'].forEach((sc, idx) => {
      const shirt = makeBox(THREE, 0.54, 1.1, 0.28, mats.get(sc, { roughness: 0.65 }));
      shirt.position.set(-1.0 + idx * 0.66, 2.45, 0.32);
      wardGroup.add(shirt);
    });
    [-1, 1].forEach((side) => {
      const piv = new THREE.Group();
      piv.position.set(side * 1.8, 1.9, 0.82);
      piv.rotation.y = side * 1.35;
      const dLeaf = makeBox(THREE, 1.72, 3.6, 0.12, woodMid);
      dLeaf.position.set(side * -0.86, 0, 0);
      piv.add(dLeaf);
      wardGroup.add(piv);
    });
  } else {
    [-0.88, 0.88].forEach((dx) => {
      const dLeaf = makeBox(THREE, 1.72, 3.6, 0.14, woodMid);
      dLeaf.position.set(dx, 1.95, 0.84);
      const knob = makeSphere(THREE, 0.09, 8, 6, goldMat);
      knob.position.set(dx * 0.25, 1.9, 0.96);
      wardGroup.add(dLeaf, knob);
    });
  }
  g.add(wardGroup);

  // Center themed oval rug
  const rug = makeCyl(THREE, 6.8, 6.8, 0.08, 24, mats.get(theme.rug, { roughness: 0.88 }), false, true);
  rug.scale.set(1.18, 1, 0.6);
  rug.position.set(380 * WORLD_SCALE, 0.09, 230 * WORLD_SCALE);
  g.add(rug);

  // Continuous low South cutaway divider wall
  const divH = 1.05;
  const sWall = makeBox(THREE, W + 0.4, divH, 0.28, wallMat);
  sWall.position.set(W / 2, divH / 2, H + 0.06);
  const sCap = makeBox(THREE, W + 0.5, 0.14, 0.34, trimMat);
  sCap.position.set(W / 2, divH + 0.04, H + 0.06);
  g.add(sWall, sCap);

  // 8 Decor Slots spread cleanly across entire 760x420 room
  const slotsMap = (ownerMember && ownerMember.roomSlots) || {};
  roomDecorSlots.forEach((slot) => {
    const sx = slot.x * WORLD_SCALE;
    const sz = slot.y * WORLD_SCALE;
    const placedId = slotsMap[slot.id];
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.05, 18),
      mats.get(placedId ? '#14B8A6' : '#94A3B8', { roughness: 0.6 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(sx, 0.08, sz);
    g.add(ring);

    if (placedId) {
      const prop = buildDecorProp3D(THREE, mats, placedId, findAnyCatalogItem);
      prop.position.set(sx, 0.08, sz);
      g.add(prop);
    }
  });

  return g;
}

/**
 * Khởi tạo Engine 3D Low-Poly Isometric
 */
export async function createScene3D(canvasEl) {
  if (!_THREE) {
    if (window.__THREE_READY__) {
      _THREE = await window.__THREE_READY__;
    }
    if (!_THREE && window.THREE) {
      _THREE = window.THREE;
    }
  }
  const THREE = _THREE;
  if (!THREE) {
    throw new Error('Three.js chưa sẵn sàng từ CDN.');
  }

  const isSoftwareGl = detectSoftwareWebGL();
  const renderer = new THREE.WebGLRenderer({
    canvas: canvasEl,
    antialias: !isSoftwareGl,
    powerPreference: 'default',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PASTEL_PALETTE.skyDay);
  scene.fog = new THREE.Fog(PASTEL_PALETTE.skyDay, 95, 225);

  if (window.THREE_ROOM_ENV) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new window.THREE_ROOM_ENV(), 0.04).texture;
    scene.environmentIntensity = 0.85;
    pmrem.dispose();
  }

  // Dual Cameras: OrthographicCamera (45° Isometric default) + PerspectiveCamera (XCity oblique view)
  let savedCameraMode = 'ortho';
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem(CAMERA_MODE_STORAGE_KEY) === 'perspective') {
      savedCameraMode = 'perspective';
    }
  } catch {
    // ignore storage errors
  }

  const baseHalfH = 14.5;
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const orthoCamera = new THREE.OrthographicCamera(
    -baseHalfH * aspect,
    baseHalfH * aspect,
    baseHalfH,
    -baseHalfH,
    -220,
    450
  );
  const perspCamera = new THREE.PerspectiveCamera(44, aspect, 0.5, 580);

  // Procedural Gradient + Starry Night Sky Dome
  const skyDome = buildSkyDome(THREE);
  scene.add(skyDome.mesh);

  // Studio / Outdoor balanced lighting (crisp daytime, high-contrast glowing night)
  const hemiLight = new THREE.HemisphereLight('#CFEFFF', '#5A9E3C', 0.58);
  hemiLight.position.set(0, 60, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#FFF3D6', 1.34);
  sunLight.position.set(36, 48, 30);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.width = isSoftwareGl ? 512 : 1024;
  sunLight.shadow.mapSize.height = isSoftwareGl ? 512 : 1024;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 140;
  const shadowSpan = 30;
  sunLight.shadow.camera.left = -shadowSpan;
  sunLight.shadow.camera.right = shadowSpan;
  sunLight.shadow.camera.top = shadowSpan;
  sunLight.shadow.camera.bottom = -shadowSpan;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.03;
  sunLight.shadow.radius = 2;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight('#93C5FD', 0.26);
  rimLight.position.set(-28, 22, -24);
  scene.add(rimLight);

  // Persistent real PointLight pool (zero shader recompiles, illuminates ground, buildings & characters at night)
  const lampPointLights = Array.from({ length: 3 }, () => {
    const pl = new THREE.PointLight('#FDE047', 0, 24, 1.45);
    scene.add(pl);
    return pl;
  });
  const buildingPointLights = Array.from({ length: 3 }, () => {
    const pl = new THREE.PointLight('#FBBF24', 0, 26, 1.45);
    scene.add(pl);
    return pl;
  });
  const carPointLights = Array.from({ length: 2 }, () => {
    const pl = new THREE.PointLight('#FEF9C3', 0, 22, 1.5);
    scene.add(pl);
    return pl;
  });
  const playerNightLight = new THREE.PointLight('#FDE68A', 0, 9.5, 1.7);
  scene.add(playerNightLight);
  const yachtPointLight = new THREE.PointLight('#FDE68A', 0, 28, 1.35);
  scene.add(yachtPointLight);
  const interiorPointLights = Array.from({ length: 2 }, () => {
    const pl = new THREE.PointLight('#FFE4A0', 0, 44, 1.2);
    scene.add(pl);
    return pl;
  });
  const nightLampAnchors = [];
  const nightBuildingAnchors = [];

  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy?.() || 1);
  const textures = createProceduralTextures(THREE, maxAniso);
  const mats = createMaterialCache(THREE);

  // Groups for clean scene switching
  const worldGroup = new THREE.Group();
  const actorsGroup = new THREE.Group();
  const vehiclesGroup = new THREE.Group();
  const pedestriansGroup = new THREE.Group();
  const weatherGroup = new THREE.Group();
  scene.add(worldGroup, actorsGroup, vehiclesGroup, pedestriansGroup, weatherGroup);

  // Ambient sidewalk pedestrians (strolling along avenues to liven up the city)
  const PEDESTRIAN_PALETTES = [
    { shirt: '#EF4444', pants: '#1E293B', hair: '#1E293B', hairStyle: 'short', pantsStyle: 'pants', outfit: '' },
    { shirt: '#38BDF8', pants: '#334155', hair: '#78350F', hairStyle: 'bob', pantsStyle: 'skirt', outfit: '🎀' },
    { shirt: '#10B981', pants: '#475569', hair: '#1E293B', hairStyle: 'spiky', pantsStyle: 'shorts', outfit: '🧢' },
    { shirt: '#F59E0B', pants: '#1E3A8A', hair: '#92400E', hairStyle: 'ponytail', pantsStyle: 'pants', outfit: '🎒' },
    { shirt: '#EC4899', pants: '#F8FAFC', hair: '#451A03', hairStyle: 'wavy', pantsStyle: 'skirt', outfit: '' },
    { shirt: '#8B5CF6', pants: '#334155', hair: '#0F172A', hairStyle: 'sidepart', pantsStyle: 'pants', outfit: '🕶️' },
    { shirt: '#F97316', pants: '#1E293B', hair: '#B45309', hairStyle: 'braids', pantsStyle: 'shorts', outfit: '' },
    { shirt: '#14B8A6', pants: '#475569', hair: '#1E293B', hairStyle: 'curly', pantsStyle: 'pants', outfit: '🧣' },
  ];
  let currentPedestrianTheme = 'classic';
  let pedestrianEntries = [];
  function rebuildPedestriansForTheme(themeId) {
    currentPedestrianTheme = normalizeMapTerrainTheme(themeId);
    while (pedestriansGroup.children.length > 0) {
      pedestriansGroup.remove(pedestriansGroup.children[0]);
    }
    const cfg = getTerrainLayoutConfig(currentPedestrianTheme);
    const routes = (cfg.pedestrianRoutes || []).map((r) => ({ ...r }));
    pedestrianEntries = routes.map((route, idx) => {
      const pal = PEDESTRIAN_PALETTES[idx % PEDESTRIAN_PALETTES.length];
      const mesh = buildChibiCharacter3D(
        THREE,
        mats,
        textures.shadowTex,
        {
          id: `ped_${idx}`,
          name: '',
          role: idx % 3 === 0 ? 'Con' : idx % 2 === 0 ? 'Mẹ' : 'Bố',
          hairStyle: pal.hairStyle,
          hairColor: pal.hair,
          shirtColor: pal.shirt,
          shirtPattern: idx % 2 === 0 ? 'collar' : 'stripe',
          pantsColor: pal.pants,
          pantsStyle: pal.pantsStyle,
          outfit: pal.outfit,
        },
        false
      );
      mesh.scale.setScalar(0.84);
      mesh.position.set(route.x * WORLD_SCALE, 0.08, route.y * WORLD_SCALE);
      pedestriansGroup.add(mesh);
      return { mesh, route, phaseOffset: idx * 0.9 };
    });
  }
  rebuildPedestriansForTheme('classic');

  // Tap-to-move ground marker
  const tapMarker = new THREE.Group();
  tapMarker.visible = false;
  const tapRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.78, 24),
    mats.get('#FACC15', { emissive: '#F59E0B', emissiveIntensity: 0.7, side: THREE.DoubleSide })
  );
  tapRing.rotation.x = -Math.PI / 2;
  tapRing.position.y = 0.14;
  const tapDiamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    mats.get('#FF6B6B', { emissive: '#FF6B6B', emissiveIntensity: 0.5 })
  );
  tapDiamond.position.y = 0.85;
  tapMarker.add(tapRing, tapDiamond);
  scene.add(tapMarker);

  // Weather particle pool
  const weatherParticles = [];
  let weatherMode = 'clear';
  function rebuildWeatherParticles(mode) {
    if (weatherMode === mode) return;
    weatherMode = mode;
    while (weatherGroup.children.length > 0) {
      weatherGroup.remove(weatherGroup.children[0]);
    }
    weatherParticles.length = 0;
    if (mode === 'rain' || mode === 'thunder' || mode === 'snow' || mode === 'fireflies') {
      const count = mode === 'rain' || mode === 'thunder' ? 120 : mode === 'snow' ? 85 : 32;
      const geo =
        mode === 'rain' || mode === 'thunder'
          ? new THREE.BoxGeometry(0.05, 0.75, 0.05)
          : new THREE.SphereGeometry(mode === 'fireflies' ? 0.14 : 0.12, 6, 5);
      const mat = mats.get(mode === 'fireflies' ? '#FDE047' : mode === 'snow' ? '#FFFFFF' : '#BAE6FD', {
        emissive: mode === 'fireflies' ? '#FACC15' : null,
        emissiveIntensity: mode === 'fireflies' ? 1.2 : 0,
        transparent: true,
        opacity: 0.82,
      });
      for (let i = 0; i < count; i++) {
        const p = new THREE.Mesh(geo, mat);
        p.position.set((Math.random() - 0.5) * 44, Math.random() * 16 + 1, (Math.random() - 0.5) * 44);
        weatherGroup.add(p);
        weatherParticles.push({ mesh: p, offset: Math.random() * 100 });
      }
    }
  }

  // Cached scene signatures & dynamic 3D maps
  let lastWorldSignature = '';
  let lastShadowSnapX = Infinity;
  let lastShadowSnapZ = Infinity;
  let shadowUpdateTick = 0;
  let worldRebuiltThisFrame = false;
  const pickNearestAnchorSlots = (items, count, maxDistSq, getX, getZ, refX, refZ, out) => {
    out.length = 0;
    const dists = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item) continue;
      const ix = getX(item);
      const iz = getZ(item);
      const d2 = (ix - refX) * (ix - refX) + (iz - refZ) * (iz - refZ);
      if (d2 >= maxDistSq) continue;
      let ins = out.length;
      if (ins < count || d2 < dists[count - 1]) {
        if (ins >= count) {
          out.pop();
          dists.pop();
          ins = out.length;
        }
        let pos = ins;
        while (pos > 0 && d2 < dists[pos - 1]) pos--;
        out.splice(pos, 0, item);
        dists.splice(pos, 0, d2);
      }
    }
    return out;
  };
  const _nearestLampsTmp = [];
  const _nearestBuildingsTmp = [];
  const _nearestCarsTmp = [];
  let lastVehicleNightState = null;
  const memberMeshes = new Map();
  const petMeshes = new Map();
  const remoteActorMeshes = new Map();
  const remotePetMeshes = new Map();
  const vehicleMeshes = new Map();
  const foreignNpcMeshes = new Map();
  const helperRobotMeshes = new Map();
  const robotBannerCache = new Map();
  const parkedVehicleEntries = new Map();
  const chargingDroneEntries = new Map();
  const _chargeFromTmp = new THREE.Vector3();
  const _chargeToTmp = new THREE.Vector3();
  const _chargeDirTmp = new THREE.Vector3();
  const _chargeUpVec = new THREE.Vector3(0, 1, 0);
  const animatedProps = [];
  const labelTargets = []; // Objects to project into floating 2D HTML tags

  // Cached Leader Board CanvasTexture (redrawn only when kidsLeaderboard signature changes)
  const leaderCanvas = document.createElement('canvas');
  leaderCanvas.width = 768;
  leaderCanvas.height = 512;
  const leaderCtx = leaderCanvas.getContext('2d');
  const leaderTex = new THREE.CanvasTexture(leaderCanvas);
  leaderTex.colorSpace = THREE.SRGBColorSpace;
  leaderTex.anisotropy = maxAniso;
  let lastLeaderSig = '';

  function updateLeaderBoardTexture(rows, brand, leaderboardPages, nowMs) {
    const pages =
      Array.isArray(leaderboardPages) && leaderboardPages.length > 0
        ? leaderboardPages
        : [{ slug: 'home', familyName: brand, kids: Array.isArray(rows) ? rows : [] }];
    const pageIdx = pages.length > 1 ? Math.floor((nowMs || 0) / 5000) % pages.length : 0;
    const activePage = pages[pageIdx] || pages[0];
    const activeBrand = String(activePage?.familyName || brand || 'B2KS').trim() || 'B2KS';
    const list = Array.isArray(activePage?.kids) ? activePage.kids : [];
    const sig =
      `${pageIdx}/${pages.length}|${activeBrand}|` +
      list.map((r) => `${r.name}:${r.points}:${r.unitLabel}:${r.speakingLevel}:${r.achievementCount}/${r.achievementTotal}`).join(';');
    if (sig === lastLeaderSig) return;
    lastLeaderSig = sig;
    const ctx = leaderCtx;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 768, 512);
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 512);
    bgGrad.addColorStop(0, '#1E293B');
    bgGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(10, 10, 748, 492);

    // Header banner
    const hdrGrad = ctx.createLinearGradient(0, 16, 768, 92);
    hdrGrad.addColorStop(0, '#D97706');
    hdrGrad.addColorStop(0.5, '#F59E0B');
    hdrGrad.addColorStop(1, '#EA580C');
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(20, 20, 728, 76);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = pages.length > 1 ? 'bold 29px sans-serif' : 'bold 34px sans-serif';
    ctx.textAlign = pages.length > 1 ? 'left' : 'center';
    ctx.textBaseline = 'middle';
    const hdrLabel = `🏆 LEADER BOARD — GIA ĐÌNH ${activeBrand.toUpperCase()}`;
    ctx.fillText(pages.length > 1 ? hdrLabel.slice(0, 34) : `${hdrLabel} 🏆`, pages.length > 1 ? 36 : 384, 58);

    if (pages.length > 1) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(606, 36, 126, 44);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2;
      ctx.strokeRect(606, 36, 126, 44);
      ctx.fillStyle = '#FEF08A';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Trang ${pageIdx + 1}/${pages.length}`, 669, 58);
    }

    // Table headers
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('HẠNG & THÀNH VIÊN', 36, 126);
    ctx.textAlign = 'center';
    ctx.fillText('ĐIỂM SAO', 368, 126);
    ctx.fillText('ENGLISH', 494, 126);
    ctx.fillText('SPEAKING', 604, 126);
    ctx.fillText('HUY HIỆU', 706, 126);

    if (list.length === 0) {
      ctx.fillStyle = '#CBD5E1';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Chưa có dữ liệu thành viên con', 384, 290);
    } else {
      list.slice(0, 4).forEach((row, idx) => {
        const ry = 152 + idx * 84;
        ctx.fillStyle = idx === 0 ? 'rgba(250, 204, 21, 0.16)' : 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(24, ry, 720, 72);
        ctx.fillStyle = idx === 0 ? '#FACC15' : idx === 1 ? '#38BDF8' : '#A78BFA';
        ctx.fillRect(24, ry, 8, 72);

        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${medal} ${String(row.name || '').slice(0, 14)}`, 44, ry + 38);

        ctx.fillStyle = '#FACC15';
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${row.points}⭐`, 368, ry + 38);

        ctx.fillStyle = '#38BDF8';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText(`${row.unitLabel || 'U.1'}`, 494, ry + 38);

        ctx.fillStyle = '#34D399';
        ctx.fillText(`Lv.${row.speakingLevel || 1}`, 604, ry + 38);

        ctx.fillStyle = '#F472B6';
        ctx.fillText(`🏆 ${row.achievementCount}/${row.achievementTotal}`, 706, ry + 38);
      });
    }
    leaderTex.needsUpdate = true;
  }

  // Cached Dual Scrolling LED Billboard CanvasTextures + Crown Header Plates (redrawn ONLY when text/style/brand/night changes)
  const DEFAULT_LED_AD_TEXT = 'Hãy đến Trung Tâm Tiếng Anh để làm bài và đổi điểm ngay nào!';
  const DEFAULT_LED_AD_2_TEXT = 'Hoàn thành việc nhà & bài tập hôm nay để nhận nhiều Sao thưởng nhé!';

  function shadeHexColor(hex, factor) {
    const clean = typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex.trim()) ? hex.trim() : '#0F172A';
    const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(1, 3), 16) * factor)));
    const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(3, 5), 16) * factor)));
    const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(5, 7), 16) * factor)));
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }

  function createLedBoardSlot() {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(0.72, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;

    const headerCanvas = document.createElement('canvas');
    headerCanvas.width = 768;
    headerCanvas.height = 128;
    const headerCtx = headerCanvas.getContext('2d');
    const headerTex = new THREE.CanvasTexture(headerCanvas);
    headerTex.colorSpace = THREE.SRGBColorSpace;
    headerTex.anisotropy = maxAniso;

    return {
      canvas,
      ctx,
      tex,
      headerCanvas,
      headerCtx,
      headerTex,
      lastSig: '',
      lastHdrSig: '',
      scrollSpeed: 1,
    };
  }

  const ledBoards = [createLedBoardSlot(), createLedBoardSlot()];
  const fleaLedSlot = createLedBoardSlot();

  function updateLedBoardSlot(slot, rawCfg, fallbackCfg, brand, isNight) {
    const cleanText = String(rawCfg?.text ?? '').replace(/\s+/g, ' ').trim() || fallbackCfg.text;
    const cleanHeader = String(rawCfg?.headerText ?? '').replace(/\s+/g, ' ').trim();
    const rawFont = Number(rawCfg?.fontSize);
    let fontSize = Number.isFinite(rawFont) ? Math.max(64, Math.min(144, Math.round(rawFont))) : fallbackCfg.fontSize;
    const textColor = /^#[0-9a-fA-F]{6}$/.test(String(rawCfg?.textColor || '').trim())
      ? String(rawCfg.textColor).trim()
      : fallbackCfg.textColor;
    const bgColor = /^#[0-9a-fA-F]{6}$/.test(String(rawCfg?.bgColor || '').trim())
      ? String(rawCfg.bgColor).trim()
      : fallbackCfg.bgColor;
    const borderColor = /^#[0-9a-fA-F]{6}$/.test(String(rawCfg?.borderColor || '').trim())
      ? String(rawCfg.borderColor).trim()
      : fallbackCfg.borderColor;
    const rawSpeed = Number(rawCfg?.scrollSpeed);
    slot.scrollSpeed = Number.isFinite(rawSpeed) ? Math.max(0.4, Math.min(2.5, rawSpeed)) : 1;

    const cleanBrand = String(brand || 'B2KS').trim() || 'B2KS';
    const adSig = `${cleanText}|${fontSize}|${textColor}|${bgColor}|${borderColor}|${isNight ? 'N' : 'D'}`;
    if (adSig !== slot.lastSig) {
      slot.lastSig = adSig;
      const ledCtx = slot.ctx;
      const ledCanvas = slot.canvas;
      const unit = `★ ${cleanText}   ✦   `;
      ledCtx.font = `900 ${fontSize}px sans-serif`;
      let unitW = Math.ceil(ledCtx.measureText(unit).width);
      if (unitW > 3000) {
        fontSize = Math.max(56, Math.floor((fontSize * 2800) / Math.max(1, unitW)));
        ledCtx.font = `900 ${fontSize}px sans-serif`;
        unitW = Math.ceil(ledCtx.measureText(unit).width);
      }
      const reps = Math.max(1, Math.ceil(1600 / Math.max(240, unitW)));
      const targetW = Math.min(4096, Math.max(1024, unitW * reps));
      if (ledCanvas.width !== targetW) {
        ledCanvas.width = targetW;
      }

      const Wc = ledCanvas.width;
      const Hc = ledCanvas.height;
      const bgGrad = ledCtx.createLinearGradient(0, 0, 0, Hc);
      bgGrad.addColorStop(0, shadeHexColor(bgColor, 0.58));
      bgGrad.addColorStop(0.5, bgColor);
      bgGrad.addColorStop(1, shadeHexColor(bgColor, 0.58));
      ledCtx.fillStyle = bgGrad;
      ledCtx.fillRect(0, 0, Wc, Hc);

      // Subtle LED pixel matrix dots
      ledCtx.fillStyle = isNight ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.1)';
      for (let gx = 6; gx < Wc; gx += 18) {
        for (let gy = 48; gy < Hc - 48; gy += 18) {
          ledCtx.fillRect(gx, gy, 5, 5);
        }
      }

      // Top & bottom neon chase bands (seamless 36px repeating pattern)
      for (let bx = 0; bx < Wc; bx += 36) {
        const isFirst = (bx / 36) % 2 === 0;
        ledCtx.fillStyle = isFirst ? borderColor : '#FACC15';
        ledCtx.fillRect(bx + 2, 10, 26, 16);
        ledCtx.fillStyle = isFirst ? '#FACC15' : borderColor;
        ledCtx.fillRect(bx + 2, Hc - 26, 26, 16);
      }
      ledCtx.fillStyle = borderColor;
      ledCtx.globalAlpha = 0.28;
      ledCtx.fillRect(0, 34, Wc, 4);
      ledCtx.fillRect(0, Hc - 38, Wc, 4);
      ledCtx.globalAlpha = 1;

      // Glowing custom-colored headline text seamlessly tiled edge-to-edge
      ledCtx.font = `900 ${fontSize}px sans-serif`;
      ledCtx.textAlign = 'left';
      ledCtx.textBaseline = 'middle';
      ledCtx.shadowColor = textColor;
      ledCtx.shadowBlur = isNight ? 18 : 8;
      const txtGrad = ledCtx.createLinearGradient(0, 70, 0, Hc - 70);
      txtGrad.addColorStop(0, '#FFFFFF');
      txtGrad.addColorStop(0.22, textColor);
      txtGrad.addColorStop(1, textColor);
      ledCtx.fillStyle = txtGrad;
      for (let i = 0; i < reps; i++) {
        ledCtx.fillText(unit, i * unitW, Hc * 0.5 + 4);
      }
      ledCtx.shadowBlur = 0;

      slot.tex.repeat.set(Math.min(0.96, 1466 / Wc), 1);
      slot.tex.needsUpdate = true;
    }

    const headerTitle = cleanHeader || `📢 BẢNG TIN GIA ĐÌNH ${cleanBrand.toUpperCase()}`;
    const hdrSig = `${headerTitle}|${bgColor}|${borderColor}|${isNight ? 'N' : 'D'}`;
    if (hdrSig !== slot.lastHdrSig) {
      slot.lastHdrSig = hdrSig;
      const ctx = slot.headerCtx;
      const g = ctx.createLinearGradient(0, 0, 768, 128);
      g.addColorStop(0, shadeHexColor(bgColor, 0.9));
      g.addColorStop(0.5, '#312E81');
      g.addColorStop(1, shadeHexColor(bgColor, 0.9));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 768, 128);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 758, 118);
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 36px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(headerTitle.slice(0, 44), 384, 66);
      slot.headerTex.needsUpdate = true;
    }
  }

  const FALLBACK_BOARD_1 = {
    text: DEFAULT_LED_AD_TEXT,
    fontSize: 108,
    textColor: '#FEF08A',
    bgColor: '#0F172A',
    borderColor: '#38BDF8',
    scrollSpeed: 1,
  };
  const FALLBACK_BOARD_2 = {
    text: DEFAULT_LED_AD_2_TEXT,
    fontSize: 108,
    textColor: '#FFFFFF',
    bgColor: '#1E1B4B',
    borderColor: '#FACC15',
    scrollSpeed: 1,
  };
  function updateFleaMarketLedSlot(listings, brand, isNight) {
    const cleanListings = Array.isArray(listings) ? listings.filter((x) => x && x.sellerName) : [];
    const sellerTags = [];
    for (let i = cleanListings.length - 1; i >= 0 && sellerTags.length < 5; i--) {
      const s = String(cleanListings[i].sellerName || '').trim();
      const fam = String(cleanListings[i].sellerFamilyName || '').trim();
      const tag = fam ? `${s} (${fam})` : s;
      if (s && !sellerTags.includes(tag)) sellerTags.push(tag);
    }
    const text =
      sellerTags.length > 0
        ? sellerTags.map((t) => `🎪 ${t} đã đăng bán vật phẩm`).join('   ✦   ') + '   ✦   Ghé Chợ Trời Toàn Khu Phố mua ngay!'
        : '🎪 Chợ Trời Chung Toàn Khu Phố — Nơi giao lưu, đăng bán & mua sắm vật phẩm đồng bộ mọi gia đình!';
    updateLedBoardSlot(
      fleaLedSlot,
      {
        text,
        headerText: '🎪 CHỢ TRỜI TOÀN KHU PHỐ',
        fontSize: 106,
        textColor: '#FEF08A',
        bgColor: '#451A03',
        borderColor: '#FACC15',
        scrollSpeed: 1.1,
      },
      FALLBACK_BOARD_1,
      brand,
      isNight
    );
  }
  updateLedBoardSlot(ledBoards[0], FALLBACK_BOARD_1, FALLBACK_BOARD_1, 'B2KS', false);
  updateLedBoardSlot(ledBoards[1], FALLBACK_BOARD_2, FALLBACK_BOARD_2, 'B2KS', false);
  updateFleaMarketLedSlot([], 'B2KS', false);

  function getOrCreateRobotBannerTex(childId, text) {
    let entry = robotBannerCache.get(childId);
    if (!entry) {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 128;
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(0.58, 1);
      tex.colorSpace = THREE.SRGBColorSpace;
      entry = { canvas: c, ctx: c.getContext('2d'), tex, lastText: '' };
      robotBannerCache.set(childId, entry);
    }
    const clean = (text || '').trim();
    if (entry.lastText !== clean) {
      entry.lastText = clean;
      const ctx = entry.ctx;
      ctx.fillStyle = '#1E1B4B';
      ctx.fillRect(0, 0, 1024, 128);
      ctx.fillStyle = '#312E81';
      ctx.fillRect(8, 8, 1008, 112);
      ctx.font = 'bold 46px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(`🤖 NHẮC NHỞ: ${clean}     `, 20, 66);
      entry.tex.needsUpdate = true;
    }
    return entry.tex;
  }

  function clearGroupChildren(grp) {
    while (grp.children.length > 0) {
      grp.remove(grp.children[0]);
    }
  }

  function buildNeighborhoodGroup(state, lighting, weather, locations, arcadeRoom, arcadeCatalog, soccerRoom) {
    const grp = new THREE.Group();
    animatedProps.length = 0;
    labelTargets.length = 0;
    nightLampAnchors.length = 0;
    nightBuildingAnchors.length = 0;

    const W = STREET_WORLD.width * WORLD_SCALE; // 160
    const H = STREET_WORLD.height * WORLD_SCALE; // 110
    const wCond = weather?.condition || 'clear';
    const phase = lighting?.phase || 'day';
    const brand = (state.familyName || 'B2KS').trim() || 'B2KS';

    const mapTheme = normalizeMapTerrainTheme(state.mapTheme);
    const terrainCfg = getTerrainLayoutConfig(mapTheme);
    const grassTint =
      wCond === 'snow'
        ? phase === 'night'
          ? '#64748B'
          : '#D1FAE5'
        : phase === 'night'
          ? '#5E7591'
          : phase === 'sunset'
            ? '#CBD5E1'
            : mapTheme === 'low_hills'
              ? '#D9F99D'
              : mapTheme === 'lake_park'
                ? '#A7F3D0'
                : mapTheme === 'riverside'
                  ? '#BBF7D0'
                  : mapTheme === 'winding_paths'
                    ? '#DCFCE7'
                    : '#FFFFFF';

    // Extended pasture perimeter
    const outerGrass = new THREE.Mesh(
      new THREE.PlaneGeometry(540, 440),
      new THREE.MeshStandardMaterial({
        map: textures.grassTex,
        color: new THREE.Color(grassTint),
        roughness: 0.92,
      })
    );
    outerGrass.rotation.x = -Math.PI / 2;
    outerGrass.position.set(W / 2, 0, H / 2);
    outerGrass.receiveShadow = true;
    grp.add(outerGrass);

    // Terrain Theme Features (classic | low_hills | lake_park | riverside | winding_paths)
    const waterMat = mats.get(lighting.isNight ? '#0369A1' : '#38BDF8', {
      roughness: 0.14,
      metalness: 0.25,
      emissive: lighting.isNight ? '#075985' : '#0284C7',
      emissiveIntensity: lighting.isNight ? 0.45 : 0.14,
    });
    const shoreMat = mats.get('#FDE68A', { roughness: 0.85 });
    const bridgeWoodMat = mats.get('#92400E', { roughness: 0.72 });
    const bridgePlankMat = mats.get('#B45309', { roughness: 0.68 });
    const stoneArchMat = mats.get('#E2E8F0', { roughness: 0.76 });
    const stoneParapetMat = mats.get('#94A3B8', { roughness: 0.72 });

    // 1. LOW HILLS — Highland plateau + outer terraced rolling green hills
    if (mapTheme === 'low_hills' && Array.isArray(terrainCfg.hillMounds)) {
      const plateauRimMat = mats.get(phase === 'night' ? '#475569' : '#78716C', { roughness: 0.88 });
      const plateauTopMat = mats.get(phase === 'night' ? '#334155' : '#84CC16', { roughness: 0.88 });
      const plateauWall = makeBox(THREE, 128, 0.24, 48, plateauRimMat, false, true);
      plateauWall.position.set(1950 * WORLD_SCALE, 0.11, 1380 * WORLD_SCALE);
      const plateauTop = makeBox(THREE, 126, 0.18, 46, plateauTopMat, false, true);
      plateauTop.position.set(1950 * WORLD_SCALE, 0.22, 1380 * WORLD_SCALE);
      grp.add(plateauWall, plateauTop);

      const moundMat = mats.get(phase === 'night' ? '#334155' : '#65A30D', { roughness: 0.88, flatShading: true });
      const moundMatAlt = mats.get(phase === 'night' ? '#1E293B' : '#4D7C0F', { roughness: 0.9, flatShading: true });
      terrainCfg.hillMounds.forEach((m, mIdx) => {
        const mr = Math.max(m.rx, m.ry) * WORLD_SCALE;
        const mound = new THREE.Mesh(
          new THREE.SphereGeometry(mr, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
          mIdx % 2 === 0 ? moundMat : moundMatAlt
        );
        mound.scale.set((m.rx * WORLD_SCALE) / mr, m.h / mr, (m.ry * WORLD_SCALE) / mr);
        mound.position.set(m.x * WORLD_SCALE, 0.02, m.y * WORLD_SCALE);
        mound.receiveShadow = true;
        grp.add(mound);
      });
    }

    // 2. LAKE PARK — Giant centerpiece oasis lake + Central Island + 4 Wooden Bridges
    if (mapTheme === 'lake_park' && terrainCfg.lake) {
      const lk = terrainCfg.lake;
      const lx = lk.cx * WORLD_SCALE;
      const lz = lk.cy * WORLD_SCALE;
      const rxM = lk.lakeRx * WORLD_SCALE;
      const rzM = lk.lakeRy * WORLD_SCALE;
      const irxM = lk.islandRx * WORLD_SCALE;
      const irzM = lk.islandRy * WORLD_SCALE;

      const outerShore = makeCyl(THREE, 1, 1, 0.12, 48, shoreMat, false, true);
      outerShore.scale.set(rxM + 1.4, 1, rzM + 1.3);
      outerShore.position.set(lx, 0.05, lz);

      const lakeWater = makeCyl(THREE, 1, 1, 0.14, 48, waterMat, false, true);
      lakeWater.scale.set(rxM, 1, rzM);
      lakeWater.position.set(lx, 0.08, lz);

      const islandCurb = makeCyl(THREE, 1, 1, 0.24, 40, shoreMat, false, true);
      islandCurb.scale.set(irxM + 0.8, 1, irzM + 0.7);
      islandCurb.position.set(lx, 0.12, lz);

      const islandGrass = makeCyl(THREE, 1, 1, 0.26, 40, mats.get(phase === 'night' ? '#2B4C38' : '#4ADE80', { roughness: 0.88 }), false, true);
      islandGrass.scale.set(irxM, 1, irzM);
      islandGrass.position.set(lx, 0.14, lz);
      grp.add(outerShore, lakeWater, islandCurb, islandGrass);

      // Floating lily pads & lotus blossoms around the central island water ring
      [
        [-28, -9], [-24, 10], [26, -11], [27, 9],
        [-14, -17], [15, -16], [-16, 17], [14, 17],
      ].forEach(([ox, oz]) => {
        const pad = makeCyl(THREE, 0.65, 0.65, 0.06, 12, mats.get('#22C55E', { roughness: 0.7 }));
        pad.position.set(lx + ox, 0.18, lz + oz);
        const lotus = makeSphere(THREE, 0.24, 8, 6, mats.get('#F472B6', { emissive: lighting.isNight ? '#EC4899' : null, emissiveIntensity: 0.6 }));
        lotus.position.set(lx + ox, 0.26, lz + oz);
        grp.add(pad, lotus);
      });

      // Colorful wooden sailboats moored in the lake
      [
        { ox: -27, oz: 0.5, rot: 0.35, hull: '#EA580C', sail: '#FFFFFF' },
        { ox: 27.5, oz: -2.5, rot: -0.5, hull: '#0284C7', sail: '#FEF08A' },
        { ox: 6.5, oz: -17.5, rot: 1.4, hull: '#DC2626', sail: '#F8FAFC' },
      ].forEach((sb) => {
        const boatGrp = new THREE.Group();
        boatGrp.position.set(lx + sb.ox, 0.24, lz + sb.oz);
        boatGrp.rotation.y = sb.rot;
        const hull = makeBox(THREE, 3.6, 0.65, 1.5, mats.get(sb.hull, { roughness: 0.55 }), true, false);
        const mast = makeCyl(THREE, 0.08, 0.08, 3.2, 6, bridgeWoodMat);
        mast.position.y = 1.6;
        const sail = makeBox(THREE, 0.1, 2.2, 1.5, mats.get(sb.sail, { roughness: 0.6 }));
        sail.position.set(0.1, 1.75, 0.4);
        boatGrp.add(hull, mast, sail);
        grp.add(boatGrp);
      });
    }

    // 3. RIVERSIDE — Sinuous winding river cutting through mid-map + Twin Grand Stone Arch Bridges
    if (mapTheme === 'riverside' && terrainCfg.midRiver) {
      const rv = terrainCfg.midRiver;
      const segStartX = -160;
      const segEndX = STREET_WORLD.width + 160;
      const stepX = 80;
      for (let rx = segStartX; rx < segEndX; rx += stepX) {
        const rx2 = rx + stepX;
        const midX = (rx + rx2) * 0.5;
        const y1 = getRiverCenterYAtX(rx);
        const y2 = getRiverCenterYAtX(rx2);
        const midY = (y1 + y2) * 0.5;
        const ang = Math.atan2(y2 - y1, rx2 - rx);
        const segLen = Math.hypot(rx2 - rx, y2 - y1) * WORLD_SCALE + 0.45;

        const bankMesh = makeBox(THREE, segLen, 0.13, rv.bankHalfW * 2 * WORLD_SCALE, shoreMat, false, true);
        bankMesh.position.set(midX * WORLD_SCALE, 0.055, midY * WORLD_SCALE);
        bankMesh.rotation.y = -ang;

        const waterMesh = makeBox(THREE, segLen, 0.16, rv.waterHalfW * 2 * WORLD_SCALE, waterMat, false, true);
        waterMesh.position.set(midX * WORLD_SCALE, 0.085, midY * WORLD_SCALE);
        waterMesh.rotation.y = -ang;
        grp.add(bankMesh, waterMesh);
      }

      // Moored Luxury Yacht docked beside the scenic north riverbank + colorful kayaks
      const yachtWorldX = 1600;
      const yachtRiverY = getRiverCenterYAtX(yachtWorldX);
      const riverSlope = Math.atan2(
        getRiverCenterYAtX(yachtWorldX + 40) - getRiverCenterYAtX(yachtWorldX - 40),
        80
      );
      const yachtX = yachtWorldX * WORLD_SCALE;
      const yachtZ = (yachtRiverY - 24) * WORLD_SCALE;

      // Wooden mooring jetty / pier reaching out cleanly from north riverbank (spaced cleanly from hull)
      const pierGrp = new THREE.Group();
      const pierZ = (yachtRiverY - 92) * WORLD_SCALE;
      const pierDeck = makeBox(THREE, 3.1, 0.22, 3.3, bridgePlankMat, true, true);
      pierDeck.position.set(yachtX, 0.34, pierZ);
      const pierCurb = makeBox(THREE, 3.24, 0.14, 0.22, bridgeWoodMat, true, true);
      pierCurb.position.set(yachtX, 0.46, pierZ + 1.54);
      pierGrp.add(pierDeck, pierCurb);
      [-1.25, 1.25].forEach((px) => {
        [-1.35, 0.05, 1.45].forEach((pz) => {
          const post = makeCyl(THREE, 0.14, 0.16, 1.15, 10, bridgeWoodMat);
          post.position.set(yachtX + px, 0.48, pierZ + pz);
          pierGrp.add(post);
        });
      });
      // Brass bollards & warm pier lantern post on jetty
      const brassMat = mats.get('#FACC15', { roughness: 0.25, metalness: 0.72 });
      [-1.05, 1.05].forEach((bx) => {
        const bollard = makeCyl(THREE, 0.085, 0.095, 0.28, 10, brassMat);
        bollard.position.set(yachtX + bx, 0.56, pierZ + 1.38);
        pierGrp.add(bollard);
      });
      const pierLampPost = makeCyl(THREE, 0.06, 0.08, 2.35, 8, mats.get('#1E293B', { roughness: 0.45 }));
      pierLampPost.position.set(yachtX - 1.28, 1.5, pierZ + 1.25);
      const pierLanternGlass = makeSphere(
        THREE,
        0.22,
        10,
        10,
        mats.get('#FEF9C3', {
          roughness: 0.15,
          emissive: '#FDE047',
          emissiveIntensity: lighting.isNight ? 3.2 : 0.7,
        }),
        false,
        false
      );
      pierLanternGlass.position.set(yachtX - 1.28, 2.75, pierZ + 1.25);
      pierGrp.add(pierLampPost, pierLanternGlass);
      grp.add(pierGrp);

      // Seamless Sculpted Luxury Yacht (Du thuyền) with detailed beveled hull, superstructure & night glow
      const yachtGrp = new THREE.Group();
      yachtGrp.position.set(yachtX, 0.22, yachtZ);
      yachtGrp.rotation.y = -riverSlope;
      const yachtHullMat = mats.get('#F8FAFC', { roughness: 0.2, metalness: 0.14 });
      const navyHullMat = mats.get('#0F2A5E', { roughness: 0.28, metalness: 0.22 });
      const goldBandMat = mats.get('#FACC15', {
        roughness: 0.22,
        metalness: 0.65,
        emissive: lighting.isNight ? '#F59E0B' : null,
        emissiveIntensity: lighting.isNight ? 0.35 : 0,
      });
      const teakMat = mats.get('#B45309', { roughness: 0.62 });
      const chromeMat = mats.get('#E2E8F0', { roughness: 0.16, metalness: 0.85 });
      const cushionMat = mats.get('#FFFBEB', { roughness: 0.55 });
      const salonGlassMat = mats.get(lighting.isNight ? '#FEF08A' : '#0369A1', {
        roughness: 0.1,
        metalness: 0.28,
        emissive: lighting.isNight ? '#FBBF24' : '#0284C7',
        emissiveIntensity: lighting.isNight ? 2.45 : 0.18,
      });
      const portholeGlowMat = mats.get(lighting.isNight ? '#FDE68A' : '#38BDF8', {
        roughness: 0.12,
        emissive: lighting.isNight ? '#F59E0B' : '#0284C7',
        emissiveIntensity: lighting.isNight ? 2.8 : 0.25,
      });
      const stripLedMat = mats.get('#FEF9C3', {
        roughness: 0.15,
        emissive: '#FDE047',
        emissiveIntensity: lighting.isNight ? 3.4 : 0.4,
      });

      // Helper for sleek symmetric yacht hull plan shape
      const makeHullPlanShape = (scaleX = 1, scaleY = 1) => {
        const s = new THREE.Shape();
        s.moveTo(-5.1 * scaleX, -1.16 * scaleY);
        s.bezierCurveTo(-3.2 * scaleX, -1.5 * scaleY, 0.2 * scaleX, -1.56 * scaleY, 2.9 * scaleX, -1.18 * scaleY);
        s.bezierCurveTo(4.65 * scaleX, -0.82 * scaleY, 5.95 * scaleX, -0.32 * scaleY, 6.55 * scaleX, 0);
        s.bezierCurveTo(5.95 * scaleX, 0.32 * scaleY, 4.65 * scaleX, 0.82 * scaleY, 2.9 * scaleX, 1.18 * scaleY);
        s.bezierCurveTo(0.2 * scaleX, 1.56 * scaleY, -3.2 * scaleX, 1.5 * scaleY, -5.1 * scaleX, 1.16 * scaleY);
        s.quadraticCurveTo(-5.38 * scaleX, 0, -5.1 * scaleX, -1.16 * scaleY);
        s.closePath();
        return s;
      };

      const baseHullPlan = makeHullPlanShape(1, 1);
      const lowerHullGeo = new THREE.ExtrudeGeometry(baseHullPlan, {
        depth: 0.48,
        bevelEnabled: true,
        bevelThickness: 0.16,
        bevelSize: 0.14,
        bevelSegments: 4,
        curveSegments: 24,
      });
      lowerHullGeo.rotateX(-Math.PI / 2);
      const lowerHull = new THREE.Mesh(lowerHullGeo, navyHullMat);
      lowerHull.position.y = 0.04;
      lowerHull.castShadow = true;
      lowerHull.receiveShadow = true;

      const stripeGeo = new THREE.ExtrudeGeometry(makeHullPlanShape(1.008, 1.015), {
        depth: 0.1,
        bevelEnabled: false,
        curveSegments: 24,
      });
      stripeGeo.rotateX(-Math.PI / 2);
      const hullStripe = new THREE.Mesh(stripeGeo, goldBandMat);
      hullStripe.position.y = 0.56;

      const upperHullGeo = new THREE.ExtrudeGeometry(makeHullPlanShape(1.015, 1.02), {
        depth: 0.54,
        bevelEnabled: true,
        bevelThickness: 0.12,
        bevelSize: 0.1,
        bevelSegments: 4,
        curveSegments: 24,
      });
      upperHullGeo.rotateX(-Math.PI / 2);
      const upperHull = new THREE.Mesh(upperHullGeo, yachtHullMat);
      upperHull.position.y = 0.68;
      upperHull.castShadow = true;
      upperHull.receiveShadow = true;

      const deckGeo = new THREE.ExtrudeGeometry(makeHullPlanShape(0.94, 0.91), {
        depth: 0.09,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 2,
        curveSegments: 24,
      });
      deckGeo.rotateX(-Math.PI / 2);
      const mainTeakDeck = new THREE.Mesh(deckGeo, teakMat);
      mainTeakDeck.position.y = 1.29;
      mainTeakDeck.receiveShadow = true;

      // Stern Teak Swim Platform + stainless boarding ladder
      const swimDeck = makeBox(THREE, 1.15, 0.16, 2.32, teakMat, true, true);
      swimDeck.position.set(-5.55, 0.42, 0);
      const transomStep = makeBox(THREE, 0.5, 0.42, 2.25, yachtHullMat, true, true);
      transomStep.position.set(-5.0, 0.72, 0);

      // Bow Sunbed Cushion & Headrest
      const sunPad = makeBox(THREE, 1.95, 0.22, 1.56, cushionMat, true, true);
      sunPad.position.set(3.45, 1.46, 0);
      const sunHead = makeBox(THREE, 0.36, 0.34, 1.54, cushionMat, true, true);
      sunHead.position.set(2.58, 1.54, 0);
      sunHead.rotation.z = -0.28;

      // Continuous stainless bow pulpit & side guard rails
      const bowRailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.6, 1.82, -1.38),
        new THREE.Vector3(1.6, 1.84, -1.25),
        new THREE.Vector3(4.8, 1.9, -0.68),
        new THREE.Vector3(6.48, 2.02, 0),
        new THREE.Vector3(4.8, 1.9, 0.68),
        new THREE.Vector3(1.6, 1.84, 1.25),
        new THREE.Vector3(-2.6, 1.82, 1.38),
      ]);
      const bowRail = new THREE.Mesh(new THREE.TubeGeometry(bowRailCurve, 44, 0.038, 6, false), chromeMat);
      yachtGrp.add(lowerHull, hullStripe, upperHull, mainTeakDeck, swimDeck, transomStep, sunPad, sunHead, bowRail);

      // Rail stanchions + 5 illuminated hull portholes & protective dock fenders on both sides
      [-1, 1].forEach((side) => {
        [-2.4, -0.5, 1.6, 3.6, 5.1].forEach((rx) => {
          const rz = side * (rx > 4.2 ? 0.58 : rx > 2.5 ? 1.02 : 1.3);
          const stanchion = makeCyl(THREE, 0.025, 0.025, 0.52, 6, chromeMat);
          stanchion.position.set(rx, 1.6, rz);
          yachtGrp.add(stanchion);
        });
        [-2.7, -1.45, -0.2, 1.05, 2.3].forEach((px) => {
          const pz = side * (px > 1.8 ? 1.26 : 1.48);
          const portRing = makeCyl(THREE, 0.14, 0.14, 0.08, 12, chromeMat, false, false);
          portRing.rotation.x = Math.PI / 2;
          portRing.scale.set(1.5, 1, 0.85);
          portRing.position.set(px, 0.96, pz);
          const portGlass = makeCyl(THREE, 0.105, 0.105, 0.1, 12, portholeGlowMat, false, false);
          portGlass.rotation.x = Math.PI / 2;
          portGlass.scale.set(1.42, 1, 0.78);
          portGlass.position.set(px, 0.96, pz + side * 0.01);
          yachtGrp.add(portRing, portGlass);
        });
      });

      // Swept-Back Seamless Panoramic Cabin Superstructure
      const cabinShape = new THREE.Shape();
      cabinShape.moveTo(-2.95, -1.04);
      cabinShape.lineTo(0.85, -1.04);
      cabinShape.bezierCurveTo(1.75, -1.0, 2.38, -0.58, 2.55, 0);
      cabinShape.bezierCurveTo(2.38, 0.58, 1.75, 1.0, 0.85, 1.04);
      cabinShape.lineTo(-2.95, 1.04);
      cabinShape.closePath();

      const cabinLowerGeo = new THREE.ExtrudeGeometry(cabinShape, {
        depth: 0.96,
        bevelEnabled: true,
        bevelThickness: 0.12,
        bevelSize: 0.1,
        bevelSegments: 3,
        curveSegments: 20,
      });
      cabinLowerGeo.rotateX(-Math.PI / 2);
      const cabinSuper = new THREE.Mesh(cabinLowerGeo, yachtHullMat);
      cabinSuper.position.y = 1.38;
      cabinSuper.castShadow = true;
      cabinSuper.receiveShadow = true;

      // Wrap-around glowing panoramic salon glass band
      const cabinGlassGeo = new THREE.ExtrudeGeometry(cabinShape, {
        depth: 0.54,
        bevelEnabled: false,
        curveSegments: 20,
      });
      cabinGlassGeo.rotateX(-Math.PI / 2);
      const cabinGlass = new THREE.Mesh(cabinGlassGeo, salonGlassMat);
      cabinGlass.scale.set(1.018, 1, 1.022);
      cabinGlass.position.y = 1.62;

      // Aft cockpit teak table & curved white sofa
      const aftSofa = makeBox(THREE, 0.72, 0.48, 1.9, cushionMat);
      aftSofa.position.set(-4.35, 1.56, 0);
      const aftTable = makeBox(THREE, 0.72, 0.42, 0.98, teakMat);
      aftTable.position.set(-3.45, 1.58, 0);

      // Upper Flybridge Lounge Deck + Tinted Windshield + Helm & Captain Seat
      const flyShape = new THREE.Shape();
      flyShape.moveTo(-2.55, -0.84);
      flyShape.lineTo(0.25, -0.84);
      flyShape.bezierCurveTo(0.85, -0.78, 1.25, -0.45, 1.35, 0);
      flyShape.bezierCurveTo(1.25, 0.45, 0.85, 0.78, 0.25, 0.84);
      flyShape.lineTo(-2.55, 0.84);
      flyShape.closePath();
      const flyGeo = new THREE.ExtrudeGeometry(flyShape, {
        depth: 0.52,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.08,
        bevelSegments: 3,
        curveSegments: 18,
      });
      flyGeo.rotateX(-Math.PI / 2);
      const flyBridge = new THREE.Mesh(flyGeo, yachtHullMat);
      flyBridge.position.y = 2.46;
      flyBridge.castShadow = true;

      const flyWindshield = new THREE.Mesh(
        new THREE.CylinderGeometry(0.84, 0.92, 0.34, 16, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
        mats.get('#0284C7', { roughness: 0.1, opacity: 0.72, transparent: true, side: THREE.DoubleSide })
      );
      flyWindshield.rotation.y = Math.PI / 2;
      flyWindshield.position.set(0.32, 3.12, 0);
      const helmSeat = makeBox(THREE, 0.46, 0.52, 0.52, cushionMat);
      helmSeat.position.set(-0.2, 3.16, 0);
      const flySofa = makeBox(THREE, 0.65, 0.4, 1.48, cushionMat);
      flySofa.position.set(-2.05, 3.1, 0);

      // Sleek curved Targa Radar Arch (TubeGeometry) + Sun Canopy Hardtop + Radar Dome
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.35, 2.95, -0.88),
        new THREE.Vector3(-1.55, 3.72, -0.72),
        new THREE.Vector3(-1.62, 4.02, 0),
        new THREE.Vector3(-1.55, 3.72, 0.72),
        new THREE.Vector3(-1.35, 2.95, 0.88),
      ]);
      const targaArch = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 22, 0.13, 8, false), yachtHullMat);
      targaArch.castShadow = true;

      const hardTopGeo = new THREE.ExtrudeGeometry(flyShape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
        curveSegments: 16,
      });
      hardTopGeo.rotateX(-Math.PI / 2);
      const hardTop = new THREE.Mesh(hardTopGeo, navyHullMat);
      hardTop.scale.set(0.92, 1, 0.95);
      hardTop.position.set(-0.18, 3.92, 0);
      hardTop.castShadow = true;

      const radarDome = makeCyl(THREE, 0.3, 0.34, 0.24, 12, yachtHullMat);
      radarDome.position.set(-1.35, 4.22, 0);
      const mastPole = makeCyl(THREE, 0.035, 0.05, 0.82, 8, chromeMat);
      mastPole.position.set(-1.75, 4.46, 0);
      const yachtBeacon = makeSphere(
        THREE,
        0.16,
        10,
        10,
        mats.get('#FEF9C3', {
          emissive: '#38BDF8',
          emissiveIntensity: lighting.isNight ? 3.4 : 0.9,
        }),
        false,
        false
      );
      yachtBeacon.position.set(-1.75, 4.92, 0);

      // Port (Red) & Starboard (Green) Marine Navigation Lights
      const navPort = makeSphere(
        THREE,
        0.09,
        8,
        8,
        mats.get('#EF4444', { emissive: '#EF4444', emissiveIntensity: lighting.isNight ? 3.2 : 0.6 }),
        false,
        false
      );
      navPort.position.set(0.55, 2.75, -0.88);
      const navStbd = makeSphere(
        THREE,
        0.09,
        8,
        8,
        mats.get('#22C55E', { emissive: '#22C55E', emissiveIntensity: lighting.isNight ? 3.2 : 0.6 }),
        false,
        false
      );
      navStbd.position.set(0.55, 2.75, 0.88);

      // Recessed warm LED strips along deck gunwale & under flybridge hardtop
      [-1.08, 1.08].forEach((lz) => {
        const deckLed = makeBox(THREE, 4.6, 0.05, 0.06, stripLedMat, false, false);
        deckLed.position.set(-0.6, 1.38, lz);
        yachtGrp.add(deckLed);
      });
      const flyUnderLed = makeBox(THREE, 2.8, 0.05, 1.25, stripLedMat, false, false);
      flyUnderLed.position.set(-0.95, 3.87, 0);
      yachtGrp.add(flyUnderLed);

      // Pier-to-yacht boarding gangway + curved mooring ropes connecting jetty cleanly
      const gangway = makeBox(THREE, 0.85, 0.08, 1.9, teakMat, true, true);
      gangway.position.set(-1.2, 0.85, -2.18);
      gangway.rotation.x = -0.34;
      [-2.8, 1.2].forEach((mx) => {
        const ropeCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(mx, 1.15, -1.35),
          new THREE.Vector3(mx * 0.68, 0.46, -2.02),
          new THREE.Vector3(mx * 0.35, 0.42, -2.65),
        ]);
        const rope = new THREE.Mesh(
          new THREE.TubeGeometry(ropeCurve, 12, 0.032, 6, false),
          mats.get('#FDE68A', { roughness: 0.85 })
        );
        yachtGrp.add(rope);
      });

      yachtGrp.add(
        cabinSuper,
        cabinGlass,
        aftSofa,
        aftTable,
        flyBridge,
        flyWindshield,
        helmSeat,
        flySofa,
        targaArch,
        hardTop,
        radarDome,
        mastPole,
        yachtBeacon,
        navPort,
        navStbd,
        gangway
      );

      // Nighttime Yacht Glow: glowing water wash halos, cabin spill light, & bow searchlight cone
      const yachtGlowMeshes = [];
      if (lighting.isNight) {
        const waterWashMat = new THREE.MeshBasicMaterial({
          color: '#22D3EE',
          transparent: true,
          opacity: 0.32,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const sternGlow = new THREE.Mesh(new THREE.CircleGeometry(2.35, 24), waterWashMat);
        sternGlow.rotation.x = -Math.PI / 2;
        sternGlow.position.set(-4.6, -0.06, 0);
        const hullGlow = new THREE.Mesh(new THREE.CircleGeometry(4.2, 28), waterWashMat);
        hullGlow.rotation.x = -Math.PI / 2;
        hullGlow.scale.set(1.55, 0.62, 1);
        hullGlow.position.set(0.4, -0.07, 0);

        const searchConeMat = new THREE.MeshBasicMaterial({
          color: '#FEF9C3',
          transparent: true,
          opacity: 0.2,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const searchBeam = new THREE.Mesh(new THREE.ConeGeometry(1.15, 5.4, 14, 1, true), searchConeMat);
        searchBeam.rotation.z = Math.PI / 2 + 0.16;
        searchBeam.position.set(7.4, 2.25, 0);

        const beaconHalo = makeSphere(
          THREE,
          0.42,
          10,
          8,
          new THREE.MeshBasicMaterial({
            color: '#38BDF8',
            transparent: true,
            opacity: 0.36,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
          false,
          false
        );
        beaconHalo.position.copy(yachtBeacon.position);
        yachtGrp.add(sternGlow, hullGlow, searchBeam, beaconHalo);
        yachtGlowMeshes.push(
          { mesh: sternGlow, baseScale: 1.0, amp: 0.08, speed: 0.0032 },
          { mesh: hullGlow, baseScale: 1.0, amp: 0.05, speed: 0.0024 },
          { mesh: beaconHalo, baseScale: 1.0, amp: 0.28, speed: 0.0055 }
        );
      }

      yachtGrp.userData.yachtBaseY = 0.22;
      yachtGrp.userData.yachtFloat = true;
      yachtGrp.userData.yachtGlowMeshes = yachtGlowMeshes;
      grp.add(yachtGrp);
      animatedProps.push(yachtGrp);

      // Sleek leisure kayaks near outer river bends (clear of all 4 bridges)
      [
        { x: 680, rot: 0.18, col: '#EA580C' },
        { x: 3120, rot: -0.22, col: '#0284C7' },
      ].forEach((rb) => {
        const kGrp = new THREE.Group();
        kGrp.position.set(rb.x * WORLD_SCALE, 0.22, (getRiverCenterYAtX(rb.x) + 12) * WORLD_SCALE);
        kGrp.rotation.y = rb.rot;
        const kayakBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 2.1, 6, 12), mats.get(rb.col, { roughness: 0.42 }));
        kayakBody.rotation.z = Math.PI / 2;
        kayakBody.scale.set(1, 1, 0.55);
        kayakBody.castShadow = true;
        const cockpitRim = makeBox(THREE, 1.0, 0.14, 0.56, mats.get('#1E293B', { roughness: 0.5 }));
        cockpitRim.position.y = 0.2;
        kGrp.add(kayakBody, cockpitRim);
        grp.add(kGrp);
      });
    }

    // 4. BRIDGES (Sloped Approach Ramps + Elevated Spans: Cable-Stayed on riverside, Arched Timber on lake_park)
    const bridgeVectorTmpA = new THREE.Vector3();
    const bridgeVectorTmpB = new THREE.Vector3();
    const bridgeAxisUp = new THREE.Vector3(0, 1, 0);
    const bridgeLineYellowMat = mats.get(
      terrainCfg.roadSurface === 'waterfront' ? '#E0F2FE' : PASTEL_PALETTE.roadLine,
      { roughness: 0.55 }
    );
    const bridgeLineWhiteMat = mats.get(PASTEL_PALETTE.crosswalk, { roughness: 0.65 });

    const makeSlopedBridgeExtrude = (span3D, width3D, orient, getTopBotAtU, mat, castSh = true, recSh = true) => {
      const steps = 32;
      const shape = new THREE.Shape();
      const topPts = [];
      const botPts = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const s = (u - 0.5) * span3D;
        const { topY, botY } = getTopBotAtU(u);
        topPts.push([s, topY]);
        botPts.push([s, Math.min(topY - 0.04, botY)]);
      }
      shape.moveTo(topPts[0][0], topPts[0][1]);
      for (let i = 1; i < topPts.length; i++) {
        shape.lineTo(topPts[i][0], topPts[i][1]);
      }
      for (let i = botPts.length - 1; i >= 0; i--) {
        shape.lineTo(botPts[i][0], botPts[i][1]);
      }
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: width3D,
        bevelEnabled: false,
        curveSegments: 1,
      });
      geo.translate(0, 0, -width3D * 0.5);
      if (orient === 'v') {
        geo.rotateY(-Math.PI / 2);
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = castSh;
      mesh.receiveShadow = recSh;
      return mesh;
    };

    terrainCfg.bridges.forEach((br, brIdx) => {
      const bw = (br.x2 - br.x1) * WORLD_SCALE;
      const bd = (br.y2 - br.y1) * WORLD_SCALE;
      const bx = ((br.x1 + br.x2) * 0.5) * WORLD_SCALE;
      const bz = ((br.y1 + br.y2) * 0.5) * WORLD_SCALE;
      const isVert = br.orientation === 'v';
      const span3D = isVert ? bd : bw;
      const width3D = isVert ? bw : bd;

      const isWood = br.style === 'wood';
      if (isWood) {
        const woodGrp = new THREE.Group();
        woodGrp.position.set(bx, 0, bz);
        woodGrp.rotation.y = isVert ? 0 : Math.PI / 2;

        const beamMat = bridgeWoodMat;
        const deckWarmMat = bridgePlankMat;
        const deckAltMat = mats.get('#A16207', { roughness: 0.72 });
        const railWoodMat = mats.get('#78350F', { roughness: 0.68 });
        const lanternMat = mats.get('#FEF9C3', {
          roughness: 0.16,
          emissive: '#FDE047',
          emissiveIntensity: lighting.isNight ? 2.8 : 0.45,
        });

        // Twin curved timber arch stringer beams underneath the boardwalk
        [-width3D * 0.44, width3D * 0.44].forEach((ox) => {
          const beam = makeSlopedBridgeExtrude(
            span3D,
            0.26,
            'v',
            (u) => {
              const p = sampleBridgeProfileAtU(br, u, terrainCfg.lake);
              return { topY: p.deckTopY - 0.04, botY: Math.max(0.02, p.deckTopY - 0.36) };
            },
            beamMat,
            true,
            true
          );
          beam.position.x = ox;
          woodGrp.add(beam);
        });

        // Sloped crosswise wooden planks aligned tangent to the arch profile
        const plankCount = Math.max(18, Math.round(span3D / 0.52));
        const plankDepth = (span3D / plankCount) * 0.86;
        for (let i = 0; i < plankCount; i++) {
          const u = (i + 0.5) / plankCount;
          const p = sampleBridgeProfileAtU(br, u, terrainCfg.lake);
          const plank = makeBox(THREE, width3D - 0.12, 0.08, plankDepth, i % 2 === 0 ? deckWarmMat : deckAltMat, true, true);
          plank.position.set(0, p.deckTopY - 0.04, (u - 0.5) * span3D);
          plank.rotation.x = -Math.atan(p.slopePer3DUnit);
          woodGrp.add(plank);
        }

        // Continuous sloped handrails + support posts & warm night lanterns
        [-width3D * 0.5 + 0.16, width3D * 0.5 - 0.16].forEach((rx) => {
          const topPts = [];
          const midPts = [];
          for (let i = 0; i <= 20; i++) {
            const u = i / 20;
            const p = sampleBridgeProfileAtU(br, u, terrainCfg.lake);
            const lz = (u - 0.5) * span3D;
            topPts.push(new THREE.Vector3(rx, p.deckTopY + 0.78, lz));
            midPts.push(new THREE.Vector3(rx, p.deckTopY + 0.40, lz));
          }
          const topRail = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), 24, 0.075, 6, false),
            railWoodMat
          );
          topRail.castShadow = true;
          const midRail = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midPts), 24, 0.048, 6, false),
            beamMat
          );
          woodGrp.add(topRail, midRail);

          [0.04, 0.20, 0.36, 0.50, 0.64, 0.80, 0.96].forEach((pu, pIdx) => {
            const p = sampleBridgeProfileAtU(br, pu, terrainCfg.lake);
            const lz = (pu - 0.5) * span3D;
            const postTop = p.deckTopY + 0.88;
            const post = makeCyl(THREE, 0.11, 0.13, postTop, 8, railWoodMat, true, false);
            post.position.set(rx, postTop * 0.5, lz);
            woodGrp.add(post);
            if (pIdx === 0 || pIdx === 3 || pIdx === 6) {
              const lantern = makeSphere(THREE, 0.14, 8, 8, lanternMat, false, false);
              lantern.position.set(rx, postTop + 0.11, lz);
              woodGrp.add(lantern);
            }
          });
        });

        grp.add(woodGrp);
        return;
      }

      // Modern Sloped Cable-Stayed Bridge (Cầu Dây Văng) for Riverside map
      const bridgeGrp = new THREE.Group();
      bridgeGrp.position.set(bx, 0, bz);
      const whiteConcreteMat = mats.get('#F8FAFC', { roughness: 0.42 });
      const bridgeSidewalkMat = mats.get('#E2E8F0', { roughness: 0.74 });
      const tealDeckTrimMat = mats.get('#0EA5E9', { roughness: 0.35, emissive: lighting.isNight ? '#0284C7' : null, emissiveIntensity: lighting.isNight ? 0.85 : 0 });
      const bridgeAsphaltMat = mats.get('#1E293B', { roughness: 0.84 });
      const steelCableMat = mats.get('#E2E8F0', { roughness: 0.22, metalness: 0.75, emissive: lighting.isNight ? '#38BDF8' : null, emissiveIntensity: lighting.isNight ? 0.38 : 0 });
      const railChromeMat = mats.get('#CBD5E1', { roughness: 0.28, metalness: 0.68 });

      const matchVRoad = terrainCfg.vRoads.find((vr) => br.x1 <= vr.swRight && br.x2 >= vr.swLeft);
      const roadW3D = matchVRoad ? matchVRoad.roadW * WORLD_SCALE : Math.max(2.6, bw - 2.2);
      const roadOffsetX = matchVRoad ? (matchVRoad.roadLeft + matchVRoad.roadW * 0.5) * WORLD_SCALE - bx : 0;
      const roadLeftEdge = roadOffsetX - roadW3D * 0.5;
      const roadRightEdge = roadOffsetX + roadW3D * 0.5;
      const swLeftW = Math.max(0.35, roadLeftEdge - (-bw * 0.5));
      const swRightW = Math.max(0.35, bw * 0.5 - roadRightEdge);

      // 1. Sloped structural concrete girder deck
      const baseDeck = makeSlopedBridgeExtrude(
        span3D,
        bw + 0.55,
        'v',
        (u) => {
          const p = sampleBridgeProfileAtU(br, u, null);
          const liftRatio = Math.max(0, Math.min(1, (p.deckTopY - 0.178) / 1.28));
          const slabThick = 0.16 + 0.30 * liftRatio;
          return { topY: p.deckTopY - 0.03, botY: Math.max(0.01, p.deckTopY - slabThick) };
        },
        whiteConcreteMat,
        true,
        true
      );
      bridgeGrp.add(baseDeck);

      // 2. Sloped pedestrian sidewalks (left & right) flush with ramp
      const swLeftMesh = makeSlopedBridgeExtrude(
        span3D,
        swLeftW,
        'v',
        (u) => {
          const p = sampleBridgeProfileAtU(br, u, null);
          return { topY: p.deckTopY - 0.012, botY: Math.max(0.02, p.deckTopY - 0.09) };
        },
        bridgeSidewalkMat,
        false,
        true
      );
      swLeftMesh.position.x = -bw * 0.5 + swLeftW * 0.5;
      const swRightMesh = makeSlopedBridgeExtrude(
        span3D,
        swRightW,
        'v',
        (u) => {
          const p = sampleBridgeProfileAtU(br, u, null);
          return { topY: p.deckTopY - 0.012, botY: Math.max(0.02, p.deckTopY - 0.09) };
        },
        bridgeSidewalkMat,
        false,
        true
      );
      swRightMesh.position.x = bw * 0.5 - swRightW * 0.5;
      bridgeGrp.add(swLeftMesh, swRightMesh);

      // 3. Sloped asphalt roadway top surface (exact height match with sampleBridgeProfileAtU)
      const roadDeck = makeSlopedBridgeExtrude(
        span3D,
        roadW3D + 0.04,
        'v',
        (u) => {
          const p = sampleBridgeProfileAtU(br, u, null);
          return { topY: p.deckTopY, botY: Math.max(0.04, p.deckTopY - 0.08) };
        },
        bridgeAsphaltMat,
        false,
        true
      );
      roadDeck.position.x = roadOffsetX;
      bridgeGrp.add(roadDeck);

      // 4. Sloped centerline yellow dashes & edge shoulder dashes
      const dashSteps = Math.max(6, Math.floor(span3D / 2.6));
      for (let i = 0; i < dashSteps; i++) {
        const u = (i + 0.5) / dashSteps;
        if (u < 0.04 || u > 0.96) continue;
        const p = sampleBridgeProfileAtU(br, u, null);
        const lz = (u - 0.5) * span3D;
        const pitch = -Math.atan(p.slopePer3DUnit);
        const cDash = makeBox(THREE, 0.22, 0.022, 1.35, bridgeLineYellowMat, false, false);
        cDash.position.set(roadOffsetX, p.deckTopY + 0.011, lz);
        cDash.rotation.x = pitch;
        bridgeGrp.add(cDash);

        [-1, 1].forEach((side) => {
          const sDash = makeBox(THREE, 0.1, 0.018, 1.85, bridgeLineWhiteMat, false, false);
          sDash.position.set(roadOffsetX + side * (roadW3D * 0.5 - 0.18), p.deckTopY + 0.01, lz);
          sDash.rotation.x = pitch;
          bridgeGrp.add(sDash);
        });
      }

      // 5. Sloped side concrete parapets, LED light ribbons & metallic handrails
      [-bw * 0.5 - 0.06, bw * 0.5 + 0.06].forEach((edgeX) => {
        const parapet = makeSlopedBridgeExtrude(
          span3D,
          0.28,
          'v',
          (u) => {
            const p = sampleBridgeProfileAtU(br, u, null);
            return { topY: p.deckTopY + 0.36, botY: Math.max(0.02, p.deckTopY - 0.10) };
          },
          whiteConcreteMat,
          true,
          false
        );
        parapet.position.x = edgeX;
        bridgeGrp.add(parapet);

        const railPts = [];
        const ledPts = [];
        for (let i = 0; i <= 24; i++) {
          const u = i / 24;
          const p = sampleBridgeProfileAtU(br, u, null);
          const lz = (u - 0.5) * span3D;
          railPts.push(new THREE.Vector3(edgeX, p.deckTopY + 0.84, lz));
          ledPts.push(new THREE.Vector3(edgeX, p.deckTopY + 0.22, lz));
        }
        const topRail = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 28, 0.055, 6, false),
          railChromeMat
        );
        const ledStrip = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ledPts), 28, 0.065, 6, false),
          tealDeckTrimMat
        );
        bridgeGrp.add(topRail, ledStrip);

        // Balustrade posts + ramp entrance beacon bollards
        for (let u = 0.03; u <= 0.971; u += 0.094) {
          const p = sampleBridgeProfileAtU(br, u, null);
          const lz = (u - 0.5) * span3D;
          const post = makeBox(THREE, 0.1, 0.52, 0.1, railChromeMat, true, false);
          post.position.set(edgeX, p.deckTopY + 0.60, lz);
          bridgeGrp.add(post);
        }
        [0.015, 0.985].forEach((eu) => {
          const p = sampleBridgeProfileAtU(br, eu, null);
          const lz = (eu - 0.5) * span3D;
          const bollard = makeCyl(THREE, 0.16, 0.19, 0.92, 8, tealDeckTrimMat, true, false);
          bollard.position.set(edgeX, p.deckTopY + 0.44, lz);
          const cap = makeSphere(
            THREE,
            0.14,
            8,
            8,
            mats.get('#FDE047', { emissive: '#F59E0B', emissiveIntensity: lighting.isNight ? 2.4 : 0.7 }),
            false,
            false
          );
          cap.position.set(edgeX, p.deckTopY + 0.96, lz);
          bridgeGrp.add(bollard, cap);
        });
      });

      // 6. Concrete river support piers under the elevated deck
      [-0.24, 0.24].forEach((pierRatio) => {
        const pierU = 0.5 + pierRatio;
        const p = sampleBridgeProfileAtU(br, pierU, null);
        const pierH = Math.max(0.4, p.deckTopY - 0.34);
        const pierCap = makeBox(THREE, bw + 0.4, 0.28, 0.95, whiteConcreteMat, true, true);
        pierCap.position.set(0, pierH - 0.1, (pierU - 0.5) * span3D);
        bridgeGrp.add(pierCap);
        [-bw * 0.32, bw * 0.32].forEach((px) => {
          const col = makeCyl(THREE, 0.42, 0.52, pierH, 10, whiteConcreteMat, true, true);
          col.position.set(px, pierH * 0.5, (pierU - 0.5) * span3D);
          bridgeGrp.add(col);
        });
      });

      // 7. Twin towering sculpted white A-frame Pylons + crossbeams + stay cables anchored onto sloped/elevated curb
      const pylonH = 11.4;
      const pylonXLeft = -bw * 0.5 - 0.34;
      const pylonXRight = bw * 0.5 + 0.34;
      const twinkleEntries = [];
      const ledColors = ['#38BDF8', '#FACC15', '#F472B6', '#34D399'];

      [pylonXLeft, pylonXRight].forEach((px, pSideIdx) => {
        const legFront = makeBox(THREE, 0.58, pylonH, 0.66, whiteConcreteMat, true, false);
        legFront.position.set(px, pylonH * 0.5 + 0.2, 1.05);
        legFront.rotation.x = 0.095;
        const legBack = makeBox(THREE, 0.58, pylonH, 0.66, whiteConcreteMat, true, false);
        legBack.position.set(px, pylonH * 0.5 + 0.2, -1.05);
        legBack.rotation.x = -0.095;
        const crossUpper = makeBox(THREE, 0.62, 0.52, 1.45, tealDeckTrimMat);
        crossUpper.position.set(px, pylonH * 0.82, 0);
        const crossMid = makeBox(THREE, 0.62, 0.42, 1.85, whiteConcreteMat);
        crossMid.position.set(px, pylonH * 0.54, 0);
        const pylonFooting = makeBox(THREE, 1.05, 1.45, 2.95, whiteConcreteMat, true, true);
        pylonFooting.position.set(px, 0.72, 0);
        const beacon = makeSphere(
          THREE,
          0.26,
          8,
          8,
          mats.get('#FDE047', { emissive: '#F59E0B', emissiveIntensity: lighting.isNight ? 2.5 : 0.8 }),
          false,
          false
        );
        beacon.position.set(px, pylonH + 0.42, 0);
        bridgeGrp.add(pylonFooting, legFront, legBack, crossUpper, crossMid, beacon);

        // Stay cables radiating from upper & mid pylon anchors out along the sloped bridge deck
        const anchorUs = [0.16, 0.26, 0.36, 0.64, 0.74, 0.84];
        anchorUs.forEach((au, cIdx) => {
          const az = (au - 0.5) * span3D;
          const anchorProf = sampleBridgeProfileAtU(br, au, null);
          const anchorY = anchorProf.deckTopY + 0.42;
          const anchorRatio = Math.abs(au - 0.5) * 2;
          const topY = pylonH * (0.64 + anchorRatio * 0.30);
          bridgeVectorTmpA.set(px, topY, 0);
          bridgeVectorTmpB.set(px, anchorY, az);
          const cableLen = bridgeVectorTmpA.distanceTo(bridgeVectorTmpB);
          const cableMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.048, 0.048, cableLen, 6),
            steelCableMat
          );
          cableMesh.position.copy(bridgeVectorTmpA).add(bridgeVectorTmpB).multiplyScalar(0.5);
          bridgeVectorTmpB.sub(bridgeVectorTmpA).normalize();
          cableMesh.quaternion.setFromUnitVectors(bridgeAxisUp, bridgeVectorTmpB);
          bridgeGrp.add(cableMesh);

          // Twinkling night LED node at sloped deck anchor + mid-cable
          if (lighting.isNight) {
            const cHex = ledColors[(cIdx + pSideIdx + brIdx) % ledColors.length];
            const bulbMat = new THREE.MeshStandardMaterial({
              color: new THREE.Color(cHex),
              emissive: new THREE.Color(cHex),
              emissiveIntensity: 1.8,
              roughness: 0.2,
            });
            const deckBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), bulbMat);
            deckBulb.position.set(px > 0 ? px - 0.28 : px + 0.28, anchorY + 0.44, az);
            const midBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), bulbMat);
            midBulb.position.copy(cableMesh.position);
            bridgeGrp.add(deckBulb, midBulb);
            twinkleEntries.push({ mat: bulbMat, phase: (cIdx * 0.85) + (pSideIdx * 1.4) + (brIdx * 2.1) });
          }
        });
      });

      if (twinkleEntries.length > 0) {
        bridgeGrp.userData.bridgeTwinkle = twinkleEntries;
        animatedProps.push(bridgeGrp);
      }
      grp.add(bridgeGrp);
    });

    // Distant rolling pastel hills along horizon
    const hillMat = mats.get(phase === 'night' ? '#1E293B' : phase === 'sunset' ? '#475569' : PASTEL_PALETTE.hillFar, {
      roughness: 0.9,
      flatShading: true,
    });
    [
      [15, -16, 20, 8],
      [52, -18, 24, 10],
      [96, -16, 22, 9],
      [142, -16, 20, 8],
      [-18, 35, 16, 7],
      [-18, 82, 16, 7],
      [W + 18, 42, 17, 8],
      [W + 18, 90, 18, 8],
      [42, H + 18, 20, 8],
      [115, H + 18, 22, 9],
    ].forEach(([hx, hz, hr, hh]) => {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 8), hillMat);
      hill.position.set(hx, hh / 2 - 0.5, hz);
      grp.add(hill);
    });

    // White picket fence along northern boundary (y = 225)
    const fenceZ = 225 * WORLD_SCALE;
    const fenceMat = mats.get('#FFFFFF', { roughness: 0.7 });
    const rail = makeBox(THREE, W, 0.14, 0.12, fenceMat, true, false);
    rail.position.set(W / 2, 0.72, fenceZ);
    grp.add(rail);
    const postCount = Math.floor(W / 2.4);
    const postGeo = new THREE.BoxGeometry(0.24, 1.15, 0.16);
    const postInst = new THREE.InstancedMesh(postGeo, fenceMat, postCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < postCount; i++) {
      dummy.position.set(1.2 + i * 2.4, 0.58, fenceZ);
      dummy.updateMatrix();
      postInst.setMatrixAt(i, dummy.matrix);
    }
    postInst.castShadow = true;
    postInst.computeBoundingSphere();
    grp.add(postInst);

    // Sidewalks & Roads matching active Terrain Layout Config
    const swTint =
      phase === 'night'
        ? '#8E9BB0'
        : phase === 'sunset'
          ? '#D6D3D1'
          : terrainCfg.roadSurface === 'country'
            ? '#FDE68A'
            : terrainCfg.roadSurface === 'waterfront'
              ? '#FEF3C7'
              : terrainCfg.roadSurface === 'cobble'
                ? '#F5F5F4'
                : '#FFFFFF';
    const swHorizMat = new THREE.MeshStandardMaterial({
      map: textures.sidewalkTex,
      color: new THREE.Color(swTint),
      roughness: 0.84,
      metalness: 0.02,
    });
    const swVertMat = new THREE.MeshStandardMaterial({
      map: textures.sidewalkVTex,
      color: new THREE.Color(swTint),
      roughness: 0.84,
      metalness: 0.02,
    });
    const roadHex =
      terrainCfg.roadSurface === 'country'
        ? '#475569'
        : terrainCfg.roadSurface === 'waterfront'
          ? '#1E293B'
          : terrainCfg.roadSurface === 'cobble'
            ? '#57534E'
            : PASTEL_PALETTE.asphalt;
    const lineHex =
      terrainCfg.roadSurface === 'waterfront'
        ? '#E0F2FE'
        : terrainCfg.roadSurface === 'cobble'
          ? '#FDE68A'
          : PASTEL_PALETTE.roadLine;

    const roadMat = mats.get(roadHex, { roughness: 0.88 });
    const yellowLineMat = mats.get(lineHex, { roughness: 0.55 });
    const whiteStripeMat = mats.get(PASTEL_PALETTE.crosswalk, { roughness: 0.65 });

    // Roundabout Ring (for winding_paths)
    if (terrainCfg.roundabout) {
      const rb = terrainCfg.roundabout;
      const rcx = rb.cx * WORLD_SCALE;
      const rcz = rb.cy * WORLD_SCALE;

      const outerSwMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(rb.outerSwR * WORLD_SCALE, rb.outerSwR * WORLD_SCALE, 0.15, 48),
        swHorizMat
      );
      outerSwMesh.position.set(rcx, 0.06, rcz);
      outerSwMesh.receiveShadow = true;

      const roadRing = new THREE.Mesh(
        new THREE.CylinderGeometry(rb.roadOuterR * WORLD_SCALE, rb.roadOuterR * WORLD_SCALE, 0.16, 48),
        roadMat
      );
      roadRing.position.set(rcx, 0.08, rcz);
      roadRing.receiveShadow = true;

      const innerSwMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(rb.roadInnerR * WORLD_SCALE, rb.roadInnerR * WORLD_SCALE, 0.18, 40),
        swHorizMat
      );
      innerSwMesh.position.set(rcx, 0.09, rcz);
      innerSwMesh.receiveShadow = true;

      const innerGarden = new THREE.Mesh(
        new THREE.CylinderGeometry(rb.innerSwR * WORLD_SCALE, rb.innerSwR * WORLD_SCALE, 0.21, 36),
        mats.get(phase === 'night' ? '#2B4C38' : '#4ADE80', { roughness: 0.88 })
      );
      innerGarden.position.set(rcx, 0.11, rcz);
      innerGarden.receiveShadow = true;
      grp.add(outerSwMesh, roadRing, innerSwMesh, innerGarden);

      // Dashed yellow ring markers along roundabout middle lane
      const midR = ((rb.roadInnerR + rb.roadOuterR) * 0.5) * WORLD_SCALE;
      for (let a = 0; a < Math.PI * 2; a += 0.26) {
        const dash = makeBox(THREE, 1.5, 0.025, 0.26, yellowLineMat, false, false);
        dash.position.set(rcx + Math.cos(a) * midR, 0.175, rcz + Math.sin(a) * midR);
        dash.rotation.y = -a + Math.PI / 2;
        grp.add(dash);
      }

      // Stepping-stone garden curves in the 4 quadrants
      const stoneMat = mats.get('#E7E5E4', { roughness: 0.78 });
      const stoneRimMat = mats.get('#A8A29E', { roughness: 0.85 });
      const drawCurveTrail = (pts) => {
        for (let i = 0; i < pts.length - 1; i++) {
          const [x1, y1] = pts[i];
          const [x2, y2] = pts[i + 1];
          for (let s = 0; s <= 7; s++) {
            const t = s / 7;
            const px = x1 + (x2 - x1) * t;
            const py = y1 + (y2 - y1) * t + Math.sin(t * Math.PI * 2) * 18;
            const slab = makeCyl(THREE, 0.95, 1.05, 0.14, 8, s % 2 === 0 ? stoneMat : stoneRimMat, false, true);
            slab.position.set(px * WORLD_SCALE, 0.08, py * WORLD_SCALE);
            grp.add(slab);
          }
        }
      };
      drawCurveTrail([[240, 440], [620, 460], [1060, 560], [1280, 840]]);
      drawCurveTrail([[2080, 560], [2500, 480], [2880, 480]]);
      drawCurveTrail([[340, 1480], [820, 1480], [560, 1860]]);
      drawCurveTrail([[2340, 1480], [2120, 1800], [2680, 1820]]);
    }

    const hRoads = terrainCfg.hRoads;
    const vRoads = terrainCfg.vRoads;

    hRoads.forEach((r) => {
      const x1 = r.xStart ?? 0;
      const x2 = r.xEnd ?? STREET_WORLD.width;
      const swW = (x2 - x1) * WORLD_SCALE;
      const centerX = ((x1 + x2) * 0.5) * WORLD_SCALE;
      const swD = (r.swBot - r.swTop) * WORLD_SCALE;
      const sw = makeBox(THREE, swW, 0.16, swD, swHorizMat, false, true);
      sw.position.set(centerX, 0.06, ((r.swTop + r.swBot) * 0.5) * WORLD_SCALE);
      grp.add(sw);

      const rd = makeBox(THREE, swW, 0.05, r.roadH * WORLD_SCALE, roadMat, false, true);
      rd.position.set(centerX, 0.145, (r.roadTop + r.roadH / 2) * WORLD_SCALE);
      grp.add(rd);

      // Center dashes
      const xStartM = x1 * WORLD_SCALE + 1.5;
      const xEndM = x2 * WORLD_SCALE - 1.5;
      for (let dx = xStartM; dx < xEndM; dx += 3.6) {
        const dash = makeBox(THREE, 1.8, 0.02, 0.24, yellowLineMat, false, false);
        dash.position.set(dx, 0.175, (r.roadTop + r.roadH / 2) * WORLD_SCALE);
        grp.add(dash);
      }
    });

    vRoads.forEach((vr) => {
      const y1 = vr.yStart ?? MAP_FENCE_Y;
      const y2 = vr.yEnd ?? STREET_WORLD.height;
      const overlappingBridges = terrainCfg.bridges
        .filter((br) => br.orientation === 'v' && br.x1 <= vr.swRight && br.x2 >= vr.swLeft && br.y2 > y1 && br.y1 < y2)
        .sort((a, b) => a.y1 - b.y1);

      const segments = [];
      let cursor = y1;
      overlappingBridges.forEach((br) => {
        const segEnd = Math.min(y2, br.y1 + 2);
        if (segEnd > cursor + 4) {
          segments.push([cursor, segEnd]);
        }
        cursor = Math.max(cursor, br.y2 - 2);
      });
      if (y2 > cursor + 4) {
        segments.push([cursor, y2]);
      }

      segments.forEach(([sy1, sy2]) => {
        const vSwD = (sy2 - sy1) * WORLD_SCALE;
        const centerZ = ((sy1 + sy2) * 0.5) * WORLD_SCALE;
        const vSw = makeBox(THREE, (vr.swRight - vr.swLeft) * WORLD_SCALE, 0.16, vSwD, swVertMat, false, true);
        vSw.position.set(((vr.swLeft + vr.swRight) * 0.5) * WORLD_SCALE, 0.06, centerZ);
        grp.add(vSw);

        const vRd = makeBox(THREE, vr.roadW * WORLD_SCALE, 0.06, vSwD, roadMat, false, true);
        vRd.position.set((vr.roadLeft + vr.roadW / 2) * WORLD_SCALE, 0.148, centerZ);
        grp.add(vRd);

        const zStartM = sy1 * WORLD_SCALE + 1.5;
        const zEndM = sy2 * WORLD_SCALE - 1.5;
        for (let dz = zStartM; dz < zEndM; dz += 3.6) {
          const dash = makeBox(THREE, 0.24, 0.02, 1.8, yellowLineMat, false, false);
          dash.position.set((vr.roadLeft + vr.roadW / 2) * WORLD_SCALE, 0.182, dz);
          grp.add(dash);
        }
      });
    });

    // Crosswalks where hRoad intersects vRoad
    hRoads.forEach((r) => {
      const rx1 = r.xStart ?? 0;
      const rx2 = r.xEnd ?? STREET_WORLD.width;
      vRoads.forEach((vr) => {
        const vy1 = vr.yStart ?? MAP_FENCE_Y;
        const vy2 = vr.yEnd ?? STREET_WORLD.height;
        if (vr.roadLeft + vr.roadW < rx1 || vr.roadLeft > rx2) return;
        if (r.roadTop + r.roadH < vy1 || r.roadTop > vy2) return;
        for (let zy = r.roadTop + 14; zy < r.roadTop + r.roadH - 10; zy += 22) {
          const c1 = makeBox(THREE, 1.2, 0.02, 0.48, whiteStripeMat, false, false);
          c1.position.set((vr.roadLeft - 18) * WORLD_SCALE, 0.185, zy * WORLD_SCALE);
          const c2 = makeBox(THREE, 1.2, 0.02, 0.48, whiteStripeMat, false, false);
          c2.position.set((vr.roadLeft + vr.roadW + 18) * WORLD_SCALE, 0.185, zy * WORLD_SCALE);
          grp.add(c1, c2);
        }
      });
    });

    // Plots & Family House (respecting mapTheme and buildingLayouts)
    const byId = new Map(locations.map((l) => [l.id, l]));
    const getLoc = (id, fx, fy) => {
      const f = byId.get(id);
      return { x: f ? f.x : fx, y: f ? f.y : fy, shape: f?.shape || 'classic', name: f?.name || id, rotY: f?.rotY || 0 };
    };
    const landmarks = resolveEditableLandmarks(state);
    const lmLb = landmarks.find((l) => l.id === 'leaderboard') || { x: 670, y: 695, rotY: 0 };
    const lmBb1 = landmarks.find((l) => l.id === 'billboard_1') || { x: 340, y: 270, rotY: 0 };
    const lmBb2 = landmarks.find((l) => l.id === 'billboard_2') || { x: 2165, y: 270, rotY: 0 };

    const occupiedBoxes = [
      { x: lmLb.x, y: lmLb.y, hw: 135, hd: 95 },
      { x: lmBb1.x, y: lmBb1.y, hw: 170, hd: 55 },
      { x: lmBb2.x, y: lmBb2.y, hw: 170, hd: 55 },
    ];
    const houseVisible = byId.has('house');
    if (houseVisible) {
      const hLoc = getLoc('house', 860, 425);
      const hy = hLoc.y - 85;
      const hRot = hLoc.rotY || 0;
      occupiedBoxes.push({ x: hLoc.x, y: hy, hw: 155, hd: 120 });
      const house3d = buildTownhouse3D(THREE, mats, hLoc.x * WORLD_SCALE, hy * WORLD_SCALE, state.house.style, hLoc.shape, lighting.isNight, hRot);
      grp.add(house3d);
      nightBuildingAnchors.push({
        x: hLoc.x * WORLD_SCALE + Math.sin(hRot) * 3.2,
        y: 4.0,
        z: hy * WORLD_SCALE + Math.cos(hRot) * 3.2,
        color: '#FDE68A',
        intensity: 18,
      });
      labelTargets.push({ x: hLoc.x * WORLD_SCALE, y: 12.2, z: hy * WORLD_SCALE, text: `🏡 Nhà Phố ${brand}`, kind: 'building' });
    }

    // 11 Shop / Facility Buildings
    const shopDefs = [
      { id: 'supermarket', fx: 1560, fy: 410, type: 'supermarket', title: `🏪 Siêu Thị ${brand}`, lightCol: '#FEF08A' },
      { id: 'cross_world', fx: 1980, fy: 410, type: 'cross_world', title: '🌌 Trung Tâm Xuyên Thế Giới', lightCol: '#38BDF8' },
      { id: 'pet_shop', fx: 2345, fy: 410, type: 'pet_shop', title: `🐾 Cửa Hàng Thú Cưng ${brand}`, lightCol: '#FBBF24' },
      { id: 'arcade', fx: 950, fy: 790, type: 'arcade', title: '🕹️ Khu Vui Chơi Online (1⭐)', lightCol: '#E879F9' },
      { id: 'lab', fx: 1540, fy: 790, type: 'lab', title: `🧪 Phòng Thí Nghiệm ${brand}`, lightCol: '#22D3EE' },
      { id: 'flea_market', fx: 1980, fy: 790, type: 'flea_market', title: `🎪 Chợ Trời ${brand}`, lightCol: '#FDE047' },
      { id: 'english_center', fx: 250, fy: 925, type: 'english', title: `🎓 Trung Tâm Tiếng Anh ${brand}`, lightCol: '#93C5FD' },
      { id: 'fashion', fx: 600, fy: 945, type: 'fashion', title: '👗 Cửa Hàng Thời Trang', lightCol: '#F472B6' },
      { id: 'salon', fx: 1760, fy: 975, type: 'salon', title: '💇 Salon Tóc Nghệ Thuật', lightCol: '#C084FC' },
      { id: 'church', fx: 2345, fy: 955, type: 'church', title: 'TIN LÀNH', lightCol: '#FDE68A' },
      { id: 'zoo', fx: 820, fy: 1485, type: 'zoo', title: `🦁 Sở Thú Ảo ${brand} Zoo`, lightCol: '#FCD34D' },
      { id: 'mini_garage', fx: 2300, fy: 1990, type: 'mini_garage', title: '🔧 Mini Garage', lightCol: '#FB923C' },
      { id: 'coffee_shop', fx: 3490, fy: 645, type: 'coffee_shop', title: '☕ Quán Cà Phê Cozy Brew', lightCol: '#FDE68A' },
    ];
    shopDefs.forEach((sd) => {
      if (!byId.has(sd.id)) return;
      const loc = getLoc(sd.id, sd.fx, sd.fy);
      const bx = loc.x;
      const by = loc.y - 65;
      const bRot = loc.rotY || 0;
      occupiedBoxes.push({
        x: bx,
        y: by,
        hw: sd.id === 'zoo' ? 195 : sd.id === 'church' ? 170 : 150,
        hd: sd.id === 'zoo' ? 145 : 120,
      });
      const b = buildShopBuilding3D(
        THREE,
        mats,
        bx * WORLD_SCALE,
        by * WORLD_SCALE,
        sd.type,
        loc.shape,
        lighting.isNight,
        bRot,
        sd.type === 'flea_market' ? fleaLedSlot.tex : null
      );
      grp.add(b);
      animatedProps.push(b);
      nightBuildingAnchors.push({
        x: bx * WORLD_SCALE + Math.sin(bRot) * 2.8,
        y: 3.6,
        z: by * WORLD_SCALE + Math.cos(bRot) * 2.8,
        color: sd.lightCol,
        intensity: 17,
      });
      labelTargets.push({ x: bx * WORLD_SCALE, y: 6.8, z: by * WORLD_SCALE, text: sd.title, kind: 'building' });
    });

    // Live Arcade Banner
    if (byId.has('arcade') && arcadeRoom && (arcadeRoom.status === 'lobby' || arcadeRoom.status === 'playing')) {
      const arc = getLoc('arcade', 950, 790);
      const cat = arcadeCatalog?.[arcadeRoom.gameType];
      const txt =
        arcadeRoom.status === 'playing'
          ? `🔴 ĐANG ĐẤU: ${cat ? cat.shortTitle : 'Game'} (${arcadeRoom.playerIds.length}P)`
          : `🟡 PHÒNG CHỜ: ${cat ? cat.shortTitle : 'Game'} (${arcadeRoom.playerIds.length}P)`;
      labelTargets.push({
        x: arc.x * WORLD_SCALE,
        y: 8.5,
        z: (arc.y - 65) * WORLD_SCALE,
        text: txt,
        kind: arcadeRoom.status === 'playing' ? 'live' : 'lobby',
      });
    }

    // 4 Outdoor Landmarks
    if (byId.has('eng_park')) {
      const engPark = getLoc('eng_park', 175, 425);
      occupiedBoxes.push({ x: engPark.x, y: engPark.y - 70, hw: 145, hd: 120 });
      const engParkMesh = buildOutdoorLandmark3D(THREE, mats, 'eng_park', engPark.x * WORLD_SCALE, (engPark.y - 70) * WORLD_SCALE, lighting.isNight, engPark.rotY || 0);
      grp.add(engParkMesh);
      animatedProps.push(engParkMesh);
      nightBuildingAnchors.push({ x: engPark.x * WORLD_SCALE, y: 3.4, z: (engPark.y - 70) * WORLD_SCALE, color: '#FDE047', intensity: 15 });
      labelTargets.push({ x: engPark.x * WORLD_SCALE, y: 4.1, z: (engPark.y - 70) * WORLD_SCALE, text: '💬 Công Viên Tiếng Anh', kind: 'building' });
    }

    if (byId.has('fountain_plaza')) {
      const plaza = getLoc('fountain_plaza', 280, 1420);
      occupiedBoxes.push({ x: plaza.x, y: plaza.y, hw: 145, hd: 145 });
      const plazaMesh = buildOutdoorLandmark3D(THREE, mats, 'fountain_plaza', plaza.x * WORLD_SCALE, plaza.y * WORLD_SCALE, lighting.isNight, plaza.rotY || 0);
      grp.add(plazaMesh);
      animatedProps.push(plazaMesh);
      nightBuildingAnchors.push({ x: plaza.x * WORLD_SCALE, y: 3.6, z: plaza.y * WORLD_SCALE, color: '#7DD3FC', intensity: 16 });
      labelTargets.push({ x: plaza.x * WORLD_SCALE, y: 4.2, z: plaza.y * WORLD_SCALE, text: `⛲ Quảng Trường ${brand}`, kind: 'building' });
    }

    if (byId.has('reading_corner')) {
      const reading = getLoc('reading_corner', 1540, 1400);
      occupiedBoxes.push({ x: reading.x, y: reading.y, hw: 140, hd: 115 });
      grp.add(buildOutdoorLandmark3D(THREE, mats, 'reading_corner', reading.x * WORLD_SCALE, reading.y * WORLD_SCALE, lighting.isNight, reading.rotY || 0));
      nightBuildingAnchors.push({ x: reading.x * WORLD_SCALE, y: 3.4, z: reading.y * WORLD_SCALE, color: '#FDE68A', intensity: 15 });
      labelTargets.push({ x: reading.x * WORLD_SCALE, y: 3.8, z: reading.y * WORLD_SCALE, text: '📚 Góc Đọc Sách', kind: 'building' });
    }

    if (byId.has('soccer')) {
      const soccer = getLoc('soccer', 2060, 1400);
      occupiedBoxes.push({ x: soccer.x, y: soccer.y, hw: 230, hd: 160 });
      const soccerMesh = buildOutdoorLandmark3D(THREE, mats, 'soccer', soccer.x * WORLD_SCALE, soccer.y * WORLD_SCALE, lighting.isNight, soccer.rotY || 0);
      grp.add(soccerMesh);
      animatedProps.push(soccerMesh);
      nightBuildingAnchors.push({ x: soccer.x * WORLD_SCALE, y: 5.5, z: soccer.y * WORLD_SCALE, color: '#E0F2FE', intensity: 18 });
      labelTargets.push({ x: soccer.x * WORLD_SCALE, y: 3.5, z: (soccer.y - 110) * WORLD_SCALE, text: `⚽ Sân Bóng Đá ${brand} (Miễn phí)`, kind: 'building' });

      if (soccerRoom && (soccerRoom.status === 'playing' || soccerRoom.status === 'lobby')) {
        const isLive = soccerRoom.status === 'playing';
        labelTargets.push({
          x: soccer.x * WORLD_SCALE,
          y: 5.2,
          z: (soccer.y - 110) * WORLD_SCALE,
          text: isLive
            ? `🔴 LIVE 1v1: ${soccerRoom.p1Name} ${soccerRoom.p1Goals}-${soccerRoom.p2Goals} ${soccerRoom.p2Name || '?'}`
            : `🟡 CHỜ ĐẤU 2P: ${soccerRoom.p1Name}`,
          kind: isLive ? 'live' : 'lobby',
        });
      }
    }

    if (byId.has('magic_portal')) {
      const portal = getLoc('magic_portal', 2040, 1620);
      occupiedBoxes.push({ x: portal.x, y: portal.y, hw: 120, hd: 100 });
      const portalMesh = buildOutdoorLandmark3D(THREE, mats, 'magic_portal', portal.x * WORLD_SCALE, portal.y * WORLD_SCALE, lighting.isNight, portal.rotY || 0);
      grp.add(portalMesh);
      animatedProps.push(portalMesh);
      nightBuildingAnchors.push({ x: portal.x * WORLD_SCALE, y: 4.5, z: portal.y * WORLD_SCALE, color: '#A855F7', intensity: 18 });
      labelTargets.push({ x: portal.x * WORLD_SCALE, y: 6.4, z: portal.y * WORLD_SCALE, text: '🌀 Cánh Cửa Thần Kỳ (Khu phố khác)', kind: 'building' });
    }

    // 5. PARKING LOT(S) + Auto Connecting Asphalt Roads to nearest street
    const renderParkingLotAndSpurs3D = (pLoc, labelText) => {
      if (!pLoc) return;
      occupiedBoxes.push({ x: pLoc.x, y: pLoc.y, hw: 165, hd: 115 });
      const spurRects = getParkingLotAccessRoadRects(pLoc, mapTheme);
      spurRects.forEach((sr) => {
        if (
          !sr ||
          !Number.isFinite(sr.width) ||
          !Number.isFinite(sr.height) ||
          !Number.isFinite(sr.cx) ||
          !Number.isFinite(sr.cy)
        ) {
          return;
        }
        const w = Math.max(0.5, sr.width * WORLD_SCALE);
        const d = Math.max(0.5, sr.height * WORLD_SCALE);
        const swW = Math.max(0.8, (Number.isFinite(sr.swWidth) ? sr.swWidth : sr.width + 28) * WORLD_SCALE);
        const swD = Math.max(0.8, (Number.isFinite(sr.swHeight) ? sr.swHeight : sr.height + 28) * WORLD_SCALE);
        const cx = sr.cx * WORLD_SCALE;
        const cz = sr.cy * WORLD_SCALE;
        const swPad = makeBox(THREE, swW, 0.145, swD, swHorizMat, false, true);
        swPad.position.set(cx, 0.06, cz);
        const asp = makeBox(THREE, w, 0.165, d, roadMat, false, true);
        asp.position.set(cx, 0.08, cz);
        grp.add(swPad, asp);
        // Subtle dashed centerline on connecting driveway
        if (sr.width >= sr.height) {
          const xStart = sr.cx - sr.width * 0.5 + 24;
          const xEnd = sr.cx + sr.width * 0.5 - 20;
          for (let lx = xStart; lx < xEnd; lx += 44) {
            const m = makeBox(THREE, 1.1, 0.02, 0.18, yellowLineMat, false, false);
            m.position.set(lx * WORLD_SCALE, 0.175, cz);
            grp.add(m);
          }
        } else {
          const yStart = sr.cy - sr.height * 0.5 + 24;
          const yEnd = sr.cy + sr.height * 0.5 - 20;
          for (let ly = yStart; ly < yEnd; ly += 44) {
            const m = makeBox(THREE, 0.18, 0.02, 1.1, yellowLineMat, false, false);
            m.position.set(cx, 0.175, ly * WORLD_SCALE);
            grp.add(m);
          }
        }
      });
      const lotMesh = buildOutdoorLandmark3D(THREE, mats, 'parking_lot', pLoc.x * WORLD_SCALE, pLoc.y * WORLD_SCALE, lighting.isNight, pLoc.rotY || 0);
      grp.add(lotMesh);
      nightBuildingAnchors.push({ x: pLoc.x * WORLD_SCALE, y: 4.0, z: pLoc.y * WORLD_SCALE, color: '#38BDF8', intensity: 16 });
      labelTargets.push({ x: pLoc.x * WORLD_SCALE, y: 4.5, z: (pLoc.y + 85) * WORLD_SCALE, text: labelText, kind: 'building' });
    };

    if (byId.has('parking_lot')) {
      const pLoc = getLoc('parking_lot', 2520, 1680);
      renderParkingLotAndSpurs3D(pLoc, '🅿️ Bãi Đỗ Xe (4 Ô)');
    }

    // Parent-Managed Decorative City Buildings & Architecture Library (with auto-fallback for legacy states)
    const DECOR_PALETTE_MAP = {
      sky: { wall: '#F8FAFC', accent: '#0EA5E9', roof: '#334155' },
      sunset: { wall: '#FFF7ED', accent: '#F97316', roof: '#9A3412' },
      indigo: { wall: '#F1F5F9', accent: '#6366F1', roof: '#312E81' },
      emerald: { wall: '#ECFDF5', accent: '#10B981', roof: '#065F46' },
      amber: { wall: '#FEFCE8', accent: '#EAB308', roof: '#854D0E' },
      rose: { wall: '#FDF2F8', accent: '#EC4899', roof: '#831843' },
      stone: { wall: '#F5F5F4', accent: '#78716C', roof: '#44403C' },
    };
    const DECOR_PALETTES = Object.values(DECOR_PALETTE_MAP);
    if (Array.isArray(state.decorativeBuildings)) {
      state.decorativeBuildings.forEach((db, idx) => {
        if (db.variant === 'parking_lot') {
          const lotTitle = (db.name || 'Bãi Đỗ Xe').replace(/^🅿️\s*/, '').trim() || 'Bãi Đỗ Xe';
          renderParkingLotAndSpurs3D(
            { id: db.id, x: db.x, y: db.y, rotY: db.rotY || 0, hidden: false },
            `🅿️ ${lotTitle} (4 Ô)`
          );
          return;
        }
        const pal = DECOR_PALETTE_MAP[db.paletteId] || DECOR_PALETTES[idx % DECOR_PALETTES.length];
        const bDecor = buildDecorativeBuilding3D(
          THREE,
          mats,
          {
            x: db.x,
            y: db.y,
            rotY: db.rotY || 0,
            floors: db.floors || 3,
            variant: db.variant || 'apt_tall',
            palette: pal,
            seed: 500 + idx * 41,
          },
          lighting.isNight
        );
        grp.add(bDecor);
        if (bDecor.userData?.hasDecorAnimation) {
          animatedProps.push(bDecor);
        }
        if (db.variant === 'xmas_tree') {
          nightBuildingAnchors.push({ x: db.x * WORLD_SCALE, y: 5.5, z: db.y * WORLD_SCALE + 1.8, color: '#FDE047', intensity: 28 });
        } else if (db.variant === 'xmas_sleigh') {
          nightBuildingAnchors.push({ x: db.x * WORLD_SCALE, y: 2.9, z: db.y * WORLD_SCALE + 1.6, color: '#FDBA74', intensity: 22 });
        } else {
          nightBuildingAnchors.push({ x: db.x * WORLD_SCALE, y: 3.4, z: db.y * WORLD_SCALE + 2.4, color: '#FBBF24', intensity: 14 });
        }
      });
    } else {
      const DECOR_VARIANTS = ['apt_tall', 'cafe', 'studio_glass', 'bakery_shop', 'cottage', 'market_corner'];
      const DECOR_CANDIDATE_SLOTS = [
        { x: 2820, y: 345, rotY: 0, floors: 4 },
        { x: 3045, y: 345, rotY: 0, floors: 3 },
        { x: 2820, y: 730, rotY: Math.PI, floors: 5 },
        { x: 3045, y: 730, rotY: Math.PI, floors: 3 },
        { x: 2820, y: 905, rotY: 0, floors: 4 },
        { x: 3045, y: 905, rotY: 0, floors: 4 },
        { x: 2820, y: 1295, rotY: Math.PI, floors: 3 },
        { x: 3045, y: 1295, rotY: Math.PI, floors: 5 },
        { x: 2820, y: 1510, rotY: 0, floors: 4 },
        { x: 3045, y: 1510, rotY: 0, floors: 3 },
        { x: 215, y: 1915, rotY: Math.PI, floors: 3 },
        { x: 475, y: 1915, rotY: Math.PI, floors: 4 },
        { x: 735, y: 1915, rotY: Math.PI, floors: 5 },
        { x: 995, y: 1915, rotY: Math.PI, floors: 3 },
        { x: 1485, y: 1915, rotY: Math.PI, floors: 4 },
        { x: 1745, y: 1915, rotY: Math.PI, floors: 5 },
        { x: 2005, y: 1915, rotY: Math.PI, floors: 3 },
        { x: 2820, y: 1915, rotY: Math.PI, floors: 4 },
      ];
      const placedDecorBoxes = [];
      let decorPlaced = 0;
      for (let i = 0; i < DECOR_CANDIDATE_SLOTS.length && decorPlaced < 22; i++) {
        const slot = DECOR_CANDIDATE_SLOTS[i];
        const hitsRoad =
          hRoads.some((r) => slot.y > r.swTop - 85 && slot.y < r.swBot + 135) ||
          vRoads.some((vr) => slot.x > vr.swLeft - 85 && slot.x < vr.swRight + 135);
        if (hitsRoad) continue;
        const hitsFunctional = occupiedBoxes.some(
          (ob) => Math.abs(slot.x - ob.x) < ob.hw + 82 && Math.abs(slot.y - ob.y) < ob.hd + 68
        );
        if (hitsFunctional) continue;
        const hitsDecor = placedDecorBoxes.some(
          (db) => Math.abs(slot.x - db.x) < 180 && Math.abs(slot.y - db.y) < 140
        );
        if (hitsDecor) continue;
        placedDecorBoxes.push({ x: slot.x, y: slot.y });
        const bDecor = buildDecorativeBuilding3D(
          THREE,
          mats,
          {
            x: slot.x,
            y: slot.y,
            rotY: slot.rotY,
            floors: slot.floors,
            variant: DECOR_VARIANTS[(i + decorPlaced) % DECOR_VARIANTS.length],
            palette: DECOR_PALETTES[(i * 3 + 1) % DECOR_PALETTES.length],
            seed: 700 + i * 37,
          },
          lighting.isNight
        );
        grp.add(bDecor);
        if (bDecor.userData?.hasDecorAnimation) {
          animatedProps.push(bDecor);
        }
        nightBuildingAnchors.push({ x: slot.x * WORLD_SCALE, y: 3.4, z: slot.y * WORLD_SCALE + 2.4, color: '#FBBF24', intensity: 14 });
        decorPlaced += 1;
      }
    }

    const isSafeNatureSpot = (px, py, pad = 42) => {
      if (isPointInBlockedWater(px, py, mapTheme)) return false;
      const onRoad =
        hRoads.some((r) => px >= (r.xStart ?? 0) - 20 && px <= (r.xEnd ?? STREET_WORLD.width) + 20 && py >= r.swTop - pad && py <= r.swBot + pad) ||
        vRoads.some((vr) => py >= (vr.yStart ?? MAP_FENCE_Y) - 20 && py <= (vr.yEnd ?? STREET_WORLD.height) + 20 && px >= vr.swLeft - pad && px <= vr.swRight + pad);
      if (onRoad) return false;
      if (terrainCfg.roundabout) {
        const distRb = Math.hypot(px - terrainCfg.roundabout.cx, py - terrainCfg.roundabout.cy);
        if (distRb > terrainCfg.roundabout.innerSwR - 15 && distRb < terrainCfg.roundabout.outerSwR + pad) return false;
      }
      if (occupiedBoxes.some((ob) => Math.abs(px - ob.x) < ob.hw + pad && Math.abs(py - ob.y) < ob.hd + pad)) return false;
      return true;
    };

    // Trees tailored to terrain theme
    const themeTrees =
      mapTheme === 'low_hills'
        ? [
            [120, 320, 'pine'], [170, 520, 'oak'], [140, 920, 'pine'], [180, 1280, 'orange'], [130, 1620, 'pine'],
            [3020, 330, 'pine'], [3040, 580, 'oak'], [3010, 960, 'pine'], [3040, 1240, 'sakura'], [3020, 1620, 'pine'],
            [720, 1080, 'pine'], [1040, 1080, 'oak'], [1260, 820, 'sakura'], [1940, 820, 'pine'], [2160, 1080, 'orange'],
            [1280, 1260, 'oak'], [1920, 1260, 'sakura'], [520, 1940, 'pine'], [1340, 1940, 'oak'], [2340, 1940, 'pine'],
          ]
        : mapTheme === 'lake_park'
          ? [
              [820, 720, 'palm'], [1020, 690, 'sakura'], [1340, 690, 'palm'], [1860, 690, 'palm'], [2180, 720, 'sakura'],
              [700, 1240, 'palm'], [740, 1590, 'oak'], [1020, 1620, 'palm'], [1340, 1620, 'sakura'], [1860, 1620, 'palm'],
              [2240, 1600, 'palm'], [2460, 1140, 'sakura'], [1600, 960, 'palm'], [1600, 1320, 'palm'],
              [340, 340, 'sakura'], [1280, 340, 'palm'], [2380, 340, 'palm'], [1020, 2030, 'oak'],
            ]
          : mapTheme === 'riverside'
            ? [
                [180, 860, 'palm'], [460, 870, 'sakura'], [1180, 870, 'palm'], [1780, 870, 'oak'], [2480, 870, 'palm'], [2980, 870, 'sakura'],
                [180, 1330, 'palm'], [620, 1330, 'oak'], [1180, 1330, 'sakura'], [1660, 1330, 'palm'], [2020, 1330, 'orange'], [2740, 1330, 'palm'],
                [380, 340, 'sakura'], [960, 340, 'oak'], [2060, 340, 'pine'], [2980, 340, 'palm'],
              ]
            : mapTheme === 'winding_paths'
              ? [
                  [440, 340, 'sakura'], [880, 360, 'sakura'], [1340, 440, 'orange'], [1860, 440, 'sakura'], [2360, 360, 'sakura'],
                  [940, 640, 'sakura'], [2260, 640, 'sakura'], [480, 1280, 'sakura'], [2720, 1280, 'sakura'],
                  [940, 1640, 'sakura'], [2260, 1640, 'sakura'], [1280, 1960, 'oak'], [1920, 1960, 'sakura'],
                  [1480, 1020, 'sakura'], [1720, 1020, 'sakura'], [1480, 1260, 'sakura'], [1720, 1260, 'sakura'],
                ]
              : [
                  [60, 290, 'sakura'], [255, 290, 'pine'], [295, 310, 'orange'], [665, 315, 'oak'], [1065, 310, 'sakura'],
                  [1365, 300, 'pine'], [1760, 315, 'orange'], [2265, 335, 'palm'], [2930, 310, 'sakura'], [3140, 340, 'palm'],
                  [80, 730, 'oak'], [420, 685, 'sakura'], [770, 745, 'pine'], [1360, 740, 'orange'], [2185, 760, 'palm'],
                  [2930, 740, 'pine'], [90, 1290, 'sakura'], [560, 1340, 'oak'], [1080, 1360, 'pine'], [1350, 1290, 'orange'],
                  [2340, 1490, 'palm'], [1880, 1245, 'sakura'], [2468, 780, 'oak'], [350, 1950, 'sakura'], [1380, 1960, 'pine'],
                  [2440, 1960, 'palm'],
                ];

    themeTrees.forEach(([tx, ty, tk]) => {
      if (mapTheme !== 'classic' && !isSafeNatureSpot(tx, ty, 18)) return;
      const tree = buildTree3D(THREE, mats, tk, tx * WORLD_SCALE, ty * WORLD_SCALE, true);
      grp.add(tree);
      animatedProps.push(tree);
    });

    // Perimeter scenic trees outside northern fence & southern edge
    for (let px = 120; px < STREET_WORLD.width - 80; px += 220) {
      grp.add(buildTree3D(THREE, mats, px % 440 === 120 ? 'pine' : 'oak', px * WORLD_SCALE, 140 * WORLD_SCALE, false));
      grp.add(buildTree3D(THREE, mats, px % 440 === 120 ? 'oak' : 'sakura', px * WORLD_SCALE, (STREET_WORLD.height + 90) * WORLD_SCALE, false));
    }

    // Flower clusters
    const flowerSpots =
      mapTheme === 'winding_paths'
        ? [
            [1440, 1080, '#F43F5E', 'tulip'], [1760, 1080, '#FACC15', 'sunflower'],
            [1440, 1200, '#EC4899', 'hibiscus'], [1760, 1200, '#A855F7', 'lavender'],
            [520, 620, '#F43F5E', 'tulip'], [940, 960, '#FACC15', 'sunflower'],
            [2260, 960, '#EC4899', 'hibiscus'], [2740, 640, '#A855F7', 'lavender'],
            [620, 1440, '#FFFFFF', 'daisy'], [1040, 1720, '#F43F5E', 'tulip'],
            [2160, 1720, '#FACC15', 'sunflower'], [2740, 1520, '#EC4899', 'hibiscus'],
          ]
        : [
            [100, 325, '#F43F5E', 'tulip'], [255, 385, '#FACC15', 'sunflower'], [430, 395, '#EC4899', 'hibiscus'],
            [580, 385, '#A855F7', 'lavender'], [1030, 385, '#FFFFFF', 'daisy'], [1380, 360, '#A855F7', 'lavender'],
            [1780, 385, '#F59E0B', 'sunflower'], [2160, 385, '#F43F5E', 'tulip'], [140, 1340, '#EC4899', 'hibiscus'],
            [430, 1470, '#FACC15', 'sunflower'], [620, 1320, '#FFFFFF', 'daisy'], [1040, 1240, '#F43F5E', 'tulip'],
            [2740, 1550, '#FACC15', 'sunflower'], [1410, 1855, '#F43F5E', 'tulip'],
          ];
    flowerSpots.forEach(([fx, fy, fcol, fkind]) => {
      if (mapTheme !== 'classic' && !isSafeNatureSpot(fx, fy, 12)) return;
      grp.add(buildFlowerCluster3D(THREE, mats, fx * WORLD_SCALE, fy * WORLD_SCALE, fcol, fkind));
    });

    // Sidewalk & Plaza Park Benches + Street Lamps dynamically matched to each theme's roads
    hRoads.forEach((r) => {
      const x1 = (r.xStart ?? 0) + 120;
      const x2 = (r.xEnd ?? STREET_WORLD.width) - 120;
      const step = Math.max(360, Math.round((x2 - x1) / 5));
      for (let lx = x1; lx <= x2; lx += step) {
        const ly = r.swTop + 14;
        if (isPointInBlockedWater(lx, ly, mapTheme)) continue;
        const wx = lx * WORLD_SCALE;
        const wz = ly * WORLD_SCALE;
        grp.add(buildStreetLamp3D(THREE, mats, wx, wz, lighting.isNight));
        nightLampAnchors.push({ x: wx, y: 4.1, z: wz + 0.65 });
      }
      for (let bx = x1 + 180; bx <= x2 - 180; bx += Math.max(520, step * 1.6)) {
        const by = r.swTop + 18;
        if (isPointInBlockedWater(bx, by, mapTheme)) continue;
        grp.add(buildParkBench3D(THREE, mats, bx * WORLD_SCALE, by * WORLD_SCALE, 0));
      }
    });
    if (terrainCfg.roundabout) {
      const rb = terrainCfg.roundabout;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + 0.25;
        const lx = rb.cx + Math.cos(a) * (rb.outerSwR - 20);
        const ly = rb.cy + Math.sin(a) * (rb.outerSwR - 20);
        grp.add(buildStreetLamp3D(THREE, mats, lx * WORLD_SCALE, ly * WORLD_SCALE, lighting.isNight));
        nightLampAnchors.push({ x: lx * WORLD_SCALE, y: 4.1, z: ly * WORLD_SCALE + 0.65 });
      }
    }

    // Large 3D Leader Board (stars, English Unit, Speaking Level, Badges) positioned via parent layout
    const lbGroup = new THREE.Group();
    lbGroup.position.set(lmLb.x * WORLD_SCALE, 0, lmLb.y * WORLD_SCALE);
    lbGroup.rotation.y = lmLb.rotY || 0;
    const lbBase = makeBox(THREE, 9.0, 0.36, 1.8, mats.get('#94A3B8', { roughness: 0.72 }));
    lbBase.position.y = 0.18;
    const lbWood = mats.get('#7C4D2B', { roughness: 0.64 });
    const lbGold = mats.get('#FACC15', { roughness: 0.3, metalness: 0.45 });
    [-3.8, 3.8].forEach((px) => {
      const post = makeCyl(THREE, 0.22, 0.26, 6.2, 10, lbWood);
      post.position.set(px, 3.1, 0);
      const finial = makeSphere(THREE, 0.3, 10, 8, lbGold);
      finial.position.set(px, 6.35, 0);
      lbGroup.add(post, finial);
    });
    const lbFrame = makeBox(THREE, 8.8, 5.4, 0.32, lbWood);
    lbFrame.position.y = 3.7;
    const lbTrim = makeBox(THREE, 9.0, 5.6, 0.2, lbGold);
    lbTrim.position.y = 3.7;
    const lbScreenMat = new THREE.MeshBasicMaterial({ map: leaderTex });
    const lbScreen = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 4.9), lbScreenMat);
    lbScreen.position.set(0, 3.7, 0.175);
    const lbTrophy = makeCyl(THREE, 0.36, 0.2, 0.55, 10, lbGold);
    lbTrophy.position.set(0, 6.8, 0);
    lbGroup.add(lbBase, lbTrim, lbFrame, lbScreen, lbTrophy);
    grp.add(lbGroup);

    // Twin Monumental Scrolling LED Ad Billboards (editable position & rotation in Parent Map Editor)
    function buildGrandBillboard3D(bx2d, by2d, slot, accentHex, rotY = 0) {
      const adGroup = new THREE.Group();
      const wx = bx2d * WORLD_SCALE;
      const wz = by2d * WORLD_SCALE;
      adGroup.position.set(wx, 0, wz);
      adGroup.rotation.y = rotY || 0;

      const neonCol = /^#[0-9a-fA-F]{6}$/.test(String(accentHex || '').trim()) ? String(accentHex).trim() : '#38BDF8';
      const steelDark = mats.get('#1E293B', { roughness: 0.42, metalness: 0.55 });
      const steelMid = mats.get('#475569', { roughness: 0.38, metalness: 0.6 });
      const plinthMat = mats.get('#94A3B8', { roughness: 0.72 });
      const plinthTopMat = mats.get('#CBD5E1', { roughness: 0.65 });
      const goldTrimMat = mats.get('#FACC15', {
        roughness: 0.25,
        metalness: 0.5,
        emissive: '#F59E0B',
        emissiveIntensity: lighting.isNight ? 1.25 : 0.2,
      });
      const neonRimMat = mats.get(neonCol, {
        roughness: 0.22,
        metalness: 0.35,
        emissive: neonCol,
        emissiveIntensity: lighting.isNight ? 1.75 : 0.32,
      });

      // Stepped stone foundation & side planter hedges
      const pedBase = makeBox(THREE, 15.6, 0.52, 2.5, plinthMat, true, true);
      pedBase.position.y = 0.26;
      const pedStep = makeBox(THREE, 14.4, 0.24, 1.9, plinthTopMat, true, true);
      pedStep.position.y = 0.64;
      adGroup.add(pedBase, pedStep);

      [-6.5, 6.5].forEach((px) => {
        const planter = makeBox(THREE, 2.0, 0.48, 1.4, mats.get('#B45309', { roughness: 0.72 }));
        planter.position.set(px, 0.76, 0.25);
        const shrub = makeBox(THREE, 1.8, 0.45, 1.1, mats.get('#16A34A', { roughness: 0.85 }));
        shrub.position.set(px, 1.12, 0.25);
        adGroup.add(planter, shrub);
        [-0.5, 0, 0.5].forEach((fx, fi) => {
          const bloom = makeSphere(THREE, 0.16, 7, 6, mats.get(fi % 2 === 0 ? '#F43F5E' : '#FACC15', { roughness: 0.6 }));
          bloom.position.set(px + fx, 1.38, 0.28);
          adGroup.add(bloom);
        });
      });

      // Heavy steel support pylons + cross truss
      [-4.9, 4.9].forEach((px) => {
        const footing = makeBox(THREE, 1.35, 0.65, 1.35, steelMid);
        footing.position.set(px, 1.05, 0);
        const col = makeCyl(THREE, 0.34, 0.42, 10.6, 10, steelDark);
        col.position.set(px, 6.2, 0);
        const collar = makeCyl(THREE, 0.46, 0.46, 0.35, 10, goldTrimMat);
        collar.position.set(px, 6.3, 0);
        adGroup.add(footing, col, collar);
      });

      // Structural cross-girder & X-brace between pylons
      const midGirder = makeBox(THREE, 10.2, 0.38, 0.42, steelMid);
      midGirder.position.set(0, 3.6, 0);
      adGroup.add(midGirder);
      [-1, 1].forEach((side) => {
        const brace = makeBox(THREE, 10.4, 0.2, 0.22, steelMid);
        brace.position.set(0, 5.0, 0);
        brace.rotation.z = side * 0.26;
        adGroup.add(brace);
      });

      // Maintenance catwalk + safety railing below screen
      const catwalk = makeBox(THREE, 15.2, 0.2, 1.15, steelMid);
      catwalk.position.set(0, 6.45, 0.58);
      const railBar = makeBox(THREE, 15.2, 0.08, 0.08, goldTrimMat);
      railBar.position.set(0, 7.1, 1.1);
      adGroup.add(catwalk, railBar);
      for (let rx = -7.2; rx <= 7.2; rx += 1.8) {
        const post = makeBox(THREE, 0.08, 0.65, 0.08, steelMid);
        post.position.set(rx, 6.78, 1.1);
        adGroup.add(post);
      }

      // Giant double-framed LED screen cabinet
      const housing = makeBox(THREE, 15.4, 4.55, 0.72, mats.get('#0F172A', { roughness: 0.35, metalness: 0.3 }));
      housing.position.set(0, 9.0, 0.12);
      const neonOuter = makeBox(THREE, 15.9, 5.0, 0.44, neonRimMat);
      neonOuter.position.set(0, 9.0, 0.06);
      const innerGold = makeBox(THREE, 15.1, 4.25, 0.58, goldTrimMat);
      innerGold.position.set(0, 9.0, 0.2);
      const screenMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(14.7, 3.85),
        new THREE.MeshBasicMaterial({ map: slot.tex })
      );
      screenMesh.position.set(0, 9.0, 0.505);
      adGroup.add(neonOuter, housing, innerGold, screenMesh);

      // Architectural top crown header sign + corner glowing star beacons
      const crownFrame = makeBox(THREE, 8.8, 1.38, 0.48, goldTrimMat);
      crownFrame.position.set(0, 12.05, 0.18);
      const crownBacking = makeBox(THREE, 8.4, 1.18, 0.52, mats.get('#1E1B4B', { roughness: 0.4 }));
      crownBacking.position.set(0, 12.05, 0.2);
      const crownPlate = new THREE.Mesh(
        new THREE.PlaneGeometry(8.1, 1.06),
        new THREE.MeshBasicMaterial({ map: slot.headerTex })
      );
      crownPlate.position.set(0, 12.05, 0.475);
      adGroup.add(crownFrame, crownBacking, crownPlate);

      [-7.7, 7.7].forEach((bx, bi) => {
        const pole = makeCyl(THREE, 0.12, 0.14, 1.0, 8, steelMid);
        pole.position.set(bx, 11.75, 0.18);
        const beaconMat = mats.get(bi === 0 ? '#FACC15' : neonCol, {
          emissive: bi === 0 ? '#F59E0B' : neonCol,
          emissiveIntensity: lighting.isNight ? 2.4 : 0.55,
        });
        const orb = makeSphere(THREE, 0.32, 10, 8, beaconMat, false, false);
        orb.position.set(bx, 12.35, 0.18);
        if (bi === 0) adGroup.userData.beacon = orb;
        adGroup.add(pole, orb);
      });

      // 3 Overhead Gooseneck Floodlights
      const lampBulbMat = mats.get('#FEF9C3', {
        emissive: '#FDE047',
        emissiveIntensity: lighting.isNight ? 2.4 : 0.25,
      });
      [-4.8, 0, 4.8].forEach((lx) => {
        const arm = makeBox(THREE, 0.12, 0.12, 1.15, steelDark);
        arm.position.set(lx, 11.45, 0.85);
        const hood = makeCyl(THREE, 0.16, 0.34, 0.36, 8, steelMid);
        hood.rotation.x = 0.5;
        hood.position.set(lx, 11.35, 1.38);
        const bulb = makeSphere(THREE, 0.14, 8, 6, lampBulbMat, false, false);
        bulb.position.set(lx, 11.24, 1.42);
        adGroup.add(arm, hood, bulb);
      });

      if (lighting.isNight) {
        const nightWash = new THREE.Mesh(
          new THREE.PlaneGeometry(17.5, 6.2),
          new THREE.MeshBasicMaterial({
            color: neonCol,
            transparent: true,
            opacity: 0.14,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
          })
        );
        nightWash.rotation.x = -Math.PI / 2;
        nightWash.position.set(0, 0.09, 2.2);
        adGroup.add(nightWash);
      }

      grp.add(adGroup);
      animatedProps.push(adGroup);
      nightBuildingAnchors.push({
        x: wx + Math.sin(rotY) * 3.2,
        y: 8.2,
        z: wz + Math.cos(rotY) * 3.2,
        color: neonCol,
        intensity: 18,
      });
    }

    const bb1Accent = state.billboards?.board1?.borderColor || FALLBACK_BOARD_1.borderColor;
    const bb2Accent = state.billboards?.board2?.borderColor || FALLBACK_BOARD_2.borderColor;
    buildGrandBillboard3D(lmBb1.x, lmBb1.y, ledBoards[0], bb1Accent, lmBb1.rotY || 0);
    buildGrandBillboard3D(lmBb2.x, lmBb2.y, ledBoards[1], bb2Accent, lmBb2.rotY || 0);

    return grp;
  }

  // Camera state (Orthographic 45° default or persisted Perspective XCity view)
  const initialPitch = savedCameraMode === 'perspective' ? 0.5 : Math.PI / 4;
  const camState = {
    mode: savedCameraMode,
    targetX: 43,
    targetY: 0.08,
    targetZ: 21,
    panX: 0,
    panZ: 0,
    yaw: Math.PI / 4, // 45° azimuth
    targetYaw: Math.PI / 4,
    pitch: initialPitch,
    targetPitch: initialPitch,
    zoom: 1.0,
    targetZoom: 1.0,
    flyChaseYaw: 0,
  };

  function getActiveCamera() {
    return camState.mode === 'perspective' ? perspCamera : orthoCamera;
  }

  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndcVec = new THREE.Vector2();
  const hitVec = new THREE.Vector3();
  const projVec = new THREE.Vector3();
  const _surfTmp = {
    onBridge: false,
    bridgeId: null,
    style: null,
    orientation: null,
    u: 0,
    deckTopY: 0.08,
    baseSurfaceY: 0.08,
    dhdx: 0,
    dhdz: 0,
  };
  const _surfPetTmp = {
    onBridge: false,
    bridgeId: null,
    style: null,
    orientation: null,
    u: 0,
    deckTopY: 0.08,
    baseSurfaceY: 0.08,
    dhdx: 0,
    dhdz: 0,
  };
  const _planeNormalLocal = new THREE.Vector3(0, 0, 1);
  const _surfNormalTmp = new THREE.Vector3();
  function alignGroundPlaneToSurface(planeMesh, surf, baseY = 0.04) {
    if (!planeMesh) return;
    if (!surf || (Math.abs(surf.dhdx) < 1e-4 && Math.abs(surf.dhdz) < 1e-4)) {
      planeMesh.rotation.set(-Math.PI / 2, 0, 0);
      planeMesh.position.y = baseY;
      return;
    }
    _surfNormalTmp.set(-surf.dhdx, 1, -surf.dhdz).normalize();
    planeMesh.quaternion.setFromUnitVectors(_planeNormalLocal, _surfNormalTmp);
    planeMesh.position.y = baseY + 0.015;
  }

  function raycastGround(clientX, clientY) {
    const rect = canvasEl.getBoundingClientRect();
    ndcVec.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndcVec.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndcVec, getActiveCamera());
    const hit = raycaster.ray.intersectPlane(groundPlane, hitVec);
    if (!hit) return null;
    return { x2d: hit.x / WORLD_SCALE, y2d: hit.z / WORLD_SCALE };
  }

  function resize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const asp = w / h;
    orthoCamera.left = -baseHalfH * asp;
    orthoCamera.right = baseHalfH * asp;
    orthoCamera.top = baseHalfH;
    orthoCamera.bottom = -baseHalfH;
    orthoCamera.updateProjectionMatrix();
    perspCamera.aspect = asp;
    perspCamera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.25));
  }

  function updateAtmosphere(lighting, weather, sceneName, nowMs = 0) {
    const wCond = weather?.condition || 'clear';
    let topCol = '#0284C7';
    let horizonCol = PASTEL_PALETTE.skyDay;
    let bottomCol = '#4FA92B';
    let sunCol = '#FFF3D6';
    let sunInt = 1.34;
    let hemiSkyCol = '#CFEFFF';
    let hemiGroundCol = '#5A9E3C';
    let hemiInt = 0.58;
    let rimCol = '#93C5FD';
    let rimInt = 0.26;
    let envInt = 0.85;
    let exposure = 0.94;
    let nightFactor = 0.0;
    let sunsetGlow = 0.0;

    if (sceneName !== 'neighborhood') {
      topCol = '#0F172A';
      horizonCol = lighting.isNight ? '#0B1324' : '#172338';
      bottomCol = '#080F1E';
      if (lighting.isNight) {
        sunCol = '#93C5FD';
        sunInt = 0.58;
        hemiSkyCol = '#334155';
        hemiGroundCol = '#0F172A';
        hemiInt = 0.34;
        rimCol = '#60A5FA';
        rimInt = 0.16;
        envInt = 0.24;
        exposure = 0.86;
      } else {
        sunInt = 1.28;
        hemiInt = 0.56;
        envInt = 0.78;
        exposure = 0.92;
      }
    } else if (lighting.phase === 'night') {
      topCol = '#020510';
      horizonCol = PASTEL_PALETTE.skyNight;
      bottomCol = '#040814';
      sunCol = '#5B8DEF';
      sunInt = 0.2;
      hemiSkyCol = '#0F1D40';
      hemiGroundCol = '#040814';
      hemiInt = 0.14;
      rimCol = '#60A5FA';
      rimInt = 0.16;
      envInt = 0.035;
      exposure = 0.78;
      nightFactor = 1.0;
    } else if (lighting.phase === 'dawn') {
      topCol = '#1D4ED8';
      horizonCol = PASTEL_PALETTE.skyDawn;
      bottomCol = '#4D7C0F';
      sunCol = '#FDBA74';
      sunInt = 1.05;
      hemiSkyCol = '#FDE68A';
      hemiGroundCol = '#4D7C0F';
      hemiInt = 0.48;
      envInt = 0.44;
      exposure = 0.9;
      sunsetGlow = 0.78;
      nightFactor = 0.12;
    } else if (lighting.phase === 'sunset') {
      topCol = '#1E1B4B';
      horizonCol = PASTEL_PALETTE.skySunset;
      bottomCol = '#1E293B';
      sunCol = '#FB923C';
      sunInt = 0.62;
      hemiSkyCol = '#FDBA74';
      hemiGroundCol = '#0F172A';
      hemiInt = 0.28;
      rimCol = '#F472B6';
      rimInt = 0.22;
      envInt = 0.22;
      exposure = 0.84;
      sunsetGlow = 0.95;
      nightFactor = 0.48;
    } else if (wCond === 'rain' || wCond === 'thunder') {
      topCol = '#475569';
      horizonCol = PASTEL_PALETTE.skyRain;
      bottomCol = '#334155';
      sunInt = 0.85;
      hemiInt = 0.54;
      envInt = 0.55;
      exposure = 0.9;
    }

    const isPersp = camState.mode === 'perspective';
    skyDome.mesh.visible = sceneName === 'neighborhood';
    skyDome.uniforms.uTopColor.value.set(topCol);
    skyDome.uniforms.uHorizonColor.value.set(horizonCol);
    skyDome.uniforms.uBottomColor.value.set(bottomCol);
    skyDome.uniforms.uSunColor.value.set(lighting.phase === 'night' ? '#E0F2FE' : sunCol);
    skyDome.uniforms.uSunsetGlow.value = sunsetGlow;
    skyDome.uniforms.uNightFactor.value = nightFactor;
    skyDome.uniforms.uTime.value = nowMs * 0.001;

    scene.background.set(horizonCol);
    scene.fog.color.set(horizonCol);
    scene.fog.near = wCond === 'fog' ? (isPersp ? 42 : 35) : (isPersp ? 135 : 95);
    scene.fog.far = wCond === 'fog' ? (isPersp ? 135 : 110) : (isPersp ? 310 : 225);
    if (scene.environment) scene.environmentIntensity = envInt;
    renderer.toneMappingExposure = exposure;
    sunLight.color.set(sunCol);
    sunLight.intensity = sunInt;
    hemiLight.color.set(hemiSkyCol);
    hemiLight.groundColor.set(hemiGroundCol);
    hemiLight.intensity = hemiInt;
    rimLight.color.set(rimCol);
    rimLight.intensity = rimInt;

    if (sceneName === 'neighborhood') {
      if (wCond === 'rain' || wCond === 'thunder' || wCond === 'snow') rebuildWeatherParticles(wCond);
      else if (lighting.phase === 'night') rebuildWeatherParticles('fireflies');
      else rebuildWeatherParticles('clear');
    } else {
      rebuildWeatherParticles('clear');
    }
  }

  function renderFrame(params) {
    const {
      deltaSec,
      nowMs,
      state,
      me,
      lighting,
      weather,
      locations,
      streetCars,
      arcadeRoom,
      arcadeCatalog,
      soccerRoom,
      houseRooms,
      wardrobeOpenedRoomId,
      roomDecorSlots,
      findAnyCatalogItem,
      memberMovingMap,
      foreignNpcs,
      helperRobots,
      kidsLeaderboard,
      leaderboardPages = [],
      visitingSlug = null,
      remoteActors = [],
      deployedVehicle = null,
      deployedVehicles = null,
      chargingVehicles = [],
      drivingViewMode = 'third_person',
      drivingTelemetry = null,
      tapTarget,
      getPetForMember,
      getPetSpecies,
      getPetResolvedColors,
      labelLayerEl,
    } = params;

    const brandName = (state.familyName || 'B2KS').trim() || 'B2KS';
    updateAtmosphere(lighting, weather, me.scene, nowMs);
    updateLeaderBoardTexture(kidsLeaderboard, brandName, leaderboardPages, nowMs);
    const b1Cfg = state.billboards?.board1 || (state.billboardText ? { ...FALLBACK_BOARD_1, text: state.billboardText } : FALLBACK_BOARD_1);
    const b2Cfg = state.billboards?.board2 || FALLBACK_BOARD_2;
    updateLedBoardSlot(ledBoards[0], b1Cfg, FALLBACK_BOARD_1, brandName, Boolean(lighting.isNight));
    updateLedBoardSlot(ledBoards[1], b2Cfg, FALLBACK_BOARD_2, brandName, Boolean(lighting.isNight));
    updateFleaMarketLedSlot(state.fleaMarketListings, brandName, Boolean(lighting.isNight));
    ledBoards[0].tex.offset.x = (ledBoards[0].tex.offset.x + deltaSec * 0.14 * ledBoards[0].scrollSpeed) % 1;
    ledBoards[1].tex.offset.x = (ledBoards[1].tex.offset.x + deltaSec * 0.14 * ledBoards[1].scrollSpeed) % 1;
    fleaLedSlot.tex.offset.x = (fleaLedSlot.tex.offset.x + deltaSec * 0.16 * fleaLedSlot.scrollSpeed) % 1;

    // 1. Rebuild static world only when scene / building layouts / night state / rooms change
    const locSig = locations.map((l) => `${l.id}:${l.x}:${l.y}:${l.shape}:${Math.round((l.rotY || 0) * 1000)}`).join('|');
    const lmSig = resolveEditableLandmarks(state).map((lm) => `${lm.id}:${lm.x}:${lm.y}:${Math.round((lm.rotY || 0) * 1000)}`).join('|');
    const decorSig = Array.isArray(state.decorativeBuildings)
      ? state.decorativeBuildings.map((d) => `${d.id}:${d.variant}:${d.paletteId}:${d.x}:${d.y}:${d.rotY || 0}:${d.floors || 1}`).join('|')
      : 'auto';
    const roomSig =
      me.scene === 'house'
        ? houseRooms.map((r) => `${r.id}:${r.isUnlocked}:${r.isDisabled}:${r.wall}`).join('|') +
          `|${wardrobeOpenedRoomId}|` +
          state.members
            .map((m) => `${m.roomWall || ''}:${JSON.stringify(m.roomSlots || {})}:${(m.roomDecor || []).map((d) => `${d.id}@${d.x},${d.y}`).join(',')}`)
            .join(';')
        : me.scene === 'private_room'
          ? `${me.privateRoomId}|${wardrobeOpenedRoomId}|` +
            JSON.stringify(state.members.find((m) => m.id === (houseRooms.find((r) => r.id === me.privateRoomId)?.ownerIds?.[0]))?.roomSlots || {}) +
            '|' +
            (state.members.find((m) => m.id === (houseRooms.find((r) => r.id === me.privateRoomId)?.ownerIds?.[0]))?.roomWall || '')
          : `${visitingSlug || ''}|${locSig}|${lmSig}|${normalizeMapTerrainTheme(state.mapTheme)}|${decorSig}|${state.decorativeBuildingsUpdatedAt || 0}|${state.house?.plotIndex}|${state.house?.style}|${state.familyName}|${weather?.condition}|${arcadeRoom?.status}|${soccerRoom?.status}|${b1Cfg?.borderColor || ''}|${b2Cfg?.borderColor || ''}`;
    const worldSig = `${me.scene}|${lighting.phase}|${roomSig}`;

    worldRebuiltThisFrame = false;
    if (worldSig !== lastWorldSignature) {
      lastWorldSignature = worldSig;
      worldRebuiltThisFrame = true;
      clearGroupChildren(worldGroup);
      if (me.scene === 'neighborhood') {
        worldGroup.add(buildNeighborhoodGroup(state, lighting, weather, locations, arcadeRoom, arcadeCatalog, soccerRoom));
      } else if (me.scene === 'house') {
        animatedProps.length = 0;
        labelTargets.length = 0;
        worldGroup.add(
          buildHouseInterior3D(THREE, mats, textures, houseRooms, state, wardrobeOpenedRoomId, lighting.isNight, findAnyCatalogItem, roomDecorSlots)
        );
        houseRooms.forEach((r) => {
          const isBedroomOrClosed = r.isDisabled || r.id === 'f2_parents' || (!r.id.startsWith('f1_') && !r.id.startsWith('f2_'));
          labelTargets.push({
            x: (r.x + r.w / 2) * WORLD_SCALE,
            y: isBedroomOrClosed ? 3.85 : 3.6,
            z: (isBedroomOrClosed ? r.y + r.h * 0.48 : r.y + 24) * WORLD_SCALE,
            text: r.name + (r.isDisabled ? ' 🚫' : r.ownerIds?.length ? (r.isUnlocked ? ' 🔓' : ' 🔒') : ''),
            kind: 'building',
          });
        });
      } else {
        animatedProps.length = 0;
        labelTargets.length = 0;
        const room = houseRooms.find((r) => r.id === (me.privateRoomId || '')) || null;
        const ownerMember = (room && room.ownerIds && state.members.find((m) => m.id === room.ownerIds[0])) || null;
        worldGroup.add(
          buildPrivateRoom3D(THREE, mats, textures, room, houseRooms, ownerMember, wardrobeOpenedRoomId, lighting.isNight, roomDecorSlots, findAnyCatalogItem)
        );
        const exitX = room?.doorSide === 'right' ? 742 : 18;
        labelTargets.push({ x: 68 * WORLD_SCALE, y: 2.2, z: 68 * WORLD_SCALE, text: '🛏️ Giường ngủ', kind: 'building' });
        labelTargets.push({ x: 706 * WORLD_SCALE, y: 4.5, z: 46 * WORLD_SCALE, text: '🧥 Tủ quần áo', kind: 'building' });
        labelTargets.push({ x: exitX * WORLD_SCALE, y: 2.2, z: 310 * WORLD_SCALE, text: '🚪 Ra hành lang', kind: 'building' });
      }
    }

    // 2. Animate world props (trees, portal, fountain spray, soccer ball, barber pole)
    animatedProps.forEach((obj) => {
      if (obj.userData.canopy) {
        obj.userData.canopy.rotation.z = Math.sin(nowMs * 0.0016 + (obj.userData.swayPhase || 0)) * 0.04;
      }
      if (obj.userData.portalRing) {
        obj.userData.portalRing.rotation.z = nowMs * 0.0018;
      }
      if (obj.userData.floatingEgg) {
        obj.userData.floatingEgg.position.y = 5.85 + Math.sin(nowMs * 0.003) * 0.18;
        obj.userData.floatingEgg.rotation.y = nowMs * 0.0012;
      }
      if (obj.userData.floatingCrystal) {
        obj.userData.floatingCrystal.position.y = 6.45 + Math.sin(nowMs * 0.0028) * 0.22;
        obj.userData.floatingCrystal.rotation.y = nowMs * 0.0018;
      }
      if (obj.userData.beacon) {
        obj.userData.beacon.scale.setScalar(1 + Math.sin(nowMs * 0.006) * 0.18);
      }
      if (obj.userData.barberPole) {
        obj.userData.barberPole.rotation.y = nowMs * 0.005;
      }
      if (obj.userData.garageWheel) {
        obj.userData.garageWheel.rotation.y = nowMs * 0.0022;
      }
      if (obj.userData.waterSpray) {
        obj.userData.waterSpray.position.y = 5.45 + Math.sin(nowMs * 0.008) * 0.24;
        obj.userData.waterSpray.scale.setScalar(0.92 + Math.sin(nowMs * 0.01) * 0.16);
      }
      if (obj.userData.waterDroplets) {
        obj.userData.waterDroplets.forEach((drop) => {
          const ud = drop.userData;
          const cyc = ((nowMs * 0.0014 + ud.phase) % 1 + 1) % 1;
          drop.position.set(
            Math.cos(ud.ang) * (ud.radius + cyc * 1.15),
            0.85 + Math.sin(cyc * Math.PI) * 3.1,
            Math.sin(ud.ang) * (ud.radius + cyc * 1.15)
          );
          drop.scale.setScalar(0.65 + (1 - Math.abs(cyc - 0.5) * 2) * 0.55);
        });
      }
      if (obj.userData.waterRipples) {
        obj.userData.waterRipples.forEach((ring) => {
          const s = 0.88 + (((nowMs * 0.0008 + ring.userData.phase) % 1) * 0.35);
          ring.scale.setScalar(s);
        });
      }
      if (obj.userData.butterflies) {
        obj.userData.butterflies.forEach((bf) => {
          const ud = bf.userData;
          const t = nowMs * 0.0016 + ud.angle;
          bf.position.set(Math.cos(t) * ud.radius, ud.baseY + Math.sin(t * 2.4) * 0.32, Math.sin(t) * ud.radius);
          bf.rotation.y = -t;
          if (bf.children[0] && bf.children[1]) {
            const fl = Math.sin(nowMs * 0.022 + ud.angle) * 0.65;
            bf.children[0].rotation.z = fl;
            bf.children[1].rotation.z = -fl;
          }
        });
      }
      if (obj.userData.soccerBall) {
        obj.userData.soccerBall.position.x = Math.sin(nowMs * 0.0025) * 1.6;
        obj.userData.soccerBall.position.y = 0.45 + Math.abs(Math.sin(nowMs * 0.005)) * 0.25;
      }
      if (obj.userData.yachtFloat) {
        obj.position.y = (obj.userData.yachtBaseY || 0.22) + Math.sin(nowMs * 0.002) * 0.045;
        obj.rotation.x = Math.sin(nowMs * 0.0017) * 0.015;
      }
      if (Array.isArray(obj.userData.yachtGlowMeshes)) {
        obj.userData.yachtGlowMeshes.forEach((yg) => {
          yg.mesh.scale.setScalar(yg.baseScale + Math.sin(nowMs * yg.speed) * yg.amp);
        });
      }
      if (Array.isArray(obj.userData.bridgeTwinkle)) {
        obj.userData.bridgeTwinkle.forEach((tw) => {
          tw.mat.emissiveIntensity = 1.0 + 1.55 * (0.5 + 0.5 * Math.sin(nowMs * 0.0052 + tw.phase));
        });
      }
      if (Array.isArray(obj.userData.decorTwinkles)) {
        obj.userData.decorTwinkles.forEach((tw) => {
          const wave = 0.5 + 0.5 * Math.sin(nowMs * tw.speed + tw.phase);
          tw.mat.emissiveIntensity = tw.minIntensity + (tw.maxIntensity - tw.minIntensity) * wave;
        });
      }
      if (Array.isArray(obj.userData.decorPulses)) {
        obj.userData.decorPulses.forEach((dp) => {
          dp.mesh.scale.setScalar(dp.baseScale + Math.sin(nowMs * dp.speed + dp.phase) * dp.amp);
          if (dp.spinY) dp.mesh.rotation.y = nowMs * dp.spinY;
        });
      }
    });

    // 3. Update & render 3D Vehicles + Pedestrians in neighborhood
    const activeMapTheme = normalizeMapTerrainTheme(state.mapTheme);
    const inNeighborhood = me.scene === 'neighborhood';
    vehiclesGroup.visible = inNeighborhood;
    pedestriansGroup.visible = inNeighborhood;
    if (inNeighborhood) {
      if (currentPedestrianTheme !== activeMapTheme) {
        rebuildPedestriansForTheme(activeMapTheme);
        vehicleMeshes.forEach((vm) => vehiclesGroup.remove(vm));
        vehicleMeshes.clear();
      }
      if (lastVehicleNightState !== Boolean(lighting.isNight)) {
        lastVehicleNightState = Boolean(lighting.isNight);
        vehicleMeshes.forEach((vm) => vehiclesGroup.remove(vm));
        vehicleMeshes.clear();
      }
      if (vehicleMeshes.size > streetCars.length) {
        vehicleMeshes.forEach((vm) => vehiclesGroup.remove(vm));
        vehicleMeshes.clear();
      }
      streetCars.forEach((car, idx) => {
        let yaw = 0;
        const activeTerrain = getTerrainLayoutConfig(activeMapTheme);
        if (car.axis === 'orbit') {
          const ang = (car.angle || 0) + (car.angularSpeed ?? -0.52) * deltaSec;
          car.angle = ang;
          const r = car.radius || 315;
          const cx = car.cx ?? 1950;
          const cy = car.cy ?? 1445;
          car.x = cx + Math.cos(ang) * r;
          car.y = cy + Math.sin(ang) * r;
          const sign = (car.angularSpeed ?? -0.52) >= 0 ? 1 : -1;
          const vx = -Math.sin(ang) * sign;
          const vz = Math.cos(ang) * sign;
          yaw = Math.atan2(-vz, vx);
        } else if (car.axis === 'h') {
          car.x += car.speed;
          if (typeof car.minBound === 'number' && typeof car.maxBound === 'number') {
            if (car.x > car.maxBound) {
              car.x = car.maxBound;
              car.speed = -Math.abs(car.speed);
              car.dir = -1;
              const hr = activeTerrain.hRoads.find((r) => car.y >= r.roadTop && car.y <= r.roadTop + r.roadH);
              if (hr) {
                const centerY = hr.roadTop + hr.roadH * 0.5;
                if (car.y > centerY) car.y = 2 * centerY - car.y;
              }
            } else if (car.x < car.minBound) {
              car.x = car.minBound;
              car.speed = Math.abs(car.speed);
              car.dir = 1;
              const hr = activeTerrain.hRoads.find((r) => car.y >= r.roadTop && car.y <= r.roadTop + r.roadH);
              if (hr) {
                const centerY = hr.roadTop + hr.roadH * 0.5;
                if (car.y < centerY) car.y = 2 * centerY - car.y;
              }
            }
          } else {
            if (car.x > STREET_WORLD.width + 110) car.x = -110;
            if (car.x < -110) car.x = STREET_WORLD.width + 110;
          }
          yaw = car.dir > 0 ? 0 : Math.PI;
        } else {
          car.y += car.speed;
          if (typeof car.minBound === 'number' && typeof car.maxBound === 'number') {
            if (car.y > car.maxBound) {
              car.y = car.maxBound;
              car.speed = -Math.abs(car.speed);
              car.dir = -1;
              const vr = activeTerrain.vRoads.find((r) => car.x >= r.roadLeft && car.x <= r.roadLeft + r.roadW);
              if (vr) {
                const centerX = vr.roadLeft + vr.roadW * 0.5;
                if (car.x < centerX) car.x = 2 * centerX - car.x;
              }
            } else if (car.y < car.minBound) {
              car.y = car.minBound;
              car.speed = Math.abs(car.speed);
              car.dir = 1;
              const vr = activeTerrain.vRoads.find((r) => car.x >= r.roadLeft && car.x <= r.roadLeft + r.roadW);
              if (vr) {
                const centerX = vr.roadLeft + vr.roadW * 0.5;
                if (car.x > centerX) car.x = 2 * centerX - car.x;
              }
            }
          } else {
            if (car.y > STREET_WORLD.height + 110) car.y = 220;
            if (car.y < 220) car.y = STREET_WORLD.height + 110;
          }
          yaw = car.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
        }
        const key = `car_${idx}`;
        let mesh = vehicleMeshes.get(key);
        if (!mesh) {
          mesh = buildVehicle3D(THREE, mats, car, Boolean(lighting.isNight));
          vehicleMeshes.set(key, mesh);
          vehiclesGroup.add(mesh);
        }
        const carSurf = getNeighborhoodSurfaceAt(car.x, car.y, activeMapTheme, _surfTmp);
        mesh.position.set(car.x * WORLD_SCALE, carSurf.baseSurfaceY, car.y * WORLD_SCALE);
        mesh.rotation.order = 'YXZ';
        mesh.rotation.y = yaw;
        mesh.rotation.z = Math.atan(Math.cos(yaw) * carSurf.dhdx - Math.sin(yaw) * carSurf.dhdz);
        mesh.rotation.x = 0;
      });

      // Update Sidewalk Pedestrians
      pedestrianEntries.forEach(({ mesh, route, phaseOffset }) => {
        if (route.axis === 'h') {
          route.x += route.dir * route.speed * deltaSec;
          if (route.x > route.max) {
            route.x = route.max;
            route.dir = -1;
          } else if (route.x < route.min) {
            route.x = route.min;
            route.dir = 1;
          }
          mesh.userData.targetYaw = route.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          route.y += route.dir * route.speed * deltaSec;
          if (route.y > route.max) {
            route.y = route.max;
            route.dir = -1;
          } else if (route.y < route.min) {
            route.y = route.min;
            route.dir = 1;
          }
          mesh.userData.targetYaw = route.dir > 0 ? 0 : Math.PI;
        }
        const pedSurf = getNeighborhoodSurfaceAt(route.x, route.y, activeMapTheme, _surfTmp);
        mesh.position.set(route.x * WORLD_SCALE, pedSurf.baseSurfaceY, route.y * WORLD_SCALE);
        const ud = mesh.userData;
        if (ud.contactShadow) alignGroundPlaneToSurface(ud.contactShadow, pedSurf, 0.04);
        let diff = ud.targetYaw - ud.currentYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ud.currentYaw += diff * Math.min(1, deltaSec * 10);
        ud.bodyRoot.rotation.y = ud.currentYaw;
        const walkPhase = nowMs * 0.011 + phaseOffset;
        const swing = Math.sin(walkPhase) * 0.55;
        ud.leftLegPivot.rotation.x = swing;
        ud.rightLegPivot.rotation.x = -swing;
        ud.leftArmPivot.rotation.x = -swing * 0.78;
        ud.rightArmPivot.rotation.x = swing * 0.78;
        ud.upperGroup.position.y = 0.48 + Math.abs(Math.sin(walkPhase)) * 0.07;
      });
    }

    // 4. Sync 3D Chibi Characters & Companion Pets
    const visibleMembers = visitingSlug
      ? state.members.filter((m) => m.id === me.id)
      : state.members.filter((m) => {
          if (m.scene !== me.scene) return false;
          if (me.scene === 'private_room') {
            return (m.privateRoomId || null) === (me.privateRoomId || null);
          }
          return true;
        });
    const visibleIds = new Set(visibleMembers.map((m) => m.id));

    memberMeshes.forEach((entry, id) => {
      if (!visibleIds.has(id)) {
        actorsGroup.remove(entry.mesh);
        memberMeshes.delete(id);
      }
    });
    petMeshes.forEach((entry, id) => {
      if (!visibleIds.has(id)) {
        actorsGroup.remove(entry.mesh);
        petMeshes.delete(id);
      }
    });

    const dynamicLabels = [];

    visibleMembers.forEach((m) => {
      const appearanceSig = `${m.role}|${m.hairStyle}|${m.hairColor}|${m.skinTone || ''}|${m.eyeStyle || ''}|${m.eyeColor || ''}|${m.mouthStyle || ''}|${m.cheekStyle || ''}|${m.faceAccessory || ''}|${m.shirtColor}|${m.shirtPattern}|${m.pantsColor}|${m.pantsStyle}|${m.outfit}|${m.id === me.id}`;
      let entry = memberMeshes.get(m.id);
      if (!entry || entry.sig !== appearanceSig) {
        if (entry) actorsGroup.remove(entry.mesh);
        const charMesh = buildChibiCharacter3D(THREE, mats, textures.shadowTex, m, m.id === me.id);
        charMesh.position.set(m.x * WORLD_SCALE, 0.1, m.y * WORLD_SCALE);
        actorsGroup.add(charMesh);
        entry = { mesh: charMesh, sig: appearanceSig, prevX: m.x, prevY: m.y };
        memberMeshes.set(m.id, entry);
      }

      const targetX = m.x * WORLD_SCALE;
      const targetZ = m.y * WORLD_SCALE;
      const moveDX = m.x - entry.prevX;
      const moveDY = m.y - entry.prevY;
      entry.prevX = m.x;
      entry.prevY = m.y;

      const isLocalDriver = m.id === me.id && me.scene === 'neighborhood' && Boolean(m.isDrivingVehicle);
      const isDrivingNow = me.scene === 'neighborhood' && Boolean(m.isDrivingVehicle && getActiveMemberVehicle(m));
      const activeVehObj = isDrivingNow ? getActiveMemberVehicle(m) : null;
      const isFlyingNow = Boolean(activeVehObj && isFlyingVehicle(activeVehObj));
      const flyAlt = isLocalDriver && typeof drivingTelemetry?.altitude === 'number' ? drivingTelemetry.altitude : (m.altitude || 0);

      // Smoothly position & rotate Chibi to face movement direction!
      entry.mesh.position.x = THREE.MathUtils.damp(entry.mesh.position.x, targetX, 20, deltaSec);
      entry.mesh.position.z = THREE.MathUtils.damp(entry.mesh.position.z, targetZ, 20, deltaSec);
      const mSurf = inNeighborhood
        ? getNeighborhoodSurfaceAt(entry.mesh.position.x / WORLD_SCALE, entry.mesh.position.z / WORLD_SCALE, activeMapTheme, _surfTmp)
        : null;
      const surfaceGroundY = inNeighborhood && mSurf ? mSurf.baseSurfaceY : 0.1;
      if (isFlyingNow) {
        const flyTargetY = Math.max(surfaceGroundY, 0.175 + Math.max(0, flyAlt));
        entry.mesh.position.y = THREE.MathUtils.damp(entry.mesh.position.y, flyTargetY, 14, deltaSec);
      } else if (entry.mesh.position.y > surfaceGroundY + 0.14) {
        entry.mesh.position.y = THREE.MathUtils.damp(entry.mesh.position.y, surfaceGroundY, 18, deltaSec);
      } else {
        entry.mesh.position.y = surfaceGroundY;
      }

      const ud = entry.mesh.userData;
      const isMoving = Boolean(memberMovingMap.get(m.id));
      if (isLocalDriver && typeof drivingTelemetry?.headingYaw === 'number') {
        ud.targetYaw = drivingTelemetry.headingYaw;
      } else if (Math.hypot(moveDX, moveDY) > 0.05) {
        ud.targetYaw = Math.atan2(moveDX, moveDY);
      } else {
        if (m.dir === 'left') ud.targetYaw = -Math.PI / 2;
        else if (m.dir === 'right') ud.targetYaw = Math.PI / 2;
        else if (m.dir === 'up') ud.targetYaw = Math.PI;
        else ud.targetYaw = 0;
      }

      // Shortest-angle yaw damping
      let diff = ud.targetYaw - ud.currentYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ud.currentYaw += diff * Math.min(1, deltaSec * (isLocalDriver ? 20 : 14));
      ud.bodyRoot.rotation.y = ud.currentYaw;

      const isFirstPersonDriver = isLocalDriver && isDrivingNow && drivingViewMode === 'first_person';
      const steerNorm = isLocalDriver && isDrivingNow ? (drivingTelemetry?.steer || 0) : 0;
      const groundSlopePitch =
        isDrivingNow && !isFlyingNow && mSurf
          ? -Math.atan(Math.sin(ud.currentYaw) * mSurf.dhdx + Math.cos(ud.currentYaw) * mSurf.dhdz)
          : 0;
      const pitchNorm = isFlyingNow
        ? (isLocalDriver && typeof drivingTelemetry?.pitch === 'number' ? drivingTelemetry.pitch : 0)
        : groundSlopePitch;
      const rollNorm = isFlyingNow && isLocalDriver && isDrivingNow ? (drivingTelemetry?.roll || 0) : 0;
      const labelExtraY = syncActorVehicle3D(
        THREE,
        mats,
        textures.shadowTex,
        entry,
        m,
        me.scene === 'neighborhood',
        lighting.isNight,
        isMoving,
        nowMs,
        deltaSec,
        steerNorm,
        isFirstPersonDriver,
        Math.max(0, entry.mesh.position.y - surfaceGroundY),
        pitchNorm,
        rollNorm
      );

      // Walk cycle or gentle idle breathing (only when on foot)
      if (!isDrivingNow) {
        if (ud.contactShadow) alignGroundPlaneToSurface(ud.contactShadow, mSurf, 0.04);
        if (isMoving) {
          const phase = nowMs * 0.015;
          const swing = Math.sin(phase) * 0.65;
          ud.leftLegPivot.rotation.x = swing;
          ud.rightLegPivot.rotation.x = -swing;
          ud.leftArmPivot.rotation.x = -swing * 0.85;
          ud.rightArmPivot.rotation.x = swing * 0.85;
          ud.upperGroup.position.y = 0.48 + Math.abs(Math.sin(phase)) * 0.09;
        } else {
          ud.leftLegPivot.rotation.x = THREE.MathUtils.damp(ud.leftLegPivot.rotation.x, 0, 12, deltaSec);
          ud.rightLegPivot.rotation.x = THREE.MathUtils.damp(ud.rightLegPivot.rotation.x, 0, 12, deltaSec);
          ud.leftArmPivot.rotation.x = THREE.MathUtils.damp(ud.leftArmPivot.rotation.x, 0, 12, deltaSec);
          ud.rightArmPivot.rotation.x = THREE.MathUtils.damp(ud.rightArmPivot.rotation.x, 0, 12, deltaSec);
          ud.upperGroup.position.y = 0.48 + Math.sin(nowMs * 0.003 + m.x) * 0.025;
        }
      }

      if (!isFirstPersonDriver) {
        const vehBadge = isFlyingVehicle(activeVehObj) ? '🚀' : isScooterVehicle(activeVehObj) ? '🛵' : '🚗';
        dynamicLabels.push({
          x: entry.mesh.position.x,
          y: entry.mesh.position.y + labelExtraY,
          z: entry.mesh.position.z,
          text: isDrivingNow ? `${vehBadge} ${m.name}` : m.name,
          kind: m.id === me.id ? 'name-me' : 'name',
        });
      }
      if (m.speech && nowMs < m.speech.expiresAt) {
        dynamicLabels.push({
          x: entry.mesh.position.x,
          y: entry.mesh.position.y + labelExtraY + 0.6,
          z: entry.mesh.position.z,
          text: m.speech.isEng ? `${m.speech.text} (+5⭐)` : m.speech.text,
          kind: m.speech.isEng ? 'speech-eng' : 'speech',
        });
      }

      // Companion Pet 3D (hidden automatically whenever driving a vehicle)
      const pet = isDrivingNow ? null : getPetForMember(m);
      if (pet) {
        const sp = getPetSpecies(pet.speciesId);
        const col = getPetResolvedColors(sp, pet.variant);
        const petSig = `${pet.id}|${pet.speciesId}|${pet.stage}|${pet.hatched}|${pet.variant}|${pet.accessoryId}`;
        let pEntry = petMeshes.get(m.id);
        if (!pEntry || pEntry.sig !== petSig) {
          if (pEntry) actorsGroup.remove(pEntry.mesh);
          const pm = buildPet3D(THREE, mats, textures.shadowTex, pet, sp, col);
          pm.position.set(entry.mesh.position.x - 1.2, surfaceGroundY, entry.mesh.position.z + 0.6);
          actorsGroup.add(pm);
          pEntry = { mesh: pm, sig: petSig };
          petMeshes.set(m.id, pEntry);
        }
        const followAngle = ud.currentYaw + Math.PI * 0.72;
        const pTargetX = entry.mesh.position.x + Math.sin(followAngle) * 1.45;
        const pTargetZ = entry.mesh.position.z + Math.cos(followAngle) * 1.45;
        const pdx = pTargetX - pEntry.mesh.position.x;
        const pdz = pTargetZ - pEntry.mesh.position.z;
        pEntry.mesh.position.x = THREE.MathUtils.damp(pEntry.mesh.position.x, pTargetX, 7, deltaSec);
        pEntry.mesh.position.z = THREE.MathUtils.damp(pEntry.mesh.position.z, pTargetZ, 7, deltaSec);
        const petGroundY = inNeighborhood
          ? getNeighborhoodSurfaceAt(pEntry.mesh.position.x / WORLD_SCALE, pEntry.mesh.position.z / WORLD_SCALE, activeMapTheme, _surfPetTmp).baseSurfaceY
          : 0.1;
        pEntry.mesh.position.y = petGroundY;
        if (Math.hypot(pdx, pdz) > 0.03) {
          pEntry.mesh.userData.actor.rotation.y = Math.atan2(pdx, pdz);
        }
        const pud = pEntry.mesh.userData;
        const bounce = isMoving ? Math.abs(Math.sin(nowMs * 0.012)) * 0.25 : Math.sin(nowMs * 0.004) * 0.08;
        pud.actor.position.y = bounce;
        if (pud.leftWingPivot && pud.rightWingPivot) {
          const spd = pud.leftWingPivot.userData.flapSpeed || 0.009;
          const amp = pud.leftWingPivot.userData.flapAmp || 0.24;
          const fl = Math.sin(nowMs * spd) * amp;
          pud.leftWingPivot.rotation.z = (pud.leftWingPivot.userData.baseZ || 0) - fl;
          pud.rightWingPivot.rotation.z = (pud.rightWingPivot.userData.baseZ || 0) + fl;
        }
        if (pud.variantOrbit) {
          pud.variantOrbit.rotation.y = nowMs * 0.0018;
        }
        if (pud.variantWheel) {
          pud.variantWheel.rotation.z = nowMs * 0.0014;
        }
        if (pud.auraRing) {
          pud.auraRing.rotation.z = nowMs * 0.0022;
          pud.auraRing.scale.setScalar(1 + Math.sin(nowMs * 0.005) * 0.08);
        }
      } else if (petMeshes.has(m.id)) {
        actorsGroup.remove(petMeshes.get(m.id).mesh);
        petMeshes.delete(m.id);
      }
    });

    // 4b. Sync Roaming Foreign NPCs (Mr. Alex & Ms. Emma) in neighborhood
    const visibleNpcs = me.scene === 'neighborhood' && Array.isArray(foreignNpcs) ? foreignNpcs : [];
    const visibleNpcIds = new Set(visibleNpcs.map((n) => n.id));
    foreignNpcMeshes.forEach((entry, id) => {
      if (!visibleNpcIds.has(id)) {
        actorsGroup.remove(entry.mesh);
        foreignNpcMeshes.delete(id);
      }
    });
    visibleNpcs.forEach((npc) => {
      let nEntry = foreignNpcMeshes.get(npc.id);
      if (!nEntry) {
        const nm = buildForeignNpc3D(THREE, mats, textures.shadowTex, npc);
        nm.position.set(npc.x * WORLD_SCALE, 0.08, npc.y * WORLD_SCALE);
        actorsGroup.add(nm);
        nEntry = { mesh: nm };
        foreignNpcMeshes.set(npc.id, nEntry);
      }
      nEntry.mesh.position.x = THREE.MathUtils.damp(nEntry.mesh.position.x, npc.x * WORLD_SCALE, 16, deltaSec);
      nEntry.mesh.position.z = THREE.MathUtils.damp(nEntry.mesh.position.z, npc.y * WORLD_SCALE, 16, deltaSec);
      const npcSurf = getNeighborhoodSurfaceAt(nEntry.mesh.position.x / WORLD_SCALE, nEntry.mesh.position.z / WORLD_SCALE, activeMapTheme, _surfTmp);
      nEntry.mesh.position.y = npcSurf.baseSurfaceY;
      const ud = nEntry.mesh.userData;
      if (ud.contactShadow) alignGroundPlaneToSurface(ud.contactShadow, npcSurf, 0.04);
      ud.targetYaw = typeof npc.facingYaw === 'number' ? npc.facingYaw : 0;
      let ndiff = ud.targetYaw - ud.currentYaw;
      while (ndiff > Math.PI) ndiff -= Math.PI * 2;
      while (ndiff < -Math.PI) ndiff += Math.PI * 2;
      ud.currentYaw += ndiff * Math.min(1, deltaSec * 12);
      ud.bodyRoot.rotation.y = ud.currentYaw;
      if (npc.isMoving) {
        const phase = nowMs * 0.012;
        const swing = Math.sin(phase) * 0.55;
        ud.leftLegPivot.rotation.x = swing;
        ud.rightLegPivot.rotation.x = -swing;
        ud.leftArmPivot.rotation.x = -swing * 0.75;
        ud.rightArmPivot.rotation.x = swing * 0.75;
      } else {
        ud.leftLegPivot.rotation.x = THREE.MathUtils.damp(ud.leftLegPivot.rotation.x, 0, 12, deltaSec);
        ud.rightLegPivot.rotation.x = THREE.MathUtils.damp(ud.rightLegPivot.rotation.x, 0, 12, deltaSec);
        ud.leftArmPivot.rotation.x = THREE.MathUtils.damp(ud.leftArmPivot.rotation.x, 0, 12, deltaSec);
        ud.rightArmPivot.rotation.x = -2.2 + Math.sin(nowMs * 0.01) * 0.35;
      }
      dynamicLabels.push({
        x: nEntry.mesh.position.x,
        y: nEntry.mesh.position.y + 2.55,
        z: nEntry.mesh.position.z,
        text: `${npc.gender === 'female' ? '👩‍🏫' : '👨‍🏫'} ${npc.name}`,
        kind: 'name',
      });
      dynamicLabels.push({
        x: nEntry.mesh.position.x,
        y: nEntry.mesh.position.y + 3.15,
        z: nEntry.mesh.position.z,
        text: npc.speechText || 'Speak to me! 💬',
        kind: 'speech-eng',
      });
    });

    // 4c. Sync Child Helper Robots (follow active schedule with raised scrolling sign, or rest in private room)
    const visibleRobots = Array.isArray(helperRobots)
      ? helperRobots.filter((r) => {
          if (r.scene !== me.scene) return false;
          if (me.scene === 'private_room') return (r.privateRoomId || null) === (me.privateRoomId || null);
          return true;
        })
      : [];
    const visibleRobotKeys = new Set(visibleRobots.map((r) => r.childId));
    helperRobotMeshes.forEach((entry, cid) => {
      if (!visibleRobotKeys.has(cid)) {
        actorsGroup.remove(entry.mesh);
        helperRobotMeshes.delete(cid);
      }
    });
    visibleRobots.forEach((r) => {
      const bTex = getOrCreateRobotBannerTex(r.childId, r.reminderText);
      bTex.offset.x = (nowMs * 0.00028) % 1;
      let rEntry = helperRobotMeshes.get(r.childId);
      if (!rEntry || rEntry.skin !== r.skin) {
        if (rEntry) actorsGroup.remove(rEntry.mesh);
        const rm = buildHelperRobot3D(THREE, mats, textures.shadowTex, r.skin, bTex);
        rm.position.set(r.x * WORLD_SCALE, 0.08, r.y * WORLD_SCALE);
        actorsGroup.add(rm);
        rEntry = { mesh: rm, skin: r.skin };
        helperRobotMeshes.set(r.childId, rEntry);
      }
      rEntry.mesh.position.x = THREE.MathUtils.damp(rEntry.mesh.position.x, r.x * WORLD_SCALE, 14, deltaSec);
      rEntry.mesh.position.z = THREE.MathUtils.damp(rEntry.mesh.position.z, r.y * WORLD_SCALE, 14, deltaSec);
      rEntry.mesh.position.y = inNeighborhood
        ? getNeighborhoodSurfaceAt(rEntry.mesh.position.x / WORLD_SCALE, rEntry.mesh.position.z / WORLD_SCALE, activeMapTheme, _surfTmp).baseSurfaceY
        : 0.1;

      const ud = rEntry.mesh.userData;
      const targetYaw = typeof r.facingYaw === 'number' ? r.facingYaw : 0.35;
      let curYaw = typeof ud.currentYaw === 'number' ? ud.currentYaw : targetYaw;
      let yawDiff = targetYaw - curYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      curYaw += yawDiff * Math.min(1, deltaSec * 10);
      ud.currentYaw = curYaw;
      ud.actor.rotation.y = curYaw;

      const movingNow = Boolean(r.isMoving);
      ud.actor.position.y = movingNow
        ? Math.abs(Math.sin(nowMs * 0.011)) * 0.14
        : r.isFollowing
          ? Math.abs(Math.sin(nowMs * 0.0065)) * 0.07
          : Math.sin(nowMs * 0.003) * 0.04;
      ud.actor.rotation.z = movingNow ? Math.sin(nowMs * 0.011) * 0.05 : 0;
      ud.actor.rotation.x = THREE.MathUtils.damp(ud.actor.rotation.x || 0, movingNow ? 0.075 : 0, 10, deltaSec);

      if (ud.propeller) {
        ud.propeller.rotation.y += deltaSec * (movingNow ? 16 : r.isFollowing ? 11 : 4.5);
      }
      if (ud.ribbonBow) {
        ud.ribbonBow.rotation.z = Math.sin(nowMs * (movingNow ? 0.011 : 0.0045)) * (movingNow ? 0.14 : 0.06);
      }
      ud.bannerHolder.visible = Boolean(r.isFollowing && r.reminderText);
      // Keep floating reminder board cleanly facing camera while robot turns behind character
      ud.bannerHolder.rotation.y = camState.yaw - curYaw;

      const walkSwing = movingNow ? Math.sin(nowMs * 0.011) * 0.42 : 0;
      const targetLeftArmX = r.isFollowing ? -2.55 : walkSwing;
      const targetRightArmX = r.isFollowing ? -2.55 : -walkSwing;
      ud.leftArmPivot.rotation.x = THREE.MathUtils.damp(ud.leftArmPivot.rotation.x, targetLeftArmX, 12, deltaSec);
      ud.rightArmPivot.rotation.x = THREE.MathUtils.damp(ud.rightArmPivot.rotation.x, targetRightArmX, 12, deltaSec);

      dynamicLabels.push({
        x: rEntry.mesh.position.x,
        y: rEntry.mesh.position.y + (r.isFollowing ? 3.08 : 2.32),
        z: rEntry.mesh.position.z,
        text: `🤖 Robot (${r.childName})`,
        kind: 'name',
      });
    });

    // 4d. Sync Remote Neighborhood Actors (Host family outdoors when visiting, or Visiting guests from other neighborhoods)
    const visibleRemotes = me.scene === 'neighborhood' && Array.isArray(remoteActors) ? remoteActors : [];
    const visibleRemoteKeys = new Set(visibleRemotes.map((a) => a.sessionId));
    remoteActorMeshes.forEach((entry, sid) => {
      if (!visibleRemoteKeys.has(sid)) {
        actorsGroup.remove(entry.mesh);
        remoteActorMeshes.delete(sid);
      }
    });
    remotePetMeshes.forEach((entry, sid) => {
      if (!visibleRemoteKeys.has(sid)) {
        actorsGroup.remove(entry.mesh);
        remotePetMeshes.delete(sid);
      }
    });
    visibleRemotes.forEach((actor) => {
      const appearanceSig = `${actor.role}|${actor.hairStyle || ''}|${actor.hairColor || ''}|${actor.skinTone || ''}|${actor.eyeStyle || ''}|${actor.eyeColor || ''}|${actor.mouthStyle || ''}|${actor.cheekStyle || ''}|${actor.faceAccessory || ''}|${actor.shirtColor || ''}|${actor.shirtPattern || ''}|${actor.pantsColor || ''}|${actor.pantsStyle || ''}|${actor.outfit || ''}`;
      let rEntry = remoteActorMeshes.get(actor.sessionId);
      if (!rEntry || rEntry.sig !== appearanceSig) {
        if (rEntry) actorsGroup.remove(rEntry.mesh);
        const charMesh = buildChibiCharacter3D(THREE, mats, textures.shadowTex, actor, false);
        charMesh.position.set(actor.x * WORLD_SCALE, 0.08, actor.y * WORLD_SCALE);
        actorsGroup.add(charMesh);
        rEntry = { mesh: charMesh, sig: appearanceSig, prevX: actor.x, prevY: actor.y, movingUntil: 0 };
        remoteActorMeshes.set(actor.sessionId, rEntry);
      }

      const movedDist = Math.hypot(actor.x - rEntry.prevX, actor.y - rEntry.prevY);
      if (movedDist > 0.5) rEntry.movingUntil = nowMs + 1350;
      const moveDX = actor.x - rEntry.prevX;
      const moveDY = actor.y - rEntry.prevY;
      rEntry.prevX = actor.x;
      rEntry.prevY = actor.y;

      const isRemoteDriving = Boolean(actor.isDrivingVehicle && actor.activeVehicle);
      const isRemoteFlying = Boolean(isRemoteDriving && isFlyingVehicle(actor.activeVehicle));
      const remoteAlt = Math.max(0, actor.altitude || 0);
      rEntry.mesh.position.x = THREE.MathUtils.damp(rEntry.mesh.position.x, actor.x * WORLD_SCALE, 16, deltaSec);
      rEntry.mesh.position.z = THREE.MathUtils.damp(rEntry.mesh.position.z, actor.y * WORLD_SCALE, 16, deltaSec);
      const rSurf = getNeighborhoodSurfaceAt(rEntry.mesh.position.x / WORLD_SCALE, rEntry.mesh.position.z / WORLD_SCALE, activeMapTheme, _surfTmp);
      const rSurfaceY = rSurf.baseSurfaceY;
      if (isRemoteFlying) {
        rEntry.mesh.position.y = THREE.MathUtils.damp(
          rEntry.mesh.position.y,
          Math.max(rSurfaceY, 0.175 + remoteAlt),
          12,
          deltaSec
        );
      } else if (rEntry.mesh.position.y > rSurfaceY + 0.14) {
        rEntry.mesh.position.y = THREE.MathUtils.damp(rEntry.mesh.position.y, rSurfaceY, 18, deltaSec);
      } else {
        rEntry.mesh.position.y = rSurfaceY;
      }

      const ud = rEntry.mesh.userData;
      const isMoving = nowMs < (rEntry.movingUntil || 0);
      if (movedDist > 0.08) {
        ud.targetYaw = Math.atan2(moveDX, moveDY);
      } else {
        if (actor.dir === 'left') ud.targetYaw = -Math.PI / 2;
        else if (actor.dir === 'right') ud.targetYaw = Math.PI / 2;
        else if (actor.dir === 'up') ud.targetYaw = Math.PI;
        else ud.targetYaw = 0;
      }

      let diff = ud.targetYaw - ud.currentYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ud.currentYaw += diff * Math.min(1, deltaSec * 14);
      ud.bodyRoot.rotation.y = ud.currentYaw;

      const rGroundPitch =
        isRemoteDriving && !isRemoteFlying
          ? -Math.atan(Math.sin(ud.currentYaw) * rSurf.dhdx + Math.cos(ud.currentYaw) * rSurf.dhdz)
          : 0;
      const rLabelExtraY = syncActorVehicle3D(
        THREE,
        mats,
        textures.shadowTex,
        rEntry,
        actor,
        true,
        lighting.isNight,
        isMoving,
        nowMs,
        deltaSec,
        0,
        false,
        Math.max(0, rEntry.mesh.position.y - rSurfaceY),
        rGroundPitch,
        0
      );

      if (!isRemoteDriving) {
        if (ud.contactShadow) alignGroundPlaneToSurface(ud.contactShadow, rSurf, 0.04);
        if (isMoving) {
          const phase = nowMs * 0.015;
          const swing = Math.sin(phase) * 0.65;
          ud.leftLegPivot.rotation.x = swing;
          ud.rightLegPivot.rotation.x = -swing;
          ud.leftArmPivot.rotation.x = -swing * 0.85;
          ud.rightArmPivot.rotation.x = swing * 0.85;
          ud.upperGroup.position.y = 0.48 + Math.abs(Math.sin(phase)) * 0.09;
        } else {
          ud.leftLegPivot.rotation.x = THREE.MathUtils.damp(ud.leftLegPivot.rotation.x, 0, 12, deltaSec);
          ud.rightLegPivot.rotation.x = THREE.MathUtils.damp(ud.rightLegPivot.rotation.x, 0, 12, deltaSec);
          ud.leftArmPivot.rotation.x = THREE.MathUtils.damp(ud.leftArmPivot.rotation.x, 0, 12, deltaSec);
          ud.rightArmPivot.rotation.x = THREE.MathUtils.damp(ud.rightArmPivot.rotation.x, 0, 12, deltaSec);
          ud.upperGroup.position.y = 0.48 + Math.sin(nowMs * 0.003 + actor.x) * 0.025;
        }
      }

      const rVehIcon = !isRemoteDriving ? '' : isFlyingVehicle(actor.activeVehicle) ? '🚀 ' : isScooterVehicle(actor.activeVehicle) ? '🛵 ' : '🚗 ';
      dynamicLabels.push({
        x: rEntry.mesh.position.x,
        y: rEntry.mesh.position.y + rLabelExtraY + 0.03,
        z: rEntry.mesh.position.z,
        text: `${rVehIcon}${actor.isHost ? `🏡 ${actor.displayName}` : `🌀 ${actor.displayName}`}`,
        kind: actor.isHost ? 'name-host' : 'name-visitor',
      });
      if (actor.speech && nowMs < actor.speech.expiresAt) {
        dynamicLabels.push({
          x: rEntry.mesh.position.x,
          y: rEntry.mesh.position.y + rLabelExtraY + 0.63,
          z: rEntry.mesh.position.z,
          text: actor.speech.text,
          kind: 'speech',
        });
      }

      const rPet = isRemoteDriving ? null : actor.activePet;
      if (rPet && typeof getPetSpecies === 'function' && typeof getPetResolvedColors === 'function') {
        const sp = getPetSpecies(rPet.speciesId);
        const col = getPetResolvedColors(sp, rPet.variant);
        const petSig = `${rPet.id}|${rPet.speciesId}|${rPet.stage}|${rPet.hatched}|${rPet.variant}|${rPet.accessoryId}`;
        let rpEntry = remotePetMeshes.get(actor.sessionId);
        if (!rpEntry || rpEntry.sig !== petSig) {
          if (rpEntry) actorsGroup.remove(rpEntry.mesh);
          const pm = buildPet3D(THREE, mats, textures.shadowTex, rPet, sp, col);
          pm.position.set(rEntry.mesh.position.x - 1.2, rSurfaceY, rEntry.mesh.position.z + 0.6);
          actorsGroup.add(pm);
          rpEntry = { mesh: pm, sig: petSig };
          remotePetMeshes.set(actor.sessionId, rpEntry);
        }
        const followAngle = ud.currentYaw + Math.PI * 0.72;
        const pTargetX = rEntry.mesh.position.x + Math.sin(followAngle) * 1.45;
        const pTargetZ = rEntry.mesh.position.z + Math.cos(followAngle) * 1.45;
        const pdx = pTargetX - rpEntry.mesh.position.x;
        const pdz = pTargetZ - rpEntry.mesh.position.z;
        rpEntry.mesh.position.x = THREE.MathUtils.damp(rpEntry.mesh.position.x, pTargetX, 7, deltaSec);
        rpEntry.mesh.position.z = THREE.MathUtils.damp(rpEntry.mesh.position.z, pTargetZ, 7, deltaSec);
        rpEntry.mesh.position.y = getNeighborhoodSurfaceAt(
          rpEntry.mesh.position.x / WORLD_SCALE,
          rpEntry.mesh.position.z / WORLD_SCALE,
          activeMapTheme,
          _surfPetTmp
        ).baseSurfaceY;
        if (Math.hypot(pdx, pdz) > 0.03) {
          rpEntry.mesh.userData.actor.rotation.y = Math.atan2(pdx, pdz);
        }
        const pud = rpEntry.mesh.userData;
        pud.actor.position.y = isMoving ? Math.abs(Math.sin(nowMs * 0.012)) * 0.25 : Math.sin(nowMs * 0.004) * 0.08;
      } else if (remotePetMeshes.has(actor.sessionId)) {
        actorsGroup.remove(remotePetMeshes.get(actor.sessionId).mesh);
        remotePetMeshes.delete(actor.sessionId);
      }
    });

    // 4e. Sync Parked Deployed Vehicles (up to 2 deployed vehicles per player)
    const allDeployed = Array.isArray(deployedVehicles)
      ? deployedVehicles
      : deployedVehicle
        ? [deployedVehicle]
        : [];
    const parkedToRender = inNeighborhood
      ? allDeployed.filter(
          (dv) =>
            dv &&
            dv.config &&
            !(me.isDrivingVehicle && dv.ownerMemberId === me.id && me.activeVehicleId === dv.vehicleId)
        )
      : [];
    const activeParkedIds = new Set(parkedToRender.map((dv) => dv.vehicleId));
    parkedVehicleEntries.forEach((entry, vid) => {
      if (!activeParkedIds.has(vid)) {
        actorsGroup.remove(entry.mesh);
        parkedVehicleEntries.delete(vid);
      }
    });
    parkedToRender.forEach((dv) => {
      const pSig = `${getVehicleVisualSignature(dv.config, true)}|${lighting.isNight ? 1 : 0}`;
      let entry = parkedVehicleEntries.get(dv.vehicleId);
      if (!entry || entry.sig !== pSig) {
        if (entry) {
          actorsGroup.remove(entry.mesh);
        }
        let pvm;
        try {
          pvm = buildCustomVehicle3D(THREE, mats, textures.shadowTex, dv.config, lighting.isNight);
        } catch {
          pvm = new THREE.Group();
          const fallbackBox = makeBox(THREE, 1.4, 0.65, 2.4, mats.get('#EF4444'));
          fallbackBox.position.y = 0.55;
          pvm.add(fallbackBox);
          pvm.userData = { wheels: [], frontKnuckles: [], isScooter: false, roofTopY: 1.3 };
        }
        actorsGroup.add(pvm);
        entry = { mesh: pvm, sig: pSig };
        parkedVehicleEntries.set(dv.vehicleId, entry);
      }
      const pvm = entry.mesh;
      const dvSurf = getNeighborhoodSurfaceAt(dv.x, dv.y, activeMapTheme, _surfTmp);
      const dvYaw = dv.yaw || 0;
      pvm.position.set(dv.x * WORLD_SCALE, dvSurf.baseSurfaceY, dv.y * WORLD_SCALE);
      pvm.rotation.order = 'YXZ';
      pvm.rotation.y = dvYaw;
      pvm.rotation.x = -Math.atan(Math.sin(dvYaw) * dvSurf.dhdx + Math.cos(dvYaw) * dvSurf.dhdz);
      pvm.rotation.z = 0;
      const pvud = pvm.userData;
      if (pvud.lightbarL && pvud.lightbarR) {
        pvud.lightbarL.visible = true;
        pvud.lightbarR.visible = false;
      }
      const baseLabelY = pvm.position.y + Math.max(2.35, (pvud.roofTopY || 1.4) + 0.78);
      const isMine = dv.ownerMemberId === me.id;
      const ownerDisplayName =
        dv.ownerName ||
        (Array.isArray(state?.members) ? state.members.find((mm) => mm && mm.id === dv.ownerMemberId)?.name : '') ||
        '';
      const slotSuffix = typeof dv.parkedSlotIndex === 'number' ? ` (Ô ${dv.parkedSlotIndex + 1})` : '';
      const vehEmoji = pvud.isFlying ? '🚀' : pvud.isScooter ? '🛵' : '🚗';
      dynamicLabels.push({
        x: pvm.position.x,
        y: baseLabelY,
        z: pvm.position.z,
        text: isMine
          ? `${vehEmoji} ${dv.config.name}${slotSuffix}`
          : `🔒 ${ownerDisplayName ? `${ownerDisplayName}: ` : ''}${dv.config.name}${slotSuffix}`,
        kind: isMine ? 'name-me' : 'name',
      });
      if (dv.speechBubble && nowMs < dv.speechBubble.expiresAt) {
        dynamicLabels.push({
          x: pvm.position.x,
          y: baseLabelY + 0.72,
          z: pvm.position.z,
          text: dv.speechBubble.text,
          kind: 'speech-veh',
        });
      }
    });

    // 4f. Sync Modern Energy Charging Aircrafts + Connecting Beams (visible both inside 1P & outside 3P/3D)
    const activeChargingList = inNeighborhood && Array.isArray(chargingVehicles) ? chargingVehicles : [];
    const activeChargingIds = new Set(activeChargingList.map((cv) => cv && cv.vehicleId).filter(Boolean));
    chargingDroneEntries.forEach((cEntry, vid) => {
      if (!activeChargingIds.has(vid)) {
        actorsGroup.remove(cEntry.mesh);
        if (cEntry.mesh.userData?.brandMat) cEntry.mesh.userData.brandMat.dispose();
        if (cEntry.mesh.userData?.plateGeo) cEntry.mesh.userData.plateGeo.dispose();
        chargingDroneEntries.delete(vid);
      }
    });
    activeChargingList.forEach((cv) => {
      if (!cv || !cv.vehicleId) return;
      let cEntry = chargingDroneEntries.get(cv.vehicleId);
      if (!cEntry) {
        const dMesh = buildChargingDrone3D(THREE, mats, textures);
        actorsGroup.add(dMesh);
        cEntry = { mesh: dMesh, spawnedAt: nowMs };
        chargingDroneEntries.set(cv.vehicleId, cEntry);
      }
      const dMesh = cEntry.mesh;
      const dud = dMesh.userData;

      // Locate live target vehicle transform (either driven by me or parked on map)
      const meDrivingThis =
        Boolean(me.isDrivingVehicle && me.activeVehicleId === cv.vehicleId) &&
        memberMeshes.get(me.id)?.vehMesh;
      const meDriverEntry = meDrivingThis ? memberMeshes.get(me.id) : null;
      const parkedTarget = parkedVehicleEntries.get(cv.vehicleId)?.mesh || null;

      let tx;
      let ty;
      let tz;
      let tYaw;
      let roofTopY = 1.45;
      let isFly = Boolean(cv.isFlying);
      let isScoot = false;

      if (meDriverEntry && meDriverEntry.vehMesh) {
        tx = meDriverEntry.mesh.position.x;
        ty = meDriverEntry.mesh.position.y;
        tz = meDriverEntry.mesh.position.z;
        tYaw = meDriverEntry.mesh.userData.currentYaw || cv.yaw || 0;
        roofTopY = meDriverEntry.vehMesh.userData.roofTopY || 1.45;
        isFly = Boolean(meDriverEntry.vehMesh.userData.isFlying);
        isScoot = Boolean(meDriverEntry.vehMesh.userData.isScooter);
      } else if (parkedTarget) {
        tx = parkedTarget.position.x;
        ty = parkedTarget.position.y;
        tz = parkedTarget.position.z;
        tYaw = parkedTarget.rotation.y || cv.yaw || 0;
        roofTopY = parkedTarget.userData.roofTopY || 1.45;
        isFly = Boolean(parkedTarget.userData.isFlying);
        isScoot = Boolean(parkedTarget.userData.isScooter);
      } else {
        const cvSurf = getNeighborhoodSurfaceAt(cv.x, cv.y, activeMapTheme, _surfTmp);
        tx = cv.x * WORLD_SCALE;
        ty = cvSurf.baseSurfaceY + (cv.altitude || 0);
        tz = cv.y * WORLD_SCALE;
        tYaw = cv.yaw || 0;
      }

      const fwdX = Math.sin(tYaw);
      const fwdZ = Math.cos(tYaw);
      const rightX = Math.cos(tYaw);
      const rightZ = -Math.sin(tYaw);

      // Smooth arrival fly-in glide during the first 0.75s
      const arriveAge = Math.max(0, Math.min(1, (nowMs - cEntry.spawnedAt) / 750));
      const arriveEase = 1 - Math.pow(1 - arriveAge, 3);
      const flyInDistExtra = (1 - arriveEase) * 5.2;
      const flyInAltExtra = (1 - arriveEase) * 3.6;

      // Hover forward-above the vehicle nose so 1P windshield view sees aircraft + beam clearly, plus 3P/3D/foot views
      const hoverFwd = (isScoot ? 2.85 : 3.25) + flyInDistExtra;
      const hoverRight = 0.28 + Math.sin(nowMs * 0.0021) * 0.14;
      const hoverY = Math.max(2.15, roofTopY + 0.92) + flyInAltExtra + Math.sin(nowMs * 0.0044) * 0.1;

      const droneX = tx + fwdX * hoverFwd + rightX * hoverRight;
      const droneY = ty + hoverY;
      const droneZ = tz + fwdZ * hoverFwd + rightZ * hoverRight;

      dud.craft.position.set(droneX, droneY, droneZ);
      dud.craft.rotation.order = 'YXZ';
      dud.craft.rotation.y = tYaw + Math.PI * 0.68 + Math.sin(nowMs * 0.0018) * 0.06;
      dud.craft.rotation.z = Math.sin(nowMs * 0.003) * 0.04;
      dud.craft.rotation.x = 0.06 + (1 - arriveEase) * 0.14;

      if (Array.isArray(dud.rotors)) {
        dud.rotors.forEach((rt, rIdx) => {
          rt.rotation.y = nowMs * 0.026 * (rIdx % 2 === 0 ? 1 : -1);
        });
      }

      // Charging receiver port on front hood / deck of target vehicle
      const portFwd = isFly ? 1.05 : isScoot ? 0.42 : 0.96;
      const portH = isFly ? 0.95 : isScoot ? 0.92 : 0.88;
      const portX = tx + fwdX * portFwd;
      const portY = ty + portH;
      const portZ = tz + fwdZ * portFwd;

      _chargeFromTmp.set(droneX, droneY - 0.34, droneZ);
      _chargeToTmp.set(portX, portY, portZ);
      _chargeDirTmp.subVectors(_chargeToTmp, _chargeFromTmp);
      const beamLen = Math.max(0.25, _chargeDirTmp.length());
      _chargeDirTmp.normalize();

      dud.beamGroup.position.copy(_chargeFromTmp);
      dud.beamGroup.quaternion.setFromUnitVectors(_chargeUpVec, _chargeDirTmp);
      dud.beamCore.scale.set(1, beamLen, 1);
      dud.beamCore.position.y = beamLen * 0.5;
      dud.beamGlow.scale.set(1 + Math.sin(nowMs * 0.015) * 0.15, beamLen, 1 + Math.sin(nowMs * 0.015) * 0.15);
      dud.beamGlow.position.y = beamLen * 0.5;

      if (Array.isArray(dud.pulseRings)) {
        dud.pulseRings.forEach((ring, rIdx) => {
          const tPhase = ((nowMs * 0.0016 + rIdx / dud.pulseRings.length) % 1 + 1) % 1;
          ring.position.y = tPhase * beamLen;
          const sc = 0.72 + Math.sin(tPhase * Math.PI) * 0.45;
          ring.scale.setScalar(sc);
        });
      }

      dud.portDisc.position.set(portX, portY + 0.03, portZ);
      dud.portDisc.rotation.z = nowMs * 0.005;
      dud.portDisc.scale.setScalar(0.9 + Math.sin(nowMs * 0.012) * 0.16);

      dynamicLabels.push({
        x: droneX,
        y: droneY + 0.82,
        z: droneZ,
        text: `⚡ Sạc ${Math.round(cv.progressPct ?? 0)}% · ${Math.max(1, Math.ceil(cv.remainingSec ?? 0))}s`,
        kind: 'speech-veh',
      });
    });

    // 5. Tap-to-move visual marker animation
    const meEntry = memberMeshes.get(me.id);
    const activeMyVeh = inNeighborhood && me.isDrivingVehicle ? getActiveMemberVehicle(me) : null;
    const isMyFlyingNow = Boolean(activeMyVeh && isFlyingVehicle(activeMyVeh));
    const isMyScooterNow = Boolean(activeMyVeh && isScooterVehicle(activeMyVeh));
    const inFirstPersonCockpit =
      inNeighborhood &&
      Boolean(activeMyVeh) &&
      drivingViewMode === 'first_person' &&
      Boolean(meEntry && meEntry.vehMesh);
    const inThirdPersonVehicleChase =
      inNeighborhood &&
      Boolean(activeMyVeh) &&
      drivingViewMode === 'third_person' &&
      Boolean(meEntry && meEntry.vehMesh);

    if (!inThirdPersonVehicleChase) {
      camState.flyChaseYaw = null;
    }

    if (tapTarget && !inFirstPersonCockpit && !inThirdPersonVehicleChase) {
      tapMarker.visible = true;
      const tapSurf = inNeighborhood
        ? getNeighborhoodSurfaceAt(tapTarget.x, tapTarget.y, activeMapTheme, _surfTmp)
        : null;
      const tapBaseY = inNeighborhood && tapSurf ? tapSurf.baseSurfaceY - 0.08 : 0.02;
      tapMarker.position.set(tapTarget.x * WORLD_SCALE, tapBaseY, tapTarget.y * WORLD_SCALE);
      alignGroundPlaneToSurface(tapRing, tapSurf, 0.14);
      const pulse = 0.85 + Math.sin(nowMs * 0.01) * 0.18;
      tapRing.scale.setScalar(pulse);
      tapDiamond.position.y = 0.85 + Math.sin(nowMs * 0.008) * 0.22;
      tapDiamond.rotation.y = nowMs * 0.004;
    } else {
      tapMarker.visible = false;
    }

    // 6. Camera follow + 1P Cockpit / 3P Behind-and-Above Chase Camera / ISO 45° & XCity
    let activeCamera;
    if (inFirstPersonCockpit) {
      activeCamera = perspCamera;
      const driverUd = meEntry.mesh.userData;
      const vud = meEntry.vehMesh.userData;
      const carX = meEntry.mesh.position.x;
      const carY = meEntry.mesh.position.y;
      const carZ = meEntry.mesh.position.z;
      const carYaw = driverUd.currentYaw || 0;
      const eye = vud.cockpitEyePos || { x: 0, y: 1.45, z: 0.1 };
      const eyeWX = carX + eye.x * Math.cos(carYaw) + eye.z * Math.sin(carYaw);
      const eyeWY = carY + eye.y;
      const eyeWZ = carZ - eye.x * Math.sin(carYaw) + eye.z * Math.cos(carYaw);

      const lookSteerOffset = -(drivingTelemetry?.steer || 0) * 0.14;
      const lookYaw = carYaw + lookSteerOffset;
      const lookPitchSin = vud.isFlying
        ? Math.sin((drivingTelemetry?.pitch || 0) * 0.65)
        : -Math.sin(meEntry.vehMesh.rotation.x || 0);
      const lookX = eyeWX + Math.sin(lookYaw) * 16;
      const lookY = eyeWY - (vud.isFlying ? 0.35 : 0.56) + lookPitchSin * 14;
      const lookZ = eyeWZ + Math.cos(lookYaw) * 16;

      const desiredFov = 68 + Math.min(10, Math.abs(drivingTelemetry?.speed || 0) * 1.15);
      if (Math.abs(perspCamera.fov - desiredFov) > 0.15) {
        perspCamera.fov = desiredFov;
        perspCamera.updateProjectionMatrix();
      }
      perspCamera.position.set(eyeWX, eyeWY, eyeWZ);
      perspCamera.lookAt(lookX, lookY, lookZ);
      camState.targetX = carX;
      camState.targetY = Math.max(0, carY - 0.14);
      camState.targetZ = carZ;
    } else if (inThirdPersonVehicleChase) {
      activeCamera = perspCamera;
      const driverUd = meEntry.mesh.userData;
      const carX = meEntry.mesh.position.x;
      const carY = meEntry.mesh.position.y;
      const carZ = meEntry.mesh.position.z;
      const carYaw = driverUd.currentYaw || 0;

      if (typeof camState.flyChaseYaw !== 'number' || !Number.isFinite(camState.flyChaseYaw)) {
        camState.flyChaseYaw = carYaw;
      }
      let yDiff = carYaw - camState.flyChaseYaw;
      while (yDiff > Math.PI) yDiff -= Math.PI * 2;
      while (yDiff < -Math.PI) yDiff += Math.PI * 2;
      camState.flyChaseYaw += yDiff * Math.min(1, deltaSec * 6.8);
      camState.zoom = THREE.MathUtils.damp(camState.zoom, camState.targetZoom, 12, deltaSec);

      const desiredFov = (isMyFlyingNow ? 54 : 56) + Math.min(8, Math.abs(drivingTelemetry?.speed || 0) * 0.75);
      if (Math.abs(perspCamera.fov - desiredFov) > 0.15) {
        perspCamera.fov = desiredFov;
        perspCamera.updateProjectionMatrix();
      }
      const zoomFactor = Math.max(0.65, Math.min(1.65, camState.zoom || 1.0));
      const baseDist = isMyFlyingNow ? 9.0 : isMyScooterNow ? 6.2 : 7.6;
      const baseHeight = isMyFlyingNow ? 3.45 : isMyScooterNow ? 2.65 : 3.05;
      const distBack = baseDist / zoomFactor;
      const heightAbove = baseHeight / Math.max(0.75, Math.min(1.4, zoomFactor));
      const lookAhead = isMyFlyingNow ? 4.2 : isMyScooterNow ? 4.6 : 4.8;
      const slopeLook = !isMyFlyingNow && meEntry.vehMesh ? -Math.sin(meEntry.vehMesh.rotation.x || 0) * lookAhead * 0.75 : 0;
      const lookUp = (isMyFlyingNow ? 0.85 : 1.0) + slopeLook;
      const chaseYaw = camState.flyChaseYaw;
      perspCamera.position.set(
        carX - Math.sin(chaseYaw) * distBack,
        carY + heightAbove,
        carZ - Math.cos(chaseYaw) * distBack
      );
      perspCamera.lookAt(
        carX + Math.sin(chaseYaw) * lookAhead,
        carY + lookUp,
        carZ + Math.cos(chaseYaw) * lookAhead
      );
      camState.targetX = carX;
      camState.targetY = Math.max(0, carY - 0.14);
      camState.targetZ = carZ;
    } else {
      if (Math.abs(perspCamera.fov - 44) > 0.15) {
        perspCamera.fov = 44;
        perspCamera.updateProjectionMatrix();
      }
      const followX = me.x * WORLD_SCALE + camState.panX;
      const followZ = me.y * WORLD_SCALE + camState.panZ;
      const followSurfaceY = inNeighborhood && meEntry ? Math.max(0, meEntry.mesh.position.y - 0.12) : 0;
      camState.targetX = THREE.MathUtils.damp(camState.targetX, followX, 10, deltaSec);
      camState.targetY = THREE.MathUtils.damp(camState.targetY ?? 0, followSurfaceY, 10, deltaSec);
      camState.targetZ = THREE.MathUtils.damp(camState.targetZ, followZ, 10, deltaSec);
      camState.yaw = THREE.MathUtils.damp(camState.yaw, camState.targetYaw, 10, deltaSec);
      camState.pitch = THREE.MathUtils.damp(camState.pitch, camState.targetPitch, 10, deltaSec);
      camState.zoom = THREE.MathUtils.damp(camState.zoom, camState.targetZoom, 12, deltaSec);

      activeCamera = getActiveCamera();
      if (camState.mode === 'ortho' && Math.abs(orthoCamera.zoom - camState.zoom) > 0.001) {
        orthoCamera.zoom = camState.zoom;
        orthoCamera.updateProjectionMatrix();
      }

      const inInterior = me.scene !== 'neighborhood';
      const effectivePitch =
        camState.mode === 'perspective' && inInterior ? Math.max(0.58, camState.pitch) : camState.pitch;
      const camDist =
        camState.mode === 'perspective'
          ? (inInterior ? 32 : 38) / Math.max(0.45, camState.zoom)
          : 90;
      const cosP = Math.cos(effectivePitch);
      activeCamera.position.set(
        camState.targetX + camDist * cosP * Math.sin(camState.yaw),
        camState.targetY + camDist * Math.sin(effectivePitch),
        camState.targetZ + camDist * cosP * Math.cos(camState.yaw)
      );
      activeCamera.lookAt(
        camState.targetX,
        camState.targetY + (camState.mode === 'perspective' ? 1.45 : 0.8),
        camState.targetZ
      );
    }

    // Keep Sky Dome centered around camera look target so horizon & stars never clip
    skyDome.mesh.position.set(camState.targetX, -2, camState.targetZ);

    // Anchor DirectionalLight shadow frustum on quantized grid and update shadows cleanly every few frames
    const snapX = Math.round(camState.targetX / 0.75) * 0.75;
    const snapZ = Math.round(camState.targetZ / 0.75) * 0.75;
    const shadowMoved = snapX !== lastShadowSnapX || snapZ !== lastShadowSnapZ;
    if (shadowMoved) {
      lastShadowSnapX = snapX;
      lastShadowSnapZ = snapZ;
      sunLight.position.set(snapX + 36, 48, snapZ + 30);
      sunLight.target.position.set(snapX, 0, snapZ);
      sunLight.target.updateMatrixWorld();
    }
    shadowUpdateTick = (shadowUpdateTick + 1) & 3;
    if (!isSoftwareGl && (worldRebuiltThisFrame || shadowMoved || shadowUpdateTick === 0)) {
      renderer.shadowMap.needsUpdate = true;
    }

    // Update dynamic real PointLights for streetlamps, buildings, cars, player, and cozy interiors
    const nightBoost = lighting.phase === 'night' ? 1.0 : lighting.isNight ? 0.65 : 0.0;
    if (inNeighborhood && nightBoost > 0) {
      const refX = camState.targetX;
      const refZ = camState.targetZ;

      const nearestLamps = pickNearestAnchorSlots(
        nightLampAnchors,
        lampPointLights.length,
        2400,
        (a) => a.x,
        (a) => a.z,
        refX,
        refZ,
        _nearestLampsTmp
      );
      lampPointLights.forEach((pl, idx) => {
        const pick = nearestLamps[idx];
        if (pick) {
          pl.position.set(pick.x, pick.y, pick.z);
          pl.intensity = 22 * nightBoost;
        } else {
          pl.intensity = 0;
        }
      });

      const nearestBuildings = pickNearestAnchorSlots(
        nightBuildingAnchors,
        buildingPointLights.length,
        2600,
        (a) => a.x,
        (a) => a.z,
        refX,
        refZ,
        _nearestBuildingsTmp
      );
      buildingPointLights.forEach((pl, idx) => {
        const pick = nearestBuildings[idx];
        if (pick) {
          pl.color.set(pick.color);
          pl.position.set(pick.x, pick.y, pick.z);
          pl.intensity = pick.intensity * nightBoost;
        } else {
          pl.intensity = 0;
        }
      });

      _nearestCarsTmp.length = 0;
      const carDists = [];
      for (let i = 0; i < streetCars.length; i++) {
        const c = streetCars[i];
        if (!c || c.kind === 'bike') continue;
        const cx = c.x * WORLD_SCALE;
        const cz = c.y * WORLD_SCALE;
        const d2 = (cx - refX) * (cx - refX) + (cz - refZ) * (cz - refZ);
        if (d2 >= 2400) continue;
        if (_nearestCarsTmp.length < carPointLights.length || d2 < carDists[carPointLights.length - 1]) {
          if (_nearestCarsTmp.length >= carPointLights.length) {
            _nearestCarsTmp.pop();
            carDists.pop();
          }
          let pos = _nearestCarsTmp.length;
          while (pos > 0 && d2 < carDists[pos - 1]) pos--;
          _nearestCarsTmp.splice(pos, 0, c);
          carDists.splice(pos, 0, d2);
        }
      }
      carPointLights.forEach((pl, idx) => {
        const c = _nearestCarsTmp[idx];
        if (c) {
          const cx = c.x * WORLD_SCALE;
          const cz = c.y * WORLD_SCALE;
          const aheadX = cx + (c.axis === 'h' ? c.dir * 2.8 : 0);
          const aheadZ = cz + (c.axis === 'v' ? c.dir * 2.8 : 0);
          pl.position.set(aheadX, 1.05, aheadZ);
          pl.intensity = 16 * nightBoost;
        } else {
          pl.intensity = 0;
        }
      });

      playerNightLight.position.set(me.x * WORLD_SCALE, 2.4, me.y * WORLD_SCALE);
      playerNightLight.intensity = 0;
      if (normalizeMapTerrainTheme(state.mapTheme) === 'river_split') {
        yachtPointLight.position.set(80, 3.6, (getRiverCenterYAtX(1600) - 24) * WORLD_SCALE);
        yachtPointLight.intensity = 24 * nightBoost;
      } else {
        yachtPointLight.intensity = 0;
      }
      interiorPointLights.forEach((pl) => {
        pl.intensity = 0;
      });
    } else if (!inNeighborhood && lighting.isNight) {
      lampPointLights.forEach((pl) => {
        pl.intensity = 0;
      });
      buildingPointLights.forEach((pl) => {
        pl.intensity = 0;
      });
      carPointLights.forEach((pl) => {
        pl.intensity = 0;
      });
      playerNightLight.intensity = 0;
      yachtPointLight.intensity = 0;
      if (me.scene === 'house') {
        interiorPointLights[0].color.set('#FFE4A0');
        interiorPointLights[0].position.set(28, 7.5, 16);
        interiorPointLights[0].intensity = 22;
        interiorPointLights[1].color.set('#FFD98A');
        interiorPointLights[1].position.set(28, 7.5, 31);
        interiorPointLights[1].intensity = 22;
      } else {
        interiorPointLights[0].color.set('#FFE082');
        interiorPointLights[0].position.set(6.82, 3.2, 2.2);
        interiorPointLights[0].intensity = 16;
        interiorPointLights[1].color.set('#FFE8B3');
        interiorPointLights[1].position.set(20, 6.2, 11);
        interiorPointLights[1].intensity = 14;
      }
    } else {
      lampPointLights.forEach((pl) => {
        pl.intensity = 0;
      });
      buildingPointLights.forEach((pl) => {
        pl.intensity = 0;
      });
      carPointLights.forEach((pl) => {
        pl.intensity = 0;
      });
      playerNightLight.intensity = 0;
      yachtPointLight.intensity = 0;
      interiorPointLights.forEach((pl) => {
        pl.intensity = 0;
      });
    }

    // Update weather particles around camera target
    if (weatherParticles.length > 0) {
      weatherGroup.position.set(camState.targetX, 0, camState.targetZ);
      weatherParticles.forEach((wp) => {
        if (weatherMode === 'rain' || weatherMode === 'thunder') {
          wp.mesh.position.y -= deltaSec * 22;
          if (wp.mesh.position.y < 0.2) wp.mesh.position.y = 16;
        } else if (weatherMode === 'snow') {
          wp.mesh.position.y -= deltaSec * 2.5;
          wp.mesh.position.x += Math.sin(nowMs * 0.002 + wp.offset) * deltaSec * 0.8;
          if (wp.mesh.position.y < 0.2) wp.mesh.position.y = 16;
        } else if (weatherMode === 'fireflies') {
          wp.mesh.position.y = 1.6 + Math.sin(nowMs * 0.003 + wp.offset) * 0.9;
        }
      });
    }

    renderer.render(scene, activeCamera);

    // 7. Project 3D floating labels cleanly onto HTML overlay (dirty-checked DOM writes)
    if (labelLayerEl) {
      const totalLabels = labelTargets.length + dynamicLabels.length;
      const viewW = window.innerWidth;
      const viewH = window.innerHeight;
      while (labelLayerEl.children.length < totalLabels) {
        const el = document.createElement('div');
        el.className = 'world-float-label';
        labelLayerEl.appendChild(el);
      }
      for (let i = 0; i < labelLayerEl.children.length; i++) {
        const el = labelLayerEl.children[i];
        if (i >= totalLabels) {
          if (el._prevDisp !== 'none') {
            el.style.display = 'none';
            el._prevDisp = 'none';
          }
          continue;
        }
        const lbl = i < labelTargets.length ? labelTargets[i] : dynamicLabels[i - labelTargets.length];
        projVec.set(lbl.x, lbl.y, lbl.z).project(activeCamera);
        if (projVec.z > 1 || projVec.x < -1.15 || projVec.x > 1.15 || projVec.y < -1.15 || projVec.y > 1.15) {
          if (el._prevDisp !== 'none') {
            el.style.display = 'none';
            el._prevDisp = 'none';
          }
          continue;
        }
        const sx = (projVec.x * 0.5 + 0.5) * viewW;
        const sy = (-projVec.y * 0.5 + 0.5) * viewH;
        if (el._prevDisp !== 'block') {
          el.style.display = 'block';
          el._prevDisp = 'block';
        }
        if (el._prevLeft === undefined || Math.abs(sx - el._prevLeft) >= 0.5) {
          el.style.left = `${sx.toFixed(1)}px`;
          el._prevLeft = sx;
        }
        if (el._prevTop === undefined || Math.abs(sy - el._prevTop) >= 0.5) {
          el.style.top = `${sy.toFixed(1)}px`;
          el._prevTop = sy;
        }
        if (el.textContent !== lbl.text) el.textContent = lbl.text;
        const cls =
          lbl.kind === 'name-me'
            ? 'world-float-label world-name-pill me'
            : lbl.kind === 'name-host'
              ? 'world-float-label world-name-pill host'
              : lbl.kind === 'name-visitor'
                ? 'world-float-label world-name-pill visitor'
                : lbl.kind === 'name'
                  ? 'world-float-label world-name-pill'
                  : lbl.kind === 'speech-eng'
                    ? 'world-float-label world-speech-bubble eng'
                    : lbl.kind === 'speech-veh'
                      ? 'world-float-label world-speech-bubble veh'
                      : lbl.kind === 'speech'
                        ? 'world-float-label world-speech-bubble'
                        : lbl.kind === 'live'
                          ? 'world-float-label world-live-banner'
                          : lbl.kind === 'lobby'
                            ? 'world-float-label world-live-banner lobby'
                            : 'world-float-label world-building-sign';
        if (el.className !== cls) el.className = cls;
      }
    }
  }

  function setCameraMode(nextMode) {
    const resolved = nextMode === 'perspective' ? 'perspective' : 'ortho';
    camState.mode = resolved;
    camState.targetPitch = resolved === 'perspective' ? 0.5 : Math.PI / 4;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(CAMERA_MODE_STORAGE_KEY, resolved);
      }
    } catch {
      // ignore
    }
    resize();
    return resolved;
  }

  return {
    THREE,
    camState,
    resize,
    raycastGround,
    renderFrame,
    getCameraMode() {
      return camState.mode;
    },
    setCameraMode,
    toggleCameraMode() {
      return setCameraMode(camState.mode === 'perspective' ? 'ortho' : 'perspective');
    },
    setZoom(nextZoom) {
      camState.targetZoom = Math.max(0.55, Math.min(2.2, nextZoom));
    },
    resetCamera() {
      camState.targetYaw = Math.PI / 4;
      camState.targetPitch = camState.mode === 'perspective' ? 0.5 : Math.PI / 4;
      camState.panX = 0;
      camState.panZ = 0;
      camState.targetZoom = 1.0;
    },
    dispose() {
      mats.disposeAll();
      Object.values(textures).forEach((t) => t.dispose());
      skyDome.mesh.geometry.dispose();
      skyDome.mat.dispose();
      leaderTex.dispose();
      ledBoards.forEach((b) => {
        b.tex.dispose();
        b.headerTex.dispose();
      });
      robotBannerCache.forEach((b) => b.tex.dispose());
      robotBannerCache.clear();
      chargingDroneEntries.forEach((cEntry) => {
        if (cEntry.mesh?.userData?.brandMat) cEntry.mesh.userData.brandMat.dispose();
        if (cEntry.mesh?.userData?.plateGeo) cEntry.mesh.userData.plateGeo.dispose();
      });
      chargingDroneEntries.clear();
      _petGeoCache.forEach((g) => g.dispose());
      _petGeoCache.clear();
      renderer.dispose();
    },
  };
}
