'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, Search, X, Users, Edit, Trash2, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollReveal } from '@/components/ui/scroll-reveal';
import { DashboardAccessBoundary } from '@/components/auth/dashboard-access-boundary';
import { useAuth } from '@/components/auth/auth-provider';
import { apiClient, ApiError } from '@/lib/api-client';
import { formatInrAmount, readInrAmount } from '@/lib/inr';
import { useLanguage, type TranslationKey } from '@/lib/i18n/language';

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

type Customer = {
  id: string;
  name: string;
  phone?: string | null;
  outstandingBalance: string;
  transactionCount: number;
};

type CustomerMutation = Pick<Customer, 'id' | 'name' | 'phone'>;

function normalizeCustomers(value: unknown): Customer[] | null {
  if (!Array.isArray(value)) return null;
  const customers: Customer[] = [];
  for (const item of value) {
    if (!isRecord(item) || typeof item.id !== 'string' || !item.id.trim()
      || typeof item.name !== 'string' || !item.name.trim()
      || (item.phone !== undefined && item.phone !== null && typeof item.phone !== 'string')
      || typeof item.transactionCount !== 'number' || !Number.isInteger(item.transactionCount) || item.transactionCount < 0) return null;
    const outstandingBalance = readInrAmount(item.outstandingBalance);
    if (outstandingBalance === null) return null;
    customers.push({
      id: item.id,
      name: item.name,
      phone: item.phone as string | null | undefined,
      outstandingBalance,
      transactionCount: item.transactionCount,
    });
  }
  return customers;
}

function normalizeMutationCustomer(value: unknown, expectedId?: string): CustomerMutation | null {
  if (!isRecord(value) || typeof value.id !== 'string' || !value.id.trim()
    || (expectedId !== undefined && value.id !== expectedId)
    || typeof value.name !== 'string' || !value.name.trim()
    || (value.phone !== undefined && value.phone !== null && typeof value.phone !== 'string')) return null;
  return { id: value.id, name: value.name, phone: value.phone as string | null | undefined };
}

function panelErrorMessage(error: unknown, t: ReturnType<typeof useLanguage>['t']) {
  if (!(error instanceof ApiError)) return undefined;
  if (error.kind === 'timeout' || error.kind === 'network') return t('common.networkError');
  if (error.status === 429) return t('common.tooManyRequests');
  if (error.status && error.status >= 500) return t('common.temporarilyUnavailable');
}

