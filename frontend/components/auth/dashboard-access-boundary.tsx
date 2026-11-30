'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { useLanguage } from '@/lib/i18n/language';

export function DashboardAccessBoundary({ children }: { children: ReactNode }) {
  const { status, selectedBusiness, businessContextGeneration } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
    else if (status === 'authenticated' && !selectedBusiness) router.replace('/business/select');
  }, [router, selectedBusiness, status]);

  if (status === 'loading') {
    return <p role="status" className="rounded-lg border border-forest/10 bg-beige-light p-5 text-sm text-forest">{t('access.checkingSignIn')}</p>;
  }
  if (status === 'unauthenticated') {
    return <p role="status" className="rounded-lg border border-forest/10 bg-beige-light p-5 text-sm text-forest">{t('access.returningToSignIn')}</p>;
  }
  if (!selectedBusiness) {
    return <p role="status" className="rounded-lg border border-forest/10 bg-beige-light p-5 text-sm text-forest">{t('access.openingBusinessSelection')}</p>;
  }

  return (
    <div key={`${selectedBusiness.businessId}:${businessContextGeneration}`}>{children}</div>
  );
}
