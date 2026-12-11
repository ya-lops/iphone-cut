import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_PROJECT_STATE } from './constants/presets';
import type {
  ColorStyleConfig,
  CutGuideConfig,
  ImageTransform,
  InspectorTab,
  PresetArtwork,
  PreviewOverlayConfig,
  PrintLayoutConfig,
  SkinProjectState,
  TextureConfig,
  WorkspaceView,
} from './types/skin';
import { computeSkinGeometry } from './utils/templateGeometry';
import { exportSkinToA4Pdf, exportSkinToPng300Dpi } from './utils/pdfExporter';
import { TopBar } from './components/TopBar';
import { SkinCanvasStage } from './components/SkinCanvasStage';
import { A4SheetPreview } from './components/A4SheetPreview';
import { CuttingGuideView } from './components/CuttingGuideView';
import { InspectorPanel } from './components/InspectorPanel';

export default function App() {
  const [state, setState] = useState<SkinProjectState>(DEFAULT_PROJECT_STATE);
  const [activeView, setActiveView] = useState<WorkspaceView>('editor');
  const [activeTab, setActiveTab] = useState<InspectorTab>('image');
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [lastExportMessage, setLastExportMessage] = useState<string | null>(null);

  // Load active image into an HTMLImageElement for instant canvas rendering & 300 DPI PDF export
  useEffect(() => {
    if (!state.imageSrc) {
      setLoadedImage(null);
      setImageError(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) {
        setLoadedImage(img);
        setImageError(null);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setLoadedImage(null);
        setImageError('Не удалось загрузить изображение. Попробуйте другой файл.');
      }
    };
    img.src = state.imageSrc;

    return () => {
      cancelled = true;
    };
  }, [state.imageSrc]);

  const geometry = useMemo(
    () =>
      computeSkinGeometry({
        insertStyle: state.guides.insertStyle,
        caseInsetMm: state.guides.caseInsetMm,
        cameraGapMm: state.guides.cameraGapMm,
        topCornerRadiusMm: state.guides.topCornerRadiusMm,
        bleedMm: state.guides.bleedMm,
      }),
    [
      state.guides.insertStyle,
      state.guides.caseInsetMm,
      state.guides.cameraGapMm,
      state.guides.topCornerRadiusMm,
      state.guides.bleedMm,
    ],
  );

  const handleSelectFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (!result) return;
      setState((prev) => ({
        ...prev,
        imageSrc: result,
        imageLabel: file.name,
        presetId: null,
        transform: {
          scale: 1.0,
          offsetXMm: 0,
          offsetYMm: 0,
          rotationDeg: 0,
          flipX: false,
          flipY: false,
        },
      }));
      setActiveView((view) => (view === 'guide' ? 'editor' : view));
    };
    reader.readAsDataURL(file);
  }, []);

  const handleSelectPreset = useCallback((preset: PresetArtwork) => {
    setState((prev) => ({
      ...prev,
      imageSrc: preset.src,
      imageLabel: preset.title,
      presetId: preset.id,
      color: {
        ...prev.color,
        baseColor: preset.recommendedBaseColor,
      },
      transform: {
        scale: preset.defaultScale,
        offsetXMm: preset.defaultOffsetXMm,
        offsetYMm: preset.defaultOffsetYMm,
        rotationDeg: 0,
        flipX: false,
        flipY: false,
      },
    }));
  }, []);

  const handleClearImage = useCallback(() => {
    setState((prev) => ({
      ...prev,
      imageSrc: null,
      imageLabel: 'Без изображения',
      presetId: null,
    }));
  }, []);

  const handleUpdateTransform = useCallback((patch: Partial<ImageTransform>) => {
    setState((prev) => ({ ...prev, transform: { ...prev.transform, ...patch } }));
  }, []);

  const handleResetTransform = useCallback(() => {
    setState((prev) => ({
      ...prev,
      transform: {
        scale: 1.0,
        offsetXMm: 0,
        offsetYMm: 0,
        rotationDeg: 0,
        flipX: false,
        flipY: false,
      },
    }));
  }, []);

  const handleUpdateColor = useCallback((patch: Partial<ColorStyleConfig>) => {
    setState((prev) => ({ ...prev, color: { ...prev.color, ...patch } }));
  }, []);

  const handleResetTone = useCallback(() => {
    setState((prev) => ({
      ...prev,
      color: {
        ...prev.color,
        brightness: 100,
        contrast: 100,
        saturation: 100,
        tintOpacity: 0,
      },
    }));
  }, []);

  const handleUpdateTexture = useCallback((patch: Partial<TextureConfig>) => {
    setState((prev) => ({ ...prev, texture: { ...prev.texture, ...patch } }));
  }, []);

  const handleUpdateGuides = useCallback((patch: Partial<CutGuideConfig>) => {
    setState((prev) => ({ ...prev, guides: { ...prev.guides, ...patch } }));
  }, []);

  const handleUpdatePrint = useCallback((patch: Partial<PrintLayoutConfig>) => {
    setState((prev) => ({ ...prev, print: { ...prev.print, ...patch } }));
  }, []);

  const handleUpdatePreview = useCallback((patch: Partial<PreviewOverlayConfig>) => {
    setState((prev) => ({ ...prev, preview: { ...prev.preview, ...patch } }));
  }, []);

  const handleExportPdf = useCallback(async () => {
    setIsExporting(true);
    setLastExportMessage(null);
    try {
      const result = await exportSkinToA4Pdf(state, loadedImage);
      setLastExportMessage(
        `Готово: ${result.filename} (${result.cutWidthMm.toFixed(1)} × ${result.cutHeightMm.toFixed(1)} мм, ${result.copies} шт. на A4).`,
      );
    } catch (err) {
      console.error('PDF export failed:', err);
      setLastExportMessage('Ошибка при создании PDF. Попробуйте ещё раз.');
    } finally {
      setIsExporting(false);
    }
  }, [state, loadedImage]);

  const handleExportPng = useCallback(() => {
    try {
      const filename = exportSkinToPng300Dpi(state, loadedImage);
      setLastExportMessage(`Сохранён файл ${filename} (300 DPI).`);
    } catch (err) {
      console.error('PNG export failed:', err);
      setLastExportMessage('Ошибка при экспорте PNG.');
    }
  }, [state, loadedImage]);

  const handleChangeTab = useCallback((tab: InspectorTab) => {
    setActiveTab(tab);
    if (tab === 'print') {
      setActiveView('a4');
    } else if (activeView === 'guide') {
      setActiveView('editor');
    }
  }, [activeView]);

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#F2F2EF] text-zinc-900 lg:overflow-hidden">
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        onExportPdf={handleExportPdf}
        isExporting={isExporting}
      />

      {imageError && (
        <div
          role="alert"
          className="px-6 py-2 bg-red-50 border-b border-red-200 text-xs text-red-700 font-medium"
        >
          {imageError}
        </div>
      )}

      <main className="flex-1 min-h-0 flex flex-col lg:flex-row lg:overflow-hidden">
        {activeView === 'editor' && (
          <SkinCanvasStage
            state={state}
            geometry={geometry}
            loadedImage={loadedImage}
            onUpdateTransform={handleUpdateTransform}
            onResetTransform={handleResetTransform}
            onUpdatePreview={handleUpdatePreview}
            onDropImageFile={handleSelectFile}
          />
        )}

        {activeView === 'a4' && (
          <A4SheetPreview
            state={state}
            geometry={geometry}
            loadedImage={loadedImage}
            onUpdatePrint={handleUpdatePrint}
          />
        )}

        {activeView === 'guide' && (
          <CuttingGuideView
            geometry={geometry}
            onBackToEditor={() => setActiveView('editor')}
            onGoToA4={() => setActiveView('a4')}
            onExportPdf={handleExportPdf}
          />
        )}

        {activeView !== 'guide' && (
          <InspectorPanel
            activeTab={activeTab}
            onChangeTab={handleChangeTab}
            state={state}
            geometry={geometry}
            onSelectFile={handleSelectFile}
            onSelectPreset={handleSelectPreset}
            onClearImage={handleClearImage}
            onUpdateTransform={handleUpdateTransform}
            onResetTransform={handleResetTransform}
            onUpdateColor={handleUpdateColor}
            onResetTone={handleResetTone}
            onUpdateTexture={handleUpdateTexture}
            onUpdateGuides={handleUpdateGuides}
            onUpdatePrint={handleUpdatePrint}
            onExportPdf={handleExportPdf}
            onExportPng={handleExportPng}
            isExporting={isExporting}
            lastExportMessage={lastExportMessage}
          />
        )}
      </main>
    </div>
  );
}
