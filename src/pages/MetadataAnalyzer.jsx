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
  const [revealGps, setRevealGps] = useState(false);

  const data = results.metadata;

  const handleAnalyze = async () => {
    if (!activeImage) return;
    setLoading(true);
    setError(null);
    setRevealGps(false);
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
    <div className="space-y-6">
      <ModuleHeader
        icon={FileText}
        title="Image Metadata & EXIF Analyzer"
        description="Inspect file properties, camera make/model, exposure settings, software tags, and GPS coordinates."
        actions={
          activeImage && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#7357E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6246D7] transition-colors cursor-pointer disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                {loading ? 'Extracting...' : data ? 'Re-extract Metadata' : 'Extract Metadata'}
              </button>
              {data && (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF2] bg-white px-3.5 py-2 text-sm font-medium text-[#172033] hover:border-[#7357E8] hover:text-[#7357E8] transition-colors cursor-pointer"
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
              className="inline-flex items-center gap-2 rounded-xl bg-[#7357E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6246D7] cursor-pointer"
            >
              <Play className="h-4 w-4" />
              Extract Metadata
            </button>
          }
        />
      )}

      {data && (
        <div className="space-y-6">
          {data.parseWarning && (
            <div className="flex items-start gap-3 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/5 p-4 text-sm text-[#64748B]">
              <AlertTriangle className="h-5 w-5 shrink-0 text-[#F59E0B]" />
              <span>{data.parseWarning}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* File Properties */}
            <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs">
              <h2 className="text-base font-bold text-[#172033] mb-4">File & Image Properties</h2>
              <dl className="divide-y divide-[#E8EAF2] text-sm">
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
                  <div key={label} className="flex justify-between gap-4 py-2.5">
                    <dt className="text-[#64748B] font-medium">{label}</dt>
                    <dd className="text-right font-semibold text-[#172033] break-all">{val}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Camera & Software Info */}
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs">
                <h2 className="text-base font-bold text-[#172033] mb-4">Camera & Capture Details</h2>
                <dl className="divide-y divide-[#E8EAF2] text-sm">
                  {[
                    ['Camera Manufacturer', data.cameraInfo.make],
                    ['Camera Model', data.cameraInfo.model],
                    ['Lens Model', data.cameraInfo.lensModel],
                    ['Capture Date', data.cameraInfo.captureDate],
                    ['Exposure Info', data.cameraInfo.exposureSummary],
                    ['Software / Editor', data.cameraInfo.software],
                    ['Orientation', data.cameraInfo.orientation],
                  ].map(([label, val]) => (
                    <div key={label} className="flex justify-between gap-4 py-2.5">
                      <dt className="text-[#64748B] font-medium">{label}</dt>
                      <dd className="text-right font-semibold text-[#172033] break-all">{val}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* GPS Privacy Card */}
              <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#7357E8]" />
                    <h2 className="text-base font-bold text-[#172033]">GPS Location Metadata</h2>
                  </div>
                  {data.gpsInfo.available && (
                    <button
                      type="button"
                      onClick={() => setRevealGps((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF2] px-2.5 py-1 text-xs font-semibold text-[#7357E8] hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      {revealGps ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {revealGps ? 'Hide Coordinates' : 'Reveal Coordinates'}
                    </button>
                  )}
                </div>

                {!data.gpsInfo.available ? (
                  <p className="text-sm text-[#64748B]">Not available — No GPS coordinates embedded in this file.</p>
                ) : !revealGps ? (
                  <div className="rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/5 p-3.5 text-xs text-[#64748B]">
                    <p className="font-semibold text-[#172033]">Privacy Warning</p>
                    <p className="mt-1">
                      GPS coordinates were detected in this image. Revealing them may expose a sensitive physical
                      location. Click &ldquo;Reveal Coordinates&rdquo; above if you wish to view them.
                    </p>
                  </div>
                ) : (
                  <dl className="divide-y divide-[#E8EAF2] text-sm">
                    <div className="flex justify-between py-2">
                      <dt className="text-[#64748B]">Latitude</dt>
                      <dd className="font-mono font-semibold text-[#172033]">{data.gpsInfo.latitude}</dd>
                    </div>
                    <div className="flex justify-between py-2">
                      <dt className="text-[#64748B]">Longitude</dt>
                      <dd className="font-mono font-semibold text-[#172033]">{data.gpsInfo.longitude}</dd>
                    </div>
                    <div className="flex justify-between py-2">
                      <dt className="text-[#64748B]">Altitude</dt>
                      <dd className="font-mono font-semibold text-[#172033]">{data.gpsInfo.altitude}</dd>
                    </div>
                  </dl>
                )}
              </div>
            </div>
          </div>

          {/* Raw EXIF Tags Table */}
          <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#172033]">All Extracted Tags ({Object.keys(data.rawTags).length})</h2>
            </div>
            {Object.keys(data.rawTags).length === 0 ? (
              <p className="text-sm text-[#64748B]">
                No embedded EXIF/XMP/IPTC tags were found. Social media platforms and messaging apps commonly strip
                metadata upon upload.
              </p>
            ) : (
              <div className="max-h-72 overflow-y-auto rounded-xl border border-[#E8EAF2]">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-[#F8FAFC] text-[#64748B] border-b border-[#E8EAF2]">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Tag Name</th>
                      <th className="px-4 py-2.5 font-semibold">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EAF2]">
                    {Object.entries(data.rawTags).map(([k, v]) => (
                      <tr key={k} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-2 font-mono font-medium text-[#7357E8]">{k}</td>
                        <td className="px-4 py-2 text-[#172033] break-all">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
            <strong className="text-[#172033]">Forensic Note:</strong> Embedded metadata can be stripped by web
            platforms, omitted by screenshots, or altered using metadata editors. Absence of EXIF is not proof of
            manipulation, and presence of EXIF is not proof of authenticity.
          </div>
        </div>
      )}
    </div>
  );
}
