import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRef,
  PDFString,
  StandardFonts,
  rgb,
} from 'pdf-lib';

interface BookmarkEntry {
  title: string;
  pageIndex: number;
}

function attachOutlines(pdfDoc: PDFDocument, entries: BookmarkEntry[]): void {
  if (entries.length === 0) return;

  const context = pdfDoc.context;
  const pages = pdfDoc.getPages();
  const outlineRef = context.nextRef();
  const itemRefs: PDFRef[] = entries.map(() => context.nextRef());

  entries.forEach((entry, index) => {
    const page = pages[entry.pageIndex] ?? pages[0];
    const destArray = PDFArray.withContext(context);
    destArray.push(page.ref);
    destArray.push(PDFName.of('Fit'));

    const itemDict = PDFDict.withContext(context);
    itemDict.set(PDFName.of('Title'), PDFString.of(entry.title));
    itemDict.set(PDFName.of('Parent'), outlineRef);
    itemDict.set(PDFName.of('Dest'), destArray);

    if (index > 0) {
      itemDict.set(PDFName.of('Prev'), itemRefs[index - 1]);
    }
    if (index < entries.length - 1) {
      itemDict.set(PDFName.of('Next'), itemRefs[index + 1]);
    }

    context.assign(itemRefs[index], itemDict);
  });

  const outlineDict = PDFDict.withContext(context);
  outlineDict.set(PDFName.of('Type'), PDFName.of('Outlines'));
  outlineDict.set(PDFName.of('First'), itemRefs[0]);
  outlineDict.set(PDFName.of('Last'), itemRefs[itemRefs.length - 1]);
  outlineDict.set(PDFName.of('Count'), PDFNumber.of(entries.length));

  context.assign(outlineRef, outlineDict);
  pdfDoc.catalog.set(PDFName.of('Outlines'), outlineRef);
}

