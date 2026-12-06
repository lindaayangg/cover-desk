"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { GapList } from "@/components/GapList";
import { PlanList } from "@/components/PlanList";
import { ScheduleTable } from "@/components/ScheduleTable";
import { classifyGaps } from "@/domain/gaps";
import {
  applyPlan,
  planCover,
  planShiftDelete,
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
  const router = useRouter();
  const [plan, setPlan] = useState<Operation[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [approving, setApproving] = useState(false);
  const effective = applyPlan(schedule, plan);
  const uncovered = classifyGaps(schedule, effective);

  const edit = (update: (current: Operation[]) => Operation[]) => {
    setPlan(update);
    setNotice(null);
    setErrors([]);
  };
  const add = (operation: Operation) =>
    edit((current) => [...current, operation]);
  const cover = (shift: Shift, staffId: number) =>
    edit((current) => planCover(current, shift, staffId));
  const remove = (shift: Shift) =>
    edit((current) => planShiftDelete(current, shift));
  const discard = (index: number) =>
    edit((current) => current.filter((_, i) => i !== index));

  // The server replays the plan itself; this only sends it and shows the answer.
  async function approve() {
    setApproving(true);
    setNotice(null);
    setErrors([]);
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
        setErrors(body.errors ?? ["Approval failed. Nothing was saved."]);
        return;
      }
      setPlan([]);
      setNotice(
        `Approved ${body.applied} operation${body.applied === 1 ? "" : "s"}. ${body.uncovered} shift${body.uncovered === 1 ? "" : "s"} still uncovered.`,
      );
      router.refresh();
    } catch {
      setErrors(["Could not reach the server. Nothing was saved."]);
    } finally {
      setApproving(false);
    }
  }

  return (
    <>
      <PlanList
        schedule={schedule}
        plan={plan}
        uncovered={uncovered}
        onDiscard={discard}
        onApprove={approve}
        approving={approving}
        notice={notice}
        errors={errors}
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
