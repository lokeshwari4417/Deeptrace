/**
 * Shared HTML5 Canvas image-processing utilities.
 * Keeps pixel extraction, resizing, and grayscale conversion consistent across modules.
 */

import { decodeImageUrl } from '../utils/imageLoader';

/**
 * Computes scaled dimensions preserving aspect ratio if an image exceeds maxDim.
 */
export function computeAspectDimensions(width, height, maxDim) {
  if (!maxDim || (width <= maxDim && height <= maxDim)) {
    return { width, height, scale: 1 };
  }
  const scale = maxDim / Math.max(width, height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    scale,
  };
}

/**
 * Draws an image source (HTMLImageElement or objectUrl) onto an offscreen canvas.
 * Optionally downscales to maxDim while preserving aspect ratio.
 */
export async function loadCanvasFromSource(source, maxDim = null) {
  const img = typeof source === 'string' ? await decodeImageUrl(source) : source;
  const origW = img.naturalWidth || img.width;
  const origH = img.naturalHeight || img.height;
  const { width, height, scale } = computeAspectDimensions(origW, origH, maxDim);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Could not initialize 2D Canvas context.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  return { canvas, ctx, width, height, originalWidth: origW, originalHeight: origH, scale };
}

/**
 * Extracts RGBA ImageData from an image URL or HTMLImageElement.
 */
export async function getImageDataFromSource(source, maxDim = null) {
  const { ctx, width, height, originalWidth, originalHeight, scale } = await loadCanvasFromSource(
    source,
    maxDim
  );
  const imageData = ctx.getImageData(0, 0, width, height);
  return { imageData, width, height, originalWidth, originalHeight, scale };
}

/**
 * Converts RGBA Uint8ClampedArray into a Float32Array of ITU-R BT.601 luminance values [0..255].
 */
export function rgbaToGrayscale(data, width, height) {
  const gray = new Float32Array(width * height);
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    gray[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  }
  return gray;
}

/**
 * Renders an ImageData buffer into a PNG data URL.
 */
export function imageDataToDataUrl(imageData) {
  const canvas = document.createElement('canvas');
  canvas.width = imageData.width;
  canvas.height = imageData.height;
  const ctx = canvas.getContext('2d');
  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}
