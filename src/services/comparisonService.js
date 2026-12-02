import { decodeImageUrl } from '../utils/imageLoader';
import { computeAspectDimensions, rgbaToGrayscale } from './imageProcessing';

/**
 * Pure metric calculation for two equal-sized RGBA buffers.
 * Computes MAE, RMSE, PSNR, Differing Pixel Percentage, and 8x8 block SSIM.
 */
export function computeComparisonMetrics(dataA, dataB, width, height, diffThreshold = 10) {
  const totalPixels = width * height;
  if (totalPixels === 0) {
    throw new Error('Cannot compare empty image buffers.');
  }

  let absErrorSum = 0;
  let sqErrorSum = 0;
  let differingPixels = 0;

  const diffPixels = new Uint8ClampedArray(width * height * 4);

  for (let i = 0; i < dataA.length; i += 4) {
    const dr = Math.abs(dataA[i] - dataB[i]);
    const dg = Math.abs(dataA[i + 1] - dataB[i + 1]);
    const db = Math.abs(dataA[i + 2] - dataB[i + 2]);

    const meanPixelDiff = (dr + dg + db) / 3;
    absErrorSum += meanPixelDiff;
    sqErrorSum += (dr * dr + dg * dg + db * db) / 3;

    if (meanPixelDiff > diffThreshold) {
      differingPixels++;
      // Highlight differing pixels in vivid violet/red heatmap
      const intensity = Math.min(255, Math.round(meanPixelDiff * 4));
      diffPixels[i] = 239;
      diffPixels[i + 1] = Math.max(0, 100 - Math.round(intensity * 0.4));
      diffPixels[i + 2] = 68;
      diffPixels[i + 3] = 255;
    } else {
      // Subtle grayscale background for matching regions
      const gray = Math.round(0.299 * dataA[i] + 0.587 * dataA[i + 1] + 0.114 * dataA[i + 2]);
      const muted = Math.round(gray * 0.35);
      diffPixels[i] = muted;
      diffPixels[i + 1] = muted;
      diffPixels[i + 2] = muted;
      diffPixels[i + 3] = 255;
    }
  }

  const mae = absErrorSum / totalPixels;
  const mse = sqErrorSum / totalPixels;
  const rmse = Math.sqrt(mse);
  const psnr = mse === 0 ? Infinity : 20 * Math.log10(255 / rmse);
  const differingPercent = (differingPixels / totalPixels) * 100;

  // Documented 8x8 block SSIM on luminance (Wang et al. 2004 constants)
  const grayA = rgbaToGrayscale(dataA, width, height);
  const grayB = rgbaToGrayscale(dataB, width, height);
  const C1 = (0.01 * 255) ** 2;
  const C2 = (0.03 * 255) ** 2;
  const blockSize = 8;

  let ssimSum = 0;
  let blockCount = 0;

  for (let by = 0; by + blockSize <= height; by += blockSize) {
    for (let bx = 0; bx + blockSize <= width; bx += blockSize) {
      let sumA = 0;
      let sumB = 0;
      const n = blockSize * blockSize;

      for (let y = 0; y < blockSize; y++) {
        const rowOffset = (by + y) * width + bx;
        for (let x = 0; x < blockSize; x++) {
          sumA += grayA[rowOffset + x];
          sumB += grayB[rowOffset + x];
        }
      }

      const muA = sumA / n;
      const muB = sumB / n;

      let varA = 0;
      let varB = 0;
      let covAB = 0;

      for (let y = 0; y < blockSize; y++) {
        const rowOffset = (by + y) * width + bx;
        for (let x = 0; x < blockSize; x++) {
          const da = grayA[rowOffset + x] - muA;
          const db = grayB[rowOffset + x] - muB;
          varA += da * da;
          varB += db * db;
          covAB += da * db;
        }
      }

      varA /= n - 1;
      varB /= n - 1;
      covAB /= n - 1;

      const numerator = (2 * muA * muB + C1) * (2 * covAB + C2);
      const denominator = (muA * muA + muB * muB + C1) * (varA + varB + C2);
      ssimSum += denominator === 0 ? 1 : numerator / denominator;
      blockCount++;
    }
  }

  const ssim = blockCount > 0 ? ssimSum / blockCount : rmse === 0 ? 1 : 0;

  return {
    mae: Number(mae.toFixed(4)),
    rmse: Number(rmse.toFixed(4)),
    psnr: psnr === Infinity ? 'Exact Match (∞ dB)' : `${psnr.toFixed(2)} dB`,
    ssim: Number(ssim.toFixed(4)),
    differingPixels,
    totalPixels,
    differingPercent: Number(differingPercent.toFixed(2)),
    diffPixels,
  };
}

/**
 * Compares two uploaded images. If dimensions differ, Image B is resized to Image A's
 * analysis dimensions using bilinear Canvas interpolation (explicitly documented in result).
 */
export async function compareImages(imageA, imageB, { diffThreshold = 10, maxDim = 1400 } = {}) {
  if (!imageA?.objectUrl || !imageB?.objectUrl) {
    throw new Error('Please provide both Image A and Image B for comparison.');
  }

  const [imgA, imgB] = await Promise.all([
    decodeImageUrl(imageA.objectUrl),
    decodeImageUrl(imageB.objectUrl),
  ]);

  const dimensionsDiffer = imageA.width !== imageB.width || imageA.height !== imageB.height;
  const { width, height } = computeAspectDimensions(imageA.width, imageA.height, maxDim);

  const canvasA = document.createElement('canvas');
  canvasA.width = width;
  canvasA.height = height;
  const ctxA = canvasA.getContext('2d', { willReadFrequently: true });
  ctxA.drawImage(imgA, 0, 0, width, height);

  const canvasB = document.createElement('canvas');
  canvasB.width = width;
  canvasB.height = height;
  const ctxB = canvasB.getContext('2d', { willReadFrequently: true });
  ctxB.imageSmoothingEnabled = true;
  ctxB.imageSmoothingQuality = 'high';
  ctxB.drawImage(imgB, 0, 0, width, height);

  const dataA = ctxA.getImageData(0, 0, width, height).data;
  const dataB = ctxB.getImageData(0, 0, width, height).data;

  const metrics = computeComparisonMetrics(dataA, dataB, width, height, diffThreshold);

  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = width;
  diffCanvas.height = height;
  const diffCtx = diffCanvas.getContext('2d');
  const diffImgData = diffCtx.createImageData(width, height);
  diffImgData.data.set(metrics.diffPixels);
  diffCtx.putImageData(diffImgData, 0, 0);

  return {
    imageA: { name: imageA.name, width: imageA.width, height: imageA.height, size: imageA.size },
    imageB: { name: imageB.name, width: imageB.width, height: imageB.height, size: imageB.size },
    analyzedWidth: width,
    analyzedHeight: height,
    dimensionsDiffer,
    diffThreshold,
    mae: metrics.mae,
    rmse: metrics.rmse,
    psnr: metrics.psnr,
    ssim: metrics.ssim,
    differingPixels: metrics.differingPixels,
    totalPixels: metrics.totalPixels,
    differingPercent: metrics.differingPercent,
    diffMapDataUrl: diffCanvas.toDataURL('image/png'),
    alignedADataUrl: canvasA.toDataURL('image/png'),
    alignedBDataUrl: canvasB.toDataURL('image/png'),
  };
}
