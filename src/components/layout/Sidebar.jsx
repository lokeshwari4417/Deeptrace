import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X, Shield } from 'lucide-react';
import { NAV_ITEMS } from '../../config/navigation';

export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  return (
    <>
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-[#29242D]/30 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[#F0E6E2] bg-white transition-all duration-200 ease-out lg:static ${
          collapsed ? 'lg:w-[82px]' : 'lg:w-72'
        } ${mobileOpen ? 'translate-x-0 w-72' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand header */}
        <div className="flex h-[72px] items-center justify-between border-b border-[#F0E6E2] px-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E76F51] to-[#D85A75] text-white shadow-[0_6px_16px_-4px_rgba(231,111,81,0.45)]">
              <Shield className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="block text-lg font-extrabold tracking-tight text-[#29242D]">DeepTrace</span>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#E76F51]">
                  Image Forensics
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-xl p-2 text-[#77717D] hover:bg-[#FFF4EF] hover:text-[#29242D] lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-xl border border-[#F0E6E2] text-[#77717D] hover:bg-[#FFF4EF] hover:text-[#E76F51] transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-5 space-y-1.5" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                onClick={onCloseMobile}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group flex items-center gap-3.5 rounded-2xl px-3.5 py-3 text-[15px] sm:text-base font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-gradient-to-r from-[#E76F51] to-[#D85A75] text-white shadow-[0_8px_20px_-6px_rgba(231,111,81,0.45)]'
                      : 'text-[#77717D] hover:bg-[#FFF4EF] hover:text-[#29242D]'
                  } ${collapsed ? 'justify-center px-2.5' : ''}`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-5 w-5 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                        isActive ? 'text-white' : 'text-[#77717D] group-hover:text-[#E76F51]'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom privacy card */}
        {!collapsed && (
          <div className="border-t border-[#F0E6E2] p-4">
            <div className="rounded-2xl bg-gradient-to-br from-[#FFF4EF] to-[#F8DCE6]/50 p-4 border border-[#F0E6E2]">
              <p className="text-xs font-bold uppercase tracking-wider text-[#E76F51]">100% Client-Side</p>
              <p className="mt-1 text-xs leading-relaxed text-[#77717D]">
                No server uploads. All forensic processing runs locally in your browser.
              </p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
