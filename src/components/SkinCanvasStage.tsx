import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Upload } from 'lucide-react';
import type { PreviewOverlayConfig, SkinProjectState } from '../types/skin';
import {
  IPHONE_17_PRO_SPECS,
  asymmetricRoundedRectSvgPath,
  clamp,
  roundMm,
  uniformRoundedRectSvgPath,
  type SkinGeometry,
} from '../utils/templateGeometry';
import { renderSkinArtworkCanvas } from '../utils/skinRenderer';

interface SkinCanvasStageProps {
  state: SkinProjectState;
  geometry: SkinGeometry;
  loadedImage: HTMLImageElement | null;
  onUpdateTransform: (patch: Partial<SkinProjectState['transform']>) => void;
  onResetTransform: () => void;
  onUpdatePreview: (patch: Partial<PreviewOverlayConfig>) => void;
  onDropImageFile: (file: File) => void;
}

function getSvgStrokeDasharray(style: SkinProjectState['guides']['cutLineStyle']): string | undefined {
  if (style === 'dashed') return '2.4 1.5';
  if (style === 'dotted') return '0.5 1.2';
  return undefined;
}

export function SkinCanvasStage({
  state,
  geometry,
  loadedImage,
  onUpdateTransform,
  onResetTransform,
  onUpdatePreview,
  onDropImageFile,
}: SkinCanvasStageProps) {
  const artworkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origOffsetXMm: number;
    origOffsetYMm: number;
    mmPerPx: number;
  } | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isFileDragOver, setIsFileDragOver] = useState(false);

  // Coordinate space of the editor stage is centered on the full iPhone 17 Pro body (0..71.9 × 0..150.0)
  // with padMm margin all around for crop marks, case bumper, and millimeter annotations.
  const padMm = 14;
  const viewW = IPHONE_17_PRO_SPECS.bodyWidthMm + padMm * 2;
  const viewH = IPHONE_17_PRO_SPECS.bodyHeightMm + padMm * 2;

  // Render live artwork canvas at 180 DPI (only the lower-back insert, zero upper camera section)
  useEffect(() => {
    const dest = artworkCanvasRef.current;
    if (!dest) return;

    const rendered = renderSkinArtworkCanvas(state, geometry, loadedImage, {
      dpi: 180,
      includeMagSafeRing: state.print.printMagSafeRing,
    });

    dest.width = rendered.width;
    dest.height = rendered.height;
    const ctx = dest.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, dest.width, dest.height);
      ctx.drawImage(rendered, 0, 0);
    }
  }, [state, geometry, loadedImage]);

  // Paths in physical iPhone 17 Pro body coordinates (0,0 = phone top-left)
  const phoneBodyPath = useMemo(
    () =>
      uniformRoundedRectSvgPath(
        0,
        0,
        IPHONE_17_PRO_SPECS.bodyWidthMm,
        IPHONE_17_PRO_SPECS.bodyHeightMm,
        IPHONE_17_PRO_SPECS.bodyCornerRadiusMm,
      ),
    [],
  );

  const caseOuterPath = useMemo(
    () =>
      uniformRoundedRectSvgPath(
        -2.4,
        -2.4,
        IPHONE_17_PRO_SPECS.bodyWidthMm + 4.8,
        IPHONE_17_PRO_SPECS.bodyHeightMm + 4.8,
        IPHONE_17_PRO_SPECS.bodyCornerRadiusMm + 2.4,
      ),
    [],
  );

  const cameraPlateauPath = useMemo(
    () =>
      uniformRoundedRectSvgPath(
        IPHONE_17_PRO_SPECS.cameraPlateau.xMm,
        IPHONE_17_PRO_SPECS.cameraPlateau.yMm,
        IPHONE_17_PRO_SPECS.cameraPlateau.widthMm,
        IPHONE_17_PRO_SPECS.cameraPlateau.heightMm,
        IPHONE_17_PRO_SPECS.cameraPlateau.radiusMm,
      ),
    [],
  );

  const ceramicWindowPath = useMemo(
    () =>
      uniformRoundedRectSvgPath(
        IPHONE_17_PRO_SPECS.ceramicShieldWindow.xMm,
        IPHONE_17_PRO_SPECS.ceramicShieldWindow.yMm,
        IPHONE_17_PRO_SPECS.ceramicShieldWindow.widthMm,
        IPHONE_17_PRO_SPECS.ceramicShieldWindow.heightMm,
        IPHONE_17_PRO_SPECS.ceramicShieldWindow.radiusMm,
      ),
    [],
  );

  const insertCutPath = useMemo(
    () =>
      asymmetricRoundedRectSvgPath({
        ...geometry.cutRect,
        x: geometry.cutOffsetXInBodyMm,
        y: geometry.cutOffsetYInBodyMm,
      }),
    [geometry],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!state.imageSrc) return;
    const rect = stageContainerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const mmPerPx = viewW / rect.width;
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origOffsetXMm: state.transform.offsetXMm,
      origOffsetYMm: state.transform.offsetYMm,
      mmPerPx,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dxMm = (e.clientX - drag.startX) * drag.mmPerPx;
    const dyMm = (e.clientY - drag.startY) * drag.mmPerPx;

    onUpdateTransform({
      offsetXMm: roundMm(clamp(drag.origOffsetXMm + dxMm, -90, 90)),
      offsetYMm: roundMm(clamp(drag.origOffsetYMm + dyMm, -120, 120)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current?.pointerId === e.pointerId) {
      dragStateRef.current = null;
      setIsDragging(false);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!state.imageSrc) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.05 : 0.95;
    const nextScale = Math.round(clamp(state.transform.scale * factor, 0.3, 3.0) * 100) / 100;
    onUpdateTransform({ scale: nextScale });
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsFileDragOver(true);
  };

  const handleDragLeave = () => {
    setIsFileDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsFileDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onDropImageFile(file);
    }
  };

  // Position the lower-back bleed artwork canvas accurately in physical body coordinates
  const bleedXInBody = geometry.cutOffsetXInBodyMm + geometry.bleedRect.x;
  const bleedYInBody = geometry.cutOffsetYInBodyMm + geometry.bleedRect.y;

  const canvasLeftPct = ((padMm + bleedXInBody) / viewW) * 100;
  const canvasTopPct = ((padMm + bleedYInBody) / viewH) * 100;
  const canvasWidthPct = (geometry.artworkWidthMm / viewW) * 100;
  const canvasHeightPct = (geometry.artworkHeightMm / viewH) * 100;

  const dashArray = getSvgStrokeDasharray(state.guides.cutLineStyle);
  const cutX = geometry.cutOffsetXInBodyMm;
  const cutY = geometry.cutOffsetYInBodyMm;
  const cutW = geometry.cutRect.width;
  const cutH = geometry.cutRect.height;
  const cropOffset = Math.max(2.0, geometry.bleedMm + 1.2);
  const cropLen = 4.8;

  return (
    <section
      aria-label="Рабочий холст iPhone 17 Pro"
      className="flex-1 flex flex-col min-w-0 min-h-0 drafting-mat relative overflow-hidden"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Top quiet utility bar */}
      <div className="shrink-0 px-4 sm:px-6 py-2.5 bg-white/85 backdrop-blur-sm border-b border-zinc-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-zinc-600 font-mono tabular-nums">
          <span className="font-semibold text-zinc-900">iPhone 17 Pro</span>
          <span aria-hidden="true" className="text-zinc-300">
            ·
          </span>
          <span>
            Вставка {cutW.toFixed(1)} × {cutH.toFixed(1)} мм
          </span>
          <span aria-hidden="true" className="text-zinc-300 hidden sm:inline">
            ·
          </span>
          <span className="hidden sm:inline">Нижняя часть под камерой</span>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Слои превью"
            className="flex items-center gap-1 p-0.5 bg-zinc-100 rounded-lg border border-zinc-200/80"
          >
            <button
              type="button"
              onClick={() => onUpdatePreview({ showPhoneBody: !state.preview.showPhoneBody })}
              aria-pressed={state.preview.showPhoneBody}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                state.preview.showPhoneBody
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Корпус 17 Pro
            </button>
            <button
              type="button"
              onClick={() => onUpdatePreview({ showCaseRim: !state.preview.showCaseRim })}
              aria-pressed={state.preview.showCaseRim}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                state.preview.showCaseRim
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Чехол
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdatePreview({ showMagSafePreview: !state.preview.showMagSafePreview })
              }
              aria-pressed={state.preview.showMagSafePreview}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                state.preview.showMagSafePreview
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              MagSafe
            </button>
          </div>

          <button
            type="button"
            onClick={onResetTransform}
            title="Сбросить положение и масштаб картинки"
            aria-label="Сбросить положение картинки"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 bg-white hover:bg-zinc-50 border border-zinc-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Центрировать</span>
          </button>
        </div>
      </div>

      {/* Main interactive stage */}
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-4 sm:p-6 overflow-auto">
        <div
          ref={stageContainerRef}
          data-testid="skin-editor-stage"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          style={{ aspectRatio: `${viewW} / ${viewH}` }}
          className={`relative h-[min(640px,calc(100vh-12.5rem))] max-h-[680px] min-h-[420px] max-w-full select-none touch-none ${
            state.imageSrc ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
          }`}
        >
          {/* Layer 1 (Back): Authentic iPhone 17 Pro unibody aluminum chassis & tall full-width camera plateau */}
          <svg
            viewBox={`${-padMm} ${-padMm} ${viewW} ${viewH}`}
            className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="unibodyAluminum" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#E4E4E7" />
                <stop offset="45%" stopColor="#D4D4D8" />
                <stop offset="100%" stopColor="#C4C4CA" />
              </linearGradient>
              <linearGradient id="plateauMetal" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#D9D9DE" />
                <stop offset="100%" stopColor="#B8B8C0" />
              </linearGradient>
              <radialGradient id="proLensGlass" cx="34%" cy="32%" r="68%">
                <stop offset="0%" stopColor="#3B4F72" />
                <stop offset="48%" stopColor="#12161F" />
                <stop offset="100%" stopColor="#07080B" />
              </radialGradient>
              <linearGradient id="lensBezel" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F4F4F5" />
                <stop offset="50%" stopColor="#A1A1AA" />
                <stop offset="100%" stopColor="#52525B" />
              </linearGradient>
              <filter id="bodyShadow" x="-15%" y="-10%" width="130%" height="125%">
                <feDropShadow dx="0" dy="3.5" stdDeviation="3.5" floodColor="#18181B" floodOpacity="0.14" />
              </filter>
              <filter id="plateauShadow" x="-10%" y="-10%" width="120%" height="128%">
                <feDropShadow dx="0" dy="1.2" stdDeviation="1.1" floodColor="#18181B" floodOpacity="0.18" />
              </filter>
            </defs>

            {state.preview.showPhoneBody && (
              <g filter="url(#bodyShadow)">
                {/* Side hardware buttons (rear view: left = Power + Camera Control, right = Action + Volume) */}
                <rect x="-0.85" y="42" width="1.1" height="14.5" rx="0.4" fill="#A1A1AA" />
                <rect x="-0.85" y="96" width="1.0" height="10.5" rx="0.4" fill="#A1A1AA" />
                <rect x={IPHONE_17_PRO_SPECS.bodyWidthMm - 0.25} y="29" width="1.1" height="6.2" rx="0.4" fill="#A1A1AA" />
                <rect x={IPHONE_17_PRO_SPECS.bodyWidthMm - 0.25} y="41" width="1.1" height="11.2" rx="0.4" fill="#A1A1AA" />
                <rect x={IPHONE_17_PRO_SPECS.bodyWidthMm - 0.25} y="55" width="1.1" height="11.2" rx="0.4" fill="#A1A1AA" />

                {/* Unibody aluminum shell */}
                <path
                  d={phoneBodyPath}
                  fill="url(#unibodyAluminum)"
                  stroke="#9CA3AF"
                  strokeWidth="0.45"
                />

                {/* Subtle Ceramic Shield back glass inset panel outline */}
                <path
                  d={ceramicWindowPath}
                  fill="#F4F4F5"
                  fillOpacity="0.55"
                  stroke="#A1A1AA"
                  strokeWidth="0.3"
                />

                {/* Tall full-width iPhone 17 Pro raised camera plateau */}
                <g filter="url(#plateauShadow)">
                  <path
                    d={cameraPlateauPath}
                    fill="url(#plateauMetal)"
                    stroke="#8E8E96"
                    strokeWidth="0.42"
                  />
                  {/* Subtle inner metallic highlight bevel */}
                  <path
                    d={uniformRoundedRectSvgPath(
                      IPHONE_17_PRO_SPECS.cameraPlateau.xMm + 0.5,
                      IPHONE_17_PRO_SPECS.cameraPlateau.yMm + 0.5,
                      IPHONE_17_PRO_SPECS.cameraPlateau.widthMm - 1.0,
                      IPHONE_17_PRO_SPECS.cameraPlateau.heightMm - 1.0,
                      IPHONE_17_PRO_SPECS.cameraPlateau.radiusMm - 0.4,
                    )}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeOpacity="0.42"
                    strokeWidth="0.3"
                  />

                  {/* Triple 48MP Pro Fusion camera lenses (left triangle) */}
                  {IPHONE_17_PRO_SPECS.lenses.map((lens) => (
                    <g key={lens.id}>
                      {/* Machined aluminum lens ring */}
                      <circle
                        cx={lens.cxMm}
                        cy={lens.cyMm}
                        r={lens.outerRadiusMm}
                        fill="url(#lensBezel)"
                        stroke="#71717A"
                        strokeWidth="0.35"
                      />
                      {/* Dark inner housing */}
                      <circle cx={lens.cxMm} cy={lens.cyMm} r={lens.outerRadiusMm - 1.05} fill="#111216" />
                      {/* Sapphire optical glass */}
                      <circle cx={lens.cxMm} cy={lens.cyMm} r={lens.innerRadiusMm + 0.9} fill="url(#proLensGlass)" />
                      {/* Center aperture */}
                      <circle
                        cx={lens.cxMm}
                        cy={lens.cyMm}
                        r={lens.innerRadiusMm * 0.62}
                        fill="#050608"
                        stroke="#25344E"
                        strokeWidth="0.35"
                      />
                      {/* Subtle optical coating reflection */}
                      <circle
                        cx={lens.cxMm - 1.4}
                        cy={lens.cyMm - 1.4}
                        r="0.95"
                        fill="#93C5FD"
                        fillOpacity="0.42"
                      />
                    </g>
                  ))}

                  {/* Far-right Flash, Mic, LiDAR stack */}
                  <circle
                    cx={IPHONE_17_PRO_SPECS.flash.cxMm}
                    cy={IPHONE_17_PRO_SPECS.flash.cyMm}
                    r={IPHONE_17_PRO_SPECS.flash.radiusMm}
                    fill="#FEF3C7"
                    stroke="#A1A1AA"
                    strokeWidth="0.35"
                  />
                  <circle
                    cx={IPHONE_17_PRO_SPECS.flash.cxMm}
                    cy={IPHONE_17_PRO_SPECS.flash.cyMm}
                    r={IPHONE_17_PRO_SPECS.flash.radiusMm * 0.55}
                    fill="#FDE68A"
                  />
                  <circle
                    cx={IPHONE_17_PRO_SPECS.mic.cxMm}
                    cy={IPHONE_17_PRO_SPECS.mic.cyMm}
                    r={IPHONE_17_PRO_SPECS.mic.radiusMm}
                    fill="#18181B"
                  />
                  <circle
                    cx={IPHONE_17_PRO_SPECS.lidar.cxMm}
                    cy={IPHONE_17_PRO_SPECS.lidar.cyMm}
                    r={IPHONE_17_PRO_SPECS.lidar.radiusMm}
                    fill="#111216"
                    stroke="#71717A"
                    strokeWidth="0.35"
                  />
                </g>
              </g>
            )}
          </svg>

          {/* Layer 2: Rendered high-DPI LOWER-ONLY paper insert artwork canvas */}
          <canvas
            ref={artworkCanvasRef}
            data-testid="skin-artwork-canvas"
            style={{
              left: `${canvasLeftPct}%`,
              top: `${canvasTopPct}%`,
              width: `${canvasWidthPct}%`,
              height: `${canvasHeightPct}%`,
            }}
            className="absolute pointer-events-none"
          />

          {/* Layer 3 (Front): Clear silicone case bumper, MagSafe alignment, and scissor cutting guides */}
          <svg
            viewBox={`${-padMm} ${-padMm} ${viewW} ${viewH}`}
            className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="caseGlassRim" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
                <stop offset="45%" stopColor="#E4E4E7" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#A1A1AA" stopOpacity="0.48" />
              </linearGradient>
            </defs>

            {/* Clear silicone case bumper around full iPhone 17 Pro + raised lip around camera plateau */}
            {state.preview.showCaseRim && (
              <g>
                <path
                  d={caseOuterPath}
                  fill="none"
                  stroke="url(#caseGlassRim)"
                  strokeWidth="2.3"
                />
                <path
                  d={caseOuterPath}
                  fill="none"
                  stroke="rgba(24, 24, 27, 0.22)"
                  strokeWidth="0.35"
                />
                {/* Clear case lip edge below camera plateau */}
                <path
                  d={uniformRoundedRectSvgPath(
                    IPHONE_17_PRO_SPECS.cameraPlateau.xMm - 1.1,
                    IPHONE_17_PRO_SPECS.cameraPlateau.yMm - 1.1,
                    IPHONE_17_PRO_SPECS.cameraPlateau.widthMm + 2.2,
                    IPHONE_17_PRO_SPECS.cameraPlateau.heightMm + 2.2,
                    IPHONE_17_PRO_SPECS.cameraPlateau.radiusMm + 1.0,
                  )}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.55)"
                  strokeWidth="0.8"
                />
              </g>
            )}

            {/* MagSafe visual alignment ring */}
            {state.preview.showMagSafePreview && (
              <g opacity="0.72">
                <circle
                  cx={IPHONE_17_PRO_SPECS.magSafe.cxMm}
                  cy={IPHONE_17_PRO_SPECS.magSafe.cyMm}
                  r={
                    (IPHONE_17_PRO_SPECS.magSafe.outerRadiusMm +
                      IPHONE_17_PRO_SPECS.magSafe.innerRadiusMm) /
                    2
                  }
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={
                    IPHONE_17_PRO_SPECS.magSafe.outerRadiusMm -
                    IPHONE_17_PRO_SPECS.magSafe.innerRadiusMm
                  }
                  strokeOpacity="0.35"
                />
                <circle
                  cx={IPHONE_17_PRO_SPECS.magSafe.cxMm}
                  cy={IPHONE_17_PRO_SPECS.magSafe.cyMm}
                  r={IPHONE_17_PRO_SPECS.magSafe.outerRadiusMm}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="0.3"
                  strokeDasharray="1.5 1.5"
                />
                <rect
                  x={
                    IPHONE_17_PRO_SPECS.magSafe.cxMm -
                    IPHONE_17_PRO_SPECS.magSafe.alignBarWidthMm / 2
                  }
                  y={IPHONE_17_PRO_SPECS.magSafe.alignBarTopMm}
                  width={IPHONE_17_PRO_SPECS.magSafe.alignBarWidthMm}
                  height={IPHONE_17_PRO_SPECS.magSafe.alignBarHeightMm}
                  rx={IPHONE_17_PRO_SPECS.magSafe.alignBarWidthMm / 2}
                  fill="#FFFFFF"
                  fillOpacity="0.35"
                />
              </g>
            )}

            {/* Exact lower-insert outer cut contour line */}
            {state.guides.showOuterCutLine && (
              <path
                d={insertCutPath}
                fill="none"
                stroke={state.guides.cutLineColor}
                strokeWidth={Math.max(0.3, state.guides.cutLineWidthMm)}
                strokeDasharray={dashArray}
              />
            )}

            {/* Corner crop marks around the lower paper insert */}
            {state.guides.showCropMarks && (
              <g stroke="#18181B" strokeWidth="0.32">
                {/* Top-left of lower insert */}
                <line x1={cutX - cropOffset - cropLen} y1={cutY} x2={cutX - cropOffset} y2={cutY} />
                <line x1={cutX} y1={cutY - cropOffset - cropLen} x2={cutX} y2={cutY - cropOffset} />
                {/* Top-right of lower insert */}
                <line
                  x1={cutX + cutW + cropOffset}
                  y1={cutY}
                  x2={cutX + cutW + cropOffset + cropLen}
                  y2={cutY}
                />
                <line
                  x1={cutX + cutW}
                  y1={cutY - cropOffset - cropLen}
                  x2={cutX + cutW}
                  y2={cutY - cropOffset}
                />
                {/* Bottom-left of lower insert */}
                <line
                  x1={cutX - cropOffset - cropLen}
                  y1={cutY + cutH}
                  x2={cutX - cropOffset}
                  y2={cutY + cutH}
                />
                <line
                  x1={cutX}
                  y1={cutY + cutH + cropOffset}
                  x2={cutX}
                  y2={cutY + cutH + cropOffset + cropLen}
                />
                {/* Bottom-right of lower insert */}
                <line
                  x1={cutX + cutW + cropOffset}
                  y1={cutY + cutH}
                  x2={cutX + cutW + cropOffset + cropLen}
                  y2={cutY + cutH}
                />
                <line
                  x1={cutX + cutW}
                  y1={cutY + cutH + cropOffset}
                  x2={cutX + cutW}
                  y2={cutY + cutH + cropOffset + cropLen}
                />
              </g>
            )}

            {/* Center alignment ticks for the lower paper insert */}
            {state.guides.showCenterCrosshairs && (
              <g stroke="#71717A" strokeWidth="0.28">
                <line
                  x1={cutX + cutW / 2}
                  y1={cutY + cutH + cropOffset}
                  x2={cutX + cutW / 2}
                  y2={cutY + cutH + cropOffset + 3.5}
                />
                <line
                  x1={cutX - cropOffset - 3.5}
                  y1={cutY + cutH / 2}
                  x2={cutX - cropOffset}
                  y2={cutY + cutH / 2}
                />
                <line
                  x1={cutX + cutW + cropOffset}
                  y1={cutY + cutH / 2}
                  x2={cutX + cutW + cropOffset + 3.5}
                  y2={cutY + cutH / 2}
                />
              </g>
            )}

            {/* Minimal vector scissors icon near left cutting guide of the lower insert */}
            {state.guides.showScissorsIcons && (
              <g
                transform={`translate(${cutX - cropOffset - 2.6}, ${cutY + cutH * 0.72})`}
                stroke="#3F3F46"
                strokeWidth="0.32"
                fill="none"
              >
                <line x1="-0.9" y1="-1.3" x2="0.6" y2="2.4" />
                <line x1="0.9" y1="-1.3" x2="-0.6" y2="2.4" />
                <circle cx="-1.1" cy="-2.0" r="0.85" />
                <circle cx="1.1" cy="-2.0" r="0.85" />
              </g>
            )}

            {/* Millimeter dimension annotations strictly for the printable lower insert */}
            <g fill="#52525B" fontSize="3.15" fontFamily="JetBrains Mono, monospace">
              <text
                x={cutX + cutW / 2}
                y={IPHONE_17_PRO_SPECS.bodyHeightMm + 11.2}
                textAnchor="middle"
                fontWeight="500"
              >
                {cutW.toFixed(1)} мм
              </text>
              <text
                x={-10.2}
                y={cutY + cutH / 2}
                textAnchor="middle"
                fontWeight="500"
                transform={`rotate(-90, -10.2, ${cutY + cutH / 2})`}
              >
                {cutH.toFixed(1)} мм
              </text>
            </g>
          </svg>
        </div>

        <p className="mt-2 text-xs text-zinc-500 text-center">
          {state.imageSrc
            ? 'Перетаскивайте картинку по нижней панели · Колесо мыши меняет масштаб · Печатается только вставка под камерой'
            : 'Режим чистой заливки и текстуры · Загрузите фото справа или перетащите файл на макет'}
        </p>
      </div>

      {isFileDragOver && (
        <div className="absolute inset-3 rounded-xl border-2 border-dashed border-[#D9481E] bg-white/90 backdrop-blur-xs flex flex-col items-center justify-center gap-2 z-20 pointer-events-none">
          <Upload className="w-7 h-7 text-[#D9481E]" aria-hidden="true" />
          <p className="text-sm font-semibold text-zinc-900">
            Отпустите изображение для подкладки iPhone 17 Pro
          </p>
        </div>
      )}
    </section>
  );
}
