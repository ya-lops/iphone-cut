import { useEffect, useMemo, useState } from 'react';
import type { PrintLayoutConfig, SkinProjectState } from '../types/skin';
import {
  A4_SPECS,
  asymmetricRoundedRectSvgPath,
  computeA4Layout,
  roundMm,
  type SkinGeometry,
} from '../utils/templateGeometry';
import { renderSkinArtworkCanvas } from '../utils/skinRenderer';

interface A4SheetPreviewProps {
  state: SkinProjectState;
  geometry: SkinGeometry;
  loadedImage: HTMLImageElement | null;
  onUpdatePrint: (patch: Partial<PrintLayoutConfig>) => void;
}

function getSvgStrokeDasharray(style: SkinProjectState['guides']['cutLineStyle']): string | undefined {
  if (style === 'dashed') return '2.4 1.5';
  if (style === 'dotted') return '0.5 1.2';
  return undefined;
}

export function A4SheetPreview({
  state,
  geometry,
  loadedImage,
  onUpdatePrint,
}: A4SheetPreviewProps) {
  const [artworkDataUrl, setArtworkDataUrl] = useState<string>('');

  const layout = useMemo(
    () => computeA4Layout(geometry, state.print.copiesPerA4),
    [geometry, state.print.copiesPerA4],
  );

  useEffect(() => {
    const canvas = renderSkinArtworkCanvas(state, geometry, loadedImage, {
      dpi: 150,
      includeMagSafeRing: state.print.printMagSafeRing,
    });
    setArtworkDataUrl(canvas.toDataURL('image/png'));
  }, [state, geometry, loadedImage]);

  const outerCutPath = useMemo(
    () => asymmetricRoundedRectSvgPath(geometry.cutRect),
    [geometry.cutRect],
  );

  const dashArray = getSvgStrokeDasharray(state.guides.cutLineStyle);
  const cropOffset = Math.max(2.0, geometry.bleedMm + 1.2);
  const cropLen = 5.0;

  const rulerTicks = useMemo(() => {
    const items: { mm: number; h: number; major: boolean }[] = [];
    for (let mm = 0; mm <= layout.ruler.lengthMm; mm++) {
      const major = mm % 10 === 0;
      const med = mm % 5 === 0 && !major;
      items.push({ mm, h: major ? 4.5 : med ? 3.0 : 1.7, major });
    }
    return items;
  }, [layout.ruler.lengthMm]);

  return (
    <section
      aria-label="Предпросмотр листа A4 в масштабе 1:1"
      className="flex-1 flex flex-col min-w-0 min-h-0 drafting-mat overflow-hidden"
    >
      <div className="shrink-0 px-4 sm:px-6 py-2.5 bg-white/85 backdrop-blur-sm border-b border-zinc-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-zinc-600 font-mono tabular-nums">
          <span className="font-semibold text-zinc-900">ISO A4 · 210 × 297 мм</span>
          <span aria-hidden="true" className="text-zinc-300">
            ·
          </span>
          <span>Масштаб 1:1</span>
          <span aria-hidden="true" className="text-zinc-300 hidden sm:inline">
            ·
          </span>
          <span className="hidden sm:inline">
            Вставка {geometry.cutRect.width.toFixed(1)} × {geometry.cutRect.height.toFixed(1)} мм
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Количество шаблонов на листе A4"
            className="flex items-center gap-1 p-0.5 bg-zinc-100 rounded-lg border border-zinc-200/80"
          >
            <button
              type="button"
              onClick={() => onUpdatePrint({ copiesPerA4: 1 })}
              aria-pressed={state.print.copiesPerA4 === 1}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                state.print.copiesPerA4 === 1
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              1 копия
            </button>
            <button
              type="button"
              onClick={() => onUpdatePrint({ copiesPerA4: 2 })}
              aria-pressed={state.print.copiesPerA4 === 2}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                state.print.copiesPerA4 === 2
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              2 копии на A4
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-4 sm:p-6 overflow-auto">
        <div
          data-testid="a4-sheet-preview"
          style={{ aspectRatio: `${A4_SPECS.widthMm} / ${A4_SPECS.heightMm}` }}
          className="h-[min(700px,calc(100vh-11.5rem))] min-h-[460px] max-w-full bg-white border border-zinc-300 shadow-[0_18px_40px_rgba(24,24,27,0.12)]"
        >
          <svg
            viewBox={`0 0 ${A4_SPECS.widthMm} ${A4_SPECS.heightMm}`}
            className="w-full h-full block"
            role="img"
            aria-label={`Лист A4 210 на 297 миллиметров, ${state.print.copiesPerA4} ${state.print.copiesPerA4 === 1 ? 'вставка' : 'вставки'} iPhone 17 Pro`}
          >
            <rect x="0" y="0" width={A4_SPECS.widthMm} height={A4_SPECS.heightMm} fill="#FFFFFF" />

            <rect
              x={A4_SPECS.safeMarginMm}
              y={A4_SPECS.safeMarginMm}
              width={A4_SPECS.widthMm - A4_SPECS.safeMarginMm * 2}
              height={A4_SPECS.heightMm - A4_SPECS.safeMarginMm * 2}
              fill="none"
              stroke="#F4F4F5"
              strokeWidth="0.35"
              strokeDasharray="2 2"
            />

            {state.print.showDimensionNotes && (
              <g>
                <text
                  x="15"
                  y="17.5"
                  fill="#18181B"
                  fontSize="3.9"
                  fontWeight="700"
                  fontFamily="Manrope, sans-serif"
                >
                  iPhone 17 Pro — Подкладка в прозрачный чехол (нижняя панель, A4 1:1)
                </text>
                <text
                  x="15"
                  y="23.2"
                  fill="#52525B"
                  fontSize="2.8"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Вырез: {roundMm(geometry.cutRect.width).toFixed(1)} ×{' '}
                  {roundMm(geometry.cutRect.height).toFixed(1)} мм · Отступ от камеры:{' '}
                  {geometry.cameraGapMm.toFixed(1)} мм · Вылет: {geometry.bleedMm.toFixed(1)} мм ·
                  Копий: {state.print.copiesPerA4}
                </text>
                <line x1="15" y1="27.5" x2="195" y2="27.5" stroke="#E4E4E7" strokeWidth="0.28" />
              </g>
            )}

            {layout.placements.map((p) => (
              <g key={p.index}>
                {artworkDataUrl && (
                  <image
                    href={artworkDataUrl}
                    x={p.bleedXMm}
                    y={p.bleedYMm}
                    width={geometry.artworkWidthMm}
                    height={geometry.artworkHeightMm}
                    preserveAspectRatio="none"
                  />
                )}

                <g transform={`translate(${p.cutXMm}, ${p.cutYMm})`}>
                  {state.guides.showOuterCutLine && (
                    <path
                      d={outerCutPath}
                      fill="none"
                      stroke={state.guides.cutLineColor}
                      strokeWidth={Math.max(0.25, state.guides.cutLineWidthMm)}
                      strokeDasharray={dashArray}
                    />
                  )}

                  {state.guides.showCropMarks && (
                    <g stroke="#18181B" strokeWidth="0.26">
                      <line x1={-cropOffset - cropLen} y1={0} x2={-cropOffset} y2={0} />
                      <line x1={0} y1={-cropOffset - cropLen} x2={0} y2={-cropOffset} />
                      <line
                        x1={geometry.cutRect.width + cropOffset}
                        y1={0}
                        x2={geometry.cutRect.width + cropOffset + cropLen}
                        y2={0}
                      />
                      <line
                        x1={geometry.cutRect.width}
                        y1={-cropOffset - cropLen}
                        x2={geometry.cutRect.width}
                        y2={-cropOffset}
                      />
                      <line
                        x1={-cropOffset - cropLen}
                        y1={geometry.cutRect.height}
                        x2={-cropOffset}
                        y2={geometry.cutRect.height}
                      />
                      <line
                        x1={0}
                        y1={geometry.cutRect.height + cropOffset}
                        x2={0}
                        y2={geometry.cutRect.height + cropOffset + cropLen}
                      />
                      <line
                        x1={geometry.cutRect.width + cropOffset}
                        y1={geometry.cutRect.height}
                        x2={geometry.cutRect.width + cropOffset + cropLen}
                        y2={geometry.cutRect.height}
                      />
                      <line
                        x1={geometry.cutRect.width}
                        y1={geometry.cutRect.height + cropOffset}
                        x2={geometry.cutRect.width}
                        y2={geometry.cutRect.height + cropOffset + cropLen}
                      />
                    </g>
                  )}

                  {state.guides.showCenterCrosshairs && (
                    <g stroke="#71717A" strokeWidth="0.22">
                      <line
                        x1={geometry.cutRect.width / 2}
                        y1={-cropOffset - 3.5}
                        x2={geometry.cutRect.width / 2}
                        y2={-cropOffset}
                      />
                      <line
                        x1={geometry.cutRect.width / 2}
                        y1={geometry.cutRect.height + cropOffset}
                        x2={geometry.cutRect.width / 2}
                        y2={geometry.cutRect.height + cropOffset + 3.5}
                      />
                      <line
                        x1={-cropOffset - 3.5}
                        y1={geometry.cutRect.height / 2}
                        x2={-cropOffset}
                        y2={geometry.cutRect.height / 2}
                      />
                      <line
                        x1={geometry.cutRect.width + cropOffset}
                        y1={geometry.cutRect.height / 2}
                        x2={geometry.cutRect.width + cropOffset + 3.5}
                        y2={geometry.cutRect.height / 2}
                      />
                    </g>
                  )}

                  {state.guides.showScissorsIcons && (
                    <g
                      transform={`translate(${-cropOffset - 2.2}, ${geometry.cutRect.height * 0.65})`}
                      stroke="#3F3F46"
                      strokeWidth="0.28"
                      fill="none"
                    >
                      <line x1="-0.8" y1="-1.2" x2="0.5" y2="2.2" />
                      <line x1="0.8" y1="-1.2" x2="-0.5" y2="2.2" />
                      <circle cx="-1.0" cy="-1.8" r="0.7" />
                      <circle cx="1.0" cy="-1.8" r="0.7" />
                    </g>
                  )}
                </g>
              </g>
            ))}

            {state.print.showCalibrationRuler && (
              <g>
                <line
                  x1={layout.ruler.xMm}
                  y1={layout.ruler.yMm}
                  x2={layout.ruler.xMm + layout.ruler.lengthMm}
                  y2={layout.ruler.yMm}
                  stroke="#18181B"
                  strokeWidth="0.32"
                />
                {rulerTicks.map((t) => (
                  <g key={t.mm}>
                    <line
                      x1={layout.ruler.xMm + t.mm}
                      y1={layout.ruler.yMm}
                      x2={layout.ruler.xMm + t.mm}
                      y2={layout.ruler.yMm - t.h}
                      stroke="#18181B"
                      strokeWidth={t.major ? '0.3' : '0.18'}
                    />
                    {t.major && (
                      <text
                        x={layout.ruler.xMm + t.mm}
                        y={layout.ruler.yMm + 3.5}
                        textAnchor="middle"
                        fill="#3F3F46"
                        fontSize="2.3"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {t.mm === layout.ruler.lengthMm ? `${t.mm} мм` : t.mm}
                      </text>
                    )}
                  </g>
                ))}
                <text
                  x={A4_SPECS.widthMm / 2}
                  y={layout.ruler.yMm + 8.5}
                  textAnchor="middle"
                  fill="#52525B"
                  fontSize="2.55"
                  fontFamily="Manrope, sans-serif"
                >
                  Контрольная линейка 100 мм (10 см) — проверьте обычной линейкой перед вырезом
                </text>
              </g>
            )}

            {state.print.showDimensionNotes && (
              <g>
                <text
                  x={A4_SPECS.widthMm / 2}
                  y="273.5"
                  textAnchor="middle"
                  fill="#18181B"
                  fontSize="2.65"
                  fontWeight="600"
                  fontFamily="Manrope, sans-serif"
                >
                  Печатайте в масштабе 100% (Реальный размер), отключите «По размеру страницы» ·
                  Бумага 120–180 г/м²
                </text>
                <text
                  x={A4_SPECS.widthMm / 2}
                  y="278.5"
                  textAnchor="middle"
                  fill="#71717A"
                  fontSize="2.35"
                  fontFamily="Manrope, sans-serif"
                >
                  Формат листа: ISO A4 (210 × 297 мм) · Вырезается только нижняя панель под плато
                  камеры
                </text>
              </g>
            )}
          </svg>
        </div>
      </div>
    </section>
  );
}
