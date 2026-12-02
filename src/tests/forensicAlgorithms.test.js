import { describe, expect, it } from 'vitest';
import { detectImageSignature } from '../utils/imageLoader';
import { compareSha256Hashes, computeSha256FromBuffer } from '../services/hashService';
import { calculateHistogramFromPixels } from '../services/histogramService';
import { computeComparisonMetrics } from '../services/comparisonService';
import { computeNoiseResidual } from '../services/noiseService';
import { detectCopyMoveInGrayscale } from '../workers/copyMoveWorker';
import { computePHashFrom32x32, hammingDistance } from '../services/duplicateService';
import { getPixelDetails, rgbToHex } from '../services/inspectorService';
import { buildForensicReportPayload } from '../services/reportService';

describe('DeepTrace Forensic Algorithms', () => {
  it('validates image magic bytes and rejects spoofed files', async () => {
    const jpegHeader = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const fakeJpg = new File(['not an image'], 'fake.jpg', { type: 'image/jpeg' });

    expect(await detectImageSignature(new File([jpegHeader], 'a.jpg'))).toEqual({
      format: 'JPEG',
      mime: 'image/jpeg',
    });
    expect(await detectImageSignature(new File([pngHeader], 'b.png'))).toEqual({
      format: 'PNG',
      mime: 'image/png',
    });
    expect(await detectImageSignature(fakeJpg)).toBeNull();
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
    // 2x2 image: [0,0,0], [255,255,255], [100,150,200], [100,150,200]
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

    // Modify 1 pixel by +60 across RGB
    bufB[0] = 180; bufB[1] = 180; bufB[2] = 180;
    const modified = computeComparisonMetrics(bufA, bufB, w, h, 10);
    expect(modified.differingPixels).toBe(1);
    expect(modified.mae).toBeGreaterThan(0);
    expect(modified.ssim).toBeLessThan(1);
  });

  it('detects impulse noise residual with 3x3 median filter', () => {
    const w = 5;
    const h = 5;
    const gray = new Float32Array(w * h).fill(50);
    // Single impulse spike at (2, 2)
    gray[2 * w + 2] = 150;

    const { stats } = computeNoiseResidual(gray, w, h, { method: 'median', amplification: 1 });
    // Interior has 9 pixels, 1 pixel has residual 100, 8 have 0 -> mean = 100/9 = 11.111
    expect(stats.maxResidual).toBe(100);
    expect(stats.meanResidual).toBeCloseTo(11.111, 2);
  });

  it('detects synthetic copy-move patch and returns 0 on flat image', () => {
    const w = 96;
    const h = 96;
    const flat = new Float32Array(w * h).fill(128);
    const flatRes = detectCopyMoveInGrayscale({ gray: flat, width: w, height: h });
    expect(flatRes.candidates.length).toBe(0);

    // Create textured image with a copied 20x20 patch
    const textured = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        textured[y * w + x] = 128 + 60 * Math.sin(x * 0.4) * Math.cos(y * 0.35);
      }
    }
    // Copy 20x20 patch from (8,8) to (56,56) with unique high-contrast pattern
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
    expect(rgbToHex(115, 87, 232)).toBe('#7357E8');
    const mockImageData = {
      width: 2,
      height: 1,
      data: new Uint8ClampedArray([115, 87, 232, 255, 10, 20, 30, 255]),
    };
    const px = getPixelDetails(mockImageData, 0, 0);
    expect(px).toEqual({ x: 0, y: 0, r: 115, g: 87, b: 232, a: 255, hex: '#7357E8', gray: 112 });
    expect(getPixelDetails(mockImageData, 5, 0)).toBeNull();
  });

  it('builds forensic report payload without fabricated verdicts', () => {
    const payload = buildForensicReportPayload({
      activeImage: {
        name: 'evidence.png',
        detectedFormat: 'PNG',
        type: 'image/png',
        size: 1024,
        width: 100,
        height: 100,
        pixelCount: 10000,
      },
      results: {},
      selectedModules: ['metadata'],
      sha256: 'a'.repeat(64),
    });
    expect(payload.subjectImage.sha256).toBe('a'.repeat(64));
    expect(payload.limitationsAndDisclaimer).toContain('not definitive proof');
  });
});
