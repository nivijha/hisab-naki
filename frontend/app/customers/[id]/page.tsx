'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowRight, Users, CreditCard, TrendingUp, List, ReceiptText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollReveal } from '@/components/ui/scroll-reveal';
import { PageHeader } from '@/components/layout/page-header';
import { useAuth } from '@/components/auth/auth-provider';
import { apiClient, ApiError } from '@/lib/api-client';
import { formatInrAmount, readInrAmount } from '@/lib/inr';
import { normalizeTransactionList, type NormalizedTransaction } from '@/lib/transaction-contract';
import { buildTransactionHistoryPath } from '@/lib/transaction-contract';

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

type Transaction = NormalizedTransaction;

type CustomerLedger = {
  id: string;
  name: string;
  phone?: string | null;
  outstandingBalance: string;
  transactions: Transaction[];
};

function normalizeCustomerLedger(value: unknown): CustomerLedger | null {
  if (!isRecord(value) || typeof value.id !== 'string' || !value.id.trim()
    || typeof value.name !== 'string' || !value.name.trim()
    || (value.phone !== undefined && value.phone !== null && typeof value.phone !== 'string')) return null;
  const outstandingBalance = readInrAmount(value.outstandingBalance);
  const transactions = normalizeTransactionList(value.transactions);
  if (outstandingBalance === null || transactions === null) return null;
  return {
    id: value.id,
    name: value.name,
    phone: value.phone as string | null | undefined,
    outstandingBalance,
    transactions,
  };
}

type PanelState<T> =
  | { status: 'loading'; data?: T }
  | { status: 'error'; data?: T; message?: string }
  | { status: 'not-found'; data?: never }
  | { status: 'success'; data: T };

function panelErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return undefined;
  if (error.kind === 'timeout') return 'The request took too long. Please try again.';
  if (error.kind === 'network') return 'Check your connection and try again.';
  if (error.status === 429) return 'Too many requests. Please wait before retrying.';
  if (error.status && error.status >= 500) return 'HisabNaki is temporarily unavailable. Please try again later.';
}

