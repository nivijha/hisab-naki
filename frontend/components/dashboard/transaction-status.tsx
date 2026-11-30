'use client';

import type { TransactionStatus } from '@/lib/transaction-contract';
import { useLanguage } from '@/lib/i18n/language';

export function TransactionRowStatus({ status }: { status: TransactionStatus }) {
  if (status === 'ACTIVE') return null;
  const { t } = useLanguage();

  return (
    <span
      className="ui-badge ui-badge--neutral mt-1 border border-forest/10"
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
      className="ui-badge ui-badge--neutral border border-forest/10"
    >
      <span aria-hidden="true">{t('common.voidedExcluded')}</span>
      <span className="sr-only">{t('common.voidedAccessible')}</span>
    </span>
  ) : (
    <span className="text-forest">{t('common.active')}</span>
  );
}
