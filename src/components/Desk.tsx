"use client";

import { useState } from "react";
import { GapList } from "@/components/GapList";
import { PlanList } from "@/components/PlanList";
import { ScheduleTable } from "@/components/ScheduleTable";
import { applyPlan, type Operation } from "@/domain/plan";
import type { Schedule } from "@/types/schedule";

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

  const add = (operation: Operation) => {
    setPlan((current) => [...current, operation]);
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
        onDiscard={discard}
        // Mocked: approval will replay the plan on the server in one transaction.
        onApprove={() =>
          setNotice("Approve is not connected yet, so nothing was saved.")
        }
        notice={notice}
      />
      <GapList schedule={effective} />
      <ScheduleTable
        schedule={effective}
        leaveTypes={leaveTypes}
        onAdd={add}
        onDiscard={discard}
      />
    </>
  );
}
