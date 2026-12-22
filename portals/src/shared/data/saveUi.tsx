// Studio data (DATA.md): the Save button and the repo folder line, the same on the Workshop and the Animations page.
// With a repo folder connected (Chrome), Save writes the changed data files into it; otherwise it makes a change list,
// copies it and shows it (with a file to download), for the owner to send. Styled with the workshop's tokens (tuner.css).
import { useEffect, useState, useSyncExternalStore } from "react";
import { studio } from "./studio";
import { changeList, folder, listAsText, markSent, saveToFolder, type Why } from "./save";

export const useFolder = () => useSyncExternalStore(folder.subscribe, () => folder.state + folder.name);
const W = window as unknown as Record<string, unknown>;

export function useSave(why?: Why) {
  useSyncExternalStore(studio.subscribe, studio.version);
  useFolder();
  useEffect(() => void folder.restore(), []);
  const n = studio.count();
  const [label, setLabel] = useState<string | null>(null);
  const [shown, setShown] = useState<{ text: string; file?: string } | null>(null);
  const flash = (l: string) => {
    setLabel(l);
    window.setTimeout(() => setLabel((x) => (x === l ? null : x)), 2400);
  };
  async function save() {
    if (!n) return flash("Nothing to save");
    if (folder.state === "ready" || folder.state === "ask") {
      setLabel("Saving…");
      try {
        const r = await saveToFolder(why);
        W.__studioSaved = r; // for checks (tools/)
        setShown(r.refused.length ? { text: [...r.written.map((f) => "Wrote " + f), ...r.refused.map((f) => "Not saved: " + f)].join("\n") } : { text: r.written.map((f) => "Wrote " + f).join("\n") });
        flash(r.refused.length ? "Not all saved" : "Saved");
      } catch (e) {
        setShown({ text: `Couldn't save into the folder: ${(e as Error).message}. Export makes a change list instead.` });
        setLabel(null);
      }
      return;
    }
    exportList();
  }
  // The change list: copied, shown, and offered as a file; then counted as saved.
  function exportList() {
    const list = changeList(why);
    if (!list.changes.length) return flash("Nothing to save");
    const text = listAsText(list);
    const blob = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    W.__studioList = text; // for checks (tools/)
    setShown({ text, file: blob });
    navigator.clipboard?.writeText(text).then(() => flash("Copied"), () => flash("Made"));
    markSent(list);
  }
  return { n, label, shown, hide: () => setShown(null), save, exportList };
}

// The line under the header: where Save goes, and the folder's button.
export function FolderLine({ onExport, exportLabel = "Export" }: { onExport?: () => void; exportLabel?: string }) {
  useFolder();
  const [err, setErr] = useState<string | null>(null);
  const connect = () => folder.connect().then(() => setErr(null), (e) => e?.name !== "AbortError" && setErr(String(e?.message ?? e)));
  return (
    <div className="tw-save-where">
      {folder.state === "unsupported" ? (
        <span>Save makes a change list to send (folder saving needs Chrome or Edge)</span>
      ) : folder.state === "none" ? (
        <>
          <span>Save makes a change list to send.</span>
          <button className="tw-link" onClick={connect} title="Choose your copy of the repository: Save then writes the data files into it">Connect repo folder</button>
        </>
      ) : (
        <>
          <span title={folder.where}>Saves into {folder.name}{folder.state === "ask" ? " (asks first)" : ""}</span>
          {onExport ? <button className="tw-link" onClick={onExport} title="A change list to send instead">{exportLabel}</button> : null}
          <button className="tw-link" onClick={() => void folder.forget()}>Disconnect</button>
        </>
      )}
      {err ? <span className="tw-save-err">{err}</span> : null}
    </div>
  );
}

// What Save did: the list (to copy, or download), or the files written.
export function SaveShown({ shown, hide, name }: { shown: { text: string; file?: string } | null; hide: () => void; name: string }) {
  if (!shown) return null;
  return (
    <div className="tw-save-shown">
      <pre className="tw-copied" onClick={hide} title="Click to hide">{shown.text}</pre>
      {shown.file ? (
        <a className="tw-link" href={shown.file} download={`${name}.changes.json`}>Download {name}.changes.json</a>
      ) : null}
    </div>
  );
}
