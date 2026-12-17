import { X } from 'lucide-react';
import type { PdfMetadataInfo } from '../types/pdf';
import { formatBytes } from '../utils/pdfLoader';

interface DocumentInfoModalProps {
  filename: string;
  metadata: PdfMetadataInfo;
  onClose: () => void;
}

export function DocumentInfoModal({
  filename,
  metadata,
  onClose,
}: DocumentInfoModalProps) {
  const rows = [
    ['File Name', filename],
    ['Document Title', metadata.title],
    ['Author', metadata.author],
    ['Subject', metadata.subject],
    ['Creator Application', metadata.creator],
    ['PDF Producer', metadata.producer],
    ['Page Count', String(metadata.pageCount)],
    ['Page Size', metadata.pageSizeLabel],
    ['File Size', formatBytes(metadata.fileSizeBytes)],
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-[#1A1C21]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
          <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Document Properties
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            aria-label="Close properties"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <dl className="divide-y divide-zinc-100 px-5 py-2 text-xs dark:divide-zinc-800/70">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-start justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-zinc-500 dark:text-zinc-400">{label}</dt>
              <dd className="font-mono-tabular text-right font-medium text-zinc-900 break-all dark:text-zinc-100">
                {value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="flex justify-end border-t border-zinc-200 px-5 py-3 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-zinc-900 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
