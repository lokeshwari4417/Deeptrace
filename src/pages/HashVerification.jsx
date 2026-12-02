import { useEffect, useRef, useState } from 'react';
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
  const secondUrlRef = useRef(null);

  useEffect(() => {
    return () => {
      if (secondUrlRef.current) URL.revokeObjectURL(secondUrlRef.current);
    };
  }, []);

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
    if (secondUrlRef.current) URL.revokeObjectURL(secondUrlRef.current);
    secondUrlRef.current = loaded.objectUrl;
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
    <div className="space-y-7">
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
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#E76F51] to-[#D85A75] px-5 py-3 text-[15px] sm:text-base font-bold text-white shadow-[0_8px_20px_-6px_rgba(231,111,81,0.45)] hover:opacity-95 transition-all cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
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
        <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] space-y-4 animate-card-enter">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#29242D]">Primary File SHA-256 Digest</h2>
              <p className="text-sm text-[#77717D]">
                {activeImage.name} • {formatBytes(activeImage.size)}
              </p>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0E6E2] px-4 py-2 text-sm font-semibold text-[#29242D] hover:border-[#E76F51] cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4 text-[#249B72]" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy Hash'}
              </button>
              <button
                type="button"
                onClick={handleDownloadHash}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0E6E2] px-4 py-2 text-sm font-semibold text-[#29242D] hover:border-[#E76F51] cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Export JSON
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFFBF8] border border-[#F0E6E2] p-4 font-mono text-sm text-[#29242D] break-all select-all">
            {primaryHash}
          </div>
        </div>
      )}

      {primaryHash && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] space-y-4">
            <h3 className="text-lg font-bold text-[#29242D]">Compare with Another Image File</h3>
            <ImageUpload
              compact
              label="Upload Second File to Verify"
              image={secondFile}
              onUpload={handleSecondFileUpload}
              onClear={() => {
                if (secondUrlRef.current) {
                  URL.revokeObjectURL(secondUrlRef.current);
                  secondUrlRef.current = null;
                }
                setSecondFile(null);
                setSecondHash('');
                setCompareResult(null);
              }}
            />
            {secondHash && (
              <div className="rounded-xl bg-[#FFFBF8] border border-[#F0E6E2] p-3 font-mono text-xs text-[#77717D] break-all">
                {secondHash}
              </div>
            )}
          </div>

          <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] space-y-4">
            <h3 className="text-lg font-bold text-[#29242D]">Compare with Expected SHA-256 String</h3>
            <input
              type="text"
              value={manualHash}
              onChange={(e) => setManualHash(e.target.value)}
              placeholder="Paste 64-character hex SHA-256 hash..."
              className="w-full rounded-2xl border border-[#F0E6E2] bg-[#FFFBF8] px-4 py-3 font-mono text-sm text-[#29242D] focus:border-[#E76F51] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleManualCompare}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#E76F51] px-5 py-2.5 text-[15px] font-bold text-white hover:bg-[#D55E41] cursor-pointer"
            >
              Verify Hash Match
            </button>
          </div>
        </div>
      )}

      {compareResult && (
        <div
          className={`flex items-start gap-3.5 rounded-[22px] border p-5 animate-card-enter ${
            !compareResult.valid
              ? 'border-[#E6A23C]/40 bg-[#FFF0D9]/70'
              : compareResult.match
              ? 'border-[#249B72]/40 bg-[#249B72]/10'
              : 'border-[#DC5262]/40 bg-[#DC5262]/10'
          }`}
        >
          {compareResult.match ? (
            <ShieldCheck className="h-6 w-6 shrink-0 text-[#249B72]" />
          ) : (
            <ShieldAlert className="h-6 w-6 shrink-0 text-[#DC5262]" />
          )}
          <div>
            <p className="text-base font-bold text-[#29242D]">
              {!compareResult.valid
                ? 'Invalid Hash Input'
                : compareResult.match
                ? 'Exact Byte Match Confirmed'
                : 'Hashes Do Not Match'}
            </p>
            <p className="mt-1 text-sm sm:text-[15px] text-[#77717D]">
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
