import { jsPDF } from 'jspdf';
import { formatAspectRatio, formatBytes, formatNumber, formatTimestamp } from '../utils/formatters';

/**
 * Builds a clean, structured JSON forensic report from actual session data.
 * Never fabricates scores or labels an image as definitively genuine or fake.
 */
export function buildForensicReportPayload({
  activeImage,
  results,
  selectedModules,
  investigatorNotes = '',
  sha256 = null,
}) {
  if (!activeImage) {
    throw new Error('An active image is required to generate a forensic report.');
  }

  const modulesData = {};
  if (selectedModules.includes('metadata') && results.metadata) {
    modulesData.metadata = results.metadata;
  }
  if (selectedModules.includes('ela') && results.ela) {
    modulesData.ela = {
      quality: results.ela.quality,
      amplification: results.ela.amplification,
      isNonJpegInput: results.ela.isNonJpegInput,
      stats: results.ela.stats,
      elaDataUrl: results.ela.elaDataUrl,
    };
  }
  if (selectedModules.includes('histogram') && results.histogram) {
    modulesData.histogram = {
      analyzedWidth: results.histogram.analyzedWidth,
      analyzedHeight: results.histogram.analyzedHeight,
      stats: results.histogram.stats,
    };
  }
  if (selectedModules.includes('comparison') && results.comparison) {
    modulesData.comparison = {
      imageA: results.comparison.imageA,
      imageB: results.comparison.imageB,
      dimensionsDiffer: results.comparison.dimensionsDiffer,
      diffThreshold: results.comparison.diffThreshold,
      mae: results.comparison.mae,
      rmse: results.comparison.rmse,
      psnr: results.comparison.psnr,
      ssim: results.comparison.ssim,
      differingPercent: results.comparison.differingPercent,
      diffMapDataUrl: results.comparison.diffMapDataUrl,
    };
  }
  if (selectedModules.includes('noise') && results.noise) {
    modulesData.noise = {
      method: results.noise.method,
      amplification: results.noise.amplification,
      stats: results.noise.stats,
      noiseDataUrl: results.noise.noiseDataUrl,
    };
  }
  if (selectedModules.includes('copyMove') && results.copyMove) {
    modulesData.copyMove = {
      blockSize: results.copyMove.blockSize,
      similarityThreshold: results.copyMove.similarityThreshold,
      blocksAnalyzed: results.copyMove.blocksAnalyzed,
      matchedPairsCount: results.copyMove.matchedPairsCount,
      candidates: results.copyMove.candidates,
      overlayDataUrl: results.copyMove.overlayDataUrl,
    };
  }
  if (selectedModules.includes('duplicates') && results.duplicates) {
    modulesData.duplicates = {
      totalImagesChecked: results.duplicates.items?.length || 0,
      exactGroupsCount: results.duplicates.exactGroupsCount,
      similarGroupsCount: results.duplicates.similarGroupsCount,
      similarityThresholdPercent: results.duplicates.similarityThresholdPercent,
    };
  }

  return {
    reportTitle: 'DeepTrace Digital Image Forensic Report',
    generatedAt: new Date().toISOString(),
    subjectImage: {
      fileName: activeImage.name,
      detectedFormat: activeImage.detectedFormat,
      mimeType: activeImage.type,
      fileSize: formatBytes(activeImage.size),
      fileSizeBytes: activeImage.size,
      dimensions: `${activeImage.width} x ${activeImage.height}`,
      aspectRatio: formatAspectRatio(activeImage.width, activeImage.height),
      pixelCount: activeImage.pixelCount,
      sha256: sha256 || results.hash?.sha256 || 'Not computed in this session',
    },
    selectedModules,
    modules: modulesData,
    observations: investigatorNotes.trim() || 'No additional observations recorded.',
    limitationsAndDisclaimer:
      'Forensic indicators produced by DeepTrace (including ELA, noise residuals, histograms, perceptual hashes, and copy-move candidate regions) are technical measurements, not definitive proof of manipulation or authenticity. Results require qualified expert interpretation alongside chain-of-custody and contextual evidence.',
  };
}

/**
 * Generates and downloads a multi-section PDF report using jsPDF.
 */
