import { Info, ShieldCheck, Cpu, AlertTriangle } from 'lucide-react';
import ModuleHeader from '../components/common/ModuleHeader';

export default function About() {
  return (
    <div className="space-y-7">
      <ModuleHeader
        icon={Info}
        title="About DeepTrace"
        description="Browser-based digital image forensics and authenticity indicator toolkit."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-7 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] space-y-4">
          <div className="flex items-center gap-3 text-[#E76F51]">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF4EF]">
              <Cpu className="h-6 w-6" />
            </div>
            <h2 className="text-xl sm:text-[23px] font-bold text-[#29242D]">Architecture & Algorithms</h2>
          </div>
          <p className="text-base text-[#77717D] leading-relaxed">
            DeepTrace performs all image analysis directly inside your browser using HTML5 Canvas pixel buffers,
            Web Workers, and the Web Crypto API. It does not rely on external servers, paid APIs, or fabricated
            heuristics.
          </p>
          <ul className="list-disc pl-5 text-[15px] sm:text-base text-[#77717D] space-y-2 leading-relaxed">
            <li><strong className="text-[#29242D]">Metadata:</strong> Client-side EXIF, XMP, IPTC, ICC, and GPS parsing via <code className="font-mono text-sm">exifr</code>.</li>
            <li><strong className="text-[#29242D]">ELA:</strong> JPEG recompression at adjustable quality and per-pixel difference amplification.</li>
            <li><strong className="text-[#29242D]">Histograms:</strong> 256-bin R, G, B, and ITU-R BT.601 luminance statistics.</li>
            <li><strong className="text-[#29242D]">Comparison:</strong> MAE, RMSE, PSNR, differing pixel %, and 8×8 block SSIM.</li>
            <li><strong className="text-[#29242D]">SHA-256:</strong> Raw file byte hashing via <code className="font-mono text-sm">crypto.subtle.digest</code>.</li>
            <li><strong className="text-[#29242D]">Noise Analysis:</strong> 3×3 local mean and median residual extraction.</li>
            <li><strong className="text-[#29242D]">Copy-Move:</strong> Web Worker overlapping block feature extraction + lexicographical sorting.</li>
            <li><strong className="text-[#29242D]">Duplicate Finder:</strong> Exact SHA-256 grouping and 64-bit DCT perceptual hashing (pHash).</li>
          </ul>
        </div>

        <div className="space-y-6">
          <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-7 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] space-y-3">
            <div className="flex items-center gap-3 text-[#249B72]">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#249B72]/12">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h2 className="text-xl sm:text-[23px] font-bold text-[#29242D]">Privacy & Local Processing</h2>
            </div>
            <p className="text-base text-[#77717D] leading-relaxed">
              Your images are processed locally in your browser. DeepTrace does not upload your images to an
              external server, does not store image blobs in <code className="font-mono text-sm">localStorage</code>,
              and revokes temporary Object URLs when images are replaced or removed.
            </p>
          </div>

          <div className="rounded-[24px] border border-[#E6A23C]/35 bg-[#FFF0D9]/60 p-7 space-y-3">
            <div className="flex items-center gap-3 text-[#E6A23C]">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/80">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h2 className="text-xl sm:text-[23px] font-bold text-[#29242D]">Forensic Limitations & Disclaimer</h2>
            </div>
            <p className="text-base text-[#77717D] leading-relaxed">
              Digital image forensics signals (ELA brightness, noise residuals, missing EXIF, or copy-move
              candidates) are technical indicators—not definitive proof of tampering or authenticity. Compression
              history, social media re-encoding, camera sensors, and natural textures can all influence results.
              Always combine automated indicators with expert human review.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