export async function createUserGuideSamplePdf(): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle('AcroPure PDF Reader — Field Manual & Reference');
  pdfDoc.setAuthor('AcroPure Document Systems');
  pdfDoc.setSubject('Ad-free desktop PDF reading, search, and annotation specification');
  pdfDoc.setCreator('AcroPure Built-in Sample Generator');
  pdfDoc.setProducer('pdf-lib');

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  const ink = rgb(0.11, 0.13, 0.17);
  const muted = rgb(0.39, 0.43, 0.49);
  const crimson = rgb(0.84, 0.14, 0.16);
  const hairline = rgb(0.86, 0.88, 0.91);
  const surface = rgb(0.96, 0.97, 0.98);

  const pageWidth = 612;
  const pageHeight = 792;

  const drawHeaderFooter = (pageIndex: number, total: number, sectionLabel: string) => {
    const page = pdfDoc.getPage(pageIndex);
    page.drawLine({
      start: { x: 54, y: pageHeight - 48 },
      end: { x: pageWidth - 54, y: pageHeight - 48 },
      thickness: 0.75,
      color: hairline,
    });
    page.drawText('ACROPURE REFERENCE MANUAL', {
      x: 54,
      y: pageHeight - 38,
      size: 8.5,
      font: fontBold,
      color: crimson,
    });
    page.drawText(sectionLabel, {
      x: 240,
      y: pageHeight - 38,
      size: 8.5,
      font: fontRegular,
      color: muted,
    });
    page.drawLine({
      start: { x: 54, y: 48 },
      end: { x: pageWidth - 54, y: 48 },
      thickness: 0.75,
      color: hairline,
    });
    page.drawText('Zero-Ad PDF Workspace · Local Browser Processing', {
      x: 54,
      y: 34,
      size: 8.5,
      font: fontRegular,
      color: muted,
    });
    page.drawText(`Page ${pageIndex + 1} of ${total}`, {
      x: pageWidth - 110,
      y: 34,
      size: 8.5,
      font: fontMono,
      color: muted,
    });
  };

  // Page 1: Cover & Executive Overview
  const p1 = pdfDoc.addPage([pageWidth, pageHeight]);
  p1.drawRectangle({ x: 54, y: 690, width: 38, height: 5, color: crimson });
  p1.drawText('AcroPure PDF Reader', {
    x: 54,
    y: 650,
    size: 28,
    font: fontBold,
    color: ink,
  });
  p1.drawText('Clean, Fast Document Reading & Markup Without Ads or Paywalls', {
    x: 54,
    y: 622,
    size: 13,
    font: fontRegular,
    color: muted,
  });

  p1.drawRectangle({
    x: 54,
    y: 500,
    width: pageWidth - 108,
    height: 92,
    color: surface,
    borderColor: hairline,
    borderWidth: 1,
  });
  p1.drawText('1. Design Principles', {
    x: 70,
    y: 568,
    size: 12,
    font: fontBold,
    color: ink,
  });
  const introLines = [
    'Modern PDF viewers have become cluttered with promotional banners, locked toolbar',
    'buttons, and constant subscription reminders. AcroPure restores the calm focus',
    'of classic desktop document software: every reading and annotation tool works locally',
    'in your browser with zero ads, zero tracking, and zero external uploads.',
  ];
  introLines.forEach((line, i) => {
    p1.drawText(line, {
      x: 70,
      y: 546 - i * 15,
      size: 10.5,
      font: fontRegular,
      color: ink,
    });
  });

  p1.drawText('Core Capabilities Included', {
    x: 54,
    y: 462,
    size: 14,
    font: fontBold,
    color: ink,
  });

  const features = [
    ['High-DPI Vector Rendering', 'Crisp page rasterization scaled to your exact Retina / HiDPI display.'],
    ['Native Text Selection', 'Select, copy, and search text across complex multi-column layouts.'],
    ['Full-Document Search', 'Press Ctrl+F / Cmd+F to jump through every match across all pages.'],
    ['Unlocked Markup Suite', 'Highlight passages, sketch ink notes, pin sticky comments, and type text.'],
    ['Direct PDF Export', 'Bake your annotations directly into a standard downloadable PDF binary.'],
    ['Multi-Tab Workspace', 'Keep multiple contracts, papers, or manuals open side by side in tabs.'],
  ];

  features.forEach(([title, desc], idx) => {
    const y = 432 - idx * 46;
    p1.drawCircle({ x: 61, y: y + 3, size: 2.5, color: crimson });
    p1.drawText(title, { x: 74, y, size: 11, font: fontBold, color: ink });
    p1.drawText(desc, { x: 74, y: y - 16, size: 10, font: fontRegular, color: muted });
  });

  // Page 2: Reading Modes & Navigation
  const p2 = pdfDoc.addPage([pageWidth, pageHeight]);
  p2.drawText('2. Navigation, Zoom & Paper Comfort Modes', {
    x: 54,
    y: 700,
    size: 18,
    font: fontBold,
    color: ink,
  });
  const p2Body = [
    'Use the top reader toolbar or keyboard shortcuts to move effortlessly through large',
    'specifications, academic papers, or legal packets. Switch between Continuous Scroll',
    'for effortless vertical skimming and Single Page mode for presentation focus.',
    '',
    'Adaptive Paper Tones:',
    'Reading bright white pages late at night causes eye fatigue. Open the Paper Tone menu',
    'in the toolbar to switch any PDF between Original White, Warm Sepia, or Night Invert',
    'while keeping the workspace chrome consistent and legible.',
  ];
  p2Body.forEach((line, i) => {
    const isHeading = line === 'Adaptive Paper Tones:';
    p2.drawText(line, {
      x: 54,
      y: 668 - i * 18,
      size: isHeading ? 12 : 10.5,
      font: isHeading ? fontBold : fontRegular,
      color: isHeading ? crimson : ink,
    });
  });

  // Keyboard shortcuts table on page 2
  p2.drawText('Keyboard Shortcuts Reference', {
    x: 54,
    y: 488,
    size: 13,
    font: fontBold,
    color: ink,
  });
  const shortcuts = [
    ['Ctrl + F / Cmd + F', 'Open live full-document search bar'],
    ['Enter / Shift + Enter', 'Jump to next or previous search match'],
    ['Arrow Left / Right', 'Navigate to previous or next page (Single mode)'],
    ['+ / - Keys', 'Zoom in or zoom out by 15% increments'],
    ['Escape', 'Return to Select Text mode or close search'],
  ];
  shortcuts.forEach(([key, action], idx) => {
    const rowY = 456 - idx * 32;
    p2.drawRectangle({
      x: 54,
      y: rowY - 8,
      width: pageWidth - 108,
      height: 26,
      color: idx % 2 === 0 ? surface : rgb(1, 1, 1),
      borderColor: hairline,
      borderWidth: 0.5,
    });
    p2.drawText(key, { x: 66, y: rowY, size: 10, font: fontMono, color: crimson });
    p2.drawText(action, { x: 240, y: rowY, size: 10, font: fontRegular, color: ink });
  });

  // Page 3: Annotation & Markup Guide
  const p3 = pdfDoc.addPage([pageWidth, pageHeight]);
  p3.drawText('3. Annotation & PDF Export Workflow', {
    x: 54,
    y: 700,
    size: 18,
    font: fontBold,
    color: ink,
  });
  const p3Body = [
    'Every markup tool in AcroPure is immediately available with no account sign-in required.',
    'Try selecting the Highlight tool in the toolbar above and dragging across this paragraph',
    'to test translucent highlighting in yellow, mint, sky, or coral.',
    '',
    'Available Markup Tools:',
    '  1. Highlight — Drag a soft translucent highlight bar over key sentences.',
    '  2. Draw Ink — Sketch freehand signatures, arrows, or diagrams directly on pages.',
    '  3. Sticky Note — Pin collapsible review notes anywhere and manage them in the Notes tab.',
    '  4. Add Text — Place crisp typewriter text callouts directly onto forms or sheets.',
    '  5. Eraser & Undo — Click any annotation with Eraser or hit Undo to step back.',
    '',
    'When you finish reviewing, click Save PDF in the top bar. AcroPure compiles every',
    'highlight, stroke, text box, and sticky comment straight into a fresh PDF file.',
  ];
  p3Body.forEach((line, i) => {
    const isHeading = line === 'Available Markup Tools:';
    p3.drawText(line, {
      x: 54,
      y: 664 - i * 19,
      size: isHeading ? 12 : 10.5,
      font: isHeading ? fontBold : fontRegular,
      color: isHeading ? crimson : ink,
    });
  });

  // Page 4: Sample Technical Diagram & Privacy
  const p4 = pdfDoc.addPage([pageWidth, pageHeight]);
  p4.drawText('4. Local-First Privacy Architecture', {
    x: 54,
    y: 700,
    size: 18,
    font: fontBold,
    color: ink,
  });
  p4.drawText(
    'Your PDFs never leave your device. Parsing, text indexing, and export run locally.',
    { x: 54, y: 672, size: 10.5, font: fontRegular, color: muted },
  );

  // Draw clean vector block diagram
  const boxes = [
    { x: 64, label: 'Local PDF File', sub: 'Drag & Drop / Disk' },
    { x: 234, label: 'PDF.js Worker', sub: 'Canvas + TextLayer' },
    { x: 404, label: 'PDF-Lib Compiler', sub: 'Annotated Download' },
  ];
  boxes.forEach((box, i) => {
    p4.drawRectangle({
      x: box.x,
      y: 540,
      width: 142,
      height: 76,
      color: surface,
      borderColor: i === 1 ? crimson : hairline,
      borderWidth: i === 1 ? 1.5 : 1,
    });
    p4.drawText(box.label, { x: box.x + 14, y: 584, size: 10.5, font: fontBold, color: ink });
    p4.drawText(box.sub, { x: box.x + 14, y: 564, size: 9, font: fontRegular, color: muted });
    if (i < 2) {
      p4.drawLine({
        start: { x: box.x + 144, y: 578 },
        end: { x: box.x + 168, y: 578 },
        thickness: 1.5,
        color: crimson,
      });
    }
  });

  const totalPages = pdfDoc.getPageCount();
  const labels = [
    'Overview & Capabilities',
    'Navigation & Shortcuts',
    'Annotation & Export',
    'Local-First Architecture',
  ];
  for (let i = 0; i < totalPages; i++) {
    drawHeaderFooter(i, totalPages, labels[i]);
  }

  attachOutlines(pdfDoc, [
    { title: '1. AcroPure Overview', pageIndex: 0 },
    { title: '2. Navigation & Paper Modes', pageIndex: 1 },
    { title: '3. Annotation & Export Suite', pageIndex: 2 },
    { title: '4. Local Privacy Architecture', pageIndex: 3 },
  ]);

  return pdfDoc.save();
}

