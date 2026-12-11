import type { SkinProjectState } from '../types/skin';
import { getTextureTile } from './textureEngine';
import {
  IPHONE_17_PRO_SPECS,
  clamp,
  computeCoverDrawSizeMm,
  mmToPx,
  type AsymmetricRectMm,
  type SkinGeometry,
} from './templateGeometry';

export function traceAsymmetricRoundedRect(
  ctx: CanvasRenderingContext2D,
  rect: AsymmetricRectMm,
  pxPerMm: number,
  offsetXMm = 0,
  offsetYMm = 0,
): void {
  const x = (rect.x + offsetXMm) * pxPerMm;
  const y = (rect.y + offsetYMm) * pxPerMm;
  const w = rect.width * pxPerMm;
  const h = rect.height * pxPerMm;
  const tr = clamp(rect.topRadius * pxPerMm, 0, Math.min(w / 2, h / 2));
  const br = clamp(rect.bottomRadius * pxPerMm, 0, Math.min(w / 2, h / 2));

  ctx.beginPath();
  ctx.moveTo(x + tr, y);
  ctx.lineTo(x + w - tr, y);
  if (tr > 0) ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  if (br > 0) ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + br, y + h);
  if (br > 0) ctx.quadraticCurveTo(x, y + h, x, y + h - br);
  ctx.lineTo(x, y + tr);
  if (tr > 0) ctx.quadraticCurveTo(x, y, x + tr, y);
  ctx.closePath();
}

export interface RenderSkinOptions {
  /** Pixel density in DPI (e.g. 180 for screen preview, 300 for print PDF/PNG) */
  dpi: number;
  /** Whether to draw MagSafe ring onto the printed skin artwork */
  includeMagSafeRing?: boolean;
}

/**
 * Renders the full-bleed lower-back iPhone 17 Pro skin artwork (no upper camera part)
 * onto an HTMLCanvasElement sized to exact artworkWidthMm × artworkHeightMm at `dpi`.
 */
export function renderSkinArtworkCanvas(
  state: SkinProjectState,
  geometry: SkinGeometry,
  loadedImage: HTMLImageElement | null,
  options: RenderSkinOptions,
): HTMLCanvasElement {
  const pxPerMm = mmToPx(1, options.dpi);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(geometry.artworkWidthMm * pxPerMm));
  canvas.height = Math.max(1, Math.round(geometry.artworkHeightMm * pxPerMm));

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const shiftMm = geometry.bleedMm;

  ctx.save();
  traceAsymmetricRoundedRect(ctx, geometry.bleedRect, pxPerMm, shiftMm, shiftMm);
  ctx.clip();

  // 1. Base background color
  ctx.fillStyle = state.color.baseColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 2. Uploaded / Preset image with pan, zoom, rotation, flip, and color adjustments
  if (loadedImage && loadedImage.naturalWidth > 0 && loadedImage.naturalHeight > 0) {
    const { drawWidthMm, drawHeightMm } = computeCoverDrawSizeMm(
      loadedImage.naturalWidth,
      loadedImage.naturalHeight,
      geometry.artworkWidthMm,
      geometry.artworkHeightMm,
    );

    const centerX = (geometry.cutRect.width / 2 + shiftMm + state.transform.offsetXMm) * pxPerMm;
    const centerY = (geometry.cutRect.height / 2 + shiftMm + state.transform.offsetYMm) * pxPerMm;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate((state.transform.rotationDeg * Math.PI) / 180);
    ctx.scale(
      state.transform.scale * (state.transform.flipX ? -1 : 1),
      state.transform.scale * (state.transform.flipY ? -1 : 1),
    );

    const filterParts: string[] = [];
    if (state.color.brightness !== 100) filterParts.push(`brightness(${state.color.brightness}%)`);
    if (state.color.contrast !== 100) filterParts.push(`contrast(${state.color.contrast}%)`);
    if (state.color.saturation !== 100) filterParts.push(`saturate(${state.color.saturation}%)`);
    if (filterParts.length > 0 && 'filter' in ctx) {
      ctx.filter = filterParts.join(' ');
    }

    const wPx = drawWidthMm * pxPerMm;
    const hPx = drawHeightMm * pxPerMm;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(loadedImage, -wPx / 2, -hPx / 2, wPx, hPx);
    ctx.restore();
  }

  // 3. Color tint / overlay
  if (state.color.tintOpacity > 0) {
    ctx.save();
    ctx.globalAlpha = state.color.tintOpacity / 100;
    const compositeOp: GlobalCompositeOperation =
      state.color.tintBlendMode === 'normal' ? 'source-over' : state.color.tintBlendMode;
    ctx.globalCompositeOperation = compositeOp;
    ctx.fillStyle = state.color.tintColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  // 4. Procedural tactile texture overlay
  if (state.texture.id !== 'none' && state.texture.intensity > 0) {
    const tile = getTextureTile(state.texture.id);
    if (tile) {
      const pattern = ctx.createPattern(tile, 'repeat');
      if (pattern) {
        ctx.save();
        const physicalScale = (pxPerMm / 6.0) * (state.texture.scale / 100);
        if (typeof DOMMatrix !== 'undefined' && pattern.setTransform) {
          pattern.setTransform(new DOMMatrix().scale(physicalScale, physicalScale));
        }
        ctx.globalCompositeOperation =
          state.texture.id === 'dot_grid' ? 'soft-light' : 'overlay';
        ctx.globalAlpha = Math.min(1, (state.texture.intensity / 100) * 0.92);
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    }
  }

  // 5. Optional printable MagSafe graphic ring aligned to real physical phone coordinates
  if (options.includeMagSafeRing) {
    const ms = IPHONE_17_PRO_SPECS.magSafe;
    const cx = (ms.cxMm - geometry.cutOffsetXInBodyMm + shiftMm) * pxPerMm;
    const cy = (ms.cyMm - geometry.cutOffsetYInBodyMm + shiftMm) * pxPerMm;
    const midR = ((ms.outerRadiusMm + ms.innerRadiusMm) / 2) * pxPerMm;
    const ringThickness = (ms.outerRadiusMm - ms.innerRadiusMm) * pxPerMm;

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = ringThickness;
    ctx.beginPath();
    ctx.arc(cx, cy, midR, 0, Math.PI * 2);
    ctx.stroke();

    const barW = ms.alignBarWidthMm * pxPerMm;
    const barH = ms.alignBarHeightMm * pxPerMm;
    const barX = cx - barW / 2;
    const barY = (ms.alignBarTopMm - geometry.cutOffsetYInBodyMm + shiftMm) * pxPerMm;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, barW / 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
  return canvas;
}
