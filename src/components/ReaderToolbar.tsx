import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Eraser,
  Hand,
  Highlighter,
  Maximize2,
  MessageSquarePlus,
  MousePointer,
  PanelLeft,
  PenTool,
  RotateCw,
  ScrollText,
  Search,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PaperTone, ReaderTool, ViewMode } from '../types/pdf';

interface ReaderToolbarProps {
  sidebarOpen: boolean;
  currentPage: number;
  numPages: number;
  zoom: number;
  zoomMode: 'custom' | 'fit-width' | 'fit-page';
  viewMode: ViewMode;
  paperTone: PaperTone;
  activeTool: ReaderTool;
  activeColor: string;
  canUndo: boolean;
  searchOpen: boolean;
  onToggleSidebar: () => void;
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
  onToggleSearch: () => void;
}

const SWATCH_COLORS = [
  { hex: '#FACC15', label: 'Yellow' },
  { hex: '#4ADE80', label: 'Mint' },
  { hex: '#38BDF8', label: 'Sky' },
  { hex: '#FB7185', label: 'Coral' },
  { hex: '#DC2626', label: 'Crimson' },
];

const ZOOM_OPTIONS: { label: string; value: 'fit-width' | 'fit-page' | number }[] = [
  { label: 'Fit Width', value: 'fit-width' },
  { label: 'Fit Page', value: 'fit-page' },
  { label: '50%', value: 0.5 },
  { label: '75%', value: 0.75 },
  { label: '100%', value: 1 },
  { label: '125%', value: 1.25 },
  { label: '150%', value: 1.5 },
  { label: '200%', value: 2 },
];

