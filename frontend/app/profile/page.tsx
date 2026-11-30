'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, LogOut } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/layout/page-header';
import { useAuth } from '@/components/auth/auth-provider';
import { fetchUserProfile, type UserProfile } from '@/lib/profile-api';
import { ApiError } from '@/lib/api-client';
import { useLanguage } from '@/lib/i18n/language';

type ProfileErrorKind = 'network' | 'timeout' | 'rate' | 'server' | 'generic';

function classifyProfileError(error: unknown): ProfileErrorKind {
  if (error instanceof ApiError) {
    if (error.kind === 'network') return 'network';
    if (error.kind === 'timeout') return 'timeout';
    if (error.status === 429) return 'rate';
    if (error.status && error.status >= 500) return 'server';
  }
  return 'generic';
}

export default function ProfilePage() {
  const { logout, clearSelectedBusiness, completeAuthenticatedSession } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorKind, setErrorKind] = useState<ProfileErrorKind | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    setLoading(true);
    setErrorKind(null);

    fetchUserProfile(controller.signal)
      .then((data) => {
        if (!cancelled) setProfile(data);
      })
      .catch((error) => {
        if (cancelled || controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) {
          void completeAuthenticatedSession();
          router.replace('/login');
          return;
        }
        setProfile(null);
        setErrorKind(classifyProfileError(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [reloadKey, completeAuthenticatedSession, router]);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    await logout();
    clearSelectedBusiness();
    router.replace('/login');
  };

  const errorMessage = errorKind ? t(`profile.error.${errorKind}`) : null;

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6 sm:space-y-8">
        <PageHeader title={t('profile.title')} description={t('profile.subtitle')} />
        <Card>
          <div className="p-5 sm:p-6">
            <p role="status" className="sr-only">{t('profile.loading')}</p>
            <div aria-hidden="true" className="animate-pulse space-y-5">
              <div className="space-y-2">
                <div className="h-3.5 w-28 rounded bg-beige-dark" />
                <div className="h-11 w-full rounded-control bg-beige-light" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="h-3.5 w-20 rounded bg-beige-dark" />
                  <div className="h-11 w-full rounded-control bg-beige-light" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-20 rounded bg-beige-dark" />
                  <div className="h-11 w-full rounded-control bg-beige-light" />
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6 sm:space-y-8">
        <PageHeader title={t('profile.title')} description={t('profile.subtitle')} />
        <Card>
          <div className="p-6 text-center sm:p-8">
            <h2 className="text-lg font-semibold text-forest sm:text-xl">{t('profile.errorTitle')}</h2>
            <p role="alert" className="mx-auto mt-2 max-w-md text-sm text-muted">
              {errorMessage ?? t('profile.errorDescription')}
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button type="button" onClick={() => setReloadKey((value) => value + 1)} className="w-full sm:w-auto">
                {t('profile.retry')}
              </Button>
              <Link
                href="/login"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-control border border-forest/20 bg-white px-4 text-sm font-semibold text-forest transition-colors hover:border-forest/40 hover:bg-beige-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple focus-visible:ring-offset-2 sm:w-auto"
              >
                {t('profile.signIn')}
              </Link>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const languageOptions = [
    { value: 'en' as const, label: t('profile.english') },
    { value: 'hi' as const, label: t('profile.hindi') },
  ];

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 sm:space-y-8">
      <PageHeader title={t('profile.title')} description={t('profile.subtitle')} />

      <Card>
        <CardHeader>
          <CardTitle>{t('profile.personalInfo')}</CardTitle>
          <CardDescription>{t('profile.infoDescription')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div>
            <label htmlFor="profile-display-name" className="field-label">{t('profile.displayName')}</label>
            <input
              id="profile-display-name"
              type="text"
              value={profile.name}
              className="form-control"
              readOnly
            />
            <p className="field-hint">{t('profile.displayNameHint')}</p>
          </div>

          <div className={profile.phone ? 'grid gap-5 sm:grid-cols-2' : 'grid gap-5'}>
            <div>
              <label htmlFor="profile-email" className="field-label">{t('profile.email')}</label>
              <input
                id="profile-email"
                type="email"
                value={profile.email ?? ''}
                placeholder={profile.email ? undefined : t('profile.emailNotProvided')}
                className="form-control"
                readOnly
              />
              <p className="field-hint">{t('profile.emailCannotChange')}</p>
            </div>

            {profile.phone && (
              <div>
                <label htmlFor="profile-phone" className="field-label">{t('profile.phone')}</label>
                <input
                  id="profile-phone"
                  type="tel"
                  value={profile.phone}
                  className="form-control"
                  readOnly
                />
                <p className="field-hint">{t('profile.phoneCannotChange')}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('profile.preferences')}</CardTitle>
          <CardDescription>{t('profile.preferencesDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          <fieldset>
            <legend className="field-label">{t('profile.language')}</legend>
            <p className="field-hint -mt-1 mb-3">{t('profile.languageDesc')}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {languageOptions.map((option) => {
                const selected = language === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setLanguage(option.value)}
                    aria-pressed={selected}
                    className={[
                      'flex min-h-11 w-full items-center justify-between gap-3 rounded-control border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple focus-visible:ring-offset-2',
                      selected
                        ? 'border-purple bg-purple/15 text-forest'
                        : 'border-forest/15 bg-white text-forest hover:border-forest/35 hover:bg-beige-light',
                    ].join(' ')}
                  >
                    <span>{option.label}</span>
                    {selected && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            <p className="field-hint">{t('profile.languageSaved')}</p>
          </fieldset>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('profile.accountActions')}</CardTitle>
          <CardDescription>{t('profile.accountActionsDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">{t('profile.signOutDescription')}</p>
            <Button
              type="button"
              variant="destructive"
              onClick={handleSignOut}
              disabled={signingOut}
              className="w-full gap-2 sm:w-auto"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {signingOut ? t('profile.signingOut') : t('profile.signOut')}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
