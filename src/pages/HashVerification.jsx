import { useState } from 'react';
import { Fingerprint, Copy, Check, Download, Play, ShieldCheck, ShieldAlert, Loader2 } from 'lucide-react';
import { useForensic } from '../context/ForensicContext';
import ModuleHeader from '../components/common/ModuleHeader';
import ImageUpload from '../components/upload/ImageUpload';
import ErrorAlert from '../components/common/ErrorAlert';
import {
  compareSha256Hashes,
  computeFileSha256,
  isWebCryptoAvailable,
} from '../services/hashService';
import { downloadText, formatBytes } from '../utils/formatters';
import { validateAndLoadImage } from '../utils/imageLoader';

export default function HashVerification() {
  const { activeImage, results, recordModuleResult, addNotification } = useForensic();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const [secondFile, setSecondFile] = useState(null);
  const [secondHash, setSecondHash] = useState('');
  const [manualHash, setManualHash] = useState('');
  const [compareResult, setCompareResult] = useState(null);

  const primaryHash = results.hash?.sha256 || '';

  const handleCompute = async () => {
    if (!activeImage?.file) return;
    setLoading(true);
    setError(null);
    try {
      const sha256 = await computeFileSha256(activeImage.file);
      recordModuleResult('hash', {
        sha256,
        fileName: activeImage.name,
        fileSize: activeImage.size,
      });
      addNotification('success', 'SHA-256 Generated', 'Cryptographic digest computed from raw file bytes.');
    } catch (err) {
      setError(err?.message || 'Failed to compute SHA-256 hash.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!primaryHash) return;
    await navigator.clipboard.writeText(primaryHash);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadHash = () => {
    if (!primaryHash || !activeImage) return;
    const payload = {
      algorithm: 'SHA-256',
      fileName: activeImage.name,
      fileSizeBytes: activeImage.size,
      sha256: primaryHash,
      generatedAt: new Date().toISOString(),
    };
    downloadText(JSON.stringify(payload, null, 2), `${activeImage.name}.sha256.json`, 'application/json');
  };

  const handleSecondFileUpload = async (file) => {
    const loaded = await validateAndLoadImage(file);
    if (secondFile?.objectUrl) URL.revokeObjectURL(secondFile.objectUrl);
    setSecondFile(loaded);
    const hash = await computeFileSha256(file);
    setSecondHash(hash);
    if (primaryHash) {
      setCompareResult(compareSha256Hashes(primaryHash, hash));
    }
  };

  const handleManualCompare = () => {
    if (!primaryHash) {
      setError('Generate the primary SHA-256 hash first.');
      return;
    }
    setCompareResult(compareSha256Hashes(primaryHash, manualHash));
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon={Fingerprint}
        title="SHA-256 Hash Verification"
        description="Compute and compare cryptographic SHA-256 digests directly from raw file bytes via the Web Crypto API."
        actions={
          activeImage && (
            <button
              type="button"
              onClick={handleCompute}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#7357E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6246D7] transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {loading ? 'Hashing...' : primaryHash ? 'Recompute SHA-256' : 'Generate SHA-256'}
            </button>
          )
        }
      />

      {!isWebCryptoAvailable() && (
        <ErrorAlert
          title="Web Crypto Unavailable"
          message="Your current browser context does not expose crypto.subtle. Use HTTPS or localhost to enable SHA-256 hashing."
        />
      )}

      <ImageUpload />

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}

      {primaryHash && (
        <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#172033]">Primary File SHA-256 Digest</h2>
              <p className="text-xs text-[#64748B]">
                {activeImage.name} • {formatBytes(activeImage.size)}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF2] px-3 py-1.5 text-xs font-semibold text-[#172033] hover:border-[#7357E8] cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Hash'}
              </button>
              <button
                type="button"
                onClick={handleDownloadHash}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF2] px-3 py-1.5 text-xs font-semibold text-[#172033] hover:border-[#7357E8] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#E8EAF2] p-3.5 font-mono text-xs sm:text-sm text-[#172033] break-all select-all">
            {primaryHash}
          </div>
        </div>
      )}

      {/* Compare against second file or pasted hash */}
      {primaryHash && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs space-y-3">
            <h3 className="text-sm font-bold text-[#172033]">Compare with Another Image File</h3>
            <ImageUpload
              compact
              label="Upload Second File to Verify"
              image={secondFile}
              onUpload={handleSecondFileUpload}
              onClear={() => {
                if (secondFile?.objectUrl) URL.revokeObjectURL(secondFile.objectUrl);
                setSecondFile(null);
                setSecondHash('');
                setCompareResult(null);
              }}
            />
            {secondHash && (
              <div className="rounded-lg bg-[#F8FAFC] p-2.5 font-mono text-[11px] text-[#64748B] break-all">
                {secondHash}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs space-y-3">
            <h3 className="text-sm font-bold text-[#172033]">Compare with Expected SHA-256 String</h3>
            <input
              type="text"
              value={manualHash}
              onChange={(e) => setManualHash(e.target.value)}
              placeholder="Paste 64-character hex SHA-256 hash..."
              className="w-full rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-xs text-[#172033] focus:border-[#7357E8] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleManualCompare}
              className="inline-flex items-center gap-2 rounded-xl bg-[#7357E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6246D7] cursor-pointer"
            >
              Verify Hash Match
            </button>
          </div>
        </div>
      )}

      {compareResult && (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 ${
            !compareResult.valid
              ? 'border-[#F59E0B]/40 bg-[#F59E0B]/5'
              : compareResult.match
              ? 'border-[#16A34A]/40 bg-[#16A34A]/5'
              : 'border-[#EF4444]/40 bg-[#EF4444]/5'
          }`}
        >
          {compareResult.match ? (
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#16A34A]" />
          ) : (
            <ShieldAlert className="h-5 w-5 shrink-0 text-[#EF4444]" />
          )}
          <div>
            <p className="text-sm font-bold text-[#172033]">
              {!compareResult.valid
                ? 'Invalid Hash Input'
                : compareResult.match
                ? 'Exact Byte Match Confirmed'
                : 'Hashes Do Not Match'}
            </p>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {!compareResult.valid
                ? compareResult.reason
                : compareResult.match
                ? 'Identical SHA-256 digests provide strong cryptographic evidence that both files contain identical raw bytes.'
                : 'The two SHA-256 digests differ, meaning the underlying file bytes are not identical.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
