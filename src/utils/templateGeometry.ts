import type { InsertShapeStyle } from '../types/skin';

/**
 * Physical dimensions of iPhone 17 Pro (official Apple specifications)
 * and standard ISO 216 A4 paper sheet, strictly in millimeters.
 *
 * iPhone 17 Pro features an aluminum unibody back with a tall, full-width
 * horizontal camera plateau at the top (y = 4.5..42.0 mm) and a Ceramic Shield
 * glass inset on the lower back below the camera plateau.
 */
export const IPHONE_17_PRO_SPECS = {
  modelName: 'iPhone 17 Pro',
  bodyWidthMm: 71.9,
  bodyHeightMm: 150.0,
  bodyCornerRadiusMm: 11.2,
  /** Full-width raised aluminum camera plateau on the upper rear chassis (mm from body top-left) */
  cameraPlateau: {
    xMm: 3.95,
    yMm: 4.5,
    widthMm: 64.0,
    heightMm: 37.5,
    radiusMm: 9.5,
    /** Bottom edge of the camera plateau measured from top of phone */
    bottomYMm: 42.0,
  },
  /** Ceramic Shield lower back glass window on the iPhone 17 Pro unibody */
  ceramicShieldWindow: {
    xMm: 4.45,
    yMm: 46.0,
    widthMm: 63.0,
    heightMm: 98.5,
    radiusMm: 7.5,
  },
  /** Triple 48MP Pro Fusion lenses (left triangle) + Flash/Mic/LiDAR (far right) */
  lenses: [
    { id: 'ultra_wide', cxMm: 14.8, cyMm: 14.3, outerRadiusMm: 7.4, innerRadiusMm: 4.0 },
    { id: 'main', cxMm: 14.8, cyMm: 32.2, outerRadiusMm: 7.4, innerRadiusMm: 4.1 },
    { id: 'telephoto', cxMm: 30.4, cyMm: 23.25, outerRadiusMm: 7.4, innerRadiusMm: 4.0 },
  ],
  flash: { cxMm: 59.6, cyMm: 14.3, radiusMm: 2.8 },
  mic: { cxMm: 59.6, cyMm: 23.25, radiusMm: 1.05 },
  lidar: { cxMm: 59.6, cyMm: 32.2, radiusMm: 3.0 },
  /** MagSafe magnetic ring centered in the lower Ceramic Shield zone (mm from body top-left) */
  magSafe: {
    cxMm: 71.9 / 2,
    cyMm: 92.5,
    outerRadiusMm: 27.0,
    innerRadiusMm: 21.6,
    alignBarTopMm: 123.5,
    alignBarWidthMm: 5.0,
    alignBarHeightMm: 12.2,
  },
} as const;

export const A4_SPECS = {
  widthMm: 210.0,
  heightMm: 297.0,
  safeMarginMm: 12.0,
  calibrationRulerLengthMm: 100.0,
} as const;

export interface AsymmetricRectMm {
  x: number;
  y: number;
  width: number;
  height: number;
  topRadius: number;
  bottomRadius: number;
}

export interface SkinGeometry {
  bodyWidthMm: number;
  bodyHeightMm: number;
  insertStyle: InsertShapeStyle;
  caseInsetMm: number;
  cameraGapMm: number;
  bleedMm: number;
  /** Top-left offset of the paper insert cut contour relative to the physical iPhone 17 Pro body (mm) */
  cutOffsetXInBodyMm: number;
  cutOffsetYInBodyMm: number;
  /** Exact physical scissor cut contour in local insert coordinates (origin at 0,0) */
  cutRect: AsymmetricRectMm;
  /** Bleed artwork contour extending outward from cutRect */
  bleedRect: AsymmetricRectMm;
  /** Total raster canvas bounds (including bleed) in mm */
  artworkWidthMm: number;
  artworkHeightMm: number;
}

export interface A4TemplatePlacement {
  index: number;
  /** Cut contour top-left position on the 210×297 mm A4 page */
  cutXMm: number;
  cutYMm: number;
  /** Bleed artwork top-left position on the A4 page */
  bleedXMm: number;
  bleedYMm: number;
}

