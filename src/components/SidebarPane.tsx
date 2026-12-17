import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  Bookmark,
  ChevronRight,
  FileText,
  Highlighter,
  MessageSquare,
  PenTool,
  Trash2,
  Type,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { OutlineNode, PdfAnnotation, SidebarTab } from '../types/pdf';

interface SidebarPaneProps {
  pdfDoc: PDFDocumentProxy;
  numPages: number;
  currentPage: number;
  rotation: number;
  activeTab: SidebarTab;
  outline: OutlineNode[];
  annotations: PdfAnnotation[];
  onSelectTab: (tab: SidebarTab) => void;
  onGoToPage: (page: number) => void;
  onDeleteAnnotation: (id: string) => void;
  onUpdateNoteContent: (id: string, content: string) => void;
}

function PageThumbnail({
  pdfDoc,
  pageNumber,
  rotation,
  isActive,
  onSelect,
}: {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  rotation: number;
  isActive: boolean;
  onSelect: () => void;
}) {
  const containerRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
        }
      },
      { rootMargin: '120px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const baseViewport = page.getViewport({ scale: 1, rotation });
        const targetWidth = 148;
        const scale = targetWidth / baseViewport.width;
        const viewport = page.getViewport({ scale, rotation });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const task = page.render({
          canvas,
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
        });
        renderTask = task;
        await task.promise;
      } catch {
        // Ignore cancelled thumbnail render
      }
    })();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [isVisible, pdfDoc, pageNumber, rotation]);

  return (
    <button
      ref={containerRef}
      type="button"
      onClick={onSelect}
      className={`group flex w-full flex-col items-center gap-1.5 rounded-lg p-2 transition-colors ${
        isActive
          ? 'bg-red-50/80 dark:bg-red-950/30'
          : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
      }`}
    >
      <div
        className={`overflow-hidden rounded border bg-white shadow-sm transition-all ${
          isActive
            ? 'border-red-600 ring-2 ring-red-600/20 dark:border-red-500'
            : 'border-zinc-200 group-hover:border-zinc-300 dark:border-zinc-700'
        }`}
      >
        <canvas ref={canvasRef} className="block min-h-[140px] min-w-[110px]" />
      </div>
      <span
        className={`font-mono-tabular text-[11px] font-medium ${
          isActive
            ? 'text-red-700 dark:text-red-400'
            : 'text-zinc-500 dark:text-zinc-400'
        }`}
      >
        {pageNumber}
      </span>
    </button>
  );
}

function OutlineBranch({
  nodes,
  depth = 0,
  onGoToPage,
}: {
  nodes: OutlineNode[];
  depth?: number;
  onGoToPage: (page: number) => void;
}) {
  return (
    <ul className="space-y-0.5">
      {nodes.map((node, index) => (
        <li key={`${node.title}-${index}`}>
          <button
            type="button"
            disabled={!node.pageNumber}
            onClick={() => node.pageNumber && onGoToPage(node.pageNumber)}
            style={{ paddingLeft: `${10 + depth * 12}px` }}
            className="flex w-full items-center justify-between gap-2 rounded-md py-1.5 pr-2 text-left text-xs text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 disabled:opacity-50 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <ChevronRight className="h-3 w-3 shrink-0 text-zinc-400" />
              <span className="truncate">{node.title}</span>
            </span>
            {node.pageNumber && (
              <span className="font-mono-tabular shrink-0 text-[11px] text-zinc-400">
                {node.pageNumber}
              </span>
            )}
          </button>
          {node.items.length > 0 && (
            <OutlineBranch nodes={node.items} depth={depth + 1} onGoToPage={onGoToPage} />
          )}
        </li>
      ))}
    </ul>
  );
}

