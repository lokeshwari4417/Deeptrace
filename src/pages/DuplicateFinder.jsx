import { useRef, useState } from 'react';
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
  const [files, setFiles] = useState([]);
  const [threshold, setThreshold] = useState(85);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const data = results.duplicates;

  const handleMultiUpload = async (fileList) => {
    setError(null);
    const loaded = [];
    for (const file of Array.from(fileList)) {
      try {
        const desc = await validateAndLoadImage(file);
        loaded.push(desc);
      } catch (err) {
        addNotification('error', `Skipped ${file.name}`, err?.message || 'Invalid image');
      }
    }
    setFiles((prev) => [...prev, ...loaded]);
  };

  const handleClear = () => {
    files.forEach((f) => URL.revokeObjectURL(f.objectUrl));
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
    <div className="space-y-6">
      <ModuleHeader
        icon={Images}
        title="Duplicate Image Finder"
        description="Separate exact byte-level duplicates (SHA-256) from visually similar images (64-bit DCT pHash)."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={loading || files.length < 2}
              className="inline-flex items-center gap-2 rounded-xl bg-[#7357E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6246D7] transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {loading ? 'Scanning...' : `Find Duplicates (${files.length})`}
            </button>
            {files.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/5 px-3.5 py-2 text-sm font-medium text-[#EF4444] cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                Clear All
              </button>
            )}
          </div>
        }
      />

      {/* Multi-file upload zone */}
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
        className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#E8EAF2] bg-white px-6 py-8 hover:border-[#A78BFA] hover:bg-[#F8FAFC] transition-colors"
      >
        <UploadCloud className="h-8 w-8 text-[#7357E8] mb-2" />
        <p className="text-sm font-semibold text-[#172033]">Click or drag multiple images here</p>
        <p className="text-xs text-[#64748B] mt-1">Currently queued: {files.length} image(s)</p>
      </div>

      {/* Similarity Threshold */}
      <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs">
        <div className="flex justify-between text-sm font-medium mb-2">
          <span className="text-[#172033]">Perceptual Similarity Threshold (pHash)</span>
          <span className="font-mono font-bold text-[#7357E8]">{threshold}%</span>
        </div>
        <input
          type="range"
          min={60}
          max={100}
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          className="w-full accent-[#7357E8] cursor-pointer"
        />
        <p className="mt-1 text-xs text-[#64748B]">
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
        <div className="space-y-6">
          {/* Exact Duplicates */}
          <section className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs space-y-4">
            <h2 className="text-base font-bold text-[#172033]">
              Exact Byte Duplicates (SHA-256) — {data.exactGroupsCount} Group(s)
            </h2>
            {data.exactGroups.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-[#64748B]">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                No exact byte-for-byte duplicate files were found.
              </div>
            ) : (
              <div className="space-y-4">
                {data.exactGroups.map((grp) => (
                  <div key={grp.id} className="rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] p-4 space-y-3">
                    <p className="font-mono text-xs text-[#7357E8] break-all">
                      Group #{grp.id} • SHA-256: {grp.sha256}
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {grp.items.map((item) => (
                        <div key={item.id} className="flex items-center gap-3 rounded-lg bg-white p-2.5 border border-[#E8EAF2]">
                          <img src={item.objectUrl} alt={item.name} className="h-12 w-12 rounded object-cover shrink-0" />
                          <div className="min-w-0 text-xs">
                            <p className="truncate font-semibold text-[#172033]">{item.name}</p>
                            <p className="text-[#64748B]">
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

          {/* Visually Similar Groups */}
          <section className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs space-y-4">
            <h2 className="text-base font-bold text-[#172033]">
              Visually Similar Groups (pHash ≥ {data.similarityThresholdPercent}%) — {data.similarGroupsCount} Group(s)
            </h2>
            {data.similarGroups.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-[#64748B]">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                No visually similar image groups exceeded the {data.similarityThresholdPercent}% threshold.
              </div>
            ) : (
              <div className="space-y-4">
                {data.similarGroups.map((grp) => (
                  <div key={grp.id} className="rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#172033]">Visual Group #{grp.id}</span>
                      <span className="rounded-full bg-[#7357E8]/10 px-2.5 py-0.5 font-semibold text-[#7357E8]">
                        Min Pair Similarity: {grp.minSimilarity}%
                        {grp.isAlsoExactDuplicate ? ' (Exact SHA-256 Match)' : ' (Visual Match Only)'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {grp.items.map((item) => (
                        <div key={item.id} className="flex items-center gap-3 rounded-lg bg-white p-2.5 border border-[#E8EAF2]">
                          <img src={item.objectUrl} alt={item.name} className="h-12 w-12 rounded object-cover shrink-0" />
                          <div className="min-w-0 text-xs">
                            <p className="truncate font-semibold text-[#172033]">{item.name}</p>
                            <p className="text-[#64748B]">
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
