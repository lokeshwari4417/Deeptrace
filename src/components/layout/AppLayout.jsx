import { useState } from 'react';
import Sidebar from './Sidebar';
import TopNav from './TopNav';
import PrivacyBanner from '../common/PrivacyBanner';
import NotificationStack from '../common/NotificationStack';
import ErrorBoundary from '../common/ErrorBoundary';

export default function AppLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#172033]">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0">
        <TopNav onOpenMobile={() => setMobileOpen(true)} />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          <ErrorBoundary>{children}</ErrorBoundary>
        </main>

        <footer className="no-print border-t border-[#E8EAF2] bg-white/70 px-4 py-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-3">
            <PrivacyBanner />
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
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
