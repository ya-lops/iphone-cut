import { Download, Loader2 } from 'lucide-react';
import type { WorkspaceView } from '../types/skin';

interface TopBarProps {
  activeView: WorkspaceView;
  onChangeView: (view: WorkspaceView) => void;
  onExportPdf: () => void;
  isExporting: boolean;
}

const NAV_ITEMS: { id: WorkspaceView; label: string; shortLabel: string }[] = [
  { id: 'editor', label: 'Редактор', shortLabel: 'Редактор' },
  { id: 'a4', label: 'Лист A4', shortLabel: 'A4' },
  { id: 'guide', label: 'Как вырезать', shortLabel: 'Советы' },
];

export function TopBar({ activeView, onChangeView, onExportPdf, isExporting }: TopBarProps) {
  return (
    <header className="h-14 shrink-0 bg-white border-b border-zinc-200 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-8 overflow-hidden">
      {/* Zone 1: Single clean wordmark */}
      <button
        type="button"
        onClick={() => onChangeView('editor')}
        className="text-sm sm:text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9481E]"
      >
        SkinCut 17 Pro
      </button>

      {/* Zone 2: Clean single-line navigation links */}
      <nav aria-label="Режимы работы" className="flex items-center gap-3.5 sm:gap-7">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative h-14 px-0.5 sm:px-1 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9481E] ${
                isActive ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <span className="hidden sm:inline">{item.label}</span>
              <span className="sm:hidden">{item.shortLabel}</span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#D9481E]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onExportPdf}
          disabled={isExporting}
          aria-label="Скачать PDF A4"
          className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#D9481E] hover:bg-[#BE3D17] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9481E]"
        >
          {isExporting ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="w-4 h-4" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{isExporting ? 'Сборка PDF...' : 'Скачать PDF A4'}</span>
          <span className="sm:hidden">{isExporting ? '...' : 'PDF'}</span>
        </button>
      </div>
    </header>
  );
}
