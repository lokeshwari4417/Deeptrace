import { useState } from 'react';
import { GitCompare, Play, Loader2, ArrowLeftRight } from 'lucide-react';
import { useForensic } from '../context/ForensicContext';
import ModuleHeader from '../components/common/ModuleHeader';
import ImageUpload from '../components/upload/ImageUpload';
import ErrorAlert from '../components/common/ErrorAlert';
import { validateAndLoadImage } from '../utils/imageLoader';
import { compareImages } from '../services/comparisonService';
import { formatBytes } from '../utils/formatters';

export default function ImageComparison() {
  const { activeImage, results, recordModuleResult, addNotification } = useForensic();
  const [imageA, setImageA] = useState(null);
  const [imageB, setImageB] = useState(null);
  const [threshold, setThreshold] = useState(10);
  const [opacity, setOpacity] = useState(0.5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const effectiveA = imageA || activeImage;
  const data = results.comparison;

  const handleUploadA = async (file) => {
    const loaded = await validateAndLoadImage(file);
    if (imageA?.objectUrl) URL.revokeObjectURL(imageA.objectUrl);
    setImageA(loaded);
  };

  const handleUploadB = async (file) => {
    const loaded = await validateAndLoadImage(file);
    if (imageB?.objectUrl) URL.revokeObjectURL(imageB.objectUrl);
    setImageB(loaded);
  };

  const handleCompare = async () => {
    if (!effectiveA || !imageB) {
      setError('Please provide both Image A and Image B to run comparison.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await compareImages(effectiveA, imageB, { diffThreshold: threshold });
      recordModuleResult('comparison', res, 'comparison');
      addNotification('success', 'Comparison Complete', `SSIM: ${res.ssim}, Differing pixels: ${res.differingPercent}%`);
    } catch (err) {
      setError(err?.message || 'Comparison failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon={GitCompare}
        title="Image Comparison"
        description="Compare two images using MAE, RMSE, PSNR, 8x8 block SSIM, pixel difference maps, and interactive overlay."
        actions={
          <button
            type="button"
            onClick={handleCompare}
            disabled={loading || !effectiveA || !imageB}
            className="inline-flex items-center gap-2 rounded-xl bg-[#7357E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6246D7] transition-colors cursor-pointer disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {loading ? 'Comparing...' : 'Compare Images'}
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#172033]">Image A (Reference)</h2>
            {!imageA && activeImage && (
              <span className="text-xs font-medium text-[#7357E8]">Using Active Workspace Image</span>
            )}
          </div>
          <ImageUpload
            compact
            label="Upload Image A"
            image={effectiveA}
            onUpload={handleUploadA}
            onClear={() => {
              if (imageA?.objectUrl) URL.revokeObjectURL(imageA.objectUrl);
              setImageA(null);
            }}
          />
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-bold text-[#172033]">Image B (Comparison Target)</h2>
          <ImageUpload
            compact
            label="Upload Image B"
            image={imageB}
            onUpload={handleUploadB}
            onClear={() => {
              if (imageB?.objectUrl) URL.revokeObjectURL(imageB.objectUrl);
              setImageB(null);
            }}
          />
        </div>
      </div>

      {/* Threshold control */}
      <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs">
        <div className="flex justify-between text-sm font-medium mb-2">
          <span className="text-[#172033]">Differing Pixel Threshold (0–50 intensity units)</span>
          <span className="font-mono font-bold text-[#7357E8]">{threshold}</span>
        </div>
        <input
          type="range"
          min={0}
          max={50}
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          className="w-full accent-[#7357E8] cursor-pointer"
        />
        <p className="mt-1 text-xs text-[#64748B]">
          Pixels with mean RGB difference greater than {threshold} are counted as differing and highlighted in red.
        </p>
      </div>

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}

      {data && (
        <div className="space-y-6">
          {data.dimensionsDiffer && (
            <div className="rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/5 p-4 text-xs sm:text-sm text-[#172033]">
              <strong>Dimension Alignment Applied:</strong> Image A ({data.imageA.width}×{data.imageA.height}) and
              Image B ({data.imageB.width}×{data.imageB.height}) had different dimensions. Image B was resized to{' '}
              {data.analyzedWidth}×{data.analyzedHeight} via bilinear Canvas interpolation before pixel comparison.
            </div>
          )}

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">MAE</span>
              <p className="mt-1 text-xl font-bold text-[#172033]">{data.mae}</p>
            </div>
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">RMSE</span>
              <p className="mt-1 text-xl font-bold text-[#172033]">{data.rmse}</p>
            </div>
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">SSIM (8×8)</span>
              <p className="mt-1 text-xl font-bold text-[#7357E8]">{data.ssim}</p>
            </div>
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">PSNR</span>
              <p className="mt-1 text-lg font-bold text-[#172033]">{data.psnr}</p>
            </div>
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">Differing Pixels</span>
              <p className="mt-1 text-xl font-bold text-[#EF4444]">{data.differingPercent}%</p>
            </div>
          </div>

          {/* Size & Dimension Summary */}
          <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-bold text-[#172033] mb-3">
              <ArrowLeftRight className="h-4 w-4 text-[#7357E8]" />
              File & Dimension Comparison
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-[#64748B]">
              <p>
                <strong className="text-[#172033]">Image A:</strong> {data.imageA.name} — {data.imageA.width}×
                {data.imageA.height}, {formatBytes(data.imageA.size)}
              </p>
              <p>
                <strong className="text-[#172033]">Image B:</strong> {data.imageB.name} — {data.imageB.width}×
                {data.imageB.height}, {formatBytes(data.imageB.size)}
              </p>
            </div>
          </div>

          {/* Pixel Difference Map & Opacity Overlay */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-[#172033]">Pixel Difference Map</h3>
              <div className="overflow-hidden rounded-xl border border-[#E8EAF2] bg-[#0F172A] flex items-center justify-center max-h-80">
                <img src={data.diffMapDataUrl} alt="Pixel Difference Map" className="max-h-80 object-contain" />
              </div>
            </div>

            <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#172033]">Interactive Opacity Overlay</h3>
                <span className="font-mono text-xs font-bold text-[#7357E8]">{Math.round(opacity * 100)}% B</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="w-full accent-[#7357E8] cursor-pointer"
              />
              <div className="relative overflow-hidden rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] flex items-center justify-center h-64">
                <img
                  src={data.alignedADataUrl}
                  alt="Aligned A"
                  className="max-h-full max-w-full object-contain"
                />
                <img
                  src={data.alignedBDataUrl}
                  alt="Aligned B"
                  style={{ opacity }}
                  className="absolute inset-0 m-auto max-h-full max-w-full object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
