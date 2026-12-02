import { getImageDataFromSource, rgbaToGrayscale } from './imageProcessing';

/**
 * Pure noise residual computation on a grayscale Float32Array.
 * Supports 'median' (3x3 local median filter) and 'mean' (3x3 local average filter).
 * Residual = |gray(x,y) - smoothed(x,y)|.
 */
export function computeNoiseResidual(gray, width, height, { method = 'median', amplification = 12 } = {}) {
  const residuals = new Float32Array(width * height);
  const windowVals = new Float32Array(9);

  let sum = 0;
  let maxVal = 0;
  let minVal = Infinity;
  const interiorCount = Math.max(1, (width - 2) * (height - 2));

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      let smoothed = gray[idx];

      if (method === 'mean') {
        smoothed =
          (gray[(y - 1) * width + (x - 1)] +
            gray[(y - 1) * width + x] +
            gray[(y - 1) * width + (x + 1)] +
            gray[y * width + (x - 1)] +
            gray[idx] +
            gray[y * width + (x + 1)] +
            gray[(y + 1) * width + (x - 1)] +
            gray[(y + 1) * width + x] +
            gray[(y + 1) * width + (x + 1)]) /
          9;
      } else {
        // 3x3 median
        let k = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const row = (y + dy) * width;
          windowVals[k++] = gray[row + x - 1];
          windowVals[k++] = gray[row + x];
          windowVals[k++] = gray[row + x + 1];
        }
        windowVals.sort();
        smoothed = windowVals[4];
      }

      const res = Math.abs(gray[idx] - smoothed);
      residuals[idx] = res;
      sum += res;
      if (res > maxVal) maxVal = res;
      if (res < minVal) minVal = res;
    }
  }

  const mean = sum / interiorCount;
  let varSum = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const d = residuals[y * width + x] - mean;
      varSum += d * d;
    }
  }
  const stdDev = Math.sqrt(varSum / interiorCount);

  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < residuals.length; i++) {
    const val = Math.min(255, Math.round(residuals[i] * amplification));
    const p = i * 4;
    rgba[p] = val;
    rgba[p + 1] = val;
    rgba[p + 2] = val;
    rgba[p + 3] = 255;
  }

  return {
    rgba,
    stats: {
      meanResidual: Number(mean.toFixed(3)),
      stdDevResidual: Number(stdDev.toFixed(3)),
      maxResidual: Number(maxVal.toFixed(2)),
      minResidual: minVal === Infinity ? 0 : Number(minVal.toFixed(2)),
    },
  };
}

/**
 * Runs local noise residual analysis on an uploaded image descriptor.
 */
export async function analyzeNoise(
  imageDescriptor,
  { method = 'median', amplification = 12, maxDim = 1400 } = {}
) {
  if (!imageDescriptor?.objectUrl) {
    throw new Error('No image loaded for noise analysis.');
  }

  const { imageData, width, height, originalWidth, originalHeight, scale } = await getImageDataFromSource(
    imageDescriptor.objectUrl,
    maxDim
  );

  if (width < 3 || height < 3) {
    throw new Error('Image is too small for 3x3 neighborhood noise analysis.');
  }

  const gray = rgbaToGrayscale(imageData.data, width, height);
  const { rgba, stats } = computeNoiseResidual(gray, width, height, { method, amplification });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const outData = ctx.createImageData(width, height);
  outData.data.set(rgba);
  ctx.putImageData(outData, 0, 0);

  return {
    noiseDataUrl: canvas.toDataURL('image/png'),
    method,
    amplification,
    width,
    height,
    originalWidth,
    originalHeight,
    wasResized: scale < 1,
    stats,
  };
}
