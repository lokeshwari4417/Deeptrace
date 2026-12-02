import { loadCanvasFromSource, rgbaToGrayscale } from './imageProcessing';

/**
 * Runs block-based copy-move candidate detection in a dedicated Web Worker
 * so the main UI thread remains responsive. Supports progress updates and cancellation.
 */
export async function runCopyMoveDetection(
  imageDescriptor,
  { blockSize = 12, similarityThreshold = 0.94, maxDim = 512, onProgress, signal } = {}
) {
  if (!imageDescriptor?.objectUrl) {
    throw new Error('No image loaded for copy-move detection.');
  }

  const { canvas, ctx, width, height, originalWidth, originalHeight, scale } = await loadCanvasFromSource(
    imageDescriptor.objectUrl,
    maxDim
  );

  if (width < blockSize * 3 || height < blockSize * 3) {
    throw new Error('Image is too small for the selected copy-move block size.');
  }

  const imgData = ctx.getImageData(0, 0, width, height);
  const gray = rgbaToGrayscale(imgData.data, width, height);

  const workerResult = await new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../workers/copyMoveWorker.js', import.meta.url), {
      type: 'module',
    });

    const cleanup = () => {
      worker.terminate();
      if (signal) signal.removeEventListener('abort', onAbort);
    };

    const onAbort = () => {
      cleanup();
      reject(new Error('Copy-move analysis was cancelled by the user.'));
    };

    if (signal) {
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort);
    }

    worker.onmessage = (e) => {
      const { type, progress, result, error } = e.data;
      if (type === 'progress') {
        onProgress?.(progress);
      } else if (type === 'result') {
        cleanup();
        resolve(result);
      } else if (type === 'error') {
        cleanup();
        reject(new Error(error));
      }
    };

    worker.onerror = (err) => {
      cleanup();
      reject(new Error(err?.message || 'Web Worker execution error.'));
    };

    worker.postMessage({
      gray,
      width,
      height,
      blockSize,
      step: width > 380 ? 3 : 2,
      similarityThreshold,
    });
  });

  // Render detection overlay on a copy of the analysis canvas
  const overlayCanvas = document.createElement('canvas');
  overlayCanvas.width = width;
  overlayCanvas.height = height;
  const oCtx = overlayCanvas.getContext('2d');
  oCtx.drawImage(canvas, 0, 0);

  const palette = ['#E76F51', '#D85A75', '#A78BFA', '#249B72', '#E6A23C'];
  workerResult.candidates.forEach((cand, idx) => {
    const color = palette[idx % palette.length];
    oCtx.strokeStyle = color;
    oCtx.lineWidth = 2;
    oCtx.fillStyle = `${color}28`;

    oCtx.fillRect(cand.regionA.x, cand.regionA.y, cand.regionA.width, cand.regionA.height);
    oCtx.strokeRect(cand.regionA.x, cand.regionA.y, cand.regionA.width, cand.regionA.height);

    oCtx.fillRect(cand.regionB.x, cand.regionB.y, cand.regionB.width, cand.regionB.height);
    oCtx.strokeRect(cand.regionB.x, cand.regionB.y, cand.regionB.width, cand.regionB.height);

    // Connecting line between centers
    const cx1 = cand.regionA.x + cand.regionA.width / 2;
    const cy1 = cand.regionA.y + cand.regionA.height / 2;
    const cx2 = cand.regionB.x + cand.regionB.width / 2;
    const cy2 = cand.regionB.y + cand.regionB.height / 2;
    oCtx.beginPath();
    oCtx.setLineDash([4, 3]);
    oCtx.moveTo(cx1, cy1);
    oCtx.lineTo(cx2, cy2);
    oCtx.stroke();
    oCtx.setLineDash([]);
  });

  return {
    overlayDataUrl: overlayCanvas.toDataURL('image/png'),
    originalDataUrl: canvas.toDataURL('image/png'),
    candidates: workerResult.candidates,
    matchedPairsCount: workerResult.matchedPairsCount,
    blocksAnalyzed: workerResult.blocksAnalyzed,
    blockSize,
    similarityThreshold,
    analyzedWidth: width,
    analyzedHeight: height,
    originalWidth,
    originalHeight,
    wasResized: scale < 1,
  };
}