function useCustomersPanel() {
  const { refreshMemberships } = useAuth();
  const { t } = useLanguage();
  const [state, setState] = useState<{ status: 'loading' | 'success' | 'error'; data?: Customer[]; message?: string }>({ status: 'loading' });
  const request = useRef<AbortController | null>(null);
  const active = useRef(false);

  const load = useCallback(async (force = false): Promise<boolean> => {
    if (!active.current || (request.current && !force)) return false;

    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setState(previous => ({ status: 'loading', data: previous.data }));

    try {
      const result = await apiClient.requestJson('/api/customers', { signal: controller.signal });
      if (!isRecord(result) || result.ok !== true || !Object.prototype.hasOwnProperty.call(result, 'data')) {
        throw new Error('Customers response envelope is invalid.');
      }
      const data = normalizeCustomers(result.data);
      if (data === null) throw new Error('Customers response data is invalid.');
      if (request.current === controller) {
        setState({ status: 'success', data });
        return true;
      }
      return false;
    } catch (error) {
      if (controller.signal.aborted) return false;
      if (request.current === controller) {
        setState(previous => ({ status: 'error', data: previous.data, message: panelErrorMessage(error, t) }));
      }
      return false;
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [t]);

  useEffect(() => {
    active.current = true;
    void load();
    return () => {
      active.current = false;
      request.current?.abort();
      request.current = null;
    };
  }, [load]);

  const refresh = useCallback(() => load(true), [load]);

  return { state, load, refresh };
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

function SearchInput({ value, onChange, onClear, placeholder, autoFocus = false }: {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  placeholder: string;
  autoFocus?: boolean;
}) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted pointer-events-none" aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="min-h-11 w-full rounded-sm border border-forest/60 bg-white pl-10 pr-14 py-2 text-base text-forest placeholder:text-muted focus:border-forest focus:outline-2 focus:outline-offset-2 focus:outline-forest"
      />
      {value && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="absolute right-1 top-1/2 -translate-y-1/2 h-9 px-2"
          onClick={onClear}
          aria-label={t('customer.clearSearch')}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}

function CustomerCard({
  customer,
  duplicate,
  onEdit,
  onDelete,
  onViewLedger,
  disabled,
}: {
  customer: Customer;
  duplicate: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onViewLedger: () => void;
  disabled: boolean;
}) {
  const { t } = useLanguage();
  const outstanding = formatInrAmount(customer.outstandingBalance);
  const isPositive = !customer.outstandingBalance.startsWith('-');

  return (
    <Link
      href={`/customers/${customer.id}`}
      className="block rounded-lg border border-forest/10 bg-white transition-colors hover:bg-beige-light/50 focus-visible:outline-2 focus-visible:outline-forest focus-visible:outline-offset-2"
      onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
        if (e.currentTarget === e.target) return;
        e.preventDefault();
      }}
    >
      <div className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-forest text-base leading-snug break-words">{customer.name}</p>
                {duplicate && <p className="mt-0.5 text-xs text-muted">{t('customer.duplicateId', { id: customer.id })}</p>}
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-purple/10 px-2.5 py-0.5 text-xs font-semibold text-forest">
                {t('customer.transactionCount', { count: customer.transactionCount })}
              </span>
            </div>

            <p className="text-sm text-muted break-words">{customer.phone || t('customer.noPhone')}</p>

            <div className="flex items-baseline gap-1.5">
              <span className={`font-bold text-forest [overflow-wrap:anywhere] ${outstanding.length > 14 ? 'text-[clamp(0.875rem,2.5vw,1.125rem)]' : 'text-lg'}`}>
                {outstanding}
              </span>
              <span className="text-xs text-muted">{t('customer.outstanding')}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2 shrink-0 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full sm:w-auto min-w-[100px] justify-center gap-1.5"
              disabled={disabled}
              onClick={e => { e.preventDefault(); e.stopPropagation(); onViewLedger(); }}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              {t('customer.viewLedger')}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="w-full sm:w-auto min-w-[80px] justify-center gap-1.5"
              disabled={disabled}
              onClick={e => { e.preventDefault(); e.stopPropagation(); onEdit(); }}
            >
              <Edit className="h-3.5 w-3.5" aria-hidden="true" />
              {t('customer.edit')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="w-full sm:w-auto min-w-[80px] justify-center gap-1.5"
              disabled={disabled}
              onClick={e => { e.preventDefault(); e.stopPropagation(); onDelete(); }}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t('customer.delete')}
            </Button>
          </div>
        </div>
      </div>
    </Link>
  );
}

function CustomerForm({
  mode,
  customer,
  customers,
  nameInput,
  phoneInput,
  nameError,
  onNameChange,
  onPhoneChange,
  onSubmit,
  onCancel,
  disabled,
  saving,
  nameFieldRef,
}: {
  mode: 'create' | 'edit';
  customer: Customer | undefined;
  customers: Customer[];
  nameInput: string;
  phoneInput: string;
  nameError: TranslationKey | '';
  onNameChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  disabled: boolean;
  saving: boolean;
  nameFieldRef: React.RefObject<HTMLInputElement>;
}) {
  const { t } = useLanguage();
  useEffect(() => {
    nameFieldRef.current?.focus();
  }, [nameFieldRef]);

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-lg border border-forest/15 bg-beige-light p-4 sm:p-5"
      onKeyDown={e => {
        if (e.key !== 'Escape' || disabled) return;
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }}
    >
      <div>
        <h3 className="font-semibold text-forest">{mode === 'create' ? t('customer.addTitle') : t('customer.editTitle')}</h3>
        {mode === 'edit' && customer && (
          <p className="mt-1 text-xs text-muted">{t('customer.editing', { name: customer.name, id: customer.id })}</p>
        )}
      </div>

      <div className="space-y-1">
        <label htmlFor="customer-name-input" className="text-sm font-medium text-forest">
          {t('customer.name')} <span aria-hidden="true">*</span>
        </label>
        <input
          ref={nameFieldRef}
          id="customer-name-input"
          name="name"
          required
          autoComplete="off"
          value={nameInput}
          onChange={e => onNameChange(e.target.value)}
          className="min-h-11 w-full rounded-sm border border-forest/60 bg-white px-3 py-2 text-base text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          disabled={disabled}
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="customer-phone-input" className="text-sm font-medium text-forest">
          {t('customer.phone')} <span className="font-normal text-muted">{t('customer.optional')}</span>
        </label>
        <input
          id="customer-phone-input"
          name="phone"
          type="tel"
          autoComplete="off"
          value={phoneInput}
          onChange={e => onPhoneChange(e.target.value)}
          className="min-h-11 w-full rounded-sm border border-forest/60 bg-white px-3 py-2 text-base text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          disabled={disabled}
        />
      </div>

      {nameError && <p role="alert" className="text-sm text-forest-dark">{t(nameError)}</p>}

      <div className="flex flex-wrap gap-2 pt-1">
        <Button type="submit" disabled={disabled || saving} className="min-w-0 sm:min-w-[140px] flex-1 sm:flex-initial">
          {saving ? t('customer.saving') : mode === 'create' ? t('customer.save') : t('customer.saveChanges')}
        </Button>
        <Button type="button" variant="outline" disabled={disabled} onClick={onCancel} className="min-w-0 sm:min-w-[100px] flex-1 sm:flex-initial">
          {t('customer.cancel')}
        </Button>
      </div>
    </form>
  );
}

