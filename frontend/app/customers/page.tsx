'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Search, X, Users, Edit, Trash2, Eye, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollReveal } from '@/components/ui/scroll-reveal';
import { PageHeader } from '@/components/layout/page-header';
import { DashboardAccessBoundary } from '@/components/auth/dashboard-access-boundary';
import { useAuth } from '@/components/auth/auth-provider';
import { apiClient, ApiError } from '@/lib/api-client';
import { formatInrAmount, readInrAmount } from '@/lib/inr';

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

function panelErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return undefined;
  if (error.kind === 'timeout' || error.kind === 'network') return error.message;
  if (error.status === 429) return 'Too many requests. Please wait before retrying.';
  if (error.status && error.status >= 500) return 'HisabNaki is temporarily unavailable. Please try again later.';
}

function useCustomersPanel() {
  const { refreshMemberships } = useAuth();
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
        setState(previous => ({ status: 'error', data: previous.data, message: panelErrorMessage(error) }));
      }
      return false;
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, []);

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

function PanelError({ panel, retry, message }: { panel: string; retry: () => void; message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 text-center text-sm text-muted py-8">
      <p role="status">Couldn't load {panel}.{message && ` ${message}`}</p>
      <Button type="button" variant="link" size="sm" onClick={retry} className="underline">
        Retry
      </Button>
    </div>
  );
}

