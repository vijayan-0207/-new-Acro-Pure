import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Hand,
  Highlighter,
  Maximize2,
  MessageSquarePlus,
  MousePointer,
  PenTool,
  RotateCw,
  ScrollText,
  SlidersHorizontal,
  Type,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useState } from 'react';
import type { PaperTone, ReaderTool, ViewMode } from '../types/pdf';

interface MobileBottomBarProps {
  currentPage: number;
  numPages: number;
  zoom: number;
  zoomMode: 'custom' | 'fit-width' | 'fit-page';
  viewMode: ViewMode;
  paperTone: PaperTone;
  activeTool: ReaderTool;
  activeColor: string;
  canUndo: boolean;
  onGoToPage: (page: number) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onSetZoomPreset: (preset: 'fit-width' | 'fit-page' | number) => void;
  onToggleViewMode: () => void;
  onRotateClockwise: () => void;
  onSetPaperTone: (tone: PaperTone) => void;
  onSelectTool: (tool: ReaderTool) => void;
  onSelectColor: (color: string) => void;
  onUndo: () => void;
}

const SWATCH_COLORS = [
  { hex: '#FACC15', label: 'Yellow' },
  { hex: '#4ADE80', label: 'Mint' },
  { hex: '#38BDF8', label: 'Sky' },
  { hex: '#FB7185', label: 'Coral' },
  { hex: '#DC2626', label: 'Crimson' },
];

