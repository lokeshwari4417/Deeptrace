/**
 * Strict browser-side image validation and decoding.
 * Validates file size, magic bytes (file signature), MIME type, and actual image decoding.
 */

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB guard to prevent browser OOM
export const MAX_RECOMMENDED_PIXELS = 40_000_000; // 40 MP

export const SUPPORTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/bmp',
  'image/x-ms-bmp',
]);

/**
 * Inspects the leading magic bytes of a file to verify its actual binary format
 * rather than trusting the filename extension alone.
 */
export async function detectImageSignature(file) {
  const headerBuffer = await file.slice(0, 16).arrayBuffer();
  const bytes = new Uint8Array(headerBuffer);

  if (bytes.length < 4) {
    return null;
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { format: 'JPEG', mime: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { format: 'PNG', mime: 'image/png' };
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { format: 'WEBP', mime: 'image/webp' };
  }

  // BMP: "BM" (42 4D)
  if (bytes[0] === 0x42 && bytes[1] === 0x4d) {
    return { format: 'BMP', mime: 'image/bmp' };
  }

  return null;
}

/**
 * Decodes an Object URL into an HTMLImageElement, ensuring the browser can actually render it.
 */
export function decodeImageUrl(objectUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (!img.naturalWidth || !img.naturalHeight) {
        reject(new Error('Decoded image has zero width or height.'));
        return;
      }
      resolve(img);
    };
    img.onerror = () => {
      reject(new Error('The file could not be decoded as a valid image. It may be corrupted or unsupported.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Validates and loads an uploaded File into a structured DeepTrace image descriptor.
 * Caller is responsible for revoking `objectUrl` when no longer needed.
 */
export async function validateAndLoadImage(file) {
  if (!file) {
    throw new Error('No file was provided.');
  }

  if (file.size === 0) {
    throw new Error('The selected file is empty (0 bytes).');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `File exceeds the 50 MB browser processing limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`
    );
  }

  const signature = await detectImageSignature(file);
  if (!signature) {
    throw new Error(
      'Unsupported or invalid image signature. Supported formats: JPG, JPEG, PNG, WEBP, and BMP.'
    );
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await decodeImageUrl(objectUrl);
    const pixelCount = img.naturalWidth * img.naturalHeight;

    if (pixelCount > MAX_RECOMMENDED_PIXELS) {
      URL.revokeObjectURL(objectUrl);
      throw new Error(
        `Image resolution (${img.naturalWidth}x${img.naturalHeight}) exceeds the 40 MP browser memory limit.`
      );
    }

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      objectUrl,
      name: file.name,
      size: file.size,
      type: file.type || signature.mime,
      detectedFormat: signature.format,
      width: img.naturalWidth,
      height: img.naturalHeight,
      pixelCount,
      uploadedAt: new Date().toISOString(),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}
