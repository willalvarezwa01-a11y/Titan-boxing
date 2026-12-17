import * as THREE from 'three';
import { BoxerAppearance, BoxerProfile } from '../types/boxing';
import {
  createBoxerFaceTexture,
  createContactShadowTexture,
  createGloveTexture,
  createHandWrapTexture,
  createLeatherBumpTexture,
  createRingApronBannerTexture,
  createRingCanvasTexture,
  createSkinBumpTexture,
  createSpotlightBeamTexture,
  createTorsoSkinTexture,
  createTrunksTexture,
} from './textures';

export interface FirstPersonArmsRig {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftGloveMesh: THREE.Mesh;
  rightGloveMesh: THREE.Mesh;
}

export interface OpponentRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftGlove: THREE.Mesh;
  rightGlove: THREE.Mesh;
  leftGloveMat: THREE.MeshPhysicalMaterial;
  rightGloveMat: THREE.MeshPhysicalMaterial;
  shadowPlane: THREE.Mesh;
}

/**
 * Sculpts an organic anatomical cranium & facial structure (brow ridge, recessed eye sockets,
 * cheekbones, and tapered jawline) with UV u=0.5 centered forward (+Z).
 */
function buildSculptedHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.118, 36, 28, -Math.PI / 2, Math.PI * 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Cranial proportions
    x *= 0.87;
    y *= 1.09;
    z *= 0.96;

    // Taper lower jaw & project chin slightly forward
    if (y < -0.015) {
      const jawT = Math.min(1, (-y - 0.015) / 0.11);
      x *= 1 - jawT * 0.34;
      if (z > 0.01) {
        z += jawT * 0.018;
      }
    }

    // Brow ridge protrusion
    if (z > 0.055 && y > 0.018 && y < 0.048 && Math.abs(x) < 0.068) {
      const browW = Math.cos((x / 0.068) * (Math.PI / 2));
      z += 0.009 * browW;
    }

    // Recessed orbital eye sockets
    const eyeDistL = Math.hypot(x + 0.038, y - 0.008);
    const eyeDistR = Math.hypot(x - 0.038, y - 0.008);
    const eyeDist = Math.min(eyeDistL, eyeDistR);
    if (z > 0.065 && eyeDist < 0.028) {
      const socketDepth = 1 - eyeDist / 0.028;
      z -= 0.008 * socketDepth;
    }

    // Sculpted zygomatic cheekbones
    const cheekDistL = Math.hypot(x + 0.052, y + 0.022);
    const cheekDistR = Math.hypot(x - 0.052, y + 0.022);
    const cheekDist = Math.min(cheekDistL, cheekDistR);
    if (z > 0.045 && cheekDist < 0.032) {
      z += 0.007 * (1 - cheekDist / 0.032);
    }

    // Narrow temple slightly
    if (y > 0.01 && Math.abs(x) > 0.078 && z > -0.02) {
      x *= 0.94;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts organic torso LatheGeometry from narrow athletic waist up to broad lats & clavicles.
 * u=0.5 faces +Z (front of chest/abs).
 */
function buildSculptedTorsoGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.168, 0.01),
    new THREE.Vector2(0.172, 0.09),
    new THREE.Vector2(0.184, 0.17),
    new THREE.Vector2(0.205, 0.25),
    new THREE.Vector2(0.232, 0.34),
    new THREE.Vector2(0.244, 0.41),
    new THREE.Vector2(0.228, 0.46),
    new THREE.Vector2(0.145, 0.505),
    new THREE.Vector2(0.078, 0.53),
  ];
  const geo = new THREE.LatheGeometry(pts, 32, Math.PI, Math.PI * 2);
  geo.scale(1.14, 1.0, 0.72);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts tapered championship trunks with flared leg hem & waistband, u=0.5 facing +Z.
 */
function buildSculptedTrunksGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.218, -0.15),
    new THREE.Vector2(0.216, -0.06),
    new THREE.Vector2(0.208, 0.03),
    new THREE.Vector2(0.198, 0.08),
    new THREE.Vector2(0.204, 0.135),
    new THREE.Vector2(0.175, 0.145),
    new THREE.Vector2(0.01, 0.145),
  ];
  const geo = new THREE.LatheGeometry(pts, 30, Math.PI, Math.PI * 2);
  geo.scale(1.1, 1.0, 0.78);
  geo.computeVertexNormals();
  return geo;
}

function buildOrganicLimbGeometry(
  points: Array<[number, number]>,
  segments = 20,
): THREE.BufferGeometry {
  const vecs = points.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(vecs, segments);
  geo.computeVertexNormals();
  return geo;
}

export function createBoxingRingArena(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
) {
  const arenaGroup = new THREE.Group();

  const canvasTex = createRingCanvasTexture(renderer);
  const apronTex = createRingApronBannerTexture(renderer);
  const beamTex = createSpotlightBeamTexture();

  // 1. Ring mat (top surface at y = 0)
  const matGeo = new THREE.BoxGeometry(6.6, 0.24, 6.6);
  const matMaterial = new THREE.MeshStandardMaterial({
    map: canvasTex,
    roughness: 0.84,
    metalness: 0.04,
  });
  const ringMat = new THREE.Mesh(matGeo, matMaterial);
  ringMat.position.set(0, -0.12, 0);
  ringMat.receiveShadow = true;
  arenaGroup.add(ringMat);

  // Ring apron skirt with championship LED banner
  const apronGeo = new THREE.BoxGeometry(6.95, 1.0, 6.95);
  const apronBannerMat = new THREE.MeshStandardMaterial({
    map: apronTex,
    emissive: 0x3b2608,
    emissiveMap: apronTex,
    emissiveIntensity: 0.45,
    roughness: 0.45,
    metalness: 0.2,
  });
  const apron = new THREE.Mesh(apronGeo, apronBannerMat);
  apron.position.set(0, -0.74, 0);
  arenaGroup.add(apron);

  // Gold apron trim
  const trimGeo = new THREE.BoxGeometry(7.02, 0.09, 7.02);
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.28,
    metalness: 0.88,
  });
  const apronTrim = new THREE.Mesh(trimGeo, trimMat);
  apronTrim.position.set(0, -0.26, 0);
  arenaGroup.add(apronTrim);

  // Stadium floor surrounding the ring
  const floorGeo = new THREE.CircleGeometry(42, 48);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x07080c,
    roughness: 0.92,
    metalness: 0.05,
  });
  const arenaFloor = new THREE.Mesh(floorGeo, floorMat);
  arenaFloor.rotation.x = -Math.PI / 2;
  arenaFloor.position.y = -1.24;
  arenaGroup.add(arenaFloor);

  // 2. Corner posts and cushioned corner pads
  const corners: Array<{ x: number; z: number; color: number }> = [
    { x: -3.22, z: -3.22, color: 0xdc2626 },
    { x: 3.22, z: 3.22, color: 0x2563eb },
    { x: 3.22, z: -3.22, color: 0xf8fafc },
    { x: -3.22, z: 3.22, color: 0xf8fafc },
  ];

  const postGeo = new THREE.CylinderGeometry(0.085, 0.095, 1.56, 16);
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.85,
    roughness: 0.22,
  });
  const padGeo = new THREE.CylinderGeometry(0.148, 0.148, 1.15, 16);

  corners.forEach((c) => {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(c.x, 0.72, c.z);
    post.castShadow = true;
    arenaGroup.add(post);

    const padMat = new THREE.MeshPhysicalMaterial({
      color: c.color,
      roughness: 0.38,
      metalness: 0.06,
      clearcoat: 0.28,
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(c.x * 0.94, 0.72, c.z * 0.94);
    pad.castShadow = true;
    arenaGroup.add(pad);
  });

  // 3. Four tiers of taut ring ropes
  const ropeHeights = [0.36, 0.68, 1.0, 1.32];
  const ropeColors = [0xdc2626, 0xf8fafc, 0xf8fafc, 0x2563eb];
  const ropeGeoH = new THREE.CylinderGeometry(0.024, 0.024, 6.44, 12);

  ropeHeights.forEach((h, idx) => {
    const ropeMat = new THREE.MeshStandardMaterial({
      color: ropeColors[idx],
      roughness: 0.5,
      metalness: 0.08,
    });

    [-3.18, 3.18].forEach((zPos) => {
      const r = new THREE.Mesh(ropeGeoH, ropeMat);
      r.rotation.z = Math.PI / 2;
      r.position.set(0, h, zPos);
      arenaGroup.add(r);
    });

    [-3.18, 3.18].forEach((xPos) => {
      const r = new THREE.Mesh(ropeGeoH, ropeMat);
      r.rotation.x = Math.PI / 2;
      r.position.set(xPos, h, 0);
      arenaGroup.add(r);
    });
  });

  // 4. Overhead championship lighting truss & volumetric spotlight beams
  const trussGroup = new THREE.Group();
  trussGroup.position.set(0, 6.2, 0);
  const trussMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.85,
    roughness: 0.28,
  });
  const trussBarGeo = new THREE.BoxGeometry(7.6, 0.22, 0.22);
  [-3.6, 3.6].forEach((z) => {
    const bar = new THREE.Mesh(trussBarGeo, trussMat);
    bar.position.z = z;
    trussGroup.add(bar);
  });
  [-3.6, 3.6].forEach((x) => {
    const bar = new THREE.Mesh(trussBarGeo, trussMat);
    bar.rotation.y = Math.PI / 2;
    bar.position.x = x;
    trussGroup.add(bar);
  });

  const lampGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.16, 12);
  const lampEmissive = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xffeedd,
    emissiveIntensity: 3.2,
    roughness: 0.2,
  });
  for (let i = -2; i <= 2; i++) {
    const lamp1 = new THREE.Mesh(lampGeo, lampEmissive);
    lamp1.position.set(i * 1.4, -0.15, -3.6);
    trussGroup.add(lamp1);

    const lamp2 = new THREE.Mesh(lampGeo, lampEmissive);
    lamp2.position.set(i * 1.4, -0.15, 3.6);
    trussGroup.add(lamp2);
  }
  arenaGroup.add(trussGroup);

  const beamGeo = new THREE.ConeGeometry(3.2, 6.2, 24, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    color: 0xfff3d6,
    transparent: true,
    opacity: 0.11,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mainBeam = new THREE.Mesh(beamGeo, beamMat);
  mainBeam.position.set(0, 3.1, -0.25);
  arenaGroup.add(mainBeam);

  // 5. Stadium seating tiers & instanced spectators
  const tierMat = new THREE.MeshStandardMaterial({
    color: 0x0b0d13,
    roughness: 0.9,
    metalness: 0.08,
  });
  for (let t = 0; t < 4; t++) {
    const radius = 9.5 + t * 3.8;
    const tierGeo = new THREE.CylinderGeometry(
      radius + 2.6,
      radius,
      1.6,
      32,
      1,
      true,
    );
    const tier = new THREE.Mesh(tierGeo, tierMat);
    tier.material.side = THREE.DoubleSide;
    tier.position.y = -0.3 + t * 1.5;
    arenaGroup.add(tier);
  }

  const specGeo = new THREE.BoxGeometry(0.42, 0.72, 0.3);
  const specMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
  });
  const spectatorCount = 200;
  const spectators = new THREE.InstancedMesh(specGeo, specMat, spectatorCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < spectatorCount; i++) {
    const tier = i % 3;
    const angle = (i / spectatorCount) * Math.PI * 2 + tier * 0.13;
    const r = 9.8 + tier * 3.6 + (Math.random() - 0.5) * 0.9;
    dummy.position.set(
      Math.cos(angle) * r,
      0.2 + tier * 1.45,
      Math.sin(angle) * r,
    );
    dummy.rotation.y = -angle + Math.PI / 2;
    const s = 0.85 + Math.random() * 0.3;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    spectators.setMatrixAt(i, dummy.matrix);
  }
  spectators.computeBoundingSphere();
  arenaGroup.add(spectators);

  scene.add(arenaGroup);
  return arenaGroup;
}

