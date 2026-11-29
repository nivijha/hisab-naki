import { DashboardShell } from '@/components/layout/dashboard-shell';

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
