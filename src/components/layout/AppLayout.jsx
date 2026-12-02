import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopNav from './TopNav';
import PrivacyBanner from '../common/PrivacyBanner';
import NotificationStack from '../common/NotificationStack';
import ErrorBoundary from '../common/ErrorBoundary';

export default function AppLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="flex min-h-screen bg-[#FFFBF8] text-[#29242D]">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0">
        <TopNav onOpenMobile={() => setMobileOpen(true)} />

        <main className="flex-1 px-4 py-7 sm:px-6 lg:px-10 max-w-7xl w-full mx-auto">
          <div key={location.pathname} className="animate-page-enter">
            <ErrorBoundary>{children}</ErrorBoundary>
          </div>
        </main>

        <footer className="no-print border-t border-[#F0E6E2] bg-white/80 px-4 py-5 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-7xl space-y-3">
            <PrivacyBanner />
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-[#77717D]">
              <span>DeepTrace – Browser-Based Digital Image Forensics</span>
              <span>All processing executed locally via HTML5 Canvas & Web Crypto API</span>
            </div>
          </div>
        </footer>
      </div>

      <NotificationStack />
    </div>
  );
}
