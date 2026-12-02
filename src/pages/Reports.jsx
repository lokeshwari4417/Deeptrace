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
    <div className="space-y-6">
      <div className="no-print">
        <ModuleHeader
          icon={ClipboardCheck}
          title="Forensic Report Generator"
          description="Compile actual computed session findings into a verifiable PDF, JSON, or print-ready report."
          actions={
            activeImage && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={exporting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#7357E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6246D7] cursor-pointer disabled:opacity-60"
                >
                  {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
                  Export PDF
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF2] bg-white px-3.5 py-2 text-sm font-semibold text-[#172033] hover:border-[#7357E8] cursor-pointer"
                >
                  <FileJson className="h-4 w-4" />
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF2] bg-white px-3.5 py-2 text-sm font-semibold text-[#172033] hover:border-[#7357E8] cursor-pointer"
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
        <div className="space-y-6">
          {/* Module Selector & Notes (hidden in print) */}
          <div className="no-print rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-bold text-[#172033]">Include Completed Modules</h2>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_MODULES.map((m) => {
                const hasResult = Boolean(results[m.key]);
                const checked = selectedModules.includes(m.key);
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => toggleModule(m.key)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                      checked
                        ? 'border-[#7357E8] bg-[#7357E8]/10 text-[#7357E8]'
                        : 'border-[#E8EAF2] bg-[#F8FAFC] text-[#64748B]'
                    }`}
                  >
                    {m.label} {hasResult ? '✓' : '(Not run)'}
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-sm font-bold text-[#172033] mb-1.5">
                Investigator Observations (Optional)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Document any visual observations, chain-of-custody notes, or context..."
                className="w-full rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] p-3 text-sm text-[#172033] focus:border-[#7357E8] focus:outline-none"
              />
            </div>
          </div>

          {/* Print-friendly Preview Sheet */}
          <div className="print-full rounded-2xl border border-[#E8EAF2] bg-white p-6 sm:p-8 shadow-2xs space-y-6">
            <div className="border-b border-[#E8EAF2] pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-[#172033]">DeepTrace Forensic Analysis Report</h2>
                <p className="text-xs text-[#64748B]">
                  Subject Loaded: {formatTimestamp(activeImage.uploadedAt)}
                </p>
              </div>
              <span className="inline-flex items-center rounded-full bg-[#7357E8]/10 px-3 py-1 text-xs font-semibold text-[#7357E8]">
                Local Session Evidence
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div>
                <p className="text-[#64748B]">Subject Filename</p>
                <p className="font-semibold text-[#172033]">{activeImage.name}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Format / Dimensions / Size</p>
                <p className="font-semibold text-[#172033]">
                  {activeImage.detectedFormat} • {activeImage.width}×{activeImage.height} ({formatNumber(activeImage.pixelCount)} px) • {formatBytes(activeImage.size)}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[#64748B]">SHA-256 Digest</p>
                <p className="font-mono font-semibold text-[#172033] break-all">
                  {results.hash?.sha256 || 'Will be computed automatically upon PDF/JSON export'}
                </p>
              </div>
            </div>

            {selectedModules.includes('metadata') && results.metadata && (
              <div className="space-y-2 border-t border-[#E8EAF2] pt-4 text-xs">
                <h3 className="text-sm font-bold text-[#7357E8]">Metadata & EXIF Summary</h3>
                <p className="text-[#64748B]">
                  Camera: <strong className="text-[#172033]">{results.metadata.cameraInfo.make} / {results.metadata.cameraInfo.model}</strong> •
                  Software: <strong className="text-[#172033]">{results.metadata.cameraInfo.software}</strong> •
                  Capture Date: <strong className="text-[#172033]">{results.metadata.cameraInfo.captureDate}</strong>
                </p>
              </div>
            )}

            {selectedModules.includes('ela') && results.ela && (
              <div className="space-y-2 border-t border-[#E8EAF2] pt-4 text-xs">
                <h3 className="text-sm font-bold text-[#7357E8]">Error Level Analysis (ELA)</h3>
                <p className="text-[#64748B]">
                  Quality: {results.ela.quality}% • Amplification: {results.ela.amplification}x • Mean Diff:{' '}
                  {results.ela.stats.meanDifference} • High-Diff Pixels: {results.ela.stats.highDifferencePercent}%
                </p>
                <img src={results.ela.elaDataUrl} alt="ELA Output" className="max-h-52 rounded-lg border border-[#E8EAF2]" />
              </div>
            )}

            {selectedModules.includes('histogram') && results.histogram && (
              <div className="space-y-2 border-t border-[#E8EAF2] pt-4 text-xs">
                <h3 className="text-sm font-bold text-[#7357E8]">RGB & Luminance Histogram</h3>
                <p className="text-[#64748B]">
                  Luminance Mean: {results.histogram.stats.luminance.mean} (StdDev: {results.histogram.stats.luminance.stdDev}) •
                  Shadow Clip: {results.histogram.stats.shadowClippedPercent}% • Highlight Clip: {results.histogram.stats.highlightClippedPercent}%
                </p>
              </div>
            )}

            {selectedModules.includes('noise') && results.noise && (
              <div className="space-y-2 border-t border-[#E8EAF2] pt-4 text-xs">
                <h3 className="text-sm font-bold text-[#7357E8]">Local Noise Residual Analysis</h3>
                <p className="text-[#64748B]">
                  Method: 3×3 {results.noise.method} • Mean Residual: {results.noise.stats.meanResidual} • StdDev:{' '}
                  {results.noise.stats.stdDevResidual}
                </p>
                <img src={results.noise.noiseDataUrl} alt="Noise Output" className="max-h-52 rounded-lg border border-[#E8EAF2]" />
              </div>
            )}

            {selectedModules.includes('copyMove') && results.copyMove && (
              <div className="space-y-2 border-t border-[#E8EAF2] pt-4 text-xs">
                <h3 className="text-sm font-bold text-[#7357E8]">Copy-Move Candidate Detection</h3>
                <p className="text-[#64748B]">
                  Blocks Analyzed: {formatNumber(results.copyMove.blocksAnalyzed)} • Candidate Clusters:{' '}
                  {results.copyMove.candidates.length}
                </p>
              </div>
            )}

            {notes.trim() && (
              <div className="space-y-1 border-t border-[#E8EAF2] pt-4 text-xs">
                <h3 className="text-sm font-bold text-[#172033]">Investigator Observations</h3>
                <p className="text-[#64748B] whitespace-pre-wrap">{notes}</p>
              </div>
            )}

            <div className="rounded-xl bg-[#F8FAFC] border border-[#E8EAF2] p-3.5 text-[11px] text-[#64748B]">
              <strong className="text-[#172033]">Disclaimer:</strong> All indicators in this report are computed
              directly from the uploaded image bytes and decoded pixel arrays. DeepTrace does not assign an
              authenticity verdict; forensic indicators require qualified expert interpretation.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
