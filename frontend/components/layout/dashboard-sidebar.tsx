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
  const { user, logout, clearSelectedBusiness, beginBusinessSwitch, selectedBusiness, status } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [switchError, setSwitchError] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);

  const closeMobile = useCallback(() => onMobileOpenChange(false), [onMobileOpenChange]);

  useEffect(() => {
    closeMobile();
  }, [pathname, closeMobile]);

  useEffect(() => {
    if (!mobileOpen) return;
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

  const initials =
    user?.name
      ?.split(' ')
      .map((n) => n[0])
      .filter(Boolean)
      .join('')
      .toUpperCase()
      .slice(0, 2) ?? '?';

  const navContent = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <>
        <div className={cn('flex h-[72px] items-center border-b border-beige/10', isCollapsed ? 'justify-center px-2' : 'justify-between px-4')}>
          <Link
            href="/dashboard"
            className={cn('flex min-h-11 items-center gap-2 rounded-[8px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple', isCollapsed && 'justify-center')}
            aria-label="HisabNaki"
            onClick={closeMobile}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-purple">
              <Mic className="h-5 w-5 text-forest" aria-hidden="true" />
            </div>
            {!isCollapsed && <span className="text-xl font-bold tracking-tight text-beige">HisabNaki</span>}
          </Link>
          {isMobile ? (
            <button
              type="button"
              onClick={closeMobile}
              className="flex h-11 w-11 items-center justify-center rounded-[8px] text-beige/80 hover:bg-white/10 hover:text-beige focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple"
              aria-label={t('nav.closeMenu')}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onCollapsedChange(!collapsed)}
              className={cn(
                'flex h-11 w-11 items-center justify-center rounded-[8px] text-beige/70 hover:bg-white/10 hover:text-beige focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple',
                isCollapsed && 'absolute -right-4 top-7 z-10 h-8 w-8 rounded-full border border-beige/15 bg-forest-dark shadow-soft'
              )}
              aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
              aria-expanded={!collapsed}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" aria-hidden="true" /> : <ChevronLeft className="h-4 w-4" aria-hidden="true" />}
            </button>
          )}
        </div>

        <nav aria-label={t('nav.dashboardNav')} className="flex-1 overflow-y-auto px-2 py-4">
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
                      'group flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple',
                      active ? 'bg-purple/20 text-beige' : 'text-beige/75 hover:bg-white/10 hover:text-beige',
                      isCollapsed && 'justify-center px-0'
                    )}
                  >
                    <Icon className={cn('h-5 w-5 shrink-0', active ? 'text-purple-light' : 'text-beige/70 group-hover:text-beige')} aria-hidden="true" />
                    {!isCollapsed && <span className="truncate">{label}</span>}
                    {!isCollapsed && active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-purple" aria-hidden="true" />}
                  </Link>
                </li>
              );
            })}
            {status === 'authenticated' && selectedBusiness && (
              <li>
                <button
                  type="button"
                  onClick={switchBusiness}
                  title={isCollapsed ? t('nav.switchBusiness') : undefined}
                  className={cn(
                    'group flex min-h-11 w-full items-center gap-3 rounded-[10px] px-3 text-sm font-medium text-beige/75 transition-colors hover:bg-white/10 hover:text-beige focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple',
                    isCollapsed && 'justify-center px-0'
                  )}
                >
                  <Building2 className="h-5 w-5 shrink-0 text-beige/70 group-hover:text-beige" aria-hidden="true" />
                  {!isCollapsed && <span className="truncate">{t('nav.switchBusiness')}</span>}
                </button>
              </li>
            )}
          </ul>
        </nav>

        <div className="border-t border-beige/10 p-2">
          {switchError && !isCollapsed && (
            <div role="alert" className="mb-2 rounded-[10px] border border-beige/15 bg-white/10 p-3 text-xs leading-5 text-beige">
              <p>{t('nav.switchBusinessError')}</p>
              <button type="button" onClick={() => setSwitchError(false)} className="mt-1 font-semibold underline underline-offset-2">{t('common.dismiss')}</button>
            </div>
          )}
          <div className={cn('mb-2 flex items-center rounded-[10px] bg-white/5 p-1', isCollapsed ? 'flex-col gap-1' : 'gap-1')}>
            <button type="button" onClick={() => setLanguage('en')} className={cn('min-h-9 rounded-[8px] px-2 text-xs font-semibold transition-colors', language === 'en' ? 'bg-purple text-forest-dark' : 'text-beige/75 hover:bg-white/10', isCollapsed ? 'w-full' : 'flex-1')} aria-pressed={language === 'en'}>EN</button>
            <button type="button" onClick={() => setLanguage('hi')} className={cn('min-h-9 rounded-[8px] px-2 text-xs font-semibold transition-colors', language === 'hi' ? 'bg-purple text-forest-dark' : 'text-beige/75 hover:bg-white/10', isCollapsed ? 'w-full' : 'flex-1')} aria-pressed={language === 'hi'}>हिं</button>
          </div>
          <div className={cn('rounded-[12px] bg-white/5 p-2', isCollapsed && 'bg-transparent p-0')}>
            <Link
              href="/profile"
              onClick={closeMobile}
              title={isCollapsed ? t('nav.profile') : undefined}
              className={cn(
                'flex min-h-11 items-center gap-3 rounded-[10px] px-2 py-2 text-left hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple',
                pathname.startsWith('/profile') && 'bg-purple/20',
                isCollapsed && 'justify-center px-0'
              )}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple text-sm font-semibold text-forest-dark" aria-hidden="true">
                {initials}
              </span>
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-beige">{user?.name ?? t('nav.user')}</p>
                  <p className="truncate text-xs text-beige/60">{user?.email ?? user?.phone ?? t('nav.profile')}</p>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title={isCollapsed ? t('nav.signOut') : undefined}
              className={cn(
                'mt-1 flex min-h-11 w-full items-center gap-3 rounded-[10px] px-2 text-sm font-medium text-beige/75 hover:bg-red-500/15 hover:text-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple',
                isCollapsed && 'justify-center px-0'
              )}
            >
              <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
              {!isCollapsed && <span>{t('nav.signOut')}</span>}
            </button>
          </div>
        </div>
      </>
    );
  };

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-beige/10 bg-forest px-4 md:hidden">
        <Link href="/dashboard" className="flex min-h-11 items-center gap-2" aria-label="HisabNaki">
          <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-purple">
            <Mic className="h-5 w-5 text-forest" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold tracking-tight text-beige">HisabNaki</span>
        </Link>
        <button
          type="button"
          onClick={() => onMobileOpenChange(true)}
          className="flex h-11 w-11 items-center justify-center rounded-[8px] text-beige hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple"
          aria-label={t('nav.openMenu')}
          aria-expanded={mobileOpen}
          aria-controls="dashboard-mobile-drawer"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-forest-dark/50" aria-hidden="true" onClick={closeMobile} />
          <aside
            ref={drawerRef}
            id="dashboard-mobile-drawer"
            aria-label={t('nav.dashboardNav')}
            className="absolute inset-y-0 left-0 flex w-[min(20rem,calc(100vw-1.5rem))] flex-col bg-forest shadow-2xl"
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
