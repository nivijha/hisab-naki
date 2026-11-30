'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/components/auth/auth-provider';
import { fetchUserProfile, type UserProfile } from '@/lib/profile-api';
import { ApiError } from '@/lib/api-client';
import { useLanguage } from '@/lib/i18n/language';
import { formatDisplayDateOnly } from '@/lib/i18n/display';

export default function ProfilePage() {
  const { logout, clearSelectedBusiness, completeAuthenticatedSession } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<'profile.unableToLoad' | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchUserProfile()
      .then((data) => {
        if (!cancelled) {
          setProfile(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err instanceof ApiError && err.status === 401) {
            completeAuthenticatedSession();
            router.push('/login');
          } else {
            setError('profile.unableToLoad');
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [completeAuthenticatedSession, router]);

  const handleLogout = async () => {
    await logout();
    clearSelectedBusiness();
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl">
              <div className="rounded-xl border border-forest/10 bg-white shadow-soft p-8 text-center">
                <div className="animate-pulse flex justify-center">
                  <div className="h-8 w-40 bg-beige-light rounded" />
                </div>
                <div className="mt-4 h-4 w-24 bg-beige-light rounded mx-auto" />
                <div className="mt-2 h-4 w-32 bg-beige-light rounded mx-auto" />
              </div>
          </div>
    );
  }

  if (!profile) {
    return (
            <div className="mx-auto max-w-2xl text-center">
              <Card className="bg-forest text-beige">
                <CardContent className="py-12">
                  <h1 className="text-2xl font-semibold">{t('profile.unableToLoad')}</h1>
                  <p className="mt-2 text-beige/80">{t('profile.tryAgain')} <a href="/login" className="underline hover:text-purple">{t('profile.signIn')}</a>.</p>
                </CardContent>
              </Card>
          </div>
    );
  }

  const formatDate = (dateString: string | null | undefined) => formatDisplayDateOnly(dateString, language, t('profile.notAvailable'));

  return (
    <div className="mx-auto max-w-2xl">
            <header className="mb-8">
              <h1 className="text-3xl font-semibold text-forest">{t('profile.title')}</h1>
              <p className="mt-1 text-muted">{t('profile.subtitle')}</p>
            </header>

            {error && (
              <div className="mb-6 rounded-md p-4 text-sm" role="alert" aria-live="polite">
                <div className="rounded-lg border border-forest/15 bg-beige-light p-3 text-sm text-forest">{t(error)}</div>
              </div>
            )}

            <Card className="mb-6">
              <CardHeader>
                <CardTitle>{t('profile.personalInfo')}</CardTitle>
                <CardDescription>{t('profile.viewDetails')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-forest mb-1">{t('profile.displayName')}</label>
                  <input
                    type="text"
                    value={profile.name}
                    className="w-full min-h-11 rounded-sm border border-forest/20 bg-beige px-3 py-2 text-sm text-forest/60 focus:outline-none"
                    readOnly
                    disabled
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-forest mb-1">{t('profile.email')}</label>
                    <input
                      type="email"
                      value={profile.email ?? ''}
                      className="w-full min-h-11 rounded-sm border border-forest/20 bg-beige px-3 py-2 text-sm text-forest/60 focus:outline-none"
                      readOnly
                      disabled
                    />
                    <p className="mt-1 text-xs text-muted">{t('profile.emailCannotChange')}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-forest mb-1">{t('profile.phone')}</label>
                    <input
                      type="tel"
                      value={profile.phone ?? ''}
                      className="w-full min-h-11 rounded-sm border border-forest/20 bg-beige px-3 py-2 text-sm text-forest/60 focus:outline-none"
                      readOnly
                      disabled
                    />
                    <p className="mt-1 text-xs text-muted">{t('profile.phoneCannotChange')}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="mb-6 border-forest/20">
              <CardHeader>
                <CardTitle className="text-forest-dark">{t('profile.dangerZone')}</CardTitle>
                <CardDescription className="text-muted">{t('profile.irreversible')}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  variant="destructive"
                  onClick={handleLogout}
                  className="w-full sm:w-auto"
                >
                  {t('profile.signOut')}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('profile.accountInfo')}</CardTitle>
                <CardDescription>{t('profile.readOnly')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <dl className="grid gap-2 sm:grid-cols-2">
                  <dt className="text-muted">{t('profile.userId')}</dt>
                  <dd className="font-mono text-forest/80 break-all">{profile.id}</dd>
                  <dt className="text-muted">{t('profile.memberSince')}</dt>
                  <dd className="text-forest/80">{formatDate(profile.createdAt ?? profile.phoneVerifiedAt)}</dd>
                  <dt className="text-muted">{t('profile.phoneVerified')}</dt>
                  <dd className="text-forest/80">
                    {profile.phoneVerifiedAt
                      ? formatDate(profile.phoneVerifiedAt)
                      : t('profile.notVerified')}
                  </dd>
                </dl>
              </CardContent>
            </Card>
        </div>
  );
}