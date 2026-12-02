/**
 * Formatting and download helper utilities for DeepTrace.
 */

export function formatBytes(bytes) {
  if (bytes === 0 || bytes == null || Number.isNaN(bytes)) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const k = 1024;
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1);
  const value = bytes / Math.pow(k, i);
  return `${value >= 100 || i === 0 ? value.toFixed(0) : value.toFixed(2)} ${units[i]}`;
}

export function formatAspectRatio(width, height) {
  if (!width || !height) return 'N/A';
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(width, height);
  const w = width / divisor;
  const h = height / divisor;
  const decimal = (width / height).toFixed(2);
  if (w > 50 || h > 50) {
    return `${decimal}:1`;
  }
  return `${w}:${h} (${decimal}:1)`;
}

export function formatNumber(num) {
  if (num == null || Number.isNaN(num)) return 'N/A';
  return new Intl.NumberFormat('en-US').format(num);
}

export function formatTimestamp(isoString) {
  if (!isoString) return 'N/A';
  try {
    return new Date(isoString).toLocaleString();
  } catch {
    return String(isoString);
  }
}

export function getFileExtension(filename) {
  if (!filename || typeof filename !== 'string') return 'Unknown';
  const parts = filename.split('.');
  return parts.length > 1 ? parts.pop().toUpperCase() : 'None';
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(content, filename, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  downloadBlob(blob, filename);
}

export function downloadDataUrl(dataUrl, filename) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
