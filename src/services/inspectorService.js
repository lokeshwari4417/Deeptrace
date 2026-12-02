/**
 * Pixel-level inspection and cropping utilities for the Image Inspector module.
 */

export function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function getPixelDetails(imageData, x, y) {
  if (!imageData || x < 0 || y < 0 || x >= imageData.width || y >= imageData.height) {
    return null;
  }
  const idx = (y * imageData.width + x) * 4;
  const r = imageData.data[idx];
  const g = imageData.data[idx + 1];
  const b = imageData.data[idx + 2];
  const a = imageData.data[idx + 3];
  const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);

  return {
    x,
    y,
    r,
    g,
    b,
    a,
    hex: rgbToHex(r, g, b),
    gray,
  };
}

/**
 * Generates a channel-isolated canvas ('all', 'red', 'green', 'blue') from source ImageData.
 */
export function buildChannelCanvas(sourceImageData, channel = 'all') {
  const canvas = document.createElement('canvas');
  canvas.width = sourceImageData.width;
  canvas.height = sourceImageData.height;
  const ctx = canvas.getContext('2d');

  if (channel === 'all') {
    ctx.putImageData(sourceImageData, 0, 0);
    return canvas;
  }

  const out = ctx.createImageData(sourceImageData.width, sourceImageData.height);
  const src = sourceImageData.data;
  const dst = out.data;

  for (let i = 0; i < src.length; i += 4) {
    dst[i] = channel === 'red' ? src[i] : 0;
    dst[i + 1] = channel === 'green' ? src[i + 1] : 0;
    dst[i + 2] = channel === 'blue' ? src[i + 2] : 0;
    dst[i + 3] = src[i + 3];
  }

  ctx.putImageData(out, 0, 0);
  return canvas;
}

/**
 * Crops a rectangular region from the source image and returns a PNG data URL.
 */
export function cropImageToDataUrl(imgElement, rect) {
  const sx = Math.max(0, Math.round(rect.x));
  const sy = Math.max(0, Math.round(rect.y));
  const sw = Math.max(1, Math.min(imgElement.naturalWidth - sx, Math.round(rect.width)));
  const sh = Math.max(1, Math.min(imgElement.naturalHeight - sy, Math.round(rect.height)));

  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imgElement, sx, sy, sw, sh, 0, 0, sw, sh);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: sw,
    height: sh,
  };
}
