// Studio M5: captions, off unless asked for (`?captions` on the game's address, or the Levels page's Play with it on).
// Each voice line as it is said (the queue, voiceQueue.ts, tells; the text is the voice table's transcript), low in the
// middle of the screen, for its length and a little after. No captions: nothing is made.
import { voiceQueue } from "./moments";
import type { Caption } from "./voiceQueue";

let el: HTMLDivElement | null = null;
let timer = 0;
let on = false;
function show(c: Caption) {
  if (!el) {
    el = document.createElement("div");
    el.className = "portals-caption";
    el.setAttribute("aria-live", "polite");
    Object.assign(el.style, {
      position: "fixed",
      left: "50%",
      bottom: "9%",
      transform: "translateX(-50%)",
      maxWidth: "min(80vw, 640px)",
      padding: "6px 12px",
      borderRadius: "4px",
      background: "rgba(0,0,0,0.55)",
      color: "#f2efe8",
      font: "500 17px/1.35 system-ui, sans-serif",
      textAlign: "center",
      pointerEvents: "none",
      zIndex: "40",
      transition: "opacity 0.3s"
    } as Partial<CSSStyleDeclaration>);
    document.body.appendChild(el);
  }
  el.textContent = c.text;
  // (during the opening the letterbox's bars are up, 11.5 vh each, index.html: the line sits above the lower one)
  el.style.bottom = document.getElementById("bars")?.classList.contains("on") ? "calc(11.5vh + 14px)" : "9%";
  el.style.opacity = "1";
  clearTimeout(timer);
  timer = window.setTimeout(() => el && (el.style.opacity = "0"), (c.duration + 0.6) * 1000);
}
export function captionsOn(yes = true) {
  if (yes === on) return;
  on = yes;
  if (yes) voiceQueue.captions.add(show);
  else {
    voiceQueue.captions.delete(show);
    if (el) el.style.opacity = "0";
  }
}
if (typeof location !== "undefined" && /[?&]captions\b/.test(location.search)) captionsOn(true);
