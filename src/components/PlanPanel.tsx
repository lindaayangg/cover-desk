"use client";

import type { Assessment } from "@/domain/cover/candidates";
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
            <p>No changes yet.</p>
            <p>
              Select any cell to mark leave, unassign a shift, or assign one.
              Gaps and suggested cover will appear here.
            </p>
          </div>
        ) : (
          <>
            {entries.length > 0 && (
              <section aria-labelledby="changes-title">
                <h3 id="changes-title" className="section-title">
                  Changes ({entries.length})
                </h3>
                <ul className="changes">
                  {entries.map((entry) => {
                    const { title, detail } = describeOperation(
                      schedule,
                      entry.operation,
                    );
                    return (
                      <li key={entry.key}>
                        <div>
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
                </ul>
              </section>
            )}

            <section aria-labelledby="gaps-title">
              <h3 id="gaps-title" className="section-title">
                Gaps to cover ({gaps.length})
              </h3>
              {gaps.length === 0 ? (
                <p className="muted">These changes leave no shift uncovered.</p>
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
        {errors.length > 0 && (
          <ul className="plan-errors" role="alert">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        )}
        {uncovered > 0 && (
          <p className="muted">
            {uncovered} {uncovered === 1 ? "gap" : "gaps"} still without cover.
          </p>
        )}
        <button
          type="button"
          className="btn btn-primary btn-wide"
          disabled={entries.length === 0 || approving}
          onClick={onApprove}
        >
          {approving ? "Approving…" : "Approve plan"}
        </button>
      </footer>
    </aside>
  );
}
