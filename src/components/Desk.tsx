"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState, useTransition } from "react";
import { useLeaveWarning } from "@/hooks/useLeaveWarning";
import { findGaps, sortGaps, type Gap } from "@/domain/cover/gaps";
import {
  applyPlan,
  planCover,
  planShiftDelete,
  type Operation,
} from "@/domain/plan/plan";
import { computeValidPlan } from "@/domain/plan/check-plan";
import { assess, rankCandidates } from "@/domain/cover/candidates";
import {
  buildCells,
  cellKey,
  formerOwnerId,
  type OpenShift,
} from "@/components/cells";
import { describeOperation } from "@/components/format";
import { CellEditor } from "@/components/CellEditor";
import type { GapView } from "@/components/GapCard";
import { PlanPanel, type PlanEntry } from "@/components/PlanPanel";
import { ScheduleGrid, type CellRef } from "@/components/ScheduleGrid";
import type { Schedule, Shift } from "@/types/schedule";

type Editing = CellRef & { rect: DOMRect };

type Cover = Extract<Operation, { kind: "assign_shift" }> & {
  target: { shiftId: number };
};

// For when no answer came back: the server may have saved before it was lost.
const UNCONFIRMED =
  "Couldn't confirm whether the plan was saved. Reload and check the schedule before approving again.";

// The plan, the saved schedule it was built on, and what a reload took out.
type Draft = { base: Schedule; plan: Operation[]; removed: string[] };

const NO_ACTIONS: Operation[] = [];

// Re-checks the plan against a newer schedule. Actions are described against the
// old one, which still has the shifts and leave they refer to.
function buildDraft(schedule: Schedule, previous: Draft): Draft {
  const { kept, dropped } = computeValidPlan(schedule, previous.plan);
  const removed = dropped.map(({ operation, reason }) => {
    const { title, detail } = describeOperation(previous.base, operation);
    return `${title}, ${detail}: ${reason}`;
  });
  return { base: schedule, plan: kept, removed };
}

// A cover is an assignment to a shift that already exists.
const isCover = (operation: Operation): operation is Cover =>
  operation.kind === "assign_shift" && "shiftId" in operation.target;

// Drops covers whose shift is no longer a gap, for example after undoing the
// unassign or the leave that made it one.
function dropStaleCovers(schedule: Schedule, plan: Operation[]) {
  const kept: Operation[] = [];
  for (const operation of plan) {
    if (isCover(operation)) {
      const isGap = findGaps(applyPlan(schedule, kept)).some(
        (g) => g.shift.id === operation.target.shiftId,
      );
      if (!isGap) continue;
    }
    kept.push(operation);
  }
  return kept;
}

const toOpenShift = ({ shift, leave }: Gap): OpenShift => ({
  shift,
  cause: leave ? { kind: "leave", leave } : { kind: "unassigned" },
});

