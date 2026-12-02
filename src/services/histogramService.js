import { getImageDataFromSource } from './imageProcessing';

function computeChannelStats(bins, totalPixels) {
  let sum = 0;
  let min = 255;
  let max = 0;

  for (let i = 0; i < 256; i++) {
    const count = bins[i];
    if (count > 0) {
      if (i < min) min = i;
      if (i > max) max = i;
      sum += i * count;
    }
  }

  const mean = totalPixels > 0 ? sum / totalPixels : 0;

  // Variance / StdDev & Median
  let varianceSum = 0;
  let cumulative = 0;
  let median = 0;
  let medianFound = false;
  const half = totalPixels / 2;

  for (let i = 0; i < 256; i++) {
    const count = bins[i];
    if (count > 0) {
      const diff = i - mean;
      varianceSum += diff * diff * count;
      cumulative += count;
      if (!medianFound && cumulative >= half) {
        median = i;
        medianFound = true;
      }
    }
  }

  const stdDev = totalPixels > 0 ? Math.sqrt(varianceSum / totalPixels) : 0;

  return {
    mean: Number(mean.toFixed(2)),
    median,
    stdDev: Number(stdDev.toFixed(2)),
    min: totalPixels > 0 ? min : 0,
    max: totalPixels > 0 ? max : 0,
  };
}

/**
 * Pure pixel-array histogram computation (testable without DOM).
 */
export function calculateHistogramFromPixels(rgbaData) {
  const red = new Array(256).fill(0);
  const green = new Array(256).fill(0);
  const blue = new Array(256).fill(0);
  const luminance = new Array(256).fill(0);

  let shadowClipped = 0;
  let highlightClipped = 0;
  const totalPixels = Math.floor(rgbaData.length / 4);

  for (let i = 0; i < rgbaData.length; i += 4) {
    const r = rgbaData[i];
    const g = rgbaData[i + 1];
    const b = rgbaData[i + 2];
    const lum = Math.min(255, Math.max(0, Math.round(0.299 * r + 0.587 * g + 0.114 * b)));

    red[r]++;
    green[g]++;
    blue[b]++;
    luminance[lum]++;

    if (lum <= 5) shadowClipped++;
    if (lum >= 250) highlightClipped++;
  }

  return {
    bins: { red, green, blue, luminance },
    totalPixels,
    stats: {
      red: computeChannelStats(red, totalPixels),
      green: computeChannelStats(green, totalPixels),
      blue: computeChannelStats(blue, totalPixels),
      luminance: computeChannelStats(luminance, totalPixels),
      shadowClippedPercent: totalPixels > 0 ? Number(((shadowClipped / totalPixels) * 100).toFixed(2)) : 0,
      highlightClippedPercent: totalPixels > 0 ? Number(((highlightClipped / totalPixels) * 100).toFixed(2)) : 0,
    },
  };
}

/**
 * Computes RGB and luminance histograms from an uploaded image descriptor.
 */
export async function analyzeHistogram(imageDescriptor, maxDim = 2000) {
  if (!imageDescriptor?.objectUrl) {
    throw new Error('No image loaded for histogram analysis.');
  }
  const { imageData, width, height, originalWidth, originalHeight, scale } = await getImageDataFromSource(
    imageDescriptor.objectUrl,
    maxDim
  );

  const result = calculateHistogramFromPixels(imageData.data);
  return {
    ...result,
    analyzedWidth: width,
    analyzedHeight: height,
    originalWidth,
    originalHeight,
    wasResized: scale < 1,
  };
}