export function createFirstPersonArms(
  renderer: THREE.WebGLRenderer,
  playerAppearance?: BoxerAppearance,
): FirstPersonArmsRig {
  const root = new THREE.Group();
  const leatherBump = createLeatherBumpTexture();
  const skinBump = createSkinBumpTexture();

  const skinHex = playerAppearance?.skinHex ?? 0xb9825d;
  const wrapHex = playerAppearance?.wrapHex ?? 0xe7e5e4;
  const glovePrimary = playerAppearance?.glovePrimary ?? 0xb91c1c;
  const gloveAccent = playerAppearance?.gloveAccent ?? 0xf59e0b;
  const brandName = playerAppearance?.brandName ?? 'TITAN PRO';

  const wrapTex = createHandWrapTexture(renderer, wrapHex);
  const gloveTex = createGloveTexture(
    renderer,
    glovePrimary,
    gloveAccent,
    brandName,
  );

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinHex,
    roughness: 0.4,
    metalness: 0.03,
    clearcoat: 0.34,
    clearcoatRoughness: 0.32,
    bumpMap: skinBump,
    bumpScale: 0.006,
  });

  const wrapMat = new THREE.MeshStandardMaterial({
    map: wrapTex,
    roughness: 0.84,
    metalness: 0.02,
  });

  const gloveMat = new THREE.MeshPhysicalMaterial({
    map: gloveTex,
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.58,
    clearcoatRoughness: 0.2,
    bumpMap: leatherBump,
    bumpScale: 0.014,
  });

  const cuffAccentMat = new THREE.MeshPhysicalMaterial({
    color: gloveAccent,
    roughness: 0.26,
    metalness: 0.55,
    clearcoat: 0.4,
  });

  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.25,
    metalness: 0.82,
  });

  // Sculpted organic forearm (lathe from elbow to wrist)
  const forearmGeo = buildOrganicLimbGeometry(
    [
      [0.072, -0.21],
      [0.076, -0.1],
      [0.068, 0.02],
      [0.056, 0.14],
      [0.052, 0.21],
    ],
    22,
  );

  function buildSingleArm(isRight: boolean): {
    armGroup: THREE.Group;
    gloveMesh: THREE.Mesh;
  } {
    const arm = new THREE.Group();
    const mirror = isRight ? 1 : -1;

    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.rotation.x = -Math.PI / 2;
    forearm.position.set(0, -0.02, 0.22);
    forearm.castShadow = true;
    arm.add(forearm);

    // Wrist hand-wrap band
    const wrapGeo = new THREE.CylinderGeometry(0.054, 0.056, 0.11, 20);
    const wrap = new THREE.Mesh(wrapGeo, wrapMat);
    wrap.rotation.x = Math.PI / 2;
    wrap.position.set(0, -0.01, 0.04);
    arm.add(wrap);

    // Glove leather cuff & branded strap
    const cuffGeo = new THREE.CylinderGeometry(0.069, 0.063, 0.12, 20);
    const cuff = new THREE.Mesh(cuffGeo, cuffAccentMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, 0, -0.02);
    arm.add(cuff);

    const plateGeo = new THREE.BoxGeometry(0.064, 0.014, 0.046);
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(0, 0.067, -0.02);
    arm.add(plate);

    // Main padded boxing glove dome with brand label oriented toward player POV
    const gloveGeo = new THREE.SphereGeometry(
      0.106,
      28,
      22,
      -Math.PI / 2,
      Math.PI * 2,
    );
    gloveGeo.rotateX(-0.65);
    const gloveMesh = new THREE.Mesh(gloveGeo, gloveMat);
    gloveMesh.scale.set(0.95, 0.87, 1.28);
    gloveMesh.position.set(0, 0.01, -0.14);
    gloveMesh.castShadow = true;
    arm.add(gloveMesh);

    // Knuckle ridge pad
    const knuckleGeo = new THREE.SphereGeometry(0.075, 18, 14);
    knuckleGeo.scale(1.06, 0.72, 0.74);
    const knuckle = new THREE.Mesh(knuckleGeo, gloveMat);
    knuckle.position.set(0, 0.032, -0.22);
    arm.add(knuckle);

    // Tucked thumb pocket
    const thumbGeo = new THREE.CapsuleGeometry(0.032, 0.062, 8, 12);
    const thumb = new THREE.Mesh(thumbGeo, gloveMat);
    thumb.position.set(-mirror * 0.088, 0.01, -0.12);
    thumb.rotation.x = Math.PI / 2.2;
    thumb.rotation.z = mirror * 0.25;
    arm.add(thumb);

    return { armGroup: arm, gloveMesh };
  }

  const left = buildSingleArm(false);
  const right = buildSingleArm(true);

  left.armGroup.position.set(-0.27, -0.24, -0.44);
  right.armGroup.position.set(0.27, -0.24, -0.44);

  root.add(left.armGroup);
  root.add(right.armGroup);

  return {
    root,
    leftArm: left.armGroup,
    rightArm: right.armGroup,
    leftGloveMesh: left.gloveMesh,
    rightGloveMesh: right.gloveMesh,
  };
}

