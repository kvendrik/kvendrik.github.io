"use strict";
/* Makes the game audible on phones. The game's own sound.js plays through Web Audio, which an iPhone treats as
   background noise: the ring/silent switch mutes it. Here the page asks to be treated as media instead, the way a video is,
   and every touch wakes the sound again after a call, a lock or an app switch. */
{
  const wake = Sound.wake, session = navigator.audioSession, apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let loop = null;
  /* iOS before 16.4 has no audioSession: a silent, looping media element has the same effect */
  function silence() {
    const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), put = (at, s) => [...s].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
    put(0, "RIFF"); b.setUint32(4, 36 + n, true); put(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
    b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); put(36, "data"); b.setUint32(40, n, true);
    for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
    const a = document.createElement("audio"); a.src = URL.createObjectURL(new Blob([b], { type: "audio/wav" })); a.loop = true; a.setAttribute("playsinline", ""); a.setAttribute("x-webkit-airplay", "deny"); a.disableRemotePlayback = true;
    return a;
  }
  Sound.wake = () => {
    try {
      /* sound switched off in the game: leave whatever else the phone is playing alone */
      if (session) session.type = Sound.on ? "playback" : "ambient";
      else if (apple) { if (Sound.on) { loop = loop || silence(); if (loop.paused) loop.play().catch(() => {}); } else loop?.pause(); }
    } catch { }
    wake();
  };
  /* only the end of a touch counts as permission to play sound, and the game's canvas is not the only thing people touch */
  for (const n of ["touchend", "pointerup", "keydown"]) addEventListener(n, () => Sound.wake(), { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) loop?.pause(); });
}
