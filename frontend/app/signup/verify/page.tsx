'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mic } from 'lucide-react';
import { ApiError } from '@/lib/api-client';
import { PENDING_SIGNUP_PHONE_KEY, VERIFIED_SIGNUP_KEY, resendSignupCode, verifySignupCode } from '@/lib/signup-api';
import { Button } from '@/components/ui/button';
import { useLanguage, type TranslationKey } from '@/lib/i18n/language';

const RESEND_COOLDOWN_MS = 60_000;
const RESEND_COOLDOWN_KEY = 'hisabnaki:signup:resend-after';

function verificationMessage(error: unknown): TranslationKey {
  if (!(error instanceof ApiError)) return 'verify.couldNotVerify';
  if (error.status === 400) return 'verify.incorrectCode';
  if (error.status === 429) return 'verify.tooManyAttempts';
  if (error.status === 503) return 'verify.unavailable';
  if ((error.status !== undefined && error.status >= 500)
    || error.kind === 'network' || error.kind === 'timeout' || error.kind === 'aborted' || error.kind === 'invalid-response') {
    return 'verify.uncertain';
  }
  return 'verify.couldNotVerify';
}

export default function SignupVerificationPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [feedback, setFeedback] = useState<TranslationKey | ''>('');
  const [isError, setIsError] = useState(false);
  const [invalidField, setInvalidField] = useState('');
  const [resendCooldownSeconds, setResendCooldownSeconds] = useState(0);
  const submitLock = useRef(false);
  const resendLock = useRef(false);

  const showFieldError = (id: string, message: TranslationKey) => {
    setInvalidField(id);
    setIsError(true);
    setFeedback(message);
    window.requestAnimationFrame(() => document.getElementById(id)?.focus());
  };

  const beginResendCooldown = () => {
    const cooldownUntil = Date.now() + RESEND_COOLDOWN_MS;
    setResendCooldownSeconds(Math.ceil(RESEND_COOLDOWN_MS / 1000));
    try { window.sessionStorage.setItem(RESEND_COOLDOWN_KEY, String(cooldownUntil)); }
    catch { /* The server rate limit remains authoritative if storage is unavailable. */ }
  };

  useEffect(() => {
    try {
      const savedPhone = window.sessionStorage.getItem(PENDING_SIGNUP_PHONE_KEY);
      if (savedPhone) setPhone(savedPhone);
    } catch { /* The phone can be entered again if session storage is unavailable. */ }

    let timer: number | undefined;
    const updateCooldown = () => {
      let until = 0;
      try { until = Number(window.sessionStorage.getItem(RESEND_COOLDOWN_KEY)) || 0; } catch { /* Cooldown remains local to this page session. */ }
      const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setResendCooldownSeconds(seconds);
      if (seconds > 0 && timer === undefined) timer = window.setInterval(updateCooldown, 1000);
      if (seconds === 0) {
        if (timer !== undefined) window.clearInterval(timer);
        timer = undefined;
        try { window.sessionStorage.removeItem(RESEND_COOLDOWN_KEY); } catch { /* The client throttle is best effort; the server remains authoritative. */ }
      }
    };
    updateCooldown();
    return () => { if (timer !== undefined) window.clearInterval(timer); };
  }, []);

  const verify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitLock.current) return;
    const normalizedPhone = phone.trim();
    const normalizedCode = code.trim();
    if (!normalizedPhone || !/^\d{6}$/.test(normalizedCode)) {
      if (!normalizedPhone) showFieldError('verify-phone', 'verify.enterSignupPhone');
      else showFieldError('verify-code', 'verify.enterCode');
      return;
    }
    submitLock.current = true;
    setSubmitting(true);
    setInvalidField('');
    setFeedback('');
    setIsError(false);
    try {
      await verifySignupCode(normalizedPhone, normalizedCode, AbortSignal.timeout(20_000));
      try {
        window.sessionStorage.removeItem(PENDING_SIGNUP_PHONE_KEY);
        window.sessionStorage.setItem(VERIFIED_SIGNUP_KEY, 'true');
        window.sessionStorage.removeItem(RESEND_COOLDOWN_KEY);
      } catch { /* Verification is complete; navigation still proceeds. */ }
      router.replace('/login');
    } catch (error) {
      setIsError(true);
      setFeedback(verificationMessage(error));
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const resend = async () => {
    if (resendLock.current || submitLock.current || resendCooldownSeconds > 0) return;
    const normalizedPhone = phone.trim();
    if (!normalizedPhone) {
      showFieldError('verify-phone', 'verify.enterPhoneFirst');
      return;
    }
    resendLock.current = true;
    setResending(true);
    setInvalidField('');
    setFeedback('');
    setIsError(false);
    try {
      await resendSignupCode(normalizedPhone, AbortSignal.timeout(20_000));
      beginResendCooldown();
      try {
        window.sessionStorage.setItem(PENDING_SIGNUP_PHONE_KEY, normalizedPhone);
      } catch { /* The server rate limit remains authoritative if storage is unavailable. */ }
      setFeedback('verify.codeSent');
    } catch (error) {
      setIsError(true);
      const uncertainDelivery = error instanceof ApiError
        && (error.kind === 'network' || error.kind === 'timeout' || error.kind === 'aborted' || error.kind === 'invalid-response'
          || (error.status !== undefined && error.status >= 500 && error.status !== 503));
      if (uncertainDelivery) beginResendCooldown();
      setFeedback(error instanceof ApiError && error.status === 429
        ? 'verify.tooManyRequests'
        : uncertainDelivery
          ? 'verify.deliveryUncertain'
          : error instanceof ApiError && error.status === 503
            ? 'verify.tryLater'
            : 'verify.requestFailed');
    } finally {
      resendLock.current = false;
      setResending(false);
    }
  };

  return (
    <main className="min-h-screen bg-beige px-5 py-10 text-forest sm:grid sm:place-items-center sm:py-12">
      <div className="mx-auto w-full max-w-md">
        <Link href="/" className="mx-auto flex min-h-11 w-fit items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest" aria-label={t('auth.home')}>
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-purple"><Mic aria-hidden="true" className="h-5 w-5" /></span>
          <span className="text-xl font-bold tracking-tight">HisabNaki</span>
        </Link>

        <section className="mt-8 rounded-xl border border-forest/10 bg-beige-light p-5 shadow-sm sm:p-8" aria-labelledby="verify-heading">
          <h1 id="verify-heading" className="text-2xl font-semibold tracking-tight">{t('verify.title')}</h1>
          <p className="mt-2 text-sm leading-6 text-muted">{t('verify.description')}</p>

          <form className="mt-6 space-y-5" aria-labelledby="verify-heading" onSubmit={verify} noValidate>
            <div>
              <label htmlFor="verify-phone" className="mb-1.5 block text-sm font-medium">{t('auth.phoneNumber')}</label>
              <input id="verify-phone" name="tel" type="tel" inputMode="tel" autoComplete="tel" required value={phone} onChange={event => setPhone(event.target.value)} aria-invalid={invalidField === 'verify-phone' || undefined} aria-describedby={invalidField === 'verify-phone' ? 'verification-error' : undefined} className="min-h-11 w-full rounded-md border border-forest/60 bg-white px-3 text-base text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest" />
            </div>
            <div>
              <label htmlFor="verify-code" className="mb-1.5 block text-sm font-medium">{t('verify.codeLabel')}</label>
              <input id="verify-code" name="one-time-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} aria-invalid={invalidField === 'verify-code' || undefined} aria-describedby={invalidField === 'verify-code' ? 'verification-error' : undefined} className="min-h-11 w-full rounded-md border border-forest/60 bg-white px-3 text-base tracking-[0.2em] text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest" />
            </div>

            {isError && feedback && <p id="verification-error" role={invalidField ? undefined : 'alert'} className="rounded-md border border-forest/15 bg-beige p-3 text-sm leading-5 text-forest">{t(feedback)}</p>}
            <p role="status" className={!isError && feedback ? 'rounded-md border border-forest/15 bg-beige p-3 text-sm leading-5 text-forest' : 'sr-only'}>{!isError && feedback ? t(feedback) : ''}</p>

            <Button type="submit" disabled={submitting} className="w-full" aria-busy={submitting}>{submitting ? t('verify.submitting') : t('verify.submit')}</Button>
          </form>

          <Button type="button" variant="outline" className="mt-3 w-full aria-disabled:pointer-events-none aria-disabled:opacity-50" aria-disabled={resending || submitting || resendCooldownSeconds > 0} aria-busy={resending} onClick={() => { void resend(); }}>
            {resending ? t('verify.requesting') : resendCooldownSeconds > 0 ? t('verify.resendIn', { seconds: resendCooldownSeconds }) : t('verify.resend')}
          </Button>
          <p className="mt-5 text-center text-sm text-muted">{t('verify.alreadyVerified')} <Link href="/login" className="font-medium text-forest underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">{t('verify.signIn')}</Link></p>
          <p className="mt-2 text-center text-sm text-muted">{t('verify.startAgain')} <Link href="/signup" className="font-medium text-forest underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">{t('verify.backToSignup')}</Link></p>
        </section>
        <Link href="/" className="mx-auto mt-5 flex min-h-11 w-fit items-center px-2 text-sm font-medium text-forest underline underline-offset-4 hover:text-forest-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">{t('auth.backToSite')}</Link>
      </div>
    </main>
  );
}
