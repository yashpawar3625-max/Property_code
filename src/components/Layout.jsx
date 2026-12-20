import React, { useState } from 'react';
import {
  LayoutDashboard,
  Search,
  Building2,
  PlusCircle,
  Sparkles,
  DatabaseBackup,
  Settings,
  Menu,
  X,
  Home,
  Sun,
  Moon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/search', label: 'Search Property', icon: Search, shortcut: '/' },
  { path: '/properties', label: 'All Properties', icon: Building2 },
  { path: '/add', label: 'Add Property', icon: PlusCircle },
  { path: '/client-match', label: 'Find Properties for Client', icon: Sparkles },
  { path: '/backup', label: 'Data Backup & Restore', icon: DatabaseBackup },
  { path: '/settings', label: 'Settings', icon: Settings },
];

const MOBILE_TABS = [
  { path: '/', label: 'Home', icon: LayoutDashboard },
  { path: '/search', label: 'Search', icon: Search },
  { path: '/add', label: 'Add', icon: PlusCircle, primary: true },
  { path: '/properties', label: 'List', icon: Building2 },
  { path: '/client-match', label: 'Match', icon: Sparkles },
];

export default function Layout({ children }) {
  const { route, navigate, settings, stats, storageMode, isLoading, syncError, theme, toggleTheme } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (itemPath) => {
    if (itemPath === '/') return route.path === '/';
    if (itemPath === '/properties') {
      return route.path === '/properties' || route.path.startsWith('/properties/') || route.path.startsWith('/edit/');
    }
    return route.path === itemPath;
  };

  const handleNav = (path) => {
    setMobileOpen(false);
    navigate(path);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-900 text-slate-200 select-none">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-800/80 shrink-0">
        <button
          onClick={() => handleNav('/')}
          className="flex items-center gap-3 text-left group"
        >
          <div className="w-9 h-9 rounded-xl bg-teal-500/15 border border-teal-400/30 flex items-center justify-center text-teal-400 group-hover:bg-teal-500/20 transition-colors">
            <Home className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-white tracking-tight truncate">
              {settings.agencyName || 'PropCode Desk'}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              Internal Property System
            </div>
          </div>
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <button
              key={item.path}
              onClick={() => handleNav(item.path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                active
                  ? 'bg-teal-500/15 text-teal-300 ring-1 ring-inset ring-teal-400/25'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-teal-400' : 'text-slate-400'}`} />
              <span className="flex-1 truncate">{item.label}</span>
              {item.shortcut && !active && (
                <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono rounded bg-slate-800 text-slate-400 border border-slate-700">
                  {item.shortcut}
                </kbd>
              )}
              {item.path === '/properties' && stats.total > 0 && (
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                    active ? 'bg-teal-500/20 text-teal-200' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {stats.total}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer note */}
      <div className="p-4 border-t border-slate-800/80 shrink-0 space-y-2.5">
        <button
          type="button"
          onClick={toggleTheme}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700/60 text-xs font-semibold text-slate-200 transition-colors"
          aria-label="Toggle dark mode"
        >
          <span className="inline-flex items-center gap-2">
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-teal-300" />
            )}
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </span>
          <span
            className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center ${
              theme === 'dark' ? 'bg-teal-500 justify-end' : 'bg-slate-600 justify-start'
            }`}
          >
            <span className="w-3.5 h-3.5 rounded-full bg-white shadow-xs" />
          </span>
        </button>

        <div className="rounded-xl bg-slate-800/60 border border-slate-700/60 px-3 py-2.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
            <span>Quick Lookup</span>
            <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-teal-300 font-mono text-[10px]">
              Ctrl K
            </kbd>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 leading-snug">
            {storageMode === 'supabase'
              ? syncError
                ? 'Supabase sync error. Check env keys and schema.'
                : isLoading
                  ? 'Syncing with Supabase cloud…'
                  : 'Connected to Supabase cloud. Live synced across team.'
              : 'Stored locally in this browser. Add Supabase env keys for team sync.'}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                storageMode === 'supabase'
                  ? syncError
                    ? 'bg-rose-400'
                    : isLoading
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-emerald-400'
                  : 'bg-slate-500'
              }`}
            />
            <span
              className={
                storageMode === 'supabase'
                  ? syncError
                    ? 'text-rose-300'
                    : 'text-emerald-300'
                  : 'text-slate-400'
              }
            >
              {storageMode === 'supabase'
                ? syncError
                  ? 'Cloud Offline'
                  : 'Supabase Live'
                : 'Local Mode'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop sidebar */}
      <aside className="no-print hidden lg:block lg:w-64 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 z-30">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64 print-shell">
        {/* Mobile header */}
        <header className="no-print lg:hidden sticky top-0 z-20 h-14 bg-white/95 backdrop-blur border-b border-slate-200 px-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => handleNav('/')}
              className="flex items-center gap-2 min-w-0"
            >
              <div className="w-7 h-7 rounded-lg bg-slate-900 text-teal-400 flex items-center justify-center shrink-0">
                <Home className="w-4 h-4" />
              </div>
              <span className="font-bold text-slate-900 text-sm truncate">
                {settings.agencyName || 'PropCode Desk'}
              </span>
            </button>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold ${
                storageMode === 'supabase'
                  ? syncError
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  storageMode === 'supabase'
                    ? syncError
                      ? 'bg-rose-500'
                      : isLoading
                        ? 'bg-amber-500 animate-pulse'
                        : 'bg-emerald-500'
                    : 'bg-slate-400'
                }`}
              />
              {storageMode === 'supabase' ? (syncError ? 'Offline' : 'Live') : 'Local'}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 active:scale-95 transition"
              aria-label="Toggle dark mode"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={() => handleNav('/search')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 active:scale-95 transition"
            >
              <Search className="w-3.5 h-3.5" />
              Code
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 pb-24 lg:pb-8 print-shell">
          {children}
        </main>

        {/* Mobile bottom navigation bar */}
        <nav
          className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 pb-safe shadow-[0_-2px_10px_rgba(15,23,42,0.06)]"
          aria-label="Mobile quick navigation"
        >
          <div className="grid grid-cols-5 h-16 items-center px-1">
            {MOBILE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = isActive(tab.path);
              if (tab.primary) {
                return (
                  <button
                    key={tab.path}
                    onClick={() => handleNav(tab.path)}
                    className="flex flex-col items-center justify-center gap-0.5 active:scale-95 transition"
                  >
                    <span
                      className={`w-10 h-10 -mt-3 rounded-2xl flex items-center justify-center shadow-md transition-colors ${
                        active
                          ? 'bg-teal-600 text-white ring-2 ring-teal-200'
                          : 'bg-slate-900 text-teal-400'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-[10px] font-semibold text-slate-700">
                      {tab.label}
                    </span>
                  </button>
                );
              }
              return (
                <button
                  key={tab.path}
                  onClick={() => handleNav(tab.path)}
                  className={`flex flex-col items-center justify-center gap-1 py-1 rounded-xl active:scale-95 transition ${
                    active ? 'text-teal-700' : 'text-slate-500'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${active ? 'text-teal-600' : 'text-slate-400'}`} />
                  <span className={`text-[10px] font-semibold ${active ? 'text-teal-700' : 'text-slate-500'}`}>
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
