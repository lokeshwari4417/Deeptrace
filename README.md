# DeepTrace – Digital Image Forensics & Authenticity Analysis

## 1. Project Overview
DeepTrace is a 100% browser-based digital image forensics application built with React, Vite, HTML5 Canvas, Web Workers, and the Web Crypto API. It enables users to examine digital images locally on their device and inspect technical manipulation indicators—without uploading files to any external server, database, or paid API.

## 2. Problem Statement
Digital images are frequently edited, recompressed, stripped of metadata, or duplicated across the web. Many existing forensic tools require server uploads, paid subscriptions, or complex desktop installations, raising privacy concerns for sensitive images.

## 3. Objectives
- Provide a unified, responsive, light-theme forensic analysis dashboard that runs entirely in the browser.
- Implement real, transparent, deterministic image-processing algorithms using HTML5 Canvas and Web Workers.
- Maintain strict user privacy by keeping all image bytes and pixel buffers on the user's device.
- Generate verifiable PDF and JSON forensic reports strictly from actual computed session data.

## 4. Key Features
- **100% Local Processing**: No backend server, no database, no login, and no external image uploads.
- **Unified Image Workspace**: Upload an image once (with magic-byte signature validation) and access all modules seamlessly.
- **Real-Time Session Analytics**: Tracks actual images loaded, modules executed, comparisons run, reports exported, and duplicate groups found.
- **Responsive Light-Theme UI**: Collapsible sidebar, mobile drawer navigation, interactive charts, and print-friendly reports.

## 5. Technology Stack
- **Frontend**: React 19, Vite 8, React Router 7, Tailwind CSS 4, Lucide Icons
- **Image Processing**: HTML5 Canvas 2D API, Web Workers (`copyMoveWorker.js`)
- **Cryptography**: Browser Web Crypto API (`crypto.subtle.digest('SHA-256', ...)`)
- **Metadata Parsing**: `exifr` (EXIF, XMP, IPTC, ICC, GPS)
- **Visualization & Export**: `chart.js`, `react-chartjs-2`, `jspdf`
- **Testing**: Vitest + jsdom

## 6. Application Architecture
```text
src/
├── components/
│   ├── common/          # ModuleHeader, PrivacyBanner, ErrorAlert, EmptyState, ErrorBoundary, NotificationStack
│   ├── layout/          # AppLayout, Sidebar, TopNav
│   └── upload/          # Reusable drag-and-drop ImageUpload with magic-byte validation
├── config/
│   └── navigation.js    # Route & sidebar definitions
├── context/
│   └── ForensicContext.jsx # Unified active image state, session results, metrics, and Object URL cleanup
├── pages/               # 13 functional pages (Dashboard, Workspace, 10 Modules, About)
├── services/            # Pure browser-side image-processing & forensic algorithms
├── workers/             # Web Worker for non-blocking Copy-Move block matching
├── utils/               # Formatters, download helpers, and file-signature/decoding validation
└── tests/               # Vitest unit & algorithm test suite
```

