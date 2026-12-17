import type { PDFDocumentProxy } from 'pdfjs-dist';
import { TextLayer } from 'pdfjs-dist';
import { MessageSquare, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  InkPoint,
  PaperTone,
  PdfAnnotation,
  ReaderTool,
  SearchMatch,
} from '../types/pdf';

interface PdfPageViewProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  zoom: number;
  rotation: number;
  paperTone: PaperTone;
  activeTool: ReaderTool;
  activeColor: string;
  annotations: PdfAnnotation[];
  searchMatches: SearchMatch[];
  activeMatchId: string | null;
  onAddAnnotation: (ann: PdfAnnotation) => void;
  onUpdateAnnotation: (id: string, content: string) => void;
  onDeleteAnnotation: (id: string) => void;
  registerPageRef: (pageNumber: number, el: HTMLDivElement | null) => void;
}

function toUnrotatedNorm(vx: number, vy: number, rotation: number): { x: number; y: number } {
  const r = ((rotation % 360) + 360) % 360;
  if (r === 90) return { x: vy, y: 1 - vx };
  if (r === 180) return { x: 1 - vx, y: 1 - vy };
  if (r === 270) return { x: 1 - vy, y: vx };
  return { x: vx, y: vy };
}

function toViewportNorm(nx: number, ny: number, rotation: number): { x: number; y: number } {
  const r = ((rotation % 360) + 360) % 360;
  if (r === 90) return { x: 1 - ny, y: nx };
  if (r === 180) return { x: 1 - nx, y: 1 - ny };
  if (r === 270) return { x: ny, y: 1 - nx };
  return { x: nx, y: ny };
}

function rectToViewport(
  x: number,
  y: number,
  width: number,
  height: number,
  rotation: number,
) {
  const p1 = toViewportNorm(x, y, rotation);
  const p2 = toViewportNorm(x + width, y + height, rotation);
  const minX = Math.min(p1.x, p2.x);
  const minY = Math.min(p1.y, p2.y);
  return {
    x: minX,
    y: minY,
    width: Math.abs(p2.x - p1.x),
    height: Math.abs(p2.y - p1.y),
  };
}