function DeleteConfirmation({
  customer,
  onConfirm,
  onCancel,
  disabled,
  deleting,
}: {
  customer: Customer;
  onConfirm: () => void;
  onCancel: () => void;
  disabled: boolean;
  deleting: boolean;
}) {
  const { t } = useLanguage();
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelButtonRef.current?.focus();
  }, []);

  return (
    <section
      role="dialog"
      aria-labelledby="delete-customer-title"
      aria-describedby="delete-customer-identity delete-customer-warning"
      className="space-y-4 rounded-lg border border-forest/20 bg-beige-light p-4 sm:p-5 text-forest"
      onKeyDown={e => {
        if (e.key !== 'Escape' || disabled) return;
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }}
    >
      <div>
        <h3 id="delete-customer-title" className="font-semibold text-forest">{t('customer.deleteConfirm')}</h3>
        <p id="delete-customer-identity" className="mt-1 break-words text-sm">
          {customer.name}{customer.phone ? ` · ${customer.phone}` : ''}
          <span className="block text-xs text-muted">{t('customer.duplicateId', { id: customer.id })}</span>
        </p>
      </div>
      <p id="delete-customer-warning" className="text-sm text-muted">
        {t('customer.deleteWarning')}
      </p>
      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          type="button"
          variant="destructive"
          disabled={disabled || deleting}
          onClick={onConfirm}
          className="min-w-0 sm:min-w-[140px] flex-1 sm:flex-initial"
        >
          {deleting ? t('customer.deleting') : t('customer.deleteAction')}
        </Button>
        <Button
          ref={cancelButtonRef}
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={onCancel}
          className="min-w-0 sm:min-w-[100px] flex-1 sm:flex-initial"
        >
          {t('customer.cancel')}
        </Button>
      </div>
    </section>
  );
}

