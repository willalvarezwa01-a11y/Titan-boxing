import * as THREE from 'three';
import { BoxerAppearance } from '../types/boxing';

function hexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function rgbStr(rgb: [number, number, number], mul = 1, alpha = 1): string {
  const r = Math.max(0, Math.min(255, Math.round(rgb[0] * mul)));
  const g = Math.max(0, Math.min(255, Math.round(rgb[1] * mul)));
  const b = Math.max(0, Math.min(255, Math.round(rgb[2] * mul)));
  return alpha < 1 ? `rgba(${r},${g},${b},${alpha})` : `rgb(${r},${g},${b})`;
}

export function createRingCanvasTexture(
  renderer: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b2230';
  ctx.fillRect(0, 0, 1024, 1024);

  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < 1024; y += 3) {
    ctx.fillRect(0, y, 1024, 1);
  }
  for (let x = 0; x < 1024; x += 3) {
    ctx.fillRect(x, 0, 1, 1024);
  }

  const spotGrad = ctx.createRadialGradient(512, 512, 80, 512, 512, 540);
  spotGrad.addColorStop(0, 'rgba(255, 255, 255, 0.09)');
  spotGrad.addColorStop(1, 'rgba(0, 0, 0, 0.36)');
  ctx.fillStyle = spotGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 10;
  ctx.strokeRect(54, 54, 916, 916);

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(76, 76, 872, 872);

  ctx.fillStyle = 'rgba(220, 38, 38, 0.28)';
  ctx.beginPath();
  ctx.moveTo(54, 54);
  ctx.lineTo(220, 54);
  ctx.lineTo(54, 220);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(37, 99, 235, 0.28)';
  ctx.beginPath();
  ctx.moveTo(970, 970);
  ctx.lineTo(804, 970);
  ctx.lineTo(970, 804);
  ctx.closePath();
  ctx.fill();

  const cx = 512;
  const cy = 512;
  const grad = ctx.createRadialGradient(cx, cy, 30, cx, cy, 225);
  grad.addColorStop(0, 'rgba(245, 158, 11, 0.28)');
  grad.addColorStop(0.65, 'rgba(245, 158, 11, 0.09)');
  grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 225, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 180, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.9)';
  ctx.font = '800 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TITANS', 0, -14);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.font = '700 22px sans-serif';
  ctx.fillText('CHAMPIONSHIP BOXING', 0, 32);
  ctx.restore();

  for (let i = 0; i < 85; i++) {
    const sx = 240 + Math.random() * 544;
    const sy = 240 + Math.random() * 544;
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.fillRect(sx, sy, 6 + Math.random() * 20, 2 + Math.random() * 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export function createRingApronBannerTexture(
  renderer: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 1024, 192);

  const g = ctx.createLinearGradient(0, 0, 1024, 0);
  g.addColorStop(0, '#111827');
  g.addColorStop(0.5, '#1e293b');
  g.addColorStop(1, '#111827');
  ctx.fillStyle = g;
  ctx.fillRect(0, 24, 1024, 144);

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 16, 1024, 6);
  ctx.fillRect(0, 170, 1024, 6);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CLASH OF TITANS  ·  BOXING', 512, 96);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export function createSpotlightBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255, 244, 214, 0.35)');
  grad.addColorStop(0.45, 'rgba(255, 244, 214, 0.12)');
  grad.addColorStop(1, 'rgba(255, 244, 214, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  return new THREE.CanvasTexture(canvas);
}

