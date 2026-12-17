import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { OutlineNode, PdfMetadataInfo } from '../types/pdf';
import { ensurePdfWorker } from './pdfWorker';

async function resolveOutlineDest(
  pdfDoc: PDFDocumentProxy,
  dest: unknown,
): Promise<number | null> {
  try {
    let explicitDest: unknown = dest;
    if (typeof dest === 'string') {
      explicitDest = await pdfDoc.getDestination(dest);
    }
    if (Array.isArray(explicitDest) && explicitDest.length > 0) {
      const ref = explicitDest[0];
      if (typeof ref === 'number') {
        return ref + 1;
      }
      if (ref && typeof ref === 'object') {
        const pageIndex = await pdfDoc.getPageIndex(ref as Parameters<PDFDocumentProxy['getPageIndex']>[0]);
        return pageIndex + 1;
      }
    }
  } catch {
    return null;
  }
  return null;
}

async function mapOutlineItems(
  pdfDoc: PDFDocumentProxy,
  rawItems: Awaited<ReturnType<PDFDocumentProxy['getOutline']>> | null,
): Promise<OutlineNode[]> {
  if (!rawItems || rawItems.length === 0) return [];
  const result: OutlineNode[] = [];
  for (const item of rawItems) {
    const pageNumber = await resolveOutlineDest(pdfDoc, item.dest);
    const children = item.items ? await mapOutlineItems(pdfDoc, item.items) : [];
    result.push({
      title: item.title || 'Untitled Section',
      pageNumber,
      items: children,
    });
  }
  return result;
}

export async function loadPdfDocumentFromBytes(
  bytes: Uint8Array,
  filename: string,
): Promise<{
  pdfDoc: PDFDocumentProxy;
  outline: OutlineNode[];
  metadata: PdfMetadataInfo;
}> {
  const pdfjs = ensurePdfWorker();
  // Clone bytes because PDF.js transfers TypedArray buffers to worker
  const copy = new Uint8Array(bytes);
  const loadingTask = pdfjs.getDocument({ data: copy });
  const pdfDoc = await loadingTask.promise;

  const [rawOutline, metaObj, firstPage] = await Promise.all([
    pdfDoc.getOutline().catch(() => null),
    pdfDoc.getMetadata().catch(() => ({ info: {}, metadata: null })),
    pdfDoc.getPage(1),
  ]);

  const outline = await mapOutlineItems(pdfDoc, rawOutline);
  const viewport = firstPage.getViewport({ scale: 1 });
  const widthIn = (viewport.width / 72).toFixed(2);
  const heightIn = (viewport.height / 72).toFixed(2);

  const info = (metaObj?.info ?? {}) as Record<string, unknown>;
  const str = (val: unknown, fallback = '—') =>
    typeof val === 'string' && val.trim() ? val.trim() : fallback;

  const metadata: PdfMetadataInfo = {
    title: str(info.Title, filename.replace(/\.pdf$/i, '')),
    author: str(info.Author),
    subject: str(info.Subject),
    creator: str(info.Creator),
    producer: str(info.Producer),
    pageCount: pdfDoc.numPages,
    fileSizeBytes: bytes.byteLength,
    pageSizeLabel: `${widthIn} × ${heightIn} in (${Math.round(viewport.width)} × ${Math.round(viewport.height)} pt)`,
  };

  return { pdfDoc, outline, metadata };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
