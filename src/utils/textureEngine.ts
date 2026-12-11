import type { TextureId } from '../types/skin';

const textureCache = new Map<TextureId, HTMLCanvasElement>();

/** Simple deterministic PRNG so textures look crisp and identical in preview and PDF export */
function createSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates a tileable grayscale texture tile on an offscreen HTMLCanvasElement.
 * Mid-gray (128) is neutral when composited with 'overlay' or 'soft-light'.
 */
export function getTextureTile(textureId: TextureId): HTMLCanvasElement | null {
  if (textureId === 'none') return null;

  const cached = textureCache.get(textureId);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (textureId === 'watercolor_paper') {
    const size = 160;
    canvas.width = size;
    canvas.height = size;
    const imgData = ctx.createImageData(size, size);
    const rand = createSeededRandom(1701);

    // Base soft organic paper fiber noise
    for (let i = 0; i < imgData.data.length; i += 4) {
      const n = (rand() + rand() - 1) * 34;
      const v = Math.max(0, Math.min(255, Math.round(128 + n)));
      imgData.data[i] = v;
      imgData.data[i + 1] = v;
      imgData.data[i + 2] = v;
      imgData.data[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);

    // Subtle organic fiber blotches
    ctx.globalAlpha = 0.16;
    for (let i = 0; i < 90; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 4 + rand() * 14;
      ctx.fillStyle = rand() > 0.5 ? '#ffffff' : '#404040';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (textureId === 'carbon') {
    const size = 24;
    canvas.width = size;
    canvas.height = size;
    ctx.fillStyle = '#606060';
    ctx.fillRect(0, 0, size, size);

    // 2x2 twill carbon weave cell
    const half = size / 2;
    const drawWeave = (x: number, y: number, horizontal: boolean) => {
      const grad = horizontal
        ? ctx.createLinearGradient(x, y, x + half, y)
        : ctx.createLinearGradient(x, y, x, y + half);
      grad.addColorStop(0, '#303030');
      grad.addColorStop(0.5, '#d8d8d8');
      grad.addColorStop(1, '#303030');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 0.5, y + 0.5, half - 1, half - 1);
    };

    drawWeave(0, 0, true);
    drawWeave(half, 0, false);
    drawWeave(0, half, false);
    drawWeave(half, half, true);
  } else if (textureId === 'brushed_titanium') {
    const size = 180;
    canvas.width = size;
    canvas.height = size;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    const rand = createSeededRandom(1703);
    for (let y = 0; y < size; y++) {
      const streak = Math.round(128 + (rand() - 0.5) * 44);
      ctx.fillStyle = `rgb(${streak},${streak},${streak})`;
      ctx.fillRect(0, y, size, 1);
    }
    // Fine horizontal micro-scratches
    for (let i = 0; i < 160; i++) {
      const y = rand() * size;
      const x = rand() * size;
      const len = 18 + rand() * 80;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(20,20,20,0.28)';
      ctx.fillRect(x, y, len, 1);
      if (x + len > size) {
        ctx.fillRect(0, y, x + len - size, 1);
      }
    }
  } else if (textureId === 'linen') {
    const size = 48;
    canvas.width = size;
    canvas.height = size;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    const rand = createSeededRandom(1704);
    for (let i = 0; i < size; i += 3) {
      const v1 = Math.round(115 + rand() * 36);
      ctx.fillStyle = `rgba(${v1},${v1},${v1},0.75)`;
      ctx.fillRect(0, i, size, 1.5);
    }
    for (let i = 0; i < size; i += 3) {
      const v2 = Math.round(110 + rand() * 44);
      ctx.fillStyle = `rgba(${v2},${v2},${v2},0.65)`;
      ctx.fillRect(i, 0, 1.5, size);
    }
  } else if (textureId === 'leather') {
    const size = 128;
    canvas.width = size;
    canvas.height = size;
    ctx.fillStyle = '#5c5c5c';
    ctx.fillRect(0, 0, size, size);

    const rand = createSeededRandom(1705);
    const cell = 16;
    const cols = size / cell;
    const pts: { x: number; y: number }[] = [];
    for (let gy = 0; gy < cols; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        pts.push({
          x: gx * cell + (0.2 + rand() * 0.6) * cell,
          y: gy * cell + (0.2 + rand() * 0.6) * cell,
        });
      }
    }

    // Tileable pebbled leather cells via wrapped distance field
    const imgData = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let d1 = 9999;
        let d2 = 9999;
        for (let p = 0; p < pts.length; p++) {
          let dx = Math.abs(x - pts[p].x);
          let dy = Math.abs(y - pts[p].y);
          if (dx > size / 2) dx = size - dx;
          if (dy > size / 2) dy = size - dy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < d1) {
            d2 = d1;
            d1 = dist;
          } else if (dist < d2) {
            d2 = dist;
          }
        }
        const edge = Math.min(1, (d2 - d1) / 4.2);
        const grain = (rand() - 0.5) * 14;
        const val = Math.max(0, Math.min(255, Math.round(62 + edge * 124 + grain)));
        const idx = (y * size + x) * 4;
        imgData.data[idx] = val;
        imgData.data[idx + 1] = val;
        imgData.data[idx + 2] = val;
        imgData.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } else if (textureId === 'film_grain') {
    const size = 140;
    canvas.width = size;
    canvas.height = size;
    const imgData = ctx.createImageData(size, size);
    const rand = createSeededRandom(1706);

    for (let i = 0; i < imgData.data.length; i += 4) {
      const v = Math.max(0, Math.min(255, Math.round(128 + (rand() + rand() - 1) * 78)));
      imgData.data[i] = v;
      imgData.data[i + 1] = v;
      imgData.data[i + 2] = v;
      imgData.data[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
  } else if (textureId === 'dot_grid') {
    const size = 28;
    canvas.width = size;
    canvas.height = size;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = '#242424';
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 3.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  textureCache.set(textureId, canvas);
  return canvas;
}
