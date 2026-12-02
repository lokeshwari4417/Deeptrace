import { useState } from 'react';
import { FileText, Download, Play, MapPin, Eye, EyeOff, AlertTriangle, Loader2 } from 'lucide-react';
import { useForensic } from '../context/ForensicContext';
import ModuleHeader from '../components/common/ModuleHeader';
import ImageUpload from '../components/upload/ImageUpload';
import ErrorAlert from '../components/common/ErrorAlert';
import EmptyState from '../components/common/EmptyState';
import { analyzeImageMetadata } from '../services/metadataService';
import { downloadText, formatNumber } from '../utils/formatters';

export default function MetadataAnalyzer() {
  const { activeImage, results, recordModuleResult, addNotification } = useForensic();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [gpsRevealId, setGpsRevealId] = useState(null);

  const data = results.metadata;
  const revealGps = Boolean(activeImage?.id && gpsRevealId === activeImage.id);

  const handleAnalyze = async () => {
    if (!activeImage) return;
    setLoading(true);
    setError(null);
    setGpsRevealId(null);
    try {
      const meta = await analyzeImageMetadata(activeImage);
      recordModuleResult('metadata', meta);
      addNotification('success', 'Metadata Extracted', 'Technical properties and EXIF tags parsed.');
    } catch (err) {
      setError(err?.message || 'Failed to extract metadata.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!data) return;
    const exportObj = {
      exportedAt: new Date().toISOString(),
      ...data,
    };
    downloadText(
      JSON.stringify(exportObj, null, 2),
      `${activeImage?.name || 'image'}_metadata.json`,
      'application/json'
    );
  };

  return (
    <div className="space-y-7">
      <ModuleHeader
        icon={FileText}
        title="Image Metadata & EXIF Analyzer"
        description="Inspect file properties, camera make/model, exposure settings, software tags, and GPS coordinates."
        actions={
          activeImage && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#E76F51] to-[#D85A75] px-5 py-3 text-[15px] sm:text-base font-bold text-white shadow-[0_8px_20px_-6px_rgba(231,111,81,0.45)] hover:opacity-95 transition-all cursor-pointer disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
                {loading ? 'Extracting...' : data ? 'Re-extract Metadata' : 'Extract Metadata'}
              </button>
              {data && (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#F0E6E2] bg-white px-4 py-3 text-[15px] font-semibold text-[#29242D] hover:border-[#E76F51] hover:text-[#E76F51] transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  Download JSON
                </button>
              )}
            </div>
          )
        }
      />

      <ImageUpload />

      {error && <ErrorAlert message={error} onRetry={handleAnalyze} onDismiss={() => setError(null)} />}

      {!activeImage && (
        <EmptyState
          icon={FileText}
          title="No Image Selected"
          description="Upload a JPG, PNG, WEBP, or BMP image above to inspect its technical properties and embedded EXIF metadata."
        />
      )}

      {activeImage && !data && !loading && (
        <EmptyState
          icon={FileText}
          title="Ready to Extract Metadata"
          description="Click 'Extract Metadata' to parse file headers, EXIF/XMP/IPTC tags, and color mode."
          action={
            <button
              type="button"
              onClick={handleAnalyze}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#E76F51] to-[#D85A75] px-5 py-3 text-base font-bold text-white shadow-sm cursor-pointer"
            >
              <Play className="h-5 w-5" />
              Extract Metadata
            </button>
          }
        />
      )}

      {data && (
        <div className="space-y-6 animate-card-enter">
          {data.parseWarning && (
            <div className="flex items-start gap-3 rounded-2xl border border-[#E6A23C]/40 bg-[#FFF0D9]/70 p-4 text-[15px] text-[#77717D]">
              <AlertTriangle className="h-5 w-5 shrink-0 text-[#E6A23C]" />
              <span>{data.parseWarning}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)]">
              <h2 className="text-xl font-bold text-[#29242D] mb-4">File & Image Properties</h2>
              <dl className="divide-y divide-[#F0E6E2] text-[15px]">
                {[
                  ['File Name', data.fileInfo.fileName],
                  ['Extension', data.fileInfo.extension],
                  ['MIME Type', data.fileInfo.mimeType],
                  ['Detected Format', data.fileInfo.detectedFormat],
                  ['File Size', `${data.fileInfo.fileSize} (${formatNumber(data.fileInfo.fileSizeBytes)} bytes)`],
                  ['Dimensions', `${data.fileInfo.width} × ${data.fileInfo.height} px`],
                  ['Aspect Ratio', data.fileInfo.aspectRatio],
                  ['Total Pixels', formatNumber(data.fileInfo.pixelCount)],
                  ['Color Mode', data.fileInfo.colorMode],
                ].map(([label, val]) => (
                  <div key={label} className="flex justify-between gap-4 py-3">
                    <dt className="text-[#77717D] font-medium">{label}</dt>
                    <dd className="text-right font-bold text-[#29242D] break-all">{val}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="space-y-6">
              <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)]">
                <h2 className="text-xl font-bold text-[#29242D] mb-4">Camera & Capture Details</h2>
                <dl className="divide-y divide-[#F0E6E2] text-[15px]">
                  {[
                    ['Camera Manufacturer', data.cameraInfo.make],
                    ['Camera Model', data.cameraInfo.model],
                    ['Lens Model', data.cameraInfo.lensModel],
                    ['Capture Date', data.cameraInfo.captureDate],
                    ['Exposure Info', data.cameraInfo.exposureSummary],
                    ['Software / Editor', data.cameraInfo.software],
                    ['Orientation', data.cameraInfo.orientation],
                  ].map(([label, val]) => (
                    <div key={label} className="flex justify-between gap-4 py-3">
                      <dt className="text-[#77717D] font-medium">{label}</dt>
                      <dd className="text-right font-bold text-[#29242D] break-all">{val}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)]">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-[#E76F51]" />
                    <h2 className="text-xl font-bold text-[#29242D]">GPS Location Metadata</h2>
                  </div>
                  {data.gpsInfo.available && (
                    <button
                      type="button"
                      onClick={() => setGpsRevealId(revealGps ? null : activeImage?.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0E6E2] px-3 py-1.5 text-sm font-bold text-[#E76F51] hover:bg-[#FFF4EF] cursor-pointer"
                    >
                      {revealGps ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      {revealGps ? 'Hide Coordinates' : 'Reveal Coordinates'}
                    </button>
                  )}
                </div>

                {!data.gpsInfo.available ? (
                  <p className="text-[15px] text-[#77717D]">Not available — No GPS coordinates embedded in this file.</p>
                ) : !revealGps ? (
                  <div className="rounded-2xl border border-[#E6A23C]/40 bg-[#FFF0D9]/60 p-4 text-sm text-[#77717D]">
                    <p className="font-bold text-[#29242D]">Privacy Warning</p>
                    <p className="mt-1 leading-relaxed">
                      GPS coordinates were detected in this image. Revealing them may expose a sensitive physical
                      location. Click &ldquo;Reveal Coordinates&rdquo; above if you wish to view them.
                    </p>
                  </div>
                ) : (
                  <dl className="divide-y divide-[#F0E6E2] text-[15px]">
                    <div className="flex justify-between py-2.5">
                      <dt className="text-[#77717D]">Latitude</dt>
                      <dd className="font-mono font-bold text-[#29242D]">{data.gpsInfo.latitude}</dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-[#77717D]">Longitude</dt>
                      <dd className="font-mono font-bold text-[#29242D]">{data.gpsInfo.longitude}</dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-[#77717D]">Altitude</dt>
                      <dd className="font-mono font-bold text-[#29242D]">{data.gpsInfo.altitude}</dd>
                    </div>
                  </dl>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)]">
            <h2 className="text-xl font-bold text-[#29242D] mb-4">
              All Extracted Tags ({Object.keys(data.rawTags).length})
            </h2>
            {Object.keys(data.rawTags).length === 0 ? (
              <p className="text-[15px] text-[#77717D]">
                No embedded EXIF/XMP/IPTC tags were found. Social media platforms and messaging apps commonly strip
                metadata upon upload.
              </p>
            ) : (
              <div className="max-h-80 overflow-y-auto rounded-2xl border border-[#F0E6E2]">
                <table className="w-full text-left text-sm sm:text-[15px]">
                  <thead className="sticky top-0 bg-[#FFF4EF] text-[#77717D] border-b border-[#F0E6E2]">
                    <tr>
                      <th className="px-4 py-3 font-bold">Tag Name</th>
                      <th className="px-4 py-3 font-bold">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E6E2]">
                    {Object.entries(data.rawTags).map(([k, v]) => (
                      <tr key={k} className="hover:bg-[#FFFBF8]">
                        <td className="px-4 py-2.5 font-mono font-semibold text-[#E76F51]">{k}</td>
                        <td className="px-4 py-2.5 text-[#29242D] break-all">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#F0E6E2] bg-[#FFF4EF]/60 p-4 text-sm text-[#77717D]">
            <strong className="text-[#29242D]">Forensic Note:</strong> Embedded metadata can be stripped by web
            platforms, omitted by screenshots, or altered using metadata editors. Absence of EXIF is not proof of
            manipulation, and presence of EXIF is not proof of authenticity.
          </div>
        </div>
      )}
    </div>
  );
}
