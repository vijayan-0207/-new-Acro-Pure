import {
  ChevronDown,
  Download,
  FileText,
  FolderOpen,
  Info,
  Moon,
  MoreVertical,
  PanelLeft,
  Plus,
  Printer,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { OpenDocumentTab } from '../types/pdf';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  tabs: OpenDocumentTab[];
  activeTabId: string | null;
  darkMode: boolean;
  isExporting: boolean;
  sidebarOpen: boolean;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onOpenFile: () => void;
  onSavePdf: () => void;
  onPrintPdf: () => void;
  onOpenInfo: () => void;
  onToggleDark: () => void;
  onToggleSidebar: () => void;
  onToggleSearch: () => void;
}

export function TopBar({
  tabs,
  activeTabId,
  darkMode,
  isExporting,
  sidebarOpen,
  onSelectTab,
  onCloseTab,
  onOpenFile,
  onSavePdf,
  onPrintPdf,
  onOpenInfo,
  onToggleDark,
  onToggleSidebar,
  onToggleSearch,
}: TopBarProps) {
  const activeTab = tabs.find((t) => t.id === activeTabId) ?? null;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileTabsOpen, setMobileTabsOpen] = useState(false);

  return (
    <header className="no-print relative flex h-12 shrink-0 items-center justify-between gap-2 border-b border-zinc-200 bg-white px-2.5 text-zinc-900 md:gap-4 md:px-4 dark:border-zinc-800 dark:bg-[#0D0E11] md:dark:bg-[#18191D] dark:text-zinc-100">
      {/* Zone 1: Brand mark (+ Mobile sidebar drawer button) */}
      <div className="flex shrink-0 items-center gap-1.5 md:gap-2.5">
        {activeTab && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg transition-colors md:hidden ${
              sidebarOpen
                ? 'bg-zinc-200/80 text-zinc-950 dark:bg-zinc-800 dark:text-white'
                : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
            aria-label="Toggle pages and outline"
          >
            <PanelLeft className="h-4.5 w-4.5" />
          </button>
        )}

        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect width="24" height="24" rx="5" fill="#DC2626" />
          <path
            d="M12.2 5.2C11.4 5.2 11 6.3 11.4 7.7C11.9 9.5 13 11.5 14.3 13.1C13.2 14.4 11.7 15.6 10 16.5C8.5 17.3 6.8 17.8 6.4 16.8C6 15.9 7.5 14.8 9.6 14.1C12.3 13.2 15.5 12.9 17.4 13.5C18.5 13.9 18.6 15 17.5 15.2C16.2 15.4 14.6 14.3 13.3 12.4C12 10.5 11.4 8.2 11.8 6.6C12 5.7 12.5 5.2 12.2 5.2Z"
            stroke="#FFFFFF"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="font-display hidden text-[15px] font-bold tracking-tight whitespace-nowrap md:inline">
          AcroPure
        </span>
      </div>

      {/* Zone 2A: Mobile compact active-document switcher */}
      <div className="flex min-w-0 flex-1 items-center md:hidden">
        {activeTab ? (
          <button
            type="button"
            onClick={() => setMobileTabsOpen(true)}
            className="flex min-h-[40px] max-w-full items-center gap-1 rounded-lg px-2 text-left text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            <span className="truncate">{activeTab.name}</span>
            {activeTab.dirty && (
              <span className="text-red-600 dark:text-red-400">*</span>
            )}
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
          </button>
        ) : (
          <span className="font-display pl-1 text-sm font-bold tracking-tight">
            AcroPure
          </span>
        )}
      </div>

      {/* Zone 2B: Desktop Open Document Tabs */}
      <div className="hidden min-w-0 flex-1 items-center gap-1 overflow-x-auto px-2 md:flex">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              className={`group flex h-8 max-w-[210px] shrink-0 items-center gap-2 rounded-md border px-2.5 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-zinc-300 bg-zinc-100 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100'
                  : 'border-transparent text-zinc-600 hover:bg-zinc-100/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-200'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left focus-visible:outline-none"
                title={tab.name}
              >
                <FileText className="h-3.5 w-3.5 shrink-0 text-red-600 dark:text-red-500" />
                <span className="truncate">{tab.name}</span>
                {tab.dirty && (
                  <span
                    className="ml-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400"
                    title="Unsaved annotations"
                  >
                    *
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.id);
                }}
                className="rounded p-0.5 text-zinc-400 opacity-70 transition-colors hover:bg-zinc-200 hover:text-zinc-800 group-hover:opacity-100 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                aria-label={`Close ${tab.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          );
        })}

        <button
          type="button"
          onClick={onOpenFile}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          title="Open another PDF"
          aria-label="Open another PDF"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Zone 3: Document actions */}
      <div className="flex shrink-0 items-center gap-1 md:gap-1.5">
        {activeTab && (
          <button
            type="button"
            onClick={onToggleSearch}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-100 md:hidden dark:text-zinc-200 dark:hover:bg-zinc-800"
            aria-label="Search document"
          >
            <Search className="h-4.5 w-4.5" />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenFile}
          className="flex min-h-[38px] items-center gap-1.5 rounded-md bg-red-600 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 md:h-8 md:min-h-0 md:px-3 whitespace-nowrap shrink-0"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Open PDF</span>
          <span className="sm:hidden">Open</span>
        </button>

        {activeTab && (
          <div className="hidden items-center gap-1.5 md:flex">
            <button
              type="button"
              onClick={onSavePdf}
              disabled={isExporting}
              className="flex h-8 items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 whitespace-nowrap shrink-0"
              title="Download PDF with embedded annotations"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isExporting ? 'Saving...' : 'Save PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onPrintPdf}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              title="Print document"
              aria-label="Print document"
            >
              <Printer className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onOpenInfo}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              title="Document properties"
              aria-label="Document properties"
            >
              <Info className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <PWAInstallButton />

        <button
          type="button"
          onClick={onToggleDark}
          className="hidden h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 md:flex dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          title={darkMode ? 'Switch to light interface' : 'Switch to dark interface'}
          aria-label="Toggle color theme"
        >
          {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

        {/* Mobile More Menu trigger */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-100 md:hidden dark:text-zinc-200 dark:hover:bg-zinc-800"
          aria-label="Document actions menu"
        >
          <MoreVertical className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Mobile More Menu Dropdown */}
      {mobileMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="absolute right-2.5 top-12 z-50 w-52 rounded-xl border border-zinc-200 bg-white py-1.5 shadow-xl md:hidden dark:border-zinc-800 dark:bg-[#16181D]">
            {activeTab && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSavePdf();
                  }}
                  disabled={isExporting}
                  className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Download className="h-4 w-4 text-red-600" />
                  <span>{isExporting ? 'Saving PDF...' : 'Save Annotated PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onPrintPdf();
                  }}
                  className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Printer className="h-4 w-4 text-zinc-500" />
                  <span>Print Document</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenInfo();
                  }}
                  className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Info className="h-4 w-4 text-zinc-500" />
                  <span>Document Properties</span>
                </button>
                <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onToggleDark();
              }}
              className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-500" />
              ) : (
                <Moon className="h-4 w-4 text-zinc-500" />
              )}
              <span>{darkMode ? 'Light Interface' : 'AMOLED Dark Interface'}</span>
            </button>
          </div>
        </>
      )}

      {/* Mobile Open Tabs Sheet */}
      {mobileTabsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] md:hidden"
          onClick={() => setMobileTabsOpen(false)}
        >
          <div
            className="absolute bottom-0 left-0 right-0 rounded-t-3xl border-t border-zinc-200 bg-white px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 shadow-2xl dark:border-zinc-800 dark:bg-[#121316]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold">Open PDFs</h3>
              <button
                type="button"
                onClick={() => {
                  setMobileTabsOpen(false);
                  onOpenFile();
                }}
                className="flex min-h-[38px] items-center gap-1 rounded-lg bg-red-600 px-3 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add PDF</span>
              </button>
            </div>
            <div className="max-h-64 space-y-1.5 overflow-y-auto">
              {tabs.map((tab) => {
                const isActive = tab.id === activeTabId;
                return (
                  <div
                    key={tab.id}
                    className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3 ${
                      isActive
                        ? 'border-red-600/40 bg-red-50/70 dark:border-red-500/40 dark:bg-red-950/30'
                        : 'border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTab(tab.id);
                        setMobileTabsOpen(false);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <FileText className="h-4 w-4 shrink-0 text-red-600" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {tab.name}
                        </p>
                        <p className="font-mono-tabular text-[11px] text-zinc-500">
                          Page {tab.currentPage} of {tab.numPages}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCloseTab(tab.id)}
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-400 hover:text-red-600"
                      aria-label={`Close ${tab.name}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
