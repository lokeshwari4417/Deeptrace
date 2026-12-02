import { AlertCircle, RotateCcw } from 'lucide-react';

export default function ErrorAlert({ title = 'Analysis Error', message, onRetry, onDismiss }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="rounded-[20px] border border-[#DC5262]/30 bg-[#DC5262]/6 p-5 text-[15px] text-[#29242D] animate-card-enter"
    >
      <div className="flex items-start gap-3.5">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC5262]" />
        <div className="flex-1">
          <h3 className="text-base font-bold text-[#DC5262]">{title}</h3>
          <p className="mt-1 text-[#77717D] leading-relaxed">{message}</p>
          {(onRetry || onDismiss) && (
            <div className="mt-4 flex flex-wrap gap-2.5">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC5262] px-4 py-2 text-sm font-semibold text-white hover:bg-[#C74252] transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Retry
                </button>
              )}
              {onDismiss && (
                <button
                  type="button"
                  onClick={onDismiss}
                  className="inline-flex items-center rounded-xl border border-[#F0E6E2] bg-white px-4 py-2 text-sm font-semibold text-[#77717D] hover:bg-[#FFF4EF] transition-colors cursor-pointer"
                >
                  Dismiss
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
