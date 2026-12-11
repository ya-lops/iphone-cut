import { jsPDF } from 'jspdf';
import type { CutLineStyle, SkinProjectState } from '../types/skin';
import {
  A4_SPECS,
  clamp,
  computeA4Layout,
  computeSkinGeometry,
  mmToPx,
  roundMm,
  type AsymmetricRectMm,
  type SkinGeometry,
} from './templateGeometry';
import { renderSkinArtworkCanvas } from './skinRenderer';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  const full = clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return [Number.isNaN(r) ? 24 : r, Number.isNaN(g) ? 24 : g, Number.isNaN(b) ? 27 : b];
}

function getLineDashMm(style: CutLineStyle): number[] {
  if (style === 'dashed') return [2.4, 1.5];
  if (style === 'dotted') return [0.5, 1.2];
  return [];
}

function renderTextStripDataUrl(
  lines: { text: string; sizePt: number; weight?: string; color?: string; mono?: boolean }[],
  widthMm: number,
  heightMm: number,
  align: 'left' | 'center' | 'right' = 'left',
): string {
  const dpi = 300;
  const pxPerMm = mmToPx(1, dpi);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(widthMm * pxPerMm));
  canvas.height = Math.max(1, Math.round(heightMm * pxPerMm));
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.textBaseline = 'top';
  ctx.textAlign = align;

  const x = align === 'center' ? canvas.width / 2 : align === 'right' ? canvas.width : 0;
  let y = 0;

  for (const line of lines) {
    const pxSize = (line.sizePt / 72) * dpi;
    const family = line.mono
      ? '"JetBrains Mono", ui-monospace, monospace'
      : '"Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.font = `${line.weight ?? '500'} ${pxSize}px ${family}`;
    ctx.fillStyle = line.color ?? '#18181B';
    ctx.fillText(line.text, x, y);
    y += pxSize * 1.4;
  }

  return canvas.toDataURL('image/png');
}

function drawVectorScissors(
  doc: jsPDF,
  cx: number,
  cy: number,
  rgb: [number, number, number],
): void {
  doc.saveGraphicsState();
  doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
  doc.setLineWidth(0.22);
  doc.setLineDashPattern([], 0);

  doc.line(cx - 0.8, cy - 1.2, cx + 0.5, cy + 2.2);
  doc.line(cx + 0.8, cy - 1.2, cx - 0.5, cy + 2.2);
  doc.circle(cx - 1.0, cy - 1.8, 0.7, 'S');
  doc.circle(cx + 1.0, cy - 1.8, 0.7, 'S');
  doc.restoreGraphicsState();
}

/**
 * Draws a crisp vector rounded rectangle with independent top & bottom corner radii
 * in exact millimeter coordinates using cubic Bézier quarter-circle arcs.
 */
function drawVectorAsymmetricRoundedRect(
  doc: jsPDF,
  rect: AsymmetricRectMm,
  offsetX: number,
  offsetY: number,
): void {
  const x = rect.x + offsetX;
  const y = rect.y + offsetY;
  const w = rect.width;
  const h = rect.height;
  const tr = clamp(rect.topRadius, 0, Math.min(w / 2, h / 2));
  const br = clamp(rect.bottomRadius, 0, Math.min(w / 2, h / 2));
  const k = 0.5522847498;

  // Build relative jsPDF `lines()` segments starting at (x + tr, y)
  const ops: number[][] = [];
  // Top edge
  ops.push([w - 2 * tr, 0]);
  // Top-right corner
  if (tr > 0) {
    ops.push([tr * k, 0, tr, tr * (1 - k), tr, tr]);
  }
  // Right edge
  ops.push([0, h - tr - br]);
  // Bottom-right corner
  if (br > 0) {
    ops.push([0, br * k, -br * (1 - k), br, -br, br]);
  }
  // Bottom edge
  ops.push([-(w - 2 * br), 0]);
  // Bottom-left corner
  if (br > 0) {
    ops.push([-br * k, 0, -br, -br * (1 - k), -br, -br]);
  }
  // Left edge
  ops.push([0, -(h - tr - br)]);
  // Top-left corner
  if (tr > 0) {
    ops.push([0, -tr * k, tr * (1 - k), -tr, tr, -tr]);
  }

  doc.lines(ops, x + tr, y, [1, 1], 'S', true);
}

