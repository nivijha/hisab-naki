'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowRight, Users, CreditCard, TrendingUp, ReceiptText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollReveal } from '@/components/ui/scroll-reveal';
import { PageHeader } from '@/components/layout/page-header';
import { useAuth } from '@/components/auth/auth-provider';
import { apiClient, ApiError } from '@/lib/api-client';
import { formatInrAmount, readInrAmount } from '@/lib/inr';
import { formatDisplayDate } from '@/lib/i18n/display';
import { useLanguage } from '@/lib/i18n/language';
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

function panelErrorMessage(error: unknown, t: ReturnType<typeof useLanguage>['t']) {
  if (!(error instanceof ApiError)) return undefined;
  if (error.kind === 'timeout' || error.kind === 'network') return t('common.networkError');
  if (error.status === 429) return t('common.tooManyRequests');
  if (error.status && error.status >= 500) return t('common.temporarilyUnavailable');
}

function useDashboardPanel<T>(path: string, normalize: (data: unknown) => T | null, handleNotFound = false) {
  const { t } = useLanguage();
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
        setState(previous => ({ status: 'error', data: previous.data, message: panelErrorMessage(error, t) }));
      }
      return false;
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [handleNotFound, normalize, path, t]);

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

function PanelError({ panel, retry }: { panel: string; retry: () => void }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-center justify-center gap-2 text-center text-sm text-muted py-8">
      <p role="status">{t('customer.couldNotLoad', { panel })}</p>
      <Button type="button" variant="link" size="sm" onClick={retry} className="underline">
        {t('common.retry')}
      </Button>
    </div>
  );
}