export interface A4LayoutPlan {
  pageWidthMm: number;
  pageHeightMm: number;
  placements: A4TemplatePlacement[];
  ruler: {
    xMm: number;
    yMm: number;
    lengthMm: number;
  };
  fitsWithinSafeMargins: boolean;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function roundMm(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Computes exact physical millimeter geometry for the iPhone 17 Pro lower-back paper insert.
 * Strictly excludes the upper camera plateau region so there is no thin paper frame around the camera.
 */
export function computeSkinGeometry(params: {
  insertStyle: InsertShapeStyle;
  caseInsetMm: number;
  cameraGapMm: number;
  topCornerRadiusMm: number;
  bleedMm: number;
}): SkinGeometry {
  const caseInsetMm = roundMm(clamp(params.caseInsetMm, 0, 2.5));
  const cameraGapMm = roundMm(clamp(params.cameraGapMm, 0, 10.0));
  const bleedMm = roundMm(clamp(params.bleedMm, 0, 3.0));

  let cutOffsetXInBodyMm: number;
  let cutOffsetYInBodyMm: number;
  let cutWidth: number;
  let cutHeight: number;
  let topRadius: number;
  let bottomRadius: number;

  if (params.insertStyle === 'ceramic_window') {
    const win = IPHONE_17_PRO_SPECS.ceramicShieldWindow;
    const extraInset = caseInsetMm * 0.4;
    cutOffsetXInBodyMm = roundMm(win.xMm + extraInset);
    cutOffsetYInBodyMm = roundMm(
      Math.max(
        IPHONE_17_PRO_SPECS.cameraPlateau.bottomYMm + cameraGapMm,
        win.yMm + Math.max(0, cameraGapMm - 2.0),
      ),
    );
    cutWidth = roundMm(win.widthMm - 2 * extraInset);
    const bottomY = roundMm(win.yMm + win.heightMm - extraInset);
    cutHeight = roundMm(Math.max(40, bottomY - cutOffsetYInBodyMm));
    topRadius = roundMm(clamp(params.topCornerRadiusMm, 0, 10.0));
    bottomRadius = roundMm(Math.max(2.0, win.radiusMm - extraInset));
  } else {
    // Full lower back below the camera plateau (default for transparent silicone cases)
    cutOffsetXInBodyMm = caseInsetMm;
    cutOffsetYInBodyMm = roundMm(IPHONE_17_PRO_SPECS.cameraPlateau.bottomYMm + cameraGapMm);
    cutWidth = roundMm(IPHONE_17_PRO_SPECS.bodyWidthMm - 2 * caseInsetMm);
    const bottomY = roundMm(IPHONE_17_PRO_SPECS.bodyHeightMm - caseInsetMm);
    cutHeight = roundMm(Math.max(40, bottomY - cutOffsetYInBodyMm));
    topRadius = roundMm(clamp(params.topCornerRadiusMm, 0, 10.0));
    bottomRadius = roundMm(Math.max(2.0, IPHONE_17_PRO_SPECS.bodyCornerRadiusMm - caseInsetMm));
  }

  const cutRect: AsymmetricRectMm = {
    x: 0,
    y: 0,
    width: cutWidth,
    height: cutHeight,
    topRadius,
    bottomRadius,
  };

  const bleedRect: AsymmetricRectMm = {
    x: -bleedMm,
    y: -bleedMm,
    width: roundMm(cutWidth + 2 * bleedMm),
    height: roundMm(cutHeight + 2 * bleedMm),
    topRadius: roundMm(topRadius > 0 ? topRadius + bleedMm : 0),
    bottomRadius: roundMm(bottomRadius + bleedMm),
  };

  return {
    bodyWidthMm: IPHONE_17_PRO_SPECS.bodyWidthMm,
    bodyHeightMm: IPHONE_17_PRO_SPECS.bodyHeightMm,
    insertStyle: params.insertStyle,
    caseInsetMm,
    cameraGapMm,
    bleedMm,
    cutOffsetXInBodyMm,
    cutOffsetYInBodyMm,
    cutRect,
    bleedRect,
    artworkWidthMm: bleedRect.width,
    artworkHeightMm: bleedRect.height,
  };
}

/**
 * Computes exact 1:1 millimeter placement on an ISO A4 portrait sheet (210 × 297 mm)
 * for either 1 or 2 lower-back templates side-by-side, plus the 100 mm calibration ruler.
 */
export function computeA4Layout(geometry: SkinGeometry, copies: 1 | 2): A4LayoutPlan {
  const pageWidthMm = A4_SPECS.widthMm;
  const pageHeightMm = A4_SPECS.heightMm;
  const cutW = geometry.cutRect.width;
  const cutH = geometry.cutRect.height;
  const bleed = geometry.bleedMm;

  // Vertical zone: header takes 14..28mm, calibration ruler & instructions take 245..285mm.
  // Center the ~104mm lower-back insert comfortably in the middle zone (38..228mm).
  const zoneTop = 38;
  const zoneBottom = 228;
  const cutYMm = roundMm(zoneTop + (zoneBottom - zoneTop - cutH) / 2);

  const placements: A4TemplatePlacement[] = [];

  if (copies === 1) {
    const cutXMm = roundMm((pageWidthMm - cutW) / 2);
    placements.push({
      index: 0,
      cutXMm,
      cutYMm,
      bleedXMm: roundMm(cutXMm - bleed),
      bleedYMm: roundMm(cutYMm - bleed),
    });
  } else {
    const gapMm = 20.0;
    const totalW = cutW * 2 + gapMm;
    const startX = roundMm((pageWidthMm - totalW) / 2);
    for (let i = 0; i < 2; i++) {
      const cutXMm = roundMm(startX + i * (cutW + gapMm));
      placements.push({
        index: i,
        cutXMm,
        cutYMm,
        bleedXMm: roundMm(cutXMm - bleed),
        bleedYMm: roundMm(cutYMm - bleed),
      });
    }
  }

  const rulerLength = A4_SPECS.calibrationRulerLengthMm;
  const ruler = {
    xMm: roundMm((pageWidthMm - rulerLength) / 2),
    yMm: 248.0,
    lengthMm: rulerLength,
  };

  const cropAllowance = 6.0;
  const fitsWithinSafeMargins = placements.every((p) => {
    const left = p.bleedXMm - cropAllowance;
    const right = p.bleedXMm + geometry.artworkWidthMm + cropAllowance;
    const top = p.bleedYMm - cropAllowance;
    const bottom = p.bleedYMm + geometry.artworkHeightMm + cropAllowance;
    return (
      left >= A4_SPECS.safeMarginMm &&
      right <= pageWidthMm - A4_SPECS.safeMarginMm &&
      top >= A4_SPECS.safeMarginMm &&
      bottom <= pageHeightMm - A4_SPECS.safeMarginMm
    );
  });

  return {
    pageWidthMm,
    pageHeightMm,
    placements,
    ruler,
    fitsWithinSafeMargins,
  };
}

/**
 * Computes the base draw dimensions (in mm) so an arbitrary image covers
 * the entire bleed artwork area at scale = 1.0 without leaving empty bars.
 */
export function computeCoverDrawSizeMm(
  imgNaturalWidth: number,
  imgNaturalHeight: number,
  targetWidthMm: number,
  targetHeightMm: number,
): { drawWidthMm: number; drawHeightMm: number } {
  if (imgNaturalWidth <= 0 || imgNaturalHeight <= 0) {
    return { drawWidthMm: targetWidthMm, drawHeightMm: targetHeightMm };
  }
  const imgAspect = imgNaturalWidth / imgNaturalHeight;
  const targetAspect = targetWidthMm / targetHeightMm;

  if (imgAspect > targetAspect) {
    return {
      drawHeightMm: targetHeightMm,
      drawWidthMm: targetHeightMm * imgAspect,
    };
  }
  return {
    drawWidthMm: targetWidthMm,
    drawHeightMm: targetWidthMm / imgAspect,
  };
}

export function mmToPx(mm: number, dpi: number): number {
  return (mm / 25.4) * dpi;
}

/**
 * Creates an SVG path for a rounded rectangle with independent top and bottom corner radii.
 */
export function asymmetricRoundedRectSvgPath(rect: AsymmetricRectMm): string {
  const { x, y, width: w, height: h } = rect;
  const tr = clamp(rect.topRadius, 0, Math.min(w / 2, h / 2));
  const br = clamp(rect.bottomRadius, 0, Math.min(w / 2, h / 2));

  const segments: string[] = [`M ${roundMm(x + tr)} ${roundMm(y)}`, `H ${roundMm(x + w - tr)}`];

  if (tr > 0) {
    segments.push(`A ${roundMm(tr)} ${roundMm(tr)} 0 0 1 ${roundMm(x + w)} ${roundMm(y + tr)}`);
  }

  segments.push(`V ${roundMm(y + h - br)}`);

  if (br > 0) {
    segments.push(`A ${roundMm(br)} ${roundMm(br)} 0 0 1 ${roundMm(x + w - br)} ${roundMm(y + h)}`);
  }

  segments.push(`H ${roundMm(x + br)}`);

  if (br > 0) {
    segments.push(`A ${roundMm(br)} ${roundMm(br)} 0 0 1 ${roundMm(x)} ${roundMm(y + h - br)}`);
  }

  segments.push(`V ${roundMm(y + tr)}`);

  if (tr > 0) {
    segments.push(`A ${roundMm(tr)} ${roundMm(tr)} 0 0 1 ${roundMm(x + tr)} ${roundMm(y)}`);
  }

  segments.push('Z');
  return segments.join(' ');
}

/** Convenience uniform rounded rectangle path helper */
export function uniformRoundedRectSvgPath(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): string {
  return asymmetricRoundedRectSvgPath({
    x,
    y,
    width,
    height,
    topRadius: radius,
    bottomRadius: radius,
  });
}
