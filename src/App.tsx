import { Util } from 'pdfjs-dist';
import { FileUp, FolderOpen, ShieldCheck, ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DocumentInfoModal } from './components/DocumentInfoModal';
import { MobileBottomBar } from './components/MobileBottomBar';
import { PdfPageView } from './components/PdfPageView';
import { ReaderToolbar } from './components/ReaderToolbar';
import { SearchBar } from './components/SearchBar';
import { SidebarPane } from './components/SidebarPane';
import { TopBar } from './components/TopBar';
import type {
  OpenDocumentTab,
  PaperTone,
  PdfAnnotation,
  ReaderTool,
  SearchMatch,
  SidebarTab,
  ViewMode,
} from './types/pdf';
import { downloadBytesAsPdf, exportAnnotatedPdf } from './utils/pdfExport';
import { loadPdfDocumentFromBytes } from './utils/pdfLoader';
import {
  createArchitectureBriefSamplePdf,
  createUserGuideSamplePdf,
} from './utils/samplePdf';

const PREF_THEME_KEY = 'acropure-dark-mode';
const PREF_PAPER_KEY = 'acropure-paper-tone';

interface NativePdfBridge {
  consumePendingPdf?: () => string | null;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PREF_THEME_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [paperTone, setPaperTone] = useState<PaperTone>(() => {
    try {
      const saved = localStorage.getItem(PREF_PAPER_KEY);
      if (saved === 'sepia' || saved === 'night' || saved === 'original') return saved;
      return 'original';
    } catch {
      return 'original';
    }
  });

