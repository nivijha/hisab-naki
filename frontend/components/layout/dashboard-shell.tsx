'use client';

import { useState } from 'react';
import { DashboardAccessBoundary } from '@/components/auth/dashboard-access-boundary';
import { DashboardSidebar } from '@/components/layout/dashboard-sidebar';
import { useLanguage } from '@/lib/i18n/language';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t } = useLanguage();

  return (
    <div className="app-shell min-h-screen">
      <a
        href="#dashboard-main"
        className="sr-only fixed left-4 top-4 z-[60] rounded-control bg-beige px-4 py-3 font-semibold text-forest focus:not-sr-only focus:outline-2 focus:outline-offset-2 focus:outline-forest"
      >
        {t('nav.skipToMainContent')}
      </a>
      <DashboardSidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCollapsedChange={setCollapsed}
        onMobileOpenChange={setMobileOpen}
      />
      <div
        className={
          collapsed
            ? 'pt-16 md:transition-[padding] md:duration-200 md:ease-out md:pl-[5.5rem] md:pt-0'
            : 'pt-16 md:transition-[padding] md:duration-200 md:ease-out md:pl-[17rem] md:pt-0'
        }
      >
        <main id="dashboard-main" tabIndex={-1} className="app-main min-h-screen">
          <div className="app-container">
            <DashboardAccessBoundary>{children}</DashboardAccessBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}
