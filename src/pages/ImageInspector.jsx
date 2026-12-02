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
  const [containerWidth, setContainerWidth] = useState(640);

  const [channel, setChannel] = useState('all');
  const [mode, setMode] = useState('pan');
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [pixelInfo, setPixelInfo] = useState(null);

  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [cropRect, setCropRect] = useState(null);
  const [croppedResult, setCroppedResult] = useState(null);

  // Track container width via ResizeObserver so canvas never clips on resize/sidebar toggle
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    setContainerWidth(el.clientWidth || 640);
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setContainerWidth(Math.round(entry.contentRect.width));
        }
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeImage]);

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

      const cont = containerRef.current;
      if (cont) {
        const cw = cont.clientWidth || 640;
        const fitScale = Math.min((cw - 24) / img.naturalWidth, (480 - 24) / img.naturalHeight, 1);
        setZoom(Math.max(0.1, Number(fitScale.toFixed(3))));
        setOffset({
          x: Math.round((cw - img.naturalWidth * fitScale) / 2),
          y: Math.round((480 - img.naturalHeight * fitScale) / 2),
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeImage]);

  const channelCanvas = useMemo(() => {
    if (!sourceImageData) return null;
    return buildChannelCanvas(sourceImageData, channel);
  }, [sourceImageData, channel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !channelCanvas) return;

    canvas.width = containerWidth;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(offset.x, offset.y);
    ctx.scale(zoom, zoom);
    ctx.imageSmoothingEnabled = zoom < 2;
    ctx.drawImage(channelCanvas, 0, 0);

    if (cropRect && cropRect.width > 0 && cropRect.height > 0) {
      ctx.strokeStyle = '#E76F51';
      ctx.lineWidth = 2 / zoom;
      ctx.fillStyle = 'rgba(231, 111, 81, 0.18)';
      ctx.fillRect(cropRect.x, cropRect.y, cropRect.width, cropRect.height);
      ctx.strokeRect(cropRect.x, cropRect.y, cropRect.width, cropRect.height);
    }

    ctx.restore();
  }, [channelCanvas, zoom, offset, cropRect, containerWidth]);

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

  const handleWheel = (e) => {
    if (!imgEl) return;
    e.preventDefault();
    const { cx, cy } = clientToImageCoords(e);
    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    const nextZoom = Math.min(16, Math.max(0.1, Number((zoom * factor).toFixed(3))));
    const scaleRatio = nextZoom / zoom;
    setOffset({
      x: Math.round(cx - (cx - offset.x) * scaleRatio),
      y: Math.round(cy - (cy - offset.y) * scaleRatio),
    });
    setZoom(nextZoom);
  };

  const fitToScreen = () => {
    if (!imgEl || !containerRef.current) return;
    const cw = containerRef.current.clientWidth || containerWidth;
    const fitScale = Math.min((cw - 24) / imgEl.naturalWidth, (480 - 24) / imgEl.naturalHeight, 1);
    setZoom(Math.max(0.1, Number(fitScale.toFixed(3))));
    setOffset({
      x: Math.round((cw - imgEl.naturalWidth * fitScale) / 2),
      y: Math.round((480 - imgEl.naturalHeight * fitScale) / 2),
    });
  };

  const actualSize = () => {
    if (!imgEl || !containerRef.current) return;
    const cw = containerRef.current.clientWidth || containerWidth;
    setZoom(1);
    setOffset({
      x: Math.round((cw - imgEl.naturalWidth) / 2),
      y: Math.round((480 - imgEl.naturalHeight) / 2),
    });
  };

  return (
    <div className="space-y-7">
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
        <div className="space-y-5 animate-card-enter">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-[#F0E6E2] bg-white p-4 shadow-[0_6px_22px_-8px_rgba(41,36,45,0.06)]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMode('pan')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold cursor-pointer ${
                  mode === 'pan' ? 'bg-[#E76F51] text-white' : 'border border-[#F0E6E2] text-[#77717D]'
                }`}
              >
                <Move className="h-4 w-4" />
                Pan & Inspect
              </button>
              <button
                type="button"
                onClick={() => setMode('crop')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold cursor-pointer ${
                  mode === 'crop' ? 'bg-[#E76F51] text-white' : 'border border-[#F0E6E2] text-[#77717D]'
                }`}
              >
                <Crop className="h-4 w-4" />
                Crop Selection
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {['all', 'red', 'green', 'blue'].map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannel(ch)}
                  className={`rounded-xl px-3 py-2 text-sm font-bold capitalize cursor-pointer ${
                    channel === ch
                      ? 'bg-[#29242D] text-white'
                      : 'border border-[#F0E6E2] bg-[#FFFBF8] text-[#77717D]'
                  }`}
                >
                  {ch === 'all' ? 'All RGB' : ch}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.1, Number((z * 0.8).toFixed(2))))}
                className="rounded-xl border border-[#F0E6E2] p-2 text-[#77717D] hover:text-[#29242D] cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="font-mono text-sm font-bold w-14 text-center">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(16, Number((z * 1.25).toFixed(2))))}
                className="rounded-xl border border-[#F0E6E2] p-2 text-[#77717D] hover:text-[#29242D] cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={fitToScreen}
                className="rounded-xl border border-[#F0E6E2] px-3 py-2 text-sm font-semibold text-[#77717D] hover:text-[#29242D] cursor-pointer"
              >
                <Maximize2 className="h-4 w-4 inline mr-1" />
                Fit
              </button>
              <button
                type="button"
                onClick={actualSize}
                className="rounded-xl border border-[#F0E6E2] px-3 py-2 text-sm font-semibold text-[#77717D] hover:text-[#29242D] cursor-pointer"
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
                className="rounded-xl border border-[#F0E6E2] px-3 py-2 text-sm font-semibold text-[#77717D] hover:text-[#29242D] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4 inline mr-1" />
                Reset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
            <div
              ref={containerRef}
              className="lg:col-span-3 overflow-hidden rounded-[24px] border border-[#F0E6E2] bg-[#FFF4EF]/60 relative"
              style={{ height: 480 }}
            >
              <canvas
                ref={canvasRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={() => setIsDragging(false)}
                onWheel={handleWheel}
                className={mode === 'crop' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}
              />
            </div>

            <div className="space-y-4">
              <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5 shadow-2xs space-y-3">
                <h3 className="text-lg font-bold text-[#29242D]">Pixel Readout</h3>
                {pixelInfo ? (
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-3">
                      <div
                        className="h-11 w-11 rounded-2xl border border-[#F0E6E2] shrink-0 shadow-xs"
                        style={{ backgroundColor: pixelInfo.hex }}
                      />
                      <div>
                        <p className="font-mono font-bold text-[#29242D]">{pixelInfo.hex}</p>
                        <p className="font-mono text-xs text-[#77717D]">
                          ({pixelInfo.x}, {pixelInfo.y})
                        </p>
                      </div>
                    </div>
                    <dl className="divide-y divide-[#F0E6E2]">
                      <div className="flex justify-between py-2">
                        <dt className="text-[#77717D]">RGB</dt>
                        <dd className="font-mono font-bold">
                          {pixelInfo.r}, {pixelInfo.g}, {pixelInfo.b}
                        </dd>
                      </div>
                      <div className="flex justify-between py-2">
                        <dt className="text-[#77717D]">Grayscale</dt>
                        <dd className="font-mono font-bold">{pixelInfo.gray}</dd>
                      </div>
                    </dl>
                  </div>
                ) : (
                  <p className="text-sm text-[#77717D]">Move cursor over the image to inspect pixel values.</p>
                )}
              </div>

              {croppedResult && (
                <div className="rounded-[22px] border border-[#F0E6E2] bg-white p-5 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-[#29242D]">Cropped Region</h3>
                    <span className="font-mono text-xs text-[#77717D]">
                      {croppedResult.width}×{croppedResult.height}
                    </span>
                  </div>
                  <div className="overflow-hidden rounded-2xl border border-[#F0E6E2] bg-[#FFFBF8] flex items-center justify-center max-h-40 p-1">
                    <img src={croppedResult.dataUrl} alt="Cropped Preview" className="max-h-36 object-contain" />
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadDataUrl(croppedResult.dataUrl, `${activeImage.name}_crop.png`)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#E76F51] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#D55E41] cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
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
