import { ShieldCheck } from 'lucide-react';

export default function PrivacyBanner({ compact = false }) {
  if (compact) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-[#F0E6E2] bg-[#FFF4EF] px-3.5 py-1.5 text-sm font-medium text-[#77717D]">
        <ShieldCheck className="h-4 w-4 text-[#249B72]" />
        <span className="hidden sm:inline">Local Browser Processing</span>
        <span className="sm:hidden">Local</span>
      </div>
    );
  }

  return (
    <div className="flex items-start sm:items-center gap-3.5 rounded-[20px] border border-[#F0E6E2] bg-white px-5 py-4 text-sm sm:text-[15px] text-[#77717D] shadow-[0_4px_20px_-6px_rgba(41,36,45,0.06)]">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#249B72]/12 text-[#249B72]">
        <ShieldCheck className="h-5 w-5" />
      </div>
      <p className="leading-relaxed">
        <span className="font-semibold text-[#29242D]">Privacy Guaranteed:</span> Your images are processed
        locally in your browser. DeepTrace does not upload your images to an external server.
      </p>
    </div>
  );
}
