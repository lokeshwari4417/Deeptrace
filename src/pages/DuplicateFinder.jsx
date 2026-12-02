import { useEffect, useRef, useState } from 'react';
import { Images, UploadCloud, Play, Trash2, CheckCircle2, Loader2 } from 'lucide-react';
import { useForensic } from '../context/ForensicContext';
import ModuleHeader from '../components/common/ModuleHeader';
import ErrorAlert from '../components/common/ErrorAlert';
import EmptyState from '../components/common/EmptyState';
import { validateAndLoadImage } from '../utils/imageLoader';
import { findDuplicateImages } from '../services/duplicateService';
import { formatBytes } from '../utils/formatters';

export default function DuplicateFinder() {
  const { results, recordModuleResult, addNotification } = useForensic();
  const inputRef = useRef(null);
  const urlsRef = useRef([]);
  const [files, setFiles] = useState([]);
  const [threshold, setThreshold] = useState(85);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const data = results.duplicates;

  const handleMultiUpload = async (fileList) => {
    setError(null);
    const loaded = [];
    for (const file of Array.from(fileList)) {
      try {
        const desc = await validateAndLoadImage(file);
        urlsRef.current.push(desc.objectUrl);
        loaded.push(desc);
      } catch (err) {
        addNotification('error', `Skipped ${file.name}`, err?.message || 'Invalid image');
      }
    }
    setFiles((prev) => [...prev, ...loaded]);
  };

  const handleClear = () => {
    files.forEach((f) => URL.revokeObjectURL(f.objectUrl));
    urlsRef.current = [];
    setFiles([]);
    setError(null);
  };

  const handleAnalyze = async () => {
    if (files.length < 2) {
      setError('Upload at least 2 valid images to detect exact or visually similar duplicates.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await findDuplicateImages(files, threshold);
      recordModuleResult('duplicates', res, 'duplicates');
      addNotification(
        'success',
        'Duplicate Scan Complete',
        `Exact groups: ${res.exactGroupsCount}, Visually similar groups: ${res.similarGroupsCount}`
      );
    } catch (err) {
      setError(err?.message || 'Duplicate detection failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-7">
      <ModuleHeader
        icon={Images}
        title="Duplicate Image Finder"
        description="Separate exact byte-level duplicates (SHA-256) from visually similar images (64-bit DCT pHash)."
        actions={
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={loading || files.length < 2}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#E76F51] to-[#D85A75] px-5 py-3 text-[15px] sm:text-base font-bold text-white shadow-[0_8px_20px_-6px_rgba(231,111,81,0.45)] hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
              {loading ? 'Scanning...' : `Find Duplicates (${files.length})`}
            </button>
            {files.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#DC5262]/30 bg-[#DC5262]/8 px-4 py-3 text-[15px] font-semibold text-[#DC5262] cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                Clear All
              </button>
            )}
          </div>
        }
      />

      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,.bmp,image/jpeg,image/png,image/webp,image/bmp"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) handleMultiUpload(e.target.files);
          e.target.value = '';
        }}
      />

      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer?.files?.length) handleMultiUpload(e.dataTransfer.files);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className="flex cursor-pointer flex-col items-center justify-center rounded-[24px] border-2 border-dashed border-[#F0E6E2] bg-gradient-to-br from-white via-[#FFFBF8] to-[#FFF4EF]/60 px-6 py-10 hover:border-[#E76F51]/60 transition-colors"
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFD6C2]/60 text-[#E76F51]">
          <UploadCloud className="h-6 w-6" />
        </div>
        <p className="text-lg font-bold text-[#29242D]">Click or drag multiple images here</p>
        <p className="text-sm sm:text-base text-[#77717D] mt-1">Currently queued: {files.length} image(s)</p>
      </div>

      <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)]">
        <div className="flex justify-between text-[15px] font-semibold mb-2">
          <span className="text-[#29242D]">Perceptual Similarity Threshold (pHash)</span>
          <span className="font-mono font-bold text-[#E76F51]">{threshold}%</span>
        </div>
        <input
          type="range"
          min={60}
          max={100}
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          className="w-full accent-[#E76F51] cursor-pointer"
        />
        <p className="mt-1.5 text-sm text-[#77717D]">
          Similarity = (64 − HammingDistance) / 64 × 100%. Resized, cropped, or heavily recompressed copies may
          produce different pHash distances.
        </p>
      </div>

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}

      {files.length === 0 && (
        <EmptyState
          icon={Images}
          title="No Images Queued"
          description="Upload two or more images to check for exact binary duplicates and visually similar pairs."
        />
      )}

      {data && (
        <div className="space-y-6 animate-card-enter">
          <section className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] space-y-4">
            <h2 className="text-xl font-bold text-[#29242D]">
              Exact Byte Duplicates (SHA-256) — {data.exactGroupsCount} Group(s)
            </h2>
            {data.exactGroups.length === 0 ? (
              <div className="flex items-center gap-2 text-[15px] text-[#77717D]">
                <CheckCircle2 className="h-5 w-5 text-[#249B72]" />
                No exact byte-for-byte duplicate files were found.
              </div>
            ) : (
              <div className="space-y-4">
                {data.exactGroups.map((grp) => (
                  <div key={grp.id} className="rounded-2xl border border-[#F0E6E2] bg-[#FFFBF8] p-4 space-y-3">
                    <p className="font-mono text-xs text-[#E76F51] break-all">
                      Group #{grp.id} • SHA-256: {grp.sha256}
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {grp.items.map((item) => (
                        <div key={item.id} className="flex items-center gap-3 rounded-xl bg-white p-3 border border-[#F0E6E2]">
                          <img src={item.objectUrl} alt={item.name} className="h-14 w-14 rounded-lg object-cover shrink-0" />
                          <div className="min-w-0 text-sm">
                            <p className="truncate font-bold text-[#29242D]">{item.name}</p>
                            <p className="text-xs text-[#77717D]">
                              {item.width}×{item.height} • {formatBytes(item.size)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] space-y-4">
            <h2 className="text-xl font-bold text-[#29242D]">
              Visually Similar Groups (pHash ≥ {data.similarityThresholdPercent}%) — {data.similarGroupsCount} Group(s)
            </h2>
            {data.similarGroups.length === 0 ? (
              <div className="flex items-center gap-2 text-[15px] text-[#77717D]">
                <CheckCircle2 className="h-5 w-5 text-[#249B72]" />
                No visually similar image groups exceeded the {data.similarityThresholdPercent}% threshold.
              </div>
            ) : (
              <div className="space-y-4">
                {data.similarGroups.map((grp) => (
                  <div key={grp.id} className="rounded-2xl border border-[#F0E6E2] bg-[#FFFBF8] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-bold text-[#29242D]">Visual Group #{grp.id}</span>
                      <span className="rounded-full bg-[#F8DCE6] px-3 py-1 text-xs font-bold text-[#D85A75]">
                        Min Pair Similarity: {grp.minSimilarity}%
                        {grp.isAlsoExactDuplicate ? ' (Exact SHA-256 Match)' : ' (Visual Match Only)'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {grp.items.map((item) => (
                        <div key={item.id} className="flex items-center gap-3 rounded-xl bg-white p-3 border border-[#F0E6E2]">
                          <img src={item.objectUrl} alt={item.name} className="h-14 w-14 rounded-lg object-cover shrink-0" />
                          <div className="min-w-0 text-sm">
                            <p className="truncate font-bold text-[#29242D]">{item.name}</p>
                            <p className="text-xs text-[#77717D]">
                              {item.width}×{item.height} • {formatBytes(item.size)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
