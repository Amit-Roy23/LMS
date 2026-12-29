'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Menu, X, ChevronRight } from 'lucide-react';
import { BrandLogo, BrandMark } from '../common/brand-logo';

export interface PortalNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
}

interface PortalShellProps {
  portalLabel: string;
  navItems: PortalNavItem[];
  user: { name: string; email?: string | null; studentId?: string | null; role?: string };
  onLogout: () => void;
  /** Extra content shown under the brand (e.g. a student ID badge) */
  sidebarExtra?: React.ReactNode;
  /** Right side of the top bar */
  headerActions?: React.ReactNode;
  /** Keep normal text selection (staff consoles) */
  allowSelect?: boolean;
  children: React.ReactNode;
}

/** Shared layout for the student and admin portals: sidebar on desktop, drawer on mobile. */
export function PortalShell({
  portalLabel,
  navItems,
  user,
  onLogout,
  sidebarExtra,
  headerActions,
  allowSelect = false,
  children,
}: PortalShellProps) {
  const pathname = usePathname() || '';

  // The Admin / Instructor Console keeps normal text selection (copying leads, emails, IDs);
  // set on <html> so pop-ups rendered outside this shell are covered too
  useEffect(() => {
    if (!allowSelect) return;
    document.documentElement.classList.add('allow-select');
    return () => document.documentElement.classList.remove('allow-select');
  }, [allowSelect]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Close the drawer when navigating, and on Escape
  useEffect(() => setDrawerOpen(false), [pathname]);
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  const active = navItems
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];

  const Sidebar = (
    <div className="flex h-full flex-col bg-white text-ink border-r border-grey3">
      <div className="flex items-center justify-between px-5 h-16 lg:h-[72px] shrink-0 border-b border-grey3">
        <Link href="/" className="flex items-center gap-3">
          <BrandLogo size="sm" caption={<span className="uppercase tracking-wider">{portalLabel}</span>} />
        </Link>
        <button
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-ink hover:bg-grey2"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {sidebarExtra && <div className="px-4 pb-2">{sidebarExtra}</div>}

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = active?.href === item.href;
          if (item.disabled) {
            return (
              <span
                key={item.href}
                className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-button font-semibold text-slate-600 opacity-60 cursor-not-allowed"
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {item.label}
              </span>
            );
          }
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-button font-semibold transition-colors ${
                isActive ? 'bg-adblue text-white shadow-card' : 'text-ink/80 hover:bg-adblue/10 hover:text-adblue'
              }`}
            >
              <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-white' : 'text-adblue/80 group-hover:text-adblue'}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="m-3 p-3 rounded-lg bg-grey2 border border-grey3">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-full bg-adblue flex items-center justify-center text-sm font-bold text-white shrink-0">
            {user.name.charAt(0)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-ink truncate">{user.name}</span>
            <span className="block text-xs text-slate-500 truncate">{user.email}</span>
          </span>
          <button
            onClick={onLogout}
            title="Log out"
            aria-label="Log out"
            className="p-2 rounded-lg text-slate-500 hover:text-adred hover:bg-adred/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-grey2 text-ink lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 z-30">{Sidebar}</aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <button
            className="absolute inset-0 bg-night-950/60 backdrop-blur-sm animate-fade-in"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl animate-slide-in-left">{Sidebar}</aside>
        </div>
      )}

      <header className="sticky top-0 z-20 h-16 lg:h-[72px] bg-white/95 backdrop-blur border-b border-grey3 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <button
            className="lg:hidden p-2 -ml-2 rounded-lg text-slate-300 hover:bg-cream-100"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <nav className="flex items-center gap-1.5 text-sm text-slate-500 min-w-0">
            <span className="hidden sm:inline">{portalLabel}</span>
            <ChevronRight className="hidden sm:inline w-4 h-4 text-slate-600" />
            <span className="font-semibold text-ink truncate">{active?.label || 'Overview'}</span>
          </nav>
        </div>
        <div className="flex items-center gap-2 shrink-0">{headerActions}</div>
      </header>

      <main className="p-4 sm:p-6 lg:p-8 animate-fade-in">{children}</main>
    </div>
  );
}

export function PortalLoading() {
  return (
    <div className="min-h-screen bg-cream flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <BrandMark className="h-12 animate-pulse" />
        <span className="text-sm font-medium text-slate-500">Loading your workspace…</span>
      </div>
    </div>
  );
}