function EmptyState() {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-center justify-center py-12 text-muted">
      <Users className="h-10 w-10 opacity-50 mb-3" />
      <p className="text-base font-medium text-forest">{t('customer.noCustomers')}</p>
      <p className="mt-1 text-sm text-muted">{t('customer.addFirst')}</p>
    </div>
  );
}

function LoadingState() {
  const { t } = useLanguage();
  return (
    <p role="status" className="flex min-h-28 items-center justify-center text-sm text-muted">
      {t('customer.loading')}
    </p>
  );
}

function ErrorState({ retry }: { retry: () => void }) {
  const { t } = useLanguage();
  return (
    <div className="flex min-h-28 items-center justify-center">
      <PanelError panel={t('nav.customers')} retry={retry} />
    </div>
  );
}

function NoResultsState() {
  const { t } = useLanguage();
  return (
    <p role="status" className="min-h-28 py-4 text-center text-sm text-muted">
      {t('customer.noMatches')}
    </p>
  );
}

function MutationWarning({
  message,
  onRefresh,
  onAcknowledge,
  disabled,
}: {
  message: TranslationKey;
  onRefresh: () => void;
  onAcknowledge: () => void;
  disabled: boolean;
}) {
  const { t } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      className="space-y-3 rounded-lg border border-forest/20 bg-beige-light p-4 text-sm text-forest focus-visible:outline-2 focus-visible:outline-forest"
      role="group"
      aria-labelledby="customer-mutation-warning"
    >
      <p id="customer-mutation-warning">{t(message)}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={disabled} onClick={onRefresh}>
          {t('customer.refreshList')}
        </Button>
        <Button type="button" variant="outline" onClick={onAcknowledge}>
          {t('customer.acknowledge')}
        </Button>
      </div>
      <p className="text-xs text-muted">
        {t('customer.acknowledgeWarning')}
      </p>
    </div>
  );
}

