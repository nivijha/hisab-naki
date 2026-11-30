'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  List,
  LogOut,
  Menu,
  Mic,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { useLanguage, type TranslationKey } from '@/lib/i18n/language';

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  match: (pathname: string) => boolean;
};

const NAV_ITEMS: Array<Omit<NavItem, 'label'> & { labelKey: TranslationKey }> = [
  { href: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard, match: (p) => p === '/dashboard' },
  { href: '/transactions', labelKey: 'nav.transactions', icon: List, match: (p) => p.startsWith('/transactions') },
  { href: '/customers', labelKey: 'nav.customers', icon: Users, match: (p) => p.startsWith('/customers') },
];

function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

export function DashboardSidebar({
  collapsed,
  mobileOpen,
  onCollapsedChange,
  onMobileOpenChange,
}: {
  collapsed: boolean;
  mobileOpen: boolean;
  onCollapsedChange: (value: boolean) => void;
  onMobileOpenChange: (value: boolean) => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, clearSelectedBusiness, beginBusinessSwitch, selectedBusiness, status } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [switchError, setSwitchError] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);

  const closeMobile = useCallback(() => onMobileOpenChange(false), [onMobileOpenChange]);
  const closeMobileAndRestoreFocus = useCallback(() => {
    closeMobile();
    window.requestAnimationFrame(() => mobileMenuTriggerRef.current?.focus({ preventScroll: true }));
  }, [closeMobile]);

  useEffect(() => {
    closeMobile();
  }, [pathname, closeMobile]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const getFocusableElements = () => Array.from(
      drawerRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])'
      ) ?? []
    ).filter(element => element.getClientRects().length > 0);
    getFocusableElements()[0]?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMobileAndRestoreFocus();
        return;
      }

      if (event.key !== 'Tab') return;
      const focusableElements = getFocusableElements();
      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      if (!first || !last) return;

      if (event.shiftKey && (document.activeElement === first || !drawerRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !drawerRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen, closeMobileAndRestoreFocus]);

  const switchBusiness = () => {
    setSwitchError(false);
    const result = beginBusinessSwitch();
    if (!result.ok) {
      setSwitchError(true);
      return;
    }
    closeMobile();
    router.push('/business/select');
  };

  const handleLogout = async () => {
    closeMobile();
    await logout();
    clearSelectedBusiness();
    window.location.href = '/login';
  };

  const navContent = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <>
        <div className={cn('flex h-[76px] shrink-0 items-center justify-between border-b border-beige/10 px-3', isCollapsed && 'justify-center px-2')}>
          <Link
            href="/dashboard"
            className={cn('flex min-h-11 items-center rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beige', isCollapsed ? 'justify-center' : 'gap-3 px-1')}
            aria-label={t('nav.dashboard')}
            onClick={closeMobile}
          >
            <span className="icon-align rounded-control bg-purple text-forest-dark">
              <Mic className="h-5 w-5" aria-hidden="true" />
            </span>
            {!isCollapsed && <span className="text-lg font-bold tracking-tight text-beige">HisabNaki</span>}
          </Link>
          {isMobile ? (
            <button
              type="button"
              onClick={closeMobileAndRestoreFocus}
              className="flex h-11 w-11 items-center justify-center rounded-control text-beige/80 hover:bg-white/10 hover:text-beige focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beige"
              aria-label={t('nav.closeMenu')}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onCollapsedChange(!collapsed)}
              className={cn(
                'flex h-11 w-11 items-center justify-center rounded-control text-beige/70 hover:bg-white/10 hover:text-beige focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beige',
                isCollapsed && 'absolute right-[-22px] top-5 z-10 h-11 w-11 rounded-full border border-beige/20 bg-forest-dark'
              )}
              aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
              aria-expanded={!collapsed}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" aria-hidden="true" /> : <ChevronLeft className="h-4 w-4" aria-hidden="true" />}
            </button>
          )}
        </div>

        {!isCollapsed && selectedBusiness && (
          <div className="mx-3 mt-4 rounded-control bg-white/5 px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-beige/75">{t('nav.currentBusiness')}</p>
            <p className="truncate text-sm font-medium text-beige">{selectedBusiness.businessName}</p>
          </div>
        )}

        <nav aria-label={t('nav.dashboardNav')} className="min-h-0 flex-1 overflow-y-auto px-2 py-4">
          <p className={cn('px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-beige/75', isCollapsed && 'sr-only')}>
            {t('nav.workspace')}
          </p>
          <ul className="space-y-1">
            {NAV_ITEMS.map(({ href, labelKey, icon: Icon, match }) => {
              const label = t(labelKey);
              const active = match(pathname);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={closeMobile}
                    aria-current={active ? 'page' : undefined}
                    title={isCollapsed ? label : undefined}
                    className={cn(
                      'group relative flex min-h-11 items-center rounded-control text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beige',
                      active ? 'bg-purple/20 text-beige' : 'text-beige/75 hover:bg-white/10 hover:text-beige',
                      isCollapsed ? 'justify-center px-0' : 'gap-3 px-2'
                    )}
                  >
                    {active && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-purple" aria-hidden="true" />}
                    <span className={cn('icon-align rounded-control transition-colors', active ? 'bg-purple/20 text-purple-light' : 'text-beige/70 group-hover:bg-white/10 group-hover:text-beige')}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    {!isCollapsed && <span className="min-w-0 flex-1 truncate">{label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>

          <p className={cn('mt-6 px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-beige/75', isCollapsed && 'sr-only')}>
            {t('nav.account')}
          </p>
          <ul className="space-y-1">
            {status === 'authenticated' && selectedBusiness && (
              <li>
                <button
                  type="button"
                  onClick={switchBusiness}
                  title={isCollapsed ? t('nav.switchBusiness') : undefined}
                  className={cn(
                    'group relative flex min-h-11 w-full items-center rounded-control text-sm font-medium text-beige/75 transition-colors hover:bg-white/10 hover:text-beige focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beige',
                    isCollapsed ? 'justify-center px-0' : 'gap-3 px-2'
                  )}
                >
                  <span className="icon-align rounded-control text-beige/70 group-hover:bg-white/10 group-hover:text-beige"><Building2 className="h-5 w-5" aria-hidden="true" /></span>
                  {!isCollapsed && <span className="min-w-0 flex-1 truncate text-left">{t('nav.switchBusiness')}</span>}
                </button>
              </li>
            )}
            <li>
              <Link
                href="/profile"
                onClick={closeMobile}
                aria-current={pathname.startsWith('/profile') ? 'page' : undefined}
                title={isCollapsed ? t('nav.profile') : undefined}
                className={cn(
                  'group relative flex min-h-11 items-center rounded-control text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beige',
                  pathname.startsWith('/profile') ? 'bg-purple/20 text-beige' : 'text-beige/75 hover:bg-white/10 hover:text-beige',
                  isCollapsed ? 'justify-center px-0' : 'gap-3 px-2'
                )}
              >
                {pathname.startsWith('/profile') && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-purple" aria-hidden="true" />}
                <span className={cn('icon-align rounded-control transition-colors', pathname.startsWith('/profile') ? 'bg-purple/20 text-purple-light' : 'text-beige/70 group-hover:bg-white/10 group-hover:text-beige')}>
                  <User className="h-5 w-5" aria-hidden="true" />
                </span>
                {!isCollapsed && <span className="min-w-0 flex-1 truncate">{t('nav.profile')}</span>}
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={handleLogout}
                title={isCollapsed ? t('nav.signOut') : undefined}
                className={cn(
                  'group relative flex min-h-11 w-full items-center rounded-control text-sm font-medium text-beige/75 transition-colors hover:bg-red-500/15 hover:text-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beige',
                  isCollapsed ? 'justify-center px-0' : 'gap-3 px-2'
                )}
              >
                <span className="icon-align rounded-control text-beige/70 group-hover:text-red-100"><LogOut className="h-5 w-5" aria-hidden="true" /></span>
                {!isCollapsed && <span className="min-w-0 flex-1 truncate text-left">{t('nav.signOut')}</span>}
              </button>
            </li>
          </ul>
        </nav>

        <div className="border-t border-beige/10 p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
          {switchError && !isCollapsed && (
            <div role="alert" className="mb-2 rounded-[10px] border border-beige/15 bg-white/10 p-3 text-xs leading-5 text-beige">
              <p>{t('nav.switchBusinessError')}</p>
              <button type="button" onClick={() => setSwitchError(false)} className="mt-1 font-semibold underline underline-offset-2">{t('common.dismiss')}</button>
            </div>
          )}
          <div className={cn('flex items-center gap-1 rounded-control bg-white/5 p-1', isCollapsed && 'flex-col')}>
            <button type="button" onClick={() => setLanguage('en')} className={cn('min-h-11 rounded-[8px] px-2 text-xs font-semibold transition-colors', language === 'en' ? 'bg-purple text-forest-dark' : 'text-beige/75 hover:bg-white/10', isCollapsed ? 'w-full' : 'flex-1')} aria-pressed={language === 'en'}>EN</button>
            <button type="button" onClick={() => setLanguage('hi')} className={cn('min-h-11 rounded-[8px] px-2 text-xs font-semibold transition-colors', language === 'hi' ? 'bg-purple text-forest-dark' : 'text-beige/75 hover:bg-white/10', isCollapsed ? 'w-full' : 'flex-1')} aria-pressed={language === 'hi'}>हिं</button>
          </div>
        </div>
      </>
    );
  };

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-beige/10 bg-forest px-4 md:hidden">
        <Link href="/dashboard" className="flex min-h-11 items-center gap-3 rounded-control" aria-label={t('nav.dashboard')} onClick={closeMobile}>
          <span className="icon-align rounded-control bg-purple text-forest-dark">
            <Mic className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight text-beige">HisabNaki</span>
        </Link>
        <button
          ref={mobileMenuTriggerRef}
          type="button"
          onClick={() => onMobileOpenChange(true)}
          className="flex h-11 w-11 items-center justify-center rounded-[8px] text-beige hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beige"
          aria-label={t('nav.openMenu')}
          aria-expanded={mobileOpen}
          aria-controls={mobileOpen ? 'dashboard-mobile-drawer' : undefined}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-forest-dark/50" aria-hidden="true" onClick={closeMobileAndRestoreFocus} />
          <aside
            ref={drawerRef}
            id="dashboard-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={t('nav.dashboardNav')}
            className="absolute inset-y-0 left-0 flex w-[min(20rem,calc(100vw-1.5rem))] flex-col border-r border-beige/10 bg-forest"
          >
            {navContent(true)}
          </aside>
        </div>
      )}

      <aside
        aria-label={t('nav.dashboardNav')}
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-beige/10 bg-forest transition-[width] duration-200 ease-out md:flex',
          collapsed ? 'w-[5.5rem]' : 'w-[17rem]'
        )}
      >
        {navContent(false)}
      </aside>
    </>
  );
}
