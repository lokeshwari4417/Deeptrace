import { computeFileSha256 } from './hashService';
import { getImageDataFromSource, rgbaToGrayscale } from './imageProcessing';

/**
 * Computes a 64-bit DCT-based perceptual hash (pHash) from a 32x32 grayscale buffer.
 * Returns a 64-character binary string of '0'/'1'.
 */
export function computePHashFrom32x32(gray32) {
  const N = 32;
  const dct = new Float64Array(8 * 8);

  // Compute only the top-left 8x8 DCT-II coefficients
  for (let u = 0; u < 8; u++) {
    const cu = u === 0 ? Math.SQRT1_2 : 1;
    for (let v = 0; v < 8; v++) {
      const cv = v === 0 ? Math.SQRT1_2 : 1;
      let sum = 0;
      for (let x = 0; x < N; x++) {
        const cosX = Math.cos(((2 * x + 1) * u * Math.PI) / (2 * N));
        for (let y = 0; y < N; y++) {
          const cosY = Math.cos(((2 * y + 1) * v * Math.PI) / (2 * N));
          sum += gray32[x * N + y] * cosX * cosY;
        }
      }
      dct[u * 8 + v] = 0.25 * cu * cv * sum;
    }
  }

  // Exclude DC component [0] when computing median
  const acCoeffs = Array.from(dct.slice(1)).sort((a, b) => a - b);
  const median = acCoeffs[Math.floor(acCoeffs.length / 2)];

  let bits = '';
  for (let i = 0; i < 64; i++) {
    bits += dct[i] > median ? '1' : '0';
  }
  return bits;
}

export function hammingDistance(bitsA, bitsB) {
  let dist = 0;
  for (let i = 0; i < bitsA.length; i++) {
    if (bitsA[i] !== bitsB[i]) dist++;
  }
  return dist;
}

export async function computeImagePHash(imageDescriptor) {
  const { imageData } = await getImageDataFromSource(imageDescriptor.objectUrl, 32);
  // Ensure exact 32x32 resampling
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const tmpCanvas = document.createElement('canvas');
  tmpCanvas.width = imageData.width;
  tmpCanvas.height = imageData.height;
  tmpCanvas.getContext('2d').putImageData(imageData, 0, 0);
  ctx.drawImage(tmpCanvas, 0, 0, 32, 32);

  const scaledData = ctx.getImageData(0, 0, 32, 32).data;
  const gray32 = rgbaToGrayscale(scaledData, 32, 32);
  return computePHashFrom32x32(gray32);
}

/**
 * Analyzes an array of loaded image descriptors for:
 * 1. Exact binary duplicates (SHA-256)
 * 2. Visually similar groups (64-bit pHash Hamming similarity >= thresholdPercent)
 */
export async function findDuplicateImages(images, similarityThresholdPercent = 85) {
  if (!Array.isArray(images) || images.length < 2) {
    throw new Error('Upload at least 2 images to run duplicate detection.');
  }

  const enriched = await Promise.all(
    images.map(async (img) => {
      const [sha256, pHash] = await Promise.all([
        computeFileSha256(img.file),
        computeImagePHash(img),
      ]);
      return {
        ...img,
        sha256,
        pHash,
      };
    })
  );

  // 1. Exact duplicate grouping by SHA-256
  const shaGroupsMap = new Map();
  for (const item of enriched) {
    if (!shaGroupsMap.has(item.sha256)) shaGroupsMap.set(item.sha256, []);
    shaGroupsMap.get(item.sha256).push(item);
  }
  const exactGroups = Array.from(shaGroupsMap.entries())
    .filter(([, group]) => group.length > 1)
    .map(([sha256, items], idx) => ({
      id: idx + 1,
      sha256,
      items,
    }));

  // 2. Perceptual similarity grouping (connected components)
  const n = enriched.length;
  const adj = Array.from({ length: n }, () => []);
  const pairScores = [];

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dist = hammingDistance(enriched[i].pHash, enriched[j].pHash);
      const similarity = Number((((64 - dist) / 64) * 100).toFixed(2));
      if (similarity >= similarityThresholdPercent) {
        adj[i].push({ neighbor: j, similarity, dist });
        adj[j].push({ neighbor: i, similarity, dist });
        pairScores.push({ a: enriched[i].name, b: enriched[j].name, similarity, dist });
      }
    }
  }

  const visited = new Array(n).fill(false);
  const similarGroups = [];
  for (let i = 0; i < n; i++) {
    if (visited[i] || adj[i].length === 0) continue;
    const queue = [i];
    visited[i] = true;
    const groupIndices = [];
    let minSim = 100;

    while (queue.length > 0) {
      const curr = queue.shift();
      groupIndices.push(curr);
      for (const edge of adj[curr]) {
        if (edge.similarity < minSim) minSim = edge.similarity;
        if (!visited[edge.neighbor]) {
          visited[edge.neighbor] = true;
          queue.push(edge.neighbor);
        }
      }
    }

    const items = groupIndices.map((idx) => enriched[idx]);
    const allSameSha = new Set(items.map((x) => x.sha256)).size === 1;
    similarGroups.push({
      id: similarGroups.length + 1,
      items,
      minSimilarity: minSim,
      isAlsoExactDuplicate: allSameSha,
    });
  }

  return {
    items: enriched,
    exactGroups,
    exactGroupsCount: exactGroups.length,
    similarGroups,
    similarGroupsCount: similarGroups.length,
    similarityThresholdPercent,
    pairScores,
  };
}