export function PdfPageView({
  pdfDoc,
  pageNumber,
  zoom,
  rotation,
  paperTone,
  activeTool,
  activeColor,
  annotations,
  searchMatches,
  activeMatchId,
  onAddAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  registerPageRef,
}: PdfPageViewProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);

  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: Math.round(612 * zoom),
    height: Math.round(792 * zoom),
  });
  const [isVisible, setIsVisible] = useState(pageNumber <= 2);

  // Interactive drawing / highlight / text-entry state
  const [highlightDraft, setHighlightDraft] = useState<{
    startX: number;
    startY: number;
    currX: number;
    currY: number;
  } | null>(null);
  const [inkDraft, setInkDraft] = useState<InkPoint[] | null>(null);
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const [pendingTextEntry, setPendingTextEntry] = useState<{
    vx: number;
    vy: number;
    value: string;
  } | null>(null);

  useEffect(() => {
    registerPageRef(pageNumber, wrapperRef.current);
    return () => registerPageRef(pageNumber, null);
  }, [pageNumber, registerPageRef]);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsVisible(true);
        }
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Measure page dimensions immediately so scrollbar stays accurate
  useEffect(() => {
    let cancelled = false;
    pdfDoc.getPage(pageNumber).then((page) => {
      if (cancelled) return;
      const vp = page.getViewport({ scale: zoom, rotation });
      setDimensions({ width: Math.floor(vp.width), height: Math.floor(vp.height) });
    });
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNumber, zoom, rotation]);

  // Render Canvas + TextLayer when visible
  useEffect(() => {
    if (!isVisible) return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;
    let textLayerInstance: TextLayer | null = null;

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const viewport = page.getViewport({ scale: zoom, rotation });
        const width = Math.floor(viewport.width);
        const height = Math.floor(viewport.height);
        setDimensions({ width, height });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        const task = page.render({
          canvas,
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
        });
        renderTask = task;
        await task.promise;
        if (cancelled) return;

        const textContainer = textLayerRef.current;
        if (textContainer) {
          textContainer.innerHTML = '';
          textContainer.style.setProperty('--total-scale-factor', String(viewport.scale));
          const textContent = await page.getTextContent();
          if (cancelled) return;
          textLayerInstance = new TextLayer({
            textContentSource: textContent,
            container: textContainer,
            viewport,
          });
          await textLayerInstance.render();
        }
      } catch {
        // Ignore cancelled renders on rapid zoom/scroll
      }
    })();

    return () => {
      cancelled = true;
      renderTask?.cancel();
      textLayerInstance?.cancel();
    };
  }, [isVisible, pdfDoc, pageNumber, zoom, rotation]);

  const getViewportRelPoint = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const vx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const vy = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { vx, vy };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (activeTool === 'select' || activeTool === 'hand' || activeTool === 'eraser') return;

    const { vx, vy } = getViewportRelPoint(e);

    if (activeTool === 'highlight') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setHighlightDraft({ startX: vx, startY: vy, currX: vx, currY: vy });
    } else if (activeTool === 'ink') {
      e.currentTarget.setPointerCapture(e.pointerId);
      const norm = toUnrotatedNorm(vx, vy, rotation);
      setInkDraft([norm]);
    } else if (activeTool === 'note') {
      const norm = toUnrotatedNorm(vx, vy, rotation);
      const id = `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      onAddAnnotation({
        id,
        type: 'note',
        pageNumber,
        x: norm.x,
        y: norm.y,
        color: activeColor,
        content: '',
        createdAt: Date.now(),
      });
      setOpenNoteId(id);
    } else if (activeTool === 'text') {
      setPendingTextEntry({ vx, vy, value: '' });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeTool === 'highlight' && highlightDraft) {
      const { vx, vy } = getViewportRelPoint(e);
      setHighlightDraft((prev) => (prev ? { ...prev, currX: vx, currY: vy } : null));
    } else if (activeTool === 'ink' && inkDraft) {
      const { vx, vy } = getViewportRelPoint(e);
      const norm = toUnrotatedNorm(vx, vy, rotation);
      setInkDraft((prev) => (prev ? [...prev, norm] : null));
    }
  };

  const handlePointerUp = () => {
    if (activeTool === 'highlight' && highlightDraft) {
      const minVx = Math.min(highlightDraft.startX, highlightDraft.currX);
      const minVy = Math.min(highlightDraft.startY, highlightDraft.currY);
      const maxVx = Math.max(highlightDraft.startX, highlightDraft.currX);
      const maxVy = Math.max(highlightDraft.startY, highlightDraft.currY);

      if (maxVx - minVx > 0.008 && maxVy - minVy > 0.005) {
        const p1 = toUnrotatedNorm(minVx, minVy, rotation);
        const p2 = toUnrotatedNorm(maxVx, maxVy, rotation);
        onAddAnnotation({
          id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: 'highlight',
          pageNumber,
          x: Math.min(p1.x, p2.x),
          y: Math.min(p1.y, p2.y),
          width: Math.abs(p2.x - p1.x),
          height: Math.abs(p2.y - p1.y),
          color: activeColor,
          createdAt: Date.now(),
        });
      }
      setHighlightDraft(null);
    } else if (activeTool === 'ink' && inkDraft) {
      if (inkDraft.length >= 2) {
        onAddAnnotation({
          id: `ink-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: 'ink',
          pageNumber,
          points: inkDraft,
          color: activeColor,
          strokeWidth: 0.0035,
          createdAt: Date.now(),
        });
      }
      setInkDraft(null);
    }
  };

  const commitTextEntry = () => {
    if (!pendingTextEntry) return;
    const trimmed = pendingTextEntry.value.trim();
    if (trimmed) {
      const norm = toUnrotatedNorm(pendingTextEntry.vx, pendingTextEntry.vy, rotation);
      onAddAnnotation({
        id: `txt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: 'text',
        pageNumber,
        x: norm.x,
        y: norm.y,
        color: activeColor,
        fontSize: 13,
        content: trimmed,
        createdAt: Date.now(),
      });
    }
    setPendingTextEntry(null);
  };

  const paperFilterClass =
    paperTone === 'sepia'
      ? 'sepia-[.28] contrast-[.97] brightness-[.97]'
      : paperTone === 'night'
        ? 'invert-[.91] hue-rotate-180 brightness-[.95]'
        : '';

  const isAnnotationTool =
    activeTool === 'highlight' ||
    activeTool === 'ink' ||
    activeTool === 'note' ||
    activeTool === 'text';

  const cursorClass =
    activeTool === 'hand'
      ? 'cursor-grab active:cursor-grabbing'
      : activeTool === 'highlight' || activeTool === 'ink'
        ? 'cursor-crosshair'
        : activeTool === 'text'
          ? 'cursor-text'
          : activeTool === 'note'
            ? 'cursor-cell'
            : activeTool === 'eraser'
              ? 'cursor-pointer'
              : 'cursor-auto';

  return (
    <div
      ref={wrapperRef}
      data-page-number={pageNumber}
      style={{ width: dimensions.width, height: dimensions.height }}
      className={`relative mx-auto bg-white shadow-[0_2px_12px_rgba(0,0,0,0.12)] ring-1 ring-black/5 dark:shadow-[0_4px_20px_rgba(0,0,0,0.45)] ${cursorClass}`}
    >
      {/* Rendered PDF Canvas */}
      <canvas
        ref={canvasRef}
        className={`block h-full w-full ${paperFilterClass}`}
      />

      {/* Native PDF.js Selectable Text Layer */}
      <div
        ref={textLayerRef}
        className={`textLayer ${activeTool === 'select' ? 'pointer-events-auto' : 'pointer-events-none'}`}
      />

      {/* Search Match Highlights */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {searchMatches.map((match) => {
          const box = rectToViewport(match.x, match.y, match.width, match.height, rotation);
          const isActive = match.id === activeMatchId;
          return (
            <div
              key={match.id}
              style={{
                left: `${box.x * 100}%`,
                top: `${box.y * 100}%`,
                width: `${box.width * 100}%`,
                height: `${box.height * 100}%`,
              }}
              className={`absolute rounded-xs ${
                isActive
                  ? 'bg-red-500/45 ring-2 ring-red-600'
                  : 'bg-amber-300/45'
              }`}
            />
          );
        })}
      </div>

      {/* Interactive Drawing / Highlight Surface */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={`absolute inset-0 z-20 ${
          isAnnotationTool ? 'pointer-events-auto' : 'pointer-events-none'
        } ${
          activeTool === 'highlight' || activeTool === 'ink' ? 'touch-none' : ''
        }`}
      >
        {/* Draft Highlight */}
        {highlightDraft && (
          <div
            style={{
              left: `${Math.min(highlightDraft.startX, highlightDraft.currX) * 100}%`,
              top: `${Math.min(highlightDraft.startY, highlightDraft.currY) * 100}%`,
              width: `${Math.abs(highlightDraft.currX - highlightDraft.startX) * 100}%`,
              height: `${Math.abs(highlightDraft.currY - highlightDraft.startY) * 100}%`,
              backgroundColor: activeColor,
            }}
            className="absolute rounded-xs opacity-40"
          />
        )}
      </div>

      {/* Persisted Annotations Layer */}
      <div className="pointer-events-none absolute inset-0 z-30">
        {/* Highlight Annotations */}
        {annotations
          .filter((a) => a.type === 'highlight')
          .map((hl) => {
            const box = rectToViewport(hl.x, hl.y, hl.width, hl.height, rotation);
            return (
              <div
                key={hl.id}
                onClick={(e) => {
                  if (activeTool === 'eraser') {
                    e.stopPropagation();
                    onDeleteAnnotation(hl.id);
                  }
                }}
                style={{
                  left: `${box.x * 100}%`,
                  top: `${box.y * 100}%`,
                  width: `${box.width * 100}%`,
                  height: `${box.height * 100}%`,
                  backgroundColor: hl.color,
                }}
                className={`absolute rounded-xs opacity-35 mix-blend-multiply ${
                  activeTool === 'eraser'
                    ? 'pointer-events-auto cursor-pointer hover:ring-2 hover:ring-red-600'
                    : ''
                }`}
              />
            );
          })}

        {/* Ink Annotations + Active Draft */}
        <svg
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          {annotations
            .filter((a) => a.type === 'ink')
            .map((ink) => {
              const pts = ink.points
                .map((p) => {
                  const vp = toViewportNorm(p.x, p.y, rotation);
                  return `${(vp.x * 1000).toFixed(1)},${(vp.y * 1000).toFixed(1)}`;
                })
                .join(' ');
              return (
                <polyline
                  key={ink.id}
                  points={pts}
                  fill="none"
                  stroke={ink.color}
                  strokeWidth={Math.max(2, ink.strokeWidth * 1000)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.9}
                  onClick={(e) => {
                    if (activeTool === 'eraser') {
                      e.stopPropagation();
                      onDeleteAnnotation(ink.id);
                    }
                  }}
                  className={
                    activeTool === 'eraser'
                      ? 'pointer-events-auto cursor-pointer hover:opacity-50'
                      : 'pointer-events-none'
                  }
                />
              );
            })}

          {inkDraft && inkDraft.length > 1 && (
            <polyline
              points={inkDraft
                .map((p) => {
                  const vp = toViewportNorm(p.x, p.y, rotation);
                  return `${(vp.x * 1000).toFixed(1)},${(vp.y * 1000).toFixed(1)}`;
                })
                .join(' ')}
              fill="none"
              stroke={activeColor}
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.9}
            />
          )}
        </svg>

        {/* Typewriter Text Annotations */}
        {annotations
          .filter((a) => a.type === 'text')
          .map((txt) => {
            const vp = toViewportNorm(txt.x, txt.y, rotation);
            return (
              <div
                key={txt.id}
                onClick={(e) => {
                  if (activeTool === 'eraser') {
                    e.stopPropagation();
                    onDeleteAnnotation(txt.id);
                  }
                }}
                style={{
                  left: `${vp.x * 100}%`,
                  top: `${vp.y * 100}%`,
                  color: txt.color,
                  fontSize: `${txt.fontSize * zoom}px`,
                }}
                className={`absolute whitespace-pre-wrap font-sans font-medium leading-tight ${
                  activeTool === 'eraser'
                    ? 'pointer-events-auto cursor-pointer rounded px-1 hover:bg-red-500/15 hover:ring-1 hover:ring-red-600'
                    : ''
                }`}
              >
                {txt.content}
              </div>
            );
          })}

        {/* Sticky Note Pins */}
        {annotations
          .filter((a) => a.type === 'note')
          .map((note) => {
            const vp = toViewportNorm(note.x, note.y, rotation);
            const isOpen = openNoteId === note.id;
            return (
              <div
                key={note.id}
                style={{
                  left: `${vp.x * 100}%`,
                  top: `${vp.y * 100}%`,
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (activeTool === 'eraser') {
                      onDeleteAnnotation(note.id);
                    } else {
                      setOpenNoteId(isOpen ? null : note.id);
                    }
                  }}
                  style={{ backgroundColor: note.color }}
                  className="flex h-6 w-6 items-center justify-center rounded-md border border-black/20 text-zinc-900 shadow-sm transition-transform hover:scale-110"
                  title={note.content || 'Sticky note'}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                </button>

                {isOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute left-7 top-0 z-40 w-56 rounded-lg border border-zinc-200 bg-[#FFFDF0] p-2.5 text-zinc-900 shadow-lg"
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-zinc-700">
                        Sticky Note · p.{pageNumber}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteAnnotation(note.id);
                            setOpenNoteId(null);
                          }}
                          className="rounded p-0.5 text-zinc-400 hover:text-red-600"
                          title="Delete note"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenNoteId(null)}
                          className="rounded p-0.5 text-zinc-400 hover:text-zinc-800"
                          title="Collapse note"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <textarea
                      autoFocus
                      rows={3}
                      value={note.content}
                      onChange={(e) => onUpdateAnnotation(note.id, e.target.value)}
                      placeholder="Type a comment..."
                      className="w-full resize-none rounded border border-amber-200 bg-white px-2 py-1.5 text-xs text-zinc-900 focus:border-red-500 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            );
          })}

        {/* Pending inline Typewriter text entry */}
        {pendingTextEntry && (
          <div
            style={{
              left: `${pendingTextEntry.vx * 100}%`,
              top: `${pendingTextEntry.vy * 100}%`,
            }}
            className="pointer-events-auto absolute z-40"
          >
            <input
              type="text"
              autoFocus
              value={pendingTextEntry.value}
              onChange={(e) =>
                setPendingTextEntry((prev) =>
                  prev ? { ...prev, value: e.target.value } : null,
                )
              }
              onBlur={commitTextEntry}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitTextEntry();
                } else if (e.key === 'Escape') {
                  setPendingTextEntry(null);
                }
              }}
              placeholder="Type text & press Enter..."
              style={{ color: activeColor }}
              className="min-w-[180px] rounded border border-red-500 bg-white/95 px-2 py-1 text-xs font-medium shadow-md focus:outline-none"
            />
          </div>
        )}
      </div>
    </div>
  );
}
