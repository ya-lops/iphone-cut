import test from 'node:test';
import assert from 'node:assert/strict';
import {
  A4_SPECS,
  IPHONE_17_PRO_SPECS,
  asymmetricRoundedRectSvgPath,
  computeA4Layout,
  computeCoverDrawSizeMm,
  computeSkinGeometry,
  mmToPx,
} from './templateGeometry';

test('iPhone 17 Pro lower-back insert starts strictly below camera plateau with exact mm math', () => {
  const geo = computeSkinGeometry({
    insertStyle: 'full_lower',
    caseInsetMm: 1.0,
    cameraGapMm: 2.0,
    topCornerRadiusMm: 3.0,
    bleedMm: 1.5,
  });

  // Camera plateau ends at 42.0 mm from phone top; insert starts at 44.0 mm
  assert.equal(IPHONE_17_PRO_SPECS.cameraPlateau.bottomYMm, 42.0);
  assert.equal(geo.cutOffsetYInBodyMm, 44.0);
  assert.equal(geo.cutOffsetXInBodyMm, 1.0);

  // Width: 71.9 - 2.0 = 69.9 mm; Height: (150.0 - 1.0) - 44.0 = 105.0 mm
  assert.equal(geo.cutRect.width, 69.9);
  assert.equal(geo.cutRect.height, 105.0);
  assert.equal(geo.cutRect.topRadius, 3.0);
  assert.equal(geo.cutRect.bottomRadius, 10.2);

  // Bleed extends outward by 1.5 mm on all sides
  assert.equal(geo.artworkWidthMm, 72.9);
  assert.equal(geo.artworkHeightMm, 108.0);
});

test('Ceramic Shield window preset produces narrower inset panel strictly below camera plateau', () => {
  const fullGeo = computeSkinGeometry({
    insertStyle: 'full_lower',
    caseInsetMm: 1.0,
    cameraGapMm: 2.0,
    topCornerRadiusMm: 3.0,
    bleedMm: 1.5,
  });
  const winGeo = computeSkinGeometry({
    insertStyle: 'ceramic_window',
    caseInsetMm: 1.0,
    cameraGapMm: 2.0,
    topCornerRadiusMm: 6.5,
    bleedMm: 1.5,
  });

  assert.ok(winGeo.cutOffsetYInBodyMm >= IPHONE_17_PRO_SPECS.cameraPlateau.bottomYMm);
  assert.ok(winGeo.cutRect.width < fullGeo.cutRect.width);
  assert.ok(winGeo.cutRect.height < fullGeo.cutRect.height);
});

test('A4 1-up and 2-up layouts fit lower-back inserts comfortably inside 210x297 mm safe margins', () => {
  const geo = computeSkinGeometry({
    insertStyle: 'full_lower',
    caseInsetMm: 0.0,
    cameraGapMm: 1.0,
    topCornerRadiusMm: 0.0,
    bleedMm: 2.0,
  });

  const single = computeA4Layout(geo, 1);
  assert.equal(single.pageWidthMm, A4_SPECS.widthMm);
  assert.equal(single.pageHeightMm, A4_SPECS.heightMm);
  assert.equal(single.placements.length, 1);
  assert.equal(single.fitsWithinSafeMargins, true);

  const dual = computeA4Layout(geo, 2);
  assert.equal(dual.placements.length, 2);
  assert.equal(dual.fitsWithinSafeMargins, true);
  const gap = dual.placements[1].bleedXMm - (dual.placements[0].bleedXMm + geo.artworkWidthMm);
  assert.ok(gap >= 12, 'Dual A4 lower inserts must have generous cutting clearance');
});

test('asymmetricRoundedRectSvgPath handles straight top corners (0 mm) and rounded bottom corners', () => {
  const sharpTop = asymmetricRoundedRectSvgPath({
    x: 0,
    y: 0,
    width: 70,
    height: 105,
    topRadius: 0,
    bottomRadius: 10,
  });
  assert.ok(sharpTop.startsWith('M 0 0 H 70 V 95 A 10 10'));
  assert.ok(Math.abs(mmToPx(25.4, 300) - 300) < 0.001);

  const cover = computeCoverDrawSizeMm(1000, 1000, 72.9, 108);
  assert.equal(cover.drawHeightMm, 108);
  assert.equal(cover.drawWidthMm, 108);
});
