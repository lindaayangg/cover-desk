import { blockedReasons } from "@/components/Notes";
import type { Candidate } from "@/domain/cover/candidates";

// People who cannot cover, grouped by why, so a long list reads as a few lines.
export function NotEligible({ candidates }: { candidates: Candidate[] }) {
  const groups = new Map<string, string[]>();
  for (const candidate of candidates) {
    const reason = blockedReasons(candidate).join(" · ");
    groups.set(reason, [...(groups.get(reason) ?? []), candidate.staff.name]);
  }
  const sorted = [...groups].sort((a, b) => b[1].length - a[1].length);

  return (
    <details className="blocked">
      <summary>Not eligible ({candidates.length})</summary>
      <dl>
        {sorted.map(([reason, names]) => (
          <div key={reason}>
            <dt>
              {reason} <span>{names.length}</span>
            </dt>
            <dd>{names.join(", ")}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