export function createSkinBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 112 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function createLeatherBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 5500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 96 + Math.floor(Math.random() * 68);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = '#505050';
  ctx.setLineDash([5, 4]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function createHandWrapTexture(
  renderer: THREE.WebGLRenderer,
  wrapHex = 0xe7e5e4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const rgb = hexToRgb(wrapHex);
  ctx.fillStyle = rgbStr(rgb, 1);
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = rgbStr(rgb, 0.8);
  ctx.lineWidth = 5;
  for (let i = -256; i < 512; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 122);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  return new THREE.CanvasTexture(canvas);
}

/**
 * 512x512 Anatomical Boxer Face Texture mapped onto SphereGeometry (face forward at U=0.75 or U=0.5).
 * We orient sphere Y-rotation so front of face is at U = 0.5 (x = 256)!
 */
export function createBoxerFaceTexture(
  renderer: THREE.WebGLRenderer,
  appearance: BoxerAppearance,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const skin = hexToRgb(appearance.skinHex);
  const hair = hexToRgb(appearance.hairHex);

  // Base skin tone
  ctx.fillStyle = rgbStr(skin, 1);
  ctx.fillRect(0, 0, 512, 512);

  // Subtle facial contour & cheek warmth around center (u=0.5 -> x=256, v=0.5 -> y=256)
  const faceGlow = ctx.createRadialGradient(256, 250, 15, 256, 255, 160);
  faceGlow.addColorStop(0, rgbStr(skin, 1.12, 0.55));
  faceGlow.addColorStop(0.6, rgbStr(skin, 1.0, 0.25));
  faceGlow.addColorStop(1, rgbStr(skin, 0.72, 0.6));
  ctx.fillStyle = faceGlow;
  ctx.fillRect(0, 0, 512, 512);

  // Back of head / scalp hair wrap
  if (appearance.hairStyle !== 'shaved') {
    ctx.fillStyle = rgbStr(hair, 0.95);
    ctx.fillRect(0, 0, 512, 165);
    ctx.fillRect(0, 165, 118, 175);
    ctx.fillRect(394, 165, 118, 175);

    // Natural hairline arch above forehead
    ctx.fillStyle = rgbStr(skin, 1);
    ctx.beginPath();
    ctx.ellipse(256, 200, 112, 58, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Subtle shaved-head hairline shadow
    ctx.fillStyle = rgbStr(skin, 0.85, 0.55);
    ctx.fillRect(0, 0, 512, 145);
  }

  // Chavez crimson bandana across forehead
  if (appearance.faceFeature === 'chavez_bandana') {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 145, 512, 34);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 176, 512, 4);
  }

  // Eye socket shadows (left x=216, right x=296, y=246)
  [216, 296].forEach((ex) => {
    const socket = ctx.createRadialGradient(ex, 248, 4, ex, 248, 28);
    socket.addColorStop(0, rgbStr(skin, 0.55, 0.72));
    socket.addColorStop(1, rgbStr(skin, 1, 0));
    ctx.fillStyle = socket;
    ctx.beginPath();
    ctx.arc(ex, 248, 28, 0, Math.PI * 2);
    ctx.fill();
  });

  //Mike Tyson iconic Maori facial tattoo around his left eye (viewer's right = 296, or left = 216)
  if (appearance.faceFeature === 'tyson_tattoo') {
    ctx.strokeStyle = 'rgba(18, 24, 32, 0.86)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(190, 202);
    ctx.bezierCurveTo(175, 226, 180, 260, 205, 282);
    ctx.moveTo(196, 212);
    ctx.bezierCurveTo(212, 220, 215, 240, 198, 265);
    ctx.moveTo(182, 232);
    ctx.lineTo(205, 235);
    ctx.stroke();
  }

  // Canelo freckles across nose bridge & cheeks
  if (appearance.faceFeature === 'canelo_freckles') {
    ctx.fillStyle = 'rgba(154, 72, 34, 0.42)';
    for (let i = 0; i < 42; i++) {
      const fx = 210 + Math.random() * 92;
      const fy = 262 + Math.random() * 34;
      ctx.beginPath();
      ctx.arc(fx, fy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Eyebrows (fierce angled boxer brow)
  ctx.strokeStyle = rgbStr(hair, 0.9);
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(196, 224);
  ctx.quadraticCurveTo(218, 216, 238, 227);
  ctx.moveTo(316, 224);
  ctx.quadraticCurveTo(294, 216, 274, 227);
  ctx.stroke();

  // Sclera, irises, pupils
  [216, 296].forEach((ex) => {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(ex, 248, 14, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#291c14';
    ctx.beginPath();
    ctx.arc(ex, 248, 6.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#090a0d';
    ctx.beginPath();
    ctx.arc(ex, 248, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Specular catchlight in eye
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 2, 246, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Upper eyelid crease
    ctx.strokeStyle = rgbStr(skin, 0.42);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ex, 248, 13, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  });

  // Nose bridge & nostrils shadow
  ctx.fillStyle = rgbStr(skin, 1.15, 0.5);
  ctx.fillRect(251, 242, 10, 40);
  ctx.fillStyle = rgbStr(skin, 0.5, 0.65);
  ctx.beginPath();
  ctx.ellipse(247, 286, 6, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(265, 286, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cheekbone & jaw shading
  ctx.fillStyle = rgbStr(skin, 0.72, 0.35);
  ctx.beginPath();
  ctx.ellipse(196, 295, 22, 14, -0.3, 0, Math.PI * 2);
  ctx.ellipse(316, 295, 22, 14, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Facial hair styles (stubble, goatee, mustache, full_short)
  if (appearance.beardStyle === 'stubble') {
    ctx.fillStyle = rgbStr(hair, 0.8, 0.25);
    ctx.beginPath();
    ctx.ellipse(256, 344, 66, 48, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (appearance.beardStyle === 'mustache') {
    ctx.fillStyle = rgbStr(hair, 0.92, 0.88);
    ctx.beginPath();
    ctx.ellipse(256, 304, 28, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (appearance.beardStyle === 'goatee') {
    ctx.fillStyle = rgbStr(hair, 0.9, 0.88);
    ctx.beginPath();
    ctx.ellipse(256, 304, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(256, 344, 28, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (appearance.beardStyle === 'full_short') {
    ctx.fillStyle = rgbStr(hair, 0.88, 0.82);
    ctx.beginPath();
    ctx.ellipse(256, 348, 68, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    // Clear upper cheek/nose area
    ctx.fillStyle = rgbStr(skin, 0.96);
    ctx.beginPath();
    ctx.ellipse(256, 290, 42, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Mustache
    ctx.fillStyle = rgbStr(hair, 0.92, 0.92);
    ctx.beginPath();
    ctx.ellipse(256, 304, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth / clenched mouthguard
  ctx.fillStyle = rgbStr(skin, 0.52);
  ctx.beginPath();
  ctx.ellipse(256, 316, 24, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(240, 313, 32, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/**
 * 512x512 Anatomical Torso Skin & Muscle Definition Texture (Pecs, sternum, abs, tattoos, sweat).
 */
export function createTorsoSkinTexture(
  renderer: THREE.WebGLRenderer,
  appearance: BoxerAppearance,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const skin = hexToRgb(appearance.skinHex);
  ctx.fillStyle = rgbStr(skin, 1);
  ctx.fillRect(0, 0, 512, 512);

  // Front center is x = 256
  // Pectoral highlights & lower pec shadow
  [208, 304].forEach((px) => {
    const pec = ctx.createRadialGradient(px, 145, 10, px, 150, 62);
    pec.addColorStop(0, rgbStr(skin, 1.14, 0.65));
    pec.addColorStop(0.7, rgbStr(skin, 0.98, 0.25));
    pec.addColorStop(1, rgbStr(skin, 0.68, 0.55));
    ctx.fillStyle = pec;
    ctx.beginPath();
    ctx.arc(px, 150, 62, 0, Math.PI * 2);
    ctx.fill();
  });

  // Sternum & linea alba center shadow
  ctx.fillStyle = rgbStr(skin, 0.66, 0.45);
  ctx.fillRect(252, 110, 8, 280);

  // 6-pack abs shading
  for (let row = 0; row < 3; row++) {
    [224, 288].forEach((ax) => {
      const ay = 235 + row * 56;
      const ab = ctx.createRadialGradient(ax, ay, 5, ax, ay, 34);
      ab.addColorStop(0, rgbStr(skin, 1.12, 0.55));
      ab.addColorStop(0.75, rgbStr(skin, 0.72, 0.42));
      ab.addColorStop(1, rgbStr(skin, 1, 0));
      ctx.fillStyle = ab;
      ctx.beginPath();
      ctx.ellipse(ax, ay, 32, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Obliques / serratus side shading
  [145, 367].forEach((sx) => {
    const ob = ctx.createLinearGradient(sx - 30, 0, sx + 30, 0);
    ob.addColorStop(0, rgbStr(skin, 0.72, 0.35));
    ob.addColorStop(1, rgbStr(skin, 1, 0));
    ctx.fillStyle = ob;
    ctx.fillRect(sx - 30, 180, 60, 220);
  });

  // Tattoos (Usyk trident, Tyson tribal, Canelo sleeve hint)
  if (appearance.bodyTattoo === 'trident') {
    ctx.strokeStyle = 'rgba(20, 32, 48, 0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(298, 125);
    ctx.lineTo(298, 165);
    ctx.moveTo(285, 130);
    ctx.lineTo(285, 154);
    ctx.lineTo(311, 154);
    ctx.lineTo(311, 130);
    ctx.stroke();
  } else if (appearance.bodyTattoo === 'tribal') {
    ctx.strokeStyle = 'rgba(15, 18, 25, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(178, 145, 22, 0.4, Math.PI * 1.5);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/**
 * 512x512 Satin Championship Trunks & Custom Brand Waistband Texture
 */
export function createTrunksTexture(
  renderer: THREE.WebGLRenderer,
  appearance: BoxerAppearance,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const primary = hexToRgb(appearance.trunksPrimary);
  const accent = hexToRgb(appearance.trunksAccent);
  const waist = hexToRgb(appearance.waistbandHex);
  const pattern = appearance.trunkPattern ?? 'classic_stripe';

  ctx.fillStyle = rgbStr(primary, 1);
  ctx.fillRect(0, 0, 512, 512);

  // Satin sheen folds
  for (let x = 0; x < 512; x += 28) {
    const fold = ctx.createLinearGradient(x, 120, x + 28, 120);
    fold.addColorStop(0, 'rgba(0,0,0,0.22)');
    fold.addColorStop(0.5, 'rgba(255,255,255,0.12)');
    fold.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = fold;
    ctx.fillRect(x, 110, 28, 402);
  }

  if (pattern === 'classic_stripe' || pattern === 'champion_gold') {
    ctx.fillStyle = rgbStr(accent, 1);
    ctx.fillRect(110, 120, 28, 392);
    ctx.fillRect(374, 120, 28, 392);
    if (pattern === 'champion_gold') {
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(102, 120, 5, 392);
      ctx.fillRect(405, 120, 5, 392);
      // Bottom gold hem
      ctx.fillStyle = rgbStr(accent, 1);
      ctx.fillRect(0, 472, 512, 40);
    }
  } else if (pattern === 'tricolor') {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(96, 120, 24, 392);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(120, 120, 20, 392);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(140, 120, 24, 392);

    ctx.fillStyle = '#15803d';
    ctx.fillRect(348, 120, 24, 392);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(372, 120, 20, 392);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(392, 120, 24, 392);
  } else if (pattern === 'urban_camo') {
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle =
        i % 2 === 0 ? rgbStr(accent, 0.85, 0.5) : 'rgba(255,255,255,0.14)';
      ctx.fillRect(
        Math.random() * 460,
        120 + Math.random() * 360,
        24 + Math.random() * 45,
        18 + Math.random() * 32,
      );
    }
  }

  // Championship Waistband with Custom Brand Name
  ctx.fillStyle = rgbStr(waist, 1);
  ctx.fillRect(0, 0, 512, 120);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 108, 512, 12);

  const brand = (appearance.brandName || 'TITAN').toUpperCase().slice(0, 12);
  ctx.fillStyle = appearance.waistbandHex > 0xaaaaaa ? '#111827' : '#fbbf24';
  ctx.font = '800 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(brand, 256, 62);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/**
 * 512x512 Stitched Leather Glove Texture with Custom Brand Crest
 */
export function createGloveTexture(
  renderer: THREE.WebGLRenderer,
  primaryHex: number,
  accentHex: number,
  brandName = 'TITAN',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const primary = hexToRgb(primaryHex);
  const accent = hexToRgb(accentHex);

  ctx.fillStyle = rgbStr(primary, 1);
  ctx.fillRect(0, 0, 512, 512);

  // Highlighted knuckle dome gradient
  const grad = ctx.createRadialGradient(256, 200, 30, 256, 256, 250);
  grad.addColorStop(0, rgbStr(primary, 1.24, 0.7));
  grad.addColorStop(1, rgbStr(primary, 0.68, 0.65));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Accent stripe + brand label on back of glove
  ctx.fillStyle = rgbStr(accent, 1);
  ctx.fillRect(148, 224, 216, 68);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 4;
  ctx.strokeRect(152, 228, 208, 60);

  const brand = brandName.toUpperCase().slice(0, 10);
  ctx.fillStyle = accentHex > 0xaaaaaa ? '#090a0d' : '#ffffff';
  ctx.font = '800 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(brand, 256, 258);

  // Stitched seam lines
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.setLineDash([7, 5]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(90, 0);
  ctx.lineTo(90, 512);
  ctx.moveTo(422, 0);
  ctx.lineTo(422, 512);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}
