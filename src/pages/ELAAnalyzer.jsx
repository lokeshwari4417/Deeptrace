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
    <div className="space-y-6">
      <ModuleHeader
        icon={Layers}
        title="Error Level Analysis (ELA)"
        description="Compare the image against a known JPEG recompression pass to inspect compression error gradients."
        actions={
          activeImage && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleRun}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#7357E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6246D7] transition-colors cursor-pointer disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                {loading ? 'Processing ELA...' : data ? 'Re-run ELA' : 'Run ELA Analysis'}
              </button>
              {data && (
                <button
                  type="button"
                  onClick={() => downloadDataUrl(data.elaDataUrl, `${activeImage.name}_ela_q${data.quality}.png`)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF2] bg-white px-3.5 py-2 text-sm font-medium text-[#172033] hover:border-[#7357E8] hover:text-[#7357E8] transition-colors cursor-pointer"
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
        <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <div className="flex justify-between text-sm font-medium mb-2">
                <span className="text-[#172033]">JPEG Recompression Quality</span>
                <span className="font-mono font-bold text-[#7357E8]">{quality}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-[#7357E8] cursor-pointer"
              />
              <p className="mt-1 text-xs text-[#64748B]">Lower quality introduces stronger compression differences.</p>
            </div>

            <div>
              <div className="flex justify-between text-sm font-medium mb-2">
                <span className="text-[#172033]">Difference Amplification</span>
                <span className="font-mono font-bold text-[#7357E8]">{amplification}x</span>
              </div>
              <input
                type="range"
                min={1}
                max={50}
                value={amplification}
                onChange={(e) => setAmplification(Number(e.target.value))}
                className="w-full accent-[#7357E8] cursor-pointer"
              />
              <p className="mt-1 text-xs text-[#64748B]">Scales absolute RGB pixel differences for visibility.</p>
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
        <div className="space-y-5">
          {data.isNonJpegInput && (
            <div className="flex items-start gap-3 rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/10 p-4 text-xs sm:text-sm text-[#172033]">
              <AlertTriangle className="h-5 w-5 shrink-0 text-[#0284C7]" />
              <p>
                <strong>Non-JPEG Input ({activeImage.detectedFormat}):</strong> Because this file is not a JPEG,
                DeepTrace encodes the decoded Canvas pixels as a baseline JPEG at {data.quality}% quality and
                measures the error introduced by this single JPEG pass. Uniformly bright edges reflect high-frequency
                detail rather than prior JPEG re-saving.
              </p>
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">Mean Pixel Difference</span>
              <p className="mt-1 text-xl font-bold text-[#172033]">{data.stats.meanDifference}</p>
            </div>
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">Max Pixel Difference</span>
              <p className="mt-1 text-xl font-bold text-[#172033]">{data.stats.maxDifference}</p>
            </div>
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">High-Difference Pixels (&gt;12)</span>
              <p className="mt-1 text-xl font-bold text-[#7357E8]">{data.stats.highDifferencePercent}%</p>
            </div>
          </div>

          {/* Zoom Controls + Side by Side */}
          <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#172033]">Side-by-Side Comparison</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                  className="rounded-lg border border-[#E8EAF2] p-1.5 text-[#64748B] hover:text-[#172033] cursor-pointer"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="font-mono text-xs font-semibold text-[#172033] w-12 text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                  className="rounded-lg border border-[#E8EAF2] p-1.5 text-[#64748B] hover:text-[#172033] cursor-pointer"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="rounded-lg border border-[#E8EAF2] px-2.5 py-1 text-xs font-medium text-[#64748B] hover:text-[#172033] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 inline mr-1" />
                  Reset
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Original Image</p>
                <div className="overflow-auto rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] max-h-[420px] flex items-center justify-center p-2">
                  <img
                    src={data.originalDataUrl}
                    alt="Original"
                    style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
                    className="max-w-full transition-transform"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#7357E8]">
                  ELA Difference ({data.quality}% Quality, {data.amplification}x)
                </p>
                <div className="overflow-auto rounded-xl border border-[#E8EAF2] bg-[#0F172A] max-h-[420px] flex items-center justify-center p-2">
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

          <div className="rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] p-4 text-xs text-[#64748B] space-y-1.5">
            <p>
              <strong className="text-[#172033]">Interpreting Bright vs. Dark Regions:</strong> Darker areas indicate
              pixels that changed very little upon recompression (closer to local compression equilibrium). Brighter
              areas indicate larger compression residuals—commonly seen along sharp edges, high-contrast textures, or
              regions with a different compression history.
            </p>
            <p>
              <strong className="text-[#172033]">Important Limitation:</strong> ELA is <em>not</em> proof of image
              manipulation. Bright regions do not automatically mean an image is fake; natural textures, text, and
              multiple saves can produce high ELA values.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
