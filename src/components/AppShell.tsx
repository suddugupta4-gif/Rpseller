import type { ReactNode } from 'react';
import {
  BarChart3,
  ListOrdered,
  Plus,
  Settings as SettingsIcon,
  User,
  Users,
} from 'lucide-react';
import {
  getInitials,
  getSellerColorStyle,
  type NavTab,
  type Seller,
} from '../types';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeSeller: Seller;
  onSwitchProfile: () => void;
  onOpenLogSale: () => void;
  children: ReactNode;
}

const NAV_ITEMS: ReadonlyArray<{
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: typeof User;
}> = [
  { id: 'my-dashboard', label: 'My Dashboard', shortLabel: 'Mine', icon: User },
  { id: 'team-dashboard', label: 'Team Overview', shortLabel: 'Team', icon: BarChart3 },
  { id: 'sales-log', label: 'Sales Log', shortLabel: 'Log', icon: ListOrdered },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: SettingsIcon },
];

export function AppShell({
  activeTab,
  onSelectTab,
  activeSeller,
  onSwitchProfile,
  onOpenLogSale,
  children,
}: AppShellProps) {
  const colorStyle = getSellerColorStyle(activeSeller.color);
  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#090B0E] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 bg-[#0D1117] border-r border-[#1F2933] z-30">
        <div className="h-16 px-5 flex items-center border-b border-[#1F2933]">
          <span className="text-base font-semibold tracking-tight text-[#E6EDF3] whitespace-nowrap">
            Greenline Ledger
          </span>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-emerald-500/12 text-emerald-400'
                    : 'text-[#8B99A8] hover:text-[#E6EDF3] hover:bg-[#161D25]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#1F2933]">
          <div className="flex items-center gap-3 px-2 py-2">
            <div
              className={`w-9 h-9 rounded-lg ${colorStyle.avatarBg} ${colorStyle.avatarText} flex items-center justify-center text-xs font-semibold font-mono shrink-0`}
            >
              {getInitials(activeSeller.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#E6EDF3] truncate">
                {activeSeller.name}
              </p>
              <p className="text-xs text-[#8B99A8] truncate">
                {activeSeller.role || 'Team seller'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSwitchProfile}
            className="mt-1 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#8B99A8] hover:text-[#E6EDF3] hover:bg-[#161D25] border border-[#1F2933] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Switch Profile
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-60 flex flex-col min-h-screen min-w-0">
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-[#090B0E]/95 backdrop-blur-sm border-b border-[#1F2933] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-[#E6EDF3] truncate whitespace-nowrap">
              {currentNav.label}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onSwitchProfile}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#8B99A8] hover:text-[#E6EDF3] border border-[#1F2933] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Switch Profile"
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="max-w-[80px] truncate">
                {activeSeller.name.split(' ')[0]}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenLogSale}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              Log Sale
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 min-w-0">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (height 64px <= 15% of 844px viewport) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[#0D1117]/95 backdrop-blur-sm border-t border-[#1F2933] grid grid-cols-4"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-emerald-400' : 'text-[#8B99A8] hover:text-[#E6EDF3]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
