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
import { useLanguage } from '@/lib/i18n/language';

type NavItem = {
  href: string;
  labelKey: string;
  icon: typeof LayoutDashboard;
  match: (pathname: string) => boolean;
};

const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard, match: (pathname) => pathname === '/dashboard' },
  { href: '/transactions', labelKey: 'nav.transactions', icon: List, match: (pathname) => pathname.startsWith('/transactions') },
  { href: '/customers', labelKey: 'nav.customers', icon: Users, match: (pathname) => pathname.startsWith('/customers') },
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
  const { user, logout, clearSelectedBusiness, beginBusinessSwitch, selectedBusiness, status } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [message, setMessage] = useState('');
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const closeMobile = useCallback(() => onMobileOpenChange(false), [onMobileOpenChange]);

  useEffect(() => {
    closeMobile();
  }, [pathname, closeMobile]);

  useEffect(() => {
    if (!mobileOpen) return;
    closeButtonRef.current?.focus({ preventScroll: true });
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMobile();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen, closeMobile]);

  const switchBusiness = () => {
    setMessage('');
    const result = beginBusinessSwitch();
    if (!result.ok) {
      setMessage(result.message);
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

  const initials =
    user?.name
      ?.split(' ')
      .map((name) => name[0])
      .filter(Boolean)
      .join('')
      .toUpperCase()
      .slice(0, 2) ?? '?';

  const rowClasses = (active: boolean, isCollapsed: boolean) =>
    cn(
      'group relative flex min-h-11 items-center rounded-control text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple',
      active ? 'bg-purple/20 text-beige' : 'text-beige/75 hover:bg-white/10 hover:text-beige',
      isCollapsed ? 'justify-center px-0' : 'gap-3 px-2',
    );

  const rowIcon = (Icon: NavItem['icon'], active: boolean) => (
    <span
      className={cn(
        'icon-align rounded-control transition-colors',
        active ? 'bg-purple/20 text-purple-light' : 'text-beige/70 group-hover:bg-white/10 group-hover:text-beige',
      )}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </span>
  );

  const activeRail = (active: boolean) =>
    active ? <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-purple" aria-hidden="true" /> : null;

  const navContent = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;
    const profileActive = pathname.startsWith('/profile');

    return (
      <>
        <div
          className={cn(
            'flex h-[76px] shrink-0 items-center justify-between border-b border-beige/10 px-3',
            isCollapsed && 'justify-center px-2',
          )}
        >
          <Link
            href="/dashboard"
            className={cn(
              'flex min-h-11 items-center rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple',
              isCollapsed ? 'justify-center' : 'gap-3 px-1',
            )}
            aria-label="HisabNaki"
            onClick={closeMobile}
          >
            <span className="icon-align rounded-control bg-purple text-forest-dark">
              <Mic className="h-5 w-5" aria-hidden="true" />
            </span>
            {!isCollapsed && <span className="text-lg font-bold tracking-tight text-beige">HisabNaki</span>}
          </Link>
          {isMobile ? (
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeMobile}
              className="flex h-11 w-11 items-center justify-center rounded-control text-beige/80 hover:bg-white/10 hover:text-beige focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple"
              aria-label={t('nav.closeMenu')}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onCollapsedChange(!collapsed)}
              className={cn(
                'flex h-11 w-11 items-center justify-center rounded-control text-beige/70 hover:bg-white/10 hover:text-beige focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple',
                isCollapsed && 'absolute right-[-16px] top-7 z-10 h-8 w-8 rounded-full border border-beige/20 bg-forest-dark shadow-soft',
              )}
              aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
              aria-expanded={!collapsed}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {!isCollapsed && selectedBusiness && (
          <div className="mx-3 mt-4 rounded-control bg-white/5 px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-beige/50">Current business</p>
            <p className="truncate text-sm font-medium text-beige">{selectedBusiness.businessName}</p>
          </div>
        )}

        <nav aria-label={t('nav.dashboardNav')} className="min-h-0 flex-1 overflow-y-auto px-2 py-4">
          <p className={cn('px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-beige/45', isCollapsed && 'sr-only')}>
            Workspace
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
                    className={rowClasses(active, isCollapsed)}
                  >
                    {activeRail(active)}
                    {rowIcon(Icon, active)}
                    {!isCollapsed && <span className="min-w-0 flex-1 truncate">{label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>

          <p className={cn('mt-6 px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-beige/45', isCollapsed && 'sr-only')}>
            Account
          </p>
          <ul className="space-y-1">
            {status === 'authenticated' && selectedBusiness && (
              <li>
                <button
                  type="button"
                  onClick={switchBusiness}
                  title={isCollapsed ? t('nav.switchBusiness') : undefined}
                  className={rowClasses(false, isCollapsed)}
                >
                  {rowIcon(Building2, false)}
                  {!isCollapsed && <span className="min-w-0 flex-1 truncate text-left">{t('nav.switchBusiness')}</span>}
                </button>
              </li>
            )}
            <li>
              <Link
                href="/profile"
                onClick={closeMobile}
                aria-current={profileActive ? 'page' : undefined}
                title={isCollapsed ? t('nav.profile') : undefined}
                className={rowClasses(profileActive, isCollapsed)}
              >
                {activeRail(profileActive)}
                {rowIcon(User, profileActive)}
                {!isCollapsed && <span className="min-w-0 flex-1 truncate">{t('nav.profile')}</span>}
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={handleLogout}
                title={isCollapsed ? t('nav.signOut') : undefined}
                className={cn(rowClasses(false, isCollapsed), 'hover:bg-red-500/15 hover:text-red-100')}
              >
                {rowIcon(LogOut, false)}
                {!isCollapsed && <span className="min-w-0 flex-1 truncate text-left">{t('nav.signOut')}</span>}
              </button>
            </li>
          </ul>

          {message && (
            <div role="alert" className="mt-4 rounded-control border border-beige/15 bg-white/10 p-3 text-xs leading-5 text-beige">
              <p>{message}</p>
              <button type="button" onClick={() => setMessage('')} className="mt-1 min-h-11 font-semibold underline underline-offset-2">
                {t('common.dismiss')}
              </button>
            </div>
          )}
        </nav>

        <div className="shrink-0 border-t border-beige/10 p-2">
          <div className={cn('flex items-center gap-1 rounded-control bg-white/5 p-1', isCollapsed && 'flex-col')}>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={cn(
                'min-h-9 flex-1 rounded-control px-2 text-xs font-semibold transition-colors',
                language === 'en' ? 'bg-purple text-forest-dark' : 'text-beige/75 hover:bg-white/10',
              )}
              aria-pressed={language === 'en'}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={cn(
                'min-h-9 flex-1 rounded-control px-2 text-xs font-semibold transition-colors',
                language === 'hi' ? 'bg-purple text-forest-dark' : 'text-beige/75 hover:bg-white/10',
              )}
              aria-pressed={language === 'hi'}
            >
              हिं
            </button>
          </div>
        </div>
      </>
    );
  };

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-beige/10 bg-forest px-4 md:hidden">
        <Link href="/dashboard" className="flex min-h-11 items-center gap-3 rounded-control" aria-label="HisabNaki" onClick={closeMobile}>
          <span className="icon-align rounded-control bg-purple text-forest-dark">
            <Mic className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight text-beige">HisabNaki</span>
        </Link>
        <button
          type="button"
          onClick={() => onMobileOpenChange(true)}
          className="flex h-11 w-11 items-center justify-center rounded-control text-beige hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple"
          aria-label={t('nav.openMenu')}
          aria-expanded={mobileOpen}
          aria-controls="dashboard-mobile-drawer"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 h-full w-full cursor-default bg-forest-dark/60"
            aria-label={t('nav.closeMenu')}
            onClick={closeMobile}
          />
          <aside
            id="dashboard-mobile-drawer"
            aria-label={t('nav.dashboardNav')}
            className="absolute inset-y-0 left-0 flex w-[min(20rem,calc(100vw-1.5rem))] flex-col border-r border-beige/10 bg-forest shadow-dialog"
          >
            {navContent(true)}
          </aside>
        </div>
      )}

      <aside
        aria-label={t('nav.dashboardNav')}
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-beige/10 bg-forest transition-[width] duration-200 ease-out md:flex',
          collapsed ? 'w-[5.5rem]' : 'w-[17rem]',
        )}
      >
        {navContent(false)}
      </aside>
    </>
  );
}
