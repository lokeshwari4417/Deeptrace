import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useForensic } from '../../context/ForensicContext';

const STYLES = {
  success: {
    border: 'border-[#249B72]/30',
    bg: 'bg-white',
    icon: CheckCircle2,
    iconColor: 'text-[#249B72]',
  },
  error: {
    border: 'border-[#DC5262]/30',
    bg: 'bg-white',
    icon: AlertCircle,
    iconColor: 'text-[#DC5262]',
  },
  info: {
    border: 'border-[#E76F51]/30',
    bg: 'bg-white',
    icon: Info,
    iconColor: 'text-[#E76F51]',
  },
};

export default function NotificationStack() {
  const { notifications, dismissNotification } = useForensic();

  if (notifications.length === 0) return null;

  return (
    <div className="no-print fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
      {notifications.map((n) => {
        const cfg = STYLES[n.type] || STYLES.info;
        const Icon = cfg.icon;
        return (
          <div
            key={n.id}
            className={`flex items-start gap-3.5 rounded-2xl border ${cfg.border} ${cfg.bg} p-4 shadow-[0_12px_32px_-8px_rgba(41,36,45,0.14)] animate-card-enter`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${cfg.iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-bold text-[#29242D]">{n.title}</p>
              {n.message && <p className="mt-0.5 text-sm text-[#77717D] break-words">{n.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismissNotification(n.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-[#77717D] hover:bg-[#FFF4EF] hover:text-[#29242D] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
