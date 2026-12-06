// The workshop's pages, one beside the other: the workshop itself (ws/), the animation timeline (Animations,
// ws/animations/), the model viewer (ws/models/) and the level editor (Levels, ws/levels/). A small row of plain links in each page's header, the page you are on marked and not a
// link. Same-tab links: what you tuned in the workshop is remembered in this browser, so it is there when you come back
// (the game itself starts over).
//
// The addresses come from the page's own address, not <base> (which points every page at the shared assets, a folder
// up when published): the workshop is the folder the workshop page is in, the others are folders inside it.
import "./wsNav.css";

export type WsPage = "workshop" | "animations" | "models" | "levels";
const PAGES: { id: WsPage; label: string; dir: string }[] = [
  { id: "workshop", label: "Workshop", dir: "" },
  { id: "animations", label: "Animations", dir: "animations/" },
  { id: "models", label: "Models", dir: "models/" },
  { id: "levels", label: "Levels", dir: "levels/" },
];

// The workshop's folder, seen from the page `here`: /portals/workshop/ (published), / (development).
function workshopDir(here: WsPage) {
  const p = location.pathname;
  const dir = p.endsWith("/") ? p : /\.[a-z0-9]+$/i.test(p) ? p.replace(/[^/]*$/, "") : p + "/";
  return here === "workshop" ? dir : dir.replace(/[^/]+\/$/, "");
}
export const wsHref = (here: WsPage, to: WsPage) => new URL(workshopDir(here) + PAGES.find((p) => p.id === to)!.dir, location.origin).href;

export function WsNav({ here, className = "" }: { here: WsPage; className?: string }) {
  return (
    <nav className={"ws-nav " + className} aria-label="Workshop pages">
      {PAGES.map((p) =>
        p.id === here ? (
          <span key={p.id} className="ws-nav-item ws-nav-here" aria-current="page">
            {p.label}
          </span>
        ) : (
          <a key={p.id} className="ws-nav-item" href={wsHref(here, p.id)}>
            {p.label}
          </a>
        )
      )}
    </nav>
  );
}