export function createOpponentBoxer(
  boxer: BoxerProfile,
  renderer: THREE.WebGLRenderer,
): OpponentRig {
  const { appearance } = boxer;
  const leatherBump = createLeatherBumpTexture();
  const skinBump = createSkinBumpTexture();
  const wrapTex = createHandWrapTexture(renderer, appearance.wrapHex ?? 0xe7e5e4);
  const shadowTex = createContactShadowTexture();
  const faceTex = createBoxerFaceTexture(renderer, appearance);
  const torsoTex = createTorsoSkinTexture(renderer, appearance);
  const trunksTex = createTrunksTexture(renderer, appearance);
  const gloveTex = createGloveTexture(
    renderer,
    appearance.glovePrimary,
    appearance.gloveAccent,
    appearance.brandName ?? 'TITAN',
  );

  const root = new THREE.Group();
  root.scale.set(
    appearance.bulkScale,
    appearance.heightScale,
    appearance.bulkScale,
  );

  // Contact shadow grounded at y = 0.01
  const shadowGeo = new THREE.PlaneGeometry(1.48, 1.48);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.012;
  root.add(shadowPlane);

  // Sweat-sheen PBR skin material (limbs, neck, ears)
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: appearance.skinHex,
    roughness: 0.4,
    metalness: 0.02,
    clearcoat: 0.36,
    clearcoatRoughness: 0.32,
    bumpMap: skinBump,
    bumpScale: 0.005,
  });

  // Mapped torso anatomy material (pecs, abs, sweat, tattoos)
  const torsoMat = new THREE.MeshPhysicalMaterial({
    map: torsoTex,
    color: 0xffffff,
    roughness: 0.38,
    metalness: 0.02,
    clearcoat: 0.42,
    clearcoatRoughness: 0.28,
    bumpMap: skinBump,
    bumpScale: 0.005,
  });

  // Mapped realistic sculpted face material
  const faceMat = new THREE.MeshPhysicalMaterial({
    map: faceTex,
    color: 0xffffff,
    roughness: 0.44,
    metalness: 0.02,
    clearcoat: 0.28,
    clearcoatRoughness: 0.36,
    bumpMap: skinBump,
    bumpScale: 0.004,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: appearance.hairHex,
    roughness: 0.86,
    metalness: 0.02,
  });

  // Mapped satin trunks with brand waistband & patterns
  const trunksMat = new THREE.MeshPhysicalMaterial({
    map: trunksTex,
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.14,
    sheen: 0.72,
    sheenRoughness: 0.36,
  });

  const leftGloveMat = new THREE.MeshPhysicalMaterial({
    map: gloveTex,
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.56,
    clearcoatRoughness: 0.2,
    bumpMap: leatherBump,
    bumpScale: 0.014,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const rightGloveMat = leftGloveMat.clone();

  const gloveAccentMat = new THREE.MeshStandardMaterial({
    color: appearance.gloveAccent,
    roughness: 0.3,
    metalness: 0.42,
  });

  const wrapMat = new THREE.MeshStandardMaterial({
    map: wrapTex,
    roughness: 0.85,
  });

  const bootMat = new THREE.MeshStandardMaterial({
    color: appearance.bootHex,
    roughness: 0.45,
    metalness: 0.12,
  });

  // Pelvis pivot
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.94, 0);
  root.add(pelvis);

  const trunksGeo = buildSculptedTrunksGeometry();
  const trunks = new THREE.Mesh(trunksGeo, trunksMat);
  trunks.castShadow = true;
  pelvis.add(trunks);

  const thighGeo = buildOrganicLimbGeometry(
    [
      [0.068, -0.22],
      [0.078, -0.1],
      [0.092, 0.04],
      [0.098, 0.18],
      [0.088, 0.22],
    ],
    18,
  );
  const calfGeo = buildOrganicLimbGeometry(
    [
      [0.045, -0.18],
      [0.056, -0.05],
      [0.072, 0.06],
      [0.065, 0.18],
    ],
    18,
  );
  const shortLegGeo = buildOrganicLimbGeometry(
    [
      [0.108, -0.11],
      [0.102, 0.0],
      [0.106, 0.1],
    ],
    18,
  );

  const trunkBaseMat = new THREE.MeshPhysicalMaterial({
    color: appearance.trunksPrimary,
    roughness: 0.34,
    metalness: 0.12,
    sheen: 0.65,
  });
  const trunkStripeMat = new THREE.MeshStandardMaterial({
    color: appearance.trunksAccent,
    roughness: 0.34,
    metalness: 0.32,
  });

  function buildLeg(side: number): THREE.Group {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.125, -0.08, 0);

    const thigh = new THREE.Mesh(thighGeo, skinMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const shortLeg = new THREE.Mesh(shortLegGeo, trunkBaseMat);
    shortLeg.position.y = -0.1;
    legGroup.add(shortLeg);

    const stripeGeo = new THREE.BoxGeometry(0.02, 0.2, 0.046);
    const stripe = new THREE.Mesh(stripeGeo, trunkStripeMat);
    stripe.position.set(side * 0.101, -0.1, 0);
    legGroup.add(stripe);

    const calf = new THREE.Mesh(calfGeo, skinMat);
    calf.position.y = -0.58;
    calf.castShadow = true;
    legGroup.add(calf);

    const bootGeo = new THREE.CylinderGeometry(0.054, 0.05, 0.18, 16);
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.y = -0.76;
    legGroup.add(boot);

    const shoeGeo = new THREE.CapsuleGeometry(0.046, 0.11, 6, 12);
    const shoe = new THREE.Mesh(shoeGeo, bootMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.scale.set(1.05, 1.0, 0.72);
    shoe.position.set(0, -0.83, 0.045);
    shoe.castShadow = true;
    legGroup.add(shoe);

    return legGroup;
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  pelvis.add(leftLeg);
  pelvis.add(rightLeg);

  // Torso pivot
  const torso = new THREE.Group();
  torso.position.set(0, 0.12, 0);
  pelvis.add(torso);

  const torsoGeo = buildSculptedTorsoGeometry();
  const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
  torsoMesh.castShadow = true;
  torso.add(torsoMesh);

  // Sculpted pectoral volume caps (subtle 3D depth underneath mapped torso texture)
  [-0.082, 0.082].forEach((px) => {
    const pecGeo = new THREE.SphereGeometry(0.09, 16, 12);
    pecGeo.scale(1.06, 0.74, 0.52);
    const pec = new THREE.Mesh(pecGeo, skinMat);
    pec.position.set(px, 0.365, 0.125);
    torso.add(pec);
  });

  // Muscular neck tapering smoothly into trapezius
  const neckGeo = buildOrganicLimbGeometry(
    [
      [0.088, -0.06],
      [0.072, 0.0],
      [0.068, 0.06],
    ],
    18,
  );
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.set(0, 0.53, 0.008);
  torso.add(neck);

  // Sculpted Realistic Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.645, 0.02);
  torso.add(headGroup);

  const craniumGeo = buildSculptedHeadGeometry();
  const cranium = new THREE.Mesh(craniumGeo, faceMat);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Sculpted nose bridge & tip
  const noseGeo = new THREE.CapsuleGeometry(0.013, 0.028, 6, 10);
  const nose = new THREE.Mesh(noseGeo, skinMat);
  nose.rotation.x = -0.32;
  nose.position.set(0, -0.006, 0.114);
  headGroup.add(nose);

  // Sculpted ears
  [-0.099, 0.099].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), skinMat);
    ear.scale.set(0.45, 1.08, 0.7);
    ear.position.set(ex, -0.005, -0.005);
    headGroup.add(ear);
  });

  // Hair geometry matching style
  if (appearance.hairStyle === 'fade' || appearance.hairStyle === 'bushy_top') {
    const hHeight = appearance.hairStyle === 'bushy_top' ? 0.058 : 0.036;
    const hairTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.094, 0.098, hHeight, 22),
      hairMat,
    );
    hairTop.scale.set(0.92, 1, 1.02);
    hairTop.position.set(0, 0.098, -0.008);
    headGroup.add(hairTop);
  } else if (
    appearance.hairStyle === 'short_crop' ||
    appearance.hairStyle === 'parted'
  ) {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.119,
        24,
        16,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.48,
      ),
      hairMat,
    );
    hairCap.scale.set(0.89, 1.08, 0.98);
    hairCap.position.set(0, 0.008, -0.004);
    headGroup.add(hairCap);
  }

  // Sculpted 3D beard volume only for heavy beards (face texture draws stubble/mustache/goatee cleanly)
  if (appearance.beardStyle === 'full_short') {
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 18, 12, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.52),
      hairMat,
    );
    beard.scale.set(0.95, 0.95, 1.05);
    beard.position.set(0, -0.055, 0.038);
    headGroup.add(beard);
  }

  // Sculpted organic arm segments
  const upperArmGeo = buildOrganicLimbGeometry(
    [
      [0.054, -0.14],
      [0.066, -0.02],
      [0.068, 0.06],
      [0.062, 0.14],
    ],
    18,
  );
  const forearmGeo = buildOrganicLimbGeometry(
    [
      [0.04, -0.12],
      [0.046, -0.03],
      [0.055, 0.05],
      [0.052, 0.12],
    ],
    18,
  );

  function buildArm(
    side: number,
    armGloveMat: THREE.MeshPhysicalMaterial,
  ): {
    shoulder: THREE.Group;
    elbow: THREE.Group;
    glove: THREE.Mesh;
  } {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.305, 0.43, 0);

    const delt = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 14), skinMat);
    delt.scale.set(1.0, 1.08, 0.94);
    shoulder.add(delt);

    const upperArm = new THREE.Mesh(upperArmGeo, skinMat);
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    elbow.add(forearm);

    const wrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.043, 0.07, 16),
      wrapMat,
    );
    wrap.position.y = -0.23;
    elbow.add(wrap);

    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.053, 0.08, 16),
      gloveAccentMat,
    );
    cuff.position.y = -0.27;
    elbow.add(cuff);

    const gloveGeo = new THREE.SphereGeometry(
      0.092,
      20,
      16,
      -Math.PI / 2,
      Math.PI * 2,
    );
    gloveGeo.scale(0.95, 1.22, 0.95);
    const glove = new THREE.Mesh(gloveGeo, armGloveMat);
    glove.position.y = -0.36;
    glove.castShadow = true;
    elbow.add(glove);

    return { shoulder, elbow, glove };
  }

  const leftArm = buildArm(-1, leftGloveMat);
  const rightArm = buildArm(1, rightGloveMat);
  torso.add(leftArm.shoulder);
  torso.add(rightArm.shoulder);

  return {
    root,
    pelvis,
    torso,
    headGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftLeg,
    rightLeg,
    leftGlove: leftArm.glove,
    rightGlove: rightArm.glove,
    leftGloveMat,
    rightGloveMat,
    shadowPlane,
  };
}
