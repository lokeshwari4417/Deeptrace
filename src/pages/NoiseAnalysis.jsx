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
    <div className="space-y-6">
      <ModuleHeader
        icon={Activity}
        title="Noise Residual Analysis"
        description="Extract local high-frequency noise residuals using 3x3 neighborhood median or mean smoothing."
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
                {loading ? 'Analyzing Noise...' : data ? 'Re-run Noise Analysis' : 'Analyze Noise'}
              </button>
              {data && (
                <button
                  type="button"
                  onClick={() => downloadDataUrl(data.noiseDataUrl, `${activeImage.name}_noise_${data.method}.png`)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF2] bg-white px-3.5 py-2 text-sm font-medium text-[#172033] hover:border-[#7357E8] hover:text-[#7357E8] transition-colors cursor-pointer"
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
        <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[#172033] mb-2">Smoothing Filter Method</label>
            <div className="flex gap-2">
              {[
                { id: 'median', label: '3×3 Median Residual' },
                { id: 'mean', label: '3×3 Mean Residual' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMethod(opt.id)}
                  className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    method === opt.id
                      ? 'bg-[#7357E8] text-white'
                      : 'border border-[#E8EAF2] bg-[#F8FAFC] text-[#64748B] hover:text-[#172033]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm font-medium mb-2">
              <span className="text-[#172033]">Residual Amplification</span>
              <span className="font-mono font-bold text-[#7357E8]">{amplification}x</span>
            </div>
            <input
              type="range"
              min={1}
              max={40}
              value={amplification}
              onChange={(e) => setAmplification(Number(e.target.value))}
              className="w-full accent-[#7357E8] cursor-pointer"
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
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">Mean Residual</span>
              <p className="mt-1 text-xl font-bold text-[#172033]">{data.stats.meanResidual}</p>
            </div>
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">Residual Std Dev</span>
              <p className="mt-1 text-xl font-bold text-[#7357E8]">{data.stats.stdDevResidual}</p>
            </div>
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">Max Residual</span>
              <p className="mt-1 text-xl font-bold text-[#172033]">{data.stats.maxResidual}</p>
            </div>
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">Filter Mode</span>
              <p className="mt-1 text-base font-bold capitalize text-[#172033]">3×3 {data.method}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Original Image</p>
              <div className="overflow-hidden rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] flex items-center justify-center max-h-96">
                <img src={activeImage.objectUrl} alt="Original" className="max-h-96 object-contain" />
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7357E8]">
                Noise Residual ({data.amplification}x)
              </p>
              <div className="overflow-hidden rounded-xl border border-[#E8EAF2] bg-[#0F172A] flex items-center justify-center max-h-96">
                <img src={data.noiseDataUrl} alt="Noise Residual" className="max-h-96 object-contain" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
            <strong className="text-[#172033]">Forensic Limitation:</strong> Noise patterns are strongly influenced by
            camera sensor ISO, JPEG compression, resizing, sharpening filters, and textured image content (such as
            foliage or hair). Noise residual analysis alone cannot conclusively identify an edited image.
          </div>
        </div>
      )}
    </div>
  );
}
