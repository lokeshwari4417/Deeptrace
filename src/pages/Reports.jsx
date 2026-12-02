import { useState } from 'react';
import { ClipboardCheck, FileDown, FileJson, Printer, Loader2 } from 'lucide-react';
import { useForensic } from '../context/ForensicContext';
import ModuleHeader from '../components/common/ModuleHeader';
import ImageUpload from '../components/upload/ImageUpload';
import EmptyState from '../components/common/EmptyState';
import ErrorAlert from '../components/common/ErrorAlert';
import { buildForensicReportPayload, exportForensicPdf } from '../services/reportService';
import { computeFileSha256 } from '../services/hashService';
import { downloadText, formatBytes, formatNumber, formatTimestamp } from '../utils/formatters';

const AVAILABLE_MODULES = [
  { key: 'metadata', label: 'Metadata & EXIF' },
  { key: 'ela', label: 'Error Level Analysis (ELA)' },
  { key: 'histogram', label: 'RGB Histogram' },
  { key: 'comparison', label: 'Image Comparison' },
  { key: 'noise', label: 'Noise Analysis' },
  { key: 'copyMove', label: 'Copy-Move Detection' },
  { key: 'duplicates', label: 'Duplicate Finder' },
];

export default function Reports() {
  const { activeImage, results, recordReportGenerated, addNotification } = useForensic();
  const [selectedModules, setSelectedModules] = useState(
    AVAILABLE_MODULES.map((m) => m.key)
  );
  const [notes, setNotes] = useState('');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);

  const toggleModule = (key) => {
    setSelectedModules((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleExportJson = async () => {
    if (!activeImage) return;
    setError(null);
    try {
      const sha256 = results.hash?.sha256 || (await computeFileSha256(activeImage.file));
      const payload = buildForensicReportPayload({
        activeImage,
        results,
        selectedModules,
        investigatorNotes: notes,
        sha256,
      });
      const safeName = activeImage.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      downloadText(JSON.stringify(payload, null, 2), `DeepTrace_Report_${safeName}.json`, 'application/json');
      recordReportGenerated();
      addNotification('success', 'JSON Report Exported', 'Structured forensic report downloaded.');
    } catch (err) {
      setError(err?.message || 'Failed to export JSON report.');
    }
  };

  const handleExportPdf = async () => {
    if (!activeImage) return;
    setExporting(true);
    setError(null);
    try {
      const sha256 = results.hash?.sha256 || (await computeFileSha256(activeImage.file));
      const payload = buildForensicReportPayload({
        activeImage,
        results,
        selectedModules,
        investigatorNotes: notes,
        sha256,
      });
      await exportForensicPdf(payload);
      recordReportGenerated();
      addNotification('success', 'PDF Report Exported', 'Forensic PDF report generated and downloaded.');
    } catch (err) {
      setError(err?.message || 'Failed to generate PDF report.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-7">
      <div className="no-print">
        <ModuleHeader
          icon={ClipboardCheck}
          title="Forensic Report Generator"
          description="Compile actual computed session findings into a verifiable PDF, JSON, or print-ready report."
          actions={
            activeImage && (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={exporting}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#E76F51] to-[#D85A75] px-5 py-3 text-[15px] sm:text-base font-bold text-white shadow-[0_8px_20px_-6px_rgba(231,111,81,0.45)] hover:opacity-95 cursor-pointer disabled:opacity-60"
                >
                  {exporting ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileDown className="h-5 w-5" />}
                  Export PDF
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#F0E6E2] bg-white px-4 py-3 text-[15px] font-semibold text-[#29242D] hover:border-[#E76F51] cursor-pointer"
                >
                  <FileJson className="h-4 w-4" />
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#F0E6E2] bg-white px-4 py-3 text-[15px] font-semibold text-[#29242D] hover:border-[#E76F51] cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  Print View
                </button>
              </div>
            )
          }
        />
      </div>

      <div className="no-print">
        <ImageUpload />
      </div>

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}

      {!activeImage && (
        <EmptyState
          icon={ClipboardCheck}
          title="No Active Image for Report"
          description="Upload an image and run one or more forensic modules to build a report."
        />
      )}

      {activeImage && (
        <div className="space-y-6 animate-card-enter">
          <div className="no-print rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] space-y-5">
            <h2 className="text-lg font-bold text-[#29242D]">Include Completed Modules</h2>
            <div className="flex flex-wrap gap-2.5">
              {AVAILABLE_MODULES.map((m) => {
                const hasResult = Boolean(results[m.key]);
                const checked = selectedModules.includes(m.key);
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => toggleModule(m.key)}
                    className={`rounded-xl px-3.5 py-2 text-sm font-semibold border transition-colors cursor-pointer ${
                      checked
                        ? 'border-[#E76F51] bg-[#FFF4EF] text-[#E76F51]'
                        : 'border-[#F0E6E2] bg-[#FFFBF8] text-[#77717D]'
                    }`}
                  >
                    {m.label} {hasResult ? '✓' : '(Not run)'}
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-[15px] font-bold text-[#29242D] mb-2">
                Investigator Observations (Optional)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Document any visual observations, chain-of-custody notes, or context..."
                className="w-full rounded-2xl border border-[#F0E6E2] bg-[#FFFBF8] p-3.5 text-[15px] text-[#29242D] focus:border-[#E76F51] focus:outline-none"
              />
            </div>
          </div>

          <div className="print-full rounded-[24px] border border-[#F0E6E2] bg-white p-7 sm:p-9 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] space-y-6">
            <div className="border-b border-[#F0E6E2] pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-2xl font-extrabold text-[#29242D]">DeepTrace Forensic Analysis Report</h2>
                <p className="text-sm text-[#77717D] mt-1">
                  Subject Loaded: {formatTimestamp(activeImage.uploadedAt)}
                </p>
              </div>
              <span className="inline-flex items-center rounded-full bg-[#F8DCE6] px-3.5 py-1 text-xs font-bold text-[#D85A75]">
                Local Session Evidence
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm sm:text-[15px]">
              <div>
                <p className="text-[#77717D]">Subject Filename</p>
                <p className="font-bold text-[#29242D]">{activeImage.name}</p>
              </div>
              <div>
                <p className="text-[#77717D]">Format / Dimensions / Size</p>
                <p className="font-bold text-[#29242D]">
                  {activeImage.detectedFormat} • {activeImage.width}×{activeImage.height} (
                  {formatNumber(activeImage.pixelCount)} px) • {formatBytes(activeImage.size)}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[#77717D]">SHA-256 Digest</p>
                <p className="font-mono text-sm font-bold text-[#29242D] break-all">
                  {results.hash?.sha256 || 'Will be computed automatically upon PDF/JSON export'}
                </p>
              </div>
            </div>

            {selectedModules.includes('metadata') && results.metadata && (
              <div className="space-y-2 border-t border-[#F0E6E2] pt-5 text-sm sm:text-[15px]">
                <h3 className="text-lg font-bold text-[#E76F51]">Metadata & EXIF Summary</h3>
                <p className="text-[#77717D]">
                  Camera: <strong className="text-[#29242D]">{results.metadata.cameraInfo.make} / {results.metadata.cameraInfo.model}</strong> •
                  Software: <strong className="text-[#29242D]">{results.metadata.cameraInfo.software}</strong> •
                  Capture Date: <strong className="text-[#29242D]">{results.metadata.cameraInfo.captureDate}</strong>
                </p>
              </div>
            )}

            {selectedModules.includes('ela') && results.ela && (
              <div className="space-y-2.5 border-t border-[#F0E6E2] pt-5 text-sm sm:text-[15px]">
                <h3 className="text-lg font-bold text-[#E76F51]">Error Level Analysis (ELA)</h3>
                <p className="text-[#77717D]">
                  Quality: {results.ela.quality}% • Amplification: {results.ela.amplification}x • Mean Diff:{' '}
                  {results.ela.stats.meanDifference} • High-Diff Pixels: {results.ela.stats.highDifferencePercent}%
                </p>
                <img src={results.ela.elaDataUrl} alt="ELA Output" className="max-h-56 rounded-xl border border-[#F0E6E2]" />
              </div>
            )}

            {selectedModules.includes('histogram') && results.histogram && (
              <div className="space-y-2 border-t border-[#F0E6E2] pt-5 text-sm sm:text-[15px]">
                <h3 className="text-lg font-bold text-[#E76F51]">RGB & Luminance Histogram</h3>
                <p className="text-[#77717D]">
                  Luminance Mean: {results.histogram.stats.luminance.mean} (StdDev: {results.histogram.stats.luminance.stdDev}) •
                  Shadow Clip: {results.histogram.stats.shadowClippedPercent}% • Highlight Clip: {results.histogram.stats.highlightClippedPercent}%
                </p>
              </div>
            )}

            {selectedModules.includes('comparison') && results.comparison && (
              <div className="space-y-2 border-t border-[#F0E6E2] pt-5 text-sm sm:text-[15px]">
                <h3 className="text-lg font-bold text-[#E76F51]">Image Comparison Findings</h3>
                <p className="text-[#77717D]">
                  Compared against: <strong className="text-[#29242D]">{results.comparison.imageB.name}</strong> •
                  MAE: {results.comparison.mae} • RMSE: {results.comparison.rmse} • SSIM: {results.comparison.ssim} •
                  Differing Pixels (&gt;{results.comparison.diffThreshold}): {results.comparison.differingPercent}%
                </p>
              </div>
            )}

            {selectedModules.includes('noise') && results.noise && (
              <div className="space-y-2.5 border-t border-[#F0E6E2] pt-5 text-sm sm:text-[15px]">
                <h3 className="text-lg font-bold text-[#E76F51]">Local Noise Residual Analysis</h3>
                <p className="text-[#77717D]">
                  Method: 3×3 {results.noise.method} • Mean Residual: {results.noise.stats.meanResidual} • StdDev:{' '}
                  {results.noise.stats.stdDevResidual}
                </p>
                <img src={results.noise.noiseDataUrl} alt="Noise Output" className="max-h-56 rounded-xl border border-[#F0E6E2]" />
              </div>
            )}

            {selectedModules.includes('copyMove') && results.copyMove && (
              <div className="space-y-2 border-t border-[#F0E6E2] pt-5 text-sm sm:text-[15px]">
                <h3 className="text-lg font-bold text-[#E76F51]">Copy-Move Candidate Detection</h3>
                <p className="text-[#77717D]">
                  Blocks Analyzed: {formatNumber(results.copyMove.blocksAnalyzed)} • Candidate Clusters:{' '}
                  {results.copyMove.candidates.length}
                </p>
              </div>
            )}

            {selectedModules.includes('duplicates') && results.duplicates && (
              <div className="space-y-2 border-t border-[#F0E6E2] pt-5 text-sm sm:text-[15px]">
                <h3 className="text-lg font-bold text-[#E76F51]">Duplicate Finder Summary</h3>
                <p className="text-[#77717D]">
                  Images Checked: {results.duplicates.items?.length || 0} • Exact SHA-256 Groups:{' '}
                  {results.duplicates.exactGroupsCount} • Visually Similar Groups: {results.duplicates.similarGroupsCount}
                </p>
              </div>
            )}

            {notes.trim() && (
              <div className="space-y-1.5 border-t border-[#F0E6E2] pt-5 text-sm sm:text-[15px]">
                <h3 className="text-lg font-bold text-[#29242D]">Investigator Observations</h3>
                <p className="text-[#77717D] whitespace-pre-wrap">{notes}</p>
              </div>
            )}

            <div className="rounded-2xl bg-[#FFF4EF]/70 border border-[#F0E6E2] p-4 text-sm text-[#77717D]">
              <strong className="text-[#29242D]">Disclaimer:</strong> All indicators in this report are computed
              directly from the uploaded image bytes and decoded pixel arrays. DeepTrace does not assign an
              authenticity verdict; forensic indicators require qualified expert interpretation.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
