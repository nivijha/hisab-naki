'use client';

import { useState } from 'react';
import { DashboardAccessBoundary } from '@/components/auth/dashboard-access-boundary';
import { DashboardSidebar } from '@/components/layout/dashboard-sidebar';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-beige text-forest">
      <DashboardSidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCollapsedChange={setCollapsed}
        onMobileOpenChange={setMobileOpen}
      />
      <div className={collapsed ? 'md:pl-[5.5rem]' : 'md:pl-[17rem]'}>
        <main className="min-h-screen pt-16 md:pt-0">
          <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
            <DashboardAccessBoundary>{children}</DashboardAccessBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}
