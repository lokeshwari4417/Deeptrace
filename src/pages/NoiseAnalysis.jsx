import { useState } from 'react';
import { Activity, Play, Download, Loader2 } from 'lucide-react';
import { useForensic } from '../context/ForensicContext';
import ModuleHeader from '../components/common/ModuleHeader';
import ImageUpload from '../components/upload/ImageUpload';
import ErrorAlert from '../components/common/ErrorAlert';
import EmptyState from '../components/common/EmptyState';
import { analyzeNoise } from '../services/noiseService';
import { downloadDataUrl } from '../utils/formatters';

export default function NoiseAnalysis() {
  const { activeImage, results, recordModuleResult, addNotification } = useForensic();
  const [method, setMethod] = useState('median');
  const [amplification, setAmplification] = useState(12);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const data = results.noise;

  const handleRun = async () => {
    if (!activeImage) return;
    setLoading(true);
    setError(null);
    try {
      const res = await analyzeNoise(activeImage, { method, amplification });
      recordModuleResult('noise', res);
      addNotification('success', 'Noise Analysis Complete', `3x3 ${method} residual computed.`);
    } catch (err) {
      setError(err?.message || 'Noise analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-7">
      <ModuleHeader
        icon={Activity}
        title="Noise Residual Analysis"
        description="Extract local high-frequency noise residuals using 3x3 neighborhood median or mean smoothing."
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
                {loading ? 'Analyzing Noise...' : data ? 'Re-run Noise Analysis' : 'Analyze Noise'}
              </button>
              {data && (
                <button
                  type="button"
                  onClick={() => downloadDataUrl(data.noiseDataUrl, `${activeImage.name}_noise_${data.method}.png`)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#F0E6E2] bg-white px-4 py-3 text-[15px] font-semibold text-[#29242D] hover:border-[#E76F51] hover:text-[#E76F51] transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  Download Residual
                </button>
              )}
            </div>
          )
        }
      />

      <ImageUpload />

      {activeImage && (
        <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="block text-[15px] font-semibold text-[#29242D] mb-2.5">Smoothing Filter Method</label>
            <div className="flex gap-2.5">
              {[
                { id: 'median', label: '3×3 Median Residual' },
                { id: 'mean', label: '3×3 Mean Residual' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMethod(opt.id)}
                  className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                    method === opt.id
                      ? 'bg-[#E76F51] text-white shadow-xs'
                      : 'border border-[#F0E6E2] bg-[#FFFBF8] text-[#77717D] hover:text-[#29242D]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[15px] font-semibold mb-2">
              <span className="text-[#29242D]">Residual Amplification</span>
              <span className="font-mono font-bold text-[#E76F51]">{amplification}x</span>
            </div>
            <input
              type="range"
              min={1}
              max={40}
              value={amplification}
              onChange={(e) => setAmplification(Number(e.target.value))}
              className="w-full accent-[#E76F51] cursor-pointer"
            />
          </div>
        </div>
      )}

      {error && <ErrorAlert message={error} onRetry={handleRun} onDismiss={() => setError(null)} />}

      {!activeImage && (
        <EmptyState
          icon={Activity}
          title="No Image Selected"
          description="Upload an image above to visualize its local noise residual."
        />
      )}

      {data && (
        <div className="space-y-6 animate-card-enter">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">Mean Residual</span>
              <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#29242D]">{data.stats.meanResidual}</p>
            </div>
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">Residual Std Dev</span>
              <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#E76F51]">{data.stats.stdDevResidual}</p>
            </div>
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">Max Residual</span>
              <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#29242D]">{data.stats.maxResidual}</p>
            </div>
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">Filter Mode</span>
              <p className="mt-1.5 text-xl sm:text-2xl font-extrabold capitalize text-[#29242D]">3×3 {data.method}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)]">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#77717D]">Original Image</p>
              <div className="overflow-hidden rounded-2xl border border-[#F0E6E2] bg-[#FFFBF8] flex items-center justify-center max-h-96 p-2">
                <img src={activeImage.objectUrl} alt="Original" className="max-h-92 object-contain" />
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#E76F51]">
                Noise Residual ({data.amplification}x)
              </p>
              <div className="overflow-hidden rounded-2xl border border-[#F0E6E2] bg-[#29242D] flex items-center justify-center max-h-96 p-2">
                <img src={data.noiseDataUrl} alt="Noise Residual" className="max-h-92 object-contain" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#F0E6E2] bg-[#FFF4EF]/60 p-5 text-sm text-[#77717D]">
            <strong className="text-[#29242D]">Forensic Limitation:</strong> Noise patterns are strongly influenced by
            camera sensor ISO, JPEG compression, resizing, sharpening filters, and textured image content (such as
            foliage or hair). Noise residual analysis alone cannot conclusively identify an edited image.
          </div>
        </div>
      )}
    </div>
  );
}
