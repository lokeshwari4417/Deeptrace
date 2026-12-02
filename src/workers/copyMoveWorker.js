/**
 * Web Worker for block-based Copy-Move Candidate Detection.
 * Uses overlapping block feature extraction + lexicographical sorting + spatial filtering.
 */

export function detectCopyMoveInGrayscale({
  gray,
  width,
  height,
  blockSize = 12,
  step = 3,
  similarityThreshold = 0.94,
  minVariance = 35,
  onProgress = null,
}) {
  const half = Math.floor(blockSize / 2);
  const minSpatialDist = Math.max(blockSize * 2.5, 24);
  const minSpatialDistSq = minSpatialDist * minSpatialDist;

  // 1. Extract overlapping blocks with sufficient texture (variance >= minVariance)
  const blocks = [];
  const totalRows = Math.max(1, Math.floor((height - blockSize) / step) + 1);

  for (let y = 0, rowIdx = 0; y <= height - blockSize; y += step, rowIdx++) {
    for (let x = 0; x <= width - blockSize; x += step) {
      let sum = 0;
      let q1 = 0;
      let q2 = 0;
      let q3 = 0;
      let q4 = 0;
      const n = blockSize * blockSize;

      for (let dy = 0; dy < blockSize; dy++) {
        const rowOffset = (y + dy) * width + x;
        for (let dx = 0; dx < blockSize; dx++) {
          const val = gray[rowOffset + dx];
          sum += val;
          if (dy < half && dx < half) q1 += val;
          else if (dy < half && dx >= half) q2 += val;
          else if (dy >= half && dx < half) q3 += val;
          else q4 += val;
        }
      }

      const mean = sum / n;
      let varSum = 0;
      for (let dy = 0; dy < blockSize; dy++) {
        const rowOffset = (y + dy) * width + x;
        for (let dx = 0; dx < blockSize; dx++) {
          const d = gray[rowOffset + dx] - mean;
          varSum += d * d;
        }
      }
      const variance = varSum / n;
      if (variance < minVariance) continue;

      const qArea = half * half || 1;
      const stdDev = Math.sqrt(variance);
      // Zero-mean normalized quadrant & gradient features
      const f1 = (q1 / qArea - mean) / (stdDev + 1);
      const f2 = (q2 / qArea - mean) / (stdDev + 1);
      const f3 = (q3 / qArea - mean) / (stdDev + 1);
      const f4 = (q4 / qArea - mean) / (stdDev + 1);
      const horizGrad = (q2 + q4 - (q1 + q3)) / (2 * qArea * (stdDev + 1));
      const vertGrad = (q3 + q4 - (q1 + q2)) / (2 * qArea * (stdDev + 1));

      blocks.push({
        x,
        y,
        mean,
        stdDev,
        features: [f1, f2, f3, f4, horizGrad, vertGrad],
      });
    }

    if (onProgress && rowIdx % 12 === 0) {
      onProgress(Math.min(45, Math.round((rowIdx / totalRows) * 45)));
    }
  }

  if (blocks.length < 2) {
    return { candidates: [], matchedPairsCount: 0, blocksAnalyzed: blocks.length };
  }

  // 2. Lexicographical sort by first 3 features + mean
  blocks.sort((a, b) => {
    for (let i = 0; i < 4; i++) {
      const diff = a.features[i] - b.features[i];
      if (Math.abs(diff) > 0.05) return diff;
    }
    return a.mean - b.mean;
  });

  if (onProgress) onProgress(55);

  // 3. Compare adjacent entries in sorted list and verify actual normalized pixel correlation
  const maxDistance = 1 - similarityThreshold; // e.g., 0.94 -> 0.06
  const rawMatches = [];
  const searchWindow = 10;

  for (let i = 0; i < blocks.length; i++) {
    const a = blocks[i];
    for (let j = i + 1; j < Math.min(blocks.length, i + searchWindow); j++) {
      const b = blocks[j];

      // Quick feature-space rejection
      if (Math.abs(a.mean - b.mean) > 18 || Math.abs(a.stdDev - b.stdDev) > 15) continue;

      const dx = a.x - b.x;
      const dy = a.y - b.y;
      if (dx * dx + dy * dy < minSpatialDistSq) continue;

      let featDistSq = 0;
      for (let f = 0; f < 6; f++) {
        const d = a.features[f] - b.features[f];
        featDistSq += d * d;
      }
      if (featDistSq > 0.35) continue;

      // Exact block Mean Absolute Difference normalized by 255
      let mad = 0;
      for (let r = 0; r < blockSize; r++) {
        const rowA = (a.y + r) * width + a.x;
        const rowB = (b.y + r) * width + b.x;
        for (let c = 0; c < blockSize; c++) {
          mad += Math.abs(gray[rowA + c] - gray[rowB + c]);
        }
      }
      const normDiff = mad / (blockSize * blockSize * 255);
      if (normDiff <= maxDistance) {
        rawMatches.push({
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          similarity: Number((1 - normDiff).toFixed(4)),
        });
      }
    }

    if (onProgress && i % 400 === 0) {
      onProgress(55 + Math.round((i / blocks.length) * 35));
    }
  }

  // 4. Cluster nearby shift vectors to remove isolated noise and form candidate regions
  const shiftClusters = new Map();
  const quantize = 6;
  for (const m of rawMatches) {
    // Normalize shift direction
    let sx = m.x2 - m.x1;
    let sy = m.y2 - m.y1;
    let p1 = { x: m.x1, y: m.y1 };
    let p2 = { x: m.x2, y: m.y2 };
    if (sx < 0 || (sx === 0 && sy < 0)) {
      sx = -sx;
      sy = -sy;
      p1 = { x: m.x2, y: m.y2 };
      p2 = { x: m.x1, y: m.y1 };
    }
    const key = `${Math.round(sx / quantize)}:${Math.round(sy / quantize)}`;
    if (!shiftClusters.has(key)) shiftClusters.set(key, []);
    shiftClusters.get(key).push({ p1, p2, similarity: m.similarity });
  }

  const candidates = [];
  for (const [, group] of shiftClusters.entries()) {
    if (group.length < 3) continue; // Filter weak isolated matches

    let minX1 = Infinity, minY1 = Infinity, maxX1 = -Infinity, maxY1 = -Infinity;
    let minX2 = Infinity, minY2 = Infinity, maxX2 = -Infinity, maxY2 = -Infinity;
    let simSum = 0;

    for (const item of group) {
      minX1 = Math.min(minX1, item.p1.x);
      minY1 = Math.min(minY1, item.p1.y);
      maxX1 = Math.max(maxX1, item.p1.x + blockSize);
      maxY1 = Math.max(maxY1, item.p1.y + blockSize);

      minX2 = Math.min(minX2, item.p2.x);
      minY2 = Math.min(minY2, item.p2.y);
      maxX2 = Math.max(maxX2, item.p2.x + blockSize);
      maxY2 = Math.max(maxY2, item.p2.y + blockSize);

      simSum += item.similarity;
    }

    candidates.push({
      id: candidates.length + 1,
      matchCount: group.length,
      avgSimilarity: Number(((simSum / group.length) * 100).toFixed(2)),
      regionA: { x: minX1, y: minY1, width: maxX1 - minX1, height: maxY1 - minY1 },
      regionB: { x: minX2, y: minY2, width: maxX2 - minX2, height: maxY2 - minY2 },
    });
  }

  candidates.sort((a, b) => b.matchCount - a.matchCount);
  if (onProgress) onProgress(100);

  return {
    candidates: candidates.slice(0, 20),
    matchedPairsCount: rawMatches.length,
    blocksAnalyzed: blocks.length,
  };
}

if (typeof self !== 'undefined' && typeof self.onmessage !== 'undefined') {
  self.onmessage = (event) => {
    try {
      const payload = event.data;
      const result = detectCopyMoveInGrayscale({
        ...payload,
        onProgress: (progress) => self.postMessage({ type: 'progress', progress }),
      });
      self.postMessage({ type: 'result', result });
    } catch (err) {
      self.postMessage({ type: 'error', error: err?.message || 'Copy-move worker failed.' });
    }
  };
}
