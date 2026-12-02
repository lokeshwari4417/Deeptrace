import { useEffect, useMemo, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2, RotateCcw, Crop, Download, Move } from 'lucide-react';
import { useForensic } from '../context/ForensicContext';
import ModuleHeader from '../components/common/ModuleHeader';
import ImageUpload from '../components/upload/ImageUpload';
import EmptyState from '../components/common/EmptyState';
import { decodeImageUrl } from '../utils/imageLoader';
import { buildChannelCanvas, cropImageToDataUrl, getPixelDetails } from '../services/inspectorService';
import { downloadDataUrl } from '../utils/formatters';

export default function ImageInspector() {
  const { activeImage } = useForensic();
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const [imgEl, setImgEl] = useState(null);
  const [sourceImageData, setSourceImageData] = useState(null);

  const [channel, setChannel] = useState('all');
  const [mode, setMode] = useState('pan'); // 'pan' | 'crop'
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [pixelInfo, setPixelInfo] = useState(null);

  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [cropRect, setCropRect] = useState(null);
  const [croppedResult, setCroppedResult] = useState(null);

  // Decode image and cache ImageData
  useEffect(() => {
    let cancelled = false;
    if (!activeImage?.objectUrl) {
      return;
    }

    decodeImageUrl(activeImage.objectUrl).then((img) => {
      if (cancelled) return;
      setImgEl(img);
      const off = document.createElement('canvas');
      off.width = img.naturalWidth;
      off.height = img.naturalHeight;
      const ctx = off.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, img.naturalWidth, img.naturalHeight);
      setSourceImageData(data);
      setCropRect(null);
      setCroppedResult(null);

      // Fit to container
      const cont = containerRef.current;
      if (cont) {
        const fitScale = Math.min(
          (cont.clientWidth - 24) / img.naturalWidth,
          (480 - 24) / img.naturalHeight,
          1
        );
        setZoom(Math.max(0.1, Number(fitScale.toFixed(3))));
        setOffset({
          x: Math.round((cont.clientWidth - img.naturalWidth * fitScale) / 2),
          y: Math.round((480 - img.naturalHeight * fitScale) / 2),
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeImage]);

  // Rebuild channel canvas when channel or sourceImageData changes
  const channelCanvas = useMemo(() => {
    if (!sourceImageData) return null;
    return buildChannelCanvas(sourceImageData, channel);
  }, [sourceImageData, channel]);

  // Render viewport canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const cont = containerRef.current;
    if (!canvas || !cont || !channelCanvas) return;

    canvas.width = cont.clientWidth;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(offset.x, offset.y);
    ctx.scale(zoom, zoom);
    ctx.imageSmoothingEnabled = zoom < 2;
    ctx.drawImage(channelCanvas, 0, 0);

    if (cropRect && cropRect.width > 0 && cropRect.height > 0) {
      ctx.strokeStyle = '#7357E8';
      ctx.lineWidth = 2 / zoom;
      ctx.fillStyle = 'rgba(115, 87, 232, 0.18)';
      ctx.fillRect(cropRect.x, cropRect.y, cropRect.width, cropRect.height);
      ctx.strokeRect(cropRect.x, cropRect.y, cropRect.width, cropRect.height);
    }

    ctx.restore();
  }, [channelCanvas, zoom, offset, cropRect]);

  const clientToImageCoords = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    return {
      cx,
      cy,
      ix: Math.floor((cx - offset.x) / zoom),
      iy: Math.floor((cy - offset.y) / zoom),
    };
  };

  const handleMouseDown = (e) => {
    if (!imgEl) return;
    const { cx, cy, ix, iy } = clientToImageCoords(e);
    setIsDragging(true);
    if (mode === 'pan') {
      setDragStart({ x: cx - offset.x, y: cy - offset.y });
    } else {
      const clampedX = Math.max(0, Math.min(imgEl.naturalWidth, ix));
      const clampedY = Math.max(0, Math.min(imgEl.naturalHeight, iy));
      setDragStart({ x: clampedX, y: clampedY });
      setCropRect({ x: clampedX, y: clampedY, width: 0, height: 0 });
    }
  };

  const handleMouseMove = (e) => {
    if (!imgEl || !sourceImageData) return;
    const { cx, cy, ix, iy } = clientToImageCoords(e);
    setPixelInfo(getPixelDetails(sourceImageData, ix, iy));

    if (!isDragging) return;
    if (mode === 'pan') {
      setOffset({ x: cx - dragStart.x, y: cy - dragStart.y });
    } else {
      const clampedX = Math.max(0, Math.min(imgEl.naturalWidth, ix));
      const clampedY = Math.max(0, Math.min(imgEl.naturalHeight, iy));
      setCropRect({
        x: Math.min(dragStart.x, clampedX),
        y: Math.min(dragStart.y, clampedY),
        width: Math.abs(clampedX - dragStart.x),
        height: Math.abs(clampedY - dragStart.y),
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    if (mode === 'crop' && cropRect && cropRect.width >= 4 && cropRect.height >= 4 && imgEl) {
      setCroppedResult(cropImageToDataUrl(imgEl, cropRect));
    }
  };

  const fitToScreen = () => {
    if (!imgEl || !containerRef.current) return;
    const cont = containerRef.current;
    const fitScale = Math.min((cont.clientWidth - 24) / imgEl.naturalWidth, (480 - 24) / imgEl.naturalHeight, 1);
    setZoom(Math.max(0.1, Number(fitScale.toFixed(3))));
    setOffset({
      x: Math.round((cont.clientWidth - imgEl.naturalWidth * fitScale) / 2),
      y: Math.round((480 - imgEl.naturalHeight * fitScale) / 2),
    });
  };

  const actualSize = () => {
    if (!imgEl || !containerRef.current) return;
    const cont = containerRef.current;
    setZoom(1);
    setOffset({
      x: Math.round((cont.clientWidth - imgEl.naturalWidth) / 2),
      y: Math.round((480 - imgEl.naturalHeight) / 2),
    });
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon={ZoomIn}
        title="Image Inspector"
        description="Zoom, pan, inspect exact pixel RGB/HEX/Grayscale values, isolate channels, and crop regions."
      />

      <ImageUpload />

      {!activeImage && (
        <EmptyState
          icon={ZoomIn}
          title="No Image Selected"
          description="Upload an image above to open the interactive pixel inspector."
        />
      )}

      {activeImage && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8EAF2] bg-white p-3.5 shadow-2xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMode('pan')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  mode === 'pan' ? 'bg-[#7357E8] text-white' : 'border border-[#E8EAF2] text-[#64748B]'
                }`}
              >
                <Move className="h-3.5 w-3.5" />
                Pan & Inspect
              </button>
              <button
                type="button"
                onClick={() => setMode('crop')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  mode === 'crop' ? 'bg-[#7357E8] text-white' : 'border border-[#E8EAF2] text-[#64748B]'
                }`}
              >
                <Crop className="h-3.5 w-3.5" />
                Crop Selection
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {['all', 'red', 'green', 'blue'].map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannel(ch)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                    channel === ch
                      ? 'bg-[#172033] text-white'
                      : 'border border-[#E8EAF2] bg-[#F8FAFC] text-[#64748B]'
                  }`}
                >
                  {ch === 'all' ? 'All RGB' : ch}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.1, Number((z * 0.8).toFixed(2))))}
                className="rounded-lg border border-[#E8EAF2] p-1.5 text-[#64748B] hover:text-[#172033] cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="font-mono text-xs font-semibold w-12 text-center">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(16, Number((z * 1.25).toFixed(2))))}
                className="rounded-lg border border-[#E8EAF2] p-1.5 text-[#64748B] hover:text-[#172033] cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={fitToScreen}
                className="rounded-lg border border-[#E8EAF2] px-2.5 py-1 text-xs font-medium text-[#64748B] hover:text-[#172033] cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5 inline mr-1" />
                Fit
              </button>
              <button
                type="button"
                onClick={actualSize}
                className="rounded-lg border border-[#E8EAF2] px-2.5 py-1 text-xs font-medium text-[#64748B] hover:text-[#172033] cursor-pointer"
              >
                100%
              </button>
              <button
                type="button"
                onClick={() => {
                  fitToScreen();
                  setChannel('all');
                  setCropRect(null);
                  setCroppedResult(null);
                }}
                className="rounded-lg border border-[#E8EAF2] px-2.5 py-1 text-xs font-medium text-[#64748B] hover:text-[#172033] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 inline mr-1" />
                Reset
              </button>
            </div>
          </div>

          {/* Canvas + Readout */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
            <div
              ref={containerRef}
              className="lg:col-span-3 overflow-hidden rounded-2xl border border-[#E8EAF2] bg-[#F1F5F9] relative"
              style={{ height: 480 }}
            >
              <canvas
                ref={canvasRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={() => setIsDragging(false)}
                className={mode === 'crop' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}
              />
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-[#E8EAF2] bg-white p-4 shadow-2xs space-y-3">
                <h3 className="text-sm font-bold text-[#172033]">Pixel Readout</h3>
                {pixelInfo ? (
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center gap-3">
                      <div
                        className="h-10 w-10 rounded-xl border border-[#E8EAF2] shrink-0"
                        style={{ backgroundColor: pixelInfo.hex }}
                      />
                      <div>
                        <p className="font-mono font-bold text-[#172033]">{pixelInfo.hex}</p>
                        <p className="font-mono text-[#64748B]">
                          ({pixelInfo.x}, {pixelInfo.y})
                        </p>
                      </div>
                    </div>
                    <dl className="divide-y divide-[#E8EAF2]">
                      <div className="flex justify-between py-1.5">
                        <dt className="text-[#64748B]">RGB</dt>
                        <dd className="font-mono font-semibold">
                          {pixelInfo.r}, {pixelInfo.g}, {pixelInfo.b}
                        </dd>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <dt className="text-[#64748B]">Grayscale</dt>
                        <dd className="font-mono font-semibold">{pixelInfo.gray}</dd>
                      </div>
                    </dl>
                  </div>
                ) : (
                  <p className="text-xs text-[#64748B]">Move cursor over the image to inspect pixel values.</p>
                )}
              </div>

              {croppedResult && (
                <div className="rounded-2xl border border-[#E8EAF2] bg-white p-4 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#172033]">Cropped Region</h3>
                    <span className="font-mono text-[11px] text-[#64748B]">
                      {croppedResult.width}×{croppedResult.height}
                    </span>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] flex items-center justify-center max-h-40">
                    <img src={croppedResult.dataUrl} alt="Cropped Preview" className="max-h-40 object-contain" />
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadDataUrl(croppedResult.dataUrl, `${activeImage.name}_crop.png`)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#7357E8] px-3 py-2 text-xs font-semibold text-white hover:bg-[#6246D7] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Crop PNG
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
