import type { Assessment } from "@/domain/cover/candidates";

type Tone = "approval" | "overtime";

function Reasons({
  tone,
  label,
  reasons,
}: {
  tone: Tone;
  label?: string;
  reasons: string[];
}) {
  return (
    <span className="reasons" data-tone={tone}>
      {label && <span className="reasons-label">{label}</span>}
      {reasons.map((reason) => (
        <span key={reason} className="reason">
          {reason}
        </span>
      ))}
    </span>
  );
}

const labelsFor = (
  reasons: Assessment["eligibility"]["reasons"],
  outcome: "blocked" | "needs_approval",
) => reasons.filter((r) => r.outcome === outcome).map((r) => r.label);

// Why someone cannot cover at all.
export const blockedReasons = ({ eligibility }: Assessment) =>
  labelsFor(eligibility.reasons, "blocked");

// Why someone needs approval or would be on overtime.
export function Notes({ assessment }: { assessment: Assessment }) {
  const { eligibility, overtime } = assessment;
  return (
    <>
      {eligibility.status === "needs_approval" && (
        <Reasons
          tone="approval"
          label="Needs approval"
          reasons={labelsFor(eligibility.reasons, "needs_approval")}
        />
      )}
      {overtime.overtime && (
        <Reasons
          tone="overtime"
          label="Overtime"
          reasons={overtime.reasons.map((r) => r.label)}
        />
      )}
    </>
  );
}

// Short status shown under a candidate's Select button.
export function StatusBadges({ assessment }: { assessment: Assessment }) {
  const { eligibility, overtime } = assessment;
  return (
    <>
      {eligibility.status === "needs_approval" && (
        <span className="badge" data-tone="approval">
          Needs approval
        </span>
      )}
      {overtime.overtime && (
        <span className="badge" data-tone="overtime">
          Overtime
        </span>
      )}
    </>
  );
}

// The reasons behind those badges, as one plain line.
export function reasonsText({ eligibility, overtime }: Assessment) {
  return [...eligibility.reasons, ...overtime.reasons]
    .map((r) => r.label)
    .join(" · ");
}
