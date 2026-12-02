/**
 * Cryptographic SHA-256 hashing using the browser Web Crypto API.
 * Hashes the raw binary bytes of the file, never just the filename or decoded canvas.
 */

export function isWebCryptoAvailable() {
  return typeof globalThis !== 'undefined' && Boolean(globalThis.crypto?.subtle?.digest);
}

export async function computeSha256FromBuffer(arrayBuffer) {
  if (!isWebCryptoAvailable()) {
    throw new Error(
      'Web Crypto API (crypto.subtle) is not available in this browser or insecure context. SHA-256 requires HTTPS or localhost.'
    );
  }
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', arrayBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function computeFileSha256(file) {
  if (!file) {
    throw new Error('No file provided for SHA-256 hashing.');
  }
  const buffer = await file.arrayBuffer();
  return computeSha256FromBuffer(buffer);
}

export function compareSha256Hashes(hashA, hashB) {
  const cleanA = (hashA || '').trim().toLowerCase();
  const cleanB = (hashB || '').trim().toLowerCase();
  if (!cleanA || !cleanB) {
    return { valid: false, match: false, reason: 'Both hashes are required for comparison.' };
  }
  const hexRegex = /^[0-9a-f]{64}$/;
  if (!hexRegex.test(cleanA) || !hexRegex.test(cleanB)) {
    return { valid: false, match: false, reason: 'SHA-256 hashes must be 64 hexadecimal characters.' };
  }
  return {
    valid: true,
    match: cleanA === cleanB,
    hashA: cleanA,
    hashB: cleanB,
  };
}
