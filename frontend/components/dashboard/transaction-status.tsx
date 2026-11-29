import type { TransactionStatus } from '@/lib/transaction-contract';

export function TransactionRowStatus({ status }: { status: TransactionStatus }) {
  if (status === 'ACTIVE') return null;

  return (
    <span
      className="ui-badge ui-badge--neutral mt-1 border border-forest/10"
    >
      <span aria-hidden="true">Voided · excluded from balance</span>
      <span className="sr-only">Voided transaction; excluded from the outstanding balance</span>
    </span>
  );
}

export function TransactionDetailStatus({ status }: { status: TransactionStatus }) {
  return status === 'VOIDED' ? (
    <span
      className="ui-badge ui-badge--neutral border border-forest/10"
    >
      <span aria-hidden="true">Voided · excluded from balance</span>
      <span className="sr-only">Voided transaction; excluded from the outstanding balance</span>
    </span>
  ) : (
    <span className="text-forest">Active</span>
  );
}
