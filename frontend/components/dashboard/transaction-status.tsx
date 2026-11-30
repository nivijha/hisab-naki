'use client';

import type { TransactionStatus } from '@/lib/transaction-contract';
import { useLanguage } from '@/lib/i18n/language';

export function TransactionRowStatus({ status }: { status: TransactionStatus }) {
  if (status === 'ACTIVE') return null;
  const { t } = useLanguage();

  return (
    <span
      className="mt-1 inline-flex rounded-full border border-forest/10 bg-beige-light px-2 py-1 text-xs font-medium text-muted"
    >
      <span aria-hidden="true">{t('common.voidedExcluded')}</span>
      <span className="sr-only">{t('common.voidedAccessible')}</span>
    </span>
  );
}

export function TransactionDetailStatus({ status }: { status: TransactionStatus }) {
  const { t } = useLanguage();
  return status === 'VOIDED' ? (
    <span
      className="inline-flex rounded-full border border-forest/10 bg-beige-light px-2 py-1 text-xs font-medium text-muted"
    >
      <span aria-hidden="true">{t('common.voidedExcluded')}</span>
      <span className="sr-only">{t('common.voidedAccessible')}</span>
    </span>
  ) : (
    <span className="text-forest">{t('common.active')}</span>
  );
}
