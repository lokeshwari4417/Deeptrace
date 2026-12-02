import { describe, expect, it } from 'vitest';
import { detectImageSignature, validateAndLoadImage } from '../utils/imageLoader';
import { compareSha256Hashes, computeSha256FromBuffer } from '../services/hashService';
import { calculateHistogramFromPixels } from '../services/histogramService';
import { computeComparisonMetrics } from '../services/comparisonService';
import { computeNoiseResidual } from '../services/noiseService';
import { detectCopyMoveInGrayscale } from '../workers/copyMoveWorker';
import { computePHashFrom32x32, hammingDistance } from '../services/duplicateService';
import { getPixelDetails, rgbToHex } from '../services/inspectorService';
import { buildForensicReportPayload } from '../services/reportService';
import { analyzeImageMetadata } from '../services/metadataService';

describe('DeepTrace Forensic Algorithms & Validation', () => {
  it('validates JPEG, PNG, WEBP, and BMP magic bytes and rejects invalid/empty files', async () => {
    const jpegHeader = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const webpHeader = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    const bmpHeader = new Uint8Array([0x42, 0x4d, 0x46, 0x00, 0x00, 0x00]);
    const fakeJpg = new File(['not an image'], 'fake.jpg', { type: 'image/jpeg' });
    const emptyFile = new File([], 'empty.png', { type: 'image/png' });

    expect(await detectImageSignature(new File([jpegHeader], 'a.jpg'))).toEqual({
      format: 'JPEG',
      mime: 'image/jpeg',
    });
    expect(await detectImageSignature(new File([pngHeader], 'b.png'))).toEqual({
      format: 'PNG',
      mime: 'image/png',
    });
    expect(await detectImageSignature(new File([webpHeader], 'c.webp'))).toEqual({
      format: 'WEBP',
      mime: 'image/webp',
    });
    expect(await detectImageSignature(new File([bmpHeader], 'd.bmp'))).toEqual({
      format: 'BMP',
      mime: 'image/bmp',
    });
    expect(await detectImageSignature(fakeJpg)).toBeNull();
    await expect(validateAndLoadImage(emptyFile)).rejects.toThrow(/empty/i);
    await expect(validateAndLoadImage(fakeJpg)).rejects.toThrow(/Unsupported or invalid/i);
  });

  it('extracts PNG IHDR color mode and gracefully handles missing EXIF metadata', async () => {
    // Minimal PNG header + IHDR chunk (width=10, height=10, bitDepth=8, colorType=6 RGBA)
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
      0x00, 0x00, 0x00, 0x0a, 0x00, 0x00, 0x00, 0x0a,
      0x08, 0x06, 0x00, 0x00, 0x00,
    ]);
    const file = new File([pngBytes], 'no_exif_sample.png', { type: 'image/png' });
    const meta = await analyzeImageMetadata({
      file,
      name: 'no_exif_sample.png',
      size: file.size,
      type: 'image/png',
      detectedFormat: 'PNG',
      width: 10,
      height: 10,
      pixelCount: 100,
    });

    expect(meta.fileInfo.colorMode).toBe('RGBA (8-bit)');
    expect(meta.cameraInfo.make).toBe('Not available');
    expect(meta.cameraInfo.model).toBe('Not available');
    expect(meta.gpsInfo.available).toBe(false);
  });

  it('computes exact SHA-256 digest and compares hashes', async () => {
    const encoder = new TextEncoder();
    const digest = await computeSha256FromBuffer(encoder.encode('abc').buffer);
    expect(digest).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');

    expect(compareSha256Hashes(digest, digest.toUpperCase()).match).toBe(true);
    expect(compareSha256Hashes(digest, '0'.repeat(64)).match).toBe(false);
    expect(compareSha256Hashes('short', digest).valid).toBe(false);
  });

  it('computes exact RGB and luminance histograms from pixel buffers', () => {
    const pixels = new Uint8ClampedArray([
      0, 0, 0, 255,
      255, 255, 255, 255,
      100, 150, 200, 255,
      100, 150, 200, 255,
    ]);
    const res = calculateHistogramFromPixels(pixels);
    expect(res.totalPixels).toBe(4);
    expect(res.bins.red[0]).toBe(1);
    expect(res.bins.red[100]).toBe(2);
    expect(res.bins.red[255]).toBe(1);
    expect(res.stats.shadowClippedPercent).toBe(25);
    expect(res.stats.highlightClippedPercent).toBe(25);
  });

  it('computes comparison metrics (MAE, RMSE, SSIM, differing pixels)', () => {
    const w = 16;
    const h = 16;
    const bufA = new Uint8ClampedArray(w * h * 4);
    const bufB = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < bufA.length; i += 4) {
      bufA[i] = 120; bufA[i + 1] = 120; bufA[i + 2] = 120; bufA[i + 3] = 255;
      bufB[i] = 120; bufB[i + 1] = 120; bufB[i + 2] = 120; bufB[i + 3] = 255;
    }

    const identical = computeComparisonMetrics(bufA, bufB, w, h, 10);
    expect(identical.mae).toBe(0);
    expect(identical.rmse).toBe(0);
    expect(identical.ssim).toBe(1);
    expect(identical.differingPixels).toBe(0);

    bufB[0] = 180; bufB[1] = 180; bufB[2] = 180;
    const modified = computeComparisonMetrics(bufA, bufB, w, h, 10);
    expect(modified.differingPixels).toBe(1);
    expect(modified.mae).toBeGreaterThan(0);
    expect(modified.ssim).toBeLessThan(1);
  });

  it('detects impulse noise residual with 3x3 median and mean filters', () => {
    const w = 5;
    const h = 5;
    const gray = new Float32Array(w * h).fill(50);
    gray[2 * w + 2] = 150;

    const medianRes = computeNoiseResidual(gray, w, h, { method: 'median', amplification: 1 });
    expect(medianRes.stats.maxResidual).toBe(100);
    expect(medianRes.stats.meanResidual).toBeCloseTo(11.111, 2);

    const meanRes = computeNoiseResidual(gray, w, h, { method: 'mean', amplification: 1 });
    expect(meanRes.stats.maxResidual).toBeGreaterThan(80);
  });

  it('detects synthetic copy-move patch and returns 0 on flat image', () => {
    const w = 96;
    const h = 96;
    const flat = new Float32Array(w * h).fill(128);
    const flatRes = detectCopyMoveInGrayscale({ gray: flat, width: w, height: h });
    expect(flatRes.candidates.length).toBe(0);

    const textured = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        textured[y * w + x] = 128 + 60 * Math.sin(x * 0.4) * Math.cos(y * 0.35);
      }
    }
    for (let dy = 0; dy < 20; dy++) {
      for (let dx = 0; dx < 20; dx++) {
        const val = ((dx * 17 + dy * 31) % 200) + 25;
        textured[(8 + dy) * w + (8 + dx)] = val;
        textured[(56 + dy) * w + (56 + dx)] = val;
      }
    }

    const res = detectCopyMoveInGrayscale({
      gray: textured,
      width: w,
      height: h,
      blockSize: 10,
      step: 2,
      similarityThreshold: 0.95,
    });
    expect(res.candidates.length).toBeGreaterThan(0);
  });

  it('computes 64-bit pHash and Hamming distance', () => {
    const g1 = new Float32Array(32 * 32);
    const g2 = new Float32Array(32 * 32);
    for (let i = 0; i < 1024; i++) {
      g1[i] = (i % 32) * 7;
      g2[i] = 255 - (i % 32) * 7;
    }
    const h1 = computePHashFrom32x32(g1);
    const h2 = computePHashFrom32x32(g2);
    expect(h1.length).toBe(64);
    expect(hammingDistance(h1, h1)).toBe(0);
    expect(hammingDistance(h1, h2)).toBeGreaterThan(0);
  });

  it('extracts accurate pixel RGB/HEX/Grayscale values', () => {
    expect(rgbToHex(231, 111, 81)).toBe('#E76F51');
    const mockImageData = {
      width: 2,
      height: 1,
      data: new Uint8ClampedArray([231, 111, 81, 255, 10, 20, 30, 255]),
    };
    const px = getPixelDetails(mockImageData, 0, 0);
    expect(px).toEqual({ x: 0, y: 0, r: 231, g: 111, b: 81, a: 255, hex: '#E76F51', gray: 143 });
    expect(getPixelDetails(mockImageData, 5, 0)).toBeNull();
  });

  it('builds forensic report payload safely with long/special filenames and missing modules', () => {
    const payload = buildForensicReportPayload({
      activeImage: {
        name: 'very long evidence file (copy #2) @2026!.png',
        detectedFormat: 'PNG',
        type: 'image/png',
        size: 1024,
        width: 100,
        height: 100,
        pixelCount: 10000,
      },
      results: {},
      selectedModules: ['metadata', 'ela'],
      sha256: 'a'.repeat(64),
    });
    expect(payload.subjectImage.sha256).toBe('a'.repeat(64));
    expect(payload.modules.metadata).toBeUndefined();
    expect(payload.limitationsAndDisclaimer).toContain('not definitive proof');
  });
});
