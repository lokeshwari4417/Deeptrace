import { useEffect, useRef, useState } from 'react';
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

  const urlARef = useRef(null);
  const urlBRef = useRef(null);

  useEffect(() => {
    return () => {
      if (urlARef.current) URL.revokeObjectURL(urlARef.current);
      if (urlBRef.current) URL.revokeObjectURL(urlBRef.current);
    };
  }, []);

  const effectiveA = imageA || activeImage;
  const data = results.comparison;

  const handleUploadA = async (file) => {
    const loaded = await validateAndLoadImage(file);
    if (urlARef.current) URL.revokeObjectURL(urlARef.current);
    urlARef.current = loaded.objectUrl;
    setImageA(loaded);
  };

  const handleUploadB = async (file) => {
    const loaded = await validateAndLoadImage(file);
    if (urlBRef.current) URL.revokeObjectURL(urlBRef.current);
    urlBRef.current = loaded.objectUrl;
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
    <div className="space-y-7">
      <ModuleHeader
        icon={GitCompare}
        title="Image Comparison"
        description="Compare two images using MAE, RMSE, PSNR, 8x8 block SSIM, pixel difference maps, and interactive overlay."
        actions={
          <button
            type="button"
            onClick={handleCompare}
            disabled={loading || !effectiveA || !imageB}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#E76F51] to-[#D85A75] px-5 py-3 text-[15px] sm:text-base font-bold text-white shadow-[0_8px_20px_-6px_rgba(231,111,81,0.45)] hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
            {loading ? 'Comparing...' : 'Compare Images'}
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#29242D]">Image A (Reference)</h2>
            {!imageA && activeImage && (
              <span className="rounded-full bg-[#FFF4EF] px-3 py-1 text-xs font-bold text-[#E76F51]">
                Using Active Workspace Image
              </span>
            )}
          </div>
          <ImageUpload
            compact
            label="Upload Image A"
            image={effectiveA}
            onUpload={handleUploadA}
            onClear={() => {
              if (urlARef.current) {
                URL.revokeObjectURL(urlARef.current);
                urlARef.current = null;
              }
              setImageA(null);
            }}
          />
        </div>

        <div className="space-y-2.5">
          <h2 className="text-base font-bold text-[#29242D]">Image B (Comparison Target)</h2>
          <ImageUpload
            compact
            label="Upload Image B"
            image={imageB}
            onUpload={handleUploadB}
            onClear={() => {
              if (urlBRef.current) {
                URL.revokeObjectURL(urlBRef.current);
                urlBRef.current = null;
              }
              setImageB(null);
            }}
          />
        </div>
      </div>

      <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)]">
        <div className="flex justify-between text-[15px] font-semibold mb-2">
          <span className="text-[#29242D]">Differing Pixel Threshold (0–50 intensity units)</span>
          <span className="font-mono font-bold text-[#E76F51]">{threshold}</span>
        </div>
        <input
          type="range"
          min={0}
          max={50}
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          className="w-full accent-[#E76F51] cursor-pointer"
        />
        <p className="mt-1.5 text-sm text-[#77717D]">
          Pixels with mean RGB difference greater than {threshold} are counted as differing and highlighted in coral/red.
        </p>
      </div>

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}

      {data && (
        <div className="space-y-6 animate-card-enter">
          {data.dimensionsDiffer && (
            <div className="rounded-2xl border border-[#E6A23C]/40 bg-[#FFF0D9]/70 p-4 text-sm sm:text-[15px] text-[#29242D]">
              <strong>Dimension Alignment Applied:</strong> Image A ({data.imageA.width}×{data.imageA.height}) and
              Image B ({data.imageB.width}×{data.imageB.height}) had different dimensions. Image B was resized to{' '}
              {data.analyzedWidth}×{data.analyzedHeight} via bilinear Canvas interpolation before pixel comparison.
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">MAE</span>
              <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#29242D]">{data.mae}</p>
            </div>
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">RMSE</span>
              <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#29242D]">{data.rmse}</p>
            </div>
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">SSIM (8×8)</span>
              <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#A78BFA]">{data.ssim}</p>
            </div>
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">PSNR</span>
              <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-[#29242D]">{data.psnr}</p>
            </div>
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">Differing Pixels</span>
              <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#DC5262]">{data.differingPercent}%</p>
            </div>
          </div>

          <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] text-sm sm:text-[15px]">
            <div className="flex items-center gap-2 font-bold text-[#29242D] mb-3">
              <ArrowLeftRight className="h-5 w-5 text-[#E76F51]" />
              File & Dimension Comparison
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-[#77717D]">
              <p>
                <strong className="text-[#29242D]">Image A:</strong> {data.imageA.name} — {data.imageA.width}×
                {data.imageA.height}, {formatBytes(data.imageA.size)}
              </p>
              <p>
                <strong className="text-[#29242D]">Image B:</strong> {data.imageB.name} — {data.imageB.width}×
                {data.imageB.height}, {formatBytes(data.imageB.size)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] space-y-3">
              <h3 className="text-lg font-bold text-[#29242D]">Pixel Difference Map</h3>
              <div className="overflow-hidden rounded-2xl border border-[#F0E6E2] bg-[#29242D] flex items-center justify-center max-h-80 p-2">
                <img src={data.diffMapDataUrl} alt="Pixel Difference Map" className="max-h-76 object-contain" />
              </div>
            </div>

            <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#29242D]">Interactive Opacity Overlay</h3>
                <span className="font-mono text-sm font-bold text-[#E76F51]">{Math.round(opacity * 100)}% B</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="w-full accent-[#E76F51] cursor-pointer"
              />
              <div className="relative overflow-hidden rounded-2xl border border-[#F0E6E2] bg-[#FFFBF8] flex items-center justify-center h-64">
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
