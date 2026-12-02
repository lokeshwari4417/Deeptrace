import { useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, Menu, Upload, CheckCircle2, ChevronRight } from 'lucide-react';
import { NAV_ITEMS } from '../../config/navigation';
import { useForensic } from '../../context/ForensicContext';
import PrivacyBanner from '../common/PrivacyBanner';

export default function TopNav({ onOpenMobile }) {
  const location = useLocation();
  const fileInputRef = useRef(null);
  const { activeImage, uploadImage, notifications, addNotification } = useForensic();

  const currentNav = NAV_ITEMS.find((item) => item.path === location.pathname) || NAV_ITEMS[0];

  const handleQuickUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await uploadImage(file);
    } catch {
      // Handled by ForensicContext notification
    } finally {
      e.target.value = '';
    }
  };

  return (
    <header className="no-print sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#F0E6E2] bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          className="rounded-xl p-2 text-[#77717D] hover:bg-[#FFF4EF] hover:text-[#29242D] lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          {/* Breadcrumb */}
          <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-[#77717D]">
            <Link to="/" className="hover:text-[#E76F51] transition-colors">
              DeepTrace
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#77717D]/60" />
            <span>{currentNav.group}</span>
            <ChevronRight className="h-3.5 w-3.5 text-[#77717D]/60" />
            <span className="text-[#E76F51] font-semibold">{currentNav.label}</span>
          </div>

          <div className="flex items-center gap-3">
            <h2 className="truncate text-base sm:text-lg font-bold text-[#29242D]">{currentNav.title}</h2>
            {activeImage && (
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-[#249B72]/10 px-2.5 py-0.5 text-xs font-semibold text-[#249B72]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate max-w-[180px]">{activeImage.name}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3.5">
        <PrivacyBanner compact />

        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.bmp,image/jpeg,image/png,image/webp,image/bmp"
          className="hidden"
          onChange={handleQuickUpload}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#E76F51] to-[#D85A75] px-4 py-2.5 text-sm sm:text-[15px] font-semibold text-white shadow-[0_6px_16px_-4px_rgba(231,111,81,0.45)] hover:opacity-95 transition-all cursor-pointer"
        >
          <Upload className="h-4 w-4" />
          <span className="hidden sm:inline">{activeImage ? 'New Image' : 'Quick Upload'}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            addNotification(
              'info',
              'Session Status',
              activeImage
                ? `Active image: ${activeImage.name} (${activeImage.detectedFormat})`
                : 'No image currently loaded. Upload an image to begin.'
            )
          }
          aria-label="Notifications"
          className="relative rounded-xl border border-[#F0E6E2] bg-white p-2.5 text-[#77717D] hover:bg-[#FFF4EF] hover:text-[#E76F51] transition-colors cursor-pointer"
        >
          <Bell className="h-4 w-4" />
          {notifications.length > 0 && (
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#E76F51]" />
          )}
        </button>
      </div>
    </header>
  );
}