  const [tabs, setTabs] = useState<OpenDocumentTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('pages');
  const [viewMode, setViewMode] = useState<ViewMode>('continuous');
  const [activeTool, setActiveTool] = useState<ReaderTool>('select');
  const [activeColor, setActiveColor] = useState<string>('#FACC15');

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [searchMatches, setSearchMatches] = useState<SearchMatch[]>([]);
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const [isSearching, setIsSearching] = useState(false);

  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const handPanRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  } | null>(null);
  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
    ratio: number;
    midX: number;
    midY: number;
    startScrollLeft: number;
    startScrollTop: number;
  } | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const [pinchScalePreview, setPinchScalePreview] = useState<number | null>(null);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? null,
    [tabs, activeTabId],
  );

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(PREF_THEME_KEY, String(darkMode));
    } catch {
      // ignore storage failure
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_PAPER_KEY, paperTone);
    } catch {
      // ignore storage failure
    }
  }, [paperTone]);

  const openPdfFromBytes = useCallback(async (bytes: Uint8Array, name: string) => {
    setLoadError(null);
    const { pdfDoc, outline, metadata } = await loadPdfDocumentFromBytes(bytes, name);
    const newTab: OpenDocumentTab = {
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      bytes,
      pdfDoc,
      numPages: pdfDoc.numPages,
      currentPage: 1,
      zoom: 1.15,
      zoomMode: 'custom',
      rotation: 0,
      annotations: [],
      dirty: false,
      outline,
      metadata,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
    return newTab;
  }, []);

  // Load initial sample PDFs on startup so workspace is immediately usable
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [guideBytes, briefBytes] = await Promise.all([
          createUserGuideSamplePdf(),
          createArchitectureBriefSamplePdf(),
        ]);
        if (!mounted) return;
        const [guideDoc, briefDoc] = await Promise.all([
          loadPdfDocumentFromBytes(guideBytes, 'AcroPure_User_Guide.pdf'),
          loadPdfDocumentFromBytes(briefBytes, 'Harbor_Pier_4_Brief.pdf'),
        ]);
        if (!mounted) return;

        const isMobile = window.innerWidth < 768;
        const tab1: OpenDocumentTab = {
          id: 'sample-guide',
          name: 'AcroPure_User_Guide.pdf',
          bytes: guideBytes,
          pdfDoc: guideDoc.pdfDoc,
          numPages: guideDoc.pdfDoc.numPages,
          currentPage: 1,
          zoom: isMobile ? 0.6 : 1.1,
          zoomMode: isMobile ? 'fit-width' : 'custom',
          rotation: 0,
          annotations: [],
          dirty: false,
          outline: guideDoc.outline,
          metadata: guideDoc.metadata,
        };
        const tab2: OpenDocumentTab = {
          id: 'sample-brief',
          name: 'Harbor_Pier_4_Brief.pdf',
          bytes: briefBytes,
          pdfDoc: briefDoc.pdfDoc,
          numPages: briefDoc.pdfDoc.numPages,
          currentPage: 1,
          zoom: isMobile ? 0.6 : 1.1,
          zoomMode: isMobile ? 'fit-width' : 'custom',
          rotation: 0,
          annotations: [],
          dirty: false,
          outline: briefDoc.outline,
          metadata: briefDoc.metadata,
        };
        setTabs((prev) => (prev.length > 0 ? prev : [tab1, tab2]));
        setActiveTabId((prev) => prev ?? tab1.id);
      } catch (err) {
        if (mounted) {
          setLoadError(
            err instanceof Error ? err.message : 'Unable to initialize PDF engine.',
          );
        }
      } finally {
        if (mounted) setIsBootstrapping(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  // Handle PDFs opened directly from the OS via PWA File Handling API
  useEffect(() => {
    const launchQueue = (
      window as unknown as {
        launchQueue?: {
          setConsumer: (
            cb: (params: { files: Array<{ getFile: () => Promise<File> }> }) => void,
          ) => void;
        };
      }
    ).launchQueue;

    if (!launchQueue) return;

    launchQueue.setConsumer(async (launchParams) => {
      if (!launchParams.files || launchParams.files.length === 0) return;
      for (const handle of launchParams.files) {
        try {
          const file = await handle.getFile();
          const buffer = await file.arrayBuffer();
          await openPdfFromBytes(new Uint8Array(buffer), file.name);
        } catch (err) {
          setLoadError(
            err instanceof Error
              ? `Could not open launched PDF: ${err.message}`
              : 'Could not open launched PDF.',
          );
        }
      }
    });
  }, [openPdfFromBytes]);

  // Handle PDFs opened via Android "Open with -> AcroPure" (Capacitor MainActivity bridge)
  useEffect(() => {
    const readNativePendingPdf = async () => {
      const bridge = (window as unknown as { AcroPureAndroid?: NativePdfBridge })
        .AcroPureAndroid;
      if (!bridge?.consumePendingPdf) return;
      const raw = bridge.consumePendingPdf();
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw) as { name?: string; base64?: string };
        if (!parsed.base64) return;
        const bytes = base64ToUint8Array(parsed.base64);
        await openPdfFromBytes(bytes, parsed.name || 'Document.pdf');
      } catch (err) {
        setLoadError(
          err instanceof Error
            ? `Could not open Android PDF: ${err.message}`
            : 'Could not open Android PDF.',
        );
      }
    };

    readNativePendingPdf();
    const onNativePdf = () => {
      void readNativePendingPdf();
    };
    window.addEventListener('acropure-native-pdf', onNativePdf);
    return () => window.removeEventListener('acropure-native-pdf', onNativePdf);
  }, [openPdfFromBytes]);

  const updateActiveTab = useCallback(
    (updater: (tab: OpenDocumentTab) => OpenDocumentTab) => {
      if (!activeTabId) return;
      setTabs((prev) => prev.map((t) => (t.id === activeTabId ? updater(t) : t)));
    },
    [activeTabId],
  );

  // Compute dynamic Fit-Width / Fit-Page zoom when active
  const computeFitZoom = useCallback(
    async (tab: OpenDocumentTab, mode: 'fit-width' | 'fit-page') => {
      const container = viewportRef.current;
      if (!container) return tab.zoom;
      const page = await tab.pdfDoc.getPage(tab.currentPage);
      const vp = page.getViewport({ scale: 1, rotation: tab.rotation });
      const padX = container.clientWidth < 640 ? 20 : 64;
      const padY = container.clientHeight < 640 ? 20 : 56;
      const availW = Math.max(240, container.clientWidth - padX);
      const availH = Math.max(240, container.clientHeight - padY);
      if (mode === 'fit-width') {
        return Math.max(0.35, Math.min(3, availW / vp.width));
      }
      return Math.max(0.35, Math.min(3, Math.min(availW / vp.width, availH / vp.height)));
    },
    [],
  );

  useEffect(() => {
    if (!activeTab || activeTab.zoomMode === 'custom') return;
    let cancelled = false;
    const mode = activeTab.zoomMode;
    const apply = async () => {
      const nextZoom = await computeFitZoom(activeTab, mode);
      if (!cancelled && Math.abs(nextZoom - activeTab.zoom) > 0.01) {
        setTabs((prev) =>
          prev.map((t) => (t.id === activeTab.id ? { ...t, zoom: nextZoom } : t)),
        );
      }
    };
    apply();

    const container = viewportRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => apply());
    ro.observe(container);
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [activeTab?.id, activeTab?.zoomMode, activeTab?.rotation, computeFitZoom]);

  const registerPageRef = useCallback((pageNumber: number, el: HTMLDivElement | null) => {
    if (el) pageRefs.current.set(pageNumber, el);
    else pageRefs.current.delete(pageNumber);
  }, []);

  const scrollToPage = useCallback(
    (pageNumber: number) => {
      if (!activeTab) return;
      const clamped = Math.max(1, Math.min(activeTab.numPages, pageNumber));
      updateActiveTab((t) => ({ ...t, currentPage: clamped }));

      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setSidebarOpen(false);
      }

      if (viewMode === 'continuous') {
        requestAnimationFrame(() => {
          const el = pageRefs.current.get(clamped);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      } else if (viewportRef.current) {
        viewportRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [activeTab, updateActiveTab, viewMode],
  );

  // Sync currentPage while scrolling in continuous mode
  const handleViewportScroll = useCallback(() => {
    if (!activeTab || viewMode !== 'continuous' || !viewportRef.current) return;
    const container = viewportRef.current;
    const containerTop = container.getBoundingClientRect().top;
    const viewportMid = containerTop + container.clientHeight * 0.35;

    let closestPage = activeTab.currentPage;
    let closestDist = Infinity;

    pageRefs.current.forEach((el, pageNum) => {
      const rect = el.getBoundingClientRect();
      const dist = Math.abs(rect.top - viewportMid);
      if (rect.top <= viewportMid && rect.bottom >= viewportMid) {
        closestPage = pageNum;
        closestDist = -1;
      } else if (closestDist >= 0 && dist < closestDist) {
        closestDist = dist;
        closestPage = pageNum;
      }
    });

    if (closestPage !== activeTab.currentPage) {
      updateActiveTab((t) => ({ ...t, currentPage: closestPage }));
    }
  }, [activeTab, viewMode, updateActiveTab]);

  // Full-document text search
  useEffect(() => {
    if (!activeTab || !searchOpen || !searchQuery.trim()) {
      setSearchMatches([]);
      setActiveMatchIndex(0);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);

    const timer = setTimeout(async () => {
      const queryRaw = searchQuery.trim();
      const needle = caseSensitive ? queryRaw : queryRaw.toLowerCase();
      const collected: SearchMatch[] = [];

      for (let p = 1; p <= activeTab.numPages; p++) {
        if (cancelled) return;
        const page = await activeTab.pdfDoc.getPage(p);
        const viewport = page.getViewport({ scale: 1 });
        const content = await page.getTextContent();

        content.items.forEach((item, idx) => {
          if (!('str' in item) || !item.str) return;
          const hay = caseSensitive ? item.str : item.str.toLowerCase();
          if (!hay.includes(needle)) return;

          const tx = Util.transform(viewport.transform, item.transform);
          const fontH = Math.hypot(tx[2], tx[3]) || item.height || 10;
          const xNorm = Math.max(0, tx[4] / viewport.width);
          const yNorm = Math.max(0, (tx[5] - fontH) / viewport.height);
          const wNorm = Math.max(0.015, item.width / viewport.width);
          const hNorm = Math.max(0.012, (fontH * 1.2) / viewport.height);

          collected.push({
            id: `m-${p}-${idx}`,
            pageNumber: p,
            itemIndex: idx,
            x: xNorm,
            y: yNorm,
            width: wNorm,
            height: hNorm,
            snippet: item.str,
          });
        });
      }

      if (!cancelled) {
        setSearchMatches(collected);
        setActiveMatchIndex(0);
        setIsSearching(false);
        if (collected.length > 0) {
          scrollToPage(collected[0].pageNumber);
        }
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeTab?.id, activeTab?.numPages, searchOpen, searchQuery, caseSensitive]);

  const jumpToMatch = useCallback(
    (nextIndex: number) => {
      if (searchMatches.length === 0) return;
      const wrapped =
        ((nextIndex % searchMatches.length) + searchMatches.length) %
        searchMatches.length;
      setActiveMatchIndex(wrapped);
      scrollToPage(searchMatches[wrapped].pageNumber);
    },
    [searchMatches, scrollToPage],
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }

      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const isTyping =
        targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT';
      if (isTyping) return;

      if (e.key === 'Escape') {
        if (searchOpen) setSearchOpen(false);
        else setActiveTool('select');
      } else if (!activeTab) {
        return;
      } else if (e.key === 'ArrowRight' && viewMode === 'single') {
        e.preventDefault();
        scrollToPage(Math.min(activeTab.numPages, activeTab.currentPage + 1));
      } else if (e.key === 'ArrowLeft' && viewMode === 'single') {
        e.preventDefault();
        scrollToPage(Math.max(1, activeTab.currentPage - 1));
      } else if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        updateActiveTab((t) => ({
          ...t,
          zoomMode: 'custom',
          zoom: Math.min(3, +(t.zoom + 0.15).toFixed(2)),
        }));
      } else if (e.key === '-') {
        e.preventDefault();
        updateActiveTab((t) => ({
          ...t,
          zoomMode: 'custom',
          zoom: Math.max(0.35, +(t.zoom - 0.15).toFixed(2)),
        }));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, searchOpen, viewMode, scrollToPage, updateActiveTab]);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      if (
        file.type === 'application/pdf' ||
        file.name.toLowerCase().endsWith('.pdf')
      ) {
        try {
          const buffer = await file.arrayBuffer();
          await openPdfFromBytes(new Uint8Array(buffer), file.name);
        } catch (err) {
          setLoadError(
            err instanceof Error
              ? `Could not open "${file.name}": ${err.message}`
              : `Could not open "${file.name}".`,
          );
        }
      }
    }
  };

  const handleCloseTab = (id: string) => {
    setTabs((prev) => {
      const idx = prev.findIndex((t) => t.id === id);
      const next = prev.filter((t) => t.id !== id);
      if (activeTabId === id) {
        const fallback = next[Math.min(idx, next.length - 1)] ?? null;
        setActiveTabId(fallback ? fallback.id : null);
      }
      return next;
    });
  };

  const handleSavePdf = async () => {
    if (!activeTab) return;
    setIsExporting(true);
    try {
      const outBytes =
        activeTab.annotations.length > 0
          ? await exportAnnotatedPdf(activeTab.bytes, activeTab.annotations)
          : activeTab.bytes;
      const outName =
        activeTab.annotations.length > 0
          ? activeTab.name.replace(/\.pdf$/i, '') + '_annotated.pdf'
          : activeTab.name;
      downloadBytesAsPdf(outBytes, outName);
      updateActiveTab((t) => ({ ...t, dirty: false }));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to export PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrintPdf = async () => {
    if (!activeTab) return;
    try {
      const outBytes =
        activeTab.annotations.length > 0
          ? await exportAnnotatedPdf(activeTab.bytes, activeTab.annotations)
          : activeTab.bytes;
      const copy = new Uint8Array(outBytes);
      const blob = new Blob([copy], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.src = url;
      iframe.onload = () => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
          URL.revokeObjectURL(url);
        }, 60_000);
      };
      document.body.appendChild(iframe);
    } catch {
      window.print();
    }
  };

  const handleReopenSamples = async () => {
    const [guideBytes, briefBytes] = await Promise.all([
      createUserGuideSamplePdf(),
      createArchitectureBriefSamplePdf(),
    ]);
    await openPdfFromBytes(guideBytes, 'AcroPure_User_Guide.pdf');
    await openPdfFromBytes(briefBytes, 'Harbor_Pier_4_Brief.pdf');
  };

  const visiblePages = useMemo(() => {
    if (!activeTab) return [];
    if (viewMode === 'single') return [activeTab.currentPage];
    return Array.from({ length: activeTab.numPages }, (_, i) => i + 1);
  }, [activeTab, viewMode]);

  const activeMatchId = searchMatches[activeMatchIndex]?.id ?? null;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setIsDraggingFile(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        handleFilesSelected(e.dataTransfer.files);
      }}
      className="relative flex h-dvh w-screen flex-col overflow-hidden bg-[#ECEEF2] text-zinc-900 dark:bg-[#08090B] dark:text-zinc-100"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFilesSelected(e.target.files);
          e.target.value = '';
        }}
      />

      <TopBar
        tabs={tabs}
        activeTabId={activeTabId}
        darkMode={darkMode}
        isExporting={isExporting}
        sidebarOpen={sidebarOpen}
        onSelectTab={(id) => {
          setActiveTabId(id);
          setSearchMatches([]);
          setActiveMatchIndex(0);
        }}
        onCloseTab={handleCloseTab}
        onOpenFile={() => fileInputRef.current?.click()}
        onSavePdf={handleSavePdf}
        onPrintPdf={handlePrintPdf}
        onOpenInfo={() => setInfoModalOpen(true)}
        onToggleDark={() => setDarkMode((d) => !d)}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onToggleSearch={() => setSearchOpen((v) => !v)}
      />

      {activeTab && (
        <ReaderToolbar
          sidebarOpen={sidebarOpen}
          currentPage={activeTab.currentPage}
          numPages={activeTab.numPages}
          zoom={activeTab.zoom}
          zoomMode={activeTab.zoomMode}
          viewMode={viewMode}
          paperTone={paperTone}
          activeTool={activeTool}
          activeColor={activeColor}
          canUndo={activeTab.annotations.length > 0}
          searchOpen={searchOpen}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          onGoToPage={scrollToPage}
          onZoomIn={() =>
            updateActiveTab((t) => ({
              ...t,
              zoomMode: 'custom',
              zoom: Math.min(3, +(t.zoom + 0.15).toFixed(2)),
            }))
          }
          onZoomOut={() =>
            updateActiveTab((t) => ({
              ...t,
              zoomMode: 'custom',
              zoom: Math.max(0.35, +(t.zoom - 0.15).toFixed(2)),
            }))
          }
          onSetZoomPreset={async (preset) => {
            if (preset === 'fit-width' || preset === 'fit-page') {
              const fitted = await computeFitZoom(activeTab, preset);
              updateActiveTab((t) => ({
                ...t,
                zoomMode: preset,
                zoom: fitted,
              }));
            } else {
              updateActiveTab((t) => ({
                ...t,
                zoomMode: 'custom',
                zoom: preset,
              }));
            }
          }}
          onToggleViewMode={() =>
            setViewMode((m) => (m === 'continuous' ? 'single' : 'continuous'))
          }
          onRotateClockwise={() =>
            updateActiveTab((t) => ({ ...t, rotation: (t.rotation + 90) % 360 }))
          }
          onSetPaperTone={setPaperTone}
          onSelectTool={setActiveTool}
          onSelectColor={setActiveColor}
          onUndo={() =>
            updateActiveTab((t) => ({
              ...t,
              annotations: t.annotations.slice(0, -1),
              dirty: t.annotations.length > 1,
            }))
          }
          onToggleSearch={() => setSearchOpen((v) => !v)}
        />
      )}

      {loadError && (
        <div className="flex items-center justify-between border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => setLoadError(null)}
            className="font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Workspace */}
      <div className="relative flex min-h-0 flex-1">
        {activeTab && sidebarOpen && (
          <>
            <div
              className="fixed inset-0 z-20 bg-black/45 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <SidebarPane
              pdfDoc={activeTab.pdfDoc}
              numPages={activeTab.numPages}
              currentPage={activeTab.currentPage}
              rotation={activeTab.rotation}
              activeTab={sidebarTab}
              outline={activeTab.outline}
              annotations={activeTab.annotations}
              onSelectTab={setSidebarTab}
              onGoToPage={scrollToPage}
              onDeleteAnnotation={(id) =>
                updateActiveTab((t) => ({
                  ...t,
                  annotations: t.annotations.filter((a) => a.id !== id),
                  dirty: true,
                }))
              }
              onUpdateNoteContent={(id, content) =>
                updateActiveTab((t) => ({
                  ...t,
                  annotations: t.annotations.map((a) =>
                    a.id === id && (a.type === 'note' || a.type === 'text')
                      ? { ...a, content }
                      : a,
                  ),
                  dirty: true,
                }))
              }
            />
          </>
        )}

        {/* Document Viewport */}
        <main
          ref={viewportRef}
          onScroll={handleViewportScroll}
          onMouseDown={(e) => {
            if (activeTool !== 'hand' || !viewportRef.current) return;
            handPanRef.current = {
              active: true,
              startX: e.clientX,
              startY: e.clientY,
              scrollLeft: viewportRef.current.scrollLeft,
              scrollTop: viewportRef.current.scrollTop,
            };
          }}
          onMouseMove={(e) => {
            if (!handPanRef.current?.active || !viewportRef.current) return;
            const dx = e.clientX - handPanRef.current.startX;
            const dy = e.clientY - handPanRef.current.startY;
            viewportRef.current.scrollLeft = handPanRef.current.scrollLeft - dx;
            viewportRef.current.scrollTop = handPanRef.current.scrollTop - dy;
          }}
          onMouseUp={() => {
            if (handPanRef.current) handPanRef.current.active = false;
          }}
          onMouseLeave={() => {
            if (handPanRef.current) handPanRef.current.active = false;
          }}
          onTouchStart={(e) => {
            if (!activeTab || !viewportRef.current) return;
            if (e.touches.length === 2) {
              const t1 = e.touches[0];
              const t2 = e.touches[1];
              const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
              const rect = viewportRef.current.getBoundingClientRect();
              pinchRef.current = {
                active: true,
                startDist: Math.max(10, dist),
                startZoom: activeTab.zoom,
                ratio: 1,
                midX: (t1.clientX + t2.clientX) / 2 - rect.left,
                midY: (t1.clientY + t2.clientY) / 2 - rect.top,
                startScrollLeft: viewportRef.current.scrollLeft,
                startScrollTop: viewportRef.current.scrollTop,
              };
              setPinchScalePreview(1);
            } else if (
              e.touches.length === 1 &&
              (activeTool === 'select' || activeTool === 'hand')
            ) {
              const now = Date.now();
              const touch = e.touches[0];
              const prev = lastTapRef.current;
              if (
                prev &&
                now - prev.time < 280 &&
                Math.hypot(touch.clientX - prev.x, touch.clientY - prev.y) < 32
              ) {
                lastTapRef.current = null;
                if (activeTab.zoomMode === 'fit-width' || activeTab.zoom < 1.2) {
                  updateActiveTab((t) => ({
                    ...t,
                    zoomMode: 'custom',
                    zoom: Math.min(2.5, +(t.zoom * 1.65).toFixed(2)),
                  }));
                } else {
                  computeFitZoom(activeTab, 'fit-width').then((fitted) => {
                    updateActiveTab((t) => ({
                      ...t,
                      zoomMode: 'fit-width',
                      zoom: fitted,
                    }));
                  });
                }
              } else {
                lastTapRef.current = { time: now, x: touch.clientX, y: touch.clientY };
              }
            }
          }}
          onTouchMove={(e) => {
            if (!pinchRef.current?.active || e.touches.length !== 2) return;
            e.preventDefault();
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            const rawRatio = dist / pinchRef.current.startDist;
            const minRatio = 0.35 / pinchRef.current.startZoom;
            const maxRatio = 3.5 / pinchRef.current.startZoom;
            const clampedRatio = Math.max(minRatio, Math.min(maxRatio, rawRatio));
            pinchRef.current.ratio = clampedRatio;
            setPinchScalePreview(clampedRatio);
          }}
          onTouchEnd={(e) => {
            if (!pinchRef.current?.active) return;
            if (e.touches.length < 2) {
              const p = pinchRef.current;
              pinchRef.current = null;
              setPinchScalePreview(null);
              const nextZoom = Math.max(
                0.35,
                Math.min(3.5, +(p.startZoom * p.ratio).toFixed(2)),
              );
              if (Math.abs(nextZoom - p.startZoom) > 0.02) {
                updateActiveTab((t) => ({
                  ...t,
                  zoomMode: 'custom',
                  zoom: nextZoom,
                }));
                requestAnimationFrame(() => {
                  if (!viewportRef.current) return;
                  viewportRef.current.scrollLeft =
                    (p.startScrollLeft + p.midX) * p.ratio - p.midX;
                  viewportRef.current.scrollTop =
                    (p.startScrollTop + p.midY) * p.ratio - p.midY;
                });
              }
            }
          }}
          className="reader-scroll relative flex-1 overflow-auto p-2.5 md:p-6"
        >
          {activeTab && searchOpen && (
            <SearchBar
              query={searchQuery}
              caseSensitive={caseSensitive}
              matchCount={searchMatches.length}
              activeMatchIndex={activeMatchIndex}
              isSearching={isSearching}
              onQueryChange={setSearchQuery}
              onToggleCaseSensitive={() => setCaseSensitive((v) => !v)}
              onNextMatch={() => jumpToMatch(activeMatchIndex + 1)}
              onPrevMatch={() => jumpToMatch(activeMatchIndex - 1)}
              onClose={() => setSearchOpen(false)}
            />
          )}

          {isBootstrapping ? (
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-zinc-300 border-t-red-600 dark:border-zinc-700 dark:border-t-red-500" />
                <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Preparing document workspace...
                </p>
              </div>
            </div>
          ) : activeTab ? (
            <div
              style={
                pinchScalePreview !== null
                  ? {
                      transform: `scale(${pinchScalePreview})`,
                      transformOrigin: 'top center',
                    }
                  : undefined
              }
              className="mx-auto flex w-max min-w-full flex-col items-center gap-5 pb-14"
            >
              {visiblePages.map((pageNum) => (
                <PdfPageView
                  key={`${activeTab.id}-p${pageNum}`}
                  pdfDoc={activeTab.pdfDoc}
                  pageNumber={pageNum}
                  zoom={activeTab.zoom}
                  rotation={activeTab.rotation}
                  paperTone={paperTone}
                  activeTool={activeTool}
                  activeColor={activeColor}
                  annotations={activeTab.annotations.filter(
                    (a) => a.pageNumber === pageNum,
                  )}
                  searchMatches={searchMatches.filter((m) => m.pageNumber === pageNum)}
                  activeMatchId={activeMatchId}
                  onAddAnnotation={(ann) =>
                    updateActiveTab((t) => ({
                      ...t,
                      annotations: [...t.annotations, ann],
                      dirty: true,
                    }))
                  }
                  onUpdateAnnotation={(id, content) =>
                    updateActiveTab((t) => ({
                      ...t,
                      annotations: t.annotations.map((a) =>
                        a.id === id && (a.type === 'note' || a.type === 'text')
                          ? { ...a, content }
                          : a,
                      ),
                      dirty: true,
                    }))
                  }
                  onDeleteAnnotation={(id) =>
                    updateActiveTab((t) => ({
                      ...t,
                      annotations: t.annotations.filter((a) => a.id !== id),
                      dirty: true,
                    }))
                  }
                  registerPageRef={registerPageRef}
                />
              ))}
            </div>
          ) : (
            /* Empty Workspace Dropzone */
            <div className="flex h-full items-center justify-center p-6">
              <div className="w-full max-w-lg rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center shadow-sm dark:border-zinc-700 dark:bg-[#18191D]">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
                  <FileUp className="h-6 w-6" />
                </div>
                <h1 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  Open a PDF Document
                </h1>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  Drag and drop any PDF file here, or choose one from your computer. All
                  rendering, search, and markup stay 100% local with zero ads.
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                  >
                    <FolderOpen className="h-4 w-4" />
                    <span>Browse Computer</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReopenSamples}
                    className="rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                  >
                    Load Sample PDFs
                  </button>
                </div>

                <div className="mt-6 flex items-center justify-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <ShieldCheck className="h-4 w-4 text-zinc-400" />
                  <span>Private browser-side parsing · No sign-in · No ads</span>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Quick one-tap Zoom buttons on mobile above the bottom bar */}
        {activeTab && (
          <div className="no-print fixed bottom-16 right-3 z-20 flex flex-col gap-1.5 md:hidden">
            <button
              type="button"
              onClick={() =>
                updateActiveTab((t) => ({
                  ...t,
                  zoomMode: 'custom',
                  zoom: Math.min(3.5, +(t.zoom + 0.25).toFixed(2)),
                }))
              }
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-white/95 text-zinc-800 shadow-md backdrop-blur-sm active:scale-95 dark:border-zinc-700 dark:bg-[#16181D]/95 dark:text-zinc-100"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                updateActiveTab((t) => ({
                  ...t,
                  zoomMode: 'custom',
                  zoom: Math.max(0.35, +(t.zoom - 0.25).toFixed(2)),
                }))
              }
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-white/95 text-zinc-800 shadow-md backdrop-blur-sm active:scale-95 dark:border-zinc-700 dark:bg-[#16181D]/95 dark:text-zinc-100"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-4.5 w-4.5" />
            </button>
          </div>
        )}
      </div>

      {activeTab && (
        <MobileBottomBar
          currentPage={activeTab.currentPage}
          numPages={activeTab.numPages}
          zoom={activeTab.zoom}
          zoomMode={activeTab.zoomMode}
          viewMode={viewMode}
          paperTone={paperTone}
          activeTool={activeTool}
          activeColor={activeColor}
          canUndo={activeTab.annotations.length > 0}
          onGoToPage={scrollToPage}
          onZoomIn={() =>
            updateActiveTab((t) => ({
              ...t,
              zoomMode: 'custom',
              zoom: Math.min(3, +(t.zoom + 0.15).toFixed(2)),
            }))
          }
          onZoomOut={() =>
            updateActiveTab((t) => ({
              ...t,
              zoomMode: 'custom',
              zoom: Math.max(0.35, +(t.zoom - 0.15).toFixed(2)),
            }))
          }
          onSetZoomPreset={async (preset) => {
            if (preset === 'fit-width' || preset === 'fit-page') {
              const fitted = await computeFitZoom(activeTab, preset);
              updateActiveTab((t) => ({
                ...t,
                zoomMode: preset,
                zoom: fitted,
              }));
            } else {
              updateActiveTab((t) => ({
                ...t,
                zoomMode: 'custom',
                zoom: preset,
              }));
            }
          }}
          onToggleViewMode={() =>
            setViewMode((m) => (m === 'continuous' ? 'single' : 'continuous'))
          }
          onRotateClockwise={() =>
            updateActiveTab((t) => ({ ...t, rotation: (t.rotation + 90) % 360 }))
          }
          onSetPaperTone={setPaperTone}
          onSelectTool={setActiveTool}
          onSelectColor={setActiveColor}
          onUndo={() =>
            updateActiveTab((t) => ({
              ...t,
              annotations: t.annotations.slice(0, -1),
              dirty: t.annotations.length > 1,
            }))
          }
        />
      )}

      {/* Global Drag & Drop Overlay */}
      {isDraggingFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 backdrop-blur-[1px]">
          <div className="rounded-xl border-2 border-dashed border-red-500 bg-white px-10 py-8 text-center shadow-2xl dark:bg-zinc-900">
            <FileUp className="mx-auto mb-2 h-8 w-8 text-red-600" />
            <p className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Drop PDF to open in AcroPure
            </p>
          </div>
        </div>
      )}

      {infoModalOpen && activeTab && (
        <DocumentInfoModal
          filename={activeTab.name}
          metadata={activeTab.metadata}
          onClose={() => setInfoModalOpen(false)}
        />
      )}
    </div>
  );
}