function drawCropMarks(
  doc: jsPDF,
  cutX: number,
  cutY: number,
  geometry: SkinGeometry,
): void {
  const w = geometry.cutRect.width;
  const h = geometry.cutRect.height;
  const offset = Math.max(2.0, geometry.bleedMm + 1.2);
  const len = 5.0;

  doc.saveGraphicsState();
  doc.setDrawColor(24, 24, 27);
  doc.setLineWidth(0.2);
  doc.setLineDashPattern([], 0);

  doc.line(cutX - offset - len, cutY, cutX - offset, cutY);
  doc.line(cutX, cutY - offset - len, cutX, cutY - offset);

  doc.line(cutX + w + offset, cutY, cutX + w + offset + len, cutY);
  doc.line(cutX + w, cutY - offset - len, cutX + w, cutY - offset);

  doc.line(cutX - offset - len, cutY + h, cutX - offset, cutY + h);
  doc.line(cutX, cutY + h + offset, cutX, cutY + h + offset + len);

  doc.line(cutX + w + offset, cutY + h, cutX + w + offset + len, cutY + h);
  doc.line(cutX + w, cutY + h + offset, cutX + w, cutY + h + offset + len);

  doc.restoreGraphicsState();
}

function drawCalibrationRuler(doc: jsPDF, xMm: number, yMm: number, lengthMm: number): void {
  doc.saveGraphicsState();
  doc.setDrawColor(24, 24, 27);
  doc.setLineDashPattern([], 0);

  doc.setLineWidth(0.3);
  doc.line(xMm, yMm, xMm + lengthMm, yMm);

  for (let mm = 0; mm <= lengthMm; mm++) {
    const isMajor = mm % 10 === 0;
    const isMedium = mm % 5 === 0 && !isMajor;
    const tickH = isMajor ? 4.5 : isMedium ? 3.0 : 1.7;
    doc.setLineWidth(isMajor ? 0.3 : 0.16);
    doc.line(xMm + mm, yMm, xMm + mm, yMm - tickH);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(63, 63, 70);
  for (let mm = 0; mm <= lengthMm; mm += 10) {
    const label = mm === lengthMm ? `${mm} mm` : `${mm}`;
    doc.text(label, xMm + mm, yMm + 3.2, { align: 'center' });
  }

  doc.restoreGraphicsState();
}

export async function exportSkinToA4Pdf(
  state: SkinProjectState,
  loadedImage: HTMLImageElement | null,
): Promise<{ filename: string; cutWidthMm: number; cutHeightMm: number; copies: number }> {
  const geometry = computeSkinGeometry({
    insertStyle: state.guides.insertStyle,
    caseInsetMm: state.guides.caseInsetMm,
    cameraGapMm: state.guides.cameraGapMm,
    topCornerRadiusMm: state.guides.topCornerRadiusMm,
    bleedMm: state.guides.bleedMm,
  });

  const layout = computeA4Layout(geometry, state.print.copiesPerA4);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const artworkCanvas = renderSkinArtworkCanvas(state, geometry, loadedImage, {
    dpi: 300,
    includeMagSafeRing: state.print.printMagSafeRing,
  });
  const artworkDataUrl = artworkCanvas.toDataURL('image/png');

  if (state.print.showDimensionNotes) {
    const headerImg = renderTextStripDataUrl(
      [
        {
          text: 'iPhone 17 Pro — Подкладка в прозрачный чехол (нижняя панель под плато камеры, A4 1:1)',
          sizePt: 10.5,
          weight: '700',
          color: '#18181B',
        },
        {
          text: `Размер выреза: ${roundMm(geometry.cutRect.width).toFixed(1)} × ${roundMm(geometry.cutRect.height).toFixed(1)} мм  ·  Отступ от камеры: ${geometry.cameraGapMm.toFixed(1)} мм  ·  Вылет: ${geometry.bleedMm.toFixed(1)} мм  ·  Копий: ${state.print.copiesPerA4}`,
          sizePt: 8,
          weight: '500',
          color: '#52525B',
        },
      ],
      180,
      14,
      'left',
    );
    if (headerImg) {
      doc.addImage(headerImg, 'PNG', 15, 13, 180, 14);
    }

    doc.setDrawColor(228, 228, 231);
    doc.setLineWidth(0.2);
    doc.line(15, 27.5, 195, 27.5);
  }

  const cutRgb = hexToRgb(state.guides.cutLineColor);
  const dashPattern = getLineDashMm(state.guides.cutLineStyle);

  for (const placement of layout.placements) {
    doc.addImage(
      artworkDataUrl,
      'PNG',
      placement.bleedXMm,
      placement.bleedYMm,
      geometry.artworkWidthMm,
      geometry.artworkHeightMm,
    );

    if (state.guides.showCropMarks) {
      drawCropMarks(doc, placement.cutXMm, placement.cutYMm, geometry);
    }

    if (state.guides.showOuterCutLine) {
      doc.saveGraphicsState();
      doc.setDrawColor(cutRgb[0], cutRgb[1], cutRgb[2]);
      doc.setLineWidth(state.guides.cutLineWidthMm);
      doc.setLineDashPattern(dashPattern, 0);
      drawVectorAsymmetricRoundedRect(doc, geometry.cutRect, placement.cutXMm, placement.cutYMm);
      doc.restoreGraphicsState();
    }

    if (state.guides.showCenterCrosshairs) {
      const centerX = placement.cutXMm + geometry.cutRect.width / 2;
      const centerY = placement.cutYMm + geometry.cutRect.height / 2;
      const off = Math.max(2.0, geometry.bleedMm + 1.2);
      doc.saveGraphicsState();
      doc.setDrawColor(113, 113, 122);
      doc.setLineWidth(0.18);
      doc.setLineDashPattern([], 0);
      doc.line(centerX, placement.cutYMm - off - 3.5, centerX, placement.cutYMm - off);
      doc.line(
        centerX,
        placement.cutYMm + geometry.cutRect.height + off,
        centerX,
        placement.cutYMm + geometry.cutRect.height + off + 3.5,
      );
      doc.line(placement.cutXMm - off - 3.5, centerY, placement.cutXMm - off, centerY);
      doc.line(
        placement.cutXMm + geometry.cutRect.width + off,
        centerY,
        placement.cutXMm + geometry.cutRect.width + off + 3.5,
        centerY,
      );
      doc.restoreGraphicsState();
    }

    if (state.guides.showScissorsIcons) {
      const sideOffset = Math.max(2.6, geometry.bleedMm + 2.2);
      drawVectorScissors(
        doc,
        placement.cutXMm - sideOffset,
        placement.cutYMm + geometry.cutRect.height * 0.65,
        [63, 63, 70],
      );
    }
  }

  if (state.print.showCalibrationRuler) {
    drawCalibrationRuler(doc, layout.ruler.xMm, layout.ruler.yMm, layout.ruler.lengthMm);

    const rulerLabel = renderTextStripDataUrl(
      [
        {
          text: 'Контрольная линейка 100 мм (10 см) — приложите обычную линейку после печати для проверки масштаба 1:1',
          sizePt: 7.5,
          weight: '500',
          color: '#52525B',
        },
      ],
      180,
      6,
      'center',
    );
    if (rulerLabel) {
      doc.addImage(rulerLabel, 'PNG', 15, layout.ruler.yMm + 5.8, 180, 6);
    }
  }

  if (state.print.showDimensionNotes) {
    const footerImg = renderTextStripDataUrl(
      [
        {
          text: 'ВАЖНО ПРИ ПЕЧАТИ: в окне принтера выберите «Реальный размер» / «Масштаб 100%» (отключите «По размеру страницы»). Бумага: 120–180 г/м².',
          sizePt: 7.5,
          weight: '600',
          color: '#18181B',
        },
        {
          text: `Формат листа: ISO A4 (${A4_SPECS.widthMm} × ${A4_SPECS.heightMm} мм) · Вырезается только нижняя панель под плато камеры — без сложных внутренних вырезов.`,
          sizePt: 7,
          weight: '400',
          color: '#71717A',
        },
      ],
      180,
      11,
      'center',
    );
    if (footerImg) {
      doc.addImage(footerImg, 'PNG', 15, 270, 180, 11);
    }
  }

  const safeSlug =
    (state.imageLabel || 'skin')
      .toLowerCase()
      .replace(/[^a-zа-яё0-9]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 28) || 'skin';

  const filename = `iphone-17-pro-insert-${safeSlug}-a4-1to1.pdf`;
  doc.save(filename);

  return {
    filename,
    cutWidthMm: geometry.cutRect.width,
    cutHeightMm: geometry.cutRect.height,
    copies: state.print.copiesPerA4,
  };
}

export function exportSkinToPng300Dpi(
  state: SkinProjectState,
  loadedImage: HTMLImageElement | null,
): string {
  const geometry = computeSkinGeometry({
    insertStyle: state.guides.insertStyle,
    caseInsetMm: state.guides.caseInsetMm,
    cameraGapMm: state.guides.cameraGapMm,
    topCornerRadiusMm: state.guides.topCornerRadiusMm,
    bleedMm: state.guides.bleedMm,
  });

  const canvas = renderSkinArtworkCanvas(state, geometry, loadedImage, {
    dpi: 300,
    includeMagSafeRing: state.print.printMagSafeRing,
  });

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = 'iphone-17-pro-insert-300dpi.png';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return link.download;
}
