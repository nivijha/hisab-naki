'use client';

import { useState } from 'react';
import { DashboardAccessBoundary } from '@/components/auth/dashboard-access-boundary';
import { DashboardSidebar } from '@/components/layout/dashboard-sidebar';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="app-shell min-h-screen">
      <DashboardSidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCollapsedChange={setCollapsed}
        onMobileOpenChange={setMobileOpen}
      />
      <div
        className={
          collapsed
            ? 'pt-16 transition-[padding] duration-200 ease-out md:pl-[5.5rem] md:pt-0'
            : 'pt-16 transition-[padding] duration-200 ease-out md:pl-[17rem] md:pt-0'
        }
      >
        <main className="app-main min-h-screen">
          <div className="app-container">
            <DashboardAccessBoundary>{children}</DashboardAccessBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}
