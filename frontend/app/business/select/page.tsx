'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mic, Plus } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api-client';
import { createFirstBusiness, createIdempotencyKey, FIRST_BUSINESS_OPERATION_PREFIX, currentSessionSubject } from '@/lib/signup-api';
import { useLanguage, type TranslationKey } from '@/lib/i18n/language';

type PendingBusinessOperation = { name: string; key: string };

function parsePendingOperation(value: string | null): PendingBusinessOperation | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (parsed && typeof parsed === 'object' && 'name' in parsed && 'key' in parsed
      && typeof parsed.name === 'string' && parsed.name.trim()
      && typeof parsed.key === 'string' && parsed.key.length >= 8) return { name: parsed.name, key: parsed.key };
  } catch { /* Invalid local retry metadata is ignored; the server remains authoritative. */ }
  return null;
}

function businessSetupError(error: unknown): TranslationKey {
  if (!(error instanceof ApiError)) return 'business.setupError';
  if (error.status === 400) return 'business.invalidShopName';
  if (error.status === 401) return 'business.signInExpired';
  if (error.status === 403) return 'business.verifyPhone';
  if (error.status === 409) return 'business.setupConflict';
  if (error.status === 429) return 'business.tooManySetupAttempts';
  if (error.kind === 'network' || error.kind === 'timeout' || error.kind === 'aborted' || error.kind === 'session-changed' || error.kind === 'invalid-response' || (error.status !== undefined && error.status >= 500)) {
    return 'business.setupUncertain';
  }
  return 'business.setupError';
}

function roleLabel(role: string, t: (key: TranslationKey) => string) {
  const normalized = role.toUpperCase();
  if (normalized === 'OWNER') return t('business.ownerRole');
  if (normalized === 'ADMIN') return t('business.adminRole');
  if (normalized === 'MEMBER') return t('business.memberRole');
  return role;
}

