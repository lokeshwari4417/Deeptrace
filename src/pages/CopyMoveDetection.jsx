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
    <div className="space-y-6">
      <ModuleHeader
        icon={CopyCheck}
        title="Copy-Move Candidate Detection"
        description="Scan for potentially duplicated regions within the same image using overlapping block features in a Web Worker."
        actions={
          activeImage && (
            <div className="flex flex-wrap gap-2">
              {!loading ? (
                <button
                  type="button"
                  onClick={handleRun}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#7357E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6246D7] transition-colors cursor-pointer"
                >
                  <Play className="h-4 w-4" />
                  {data ? 'Re-scan Image' : 'Scan for Copy-Move'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#EF4444] px-4 py-2 text-sm font-semibold text-white hover:bg-[#DC2626] transition-colors cursor-pointer"
                >
                  <Square className="h-4 w-4" />
                  Cancel ({progress}%)
                </button>
              )}
              {data && !loading && (
                <button
                  type="button"
                  onClick={() => downloadDataUrl(data.overlayDataUrl, `${activeImage.name}_copymove.png`)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF2] bg-white px-3.5 py-2 text-sm font-medium text-[#172033] hover:border-[#7357E8] hover:text-[#7357E8] transition-colors cursor-pointer"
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
        <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <div className="flex justify-between text-sm font-medium mb-2">
              <span className="text-[#172033]">Block Size</span>
              <span className="font-mono font-bold text-[#7357E8]">{blockSize}×{blockSize} px</span>
            </div>
            <input
              type="range"
              min={8}
              max={20}
              step={2}
              value={blockSize}
              disabled={loading}
              onChange={(e) => setBlockSize(Number(e.target.value))}
              className="w-full accent-[#7357E8] cursor-pointer"
            />
            <p className="mt-1 text-xs text-[#64748B]">Larger blocks reduce false positives on small textures.</p>
          </div>

          <div>
            <div className="flex justify-between text-sm font-medium mb-2">
              <span className="text-[#172033]">Similarity Threshold</span>
              <span className="font-mono font-bold text-[#7357E8]">{Math.round(similarityThreshold * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.88}
              max={0.99}
              step={0.01}
              value={similarityThreshold}
              disabled={loading}
              onChange={(e) => setSimilarityThreshold(Number(e.target.value))}
              className="w-full accent-[#7357E8] cursor-pointer"
            />
            <p className="mt-1 text-xs text-[#64748B]">Higher threshold requires closer pixel-level match.</p>
          </div>
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-[#7357E8]/30 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-sm font-semibold text-[#7357E8]">
            <span className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing overlapping blocks in Web Worker...
            </span>
            <span className="font-mono">{progress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8EAF2]">
            <div
              className="h-full bg-gradient-to-r from-[#7357E8] to-[#38BDF8] transition-all duration-200"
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
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">Textured Blocks Analyzed</span>
              <p className="mt-1 text-xl font-bold text-[#172033]">{formatNumber(data.blocksAnalyzed)}</p>
            </div>
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">Matched Block Pairs</span>
              <p className="mt-1 text-xl font-bold text-[#172033]">{formatNumber(data.matchedPairsCount)}</p>
            </div>
            <div className="rounded-xl border border-[#E8EAF2] bg-white p-4">
              <span className="text-xs text-[#64748B]">Candidate Region Clusters</span>
              <p className="mt-1 text-xl font-bold text-[#7357E8]">{data.candidates.length}</p>
            </div>
          </div>

          {data.candidates.length === 0 ? (
            <div className="flex items-start gap-3 rounded-2xl border border-[#16A34A]/30 bg-[#16A34A]/5 p-5">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16A34A] mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-[#172033]">No Strong Copy-Move Candidates Detected</h3>
                <p className="mt-1 text-xs text-[#64748B]">
                  No spatially separated textured block clusters exceeded the {(data.similarityThreshold * 100).toFixed(0)}%
                  similarity threshold. Note that rotated, scaled, or heavily re-textured clones are outside the scope
                  of translation-based block matching.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Analysis Input ({data.analyzedWidth}×{data.analyzedHeight})
                  </p>
                  <div className="overflow-hidden rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] flex items-center justify-center max-h-96">
                    <img src={data.originalDataUrl} alt="Original" className="max-h-96 object-contain" />
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#7357E8]">
                    Candidate Region Overlay
                  </p>
                  <div className="overflow-hidden rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] flex items-center justify-center max-h-96">
                    <img src={data.overlayDataUrl} alt="Copy-Move Overlay" className="max-h-96 object-contain" />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs">
                <h3 className="text-sm font-bold text-[#172033] mb-3">Candidate Region Clusters</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E8EAF2]">
                      <tr>
                        <th className="px-3 py-2 font-semibold">#</th>
                        <th className="px-3 py-2 font-semibold">Region A (x, y, w×h)</th>
                        <th className="px-3 py-2 font-semibold">Region B (x, y, w×h)</th>
                        <th className="px-3 py-2 font-semibold">Matched Blocks</th>
                        <th className="px-3 py-2 font-semibold">Avg Similarity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8EAF2]">
                      {data.candidates.map((c) => (
                        <tr key={c.id} className="hover:bg-[#F8FAFC]">
                          <td className="px-3 py-2 font-bold text-[#7357E8]">{c.id}</td>
                          <td className="px-3 py-2 font-mono">
                            ({c.regionA.x}, {c.regionA.y}) {c.regionA.width}×{c.regionA.height}
                          </td>
                          <td className="px-3 py-2 font-mono">
                            ({c.regionB.x}, {c.regionB.y}) {c.regionB.width}×{c.regionB.height}
                          </td>
                          <td className="px-3 py-2 font-semibold">{c.matchCount}</td>
                          <td className="px-3 py-2 font-semibold text-[#172033]">{c.avgSimilarity}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          <div className="rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
            <strong className="text-[#172033]">Important Notice:</strong> Highlighted boxes represent{' '}
            <em>candidate</em> visually similar regions, not confirmed manipulation. Naturally repetitive patterns
            (tiles, windows, leaves, fabric) can trigger candidate matches. Large images are downscaled to max 512px
            for browser responsiveness.
          </div>
        </div>
      )}
    </div>
  );
}
