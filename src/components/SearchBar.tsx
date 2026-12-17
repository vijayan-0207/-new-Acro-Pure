import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface SearchBarProps {
  query: string;
  caseSensitive: boolean;
  matchCount: number;
  activeMatchIndex: number;
  isSearching: boolean;
  onQueryChange: (q: string) => void;
  onToggleCaseSensitive: () => void;
  onNextMatch: () => void;
  onPrevMatch: () => void;
  onClose: () => void;
}

export function SearchBar({
  query,
  caseSensitive,
  matchCount,
  activeMatchIndex,
  isSearching,
  onQueryChange,
  onToggleCaseSensitive,
  onNextMatch,
  onPrevMatch,
  onClose,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  return (
    <div className="no-print absolute left-3 right-3 top-2.5 z-30 flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg sm:left-auto sm:right-6 sm:top-3 sm:rounded-lg dark:border-zinc-700 dark:bg-[#1E2025]">
      <div className="relative flex min-w-0 flex-1 items-center sm:flex-initial">
        <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (e.shiftKey) onPrevMatch();
              else onNextMatch();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              onClose();
            }
          }}
          placeholder="Find in document..."
          className="h-9 w-full rounded-md border border-zinc-200 bg-zinc-50 pl-8 pr-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-red-500 focus:bg-white focus:outline-none sm:h-8 sm:w-52 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-950"
        />
      </div>

      <span className="font-mono-tabular min-w-[64px] text-center text-[11px] text-zinc-500 dark:text-zinc-400">
        {isSearching
          ? 'Scanning...'
          : !query.trim()
            ? '—'
            : matchCount === 0
              ? '0 of 0'
              : `${activeMatchIndex + 1} of ${matchCount}`}
      </span>

      <button
        type="button"
        onClick={onToggleCaseSensitive}
        className={`flex h-7 items-center rounded px-2 text-[11px] font-semibold transition-colors ${
          caseSensitive
            ? 'bg-red-600 text-white'
            : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
        }`}
        title="Match case"
      >
        Aa
      </button>

      <button
        type="button"
        onClick={onPrevMatch}
        disabled={matchCount === 0}
        className="flex h-7 w-7 items-center justify-center rounded text-zinc-600 transition-colors hover:bg-zinc-100 disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-zinc-800"
        title="Previous match (Shift+Enter)"
        aria-label="Previous match"
      >
        <ChevronUp className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onNextMatch}
        disabled={matchCount === 0}
        className="flex h-7 w-7 items-center justify-center rounded text-zinc-600 transition-colors hover:bg-zinc-100 disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-zinc-800"
        title="Next match (Enter)"
        aria-label="Next match"
      >
        <ChevronDown className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onClose}
        className="flex h-7 w-7 items-center justify-center rounded text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        title="Close search (Esc)"
        aria-label="Close search"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