export default function BusinessSelectionPage() {
  const {
    status,
    memberships,
    membershipsStatus,
    membershipsError,
    businessAccessError,
    refreshMemberships,
    selectedBusiness,
    selectBusiness,
    logout,
    financialOperationStatus,
    user,
    getToken,
  } = useAuth();
  const router = useRouter();
  const { t } = useLanguage();
  const [selectionError, setSelectionError] = useState<TranslationKey | ''>('');
  const [logoutError, setLogoutError] = useState<TranslationKey | ''>('');
  const [businessName, setBusinessName] = useState('');
  const [businessFeedback, setBusinessFeedback] = useState<TranslationKey | ''>('');
  const [businessFeedbackIsError, setBusinessFeedbackIsError] = useState(false);
  const [invalidBusinessName, setInvalidBusinessName] = useState(false);
  const [creatingBusiness, setCreatingBusiness] = useState(false);
  const [pendingOperation, setPendingOperation] = useState<PendingBusinessOperation | null>(null);
  const [createdBusinessName, setCreatedBusinessName] = useState('');
  const creationLock = useRef(false);
  const refreshListPending = useRef(false);
  const sessionSubject = currentSessionSubject(getToken());
  const operationStorageKey = sessionSubject ? `${FIRST_BUSINESS_OPERATION_PREFIX}${encodeURIComponent(sessionSubject)}` : null;

  useEffect(() => {
    if (status !== 'authenticated' || !operationStorageKey) return;
    try {
      const operation = parsePendingOperation(window.sessionStorage.getItem(operationStorageKey));
      if (operation) {
        setPendingOperation(operation);
        setBusinessName(operation.name);
        setBusinessFeedback('business.previousSetup');
        setBusinessFeedbackIsError(false);
      }
    } catch { /* The in-memory operation still protects retries during this page session. */ }
  }, [operationStorageKey, status]);

  const signOut = async () => {
    setLogoutError('');
    const ok = await logout();
    if (ok) router.replace('/login');
    else setLogoutError('business.signOutBlocked');
  };

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/login');
      return;
    }
    if (status === 'authenticated' && membershipsStatus === 'idle') {
      void refreshMemberships().catch(() => undefined);
    }
  }, [membershipsStatus, refreshMemberships, router, status]);

  const chooseBusiness = (businessId: string) => {
    setSelectionError('');
    if (!selectBusiness(businessId)) {
      setSelectionError(financialOperationStatus === 'uncertain'
        ? 'business.changeUncertain'
        : financialOperationStatus === 'pending'
          ? 'business.changePending'
          : 'business.noLongerAvailable');
      return;
    }
    router.replace('/dashboard');
  };

  const createBusiness = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (creationLock.current) return;
    const normalizedName = businessName.trim();
    if (normalizedName.length < 2 || normalizedName.length > 120) {
      setInvalidBusinessName(true);
      window.requestAnimationFrame(() => document.getElementById('first-business-name')?.focus());
      setBusinessFeedback('business.shopNameRange');
      setBusinessFeedbackIsError(true);
      return;
    }
    setInvalidBusinessName(false);
    if (pendingOperation && pendingOperation.name !== normalizedName) {
      setBusinessFeedback('business.previousSetupRetry');
      setBusinessFeedbackIsError(true);
      return;
    }

    const operation = pendingOperation ?? { name: normalizedName, key: createIdempotencyKey() };
    if (operationStorageKey && !pendingOperation) {
      try { window.sessionStorage.setItem(operationStorageKey, JSON.stringify(operation)); }
      catch {
        setBusinessFeedback('business.storageError');
        setBusinessFeedbackIsError(true);
        return;
      }
    }

    setPendingOperation(operation);
    creationLock.current = true;
    setCreatingBusiness(true);
    setBusinessFeedback('business.settingUpShop');
    setBusinessFeedbackIsError(false);
    try {
      const result = await createFirstBusiness(normalizedName, operation.key, AbortSignal.timeout(20_000));
      setCreatedBusinessName(result.business.name);
      if (operationStorageKey) {
        try { window.sessionStorage.removeItem(operationStorageKey); } catch { /* The server response confirms creation; memberships will reconcile it. */ }
      }
      setPendingOperation(null);
      setBusinessFeedback('business.createdLedger');
      setBusinessFeedbackIsError(false);
      await refreshMemberships(true);
      const ok = selectBusiness(result.business.id);
      if (ok) {
        router.replace('/dashboard');
      } else {
        setBusinessFeedback('business.createdButNotSelected');
        setBusinessFeedbackIsError(true);
      }
    } catch (error) {
      setBusinessFeedback(businessSetupError(error));
      setBusinessFeedbackIsError(true);
      if (error instanceof ApiError && error.status === 409) {
        try { await refreshMemberships(true); } catch { /* The selection panel exposes its own retry state. */ }
      }
    } finally {
      creationLock.current = false;
      setCreatingBusiness(false);
    }
  };

  const refreshBusinessList = () => {
    if (refreshListPending.current) return;
    refreshListPending.current = true;
    void refreshMemberships(true).then(refreshed => {
      if (!refreshed) return;
      setBusinessFeedback('business.listRefreshed');
      setBusinessFeedbackIsError(false);
    }).catch(() => undefined).finally(() => { refreshListPending.current = false; });
  };

  const hasBusinesses = memberships.length > 0;
  const isLoading = status === 'loading' || membershipsStatus === 'loading' || membershipsStatus === 'idle';
  const isError = membershipsStatus === 'error';

  return (
    <main className="min-h-screen bg-beige px-5 py-8 text-forest sm:grid sm:place-items-center sm:py-12">
      <div className="mx-auto w-full max-w-2xl">
        <Link href="/" className="mx-auto flex min-h-11 w-fit items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest" aria-label={t('business.home')}>
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-purple"><Mic aria-hidden="true" className="h-5 w-5" /></span>
          <span className="text-xl font-bold tracking-tight">HisabNaki</span>
        </Link>

        <section className="mt-7 rounded-xl border border-forest/10 bg-beige-light p-5 shadow-sm sm:mt-8 sm:p-8" aria-labelledby="business-selection-heading">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 id="business-selection-heading" className="text-2xl font-semibold tracking-tight">{t('business.selectionTitle')}</h1>
              <p className="mt-2 text-sm text-muted">{t('business.selectionSubtitle')}</p>
            </div>
            <Button type="button" variant="outline" onClick={signOut}>{t('business.logOut')}</Button>
          </div>

          {selectionError && <p role="alert" className="mt-5 rounded-md border border-forest/15 bg-beige p-3 text-sm">{t(selectionError)}</p>}
          {logoutError && <p role="alert" className="mt-5 rounded-md border border-forest/15 bg-beige p-3 text-sm">{t(logoutError)}</p>}
          {businessAccessError && <p role="alert" className="mt-5 rounded-md border border-forest/15 bg-beige p-3 text-sm">{t('business.accessDenied')}</p>}

          {isLoading ? (
            <p role="status" className="mt-6 rounded-lg border border-forest/10 bg-beige p-4 text-sm text-forest">{t('business.loading')}</p>
          ) : isError ? (
            <div className="mt-6 rounded-lg border border-forest/10 bg-beige p-4" role="group" aria-label={t('business.membershipLoadError')}>
              {createdBusinessName && <p role="status" className="mb-3 text-sm text-forest">{t('business.refreshCreated', { name: createdBusinessName })}</p>}
              <p role="alert" className="text-sm text-forest">{t('business.loadingError')}</p>
              <Button type="button" className="mt-4" onClick={() => { void refreshMemberships().catch(() => undefined); }}>{t('business.retry')}</Button>
            </div>
          ) : !hasBusinesses ? (
            <div className="mt-6 rounded-lg border border-forest/10 bg-beige p-4 sm:p-5">
              <h2 id="first-shop-heading" className="text-lg font-semibold">{t('business.setUpFirst')}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{t('business.createShopDetail')}</p>
              {businessFeedback && <p id="business-setup-feedback" className="mt-4 rounded-md border border-forest/15 bg-beige-light p-3 text-sm leading-5 text-forest" role={invalidBusinessName ? undefined : businessFeedbackIsError ? 'alert' : 'status'}>{t(businessFeedback, { name: createdBusinessName })}</p>}
              {createdBusinessName ? (
                <Button type="button" variant="outline" className="mt-4 w-full sm:w-auto" onClick={refreshBusinessList}>{t('business.refreshList')}</Button>
              ) : (
                <>
                  <form className="mt-4 space-y-4" aria-labelledby="first-shop-heading" onSubmit={createBusiness} noValidate>
                    <div>
                      <label htmlFor="first-business-name" className="mb-1.5 block text-sm font-medium">{t('business.shopNameLabel')}</label>
                      <input id="first-business-name" name="businessName" autoComplete="organization" required maxLength={120} value={businessName} onChange={event => setBusinessName(event.target.value)} disabled={Boolean(pendingOperation) || creatingBusiness} className="min-h-11 w-full rounded-md border border-forest/60 bg-white px-3 text-base text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:opacity-70" aria-invalid={invalidBusinessName || undefined} aria-describedby={invalidBusinessName ? 'business-name-help business-setup-feedback' : 'business-name-help'} />
                      <p id="business-name-help" className="mt-1 text-xs leading-5 text-muted">{t('business.nameHelp')}</p>
                    </div>
                    <Button type="submit" className="w-full sm:w-auto" disabled={creatingBusiness} aria-busy={creatingBusiness}>
                      {creatingBusiness ? t('business.settingUpShop') : pendingOperation ? t('business.retrySetup') : t('business.createShop')}
                    </Button>
                  </form>
                  {businessFeedbackIsError && <Button type="button" variant="outline" className="mt-3 w-full sm:w-auto" onClick={refreshBusinessList}>{t('business.refreshList')}</Button>}
                </>
              )}
            </div>
          ) : (
            <>
              <ul className="mt-6 space-y-3" aria-label={t('business.memberships')}>
                {memberships.map(membership => {
                  const isSelected = selectedBusiness?.businessId === membership.businessId;
                  return (
                    <li key={membership.membershipId} className="flex flex-col gap-4 rounded-lg border border-forest/15 bg-beige p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                      <div className="min-w-0">
                        <h2 className="break-words text-base font-semibold text-forest">{membership.businessName}</h2>
                        <p className="mt-1 text-sm text-muted">{t('business.roleLabel', { role: roleLabel(membership.role, t) })}</p>
                        {isSelected && <p className="mt-1 text-xs font-medium text-forest">{t('business.currentlySelected')}</p>}
                      </div>
                      <Button type="button" className="w-full shrink-0 sm:w-auto" onClick={() => chooseBusiness(membership.businessId)}>
                        {isSelected ? t('business.openThis') : t('business.select')}
                      </Button>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-6 flex group w-full items-center justify-center gap-3 rounded-lg border border-forest/20 bg-beige-light p-4 text-left text-sm text-muted">
                <span className="flex h-10 w-10 items-center justify-center rounded-md bg-forest/10 text-forest/50 shrink-0">
                  <Plus className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="text-left">
                  <h3 className="font-semibold text-forest">{t('business.addAnother')}</h3>
                  <p className="mt-1 text-sm text-muted">{t('business.multiBusinessInfo')}</p>
                </div>
              </div>
            </>
          )}
        </section>

        <Link href="/" className="mx-auto mt-5 flex min-h-11 w-fit items-center px-2 text-sm font-medium text-forest underline underline-offset-4 hover:text-forest-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">{t('business.backToSite')}</Link>
      </div>
    </main>
  );
}