function SearchInput({ id, value, onChange, onClear, placeholder, autoFocus = false }: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  placeholder: string;
  autoFocus?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  return (
    <div className="search-control">
      <Search className="search-control__icon h-4 w-4" aria-hidden="true" />
      <input
        ref={inputRef}
        id={id}
        type="search"
        value={value}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="form-control"
      />
      {value && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="absolute right-1 top-1/2 -translate-y-1/2 h-9 px-2"
          onClick={onClear}
          aria-label="Clear search"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}

function CustomerCard({
  customer,
  onEdit,
  onDelete,
  onViewLedger,
  disabled,
}: {
  customer: Customer;
  onEdit: (opener: HTMLButtonElement) => void;
  onDelete: (opener: HTMLButtonElement) => void;
  onViewLedger: () => void;
  disabled: boolean;
}) {
  const outstanding = formatInrAmount(customer.outstandingBalance);

  return (
    <li className="min-w-0 rounded-lg border border-forest/10 bg-white p-3.5 transition-colors hover:border-forest/25 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 break-words text-base font-semibold leading-6 text-forest">{customer.name}</p>
            <span className="ui-badge ui-badge--accent shrink-0">
              {customer.transactionCount} txn{customer.transactionCount !== 1 ? 's' : ''}
            </span>
          </div>
          <p className="mt-0.5 break-words text-sm text-muted">
            {customer.phone ? customer.phone : 'No phone number saved'}
          </p>
        </div>
        <div className="min-w-0 sm:min-w-[150px] sm:text-right">
          <p className="text-xs text-muted">Amount Due</p>
          <p className={`font-bold leading-6 text-forest [overflow-wrap:anywhere] ${outstanding.length > 14 ? 'text-[clamp(0.875rem,2.5vw,1.125rem)]' : 'text-lg'}`}>
            {outstanding}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-forest/10 pt-3">
        <Button type="button" size="sm" className="min-w-[118px] gap-1.5" disabled={disabled} onClick={onViewLedger}>
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          View Ledger
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="min-w-[88px] gap-1.5"
          disabled={disabled}
          onClick={event => onEdit(event.currentTarget)}
        >
          <Edit className="h-3.5 w-3.5" aria-hidden="true" />
          Edit
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          className="min-w-[88px] gap-1.5"
          disabled={disabled}
          onClick={event => onDelete(event.currentTarget)}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Delete
        </Button>
      </div>
    </li>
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
  nameError: string;
  onNameChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  disabled: boolean;
  saving: boolean;
  nameFieldRef: React.RefObject<HTMLInputElement>;
}) {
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
        <h3 className="font-semibold text-forest">{mode === 'create' ? 'Add customer' : 'Edit customer'}</h3>
        {mode === 'edit' && customer && (
          <p className="mt-1 text-xs text-muted">Editing {customer.name}</p>
        )}
      </div>

      <div className="space-y-1">
        <label htmlFor="customer-name-input" className="field-label">
          Customer name <span aria-hidden="true">*</span>
        </label>
        <input
          ref={nameFieldRef}
          id="customer-name-input"
          name="name"
          required
          autoComplete="off"
          value={nameInput}
          onChange={e => onNameChange(e.target.value)}
          className="form-control"
          disabled={disabled}
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="customer-phone-input" className="field-label">
          Phone number <span className="font-normal text-muted">(optional)</span>
        </label>
        <input
          id="customer-phone-input"
          name="phone"
          type="tel"
          autoComplete="off"
          value={phoneInput}
          onChange={e => onPhoneChange(e.target.value)}
          className="form-control"
          disabled={disabled}
        />
      </div>

      {nameError && <p role="alert" className="text-sm text-forest-dark">{nameError}</p>}

      <div className="flex flex-wrap gap-2 pt-1">
        <Button type="submit" disabled={disabled || saving} className="min-w-0 sm:min-w-[140px] flex-1 sm:flex-initial">
          {saving ? 'Saving…' : mode === 'create' ? 'Save customer' : 'Save changes'}
        </Button>
        <Button type="button" variant="outline" disabled={disabled} onClick={onCancel} className="min-w-0 sm:min-w-[100px] flex-1 sm:flex-initial">
          Cancel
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
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelButtonRef.current?.focus();
  }, []);

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-customer-title"
      aria-describedby="delete-customer-identity delete-customer-warning"
      className="dialog-surface space-y-4 text-forest"
      onKeyDown={e => {
        if (e.key !== 'Escape' || disabled) return;
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }}
    >
      <div>
        <h3 id="delete-customer-title" className="font-semibold text-forest">Delete this customer?</h3>
        <p id="delete-customer-identity" className="mt-1 break-words text-sm">
          {customer.name}{customer.phone ? ` · ${customer.phone}` : ''}
        </p>
        <p className="mt-2 text-sm">
          Amount Due: <strong className="font-semibold">{formatInrAmount(customer.outstandingBalance)}</strong>
        </p>
      </div>
      <p id="delete-customer-warning" className="text-sm text-muted">
        This removes the customer from the active list. Existing transaction history is retained,
        but the customer ledger may no longer be available. Check the balance before continuing.
      </p>
      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          type="button"
          variant="destructive"
          disabled={disabled || deleting}
          onClick={onConfirm}
          className="min-w-0 sm:min-w-[140px] flex-1 sm:flex-initial"
        >
          {deleting ? 'Deleting…' : 'Delete customer'}
        </Button>
        <Button
          ref={cancelButtonRef}
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={onCancel}
          className="min-w-0 sm:min-w-[100px] flex-1 sm:flex-initial"
        >
          Cancel
        </Button>
      </div>
    </section>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center text-muted">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-forest/10 text-forest">
        <Users className="h-6 w-6" aria-hidden="true" />
      </div>
      <div>
        <p className="text-base font-medium text-forest">No customers yet</p>
        <p className="mt-1 text-sm text-muted">Add your first customer to start tracking credits and payments.</p>
      </div>
      <Button type="button" size="sm" className="gap-1.5" onClick={onAdd}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add Customer
      </Button>
    </div>
  );
}

function LoadingState() {
  return (
    <p role="status" className="flex min-h-28 items-center justify-center text-sm text-muted">
      Loading customers…
    </p>
  );
}

function ErrorState({ retry }: { retry: () => void }) {
  return (
    <div className="flex min-h-28 items-center justify-center">
      <PanelError panel="customers" retry={retry} />
    </div>
  );
}

