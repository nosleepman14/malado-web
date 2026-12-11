import * as THREE from 'three';

export type LeatherGrain = 'graine' | 'lisse' | 'croco' | 'wax';
export type EngravingFont = 'serif' | 'sans' | 'script';
export type MonogramFinish = 'gold' | 'silver' | 'blind';

const FONT_CSS: Record<EngravingFont, string> = {
  serif: 'Georgia, "Times New Roman", serif',
  sans: 'Inter, system-ui, -apple-system, sans-serif',
  script: '"Brush Script MT", "Cormorant Garamond", cursive, serif',
};

const bumpTextureCache = new Map<string, THREE.CanvasTexture>();

/**
 * Generates a tileable procedural bump/roughness texture on an offscreen canvas
 * so leather (Grainé, Lisse, Croco, Wax) and brushed metal catch studio light realistically.
 */
export function getLeatherBumpTexture(grain: LeatherGrain): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const cached = bumpTextureCache.get(grain);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  if (grain === 'graine') {
    // Pebbled Togo leather grain
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 1800; i += 1) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1.6 + rand() * 2.8;
      const shade = Math.floor(110 + rand() * 110);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (grain === 'croco') {
    // Crocodile-embossed scale grid
    ctx.strokeStyle = '#383838';
    ctx.lineWidth = 3;
    const step = 32;
    for (let y = 0; y < size; y += step) {
      const offset = (y / step) % 2 === 0 ? 0 : step / 2;
      for (let x = -step; x < size + step; x += step) {
        ctx.fillStyle = '#b4b4b4';
        ctx.beginPath();
        ctx.roundRect(x + offset + 2, y + 2, step - 4, step - 4, 6);
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (grain === 'wax') {
    // Woven textile / African wax micro-weave
    ctx.fillStyle = '#9a9a9a';
    for (let y = 0; y < size; y += 6) {
      ctx.fillRect(0, y, size, 2);
    }
    ctx.fillStyle = '#686868';
    for (let x = 0; x < size; x += 6) {
      ctx.fillRect(x, 0, 2, size);
    }
  } else {
    // Smooth calfskin subtle pores
    let seed = 99;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 600; i += 1) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? '#8a8a8a' : '#767676';
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  bumpTextureCache.set(grain, tex);
  return tex;
}

/**
 * Generates an engraving texture for the watch caseback plate (back metallic plate)
 * or hot-stamped monogram texture for leather bags.
 */
export function createEngravingTexture(params: {
  text: string;
  font: EngravingFont;
  bgColor: string;
  textColor: string;
  subtitle?: string;
}): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = params.bgColor;
  ctx.fillRect(0, 0, size, size);

  // Subtle circular brushed metal rings
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let r = 40; r < 240; r += 16) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Outer hallmark ring
  ctx.strokeStyle = params.textColor;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 210, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Brand top arc label
  ctx.fillStyle = params.textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 22px Inter, system-ui, sans-serif';
  ctx.fillText('MAISON MALADO · DAKAR', size / 2, 130);

  // Customer engraving text
  const cleanText = params.text.trim();
  if (cleanText) {
    const fontSize = cleanText.length > 14 ? 34 : cleanText.length > 9 ? 44 : 56;
    const weight = params.font === 'script' ? 'italic 600' : '600';
    ctx.font = `${weight} ${fontSize}px ${FONT_CSS[params.font]}`;
    ctx.fillText(cleanText, size / 2, size / 2);
  } else {
    ctx.globalAlpha = 0.35;
    ctx.font = '500 24px Inter, system-ui, sans-serif';
    ctx.fillText('VOTRE NOM ICI', size / 2, size / 2);
    ctx.globalAlpha = 1;
  }

  if (params.subtitle) {
    ctx.globalAlpha = 0.65;
    ctx.font = '500 18px Inter, system-ui, sans-serif';
    ctx.fillText(params.subtitle, size / 2, 375);
    ctx.globalAlpha = 1;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Creates a compact rectangular hot-stamped monogram CanvasTexture for leather bags.
 */
export function createBagMonogramTexture(params: {
  text: string;
  font: EngravingFont;
  leatherColor: string;
  finish: MonogramFinish;
}): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const width = 512;
  const height = 192;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = params.leatherColor;
  ctx.fillRect(0, 0, width, height);

  // Stitched leather patch border
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, width - 28, height - 28);
  ctx.setLineDash([]);

  const ink =
    params.finish === 'gold'
      ? '#e7c67e'
      : params.finish === 'silver'
        ? '#e2e6ea'
        : 'rgba(0,0,0,0.55)';

  const clean = params.text.trim() || 'MALADO';
  const fontSize = clean.length > 10 ? 44 : 58;
  const weight = params.font === 'script' ? 'italic 600' : '700';

  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${fontSize}px ${FONT_CSS[params.font]}`;
  ctx.fillText(clean, width / 2, height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
