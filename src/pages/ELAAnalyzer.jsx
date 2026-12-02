import { useState } from 'react';
import { Layers, Play, Download, ZoomIn, ZoomOut, RotateCcw, AlertTriangle, Loader2 } from 'lucide-react';
import { useForensic } from '../context/ForensicContext';
import ModuleHeader from '../components/common/ModuleHeader';
import ImageUpload from '../components/upload/ImageUpload';
import ErrorAlert from '../components/common/ErrorAlert';
import EmptyState from '../components/common/EmptyState';
import { performELA } from '../services/elaService';
import { downloadDataUrl } from '../utils/formatters';

export default function ELAAnalyzer() {
  const { activeImage, results, recordModuleResult, addNotification } = useForensic();
  const [quality, setQuality] = useState(90);
  const [amplification, setAmplification] = useState(15);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const data = results.ela;

  const handleRun = async () => {
    if (!activeImage) return;
    setLoading(true);
    setError(null);
    try {
      const res = await performELA(activeImage, { quality, amplification });
      recordModuleResult('ela', res);
      addNotification('success', 'ELA Complete', `Recompressed at ${quality}% quality (${amplification}x scale).`);
    } catch (err) {
      setError(err?.message || 'ELA processing failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-7">
      <ModuleHeader
        icon={Layers}
        title="Error Level Analysis (ELA)"
        description="Compare the image against a known JPEG recompression pass to inspect compression error gradients."
        actions={
          activeImage && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleRun}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#E76F51] to-[#D85A75] px-5 py-3 text-[15px] sm:text-base font-bold text-white shadow-[0_8px_20px_-6px_rgba(231,111,81,0.45)] hover:opacity-95 transition-all cursor-pointer disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
                {loading ? 'Processing ELA...' : data ? 'Re-run ELA' : 'Run ELA Analysis'}
              </button>
              {data && (
                <button
                  type="button"
                  onClick={() => downloadDataUrl(data.elaDataUrl, `${activeImage.name}_ela_q${data.quality}.png`)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#F0E6E2] bg-white px-4 py-3 text-[15px] font-semibold text-[#29242D] hover:border-[#E76F51] hover:text-[#E76F51] transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  Download ELA
                </button>
              )}
            </div>
          )
        }
      />

      <ImageUpload />

      {activeImage && (
        <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)]">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <div className="flex justify-between text-[15px] font-semibold mb-2">
                <span className="text-[#29242D]">JPEG Recompression Quality</span>
                <span className="font-mono font-bold text-[#E76F51]">{quality}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-[#E76F51] cursor-pointer"
              />
              <p className="mt-1.5 text-sm text-[#77717D]">Lower quality introduces stronger compression differences.</p>
            </div>

            <div>
              <div className="flex justify-between text-[15px] font-semibold mb-2">
                <span className="text-[#29242D]">Difference Amplification</span>
                <span className="font-mono font-bold text-[#E76F51]">{amplification}x</span>
              </div>
              <input
                type="range"
                min={1}
                max={50}
                value={amplification}
                onChange={(e) => setAmplification(Number(e.target.value))}
                className="w-full accent-[#E76F51] cursor-pointer"
              />
              <p className="mt-1.5 text-sm text-[#77717D]">Scales absolute RGB pixel differences for visibility.</p>
            </div>
          </div>
        </div>
      )}

      {error && <ErrorAlert message={error} onRetry={handleRun} onDismiss={() => setError(null)} />}

      {!activeImage && (
        <EmptyState
          icon={Layers}
          title="No Image Selected"
          description="Upload an image above to perform Error Level Analysis."
        />
      )}

      {data && (
        <div className="space-y-6 animate-card-enter">
          {data.isNonJpegInput && (
            <div className="flex items-start gap-3 rounded-2xl border border-[#A78BFA]/40 bg-[#A78BFA]/10 p-4 text-sm sm:text-[15px] text-[#29242D]">
              <AlertTriangle className="h-5 w-5 shrink-0 text-[#A78BFA] mt-0.5" />
              <p>
                <strong>Non-JPEG Input ({activeImage.detectedFormat}):</strong> Because this file is not a JPEG,
                DeepTrace encodes the decoded Canvas pixels as a baseline JPEG at {data.quality}% quality and
                measures the error introduced by this single JPEG pass. Uniformly bright edges reflect high-frequency
                detail rather than prior JPEG re-saving.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">Mean Pixel Difference</span>
              <p className="mt-1.5 text-3xl font-extrabold text-[#29242D]">{data.stats.meanDifference}</p>
            </div>
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">Max Pixel Difference</span>
              <p className="mt-1.5 text-3xl font-extrabold text-[#29242D]">{data.stats.maxDifference}</p>
            </div>
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">High-Difference Pixels (&gt;12)</span>
              <p className="mt-1.5 text-3xl font-extrabold text-[#E76F51]">{data.stats.highDifferencePercent}%</p>
            </div>
          </div>

          <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-[#29242D]">Side-by-Side Comparison</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                  className="rounded-xl border border-[#F0E6E2] p-2 text-[#77717D] hover:text-[#29242D] cursor-pointer"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="font-mono text-sm font-bold text-[#29242D] w-14 text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                  className="rounded-xl border border-[#F0E6E2] p-2 text-[#77717D] hover:text-[#29242D] cursor-pointer"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="rounded-xl border border-[#F0E6E2] px-3 py-2 text-sm font-semibold text-[#77717D] hover:text-[#29242D] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4 inline mr-1" />
                  Reset
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#77717D]">Original Image</p>
                <div className="overflow-auto rounded-2xl border border-[#F0E6E2] bg-[#FFFBF8] max-h-[420px] flex items-center justify-center p-2">
                  <img
                    src={data.originalDataUrl}
                    alt="Original"
                    style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
                    className="max-w-full transition-transform"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#E76F51]">
                  ELA Difference ({data.quality}% Quality, {data.amplification}x)
                </p>
                <div className="overflow-auto rounded-2xl border border-[#F0E6E2] bg-[#29242D] max-h-[420px] flex items-center justify-center p-2">
                  <img
                    src={data.elaDataUrl}
                    alt="ELA Output"
                    style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
                    className="max-w-full transition-transform"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#F0E6E2] bg-[#FFF4EF]/60 p-5 text-sm text-[#77717D] space-y-2">
            <p>
              <strong className="text-[#29242D]">Interpreting Bright vs. Dark Regions:</strong> Darker areas indicate
              pixels that changed very little upon recompression (closer to local compression equilibrium). Brighter
              areas indicate larger compression residuals—commonly seen along sharp edges, high-contrast textures, or
              regions with a different compression history.
            </p>
            <p>
              <strong className="text-[#29242D]">Important Limitation:</strong> ELA is <em>not</em> proof of image
              manipulation. Bright regions do not automatically mean an image is fake; natural textures, text, and
              multiple saves can produce high ELA values.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
