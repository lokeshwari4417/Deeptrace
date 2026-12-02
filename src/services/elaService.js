import { decodeImageUrl } from '../utils/imageLoader';
import { loadCanvasFromSource } from './imageProcessing';

/**
 * Performs Error Level Analysis (ELA) in the browser:
 * 1. Draws original image to Canvas (downscaling only if > maxDim for responsiveness).
 * 2. Re-encodes as JPEG at the specified quality (10-100).
 * 3. Decodes the recompressed JPEG and computes per-pixel absolute RGB differences.
 * 4. Amplifies the differences and outputs an ELA visualization ImageData + statistics.
 */
export async function performELA(imageDescriptor, { quality = 90, amplification = 15, maxDim = 1600 } = {}) {
  if (!imageDescriptor?.objectUrl) {
    throw new Error('No image loaded for ELA analysis.');
  }

  const clampedQuality = Math.min(100, Math.max(10, Number(quality) || 90));
  const clampedAmp = Math.min(50, Math.max(1, Number(amplification) || 15));

  const { canvas: origCanvas, ctx: origCtx, width, height, originalWidth, originalHeight, scale } =
    await loadCanvasFromSource(imageDescriptor.objectUrl, maxDim);

  const origData = origCtx.getImageData(0, 0, width, height).data;

  // Re-encode as JPEG at target quality
  const recompressedDataUrl = origCanvas.toDataURL('image/jpeg', clampedQuality / 100);
  const recompImg = await decodeImageUrl(recompressedDataUrl);

  const recompCanvas = document.createElement('canvas');
  recompCanvas.width = width;
  recompCanvas.height = height;
  const recompCtx = recompCanvas.getContext('2d', { willReadFrequently: true });
  recompCtx.drawImage(recompImg, 0, 0, width, height);
  const recompData = recompCtx.getImageData(0, 0, width, height).data;

  const elaCanvas = document.createElement('canvas');
  elaCanvas.width = width;
  elaCanvas.height = height;
  const elaCtx = elaCanvas.getContext('2d');
  const elaImageData = elaCtx.createImageData(width, height);
  const out = elaImageData.data;

  let sumDiff = 0;
  let maxDiff = 0;
  let highDiffPixels = 0;
  const totalPixels = width * height;

  for (let i = 0; i < origData.length; i += 4) {
    const dr = Math.abs(origData[i] - recompData[i]);
    const dg = Math.abs(origData[i + 1] - recompData[i + 1]);
    const db = Math.abs(origData[i + 2] - recompData[i + 2]);

    const avgPixelDiff = (dr + dg + db) / 3;
    sumDiff += avgPixelDiff;
    if (avgPixelDiff > maxDiff) maxDiff = avgPixelDiff;
    if (avgPixelDiff > 12) highDiffPixels++;

    out[i] = Math.min(255, Math.round(dr * clampedAmp));
    out[i + 1] = Math.min(255, Math.round(dg * clampedAmp));
    out[i + 2] = Math.min(255, Math.round(db * clampedAmp));
    out[i + 3] = 255;
  }

  elaCtx.putImageData(elaImageData, 0, 0);

  return {
    elaDataUrl: elaCanvas.toDataURL('image/png'),
    originalDataUrl: origCanvas.toDataURL('image/png'),
    width,
    height,
    originalWidth,
    originalHeight,
    wasResized: scale < 1,
    quality: clampedQuality,
    amplification: clampedAmp,
    isNonJpegInput: imageDescriptor.detectedFormat !== 'JPEG',
    stats: {
      meanDifference: Number((sumDiff / totalPixels).toFixed(3)),
      maxDifference: Number(maxDiff.toFixed(2)),
      highDifferencePercent: Number(((highDiffPixels / totalPixels) * 100).toFixed(2)),
    },
  };
}
