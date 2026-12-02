import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ScanSearch,
  Play,
  RotateCcw,
  CheckCircle2,
  Loader2,
  ArrowRight,
  FileText,
  Layers,
  BarChart3,
  Activity,
  Fingerprint,
  CopyCheck,
  ZoomIn,
  ClipboardCheck,
} from 'lucide-react';
import { useForensic } from '../context/ForensicContext';
import ModuleHeader from '../components/common/ModuleHeader';
import ImageUpload from '../components/upload/ImageUpload';
import ErrorAlert from '../components/common/ErrorAlert';
import { analyzeImageMetadata } from '../services/metadataService';
import { performELA } from '../services/elaService';
import { analyzeHistogram } from '../services/histogramService';
import { analyzeNoise } from '../services/noiseService';
import { computeFileSha256 } from '../services/hashService';
import { formatBytes, formatNumber } from '../utils/formatters';

export default function ImageAnalyzer() {
  const { activeImage, results, recordModuleResult, resetAnalysisResults, addNotification } = useForensic();
  const [runningSuite, setRunningSuite] = useState(false);
  const [currentStep, setCurrentStep] = useState('');
  const [error, setError] = useState(null);

  const runCoreSuite = async () => {
    if (!activeImage) return;
    setRunningSuite(true);
    setError(null);
    try {
      setCurrentStep('Computing SHA-256 hash...');
      const sha256 = await computeFileSha256(activeImage.file);
      recordModuleResult('hash', { sha256, fileName: activeImage.name, fileSize: activeImage.size });

      setCurrentStep('Extracting EXIF & file metadata...');
      const meta = await analyzeImageMetadata(activeImage);
      recordModuleResult('metadata', meta);

      setCurrentStep('Running Error Level Analysis (ELA)...');
      const ela = await performELA(activeImage, { quality: 90, amplification: 15 });
      recordModuleResult('ela', ela);

      setCurrentStep('Computing RGB & luminance histograms...');
      const hist = await analyzeHistogram(activeImage);
      recordModuleResult('histogram', hist);

      setCurrentStep('Computing 3x3 local noise residuals...');
      const noise = await analyzeNoise(activeImage, { method: 'median', amplification: 12 });
      recordModuleResult('noise', noise);

      addNotification('success', 'Core Suite Complete', 'SHA-256, Metadata, ELA, Histogram, and Noise completed.');
    } catch (err) {
      setError(err?.message || 'Core suite encountered an error.');
    } finally {
      setRunningSuite(false);
      setCurrentStep('');
    }
  };

  const moduleCards = [
    { key: 'hash', label: 'SHA-256 Hash', path: '/hash', icon: Fingerprint, done: Boolean(results.hash) },
    { key: 'metadata', label: 'Metadata & EXIF', path: '/metadata', icon: FileText, done: Boolean(results.metadata) },
    { key: 'ela', label: 'Error Level Analysis', path: '/ela', icon: Layers, done: Boolean(results.ela) },
    { key: 'histogram', label: 'RGB Histogram', path: '/histogram', icon: BarChart3, done: Boolean(results.histogram) },
    { key: 'noise', label: 'Noise Residual', path: '/noise', icon: Activity, done: Boolean(results.noise) },
    { key: 'copyMove', label: 'Copy-Move Detection', path: '/copy-move', icon: CopyCheck, done: Boolean(results.copyMove) },
    { key: 'inspector', label: 'Pixel Inspector', path: '/inspector', icon: ZoomIn, done: false },
    { key: 'reports', label: 'Export Report', path: '/reports', icon: ClipboardCheck, done: false },
  ];

  return (
    <div className="space-y-7">
      <ModuleHeader
        icon={ScanSearch}
        title="Unified Image Analysis Workspace"
        description="Upload an image once and run core forensic checks or jump directly into specialized modules."
        actions={
          activeImage && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={runCoreSuite}
                disabled={runningSuite}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#E76F51] to-[#D85A75] px-5 py-3 text-[15px] sm:text-base font-bold text-white shadow-[0_8px_20px_-6px_rgba(231,111,81,0.45)] hover:opacity-95 transition-all cursor-pointer disabled:opacity-60"
              >
                {runningSuite ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
                {runningSuite ? 'Running Core Suite...' : 'Run Core Forensic Suite'}
              </button>
              <button
                type="button"
                onClick={resetAnalysisResults}
                disabled={runningSuite}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#F0E6E2] bg-white px-4 py-3 text-[15px] font-semibold text-[#77717D] hover:text-[#29242D] hover:border-[#E76F51]/40 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Results
              </button>
            </div>
          )
        }
      />

      <ImageUpload />

      {runningSuite && (
        <div className="flex items-center gap-3 rounded-2xl border border-[#E76F51]/30 bg-[#FFF4EF] px-5 py-4 text-base font-semibold text-[#E76F51] animate-card-enter">
          <Loader2 className="h-5 w-5 animate-spin shrink-0" />
          <span>{currentStep}</span>
        </div>
      )}

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}

      {activeImage && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {moduleCards.map((m) => {
              const Icon = m.icon;
              return (
                <Link
                  key={m.key}
                  to={m.path}
                  className="group flex items-center justify-between rounded-[22px] border border-[#F0E6E2] bg-white p-5 shadow-[0_6px_22px_-8px_rgba(41,36,45,0.06)] hover:-translate-y-0.5 hover:border-[#E76F51]/50 transition-all"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                        m.done ? 'bg-[#249B72]/15 text-[#249B72]' : 'bg-[#FFF4EF] text-[#E76F51]'
                      }`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-[17px] font-bold text-[#29242D] group-hover:text-[#E76F51] transition-colors">
                        {m.label}
                      </p>
                      <p className="text-sm text-[#77717D]">
                        {m.done ? 'Completed in session' : 'Click to open'}
                      </p>
                    </div>
                  </div>
                  {m.done ? (
                    <CheckCircle2 className="h-5 w-5 text-[#249B72] shrink-0" />
                  ) : (
                    <ArrowRight className="h-5 w-5 text-[#77717D] group-hover:text-[#E76F51] shrink-0" />
                  )}
                </Link>
              );
            })}
          </div>

          <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl sm:text-[23px] font-bold text-[#29242D]">Current Image Session Findings</h2>
              <Link to="/reports" className="text-sm sm:text-base font-bold text-[#E76F51] hover:underline">
                Generate PDF / JSON Report →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 text-sm sm:text-[15px]">
              <div className="rounded-2xl bg-[#FFFBF8] p-4 border border-[#F0E6E2]">
                <p className="font-bold text-[#29242D]">File & Dimensions</p>
                <p className="mt-1.5 text-[#77717D]">
                  {activeImage.detectedFormat} • {activeImage.width}×{activeImage.height} (
                  {formatNumber(activeImage.pixelCount)} px) • {formatBytes(activeImage.size)}
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFFBF8] p-4 border border-[#F0E6E2]">
                <p className="font-bold text-[#29242D]">SHA-256 Digest</p>
                <p className="mt-1.5 font-mono text-xs text-[#77717D] break-all">
                  {results.hash?.sha256 || 'Not yet computed'}
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFFBF8] p-4 border border-[#F0E6E2]">
                <p className="font-bold text-[#29242D]">EXIF / Camera</p>
                <p className="mt-1.5 text-[#77717D]">
                  {results.metadata
                    ? `${results.metadata.cameraInfo.make} / ${results.metadata.cameraInfo.model}`
                    : 'Not yet extracted'}
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFFBF8] p-4 border border-[#F0E6E2]">
                <p className="font-bold text-[#29242D]">ELA Summary</p>
                <p className="mt-1.5 text-[#77717D]">
                  {results.ela
                    ? `Mean diff: ${results.ela.stats.meanDifference} • High-diff: ${results.ela.stats.highDifferencePercent}%`
                    : 'Not yet run'}
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFFBF8] p-4 border border-[#F0E6E2]">
                <p className="font-bold text-[#29242D]">Luminance Histogram</p>
                <p className="mt-1.5 text-[#77717D]">
                  {results.histogram
                    ? `Mean: ${results.histogram.stats.luminance.mean} • StdDev: ${results.histogram.stats.luminance.stdDev}`
                    : 'Not yet run'}
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFFBF8] p-4 border border-[#F0E6E2]">
                <p className="font-bold text-[#29242D]">Noise Residual</p>
                <p className="mt-1.5 text-[#77717D]">
                  {results.noise
                    ? `Mean: ${results.noise.stats.meanResidual} • StdDev: ${results.noise.stats.stdDevResidual}`
                    : 'Not yet run'}
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
