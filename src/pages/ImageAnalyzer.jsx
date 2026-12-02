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
    <div className="space-y-6">
      <ModuleHeader
        icon={ScanSearch}
        title="Unified Image Analysis Workspace"
        description="Upload an image once and run core forensic checks or jump directly into specialized modules."
        actions={
          activeImage && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={runCoreSuite}
                disabled={runningSuite}
                className="inline-flex items-center gap-2 rounded-xl bg-[#7357E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6246D7] transition-colors cursor-pointer disabled:opacity-60"
              >
                {runningSuite ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                {runningSuite ? 'Running Core Suite...' : 'Run Core Forensic Suite'}
              </button>
              <button
                type="button"
                onClick={resetAnalysisResults}
                disabled={runningSuite}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF2] bg-white px-3.5 py-2 text-sm font-medium text-[#64748B] hover:text-[#172033] transition-colors cursor-pointer"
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
        <div className="flex items-center gap-3 rounded-xl border border-[#7357E8]/30 bg-[#7357E8]/5 px-4 py-3 text-sm font-medium text-[#7357E8]">
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
          <span>{currentStep}</span>
        </div>
      )}

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}

      {activeImage && (
        <>
          {/* Quick Module Status Grid */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {moduleCards.map((m) => {
              const Icon = m.icon;
              return (
                <Link
                  key={m.key}
                  to={m.path}
                  className="flex items-center justify-between rounded-2xl border border-[#E8EAF2] bg-white p-4 shadow-2xs hover:border-[#A78BFA] transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        m.done ? 'bg-[#16A34A]/10 text-[#16A34A]' : 'bg-[#7357E8]/10 text-[#7357E8]'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#172033]">{m.label}</p>
                      <p className="text-xs text-[#64748B]">
                        {m.done ? 'Completed in session' : 'Click to open'}
                      </p>
                    </div>
                  </div>
                  {m.done ? (
                    <CheckCircle2 className="h-5 w-5 text-[#16A34A] shrink-0" />
                  ) : (
                    <ArrowRight className="h-4 w-4 text-[#64748B] shrink-0" />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Live Session Summary of Computed Findings */}
          <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#172033]">Current Image Session Findings</h2>
              <Link to="/reports" className="text-xs font-semibold text-[#7357E8] hover:underline">
                Generate PDF / JSON Report →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 text-xs">
              <div className="rounded-xl bg-[#F8FAFC] p-3.5 border border-[#E8EAF2]">
                <p className="font-semibold text-[#172033]">File & Dimensions</p>
                <p className="mt-1 text-[#64748B]">
                  {activeImage.detectedFormat} • {activeImage.width}×{activeImage.height} (
                  {formatNumber(activeImage.pixelCount)} px) • {formatBytes(activeImage.size)}
                </p>
              </div>

              <div className="rounded-xl bg-[#F8FAFC] p-3.5 border border-[#E8EAF2]">
                <p className="font-semibold text-[#172033]">SHA-256 Digest</p>
                <p className="mt-1 font-mono text-[11px] text-[#64748B] break-all">
                  {results.hash?.sha256 || 'Not yet computed'}
                </p>
              </div>

              <div className="rounded-xl bg-[#F8FAFC] p-3.5 border border-[#E8EAF2]">
                <p className="font-semibold text-[#172033]">EXIF / Camera</p>
                <p className="mt-1 text-[#64748B]">
                  {results.metadata
                    ? `${results.metadata.cameraInfo.make} / ${results.metadata.cameraInfo.model}`
                    : 'Not yet extracted'}
                </p>
              </div>

              <div className="rounded-xl bg-[#F8FAFC] p-3.5 border border-[#E8EAF2]">
                <p className="font-semibold text-[#172033]">ELA Summary</p>
                <p className="mt-1 text-[#64748B]">
                  {results.ela
                    ? `Mean diff: ${results.ela.stats.meanDifference} • High-diff: ${results.ela.stats.highDifferencePercent}%`
                    : 'Not yet run'}
                </p>
              </div>

              <div className="rounded-xl bg-[#F8FAFC] p-3.5 border border-[#E8EAF2]">
                <p className="font-semibold text-[#172033]">Luminance Histogram</p>
                <p className="mt-1 text-[#64748B]">
                  {results.histogram
                    ? `Mean: ${results.histogram.stats.luminance.mean} • StdDev: ${results.histogram.stats.luminance.stdDev}`
                    : 'Not yet run'}
                </p>
              </div>

              <div className="rounded-xl bg-[#F8FAFC] p-3.5 border border-[#E8EAF2]">
                <p className="font-semibold text-[#172033]">Noise Residual</p>
                <p className="mt-1 text-[#64748B]">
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
