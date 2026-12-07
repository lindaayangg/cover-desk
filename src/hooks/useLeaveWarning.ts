import { useEffect } from "react";

const MESSAGE = "Your plan has not been approved. Leave and discard it?";

// A link that opens elsewhere, or points where we already are, loses nothing.
function isLeaving(event: MouseEvent) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey) return false;
  if (event.shiftKey || event.altKey) return false;
  const link = (event.target as Element).closest("a[href]");
  if (!(link instanceof HTMLAnchorElement) || link.target === "_blank") {
    return false;
  }
  return link.href !== window.location.href;
}

// Asks before an unapproved plan is lost. Links inside the app do not unload the
// page, so they need their own check. The browser's Back button between pay
// periods is not covered.
export function useLeaveWarning(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    // Capture phase, so it runs before the link's own handler navigates.
    const onClick = (event: MouseEvent) => {
      if (isLeaving(event) && !window.confirm(MESSAGE)) event.preventDefault();
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [active]);
}
