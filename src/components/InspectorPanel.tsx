import React, { useRef } from 'react';
import {
  Check,
  Download,
  FlipHorizontal2,
  FlipVertical2,
  ImagePlus,
  Layers,
  Palette,
  Printer,
  RotateCcw,
  Scissors,
  Trash2,
} from 'lucide-react';
import type {
  ColorStyleConfig,
  CutGuideConfig,
  CutLineStyle,
  ImageTransform,
  InsertShapeStyle,
  InspectorTab,
  PresetArtwork,
  PrintLayoutConfig,
  SkinProjectState,
  TextureConfig,
  TintBlendMode,
} from '../types/skin';
import {
  BLEND_MODE_OPTIONS,
  COLOR_SWATCHES,
  CUT_LINE_COLORS,
  PRESET_ARTWORKS,
  TEXTURE_OPTIONS,
} from '../constants/presets';
import type { SkinGeometry } from '../utils/templateGeometry';

interface InspectorPanelProps {
  activeTab: InspectorTab;
  onChangeTab: (tab: InspectorTab) => void;
  state: SkinProjectState;
  geometry: SkinGeometry;
  onSelectFile: (file: File) => void;
  onSelectPreset: (preset: PresetArtwork) => void;
  onClearImage: () => void;
  onUpdateTransform: (patch: Partial<ImageTransform>) => void;
  onResetTransform: () => void;
  onUpdateColor: (patch: Partial<ColorStyleConfig>) => void;
  onResetTone: () => void;
  onUpdateTexture: (patch: Partial<TextureConfig>) => void;
  onUpdateGuides: (patch: Partial<CutGuideConfig>) => void;
  onUpdatePrint: (patch: Partial<PrintLayoutConfig>) => void;
  onExportPdf: () => void;
  onExportPng: () => void;
  isExporting: boolean;
  lastExportMessage: string | null;
}