export async function createArchitectureBriefSamplePdf(): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle('2026 Structural Engineering Brief — Harbor Pier 4');
  pdfDoc.setAuthor('Meridian Civil Associates');
  pdfDoc.setSubject('Marine concrete durability and load inspection summary');
  pdfDoc.setCreator('AcroPure Built-in Sample Generator');
  pdfDoc.setProducer('pdf-lib');

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  const ink = rgb(0.1, 0.13, 0.18);
  const muted = rgb(0.42, 0.46, 0.52);
  const navy = rgb(0.12, 0.25, 0.45);
  const hairline = rgb(0.84, 0.87, 0.9);
  const tint = rgb(0.95, 0.97, 0.99);

  // Page 1
  const p1 = pdfDoc.addPage([612, 792]);
  p1.drawText('STRUCTURAL INSPECTION BRIEF', {
    x: 54,
    y: 726,
    size: 9,
    font: fontBold,
    color: navy,
  });
  p1.drawText('Harbor Pier 4 — Deck Load & Marine Reinforcement', {
    x: 54,
    y: 696,
    size: 20,
    font: fontBold,
    color: ink,
  });
  p1.drawText('Prepared by Meridian Civil Associates · Inspection Cycle Q4 2026', {
    x: 54,
    y: 672,
    size: 10.5,
    font: fontRegular,
    color: muted,
  });
  p1.drawLine({
    start: { x: 54, y: 654 },
    end: { x: 558, y: 654 },
    thickness: 1,
    color: hairline,
  });

  const summary = [
    'Executive Summary: Annual ultrasonic and core-sample testing across Pier 4 confirms',
    'that epoxy-coated rebar segments installed in Bay 1 through Bay 6 remain well within',
    'allowable chloride penetration thresholds. Minor spalling was observed along Expansion',
    'Joint C and is scheduled for polymer mortar patching during the January low-tide window.',
  ];
  summary.forEach((line, i) => {
    p1.drawText(line, { x: 54, y: 624 - i * 17, size: 10.5, font: fontRegular, color: ink });
  });

  p1.drawText('Measured Deck Bay Metrics', {
    x: 54,
    y: 528,
    size: 13,
    font: fontBold,
    color: ink,
  });

  const rows = [
    ['Bay Segment', 'Peak Load (kN/m2)', 'Chloride %', 'Condition'],
    ['Bay 01 — North Apron', '42.8', '0.018%', 'Nominal'],
    ['Bay 02 — Crane Track', '68.4', '0.021%', 'Nominal'],
    ['Bay 03 — Expansion Joint C', '51.2', '0.039%', 'Monitor / Patch'],
    ['Bay 04 — South Berth', '44.0', '0.019%', 'Nominal'],
  ];
  rows.forEach((cols, rIdx) => {
    const y = 496 - rIdx * 28;
    p1.drawRectangle({
      x: 54,
      y: y - 7,
      width: 504,
      height: 24,
      color: rIdx === 0 ? navy : rIdx % 2 === 1 ? tint : rgb(1, 1, 1),
      borderColor: hairline,
      borderWidth: 0.5,
    });
    const xs = [64, 240, 365, 455];
    cols.forEach((val, cIdx) => {
      p1.drawText(val, {
        x: xs[cIdx],
        y,
        size: 9.5,
        font: rIdx === 0 ? fontBold : cIdx > 0 && cIdx < 3 ? fontMono : fontRegular,
        color: rIdx === 0 ? rgb(1, 1, 1) : ink,
      });
    });
  });

  // Page 2
  const p2 = pdfDoc.addPage([612, 792]);
  p2.drawText('Remediation Schedule & Material Specifications', {
    x: 54,
    y: 710,
    size: 16,
    font: fontBold,
    color: ink,
  });
  const p2Lines = [
    '1. Surface Preparation: Hydro-demolition to 25mm depth around Expansion Joint C.',
    '2. Bonding Coat: Apply two-component zinc-rich epoxy primer to exposed reinforcement.',
    '3. Patch Pour: Silica-fume modified marine repair mortar, minimum 48 MPa @ 28 days.',
    '4. QA Sign-off: Core pull-off test >= 1.5 MPa prior to reopening crane track.',
  ];
  p2Lines.forEach((line, i) => {
    p2.drawText(line, { x: 54, y: 672 - i * 22, size: 10.5, font: fontRegular, color: ink });
  });

  p2.drawText('Page 2 of 2', { x: 500, y: 36, size: 8.5, font: fontMono, color: muted });
  p1.drawText('Page 1 of 2', { x: 500, y: 36, size: 8.5, font: fontMono, color: muted });

  attachOutlines(pdfDoc, [
    { title: 'Executive Summary & Bay Metrics', pageIndex: 0 },
    { title: 'Remediation Schedule', pageIndex: 1 },
  ]);

  return pdfDoc.save();
}