## 7. Explanation of All 10 Forensic Modules
1. **Image Metadata Analyzer**: Extracts file properties (name, extension, MIME, size, dimensions, aspect ratio, pixel count, color mode) and embedded EXIF/XMP/IPTC/GPS tags via `exifr`. Includes a privacy warning gate before revealing GPS coordinates and exports JSON metadata.
2. **Error Level Analysis (ELA)**: Re-encodes the image as a JPEG at a user-selected quality (10–100%), decodes it, and visualizes amplified per-pixel RGB differences (`|original - recompressed| × amplification`).
3. **RGB Histogram Analyzer**: Computes 256-bin distributions for Red, Green, Blue, and ITU-R BT.601 Luminance, along with mean, median, standard deviation, min/max, and shadow/highlight clipping percentages.
4. **Image Comparison**: Compares two images (resizing Image B to Image A's dimensions via bilinear interpolation when dimensions differ) and computes MAE, RMSE, PSNR, 8×8 block SSIM, differing pixel percentage, a pixel difference map, and an interactive opacity overlay.
5. **SHA-256 Hash Verification**: Computes the cryptographic SHA-256 digest of the raw file bytes via `crypto.subtle.digest` and compares hashes against another file or pasted digest.
6. **Noise Analysis**: Converts the image to grayscale and computes local 3×3 median or mean filter residuals (`|gray - smoothed|`) with adjustable amplification and residual statistics.
7. **Copy-Move Detection**: Runs inside a Web Worker to extract overlapping textured grayscale blocks, compute normalized quadrant/gradient features, sort lexicographically, filter spatial neighbors, and cluster candidate duplicated regions.
8. **Image Inspector**: Interactive Canvas viewer with zoom, pan, fit-to-screen, 100% view, accurate mouse `(x, y)` + RGB/HEX/Grayscale readout, R/G/B channel isolation, and rectangular crop export.
9. **Duplicate Image Finder**: Accepts multiple images and separates **exact byte duplicates** (SHA-256 grouping) from **visually similar images** (64-bit 2D-DCT perceptual hash / pHash Hamming similarity).
10. **Forensic Report Generator**: Compiles selected session results, visualizations, SHA-256 digest, and investigator observations into downloadable PDF (`jsPDF`), JSON, or print-ready reports.

## 8. Image-Processing Techniques Used
- **Magic-Byte Signature Verification**: Inspects leading binary headers (`FF D8 FF`, `89 50 4E 47`, `RIFF...WEBP`, `BM`) before decoding.
- **JPEG Recompression Residuals (ELA)**: Measures single-pass JPEG quantization error across spatial regions.
- **2D-DCT Perceptual Hashing (pHash)**: Resamples to 32×32 grayscale, computes top-left 8×8 DCT-II coefficients, and thresholds against the AC median to form a 64-bit fingerprint.
- **Structural Similarity (SSIM)**: Evaluates 8×8 luminance windows using Wang et al. stability constants ($C_1, C_2$).
- **Lexicographical Block Matching**: Sorts normalized block feature vectors to identify candidate copy-move shifts in $O(N \log N)$ time without freezing the UI.

## 9. Installation & Local Development
```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Run forensic algorithm tests
npm test

# Run linter
npm run lint
```

## 10. Production Build
```bash
npm run build
```
The production bundle is output to `dist/`.

## 11. Vercel Deployment Instructions
DeepTrace is configured for zero-backend static deployment on Vercel's free plan:
1. Push this repository to GitHub.
2. Import the repository in the Vercel dashboard.
3. Keep the default **Vite** framework preset (`Build Command: npm run build`, `Output Directory: dist`).
4. `vercel.json` is included to route all client-side React Router paths to `/index.html`.
5. Click **Deploy**.

## 12. Privacy and Security
> "Your images are processed locally in your browser. DeepTrace does not upload your images to an external server."

- No image files or pixel buffers are transmitted over the network.
- No image data is stored in `localStorage`.
- Temporary `ObjectURL` handles are revoked when images are replaced or removed.

## 13. Limitations
- Large images are automatically downscaled for computationally intensive operations (e.g., max 512px for Copy-Move, 1400–2000px for pixel comparisons/histograms) to prevent browser memory exhaustion.
- Translation-based Copy-Move block matching does not detect rotated or scaled clones.
- ELA on non-JPEG inputs (PNG/WEBP/BMP) measures a single baseline JPEG encoding pass rather than prior JPEG re-saving history.

## 14. Future Enhancements
- Support for rotation-invariant keypoint matching (e.g., ORB/FAST) in WebAssembly.
- JPEG quantization table extraction directly from raw `DQT` markers.

## 15. Disclaimer
Forensic indicators produced by DeepTrace (ELA, noise residuals, histograms, metadata, perceptual hashes, and copy-move candidate regions) are technical measurements, **not** definitive proof of manipulation or authenticity. Results require qualified expert interpretation alongside contextual and chain-of-custody evidence.