const TABS: { id: InspectorTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
  [
    { id: 'image', label: 'Фото', icon: ImagePlus },
    { id: 'style', label: 'Стиль', icon: Palette },
    { id: 'cut', label: 'Вырез', icon: Scissors },
    { id: 'print', label: 'Лист A4', icon: Printer },
  ];

interface SliderRowProps {
  id: string;
  label: string;
  valueDisplay: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

function SliderRow({
  id,
  label,
  valueDisplay,
  value,
  min,
  max,
  step,
  onChange,
}: SliderRowProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-zinc-700">
          {label}
        </label>
        <span className="text-xs font-mono text-zinc-500 tabular-nums">{valueDisplay}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full studio-slider"
      />
    </div>
  );
}

interface CheckboxRowProps {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function CheckboxRow({ id, label, description, checked, onChange }: CheckboxRowProps) {
  return (
    <label
      htmlFor={id}
      className="flex items-start justify-between gap-3 py-1.5 cursor-pointer select-none group"
    >
      <div className="min-w-0">
        <span className="block text-xs font-medium text-zinc-800 group-hover:text-zinc-950">
          {label}
        </span>
        {description && <span className="block text-[11px] text-zinc-500 mt-0.5">{description}</span>}
      </div>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 rounded border-zinc-300 accent-[#D9481E] shrink-0"
      />
    </label>
  );
}

export function InspectorPanel({
  activeTab,
  onChangeTab,
  state,
  geometry,
  onSelectFile,
  onSelectPreset,
  onClearImage,
  onUpdateTransform,
  onResetTransform,
  onUpdateColor,
  onResetTone,
  onUpdateTexture,
  onUpdateGuides,
  onUpdatePrint,
  onExportPdf,
  onExportPng,
  isExporting,
  lastExportMessage,
}: InspectorPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    e.target.value = '';
  };

  return (
    <aside
      aria-label="Панель настроек шаблона"
      className="w-full lg:w-[376px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-zinc-200 flex flex-col min-h-0"
    >
      {/* Tab navigation bar */}
      <div
        role="tablist"
        aria-label="Разделы настроек"
        className="shrink-0 grid grid-cols-4 border-b border-zinc-200 bg-zinc-50/70 px-1.5 pt-1.5 gap-1"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => onChangeTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-t-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-white text-zinc-900 border-t border-x border-zinc-200 -mb-px'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-full">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable panel body */}
      <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-5 space-y-6">
        {activeTab === 'image' && (
          <>
            {/* Upload block */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-900">Изображение подкладки</h2>
                {state.imageSrc && (
                  <button
                    type="button"
                    onClick={onClearImage}
                    className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Убрать фото</span>
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleFileInputChange}
                className="sr-only"
                aria-label="Загрузить изображение с устройства"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2.5 py-3 px-4 border border-dashed border-zinc-300 hover:border-[#D9481E] hover:bg-[#D9481E]/[0.03] rounded-xl text-xs font-semibold text-zinc-800 transition-colors"
              >
                <ImagePlus className="w-4 h-4 text-[#D9481E]" aria-hidden="true" />
                <span>Загрузить своё фото (JPG, PNG, WebP)</span>
              </button>

              {state.imageSrc && (
                <p className="text-xs text-zinc-500 truncate">
                  Активно: <span className="text-zinc-800 font-medium">{state.imageLabel}</span>
                </p>
              )}
            </div>

            {/* Built-in gallery presets */}
            <div className="space-y-2.5 pt-4 border-t border-zinc-100">
              <h3 className="text-xs font-semibold text-zinc-900">Готовые арты для печати</h3>
              <div className="grid grid-cols-2 gap-2.5">
                {PRESET_ARTWORKS.map((preset) => {
                  const selected = state.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset)}
                      aria-pressed={selected}
                      className={`group text-left rounded-lg overflow-hidden border transition-all ${
                        selected
                          ? 'border-[#D9481E] ring-1 ring-[#D9481E]'
                          : 'border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      <div
                        className="h-20 w-full bg-zinc-100 relative overflow-hidden"
                        style={{ backgroundColor: preset.recommendedBaseColor }}
                      >
                        <img
                          src={preset.src}
                          alt={preset.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                        {selected && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#D9481E] text-white flex items-center justify-center shadow-xs">
                            <Check className="w-3 h-3" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                      <div className="px-2.5 py-1.5 bg-white">
                        <div className="text-xs font-semibold text-zinc-900 truncate">
                          {preset.title}
                        </div>
                        <div className="text-[11px] text-zinc-500 truncate">{preset.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Geometry transform controls */}
            <div className="space-y-4 pt-4 border-t border-zinc-100">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-zinc-900">Позиция и кадрирование</h3>
                <button
                  type="button"
                  onClick={onResetTransform}
                  className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Сбросить</span>
                </button>
              </div>

              <SliderRow
                id="img-scale"
                label="Масштаб"
                valueDisplay={`${Math.round(state.transform.scale * 100)}%`}
                value={state.transform.scale}
                min={0.3}
                max={3.0}
                step={0.02}
                onChange={(v) => onUpdateTransform({ scale: v })}
              />

              <SliderRow
                id="img-rotate"
                label="Поворот"
                valueDisplay={`${state.transform.rotationDeg}°`}
                value={state.transform.rotationDeg}
                min={-180}
                max={180}
                step={1}
                onChange={(v) => onUpdateTransform({ rotationDeg: v })}
              />

              <SliderRow
                id="img-offset-x"
                label="Смещение по X"
                valueDisplay={`${state.transform.offsetXMm.toFixed(1)} мм`}
                value={state.transform.offsetXMm}
                min={-70}
                max={70}
                step={0.5}
                onChange={(v) => onUpdateTransform({ offsetXMm: v })}
              />

              <SliderRow
                id="img-offset-y"
                label="Смещение по Y"
                valueDisplay={`${state.transform.offsetYMm.toFixed(1)} мм`}
                value={state.transform.offsetYMm}
                min={-120}
                max={120}
                step={0.5}
                onChange={(v) => onUpdateTransform({ offsetYMm: v })}
              />

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onUpdateTransform({ flipX: !state.transform.flipX })}
                  aria-pressed={state.transform.flipX}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-medium transition-colors ${
                    state.transform.flipX
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Отразить X</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateTransform({ flipY: !state.transform.flipY })}
                  aria-pressed={state.transform.flipY}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-medium transition-colors ${
                    state.transform.flipY
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  <FlipVertical2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Отразить Y</span>
                </button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'style' && (
          <>
            {/* Base background color */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-900">Базовый цвет фона</h2>
                <label className="inline-flex items-center gap-2 text-xs font-mono text-zinc-600 cursor-pointer">
                  <span>{state.color.baseColor.toUpperCase()}</span>
                  <input
                    type="color"
                    aria-label="Выбрать базовый цвет"
                    value={state.color.baseColor}
                    onChange={(e) => onUpdateColor({ baseColor: e.target.value })}
                    className="w-6 h-6 rounded border border-zinc-300 cursor-pointer bg-transparent p-0"
                  />
                </label>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {COLOR_SWATCHES.map((swatch) => {
                  const active = state.color.baseColor.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.name}
                      aria-label={`Цвет фона: ${swatch.name}`}
                      aria-pressed={active}
                      onClick={() => onUpdateColor({ baseColor: swatch.hex })}
                      className={`h-8 rounded-lg border transition-transform ${
                        active
                          ? 'ring-2 ring-[#D9481E] ring-offset-1 border-zinc-400 scale-95'
                          : 'border-zinc-200 hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Color tint / overlay */}
            <div className="space-y-3.5 pt-4 border-t border-zinc-100">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-zinc-900">Тонирование и наложение</h3>
                <label className="inline-flex items-center gap-2 text-xs font-mono text-zinc-600 cursor-pointer">
                  <span>{state.color.tintColor.toUpperCase()}</span>
                  <input
                    type="color"
                    aria-label="Цвет тонирования"
                    value={state.color.tintColor}
                    onChange={(e) => onUpdateColor({ tintColor: e.target.value })}
                    className="w-6 h-6 rounded border border-zinc-300 cursor-pointer bg-transparent p-0"
                  />
                </label>
              </div>

              <SliderRow
                id="tint-opacity"
                label="Плотность тонирования"
                valueDisplay={`${state.color.tintOpacity}%`}
                value={state.color.tintOpacity}
                min={0}
                max={100}
                step={1}
                onChange={(v) => onUpdateColor({ tintOpacity: v })}
              />

              <div className="space-y-1.5">
                <label htmlFor="tint-blend" className="block text-xs font-medium text-zinc-700">
                  Режим смешивания
                </label>
                <select
                  id="tint-blend"
                  value={state.color.tintBlendMode}
                  onChange={(e) =>
                    onUpdateColor({ tintBlendMode: e.target.value as TintBlendMode })
                  }
                  className="w-full px-3 py-2 text-xs font-medium text-zinc-900 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#D9481E]"
                >
                  {BLEND_MODE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Texture selector */}
            <div className="space-y-3.5 pt-4 border-t border-zinc-100">
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-zinc-900">Фактура и текстура печати</h3>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {TEXTURE_OPTIONS.map((tex) => {
                  const active = state.texture.id === tex.id;
                  return (
                    <button
                      key={tex.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateTexture({ id: tex.id })}
                      className={`text-left px-3 py-2 rounded-lg border transition-colors ${
                        active
                          ? 'border-[#D9481E] bg-[#D9481E]/[0.04]'
                          : 'border-zinc-200 hover:border-zinc-400 bg-white'
                      }`}
                    >
                      <div className="text-xs font-semibold text-zinc-900 truncate">{tex.label}</div>
                      <div className="text-[11px] text-zinc-500 truncate mt-0.5">
                        {tex.description}
                      </div>
                    </button>
                  );
                })}
              </div>

              {state.texture.id !== 'none' && (
                <div className="space-y-3 pt-1">
                  <SliderRow
                    id="texture-intensity"
                    label="Выраженность текстуры"
                    valueDisplay={`${state.texture.intensity}%`}
                    value={state.texture.intensity}
                    min={0}
                    max={100}
                    step={1}
                    onChange={(v) => onUpdateTexture({ intensity: v })}
                  />
                  <SliderRow
                    id="texture-scale"
                    label="Масштаб зерна"
                    valueDisplay={`${state.texture.scale}%`}
                    value={state.texture.scale}
                    min={50}
                    max={200}
                    step={5}
                    onChange={(v) => onUpdateTexture({ scale: v })}
                  />
                </div>
              )}
            </div>

            {/* Tone adjustments */}
            <div className="space-y-3.5 pt-4 border-t border-zinc-100">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-zinc-900">Цветокоррекция</h3>
                <button
                  type="button"
                  onClick={onResetTone}
                  className="text-xs text-zinc-500 hover:text-zinc-900 transition-colors"
                >
                  Сбросить
                </button>
              </div>

              <SliderRow
                id="tone-brightness"
                label="Яркость"
                valueDisplay={`${state.color.brightness}%`}
                value={state.color.brightness}
                min={50}
                max={150}
                step={1}
                onChange={(v) => onUpdateColor({ brightness: v })}
              />
              <SliderRow
                id="tone-contrast"
                label="Контраст"
                valueDisplay={`${state.color.contrast}%`}
                value={state.color.contrast}
                min={50}
                max={150}
                step={1}
                onChange={(v) => onUpdateColor({ contrast: v })}
              />
              <SliderRow
                id="tone-saturation"
                label="Насыщенность"
                valueDisplay={`${state.color.saturation}%`}
                value={state.color.saturation}
                min={0}
                max={200}
                step={1}
                onChange={(v) => onUpdateColor({ saturation: v })}
              />
            </div>
          </>
        )}

        {activeTab === 'cut' && (
          <>
            {/* Lower-back insert geometry (strictly below iPhone 17 Pro camera plateau) */}
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900">
                  Нижняя подкладка iPhone 17 Pro
                </h2>
                <p className="text-xs text-zinc-500 mt-1">
                  Печатается только нижняя часть под плато камеры (71.9 × 150.0 мм корпус, плато
                  заканчивается на 42 мм сверху) — никаких тонких перемычек вокруг камер.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-lg">
                {(
                  [
                    { id: 'full_lower', label: 'Вся нижняя часть' },
                    { id: 'ceramic_window', label: 'Окно Ceramic' },
                  ] as { id: InsertShapeStyle; label: string }[]
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={state.guides.insertStyle === mode.id}
                    onClick={() => onUpdateGuides({ insertStyle: mode.id })}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      state.guides.insertStyle === mode.id
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-lg flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-zinc-600">Размер выреза:</span>
                <span className="font-semibold text-zinc-900">
                  {geometry.cutRect.width.toFixed(1)} × {geometry.cutRect.height.toFixed(1)} мм
                </span>
              </div>

              <SliderRow
                id="camera-gap"
                label="Отступ от плато камеры"
                valueDisplay={`${state.guides.cameraGapMm.toFixed(1)} мм`}
                value={state.guides.cameraGapMm}
                min={0}
                max={10.0}
                step={0.5}
                onChange={(v) => onUpdateGuides({ cameraGapMm: v })}
              />

              <SliderRow
                id="case-inset"
                label="Допуск под бортик чехла"
                valueDisplay={`${state.guides.caseInsetMm.toFixed(1)} мм`}
                value={state.guides.caseInsetMm}
                min={0}
                max={2.5}
                step={0.1}
                onChange={(v) => onUpdateGuides({ caseInsetMm: v })}
              />

              <SliderRow
                id="top-corner-radius"
                label="Скругление верхних углов"
                valueDisplay={`${state.guides.topCornerRadiusMm.toFixed(1)} мм`}
                value={state.guides.topCornerRadiusMm}
                min={0}
                max={10.0}
                step={0.5}
                onChange={(v) => onUpdateGuides({ topCornerRadiusMm: v })}
              />

              <SliderRow
                id="bleed-mm"
                label="Вылет рисунка под обрез (Bleed)"
                valueDisplay={`${state.guides.bleedMm.toFixed(1)} мм`}
                value={state.guides.bleedMm}
                min={0}
                max={3.0}
                step={0.1}
                onChange={(v) => onUpdateGuides({ bleedMm: v })}
              />
            </div>

            {/* Cutting guide line style */}
            <div className="space-y-3.5 pt-4 border-t border-zinc-100">
              <h3 className="text-xs font-semibold text-zinc-900">Направляющие для ножниц</h3>

              <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-lg">
                {(
                  [
                    { id: 'dashed', label: 'Пунктир' },
                    { id: 'solid', label: 'Сплошная' },
                    { id: 'dotted', label: 'Точки' },
                  ] as { id: CutLineStyle; label: string }[]
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    aria-pressed={state.guides.cutLineStyle === st.id}
                    onClick={() => onUpdateGuides({ cutLineStyle: st.id })}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      state.guides.cutLineStyle === st.id
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <SliderRow
                id="cut-line-width"
                label="Толщина линии реза"
                valueDisplay={`${state.guides.cutLineWidthMm.toFixed(2)} мм`}
                value={state.guides.cutLineWidthMm}
                min={0.15}
                max={0.5}
                step={0.05}
                onChange={(v) => onUpdateGuides({ cutLineWidthMm: v })}
              />

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-zinc-700">Цвет линии реза</span>
                <div className="flex items-center gap-2">
                  {CUT_LINE_COLORS.map((c) => {
                    const active =
                      state.guides.cutLineColor.toLowerCase() === c.hex.toLowerCase();
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.name}
                        aria-label={`Цвет линии реза: ${c.name}`}
                        aria-pressed={active}
                        onClick={() => onUpdateGuides({ cutLineColor: c.hex })}
                        className={`w-7 h-7 rounded-md border transition-transform ${
                          active
                            ? 'ring-2 ring-[#D9481E] ring-offset-1 border-zinc-400 scale-95'
                            : 'border-zinc-300 hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="pt-1 divide-y divide-zinc-100">
                <CheckboxRow
                  id="guide-outer"
                  label="Контур выреза подкладки"
                  checked={state.guides.showOuterCutLine}
                  onChange={(v) => onUpdateGuides({ showOuterCutLine: v })}
                />
                <CheckboxRow
                  id="guide-crops"
                  label="Угловые метки реза (Crop Marks)"
                  description="Выносные риски для резки по линейке"
                  checked={state.guides.showCropMarks}
                  onChange={(v) => onUpdateGuides({ showCropMarks: v })}
                />
                <CheckboxRow
                  id="guide-center"
                  label="Осевые метки центра"
                  checked={state.guides.showCenterCrosshairs}
                  onChange={(v) => onUpdateGuides({ showCenterCrosshairs: v })}
                />
                <CheckboxRow
                  id="guide-scissors"
                  label="Значки ножниц на полях"
                  checked={state.guides.showScissorsIcons}
                  onChange={(v) => onUpdateGuides({ showScissorsIcons: v })}
                />
              </div>
            </div>
          </>
        )}

        {activeTab === 'print' && (
          <>
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900">Раскладка на листе A4</h2>
                <p className="text-xs text-zinc-500 mt-1">
                  Точный размер листа ISO A4: 210 × 297 мм. Два шаблона свободно помещаются рядом —
                  удобно иметь запасную подкладку.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={state.print.copiesPerA4 === 1}
                  onClick={() => onUpdatePrint({ copiesPerA4: 1 })}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    state.print.copiesPerA4 === 1
                      ? 'border-[#D9481E] bg-[#D9481E]/[0.04]'
                      : 'border-zinc-200 hover:border-zinc-400 bg-white'
                  }`}
                >
                  <div className="text-xs font-semibold text-zinc-900">1 копия по центру</div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">Широкие поля вокруг</div>
                </button>
                <button
                  type="button"
                  aria-pressed={state.print.copiesPerA4 === 2}
                  onClick={() => onUpdatePrint({ copiesPerA4: 2 })}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    state.print.copiesPerA4 === 2
                      ? 'border-[#D9481E] bg-[#D9481E]/[0.04]'
                      : 'border-zinc-200 hover:border-zinc-400 bg-white'
                  }`}
                >
                  <div className="text-xs font-semibold text-zinc-900">2 копии рядом</div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">Экономия бумаги + запас</div>
                </button>
              </div>

              <div className="divide-y divide-zinc-100 pt-1">
                <CheckboxRow
                  id="print-ruler"
                  label="Контрольная линейка 100 мм"
                  description="Проверка реального масштаба 1:1 после печати"
                  checked={state.print.showCalibrationRuler}
                  onChange={(v) => onUpdatePrint({ showCalibrationRuler: v })}
                />
                <CheckboxRow
                  id="print-notes"
                  label="Подписи размеров и памятка печати"
                  checked={state.print.showDimensionNotes}
                  onChange={(v) => onUpdatePrint({ showDimensionNotes: v })}
                />
                <CheckboxRow
                  id="print-magsafe"
                  label="Напечатать декоративное кольцо MagSafe"
                  description="Полупрозрачный контур кольца прямо на рисунке"
                  checked={state.print.printMagSafeRing}
                  onChange={(v) => onUpdatePrint({ printMagSafeRing: v })}
                />
              </div>
            </div>

            {/* Export Actions */}
            <div className="space-y-2.5 pt-4 border-t border-zinc-100">
              <button
                type="button"
                onClick={onExportPdf}
                disabled={isExporting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#D9481E] hover:bg-[#BE3D17] disabled:opacity-60 rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{isExporting ? 'Генерация PDF...' : 'Скачать PDF A4 (масштаб 1:1)'}</span>
              </button>

              <button
                type="button"
                onClick={onExportPng}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors"
              >
                <span>Скачать только скин в PNG (300 DPI)</span>
              </button>

              {lastExportMessage && (
                <p
                  role="status"
                  className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2"
                >
                  {lastExportMessage}
                </p>
              )}

              <div className="pt-2 text-[11px] leading-relaxed text-zinc-500">
                При печати PDF в окне принтера обязательно выберите{' '}
                <strong className="font-semibold text-zinc-700">«Реальный размер / 100%»</strong>{' '}
                и отключите масштабирование по полям.
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
