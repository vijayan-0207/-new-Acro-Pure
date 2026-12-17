# AcroPure PDF Reader

A fast, ad-free PDF reader and annotator built with React, TypeScript, Tailwind CSS, `pdfjs-dist`, and `pdf-lib`. Designed for both desktop workstations and mobile phones (including Samsung Galaxy M21 AMOLED screens and PWA home-screen installation).

## Features

- **Zero Ads & Zero Paywalls:** No promotional banners, sign-in walls, or locked annotation buttons.
- **Native Rendering & Text Selection:** High-DPI PDF canvas rasterization paired with PDF.js `TextLayer` for accurate text selection and copying.
- **Full-Document Search:** Press `Ctrl+F` / `Cmd+F` (or tap Search on mobile) to jump across every match across all pages with case sensitivity.
- **Unlocked Annotation Suite:** Highlight text, draw freehand ink strokes, pin sticky comments, add typewriter text boxes, and erase or undo any change.
- **PDF Export & Print:** Embed annotations directly into a downloadable PDF binary via `pdf-lib`, or print cleanly.
- **Mobile & Galaxy M21 Ergonomics:** Thumb-friendly bottom navigation bar, slide-up reading & view sheets, adaptive `Fit Width` scaling, AMOLED dark interface, and `Paper` / `Sepia` / `Night` reading tones.
- **Installable PWA:** Offline-capable service worker, Web App Manifest, and Android/iOS home-screen installation support.

## Project Structure

```text
├── public/                     # PWA icons and SVG emblem
│   ├── apple-touch-icon.png
│   ├── icon.svg
│   ├── pwa-192x192.png
│   ├── pwa-512x512.png
│   └── pwa-maskable-512x512.png
├── src/
│   ├── components/
│   │   ├── DocumentInfoModal.tsx
│   │   ├── MobileBottomBar.tsx
│   │   ├── PWAInstallButton.tsx
│   │   ├── PdfPageView.tsx
│   │   ├── ReaderToolbar.tsx
│   │   ├── SearchBar.tsx
│   │   ├── SidebarPane.tsx
│   │   └── TopBar.tsx
│   ├── hooks/
│   │   └── usePWAInstall.ts
│   ├── types/
│   │   └── pdf.ts
│   ├── utils/
│   │   ├── pdfExport.ts
│   │   ├── pdfLoader.ts
│   │   ├── pdfWorker.ts
│   │   └── samplePdf.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run lint
```

## Android APK Build (Capacitor)

```bash
npm install --legacy-peer-deps
npm run build
npx cap sync
```

Open the `android/` folder in Android Studio, replace `ic_launcher` with `public/pwa-512x512.png` via **Image Asset Studio** if needed, and run **Build → Generate App Bundles or APKs → Generate APKs**.

