"use client";

import { useActionState, useState } from 'react';
import {
  ownerAddPrivateNote,
  ownerApproveConsultation,
  ownerDeclineConsultation,
  ownerProposeAlternative,
  type OwnerFormState,
} from '@/app/owner/actions.ts';
import type { ConsultationBusinessStatus } from '@/types/consultation.ts';

const initialState: OwnerFormState = { status: 'idle', message: '' };

function ActionMessage({ state }: { state: OwnerFormState }) {
  if (!state.message) return null;
  return (
    <p
      role={state.status === 'error' ? 'alert' : 'status'}
      className={`mt-3 rounded-xl px-4 py-3 text-sm ${
        state.status === 'error'
          ? 'bg-error-light text-error'
          : 'bg-success-light text-success'
      }`}
    >
      {state.message}
    </p>
  );
}

function ConfirmationField({
  id,
  checked,
  onChange,
  label,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="mt-4 flex items-start gap-3 text-sm text-text-secondary" htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 h-4 w-4 rounded border-border accent-secondary"
      />
      <span>{label}</span>
    </label>
  );
}

export function ConsultationActions({
  reference,
  status,
  csrf,
}: {
  reference: string;
  status: ConsultationBusinessStatus;
  csrf: string;
}) {
  const [approveState, approveAction, approving] = useActionState(
    ownerApproveConsultation,
    initialState,
  );
  const [declineState, declineAction, declining] = useActionState(
    ownerDeclineConsultation,
    initialState,
  );
  const [alternativeState, alternativeAction, proposing] = useActionState(
    ownerProposeAlternative,
    initialState,
  );
  const [noteState, noteAction, savingNote] = useActionState(
    ownerAddPrivateNote,
    initialState,
  );
  const [confirmation, setConfirmation] = useState({
    approve: false,
    decline: false,
    alternative: false,
  });

  const canApprove = status === 'pending_approval';
  const canPropose = status === 'pending_approval' || status === 'approval_processing';
  const canDecline = ['pending_approval', 'approval_processing', 'reschedule_proposed'].includes(status);

  return (
    <div className="space-y-6">
      {canApprove || canPropose || canDecline ? (
        <section className="rounded-panel border border-border bg-white p-6 shadow-card">
          <h2 className="font-display text-xl font-semibold text-primary">Owner decision</h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            Consequential changes require an explicit confirmation for each action. Approval records
            owner intent only; final confirmation remains separate from this workspace.
          </p>

          {canApprove ? (
            <form action={approveAction} className="mt-6 rounded-2xl bg-brand-sage p-5">
              <input type="hidden" name="csrf" value={csrf} />
              <input type="hidden" name="reference" value={reference} />
              <label className="block text-sm font-semibold text-primary" htmlFor="approve-note">
                Optional decision note
                <textarea
                  id="approve-note"
                  name="note"
                  rows={2}
                  maxLength={2000}
                  className="mt-2 w-full rounded-xl border border-border bg-white px-4 py-3 text-sm font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                />
              </label>
              <ConfirmationField
                id="confirm-approve"
                checked={confirmation.approve}
                onChange={(checked) => setConfirmation((current) => ({ ...current, approve: checked }))}
                label="I confirm that the requested time has been checked against owner availability and calendar free/busy status."
              />
              <button
                type="submit"
                disabled={approving || !confirmation.approve}
                className="mt-4 rounded-full bg-success px-6 py-3 text-sm font-semibold text-white hover:bg-success/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {approving ? 'Recording approval…' : 'Approve requested time'}
              </button>
              <ActionMessage state={approveState} />
            </form>
          ) : null}

          {canPropose ? (
            <form action={alternativeAction} className="mt-5 rounded-2xl border border-border p-5">
              <input type="hidden" name="csrf" value={csrf} />
              <input type="hidden" name="reference" value={reference} />
              <div className="grid gap-4 md:grid-cols-2">
                <label className="block text-sm font-semibold text-primary" htmlFor="alternative-date">
                  Alternative date, Asia/Kolkata
                  <input
                    id="alternative-date"
                    name="proposedDate"
                    type="date"
                    required
                    className="mt-2 w-full rounded-xl border border-border bg-white px-4 py-3 text-sm font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                  />
                </label>
                <label className="block text-sm font-semibold text-primary" htmlFor="alternative-time">
                  Alternative time, Asia/Kolkata
                  <input
                    id="alternative-time"
                    name="proposedTime"
                    type="time"
                    step={1800}
                    required
                    className="mt-2 w-full rounded-xl border border-border bg-white px-4 py-3 text-sm font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                  />
                </label>
              </div>
              <label className="mt-4 block text-sm font-semibold text-primary" htmlFor="alternative-note">
                Reason for alternative time
                <textarea
                  id="alternative-note"
                  name="note"
                  rows={2}
                  maxLength={2000}
                  className="mt-2 w-full rounded-xl border border-border bg-white px-4 py-3 text-sm font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                />
              </label>
              <ConfirmationField
                id="confirm-alternative"
                checked={confirmation.alternative}
                onChange={(checked) => setConfirmation((current) => ({ ...current, alternative: checked }))}
                label="I confirm that this alternative time is within approved owner availability and does not conflict with existing reservations."
              />
              <button
                type="submit"
                disabled={proposing || !confirmation.alternative}
                className="mt-4 rounded-full bg-secondary px-6 py-3 text-sm font-semibold text-white hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {proposing ? 'Recording proposal…' : 'Propose alternative time'}
              </button>
              <ActionMessage state={alternativeState} />
            </form>
          ) : null}

          {canDecline ? (
            <form action={declineAction} className="mt-5 rounded-2xl border border-error/25 bg-error-light p-5">
              <input type="hidden" name="csrf" value={csrf} />
              <input type="hidden" name="reference" value={reference} />
              <label className="block text-sm font-semibold text-primary" htmlFor="decline-note">
                Optional decline note
                <textarea
                  id="decline-note"
                  name="note"
                  rows={2}
                  maxLength={2000}
                  className="mt-2 w-full rounded-xl border border-border bg-white px-4 py-3 text-sm font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                />
              </label>
              <ConfirmationField
                id="confirm-decline"
                checked={confirmation.decline}
                onChange={(checked) => setConfirmation((current) => ({ ...current, decline: checked }))}
                label="I confirm that this consultation request should be declined."
              />
              <button
                type="submit"
                disabled={declining || !confirmation.decline}
                className="mt-4 rounded-full bg-error px-6 py-3 text-sm font-semibold text-white hover:bg-error/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {declining ? 'Recording decline…' : 'Decline request'}
              </button>
              <ActionMessage state={declineState} />
            </form>
          ) : null}
        </section>
      ) : (
        <section className="rounded-panel border border-border bg-white p-6 shadow-card">
          <h2 className="font-display text-xl font-semibold text-primary">Decision recorded</h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            This request is in a final or externally processing state. No further owner decision is
            available from this workspace.
          </p>
        </section>
      )}

      <section className="rounded-panel border border-border bg-white p-6 shadow-card">
        <h2 className="font-display text-xl font-semibold text-primary">Private owner note</h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          Notes are visible only to the authenticated owner through row-level security and are never
          included in client-facing messages.
        </p>
        <form action={noteAction} className="mt-5">
          <input type="hidden" name="csrf" value={csrf} />
          <input type="hidden" name="reference" value={reference} />
          <label className="block text-sm font-semibold text-primary" htmlFor="private-note">
            Note
            <textarea
              id="private-note"
              name="note"
              rows={3}
              required
              maxLength={2000}
              className="mt-2 w-full rounded-xl border border-border bg-white px-4 py-3 text-sm font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            />
          </label>
          <button
            type="submit"
            disabled={savingNote}
            className="mt-4 rounded-full bg-secondary px-6 py-3 text-sm font-semibold text-white hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {savingNote ? 'Saving note…' : 'Save private note'}
          </button>
          <ActionMessage state={noteState} />
        </form>
      </section>
    </div>
  );
}
