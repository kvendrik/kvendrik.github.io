// The workshop's model viewer, its own page (ws/models/, published at /portals/workshop/models/): any of the game's
// models alone in a grey studio (ours/modelViewer.tsx, its own renderer, no game behind it), with the workshop's
// sidebar on the right: the workshop's pages, then the viewer's controls (the models, view, shading, studio, numbers).
// The page is always on a model: #model=<id> in the address (ids: MODELS in modelViewer.tsx, the asset catalogue's
// model:<id> entries with a viewer block), else the first; the address follows the model shown, so it can be linked to.
// Each model shows where it is used (refs.json) and its catalogue entry (source, licence, changes).
import "dialkit/vanilla/styles.css";
import "../ours/tuner.css";
import "./models.css";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { MODELS, ModelViewer, ModelViewerControls, openModel, pinViewer, setAssetRefs, useViewerModel, type AssetRefs } from "../ours/modelViewer";
import { WsNav } from "../ours/wsNav";

const wanted = () => location.hash.match(/model=([\w-]+)/)?.[1] ?? new URLSearchParams(location.search).get("model");
const known = (id: string | null | undefined) => (id && MODELS.some((m) => m.id === id) ? id : null);

pinViewer();
openModel(known(wanted()) ?? MODELS[0].id);

// "Used in": refs.json beside this script (tools/refs.mjs writes it to ws/models/ and the release publishes it with the
// page). Resolved against the script, not the page, since <base> points at the shared assets.
fetch(new URL("refs.json", import.meta.url))
  .then((r) => (r.ok ? (r.json() as Promise<AssetRefs>) : Promise.reject(new Error(String(r.status)))))
  .then((r) => setAssetRefs(r))
  .catch(() => setAssetRefs("missing"));

// The address follows the model (replaced, not pushed: Back leaves the page); a link with another #model= opens it.
// Absolute, since a bare "#…" would resolve against <base> (the shared assets' folder).
function Address() {
  const model = useViewerModel();
  useEffect(() => {
    if (model && known(wanted()) !== model) history.replaceState(history.state, "", `${location.pathname}${location.search}#model=${model}`);
  }, [model]);
  useEffect(() => {
    const go = () => {
      const id = known(wanted());
      if (id) openModel(id);
    };
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  return null;
}

const narrow = () => window.matchMedia("(max-width: 760px)").matches;

function Page() {
  // on a phone the sidebar lies over the model: it starts folded away there
  const [open, setOpen] = useState(() => !narrow());
  useEffect(() => {
    document.body.classList.toggle("tw-open", open);
  }, [open]);
  return (
    <>
      <Address />
      <main className="mvp-stage" aria-label="Model">
        <ModelViewer />
      </main>
      {open ? (
        <aside className="tw dialkit-root" data-theme="dark">
          <header className="tw-head">
            <WsNav here="models" />
            <div className="tw-title-row">
              <h1 className="tw-title">Models</h1>
              <button className="tw-icon" onClick={() => setOpen(false)} aria-label="Fold the sidebar away" title="Fold away">
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                  <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            <p className="tw-note mvp-lede">Every model in the game, alone in a grey studio, at the size the game shows it.</p>
          </header>
          <div className="tw-body mvp-body">
            <ModelViewerControls />
          </div>
        </aside>
      ) : (
        <aside className="tw tw-closed">
          <button className="tw-tab" onClick={() => setOpen(true)} aria-label="Open the models sidebar">
            Models
          </button>
        </aside>
      )}
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);

// for checks (tools/): the page is ready once the model shown has loaded
const viewer = () => (window as unknown as { __viewer: { state: () => { status: string; model: string | null } } }).__viewer;
(window as unknown as { __modelsPage: unknown }).__modelsPage = {
  S: {
    get status() {
      return viewer().state().status;
    },
    get model() {
      return viewer().state().model;
    },
  },
};