export function MobileBottomBar({
  currentPage,
  numPages,
  zoom,
  zoomMode,
  viewMode,
  paperTone,
  activeTool,
  activeColor,
  canUndo,
  onGoToPage,
  onZoomIn,
  onZoomOut,
  onSetZoomPreset,
  onToggleViewMode,
  onRotateClockwise,
  onSetPaperTone,
  onSelectTool,
  onSelectColor,
  onUndo,
}: MobileBottomBarProps) {
  const [markupTrayOpen, setMarkupTrayOpen] = useState(false);
  const [viewSheetOpen, setViewSheetOpen] = useState(false);
  const [pageJumpInput, setPageJumpInput] = useState(String(currentPage));

  const tools: { id: ReaderTool; label: string; icon: typeof MousePointer }[] = [
    { id: 'select', label: 'Select', icon: MousePointer },
    { id: 'hand', label: 'Pan', icon: Hand },
    { id: 'highlight', label: 'Highlight', icon: Highlighter },
    { id: 'ink', label: 'Draw', icon: PenTool },
    { id: 'note', label: 'Note', icon: MessageSquarePlus },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'eraser', label: 'Erase', icon: Eraser },
  ];

  const isMarkupActive =
    activeTool !== 'select' && activeTool !== 'hand';

  return (
    <div className="no-print md:hidden">
      {/* Slide-up View & Page Jump Sheet */}
      {viewSheetOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]"
          onClick={() => setViewSheetOpen(false)}
        >
          <div
            className="absolute bottom-0 left-0 right-0 rounded-t-3xl border-t border-zinc-200 bg-white px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 shadow-2xl dark:border-zinc-800 dark:bg-[#121316]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            <div className="flex items-center justify-between pb-3">
              <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Reading & View Controls
              </h3>
              <button
                type="button"
                onClick={() => setViewSheetOpen(false)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                aria-label="Close view controls"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Jump to page */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = parseInt(pageJumpInput, 10);
                if (!Number.isNaN(parsed)) {
                  onGoToPage(Math.max(1, Math.min(numPages, parsed)));
                }
                setViewSheetOpen(false);
              }}
              className="mb-4 flex items-center gap-2"
            >
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Go to page
              </label>
              <input
                type="number"
                min={1}
                max={numPages}
                value={pageJumpInput}
                onChange={(e) => setPageJumpInput(e.target.value)}
                className="font-mono-tabular h-11 w-20 rounded-lg border border-zinc-300 bg-zinc-50 px-3 text-center text-sm font-medium text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
              <span className="font-mono-tabular text-xs text-zinc-500">
                of {numPages}
              </span>
              <button
                type="submit"
                className="ml-auto h-11 rounded-lg bg-red-600 px-4 text-xs font-semibold text-white active:scale-[0.98]"
              >
                Jump
              </button>
            </form>

            {/* Zoom controls */}
            <div className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-1.5 dark:border-zinc-800 dark:bg-zinc-900">
              <button
                type="button"
                onClick={onZoomOut}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-white text-zinc-800 shadow-xs dark:bg-zinc-800 dark:text-zinc-100"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="font-mono-tabular text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                {zoomMode === 'fit-width'
                  ? `Fit Width · ${Math.round(zoom * 100)}%`
                  : `${Math.round(zoom * 100)}%`}
              </span>
              <button
                type="button"
                onClick={onZoomIn}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-white text-zinc-800 shadow-xs dark:bg-zinc-800 dark:text-zinc-100"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetZoomPreset('fit-width');
                  setViewSheetOpen(false);
                }}
                className="flex min-h-[44px] items-center gap-1 rounded-lg bg-zinc-900 px-3 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Fit</span>
              </button>
            </div>

            {/* Layout + Rotate */}
            <div className="mb-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onToggleViewMode}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <ScrollText className="h-4 w-4 text-red-600" />
                <span>{viewMode === 'continuous' ? 'Continuous' : 'Single Page'}</span>
              </button>
              <button
                type="button"
                onClick={onRotateClockwise}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <RotateCw className="h-4 w-4 text-red-600" />
                <span>Rotate 90°</span>
              </button>
            </div>

            {/* Paper Tone */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-800 dark:bg-zinc-900">
              {(
                [
                  { id: 'original', label: 'Paper' },
                  { id: 'sepia', label: 'Sepia' },
                  { id: 'night', label: 'Night' },
                ] as const
              ).map((tone) => (
                <button
                  key={tone.id}
                  type="button"
                  onClick={() => onSetPaperTone(tone.id)}
                  className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                    paperTone === tone.id
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {tone.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Compact Markup Tray floating right above bottom thumb bar */}
      {markupTrayOpen && (
        <div className="border-t border-zinc-200 bg-white/95 px-2 py-2 backdrop-blur-md dark:border-zinc-800 dark:bg-[#121316]/95">
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {tools.map((tool) => {
              const Icon = tool.icon;
              const active = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onSelectTool(tool.id)}
                  className={`flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-red-600 text-white'
                      : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tool.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-1.5 flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              {SWATCH_COLORS.map((swatch) => {
                const selected =
                  activeColor.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => onSelectColor(swatch.hex)}
                    aria-label={`Color ${swatch.label}`}
                    className={`h-6 w-6 rounded-full transition-transform ${
                      selected
                        ? 'scale-110 ring-2 ring-zinc-900 ring-offset-2 dark:ring-white dark:ring-offset-zinc-950'
                        : ''
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="flex min-h-[36px] items-center gap-1 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 disabled:opacity-35 dark:border-zinc-700 dark:text-zinc-300"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Undo</span>
            </button>
          </div>
        </div>
      )}

      {/* Fixed Bottom Thumb Navigation Bar (44px+ hit targets, safe-area inset) */}
      <nav
        aria-label="Mobile reader controls"
        className="grid h-14 grid-cols-5 items-center border-t border-zinc-200 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-zinc-800 dark:bg-[#0D0E11]/95"
      >
        <button
          type="button"
          onClick={() => onGoToPage(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          className="flex min-h-[44px] flex-col items-center justify-center text-zinc-700 disabled:opacity-35 dark:text-zinc-300"
          aria-label="Previous page"
        >
          <ChevronLeft className="h-5 w-5" />
          <span className="text-[10px] font-medium">Prev</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setPageJumpInput(String(currentPage));
            setViewSheetOpen(true);
            setMarkupTrayOpen(false);
          }}
          className="flex min-h-[44px] flex-col items-center justify-center text-zinc-800 dark:text-zinc-200"
          aria-label="Page jump and zoom"
        >
          <span className="font-mono-tabular text-xs font-semibold">
            {currentPage} / {numPages}
          </span>
          <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
            {Math.round(zoom * 100)}%
          </span>
        </button>

        <button
          type="button"
          onClick={() => onGoToPage(Math.min(numPages, currentPage + 1))}
          disabled={currentPage >= numPages}
          className="flex min-h-[44px] flex-col items-center justify-center text-zinc-700 disabled:opacity-35 dark:text-zinc-300"
          aria-label="Next page"
        >
          <ChevronRight className="h-5 w-5" />
          <span className="text-[10px] font-medium">Next</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMarkupTrayOpen((v) => !v);
            setViewSheetOpen(false);
          }}
          className={`flex min-h-[44px] flex-col items-center justify-center transition-colors ${
            markupTrayOpen || isMarkupActive
              ? 'text-red-600 dark:text-red-400'
              : 'text-zinc-700 dark:text-zinc-300'
          }`}
          aria-label="Toggle markup tools"
        >
          <Highlighter className="h-5 w-5" />
          <span className="text-[10px] font-medium">Markup</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setPageJumpInput(String(currentPage));
            setViewSheetOpen(true);
            setMarkupTrayOpen(false);
          }}
          className="flex min-h-[44px] flex-col items-center justify-center text-zinc-700 dark:text-zinc-300"
          aria-label="View and paper options"
        >
          <SlidersHorizontal className="h-5 w-5" />
          <span className="text-[10px] font-medium">View</span>
        </button>
      </nav>
    </div>
  );
}
