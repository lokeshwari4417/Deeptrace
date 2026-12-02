import { useRef, useState } from 'react';
import { RefreshCw, Trash2, UploadCloud, FileImage, Loader2 } from 'lucide-react';
import { useForensic } from '../../context/ForensicContext';
import { formatAspectRatio, formatBytes, formatNumber } from '../../utils/formatters';
import ErrorAlert from '../common/ErrorAlert';

/**
 * Reusable ImageUpload component with Pinterest-inspired warm styling.
 */
export default function ImageUpload({
  image: propImage,
  onUpload: propOnUpload,
  onClear: propOnClear,
  loading: propLoading,
  error: propError,
  label = 'Upload Image for Forensic Analysis',
  compact = false,
}) {
  const ctx = useForensic();
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState(null);

  const isControlled = propOnUpload !== undefined;
  const currentImage = isControlled ? propImage : ctx.activeImage;
  const isLoading = isControlled ? Boolean(propLoading) : ctx.imageLoading;
  const displayError = isControlled ? (propError || localError) : (localError || ctx.imageError);

  const handleFiles = async (files) => {
    const file = files?.[0];
    if (!file) return;
    setLocalError(null);
    try {
      if (isControlled) {
        await propOnUpload(file);
      } else {
        await ctx.uploadImage(file);
      }
    } catch (err) {
      setLocalError(err?.message || 'Could not load the selected image.');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer?.files?.length) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleClear = () => {
    setLocalError(null);
    if (inputRef.current) inputRef.current.value = '';
    if (isControlled) {
      propOnClear?.();
    } else {
      ctx.clearImage();
    }
  };

  const openPicker = () => {
    if (inputRef.current) {
      inputRef.current.value = '';
      inputRef.current.click();
    }
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.bmp,image/jpeg,image/png,image/webp,image/bmp"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {!currentImage ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragActive(false);
          }}
          onDrop={handleDrop}
          onClick={openPicker}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openPicker();
            }
          }}
          className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-[24px] border-2 border-dashed transition-all duration-200 ${
            compact ? 'px-5 py-8' : 'px-8 py-12'
          } ${
            dragActive
              ? 'border-[#E76F51] bg-[#FFF4EF] scale-[1.01] shadow-[0_10px_30px_-10px_rgba(231,111,81,0.28)]'
              : 'border-[#F0E6E2] bg-gradient-to-br from-white via-[#FFFBF8] to-[#FFF4EF]/60 hover:border-[#E76F51]/60 hover:shadow-[0_10px_28px_-10px_rgba(41,36,45,0.08)]'
          }`}
        >
          {isLoading ? (
            <div className="flex flex-col items-center gap-3 py-3">
              <Loader2 className="h-10 w-10 animate-spin text-[#E76F51]" />
              <p className="text-base font-semibold text-[#29242D]">Validating & decoding image...</p>
            </div>
          ) : (
            <>
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFD6C2] to-[#F8DCE6] text-[#E76F51] shadow-xs transition-transform duration-200 group-hover:scale-110 group-hover:-translate-y-0.5">
                <UploadCloud className="h-7 w-7" />
              </div>
              <p className="text-lg sm:text-[19px] font-bold text-[#29242D] text-center">{label}</p>
              <p className="mt-1.5 text-sm sm:text-base text-[#77717D] text-center">
                Drag and drop an image here, or{' '}
                <span className="font-bold text-[#E76F51] underline decoration-[#FFD6C2] decoration-2 underline-offset-4">
                  browse files
                </span>
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {['JPG', 'JPEG', 'PNG', 'WEBP', 'BMP'].map((fmt) => (
                  <span
                    key={fmt}
                    className="rounded-lg border border-[#F0E6E2] bg-white px-2.5 py-1 text-xs font-semibold text-[#77717D]"
                  >
                    {fmt}
                  </span>
                ))}
                <span className="text-xs font-medium text-[#77717D] ml-1">• Max 50 MB</span>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5 shadow-[0_6px_24px_-8px_rgba(41,36,45,0.07)] animate-card-enter">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative h-32 w-full sm:w-44 shrink-0 overflow-hidden rounded-2xl border border-[#F0E6E2] bg-[#FFF4EF] flex items-center justify-center p-1.5">
              <img
                src={currentImage.objectUrl}
                alt={currentImage.name}
                className="max-h-full max-w-full rounded-xl object-contain"
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FileImage className="h-5 w-5 shrink-0 text-[#E76F51]" />
                    <h3 className="truncate text-lg font-bold text-[#29242D]" title={currentImage.name}>
                      {currentImage.name}
                    </h3>
                  </div>
                  <p className="mt-1 text-sm text-[#77717D]">
                    Detected Format: <span className="font-semibold text-[#29242D]">{currentImage.detectedFormat}</span>
                    {' • '}MIME: <span className="font-mono text-xs">{currentImage.type}</span>
                  </p>
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl bg-[#FFFBF8] px-3 py-2 border border-[#F0E6E2]">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#77717D]">Dimensions</span>
                  <span className="text-sm font-bold text-[#29242D]">
                    {currentImage.width} × {currentImage.height}
                  </span>
                </div>
                <div className="rounded-xl bg-[#FFFBF8] px-3 py-2 border border-[#F0E6E2]">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#77717D]">File Size</span>
                  <span className="text-sm font-bold text-[#29242D]">{formatBytes(currentImage.size)}</span>
                </div>
                <div className="rounded-xl bg-[#FFFBF8] px-3 py-2 border border-[#F0E6E2]">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#77717D]">Aspect Ratio</span>
                  <span className="text-sm font-bold text-[#29242D]">
                    {formatAspectRatio(currentImage.width, currentImage.height)}
                  </span>
                </div>
                <div className="rounded-xl bg-[#FFFBF8] px-3 py-2 border border-[#F0E6E2]">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#77717D]">Pixels</span>
                  <span className="text-sm font-bold text-[#29242D]">
                    {formatNumber(currentImage.pixelCount)}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={openPicker}
                  disabled={isLoading}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#F0E6E2] bg-white px-4 py-2 text-sm font-semibold text-[#29242D] hover:border-[#E76F51] hover:text-[#E76F51] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  Replace Image
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={isLoading}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#DC5262]/30 bg-[#DC5262]/8 px-4 py-2 text-sm font-semibold text-[#DC5262] hover:bg-[#DC5262]/15 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {displayError && (
        <ErrorAlert
          title="Image Upload Error"
          message={displayError}
          onDismiss={() => setLocalError(null)}
        />
      )}
    </div>
  );
}
