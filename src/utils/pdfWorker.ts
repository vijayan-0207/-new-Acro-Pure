import * as pdfjsLib from 'pdfjs-dist';

let initialized = false;

export function ensurePdfWorker(): typeof pdfjsLib {
  if (!initialized) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url,
    ).toString();
    initialized = true;
  }
  return pdfjsLib;
}
