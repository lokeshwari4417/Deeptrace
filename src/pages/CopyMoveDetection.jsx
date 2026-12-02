import { useRef, useState } from 'react';
import { CopyCheck, Play, Square, Download, CheckCircle2, Loader2 } from 'lucide-react';
import { useForensic } from '../context/ForensicContext';
import ModuleHeader from '../components/common/ModuleHeader';
import ImageUpload from '../components/upload/ImageUpload';
import ErrorAlert from '../components/common/ErrorAlert';
import EmptyState from '../components/common/EmptyState';
import { runCopyMoveDetection } from '../services/copyMoveService';
import { downloadDataUrl, formatNumber } from '../utils/formatters';

export default function CopyMoveDetection() {
  const { activeImage, results, recordModuleResult, addNotification } = useForensic();
  const [blockSize, setBlockSize] = useState(12);
  const [similarityThreshold, setSimilarityThreshold] = useState(0.94);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const data = results.copyMove;

  const handleRun = async () => {
    if (!activeImage) return;
    setLoading(true);
    setProgress(0);
    setError(null);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await runCopyMoveDetection(activeImage, {
        blockSize,
        similarityThreshold,
        onProgress: (p) => setProgress(p),
        signal: controller.signal,
      });
      recordModuleResult('copyMove', res);
      addNotification(
        'success',
        'Copy-Move Scan Complete',
        res.candidates.length > 0
          ? `Found ${res.candidates.length} candidate region pair(s).`
          : 'No strong duplicated region candidates detected.'
      );
    } catch (err) {
      if (err?.message?.includes('cancelled')) {
        addNotification('info', 'Scan Cancelled', 'Copy-move analysis was stopped.');
      } else {
        setError(err?.message || 'Copy-move detection failed.');
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  return (
    <div className="space-y-7">
      <ModuleHeader
        icon={CopyCheck}
        title="Copy-Move Candidate Detection"
        description="Scan for potentially duplicated regions within the same image using overlapping block features in a Web Worker."
        actions={
          activeImage && (
            <div className="flex flex-wrap gap-3">
              {!loading ? (
                <button
                  type="button"
                  onClick={handleRun}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#E76F51] to-[#D85A75] px-5 py-3 text-[15px] sm:text-base font-bold text-white shadow-[0_8px_20px_-6px_rgba(231,111,81,0.45)] hover:opacity-95 transition-all cursor-pointer"
                >
                  <Play className="h-5 w-5" />
                  {data ? 'Re-scan Image' : 'Scan for Copy-Move'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#DC5262] px-5 py-3 text-[15px] sm:text-base font-bold text-white hover:bg-[#C74252] transition-colors cursor-pointer"
                >
                  <Square className="h-4 w-4" />
                  Cancel ({progress}%)
                </button>
              )}
              {data && !loading && (
                <button
                  type="button"
                  onClick={() => downloadDataUrl(data.overlayDataUrl, `${activeImage.name}_copymove.png`)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#F0E6E2] bg-white px-4 py-3 text-[15px] font-semibold text-[#29242D] hover:border-[#E76F51] hover:text-[#E76F51] transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  Download Overlay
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
            <div className="flex justify-between text-[15px] font-semibold mb-2">
              <span className="text-[#29242D]">Block Size</span>
              <span className="font-mono font-bold text-[#E76F51]">{blockSize}×{blockSize} px</span>
            </div>
            <input
              type="range"
              min={8}
              max={20}
              step={2}
              value={blockSize}
              disabled={loading}
              onChange={(e) => setBlockSize(Number(e.target.value))}
              className="w-full accent-[#E76F51] cursor-pointer"
            />
            <p className="mt-1.5 text-sm text-[#77717D]">Larger blocks reduce false positives on small textures.</p>
          </div>

          <div>
            <div className="flex justify-between text-[15px] font-semibold mb-2">
              <span className="text-[#29242D]">Similarity Threshold</span>
              <span className="font-mono font-bold text-[#E76F51]">{Math.round(similarityThreshold * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.88}
              max={0.99}
              step={0.01}
              value={similarityThreshold}
              disabled={loading}
              onChange={(e) => setSimilarityThreshold(Number(e.target.value))}
              className="w-full accent-[#E76F51] cursor-pointer"
            />
            <p className="mt-1.5 text-sm text-[#77717D]">Higher threshold requires closer pixel-level match.</p>
          </div>
        </div>
      )}

      {loading && (
        <div className="rounded-[22px] border border-[#E76F51]/30 bg-white p-5 space-y-2.5">
          <div className="flex items-center justify-between text-[15px] font-bold text-[#E76F51]">
            <span className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              Analyzing overlapping blocks in Web Worker...
            </span>
            <span className="font-mono">{progress}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#FFF4EF]">
            <div
              className="h-full bg-gradient-to-r from-[#E76F51] to-[#D85A75] transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {error && <ErrorAlert message={error} onRetry={handleRun} onDismiss={() => setError(null)} />}

      {!activeImage && (
        <EmptyState
          icon={CopyCheck}
          title="No Image Selected"
          description="Upload an image above to scan for candidate duplicated regions."
        />
      )}

      {data && !loading && (
        <div className="space-y-6 animate-card-enter">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">Textured Blocks Analyzed</span>
              <p className="mt-1.5 text-3xl font-extrabold text-[#29242D]">{formatNumber(data.blocksAnalyzed)}</p>
            </div>
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">Matched Block Pairs</span>
              <p className="mt-1.5 text-3xl font-extrabold text-[#29242D]">{formatNumber(data.matchedPairsCount)}</p>
            </div>
            <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5">
              <span className="text-sm font-semibold text-[#77717D]">Candidate Region Clusters</span>
              <p className="mt-1.5 text-3xl font-extrabold text-[#E76F51]">{data.candidates.length}</p>
            </div>
          </div>

          {data.candidates.length === 0 ? (
            <div className="flex items-start gap-3.5 rounded-[22px] border border-[#249B72]/35 bg-[#249B72]/8 p-5">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-[#249B72] mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-[#29242D]">No Strong Copy-Move Candidates Detected</h3>
                <p className="mt-1 text-sm sm:text-[15px] text-[#77717D]">
                  No spatially separated textured block clusters exceeded the {(data.similarityThreshold * 100).toFixed(0)}%
                  similarity threshold. Note that rotated, scaled, or heavily re-textured clones are outside the scope
                  of translation-based block matching.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)]">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#77717D]">
                    Analysis Input ({data.analyzedWidth}×{data.analyzedHeight})
                  </p>
                  <div className="overflow-hidden rounded-2xl border border-[#F0E6E2] bg-[#FFFBF8] flex items-center justify-center max-h-96 p-2">
                    <img src={data.originalDataUrl} alt="Original" className="max-h-92 object-contain" />
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#E76F51]">
                    Candidate Region Overlay
                  </p>
                  <div className="overflow-hidden rounded-2xl border border-[#F0E6E2] bg-[#FFFBF8] flex items-center justify-center max-h-96 p-2">
                    <img src={data.overlayDataUrl} alt="Copy-Move Overlay" className="max-h-92 object-contain" />
                  </div>
                </div>
              </div>

              <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)]">
                <h3 className="text-lg font-bold text-[#29242D] mb-4">Candidate Region Clusters</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm sm:text-[15px]">
                    <thead className="bg-[#FFF4EF] text-[#77717D] border-b border-[#F0E6E2]">
                      <tr>
                        <th className="px-4 py-3 font-bold">#</th>
                        <th className="px-4 py-3 font-bold">Region A (x, y, w×h)</th>
                        <th className="px-4 py-3 font-bold">Region B (x, y, w×h)</th>
                        <th className="px-4 py-3 font-bold">Matched Blocks</th>
                        <th className="px-4 py-3 font-bold">Avg Similarity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0E6E2]">
                      {data.candidates.map((c) => (
                        <tr key={c.id} className="hover:bg-[#FFFBF8]">
                          <td className="px-4 py-2.5 font-bold text-[#E76F51]">{c.id}</td>
                          <td className="px-4 py-2.5 font-mono text-xs sm:text-sm">
                            ({c.regionA.x}, {c.regionA.y}) {c.regionA.width}×{c.regionA.height}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-xs sm:text-sm">
                            ({c.regionB.x}, {c.regionB.y}) {c.regionB.width}×{c.regionB.height}
                          </td>
                          <td className="px-4 py-2.5 font-bold">{c.matchCount}</td>
                          <td className="px-4 py-2.5 font-bold text-[#29242D]">{c.avgSimilarity}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          <div className="rounded-2xl border border-[#F0E6E2] bg-[#FFF4EF]/60 p-5 text-sm text-[#77717D]">
            <strong className="text-[#29242D]">Important Notice:</strong> Highlighted boxes represent{' '}
            <em>candidate</em> visually similar regions, not confirmed manipulation. Naturally repetitive patterns
            (tiles, windows, leaves, fabric) can trigger candidate matches. Large images are downscaled to max 512px
            for browser responsiveness.
          </div>
        </div>
      )}
    </div>
  );
}