function TransactionRows({ transactions, customerLedger = false }: {
  transactions: Transaction[];
  customerLedger?: boolean;
}) {
  const { language, t } = useLanguage();

  return (
    <ul className="space-y-2" role="list">
      {transactions.map(transaction => (
        <li key={transaction.id} className="flex min-w-0 flex-col gap-2 rounded-lg border border-forest/10 bg-white p-3 transition-colors hover:border-forest/20 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-beige-light text-forest" aria-hidden="true">
              <ReceiptText className="h-4 w-4" />
            </div>
            <div className="min-w-0 break-words">
            {customerLedger ? (
              <p className="text-sm font-semibold text-forest">{transaction.description || t('common.transaction')}</p>
            ) : (
              <p className="text-sm font-semibold text-forest">{transaction.customer?.name || t('common.general')}</p>
            )}
            <p className="mt-0.5 text-xs leading-5 text-muted">
              {!customerLedger && `${transaction.description || t('common.transaction')} • `}
              {formatDisplayDate(transaction.createdAt, language)}
            </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 sm:min-w-[180px] sm:flex-col sm:items-end sm:justify-center">
            <p className={`text-base font-bold leading-6 [overflow-wrap:anywhere] ${transaction.status === 'VOIDED' ? 'text-muted line-through decoration-muted' : 'text-forest'}`}>
              {formatInrAmount(transaction.amount)}
            </p>
            <p className={`mt-0.5 inline-block max-w-full rounded-full px-2 text-xs font-medium ${
              transaction.status === 'VOIDED' ? 'bg-error/20 text-error' : transaction.type === 'PAYMENT' ? 'bg-success/10 text-success' : transaction.type === 'CREDIT' ? 'bg-warning/10 text-warning' : transaction.type === 'SALE' ? 'bg-info/10 text-info' : 'bg-error/10 text-error'
            }`}>
              {transaction.status === 'VOIDED'
                ? t('transaction.voidedType', { type: t(transaction.type === 'PAYMENT' ? 'transaction.repays' : transaction.type === 'CREDIT' ? 'transaction.creditLabel' : transaction.type === 'SALE' ? 'transaction.saleLabel' : 'transaction.expenseLabel') })
                : t(transaction.type === 'PAYMENT' ? 'transaction.repays' : transaction.type === 'CREDIT' ? 'transaction.creditLabel' : transaction.type === 'SALE' ? 'transaction.saleLabel' : 'transaction.expenseLabel')}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function LedgerSection({ id, title, onClose, children }: { id: string; title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useLanguage();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => focusInView(heading.current, 112), []);

  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="space-y-3 rounded-lg border border-forest/10 bg-beige-light p-4 sm:p-5"
      onKeyDown={event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h4 id={`${id}-title`} ref={heading} tabIndex={-1} className="scroll-mt-2 text-base font-semibold text-forest [overflow-wrap:anywhere]">{title}</h4>
        <Button type="button" variant="link" size="sm" aria-label={t('common.closeItem', { item: title })} onClick={onClose}>{t('common.close')}</Button>
      </div>
      {children}
    </section>
  );
}

function focusInView(element: HTMLElement | null, spaceBelow = 0) {
  if (!element) return;
  element.focus({ preventScroll: true });
  const { top, bottom } = element.getBoundingClientRect();
  const topInset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  if (top < topInset || bottom > window.innerHeight - spaceBelow) {
    element.scrollIntoView({ block: spaceBelow ? 'start' : 'nearest', behavior: 'instant' });
  }
}

export default function CustomerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { selectedBusiness } = useAuth();
  const { t } = useLanguage();
  const customerId = params.id as string;
  const { state, load } = useDashboardPanel<CustomerLedger>(`/api/customers/${encodeURIComponent(customerId)}`, normalizeCustomerLedger, true);
  const ledger = state.status === 'success' && state.data.id === customerId ? state.data : null;

  const backHref = '/customers';
  const transactionsHref = useMemo(() => buildTransactionHistoryPath({
    page: 1,
    limit: 20,
    customerId: customerId,
  }), [customerId]);

  return (
    <div className="min-w-0 space-y-5 sm:space-y-7">
      <PageHeader
        title={ledger?.name || t('transaction.customer')}
        description={t('ledger.description', { business: selectedBusiness?.businessName ?? t('nav.user') })}
        backHref={backHref}
        backLabel={t('common.backToCustomers')}
      />

      <ScrollReveal className="surface-card p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple/10 text-forest">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t('ledger.title')}</p>
              <h2 className="mt-1 break-words text-2xl font-bold leading-8 text-forest">{ledger?.name || t('transaction.customer')}</h2>
              <p className="mt-1 text-sm text-muted">{ledger?.phone || t('customer.noPhone')}</p>
              {ledger && <p className="mt-1 text-xs text-muted">{t('ledger.customerId', { id: ledger.id })}</p>}
            </div>
          </div>
          <div className="grid w-full gap-3 sm:grid-cols-2 lg:w-auto lg:min-w-[340px]">
            <div className="rounded-xl border border-purple/25 bg-purple/5 p-4">
              <div className="flex items-center gap-2 text-muted">
                <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
                <p className="text-xs font-medium">{t('ledger.outstanding')}</p>
              </div>
              {state.status === 'loading' ? (
                <div aria-hidden="true" className="mt-2 h-8 w-28 animate-pulse rounded bg-forest/10" />
              ) : (
                <p className="mt-2 break-words text-2xl font-bold leading-8 text-forest sm:text-3xl">
                  {ledger ? formatInrAmount(ledger.outstandingBalance) : '—'}
                </p>
              )}
            </div>
            <div className="rounded-xl border border-forest/10 bg-beige-light p-4">
              <div className="flex items-center gap-2 text-muted">
                <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                <p className="text-xs font-medium">{t('ledger.totalTransactions')}</p>
              </div>
              {state.status === 'loading' ? (
                <div aria-hidden="true" className="mt-2 h-8 w-16 animate-pulse rounded bg-forest/10" />
              ) : (
                <p className="mt-2 text-2xl font-bold leading-8 text-forest sm:text-3xl">{ledger?.transactions.length ?? '—'}</p>
              )}
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-forest/10 pt-4">
          <Link
            href={transactionsHref}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-control bg-purple px-4 text-sm font-semibold text-forest-dark transition-colors hover:bg-purple-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            {t('ledger.viewAllTransactions')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </ScrollReveal>

        <ScrollReveal delay={0.1} className="surface-card p-4 sm:p-5">
          <CardHeader className="px-0 pt-0">
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <CardTitle tabIndex={-1} className="text-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest">{t('ledger.history')}</CardTitle>
              <Link
                href={transactionsHref}
                className="inline-flex items-center gap-1 text-xs font-medium text-forest underline underline-offset-2 hover:text-forest-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                aria-label={t('ledger.viewAllTransactions')}
              >
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                {t('ledger.viewAll')}
              </Link>
            </div>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {state.status === 'loading' ? (
              <p role="status" className="flex min-h-28 items-center justify-center text-sm text-muted">{t('ledger.loadingHistory')}</p>
            ) : state.status === 'not-found' ? (
              <p role="status" className="flex min-h-28 items-center justify-center text-sm text-muted">{t('dashboard.notFoundCustomer')}</p>
            ) : state.status === 'error' ? (
              <PanelError panel={t('ledger.title')} retry={load} />
            ) : ledger ? (
              <>
                {ledger.transactions.length > 0 ? (
                  <>
                    <p className="text-xs text-muted">{t('ledger.entriesReturned', { count: ledger.transactions.length })}</p>
                    <TransactionRows transactions={ledger.transactions} customerLedger />
                  </>
                ) : (
                  <p role="status" className="text-sm text-muted">{t('ledger.noTransactions')}</p>
                )}
              </>
            ) : null}
          </CardContent>
      </ScrollReveal>
    </div>
  );
}