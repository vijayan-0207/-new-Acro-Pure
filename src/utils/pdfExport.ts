import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { PdfAnnotation } from '../types/pdf';

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return rgb(0.95, 0.78, 0.15);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return rgb(r, g, b);
}

export async function exportAnnotatedPdf(
  originalBytes: Uint8Array,
  annotations: PdfAnnotation[],
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(originalBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();

  for (const ann of annotations) {
    const page = pages[ann.pageNumber - 1];
    if (!page) continue;

    const { width: pageW, height: pageH } = page.getSize();

    if (ann.type === 'highlight') {
      const pdfX = ann.x * pageW;
      const pdfW = ann.width * pageW;
      const pdfH = ann.height * pageH;
      const pdfY = pageH - (ann.y + ann.height) * pageH;
      page.drawRectangle({
        x: pdfX,
        y: pdfY,
        width: pdfW,
        height: pdfH,
        color: hexToRgb(ann.color),
        opacity: 0.35,
      });
    } else if (ann.type === 'ink') {
      const strokeColor = hexToRgb(ann.color);
      const thickness = Math.max(1, ann.strokeWidth * pageW);
      for (let i = 1; i < ann.points.length; i++) {
        const prev = ann.points[i - 1];
        const curr = ann.points[i];
        page.drawLine({
          start: { x: prev.x * pageW, y: (1 - prev.y) * pageH },
          end: { x: curr.x * pageW, y: (1 - curr.y) * pageH },
          thickness,
          color: strokeColor,
          opacity: 0.9,
        });
      }
    } else if (ann.type === 'text') {
      const textX = ann.x * pageW;
      const textY = (1 - ann.y) * pageH - ann.fontSize;
      page.drawText(ann.content, {
        x: textX,
        y: textY,
        size: ann.fontSize,
        font,
        color: hexToRgb(ann.color),
      });
    } else if (ann.type === 'note') {
      const pinX = ann.x * pageW;
      const pinY = (1 - ann.y) * pageH;
      const noteColor = hexToRgb(ann.color);

      // Draw sticky note badge
      page.drawRectangle({
        x: pinX - 8,
        y: pinY - 8,
        width: 16,
        height: 16,
        color: noteColor,
        borderColor: rgb(0.2, 0.2, 0.2),
        borderWidth: 0.75,
      });

      // Draw compact note callout beside the marker if content exists
      if (ann.content.trim()) {
        const lines = ann.content.trim().split('\n').slice(0, 4);
        const boxW = Math.min(200, Math.max(110, Math.max(...lines.map((l) => l.length)) * 5.2 + 16));
        const boxH = lines.length * 12 + 14;
        const boxX = Math.min(pageW - boxW - 12, pinX + 12);
        const boxY = Math.max(12, pinY - boxH + 8);

        page.drawRectangle({
          x: boxX,
          y: boxY,
          width: boxW,
          height: boxH,
          color: rgb(1, 0.98, 0.85),
          borderColor: noteColor,
          borderWidth: 1,
          opacity: 0.96,
        });
        lines.forEach((line, idx) => {
          page.drawText(line.slice(0, 40), {
            x: boxX + 8,
            y: boxY + boxH - 15 - idx * 12,
            size: 8.5,
            font: idx === 0 ? fontBold : font,
            color: rgb(0.12, 0.12, 0.14),
          });
        });
      }
    }
  }

  return pdfDoc.save();
}

export function downloadBytesAsPdf(bytes: Uint8Array, filename: string): void {
  const copy = new Uint8Array(bytes);
  const blob = new Blob([copy], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