export function SidebarPane({
  pdfDoc,
  numPages,
  currentPage,
  rotation,
  activeTab,
  outline,
  annotations,
  onSelectTab,
  onGoToPage,
  onDeleteAnnotation,
  onUpdateNoteContent,
}: SidebarPaneProps) {
  const tabs: { id: SidebarTab; label: string; icon: typeof FileText; count?: number }[] = [
    { id: 'pages', label: 'Pages', icon: FileText },
    { id: 'outline', label: 'Outline', icon: Bookmark },
    { id: 'notes', label: 'Notes', icon: MessageSquare, count: annotations.length },
  ];

  const getAnnotationLabel = (ann: PdfAnnotation) => {
    switch (ann.type) {
      case 'highlight':
        return 'Highlight';
      case 'ink':
        return 'Ink Sketch';
      case 'note':
        return 'Sticky Note';
      case 'text':
        return 'Text Box';
    }
  };

  const getAnnotationIcon = (ann: PdfAnnotation) => {
    switch (ann.type) {
      case 'highlight':
        return Highlighter;
      case 'ink':
        return PenTool;
      case 'note':
        return MessageSquare;
      case 'text':
        return Type;
    }
  };

  return (
    <aside className="no-print absolute inset-y-0 left-0 z-30 flex w-64 shrink-0 flex-col border-r border-zinc-200 bg-[#F8F9FB] shadow-xl md:static md:shadow-none dark:border-zinc-800 dark:bg-[#18191D]">
      {/* Segmented Sidebar Switcher */}
      <div className="border-b border-zinc-200 p-2 dark:border-zinc-800">
        <div className="grid grid-cols-3 gap-1 rounded-md bg-zinc-200/70 p-0.5 dark:bg-zinc-900">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-center justify-center gap-1 rounded py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span className="font-mono-tabular text-[10px] text-zinc-400">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sidebar Body */}
      <div className="reader-scroll flex-1 overflow-y-auto p-3">
        {activeTab === 'pages' && (
          <div className="space-y-3">
            {Array.from({ length: numPages }, (_, idx) => idx + 1).map((pageNum) => (
              <PageThumbnail
                key={pageNum}
                pdfDoc={pdfDoc}
                pageNumber={pageNum}
                rotation={rotation}
                isActive={pageNum === currentPage}
                onSelect={() => onGoToPage(pageNum)}
              />
            ))}
          </div>
        )}

        {activeTab === 'outline' && (
          <div>
            {outline.length > 0 ? (
              <OutlineBranch nodes={outline} onGoToPage={onGoToPage} />
            ) : (
              <div className="py-10 text-center">
                <Bookmark className="mx-auto mb-2 h-6 w-6 text-zinc-400" />
                <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  No bookmarks found
                </p>
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  This PDF does not contain an embedded outline tree.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'notes' && (
          <div>
            {annotations.length === 0 ? (
              <div className="py-10 text-center">
                <MessageSquare className="mx-auto mb-2 h-6 w-6 text-zinc-400" />
                <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  No annotations yet
                </p>
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Select Highlight, Draw, Note, or Text in the toolbar to mark up pages.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {annotations.map((ann) => {
                  const Icon = getAnnotationIcon(ann);
                  return (
                    <div key={ann.id} className="py-2.5 first:pt-0">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onGoToPage(ann.pageNumber)}
                          className="flex items-center gap-1.5 text-left text-xs font-medium text-zinc-800 hover:text-red-600 dark:text-zinc-200 dark:hover:text-red-400"
                        >
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-sm"
                            style={{ backgroundColor: ann.color }}
                          />
                          <Icon className="h-3.5 w-3.5 text-zinc-500" />
                          <span>{getAnnotationLabel(ann)}</span>
                          <span className="font-mono-tabular text-[11px] text-zinc-400">
                            · p.{ann.pageNumber}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteAnnotation(ann.id)}
                          className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-red-600 dark:hover:bg-zinc-800 dark:hover:text-red-400"
                          title="Delete annotation"
                          aria-label="Delete annotation"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {(ann.type === 'note' || ann.type === 'text') && (
                        <textarea
                          value={ann.content}
                          onChange={(e) => onUpdateNoteContent(ann.id, e.target.value)}
                          placeholder="Add comment..."
                          rows={2}
                          className="mt-1.5 w-full resize-none rounded border border-zinc-200 bg-white px-2 py-1 text-[11px] text-zinc-700 focus:border-red-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
