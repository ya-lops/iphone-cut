export type TextureId =
  | 'none'
  | 'watercolor_paper'
  | 'carbon'
  | 'brushed_titanium'
  | 'linen'
  | 'leather'
  | 'film_grain'
  | 'dot_grid';

export type TintBlendMode = 'normal' | 'multiply' | 'overlay' | 'soft-light' | 'screen';

export type InsertShapeStyle = 'full_lower' | 'ceramic_window';

export type CutLineStyle = 'dashed' | 'solid' | 'dotted';

export type WorkspaceView = 'editor' | 'a4' | 'guide';

export type InspectorTab = 'image' | 'style' | 'cut' | 'print';

export interface ImageTransform {
  /** Multiplier relative to cover-fit scale (1 = fills template) */
  scale: number;
  /** Horizontal offset in millimeters */
  offsetXMm: number;
  /** Vertical offset in millimeters */
  offsetYMm: number;
  /** Rotation angle in degrees (-180..180) */
  rotationDeg: number;
  flipX: boolean;
  flipY: boolean;
}

export interface ColorStyleConfig {
  baseColor: string;
  tintColor: string;
  tintOpacity: number; // 0..100
  tintBlendMode: TintBlendMode;
  brightness: number; // 50..150 (%)
  contrast: number; // 50..150 (%)
  saturation: number; // 0..200 (%)
}

export interface TextureConfig {
  id: TextureId;
  intensity: number; // 0..100
  scale: number; // 50..200 (%)
}

export interface CutGuideConfig {
  /** Lower-only paper insert style (strictly below the iPhone 17 Pro camera plateau) */
  insertStyle: InsertShapeStyle;
  /** Inset from left, right, and bottom body edges so paper sits flat inside clear silicone case */
  caseInsetMm: number; // 0..2.5 mm
  /** Vertical clearance below the bottom edge of the iPhone 17 Pro camera plateau */
  cameraGapMm: number; // 0..10.0 mm
  /** Top corner radius directly below the camera plateau (0 = crisp straight corners) */
  topCornerRadiusMm: number; // 0..10.0 mm
  /** Extra printed artwork outside cut line to avoid white edge when cutting with scissors */
  bleedMm: number; // 0..3.0 mm
  showOuterCutLine: boolean;
  showCropMarks: boolean;
  showCenterCrosshairs: boolean;
  showScissorsIcons: boolean;
  cutLineStyle: CutLineStyle;
  cutLineColor: string;
  cutLineWidthMm: number; // 0.15..0.5
}

export interface PrintLayoutConfig {
  copiesPerA4: 1 | 2;
  showCalibrationRuler: boolean;
  showDimensionNotes: boolean;
  printMagSafeRing: boolean;
}

export interface PreviewOverlayConfig {
  showCaseRim: boolean;
  showPhoneBody: boolean;
  showMagSafePreview: boolean;
}

export interface SkinProjectState {
  imageSrc: string | null;
  imageLabel: string;
  presetId: string | null;
  transform: ImageTransform;
  color: ColorStyleConfig;
  texture: TextureConfig;
  guides: CutGuideConfig;
  print: PrintLayoutConfig;
  preview: PreviewOverlayConfig;
}

export interface PresetArtwork {
  id: string;
  title: string;
  subtitle: string;
  src: string;
  defaultScale: number;
  defaultOffsetXMm: number;
  defaultOffsetYMm: number;
  recommendedBaseColor: string;
}