function NoticeBanner({ message, error, onDismiss }: {
  message: TranslationKey | '';
  error: boolean;
  onDismiss?: () => void;
}) {
  const { t } = useLanguage();
  if (!message) return null;
  return (
    <div className="rounded-lg border p-3 text-sm text-forest" role={error ? 'alert' : 'status'}>
      <div className={`flex items-start gap-2 ${error ? 'border-forest/15 bg-beige-light' : 'border-forest/10 bg-white'}`}>
        <span className="shrink-0 mt-0.5 flex h-5 w-5 items-center justify-center rounded-full text-xs font-medium">
          {error ? '!' : '✓'}
        </span>
        <p className="flex-1">{message ? t(message) : ''}</p>
        {onDismiss && (
          <Button type="button" variant="ghost" size="sm" className="shrink-0 p-1" onClick={onDismiss} aria-label={t('common.dismiss')}>
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  );
}

export default function CustomersPage() {
  const { selectedBusiness, financialOperationStatus, setFinancialOperationStatus } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const { state: customerState, load: loadCustomers, refresh: refreshCustomers } = useCustomersPanel();
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerEditor, setCustomerEditor] = useState<{ mode: 'create' } | { mode: 'edit'; customerId: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [customerNameInput, setCustomerNameInput] = useState('');
  const [customerPhoneInput, setCustomerPhoneInput] = useState('');
  const [customerFormError, setCustomerFormError] = useState<TranslationKey | ''>('');
  const [customerNotice, setCustomerNotice] = useState<TranslationKey | ''>('');
  const [customerNoticeError, setCustomerNoticeError] = useState(false);
  const [mutationUncertain, setMutationUncertain] = useState(false);
  const [mutationPending, setMutationPending] = useState(false);
  const mutationLock = useRef(false);
  const addCustomerTrigger = useRef<HTMLButtonElement>(null);
  const customerActionTrigger = useRef<HTMLButtonElement | null>(null);
  const customerNameField = useRef<HTMLInputElement>(null!);
  const customers = customerState.data ?? [];

  const { filteredCustomers, customerNameCounts } = useMemo(() => {
    const query = customerSearch.trim().toLowerCase();
    const phoneQuery = /^[+\d\s().-]+$/.test(query) ? query.replace(/\D/g, '') : '';
    const customerNameCounts = new Map<string, number>();
    const filteredCustomers = customers.filter(customer => {
      const name = customer.name.trim().toLowerCase();
      customerNameCounts.set(name, (customerNameCounts.get(name) ?? 0) + 1);
      return name.includes(query) || customer.phone?.toLowerCase().includes(query)
        || (phoneQuery && customer.phone?.replace(/\D/g, '').includes(phoneQuery));
    });
    return { filteredCustomers, customerNameCounts };
  }, [customerSearch, customers]);

  const restoreCustomerActionFocus = () => {
    window.requestAnimationFrame(() => {
      if (customerActionTrigger.current?.isConnected) customerActionTrigger.current.focus();
      else addCustomerTrigger.current?.focus();
    });
  };

  useEffect(() => {
    if (customerEditor) customerNameField.current?.focus();
  }, [customerEditor]);

  useEffect(() => {
    if (mutationUncertain) {
      // Focus is handled by MutationWarning component
    }
  }, [mutationUncertain]);

  const acknowledgeUncertainMutation = () => {
    setMutationUncertain(false);
    setMutationPending(false);
    mutationLock.current = false;
    setFinancialOperationStatus('idle');
    setCustomerFormError('');
    setCustomerNotice('customer.previousNotRepeated');
    setCustomerNoticeError(false);
    setDeleteTarget(null);
    setCustomerEditor(null);
    restoreCustomerActionFocus();
  };

  const runCustomerMutation = async (
    path: string,
    init: RequestInit,
    expectedId?: string,
  ): Promise<'success' | 'definite-error' | 'uncertain'> => {
    if (mutationLock.current || financialOperationStatus !== 'idle') return 'definite-error';
    mutationLock.current = true;
    setMutationPending(true);
    setFinancialOperationStatus('pending');
    const controller = new AbortController();
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 20000);
    try {
      const result = await apiClient.requestJson(path, { ...init, signal: controller.signal });
      if (!isRecord(result) || result.ok !== true || !Object.prototype.hasOwnProperty.call(result, 'data')) {
        throw new ApiError('The server returned an invalid customer response.', 'invalid-response');
      }
      if (init.method === 'DELETE') {
        if (!isRecord(result.data) || typeof result.data.id !== 'string' || result.data.id !== expectedId) {
          throw new ApiError('The server returned an invalid customer response.', 'invalid-response');
        }
      } else if (!normalizeMutationCustomer(result.data, expectedId)) {
        throw new ApiError('The server returned an invalid customer response.', 'invalid-response');
      }
      setFinancialOperationStatus('idle');
      setCustomerNotice('customer.completedUpdating');
      setCustomerNoticeError(false);
      window.clearTimeout(timeout);
      setFinancialOperationStatus('idle');
      void refreshCustomers();
      setMutationPending(false);
      mutationLock.current = false;
      return 'success';
    } catch (error) {
      const definite = error instanceof ApiError && error.kind === 'http'
        && [400, 401, 403, 404, 409, 429].includes(error.status ?? 0);
      if (timedOut || !definite) {
        setMutationUncertain(true);
        setMutationPending(false);
        setFinancialOperationStatus('uncertain');
        setCustomerFormError('customer.mutationUncertain');
        setCustomerNotice('customer.mutationUncertain');
        setCustomerNoticeError(true);
        return 'uncertain';
      }
      setMutationPending(false);
      mutationLock.current = false;
      setFinancialOperationStatus('idle');
      setCustomerFormError('customer.saveFailed');
      setCustomerNotice('customer.saveFailed');
      setCustomerNoticeError(true);
      return 'definite-error';
    } finally {
      window.clearTimeout(timeout);
    }
  };

  const saveCustomer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = customerNameInput.trim();
    if (!name) {
      setCustomerFormError('customer.enterName');
      customerNameField.current?.focus();
      return;
    }
    if (mutationUncertain || mutationLock.current) return;

    if (customerEditor?.mode === 'edit') {
      const current = customers.find(customer => customer.id === customerEditor.customerId);
      if (!current) {
        setCustomerFormError('customer.noLongerListed');
        return;
      }
      const updates: { name?: string; phone?: string } = {};
      if (name !== current.name) updates.name = name;
      if (customerPhoneInput !== (current.phone ?? '')) updates.phone = customerPhoneInput;
      if (Object.keys(updates).length === 0) {
        setCustomerFormError('customer.noChanges');
        return;
      }
      const outcome = await runCustomerMutation(`/api/customers/${encodeURIComponent(current.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      }, current.id);
      if (outcome === 'success') {
        setCustomerEditor(null);
        setCustomerFormError('');
        restoreCustomerActionFocus();
        setCustomerNotice('customer.updated');
      }
      return;
    }

    const payload: { name: string; phone?: string } = { name };
    if (customerPhoneInput.trim()) payload.phone = customerPhoneInput.trim();
    const outcome = await runCustomerMutation('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (outcome === 'success') {
      setCustomerEditor(null);
      setCustomerFormError('');
      restoreCustomerActionFocus();
      setCustomerNotice('customer.completedRefreshed');
    }
  };

  const closeCustomerForm = (restoreFocus = true) => {
    setCustomerEditor(null);
    setCustomerFormError('');
    if (restoreFocus) restoreCustomerActionFocus();
  };

  const openCreateCustomer = () => {
    customerActionTrigger.current = addCustomerTrigger.current;
    setDeleteTarget(null);
    setCustomerFormError('');
    setCustomerNotice('');
    setCustomerNoticeError(false);
    setCustomerNameInput('');
    setCustomerPhoneInput('');
    setCustomerEditor({ mode: 'create' });
  };

  const openEditCustomer = (customer: Customer, opener: HTMLButtonElement) => {
    customerActionTrigger.current = opener;
    setDeleteTarget(null);
    setCustomerFormError('');
    setCustomerNotice('');
    setCustomerNoticeError(false);
    setCustomerNameInput(customer.name);
    setCustomerPhoneInput(customer.phone ?? '');
    setCustomerEditor({ mode: 'edit', customerId: customer.id });
  };

  const deleteCustomer = async () => {
    if (!deleteTarget || mutationUncertain || mutationLock.current) return;
    const target = deleteTarget;
    const outcome = await runCustomerMutation(`/api/customers/${encodeURIComponent(target.id)}`, { method: 'DELETE' }, target.id);
    if (outcome === 'success') {
      setDeleteTarget(null);
      setCustomerNotice('customer.deletedGeneric');
      window.requestAnimationFrame(() => addCustomerTrigger.current?.focus());
    } else if (outcome === 'definite-error') {
      setDeleteTarget(null);
      restoreCustomerActionFocus();
    }
  };

  const openDeleteConfirmation = (customer: Customer, opener: HTMLButtonElement) => {
    customerActionTrigger.current = opener;
    setCustomerEditor(null);
    setCustomerFormError('');
    setCustomerNotice('');
    setCustomerNoticeError(false);
    setDeleteTarget(customer);
  };

  const updateSearch = (value: string) => {
    setCustomerSearch(value);
  };

  const clearSearch = () => {
    updateSearch('');
  };

  const isMutating = mutationPending || mutationUncertain || financialOperationStatus !== 'idle';

  const viewLedger = (customerId: string) => {
    router.push(`/customers/${customerId}`);
  };

  return (
    <DashboardAccessBoundary>
      <div className="mx-auto w-full max-w-[1200px] min-w-0 space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
        {/* Page Header */}
        <header className="flex min-w-0 flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col items-start gap-2">
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 max-w-full shrink-0 items-center gap-2 text-sm font-medium text-forest underline underline-offset-4 hover:text-forest-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              aria-label={t('customer.backToDashboard')}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t('customer.backToDashboard')}
            </Link>
            <div className="flex min-w-0 flex-col items-start gap-1">
              <h1 className="min-w-0 break-words text-[clamp(1.5rem,4vw,2rem)] font-bold leading-tight tracking-tight text-forest">{t('customer.pageTitle')}</h1>
              <p className="text-sm leading-6 text-muted">{t('customer.manageBusiness', { business: selectedBusiness?.businessName ?? '' })}</p>
            </div>
          </div>
        </header>

        {/* Customer Overview Section */}
        <ScrollReveal className="min-w-0 rounded-[14px] border border-forest/10 bg-white shadow-card">
          <div className="flex flex-col gap-4 p-4 sm:p-5">
            {/* Section Header with Add button */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-forest">{t('customer.all')}</h2>
              <Button
                ref={addCustomerTrigger}
                type="button"
                size="sm"
                className="shrink-0 min-h-11"
                disabled={isMutating}
                onClick={openCreateCustomer}
              >
                <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
                {t('customer.add')}
              </Button>
            </div>

            {/* Search */}
            <SearchInput
              value={customerSearch}
              onChange={updateSearch}
              onClear={clearSearch}
              placeholder={t('customer.searchPlaceholder')}
              autoFocus={!customers.length && !customerEditor && !deleteTarget}
            />

            {/* Content */}
            <div className="mt-4 space-y-3">
              <NoticeBanner message={customerNotice} error={customerNoticeError} onDismiss={() => setCustomerNotice('')} />

              {mutationUncertain && (
                <MutationWarning
                  message={customerNotice || 'customer.mutationUncertain'}
                  onRefresh={() => void loadCustomers()}
                  onAcknowledge={acknowledgeUncertainMutation}
                  disabled={mutationPending}
                />
              )}

              {customerEditor && (
                <CustomerForm
                  mode={customerEditor.mode}
                  customer={customerEditor.mode === 'edit' ? customers.find(c => c.id === customerEditor.customerId) : undefined}
                  customers={customers}
                  nameInput={customerNameInput}
                  phoneInput={customerPhoneInput}
                  nameError={customerFormError}
                  onNameChange={setCustomerNameInput}
                  onPhoneChange={setCustomerPhoneInput}
                  onSubmit={saveCustomer}
                  onCancel={() => closeCustomerForm()}
                  disabled={isMutating}
                  saving={mutationPending}
                  nameFieldRef={customerNameField}
                />
              )}

              {deleteTarget && (
                <DeleteConfirmation
                  customer={deleteTarget}
                  onConfirm={deleteCustomer}
                  onCancel={() => { setDeleteTarget(null); restoreCustomerActionFocus(); }}
                  disabled={isMutating}
                  deleting={mutationPending}
                />
              )}

              {customerState.status === 'loading' && !customers.length && <LoadingState />}
              {customerState.status === 'error' && !customers.length && <ErrorState retry={loadCustomers} />}

              {customers.length > 0 && filteredCustomers.length > 0 && (
                filteredCustomers.map(customer => {
                  const duplicate = (customerNameCounts.get(customer.name.trim().toLowerCase()) ?? 0) > 1;
                  return (
                    <CustomerCard
                      key={customer.id}
                      customer={customer}
                      duplicate={duplicate}
                      onEdit={() => openEditCustomer(customer, customerActionTrigger.current!)}
                      onDelete={() => openDeleteConfirmation(customer, customerActionTrigger.current!)}
                      onViewLedger={() => viewLedger(customer.id)}
                      disabled={isMutating}
                    />
                  );
                })
              )}

              {customers.length > 0 && filteredCustomers.length === 0 && <NoResultsState />}
              {customers.length === 0 && customerState.status === 'success' && <EmptyState />}
            </div>
          </div>
        </ScrollReveal>
      </div>
    </DashboardAccessBoundary>
  );
}