export function ReaderToolbar({
  sidebarOpen,
  currentPage,
  numPages,
  zoom,
  zoomMode,
  viewMode,
  paperTone,
  activeTool,
  activeColor,
  canUndo,
  searchOpen,
  onToggleSidebar,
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
  onToggleSearch,
}: ReaderToolbarProps) {
  const [pageInput, setPageInput] = useState(String(currentPage));
  const [zoomMenuOpen, setZoomMenuOpen] = useState(false);

  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  const commitPageInput = () => {
    const parsed = parseInt(pageInput, 10);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.max(1, Math.min(numPages, parsed));
      onGoToPage(clamped);
      setPageInput(String(clamped));
    } else {
      setPageInput(String(currentPage));
    }
  };

  const tools: { id: ReaderTool; label: string; icon: typeof MousePointer }[] = [
    { id: 'select', label: 'Select', icon: MousePointer },
    { id: 'hand', label: 'Pan', icon: Hand },
    { id: 'highlight', label: 'Highlight', icon: Highlighter },
    { id: 'ink', label: 'Draw', icon: PenTool },
    { id: 'note', label: 'Note', icon: MessageSquarePlus },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'eraser', label: 'Erase', icon: Eraser },
  ];

  const showColorSwatches =
    activeTool === 'highlight' ||
    activeTool === 'ink' ||
    activeTool === 'note' ||
    activeTool === 'text';

  const zoomLabel =
    zoomMode === 'fit-width'
      ? `Fit Width (${Math.round(zoom * 100)}%)`
      : zoomMode === 'fit-page'
        ? `Fit Page (${Math.round(zoom * 100)}%)`
        : `${Math.round(zoom * 100)}%`;

  return (
    <div className="no-print hidden min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-zinc-200 bg-[#F8F9FB] px-3 py-1.5 text-zinc-700 md:flex dark:border-zinc-800 dark:bg-[#1E2025] dark:text-zinc-300">
      {/* Left group: Sidebar + Page Nav + Zoom */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleSidebar}
          className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
            sidebarOpen
              ? 'bg-zinc-200/80 text-zinc-950 dark:bg-zinc-700 dark:text-white'
              : 'hover:bg-zinc-200/60 dark:hover:bg-zinc-800'
          }`}
          title="Toggle navigation pane"
          aria-label="Toggle navigation pane"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-700" aria-hidden="true" />

        {/* Page navigation */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onGoToPage(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            className="flex h-8 w-7 items-center justify-center rounded-md transition-colors hover:bg-zinc-200/60 disabled:opacity-35 dark:hover:bg-zinc-800"
            title="Previous page"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              commitPageInput();
            }}
            className="flex items-center gap-1.5 text-xs"
          >
            <input
              type="text"
              inputMode="numeric"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={commitPageInput}
              aria-label="Current page number"
              className="font-mono-tabular h-7 w-10 rounded border border-zinc-300 bg-white px-1.5 text-center text-xs font-medium text-zinc-900 focus:border-red-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <span className="font-mono-tabular text-zinc-500 dark:text-zinc-400">
              / {numPages}
            </span>
          </form>

          <button
            type="button"
            onClick={() => onGoToPage(Math.min(numPages, currentPage + 1))}
            disabled={currentPage >= numPages}
            className="flex h-8 w-7 items-center justify-center rounded-md transition-colors hover:bg-zinc-200/60 disabled:opacity-35 dark:hover:bg-zinc-800"
            title="Next page"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-700" aria-hidden="true" />

        {/* Zoom controls */}
        <div className="relative flex items-center gap-1">
          <button
            type="button"
            onClick={onZoomOut}
            className="flex h-8 w-7 items-center justify-center rounded-md transition-colors hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setZoomMenuOpen((v) => !v)}
            className="font-mono-tabular flex h-7 items-center gap-1 rounded border border-zinc-300 bg-white px-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap"
          >
            <span>{zoomLabel}</span>
            <ChevronDown className="h-3 w-3 opacity-60" />
          </button>

          {zoomMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setZoomMenuOpen(false)}
              />
              <div className="absolute left-0 top-9 z-30 w-40 rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
                {ZOOM_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      onSetZoomPreset(opt.value);
                      setZoomMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          <button
            type="button"
            onClick={onZoomIn}
            className="flex h-8 w-7 items-center justify-center rounded-md transition-colors hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onSetZoomPreset('fit-width')}
            className={`hidden h-8 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors lg:flex whitespace-nowrap ${
              zoomMode === 'fit-width'
                ? 'bg-zinc-200/80 text-zinc-950 dark:bg-zinc-700 dark:text-white'
                : 'hover:bg-zinc-200/60 dark:hover:bg-zinc-800'
            }`}
            title="Fit page width"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Fit</span>
          </button>
        </div>
      </div>

      {/* Center group: Annotation & Reading Tools */}
      <div className="flex items-center gap-1">
        <div className="flex items-center gap-0.5 rounded-md border border-zinc-200 bg-white p-0.5 dark:border-zinc-700 dark:bg-zinc-900">
          {tools.map((tool) => {
            const Icon = tool.icon;
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onSelectTool(tool.id)}
                className={`flex h-7 items-center gap-1.5 rounded px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-red-600 text-white'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                }`}
                title={tool.label}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">{tool.label}</span>
              </button>
            );
          })}
        </div>

        {showColorSwatches && (
          <div className="ml-1 flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900">
            {SWATCH_COLORS.map((swatch) => {
              const selected = activeColor.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => onSelectColor(swatch.hex)}
                  aria-label={`Color ${swatch.label}`}
                  title={swatch.label}
                  className={`h-4 w-4 rounded-full transition-transform ${
                    selected
                      ? 'scale-110 ring-2 ring-zinc-900 ring-offset-1 dark:ring-white dark:ring-offset-zinc-900'
                      : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-zinc-200/60 disabled:opacity-35 dark:hover:bg-zinc-800"
          title="Undo last annotation"
          aria-label="Undo last annotation"
        >
          <Undo2 className="h-4 w-4" />
        </button>
      </div>

      {/* Right group: Layout, Rotate, Paper Tone, Find */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleViewMode}
          className="flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors hover:bg-zinc-200/60 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
          title={
            viewMode === 'continuous'
              ? 'Switch to single-page view'
              : 'Switch to continuous scroll'
          }
        >
          {viewMode === 'continuous' ? (
            <>
              <ScrollText className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Continuous</span>
            </>
          ) : (
            <>
              <Columns2 className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Single Page</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onRotateClockwise}
          className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
          title="Rotate clockwise 90°"
          aria-label="Rotate clockwise 90 degrees"
        >
          <RotateCw className="h-4 w-4" />
        </button>

        {/* Paper Tone selector */}
        <div className="flex items-center rounded-md border border-zinc-200 bg-white p-0.5 text-[11px] font-medium dark:border-zinc-700 dark:bg-zinc-900">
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
              className={`rounded px-2 py-1 transition-colors whitespace-nowrap ${
                paperTone === tone.id
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {tone.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleSearch}
          className={`flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            searchOpen
              ? 'border-red-600 bg-red-50 text-red-700 dark:border-red-500 dark:bg-red-950/50 dark:text-red-300'
              : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700'
          }`}
          title="Search document (Ctrl+F)"
        >
          <Search className="h-3.5 w-3.5" />
          <span>Find</span>
        </button>
      </div>
    </div>
  );
}
