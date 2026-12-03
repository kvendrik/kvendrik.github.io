// The workshop panel's collapsible section: a <details> whose open state is remembered per title (per viewer, in
// localStorage), and which the panel's search opens and filters (workshop.tsx, Panel).
import type { ReactNode } from "react";

const KEY = "ws-open";
function remembered(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}
function remember(title: string, open: boolean) {
  try {
    const all = remembered();
    all[title] = open;
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage blocked: it just isn't remembered */
  }
}

export function Section({ title, children, open = false, hint }: { title: string; children: ReactNode; open?: boolean; hint?: string }) {
  const saved = remembered()[title];
  return (
    <details
      className="ws-sec"
      open={saved ?? open}
      data-title={title}
      onToggle={(e) => {
        const d = e.currentTarget;
        if (!d.dataset.searching) remember(title, d.open);
      }}
    >
      <summary>
        <h2>{title}</h2>
        {hint && <span className="ws-hint">{hint}</span>}
      </summary>
      <div className="ws-body">{children}</div>
    </details>
  );
}

// A labelled group of sections.
export function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="ws-group">
      <h3 className="ws-glabel">{label}</h3>
      {children}
    </div>
  );
}
