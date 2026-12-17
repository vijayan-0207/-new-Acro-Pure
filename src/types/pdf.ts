import type { PDFDocumentProxy } from 'pdfjs-dist';

export type ReaderTool =
  | 'select'
  | 'hand'
  | 'highlight'
  | 'ink'
  | 'note'
  | 'text'
  | 'eraser';

export type ViewMode = 'continuous' | 'single';

export type PaperTone = 'original' | 'sepia' | 'night';

export type SidebarTab = 'pages' | 'outline' | 'notes';

export type ZoomPreset = 'fit-width' | 'fit-page' | number;

export interface HighlightAnnotation {
  id: string;
  type: 'highlight';
  pageNumber: number; // 1-based
  // Normalized coordinates [0..1] relative to unrotated page dimensions
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  createdAt: number;
}

export interface InkPoint {
  x: number; // normalized [0..1]
  y: number; // normalized [0..1]
}

export interface InkAnnotation {
  id: string;
  type: 'ink';
  pageNumber: number;
  points: InkPoint[];
  color: string;
  strokeWidth: number; // normalized width (e.g. 0.0035)
  createdAt: number;
}

export interface NoteAnnotation {
  id: string;
  type: 'note';
  pageNumber: number;
  x: number; // normalized [0..1]
  y: number; // normalized [0..1]
  color: string;
  content: string;
  createdAt: number;
}

export interface TextAnnotation {
  id: string;
  type: 'text';
  pageNumber: number;
  x: number; // normalized [0..1]
  y: number; // normalized [0..1]
  color: string;
  fontSize: number; // PDF points (e.g. 14)
  content: string;
  createdAt: number;
}

export type PdfAnnotation =
  | HighlightAnnotation
  | InkAnnotation
  | NoteAnnotation
  | TextAnnotation;

export interface OutlineNode {
  title: string;
  pageNumber: number | null;
  items: OutlineNode[];
}

export interface SearchMatch {
  id: string;
  pageNumber: number;
  itemIndex: number;
  // Normalized bounding box [0..1] on unrotated page
  x: number;
  y: number;
  width: number;
  height: number;
  snippet: string;
}

export interface PdfMetadataInfo {
  title: string;
  author: string;
  subject: string;
  creator: string;
  producer: string;
  pageCount: number;
  fileSizeBytes: number;
  pageSizeLabel: string;
}

export interface OpenDocumentTab {
  id: string;
  name: string;
  bytes: Uint8Array;
  pdfDoc: PDFDocumentProxy;
  numPages: number;
  currentPage: number;
  zoom: number;
  zoomMode: 'custom' | 'fit-width' | 'fit-page';
  rotation: number; // 0 | 90 | 180 | 270
  annotations: PdfAnnotation[];
  dirty: boolean;
  outline: OutlineNode[];
  metadata: PdfMetadataInfo;
}