export function Desk({ schedule }: { schedule: Schedule }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>({
    base: schedule,
    plan: [],
    removed: [],
  });
  const [editing, setEditing] = useState<Editing | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [approving, setApproving] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [reloading, startReload] = useTransition();

  // A refresh brings a newer schedule while the plan stays in the browser.
  if (draft.base !== schedule) {
    setDraft(buildDraft(schedule, draft));
    setErrors([]);
  }
  // Nothing is drawn from a plan that has not been re-checked yet.
  const plan = draft.base === schedule ? draft.plan : NO_ACTIONS;

  const setPlan = (update: (current: Operation[]) => Operation[]) =>
    setDraft((d) => ({ ...d, plan: update(d.plan), removed: [] }));

  const closeEditor = useCallback(() => setEditing(null), []);
  useLeaveWarning(plan.length > 0);

  const effective = useMemo(() => applyPlan(schedule, plan), [schedule, plan]);

  // Every shift the plan leaves open, plus those it has already given to
  // someone, so a pick can still be changed or undone.
  const gapRows = useMemo(() => {
    const rows = findGaps(effective).map((gap) => ({
      open: toOpenShift(gap),
      coverIndex: null as number | null,
    }));
    plan.forEach((operation, i) => {
      if (!isCover(operation)) return;
      const before = findGaps(applyPlan(schedule, plan.slice(0, i))).find(
        (g) => g.shift.id === operation.target.shiftId,
      );
      if (before) rows.push({ open: toOpenShift(before), coverIndex: i });
    });
    // Ordered as if nothing had been picked, so cards stay put while picking.
    const picked = new Set(plan.filter(isCover).map((op) => op.target.shiftId));
    const unpicked = {
      ...effective,
      shifts: effective.shifts.map((s) =>
        picked.has(s.id) ? { ...s, staffId: null } : s,
      ),
    };
    return sortGaps(
      unpicked,
      rows.map((row) => ({
        ...row,
        shift: row.open.shift,
        ownerId: formerOwnerId(schedule, row.open),
      })),
    );
  }, [schedule, plan, effective]);

  const { cells, open } = useMemo(
    () =>
      buildCells(
        schedule,
        effective,
        gapRows.filter((r) => r.coverIndex === null).map((r) => r.open),
      ),
    [schedule, effective, gapRows],
  );

  // Each gap is ranked as if the other picks were already made.
  const gaps = useMemo<GapView[]>(
    () =>
      gapRows.map(({ open: openShift, coverIndex }) => {
        const context =
          coverIndex === null
            ? effective
            : applyPlan(
                schedule,
                plan.filter((_, i) => i !== coverIndex),
              );
        const cover = coverIndex === null ? null : plan[coverIndex];
        return {
          open: openShift,
          candidates: rankCandidates(
            context,
            { shiftId: openShift.shift.id },
            formerOwnerId(schedule, openShift),
          ),
          chosenId: cover?.kind === "assign_shift" ? cover.staffId : null,
        };
      }),
    [gapRows, schedule, plan, effective],
  );

  function edit(update: (current: Operation[]) => Operation[]) {
    setPlan((current) => dropStaleCovers(schedule, update(current)));
    setNotice(null);
    setErrors([]);
  }

  const add = (operation: Operation) =>
    edit((current) => [...current, operation]);

  const undo = (index: number) =>
    edit((current) => current.filter((_, i) => i !== index));

  const choose = (shift: Shift, staffId: number | null) =>
    edit((current) => {
      const index = current.findIndex(
        (op) => isCover(op) && op.target.shiftId === shift.id,
      );
      if (staffId === null) return current.filter((_, i) => i !== index);
      if (index >= 0) {
        return current.map((op, i) => (i === index ? { ...op, staffId } : op));
      }
      return planCover(current, shift, staffId);
    });

  const remove = (shift: Shift) =>
    edit((current) => planShiftDelete(current, shift));

  const entries: PlanEntry[] = plan.map((operation, i) => {
    const staff =
      operation.kind === "assign_shift"
        ? schedule.staff.find((s) => s.id === operation.staffId)
        : undefined;
    return {
      key: `${i}-${operation.kind}`,
      operation,
      assessment:
        operation.kind === "assign_shift" && staff
          ? assess(
              applyPlan(
                schedule,
                plan.filter((_, j) => j !== i),
              ),
              staff,
              operation.target,
            )
          : null,
      onUndo: () => undo(i),
    };
  });

  // The server replays the plan itself; this only sends it and shows the answer.
  async function approve() {
    setApproving(true);
    setNotice(null);
    setErrors([]);
    setSignedOut(false);
    try {
      const response = await fetch("/api/plan/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: schedule.start, plan }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        errors?: string[];
        applied?: number;
        uncovered?: number;
      };
      if (!response.ok) {
        setSignedOut(response.status === 401);
        setErrors(body.errors ?? [UNCONFIRMED]);
        return;
      }
      if (body.applied === undefined) {
        setErrors([UNCONFIRMED]);
        return;
      }
      setPlan(() => []);
      setNotice(
        `Approved ${body.applied} action${body.applied === 1 ? "" : "s"}. ${body.uncovered} shift${body.uncovered === 1 ? "" : "s"} still uncovered.`,
      );
      router.refresh();
    } catch {
      setErrors([UNCONFIRMED]);
    } finally {
      setApproving(false);
    }
  }

  const editingStaff = editing
    ? effective.staff.find((s) => s.id === editing.staffId)
    : undefined;

  return (
    <div className="desk">
      <div className="grid-scroll" onScroll={closeEditor}>
        <ScheduleGrid
          schedule={effective}
          cells={cells}
          open={open}
          selected={editing}
          onSelect={(cell, rect) => setEditing({ ...cell, rect })}
        />
      </div>

      <PlanPanel
        schedule={schedule}
        entries={entries}
        gaps={gaps}
        notice={notice}
        errors={errors}
        approving={approving}
        removed={draft.removed}
        reloading={reloading}
        signedOut={signedOut}
        onReload={() => startReload(() => router.refresh())}
        onChoose={choose}
        onDelete={remove}
        onDiscardAll={() => {
          setPlan(() => []);
          setNotice(null);
          setErrors([]);
        }}
        onApprove={approve}
      />

      {editing && editingStaff && (
        <CellEditor
          // A new cell starts at the menu, not wherever the last one ended.
          key={cellKey(editing.staffId, editing.date)}
          schedule={effective}
          changes={plan}
          items={cells.get(cellKey(editing.staffId, editing.date)) ?? []}
          vacated={plan.some(
            (c) =>
              c.kind === "unassign_shift" &&
              effective.shifts.some((s) => s.id === c.shiftId) &&
              schedule.shifts.some(
                (s) =>
                  s.id === c.shiftId &&
                  s.staffId === editing.staffId &&
                  s.startDate === editing.date,
              ),
          )}
          staff={editingStaff}
          date={editing.date}
          rect={editing.rect}
          onAdd={add}
          onUndo={undo}
          onClose={closeEditor}
        />
      )}
    </div>
  );
}
