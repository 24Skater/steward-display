import { Check, Loader2, TriangleAlert } from "lucide-react";

import type { SaveStatus } from "@/store/screenStore";

/** Whether a screen's latest changes have reached the server. No status yet means nothing changed. */
export function SaveIndicator({ status }: { status: SaveStatus | undefined }) {
  const [icon, text, tone] =
    status === "error"
      ? [<TriangleAlert key="i" className="h-4 w-4" />, "Not saved", "text-destructive"]
      : status === "pending" || status === "saving"
        ? [<Loader2 key="i" className="h-4 w-4 animate-spin" />, "Saving…", "text-muted-foreground"]
        : status === "conflict"
          ? [<TriangleAlert key="i" className="h-4 w-4" />, "Changed elsewhere", "text-destructive"]
          : [<Check key="i" className="h-4 w-4 text-emerald" />, "Saved", "text-muted-foreground"];
  return (
    <span role="status" aria-live="polite" className={`flex items-center gap-1 text-sm ${tone}`}>
      {icon} {text}
    </span>
  );
}