function useDashboardPanel<T>(path: string, normalize: (data: unknown) => T | null, handleNotFound = false) {
  const [state, setState] = useState<PanelState<T>>({ status: 'loading' });
  const request = useRef<AbortController | null>(null);
  const active = useRef(false);

  const load = useCallback(async (force = false): Promise<boolean> => {
    if (!active.current || (request.current && !force)) return false;

    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setState(previous => ({ status: 'loading', data: handleNotFound ? undefined : previous.data }));

    try {
      const result = await apiClient.requestJson(path, { signal: controller.signal });
      if (!isRecord(result) || result.ok !== true || !Object.prototype.hasOwnProperty.call(result, 'data')) {
        throw new Error('Dashboard response envelope is invalid.');
      }
      const data = normalize(result.data);
      if (data === null) throw new Error('Dashboard response data is invalid.');
      if (request.current === controller) {
        setState({ status: 'success', data });
        return true;
      }
      return false;
    } catch (error) {
      if (controller.signal.aborted) return false;
      if (handleNotFound && error instanceof ApiError && error.status === 404) {
        if (request.current === controller) setState({ status: 'not-found' });
        return false;
      }
      if (request.current === controller) {
        setState(previous => ({ status: 'error', data: previous.data, message: panelErrorMessage(error) }));
      }
      return false;
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [handleNotFound, normalize, path]);

  useEffect(() => {
    active.current = true;
    void load();
    return () => {
      active.current = false;
      request.current?.abort();
      request.current = null;
    };
  }, [load]);

  return { state, load };
}

function LedgerError({ retry, message }: { retry: () => void; message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-sm text-muted">
      <p role="alert">We couldn’t load this ledger.{message && ` ${message}`}</p>
      <Button type="button" variant="link" size="sm" onClick={retry} className="underline">
        Try again
      </Button>
    </div>
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  CREDIT: 'Given on Credit',
  PAYMENT: 'Payment Received',
  SALE: 'Sale',
  EXPENSE: 'Expense',
  OPENING_BALANCE: 'Opening Balance',
  SALE_RETURN: 'Sale Return',
  REFUND: 'Refund',
};

function transactionTypeLabel(type: string) {
  return TRANSACTION_TYPE_LABELS[type] ?? type.replace(/_/g, ' ');
}

function TransactionTypeBadge({ type, status }: { type: Transaction['type']; status: Transaction['status'] }) {
  const label = transactionTypeLabel(type);
  if (status === 'VOIDED') {
    return <span className="ui-badge ui-badge--neutral max-w-full">Voided · {label}</span>;
  }
  const variant = type === 'PAYMENT' ? 'ui-badge--accent'
    : type === 'CREDIT' ? 'ui-badge--success'
      : type === 'SALE' ? 'ui-badge--success'
        : 'ui-badge--neutral';
  return <span className={`ui-badge max-w-full ${variant}`}>{label}</span>;
}

function TransactionRows({ transactions }: { transactions: Transaction[] }) {
  return (
    <ul className="space-y-2" role="list">
      {transactions.map(transaction => (
        <li key={transaction.id} className="flex min-w-0 flex-col gap-2 rounded-lg border border-forest/10 bg-white p-3 transition-colors hover:border-forest/20 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-beige-light text-forest" aria-hidden="true">
              <ReceiptText className="h-4 w-4" />
            </div>
            <div className="min-w-0 break-words">
              <p className="text-sm font-semibold leading-5 text-forest">{transaction.description || 'No description'}</p>
              <p className="mt-0.5 text-xs leading-5 text-muted">Date · {formatDate(transaction.createdAt)}</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 sm:min-w-[180px] sm:flex-col sm:items-end sm:justify-center">
            <p className={`text-base font-bold leading-6 [overflow-wrap:anywhere] ${transaction.status === 'VOIDED' ? 'text-muted line-through decoration-muted' : 'text-forest'}`}>
              {formatInrAmount(transaction.amount)}
            </p>
            <TransactionTypeBadge type={transaction.type} status={transaction.status} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function OverviewSkeleton() {
  return (
    <section className="surface-card p-4 sm:p-5" aria-busy="true" aria-label="Loading customer overview">
      <div className="animate-pulse space-y-4">
        <div className="flex items-center gap-3">
          <span className="h-11 w-11 shrink-0 rounded-xl bg-forest/10" />
          <div className="min-w-0 flex-1 space-y-2">
            <span className="block h-3 w-24 rounded-full bg-forest/10" />
            <span className="block h-6 w-48 max-w-full rounded-full bg-forest/10" />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <span className="h-20 rounded-xl bg-forest/10" />
          <span className="h-20 rounded-xl bg-forest/10" />
        </div>
      </div>
    </section>
  );
}

function TransactionHistorySkeleton() {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Loading transaction history">
      {[0, 1, 2].map(item => (
        <div key={item} className="flex animate-pulse items-center gap-3 rounded-lg border border-forest/10 bg-white p-3">
          <span className="h-8 w-8 shrink-0 rounded-full bg-forest/10" />
          <div className="min-w-0 flex-1 space-y-2">
            <span className="block h-3 w-2/5 rounded-full bg-forest/10" />
            <span className="block h-3 w-1/4 rounded-full bg-forest/10" />
          </div>
          <span className="h-6 w-24 shrink-0 rounded-full bg-forest/10" />
        </div>
      ))}
    </div>
  );
}

export default function CustomerDetailPage() {
  const params = useParams();
  const { selectedBusiness } = useAuth();
  const customerId = params.id as string;
  const { state, load } = useDashboardPanel<CustomerLedger>(`/api/customers/${encodeURIComponent(customerId)}`, normalizeCustomerLedger, true);
  const ledger = state.status === 'success' && state.data.id === customerId ? state.data : null;

  const transactionsHref = useMemo(() => buildTransactionHistoryPath({
    page: 1,
    limit: 20,
    customerId: customerId,
  }), [customerId]);

  const pageTitle = ledger?.name
    ?? (state.status === 'loading' ? 'Loading customer…' : state.status === 'not-found' ? 'Customer not found' : 'Customer');

  return (
    <div className="min-w-0 space-y-5 sm:space-y-7">
      <PageHeader
        title={pageTitle}
        description={ledger
          ? `Customer ledger for ${selectedBusiness?.businessName ?? 'your business'}.`
          : 'Customer overview and transaction history.'}
        backHref="/customers"
        backLabel="Back to customers"
      />

      {state.status === 'loading' ? (
        <OverviewSkeleton />
      ) : ledger ? (
        <ScrollReveal className="surface-card p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple/10 text-purple">
                <Users className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Customer overview</p>
                <h2 className="mt-1 break-words text-2xl font-bold leading-8 text-forest">{ledger.name}</h2>
                <p className="mt-1 text-sm text-muted">{ledger.phone ? ledger.phone : 'No phone number saved'}</p>
              </div>
            </div>
            <div className="grid w-full gap-3 sm:grid-cols-2 lg:w-auto lg:min-w-[340px]">
              <div className="rounded-xl border border-purple/25 bg-purple/5 p-4">
                <div className="flex items-center gap-2 text-muted">
                  <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <p className="text-xs font-medium">Outstanding balance</p>
                </div>
                <p className="mt-2 break-words text-2xl font-bold leading-8 text-forest sm:text-3xl">
                  {formatInrAmount(ledger.outstandingBalance)}
                </p>
              </div>
              <div className="rounded-xl border border-forest/10 bg-beige-light p-4">
                <div className="flex items-center gap-2 text-muted">
                  <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <p className="text-xs font-medium">Total transactions</p>
                </div>
                <p className="mt-2 text-2xl font-bold leading-8 text-forest sm:text-3xl">{ledger.transactions.length}</p>
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-forest/10 pt-4">
            <Link
              href={transactionsHref}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-control bg-purple px-4 text-sm font-semibold text-forest-dark transition-colors hover:bg-purple-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              View all transactions
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </ScrollReveal>
      ) : state.status === 'not-found' ? (
        <section className="surface-card p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-forest/10 text-forest">
            <Users className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-lg font-semibold text-forest">Customer not found</h2>
          <p className="mt-1 text-sm text-muted">This customer may have been removed or is no longer available.</p>
          <Link
            href="/customers"
            className="mt-4 inline-flex min-h-11 items-center rounded-control border border-forest/20 bg-white px-4 text-sm font-medium text-forest transition-colors hover:bg-beige-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            Back to customers
          </Link>
        </section>
      ) : state.status === 'error' ? (
        <section className="surface-card p-4 sm:p-5">
          <LedgerError retry={() => void load()} message={state.message} />
        </section>
      ) : null}

      <ScrollReveal delay={0.05} className="surface-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple/10 text-purple">
              <List className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-forest">Transaction History</h3>
              <p className="text-xs text-muted">Credits, payments, sales and expenses for this customer.</p>
            </div>
          </div>
          {ledger && ledger.transactions.length > 0 && (
            <span className="ui-badge ui-badge--neutral">
              {ledger.transactions.length} transaction{ledger.transactions.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
        <div className="mt-4">
          {state.status === 'loading' ? (
            <div role="status">
              <span className="sr-only">Loading transaction history…</span>
              <TransactionHistorySkeleton />
            </div>
          ) : ledger ? (
            ledger.transactions.length > 0 ? (
              <TransactionRows transactions={ledger.transactions} />
            ) : (
              <div role="status" className="flex flex-col items-center justify-center gap-3 py-10 text-center text-muted">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-forest/10 text-forest">
                  <ReceiptText className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-base font-medium text-forest">No transactions yet</p>
                  <p className="mt-1 text-sm text-muted">
                    Credits, payments, sales and expenses recorded for this customer will appear here.
                  </p>
                </div>
                <Link
                  href={transactionsHref}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-forest/20 bg-white px-4 text-sm font-medium text-forest transition-colors hover:bg-beige-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  View all transactions
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )
          ) : state.status === 'not-found' ? (
            <p role="status" className="py-8 text-center text-sm text-muted">Customer not found.</p>
          ) : state.status === 'error' ? (
            <p role="status" className="py-8 text-center text-sm text-muted">Transaction History is unavailable.</p>
          ) : null}
        </div>
      </ScrollReveal>
    </div>
  );
}