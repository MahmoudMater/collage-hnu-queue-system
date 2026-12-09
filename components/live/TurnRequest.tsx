"use client";

import { useState } from "react";
import { describeError } from "@/lib/describe-error";
import { t } from "@/lib/strings";
import { studentPost } from "@/lib/student-client";

/**
 * For a followed team that missed its slot: ask the TA for a new turn. No
 * account. The request only waits for the TA, who accepts it (the team goes
 * back to a queue and this leaves the card) or rejects it.
 */
export function TurnRequest({ sessionId, team, state }: { sessionId: string; team: number; state: "NONE" | "PENDING" | "DECLINED" }) {
  const [busy, setBusy] = useState(false);
  /** Sent from this phone; shown until the board itself says so. */
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const T = t.turnRequest;

  if (state === "DECLINED")
    return (
      <p role="status" className="dq-notice">
        {T.declined}
      </p>
    );
  if (state === "PENDING" || sent)
    return (
      <p role="status" className="dq-notice dq-notice--ok">
        {T.pending}
      </p>
    );
  return (
    <div className="dq-notice dq-notice--info">
      <p>{T.missed}</p>
      <button
        type="button"
        disabled={busy}
        className="dq-btn dq-btn--primary mt-2"
        onClick={() => {
          setBusy(true);
          setError(null);
          studentPost(`/api/v1/discussions/sessions/${encodeURIComponent(sessionId)}/teams/${team}/turn-request`)
            .then(() => setSent(true))
            .catch((e: unknown) => setError(describeError(e)))
            .finally(() => setBusy(false));
        }}
      >
        {busy ? T.sending : T.ask}
      </button>
      {error ? (
        <p role="alert" className="mt-2">
          {error}
        </p>
      ) : null}
    </div>
  );
}