function NoResultsState({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-center text-muted">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-forest/10 text-forest">
        <Search className="h-6 w-6" aria-hidden="true" />
      </div>
      <div>
        <p className="text-base font-medium text-forest">No matching customers</p>
        <p className="mt-1 text-sm text-muted">
          No customers match {query ? `“${query}”` : 'your search'}. Try a different name or phone number.
        </p>
      </div>
      <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={onClear}>
        <X className="h-4 w-4" aria-hidden="true" />
        Clear search
      </Button>
    </div>
  );
}

function MutationWarning({
  message,
  onRefresh,
  onAcknowledge,
  disabled,
}: {
  message: string;
  onRefresh: () => void;
  onAcknowledge: () => void;
  disabled: boolean;
}) {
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
      <p id="customer-mutation-warning">{message}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={disabled} onClick={onRefresh}>
          Refresh customer list
        </Button>
        <Button type="button" variant="outline" onClick={onAcknowledge}>
          I understand; allow changes
        </Button>
      </div>
      <p className="text-xs text-muted">
        Acknowledging does not confirm whether the change completed. It only unlocks actions;
        do not repeat the original request until you have checked the customer details.
      </p>
    </div>
  );
}

function NoticeBanner({ message, error, onDismiss }: {
  message: string;
  error: boolean;
  onDismiss?: () => void;
}) {
  if (!message) return null;
  return (
    <div className="rounded-lg border p-3 text-sm text-forest" role={error ? 'alert' : 'status'}>
      <div className={`flex items-start gap-2 ${error ? 'border-forest/15 bg-beige-light' : 'border-forest/10 bg-white'}`}>
        <span className="shrink-0 mt-0.5 flex h-5 w-5 items-center justify-center rounded-full text-xs font-medium">
          {error ? '!' : '✓'}
        </span>
        <p className="flex-1">{message}</p>
        {onDismiss && (
          <Button type="button" variant="ghost" size="sm" className="shrink-0 p-1" onClick={onDismiss} aria-label="Dismiss">
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  );
}

export default function CustomersPage() {
  const { selectedBusiness, financialOperationStatus, setFinancialOperationStatus } = useAuth();
  const router = useRouter();
  const { state: customerState, load: loadCustomers, refresh: refreshCustomers } = useCustomersPanel();
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerEditor, setCustomerEditor] = useState<{ mode: 'create' } | { mode: 'edit'; customerId: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [customerNameInput, setCustomerNameInput] = useState('');
  const [customerPhoneInput, setCustomerPhoneInput] = useState('');
  const [customerFormError, setCustomerFormError] = useState('');
  const [customerNotice, setCustomerNotice] = useState('');
  const [customerNoticeError, setCustomerNoticeError] = useState(false);
  const [mutationUncertain, setMutationUncertain] = useState(false);
  const [mutationPending, setMutationPending] = useState(false);
  const mutationLock = useRef(false);
  const addCustomerTrigger = useRef<HTMLButtonElement>(null);
  const customerActionTrigger = useRef<HTMLButtonElement | null>(null);
  const customerNameField = useRef<HTMLInputElement>(null!);
  const customers = customerState.data ?? [];

  const filteredCustomers = useMemo(() => {
    const query = customerSearch.trim().toLowerCase();
    const phoneQuery = /^[+\d\s().-]+$/.test(query) ? query.replace(/\D/g, '') : '';
    return customers.filter(customer => {
      const name = customer.name.trim().toLowerCase();
      return name.includes(query) || customer.phone?.toLowerCase().includes(query)
        || (phoneQuery && customer.phone?.replace(/\D/g, '').includes(phoneQuery));
    });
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
    setCustomerNotice('The previous request was not repeated. Check the current customer details before making the same change again.');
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
      setCustomerNotice('Customer request completed. The list is updating.');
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
        const uncertainty = 'We could not confirm the result. The customer change may have completed. Do not repeat it yet; refresh the customer list and check the current details.';
        setCustomerFormError(uncertainty);
        setCustomerNotice(uncertainty);
        setCustomerNoticeError(true);
        return 'uncertain';
      }
      setMutationPending(false);
      mutationLock.current = false;
      setFinancialOperationStatus('idle');
      const message = error instanceof ApiError ? error.message : 'Could not save customer changes. Check the details and try again.';
      setCustomerFormError(message);
      setCustomerNotice(message);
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
      setCustomerFormError('Enter the customer name.');
      customerNameField.current?.focus();
      return;
    }
    if (mutationUncertain || mutationLock.current) return;

    if (customerEditor?.mode === 'edit') {
      const current = customers.find(customer => customer.id === customerEditor.customerId);
      if (!current) {
        setCustomerFormError('This customer is no longer in the list. Refresh the list and try again.');
        return;
      }
      const updates: { name?: string; phone?: string } = {};
      if (name !== current.name) updates.name = name;
      if (customerPhoneInput !== (current.phone ?? '')) updates.phone = customerPhoneInput;
      if (Object.keys(updates).length === 0) {
        setCustomerFormError('No changes to save.');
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
        setCustomerNotice('Customer details updated.');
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
      setCustomerNotice('Customer request completed. The customer list has been refreshed.');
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
      setCustomerNotice(`${target.name} was deleted.`);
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
      <div className="min-w-0 space-y-6 sm:space-y-8">
        <PageHeader
          title="Customers"
          description={`Manage customers for ${selectedBusiness?.businessName ?? 'your business'}`}
          backHref="/dashboard"
          backLabel="Back to dashboard"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <span className="ui-badge ui-badge--neutral min-h-10 gap-1.5 px-3 text-sm">
                <strong className="font-bold">{customers.length}</strong>
                <span className="text-muted">{customers.length === 1 ? 'customer' : 'customers'}</span>
              </span>
              <Link
                href="/transactions"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-control border border-forest/15 bg-white px-3 text-sm font-medium text-forest transition-colors hover:border-forest/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                View all transactions
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          }
        />

        <ScrollReveal className="surface-card">
          <div className="flex flex-col gap-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-forest">All customers</h2>
              <Button
                ref={addCustomerTrigger}
                type="button"
                size="sm"
                className="shrink-0 min-h-11"
                disabled={isMutating}
                onClick={openCreateCustomer}
              >
                <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
                Add Customer
              </Button>
            </div>

            <div className="max-w-2xl">
              <label htmlFor="customer-page-search" className="sr-only">Search customers</label>
              <SearchInput
                id="customer-page-search"
                value={customerSearch}
                onChange={updateSearch}
                onClear={clearSearch}
                placeholder="Search by name or phone number"
                autoFocus={!customers.length && !customerEditor && !deleteTarget}
              />
              <p className="mt-1.5 text-xs text-muted">Type a customer name or phone number to filter the list.</p>
            </div>

            <div className="space-y-3">
              <NoticeBanner message={customerNotice} error={customerNoticeError} onDismiss={() => setCustomerNotice('')} />

              {mutationUncertain && (
                <MutationWarning
                  message={customerNotice}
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
                <ul className="space-y-2" role="list">
                  {filteredCustomers.map(customer => (
                    <CustomerCard
                      key={customer.id}
                      customer={customer}
                      onEdit={opener => openEditCustomer(customer, opener)}
                      onDelete={opener => openDeleteConfirmation(customer, opener)}
                      onViewLedger={() => viewLedger(customer.id)}
                      disabled={isMutating}
                    />
                  ))}
                </ul>
              )}

              {customers.length > 0 && filteredCustomers.length === 0 && (
                <NoResultsState query={customerSearch.trim()} onClear={clearSearch} />
              )}
              {customers.length === 0 && customerState.status === 'success' && <EmptyState onAdd={openCreateCustomer} />}
            </div>
          </div>
        </ScrollReveal>
      </div>
    </DashboardAccessBoundary>
  );
}
