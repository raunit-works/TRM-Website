"use client";

import { useActionState } from 'react';
import { ownerSignIn, type OwnerFormState } from '@/app/owner/actions.ts';

const initialState: OwnerFormState = { status: 'idle', message: '' };

export function OwnerLoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(ownerSignIn, initialState);

  return (
    <form action={formAction} className="mt-8 space-y-5">
      <input type="hidden" name="next" value={next} />

      <label className="block text-sm font-semibold text-primary" htmlFor="owner-email">
        Owner email
        <input
          id="owner-email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue="talkreachmedia@gmail.com"
          required
          className="mt-2 w-full rounded-xl border border-border bg-white px-4 py-3 text-base text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
        />
      </label>

      <label className="block text-sm font-semibold text-primary" htmlFor="owner-password">
        Password
        <input
          id="owner-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={200}
          className="mt-2 w-full rounded-xl border border-border bg-white px-4 py-3 text-base text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
        />
      </label>

      {state.message ? (
        <p
          role={state.status === 'error' ? 'alert' : 'status'}
          className={`rounded-xl px-4 py-3 text-sm ${
            state.status === 'error'
              ? 'bg-error-light text-error'
              : 'bg-success-light text-success'
          }`}
        >
          {state.message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-secondary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? 'Verifying…' : 'Continue to MFA'}
      </button>
    </form>
  );
}
