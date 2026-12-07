"use client";

import type { Assessment } from "@/policy/types";
import { describeOperation } from "@/components/format";
import { GapCard, type GapView } from "@/components/GapCard";
import { Notes } from "@/components/Notes";
import type { Operation } from "@/domain/plan/plan";
import type { Schedule, Shift } from "@/types/schedule";

export type PlanEntry = {
  key: string;
  operation: Operation;
  assessment: Assessment | null;
  onUndo: () => void;
};

export function PlanPanel({
  schedule,
  entries,
  gaps,
  notice,
  errors,
  approving,
  removed,
  reloading,
  signedOut,
  onReload,
  onChoose,
  onDelete,
  onDiscardAll,
  onApprove,
}: {
  schedule: Schedule;
  entries: PlanEntry[];
  gaps: GapView[];
  notice: string | null;
  // Why the server refused the plan; nothing was saved.
  errors: string[];
  approving: boolean;
  // Actions a reload took out of the plan, each with the reason.
  removed: string[];
  reloading: boolean;
  signedOut: boolean;
  // Fetches the saved schedule again without losing the plan.
  onReload: () => void;
  onChoose: (shift: Shift, staffId: number | null) => void;
  onDelete: (shift: Shift) => void;
  onDiscardAll: () => void;
  onApprove: () => void;
}) {
  const uncovered = gaps.filter((g) => g.chosenId === null).length;

  return (
    <aside className="plan" aria-label="Plan">
      <header className="plan-head">
        <h2>Plan</h2>
        {entries.length > 0 && (
          <button type="button" className="link-btn" onClick={onDiscardAll}>
            Discard all
          </button>
        )}
      </header>

      <div className="plan-scroll">
        {entries.length === 0 && gaps.length === 0 ? (
          <div className="empty">
            {schedule.shifts.length === 0 ? (
              <>
                <p>No shifts are scheduled for these dates.</p>
                <p>
                  Use the arrows to change dates, or select a cell to add one.
                </p>
              </>
            ) : (
              <>
                <p>Nothing in the plan yet.</p>
                <p>
                  Select any cell to mark leave, unassign a shift, or assign
                  one. Gaps and suggested cover will appear here.
                </p>
              </>
            )}
          </div>
        ) : (
          <>
            {entries.length > 0 && (
              <section aria-labelledby="actions-title">
                <h3 id="actions-title" className="section-title">
                  Actions ({entries.length})
                </h3>
                <ol className="changes">
                  {entries.map((entry, i) => {
                    const { title, detail } = describeOperation(
                      schedule,
                      entry.operation,
                    );
                    return (
                      <li key={entry.key}>
                        <span className="rank" aria-hidden>
                          {i + 1}
                        </span>
                        <div className="change-body">
                          <strong>{title}</strong>
                          <p>{detail}</p>
                          {entry.assessment && (
                            <Notes assessment={entry.assessment} />
                          )}
                        </div>
                        <button
                          type="button"
                          className="link-btn"
                          onClick={entry.onUndo}
                        >
                          Undo
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}

            <section aria-labelledby="gaps-title">
              <h3 id="gaps-title" className="section-title">
                Gaps to cover ({gaps.length})
              </h3>
              {gaps.length === 0 ? (
                <p className="muted">This plan leaves no shift uncovered.</p>
              ) : (
                <div className="gap-list">
                  {gaps.map((gap) => (
                    <GapCard
                      key={gap.open.shift.id}
                      schedule={schedule}
                      gap={gap}
                      onChoose={onChoose}
                      onDelete={onDelete}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      <footer className="plan-foot">
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        {removed.length > 0 && (
          <div className="notice" role="status">
            <p>Taken out of your plan after reloading:</p>
            <ul>
              {removed.map((action) => (
                <li key={action}>{action}</li>
              ))}
            </ul>
          </div>
        )}
        {errors.length > 0 && (
          <>
            <ul className="plan-errors" role="alert">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
            {signedOut ? (
              // A new tab, so signing in does not throw the plan away.
              <a className="btn" href="/login" target="_blank">
                Sign in in a new tab, then approve again
              </a>
            ) : (
              <button
                type="button"
                className="btn"
                disabled={reloading}
                onClick={onReload}
              >
                {reloading ? "Reloading…" : "Reload schedule (keeps your plan)"}
              </button>
            )}
          </>
        )}
        {uncovered > 0 && (
          <p className="muted">
            {uncovered} {uncovered === 1 ? "gap" : "gaps"} still without cover.
          </p>
        )}
        <button
          type="button"
          className="btn btn-primary btn-wide"
          disabled={entries.length === 0 || approving || reloading}
          onClick={onApprove}
        >
          {approving ? "Approving…" : "Approve plan"}
        </button>
      </footer>
    </aside>
  );
}
