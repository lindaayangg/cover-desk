"use client";

import { useState } from "react";
import { GapList } from "@/components/GapList";
import { PlanList } from "@/components/PlanList";
import { ScheduleTable } from "@/components/ScheduleTable";
import { classifyGaps } from "@/domain/gaps";
import {
  applyPlan,
  coverShift,
  deleteShift,
  type Operation,
} from "@/domain/plan";
import type { Schedule, Shift } from "@/types/schedule";

export function Desk({
  schedule,
  leaveTypes,
}: {
  schedule: Schedule;
  leaveTypes: readonly string[];
}) {
  const [plan, setPlan] = useState<Operation[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const effective = applyPlan(schedule, plan);
  const uncovered = classifyGaps(schedule, effective);

  const add = (operation: Operation) => {
    setPlan((current) => [...current, operation]);
    setNotice(null);
  };
  const cover = (shift: Shift, staffId: number) => {
    setPlan((current) => coverShift(current, shift, staffId));
    setNotice(null);
  };
  const remove = (shift: Shift) => {
    setPlan((current) => deleteShift(current, shift));
    setNotice(null);
  };
  const discard = (index: number) => {
    setPlan((current) => current.filter((_, i) => i !== index));
    setNotice(null);
  };

  return (
    <>
      <PlanList
        schedule={schedule}
        plan={plan}
        uncovered={uncovered}
        onDiscard={discard}
        // Mocked: approval will replay the plan on the server in one transaction.
        onApprove={() =>
          setNotice("Approve is not connected yet, so nothing was saved.")
        }
        notice={notice}
      />
      <GapList schedule={effective} onCover={cover} onDelete={remove} />
      <ScheduleTable
        schedule={effective}
        leaveTypes={leaveTypes}
        onAdd={add}
        onDiscard={discard}
      />
    </>
  );
}
