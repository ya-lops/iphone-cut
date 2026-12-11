import type { PresetArtwork, SkinProjectState, TextureId, TintBlendMode } from '../types/skin';

export const PRESET_ARTWORKS: PresetArtwork[] = [
  {
    id: 'alpine_film',
    title: 'Доломиты 35мм',
    subtitle: 'Плёночный пейзаж',
    src: '/src/assets/images/art_alpine_film_1796961881804.jpg',
    defaultScale: 1.0,
    defaultOffsetXMm: 0,
    defaultOffsetYMm: 0,
    recommendedBaseColor: '#1B2430',
  },
  {
    id: 'botanical_ink',
    title: 'Ботаника',
    subtitle: 'Акварель и тушь',
    src: '/src/assets/images/art_botanical_ink_1796961879433.jpg',
    defaultScale: 1.14,
    defaultOffsetXMm: 0,
    defaultOffsetYMm: 6,
    recommendedBaseColor: '#F3F1EB',
  },
  {
    id: 'bauhaus_grid',
    title: 'Баухаус',
    subtitle: 'Геометрия печати',
    src: '/src/assets/images/art_bauhaus_grid_1796961879838.jpg',
    defaultScale: 1.32,
    defaultOffsetXMm: 0,
    defaultOffsetYMm: 4,
    recommendedBaseColor: '#EFECE4',
  },
  {
    id: 'terrazzo_marble',
    title: 'Каррара и бронза',
    subtitle: 'Камень и текстура',
    src: '/src/assets/images/art_terrazzo_marble_1796961883314.jpg',
    defaultScale: 1.48,
    defaultOffsetXMm: 0,
    defaultOffsetYMm: -14,
    recommendedBaseColor: '#3D3E40',
  },
];

export interface ColorSwatch {
  name: string;
  hex: string;
}

export const COLOR_SWATCHES: ColorSwatch[] = [
  { name: 'Ватман белый', hex: '#F7F6F2' },
  { name: 'Космический титан', hex: '#D95D39' },
  { name: 'Глубокий синий', hex: '#1E2D40' },
  { name: 'Графит', hex: '#232428' },
  { name: 'Шалфей', hex: '#6F8070' },
  { name: 'Тёплый песок', hex: '#D6C7B2' },
  { name: 'Бордо', hex: '#6E2631' },
  { name: 'Охра', hex: '#C68F3C' },
  { name: 'Лаванда', hex: '#8A84A8' },
  { name: 'Хвойный', hex: '#213B32' },
];

export const CUT_LINE_COLORS: ColorSwatch[] = [
  { name: 'Графит', hex: '#18181B' },
  { name: 'Циан (печать)', hex: '#0284C7' },
  { name: 'Маджента', hex: '#DB2777' },
  { name: 'Киноварь', hex: '#D9481E' },
  { name: 'Белый (на тёмном)', hex: '#FFFFFF' },
];

export interface TextureOption {
  id: TextureId;
  label: string;
  description: string;
}

export const TEXTURE_OPTIONS: TextureOption[] = [
  { id: 'none', label: 'Без текстуры', description: 'Чистая гладкая печать' },
  { id: 'watercolor_paper', label: 'Бумага / Акварель', description: 'Зерно плотного хлопка' },
  { id: 'carbon', label: 'Карбон', description: 'Диагональное плетение' },
  { id: 'brushed_titanium', label: 'Шлифованный титан', description: 'Тонкие линии металла' },
  { id: 'linen', label: 'Лён / Холст', description: 'Фактура ткани' },
  { id: 'leather', label: 'Кожа', description: 'Мелкозернистый рельеф' },
  { id: 'film_grain', label: 'Зерно плёнки', description: 'Аналоговый матовый шум' },
  { id: 'dot_grid', label: 'Микро-точки', description: 'Архитектурная сетка' },
];

export const BLEND_MODE_OPTIONS: { id: TintBlendMode; label: string }[] = [
  { id: 'multiply', label: 'Умножение' },
  { id: 'overlay', label: 'Перекрытие' },
  { id: 'soft-light', label: 'Мягкий свет' },
  { id: 'screen', label: 'Осветление' },
  { id: 'normal', label: 'Обычный' },
];

export const DEFAULT_PROJECT_STATE: SkinProjectState = {
  imageSrc: PRESET_ARTWORKS[0].src,
  imageLabel: PRESET_ARTWORKS[0].title,
  presetId: PRESET_ARTWORKS[0].id,
  transform: {
    scale: PRESET_ARTWORKS[0].defaultScale,
    offsetXMm: PRESET_ARTWORKS[0].defaultOffsetXMm,
    offsetYMm: PRESET_ARTWORKS[0].defaultOffsetYMm,
    rotationDeg: 0,
    flipX: false,
    flipY: false,
  },
  color: {
    baseColor: PRESET_ARTWORKS[0].recommendedBaseColor,
    tintColor: '#D95D39',
    tintOpacity: 0,
    tintBlendMode: 'multiply',
    brightness: 100,
    contrast: 100,
    saturation: 100,
  },
  texture: {
    id: 'watercolor_paper',
    intensity: 28,
    scale: 100,
  },
  guides: {
    insertStyle: 'full_lower',
    caseInsetMm: 1.0,
    cameraGapMm: 2.0,
    topCornerRadiusMm: 3.0,
    bleedMm: 1.5,
    showOuterCutLine: true,
    showCropMarks: true,
    showCenterCrosshairs: true,
    showScissorsIcons: true,
    cutLineStyle: 'dashed',
    cutLineColor: '#18181B',
    cutLineWidthMm: 0.25,
  },
  print: {
    copiesPerA4: 2,
    showCalibrationRuler: true,
    showDimensionNotes: true,
    printMagSafeRing: false,
  },
  preview: {
    showCaseRim: true,
    showPhoneBody: true,
    showMagSafePreview: false,
  },
};