export async function exportForensicPdf(payload) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const maxW = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (needed = 18) => {
    if (y + needed > 278) {
      doc.addPage();
      y = 18;
    }
  };

  const addHeading = (text) => {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(231, 111, 81); // #E76F51 Coral
    doc.text(text, margin, y);
    y += 2;
    doc.setDrawColor(240, 230, 226);
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;
  };

  const addKeyValue = (key, value) => {
    ensureSpace(8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(41, 36, 45);
    doc.text(`${key}:`, margin, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(119, 113, 125);
    const lines = doc.splitTextToSize(String(value ?? 'N/A'), maxW - 42);
    doc.text(lines, margin + 42, y);
    y += Math.max(5.5, lines.length * 4.5);
  };

  const addParagraph = (text) => {
    const lines = doc.splitTextToSize(String(text), maxW);
    ensureSpace(lines.length * 4.5 + 4);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(119, 113, 125);
    doc.text(lines, margin, y);
    y += lines.length * 4.5 + 3;
  };

  // Header Banner
  doc.setFillColor(231, 111, 81); // #E76F51 Coral
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text('DeepTrace – Digital Image Forensic Report', margin, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Generated: ${formatTimestamp(payload.generatedAt)}`, margin, 19);
  y = 35;

  // Subject Image Summary
  addHeading('1. Subject Image & Cryptographic Identity');
  addKeyValue('File Name', payload.subjectImage.fileName);
  addKeyValue('Format / MIME', `${payload.subjectImage.detectedFormat} (${payload.subjectImage.mimeType})`);
  addKeyValue('Dimensions', `${payload.subjectImage.dimensions} (${formatNumber(payload.subjectImage.pixelCount)} px)`);
  addKeyValue('File Size', `${payload.subjectImage.fileSize} (${payload.subjectImage.fileSizeBytes} bytes)`);
  addKeyValue('Aspect Ratio', payload.subjectImage.aspectRatio);
  addKeyValue('SHA-256 Hash', payload.subjectImage.sha256);
  y += 4;

  // Metadata
  if (payload.modules.metadata) {
    const m = payload.modules.metadata;
    addHeading('2. Metadata & EXIF Summary');
    addKeyValue('Camera Make / Model', `${m.cameraInfo.make} / ${m.cameraInfo.model}`);
    addKeyValue('Software', m.cameraInfo.software);
    addKeyValue('Capture Date', m.cameraInfo.captureDate);
    addKeyValue('Exposure', m.cameraInfo.exposureSummary);
    addKeyValue('Color Mode', m.fileInfo.colorMode);
    addKeyValue(
      'GPS Coordinates',
      m.gpsInfo.available ? `${m.gpsInfo.latitude}, ${m.gpsInfo.longitude}` : 'Not available'
    );
    y += 4;
  }

  // ELA
  if (payload.modules.ela) {
    const e = payload.modules.ela;
    addHeading('3. Error Level Analysis (ELA)');
    addKeyValue('Recompression Quality', `${e.quality}% (Amplification: ${e.amplification}x)`);
    addKeyValue('Mean Difference', e.stats.meanDifference);
    addKeyValue('Max Difference', e.stats.maxDifference);
    addKeyValue('High-Diff Pixels (>12)', `${e.stats.highDifferencePercent}%`);
    if (e.elaDataUrl) {
      ensureSpace(58);
      doc.addImage(e.elaDataUrl, 'PNG', margin, y, 72, 50, undefined, 'FAST');
      y += 54;
    }
  }

  // Histogram
  if (payload.modules.histogram) {
    const h = payload.modules.histogram;
    addHeading('4. RGB & Luminance Histogram Statistics');
    addKeyValue('Luminance Mean / StdDev', `${h.stats.luminance.mean} / ${h.stats.luminance.stdDev}`);
    addKeyValue('Red Mean / StdDev', `${h.stats.red.mean} / ${h.stats.red.stdDev}`);
    addKeyValue('Green Mean / StdDev', `${h.stats.green.mean} / ${h.stats.green.stdDev}`);
    addKeyValue('Blue Mean / StdDev', `${h.stats.blue.mean} / ${h.stats.blue.stdDev}`);
    addKeyValue(
      'Clipping (Shadows / Highlights)',
      `${h.stats.shadowClippedPercent}% / ${h.stats.highlightClippedPercent}%`
    );
    y += 4;
  }

  // Noise
  if (payload.modules.noise) {
    const n = payload.modules.noise;
    addHeading('5. Local Noise Residual Analysis');
    addKeyValue('Filter Method', `3x3 ${n.method} residual (Amplification: ${n.amplification}x)`);
    addKeyValue('Mean Residual', n.stats.meanResidual);
    addKeyValue('Residual StdDev', n.stats.stdDevResidual);
    addKeyValue('Max Residual', n.stats.maxResidual);
    if (n.noiseDataUrl) {
      ensureSpace(58);
      doc.addImage(n.noiseDataUrl, 'PNG', margin, y, 72, 50, undefined, 'FAST');
      y += 54;
    }
  }

  // Copy-Move
  if (payload.modules.copyMove) {
    const c = payload.modules.copyMove;
    addHeading('6. Copy-Move Candidate Detection');
    addKeyValue('Block Size / Threshold', `${c.blockSize}x${c.blockSize} / ${(c.similarityThreshold * 100).toFixed(0)}%`);
    addKeyValue('Blocks Analyzed', formatNumber(c.blocksAnalyzed));
    addKeyValue('Candidate Region Pairs', c.candidates.length);
    if (c.overlayDataUrl) {
      ensureSpace(58);
      doc.addImage(c.overlayDataUrl, 'PNG', margin, y, 72, 50, undefined, 'FAST');
      y += 54;
    }
  }

  // Comparison
  if (payload.modules.comparison) {
    const cmp = payload.modules.comparison;
    addHeading('7. Image Comparison Findings');
    addKeyValue('Compared Against', cmp.imageB.name);
    addKeyValue('MAE / RMSE', `${cmp.mae} / ${cmp.rmse}`);
    addKeyValue('SSIM / PSNR', `${cmp.ssim} / ${cmp.psnr}`);
    addKeyValue(`Differing Pixels (>${cmp.diffThreshold})`, `${cmp.differingPercent}%`);
    y += 4;
  }

  // Observations & Disclaimer
  addHeading('Observations & Expert Disclaimer');
  addParagraph(payload.observations);
  addParagraph(payload.limitationsAndDisclaimer);

  const safeName = payload.subjectImage.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  doc.save(`DeepTrace_Report_${safeName}.pdf`);
}
