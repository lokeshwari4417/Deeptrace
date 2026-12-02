import { Info, ShieldCheck, Cpu, AlertTriangle } from 'lucide-react';
import ModuleHeader from '../components/common/ModuleHeader';

export default function About() {
  return (
    <div className="space-y-6">
      <ModuleHeader
        icon={Info}
        title="About DeepTrace"
        description="Browser-based digital image forensics and authenticity indicator toolkit."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E8EAF2] bg-white p-6 shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5 text-[#7357E8]">
            <Cpu className="h-5 w-5" />
            <h2 className="text-base font-bold text-[#172033]">Architecture & Algorithms</h2>
          </div>
          <p className="text-sm text-[#64748B] leading-relaxed">
            DeepTrace performs all image analysis directly inside your browser using HTML5 Canvas pixel buffers,
            Web Workers, and the Web Crypto API. It does not rely on external servers, paid APIs, or fabricated
            heuristics.
          </p>
          <ul className="list-disc pl-5 text-sm text-[#64748B] space-y-1.5">
            <li><strong className="text-[#172033]">Metadata:</strong> Client-side EXIF, XMP, IPTC, ICC, and GPS parsing via <code className="font-mono text-xs">exifr</code>.</li>
            <li><strong className="text-[#172033]">ELA:</strong> JPEG recompression at adjustable quality and per-pixel difference amplification.</li>
            <li><strong className="text-[#172033]">Histograms:</strong> 256-bin R, G, B, and ITU-R BT.601 luminance statistics.</li>
            <li><strong className="text-[#172033]">Comparison:</strong> MAE, RMSE, PSNR, differing pixel %, and 8x8 block SSIM.</li>
            <li><strong className="text-[#172033]">SHA-256:</strong> Raw file byte hashing via <code className="font-mono text-xs">crypto.subtle.digest</code>.</li>
            <li><strong className="text-[#172033]">Noise Analysis:</strong> 3x3 local mean and median residual extraction.</li>
            <li><strong className="text-[#172033]">Copy-Move:</strong> Web Worker overlapping block feature extraction + lexicographical sorting.</li>
            <li><strong className="text-[#172033]">Duplicate Finder:</strong> Exact SHA-256 grouping and 64-bit DCT perceptual hashing (pHash).</li>
          </ul>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E8EAF2] bg-white p-6 shadow-2xs space-y-3">
            <div className="flex items-center gap-2.5 text-[#16A34A]">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="text-base font-bold text-[#172033]">Privacy & Local Processing</h2>
            </div>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Your images are processed locally in your browser. DeepTrace does not upload your images to an
              external server, does not store image blobs in <code className="font-mono text-xs">localStorage</code>,
              and revokes temporary Object URLs when images are replaced or removed.
            </p>
          </div>

          <div className="rounded-2xl border border-[#F59E0B]/30 bg-[#F59E0B]/5 p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-[#F59E0B]">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="text-base font-bold text-[#172033]">Forensic Limitations & Disclaimer</h2>
            </div>
            <p className="text-sm text-[#64748B] leading-relaxed">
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
