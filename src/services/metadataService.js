import exifr from 'exifr';
import { formatAspectRatio, formatBytes, getFileExtension } from '../utils/formatters';

const NA = 'Not available';

function cleanValue(val) {
  if (val === undefined || val === null || val === '') return NA;
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? NA : val.toISOString();
  }
  if (Array.isArray(val)) {
    return val.length ? val.join(', ') : NA;
  }
  if (typeof val === 'object') {
    try {
      return JSON.stringify(val);
    } catch {
      return NA;
    }
  }
  return String(val);
}

/**
 * Detects color mode from PNG IHDR chunk or EXIF ColorSpace when available.
 */
async function detectColorMode(file, exifData) {
  try {
    const buf = await file.slice(0, 32).arrayBuffer();
    const bytes = new Uint8Array(buf);
    // PNG IHDR color type is at byte 25
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes.length >= 26) {
      const colorType = bytes[25];
      const bitDepth = bytes[24];
      const map = {
        0: `Grayscale (${bitDepth}-bit)`,
        2: `RGB (${bitDepth}-bit)`,
        3: `Indexed Palette (${bitDepth}-bit)`,
        4: `Grayscale + Alpha (${bitDepth}-bit)`,
        6: `RGBA (${bitDepth}-bit)`,
      };
      if (map[colorType]) return map[colorType];
    }
  } catch {
    // ignore
  }

  if (exifData?.ColorSpace === 1) return 'sRGB';
  if (exifData?.ColorSpace === 65535) return 'Uncalibrated';
  if (exifData?.ColorComponents === 3) return 'RGB / YCbCr (3 channels)';
  if (exifData?.ColorComponents === 1) return 'Grayscale (1 channel)';
  return 'RGB (8-bit Canvas decoded)';
}

/**
 * Extracts technical file properties and EXIF/XMP/IPTC/GPS metadata from an uploaded image.
 */
export async function analyzeImageMetadata(imageDescriptor) {
  if (!imageDescriptor?.file) {
    throw new Error('No image file available for metadata extraction.');
  }

  const { file, width, height, detectedFormat, type, size, name, pixelCount } = imageDescriptor;

  let parsed = null;
  let gps = null;
  let parseWarning = null;

  try {
    parsed = await exifr.parse(file, {
      tiff: true,
      exif: true,
      gps: true,
      iptc: true,
      xmp: true,
      icc: true,
      jfif: true,
    });
  } catch {
    parseWarning = 'EXIF/XMP parser could not read embedded metadata blocks (may be stripped or non-standard).';
  }

  try {
    gps = await exifr.gps(file);
  } catch {
    gps = null;
  }

  const colorMode = await detectColorMode(file, parsed);

  const exposureParts = [];
  if (parsed?.ExposureTime) {
    const exp = parsed.ExposureTime < 1 ? `1/${Math.round(1 / parsed.ExposureTime)}s` : `${parsed.ExposureTime}s`;
    exposureParts.push(exp);
  }
  if (parsed?.FNumber) exposureParts.push(`f/${parsed.FNumber}`);
  if (parsed?.ISO) exposureParts.push(`ISO ${parsed.ISO}`);
  if (parsed?.FocalLength) exposureParts.push(`${parsed.FocalLength}mm`);

  const hasGps = Boolean(gps && typeof gps.latitude === 'number' && typeof gps.longitude === 'number');

  // Sanitize raw tags for display without exposing huge binary buffers
  const rawTags = {};
  if (parsed && typeof parsed === 'object') {
    for (const [k, v] of Object.entries(parsed)) {
      if (v instanceof Uint8Array || v instanceof ArrayBuffer) continue;
      rawTags[k] = cleanValue(v);
    }
  }

  return {
    fileInfo: {
      fileName: name,
      extension: getFileExtension(name),
      mimeType: type || NA,
      detectedFormat: detectedFormat || NA,
      fileSize: formatBytes(size),
      fileSizeBytes: size,
      width,
      height,
      aspectRatio: formatAspectRatio(width, height),
      pixelCount,
      colorMode,
    },
    cameraInfo: {
      make: cleanValue(parsed?.Make),
      model: cleanValue(parsed?.Model),
      software: cleanValue(parsed?.Software),
      captureDate: cleanValue(parsed?.DateTimeOriginal || parsed?.CreateDate || parsed?.ModifyDate),
      exposureSummary: exposureParts.length ? exposureParts.join(' • ') : NA,
      lensModel: cleanValue(parsed?.LensModel),
      orientation: cleanValue(parsed?.Orientation),
    },
    gpsInfo: {
      available: hasGps,
      latitude: hasGps ? Number(gps.latitude.toFixed(6)) : null,
      longitude: hasGps ? Number(gps.longitude.toFixed(6)) : null,
      altitude: typeof parsed?.GPSAltitude === 'number' ? `${parsed.GPSAltitude.toFixed(1)} m` : NA,
    },
    rawTags,
    hasExif: Object.keys(rawTags).length > 0,
    parseWarning,
  };
}
