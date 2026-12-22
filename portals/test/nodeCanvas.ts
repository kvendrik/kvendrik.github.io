// For tests that build the hands in Node (test/clips.ts): a document whose canvases draw nothing, enough for hands.js to make
// its textures. Imported first.
const ctx: any = new Proxy({}, {
  get(_t, k) {
    if (k === "getImageData" || k === "createImageData") return (a: any, b: any, w?: number, h?: number) => { const W = typeof a === "number" && w === undefined ? a : w ?? 1, H = typeof b === "number" && h === undefined ? b : h ?? 1; return { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) }; };
    if (k === "createLinearGradient" || k === "createRadialGradient") return () => ({ addColorStop() {} });
    if (k === "measureText") return () => ({ width: 1 });
    return typeof k === "string" ? (..._a: unknown[]) => undefined : undefined;
  },
  set: () => true
});
const g = globalThis as any;
g.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => ctx, toDataURL: () => "" }), getElementById: () => null, querySelector: () => null };
