"use client";

import { useActionState, useCallback, useState } from 'react';
import {
  cancelOwnerMfaEnrollment,
  ownerVerifyMfa,
  startOwnerMfaEnrollment,
  type OwnerFormState,
  type OwnerMfaEnrollmentState,
} from '@/app/owner/actions.ts';

const INITIAL_MFA_STATE: OwnerFormState = { status: 'idle', message: '' };
const INITIAL_ENROLLMENT_STATE: OwnerMfaEnrollmentState = {
  status: 'idle',
  qrDataUrl: '',
  factorId: '',
  message: '',
};

function VerificationForm({ csrf, next }: { csrf: string; next: string }) {
  const [state, formAction, pending] = useActionState(ownerVerifyMfa, INITIAL_MFA_STATE);
  const activeState = pending ? INITIAL_MFA_STATE : state;

  return (
    <form action={formAction} aria-busy={pending} className="mt-6 space-y-5">
      <input type="hidden" name="csrf" value={csrf} />
      <input type="hidden" name="next" value={next} />

      <label className="block text-sm font-semibold text-primary" htmlFor="mfa-code">
        Authenticator code
        <input
          id="mfa-code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          minLength={6}
          required
          disabled={pending}
          className="mt-2 w-full rounded-xl border border-border bg-white px-4 py-3 text-base tracking-[0.3em] text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary disabled:opacity-60"
        />
      </label>

      {activeState.message ? (
        <p
          role={activeState.status === 'error' ? 'alert' : 'status'}
          className={`rounded-xl px-4 py-3 text-sm ${
            activeState.status === 'error'
              ? 'bg-error-light text-error'
              : 'bg-success-light text-success'
          }`}
        >
          {activeState.message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-secondary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? 'Verifying…' : 'Verify and continue'}
      </button>
    </form>
  );
}

export function OwnerMfaExperience({
  purpose,
  csrf,
  next,
}: {
  purpose: 'challenge' | 'enroll';
  csrf: string;
  next: string;
}) {
  const [qrFailed, setQrFailed] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const enrollWithReset = useCallback(
    async (state: OwnerMfaEnrollmentState, formData: FormData): Promise<OwnerMfaEnrollmentState> => {
      setQrFailed(false);
      setCancelled(false);
      return startOwnerMfaEnrollment(state, formData);
    },
    [],
  );
  const cancelWithReset = useCallback(async (formData: FormData): Promise<void> => {
    setQrFailed(false);
    setCancelled(true);
    return cancelOwnerMfaEnrollment(formData);
  }, []);
  const [enrollment, enrollAction, enrolling] = useActionState(
    enrollWithReset,
    INITIAL_ENROLLMENT_STATE,
  );
  const activeEnrollment = enrolling ? INITIAL_ENROLLMENT_STATE : enrollment;
  const visibleEnrollment = cancelled ? INITIAL_ENROLLMENT_STATE : activeEnrollment;

  if (purpose === 'challenge') {
    return (
      <div>
        <p className="mt-4 text-sm leading-6 text-text-secondary">
          Enter the current six-digit code from your authenticator app. Owner access requires a
          verified multi-factor session before any request can be viewed or changed.
        </p>
        <VerificationForm csrf={csrf} next={next} />
      </div>
    );
  }

  const showQr =
    visibleEnrollment.status === 'qr' &&
    Boolean(visibleEnrollment.qrDataUrl) &&
    Boolean(visibleEnrollment.factorId);

  return (
    <div>
      <p className="mt-4 text-sm leading-6 text-text-secondary">
        No verified authenticator was found. Generate a one-time QR code, scan it with your
        authenticator app, then confirm with a six-digit code. The secret is never displayed in logs,
        reports or emails.
      </p>

      <form action={enrollAction} aria-busy={enrolling} className="mt-6">
        <input type="hidden" name="csrf" value={csrf} />
        <input type="hidden" name="next" value={next} />
        <button
          type="submit"
          disabled={enrolling}
          className="rounded-full bg-secondary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {enrolling ? 'Preparing QR code…' : 'Generate authenticator QR code'}
        </button>
      </form>

      {visibleEnrollment.message ? (
        <p
          role={visibleEnrollment.status === 'error' ? 'alert' : 'status'}
          className={`mt-5 rounded-xl px-4 py-3 text-sm ${
            visibleEnrollment.status === 'error'
              ? 'bg-error-light text-error'
              : 'bg-success-light text-success'
          }`}
        >
          {visibleEnrollment.message}
        </p>
      ) : null}

      {showQr ? (
        <div className="mt-6 rounded-2xl border border-border bg-white p-5">
          <div className="mx-auto flex w-fit items-center justify-center rounded-xl bg-white p-4 sm:p-5">
            {qrFailed ? (
              <p role="status" className="max-w-[220px] text-center text-sm text-text-secondary">
                The QR code could not be displayed. Generate a new one and try again.
              </p>
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={visibleEnrollment.qrDataUrl}
                  alt="Scan this QR code with your authenticator app"
                  width={220}
                  height={220}
                  decoding="async"
                  onError={() => setQrFailed(true)}
                  className="block h-auto w-[220px] max-w-full rounded-sm bg-white sm:w-[240px]"
                  style={{ imageRendering: 'pixelated' }}
                />
              </>
            )}
          </div>
          <VerificationForm csrf={csrf} next={next} />
          <form action={cancelWithReset} className="mt-4">
            <input type="hidden" name="csrf" value={csrf} />
            <input type="hidden" name="next" value={next} />
            <button
              type="submit"
              className="text-sm font-semibold text-text-secondary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            >
              Cancel and clear this QR code
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
