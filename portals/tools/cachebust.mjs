// Cache busting for /portals: every file gets ?v=<hash of its content>, so a browser re-downloads a file
// only when that file changed. References in HTML and CSS are rewritten here. URLs the game builds in code
// (fetch, image and audio src, script src) are tagged at run time by v.js, which every page loads first.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const P = "/portals/";

export function cacheBust(PUB, walk) {
  const rel = (f) => path.relative(PUB, f).split(path.sep).join("/");
  const hash = (buf) => crypto.createHash("sha1").update(buf).digest("hex").slice(0, 10);
  const H = {};
  const files = walk(PUB);
  for (const f of files) {
    const r = rel(f);
    if (/\.(html|css|md)$/.test(r) || r.startsWith("llms/") || r === "v.js") continue;
    H[r] = hash(fs.readFileSync(f));
  }

  // A reference, as written in a file at `from` (path relative to /portals/), to its key in H.
  const key = (from, u) => {
    if (/^(https?:|data:|blob:|mailto:|#|\/\/)/.test(u)) return null;
    if (u.startsWith(P)) return u.slice(P.length);
    if (u.startsWith("/")) return null;
    return path.posix.normalize(path.posix.join(path.posix.dirname(from), u));
  };
  const tag = (from, u) => {
    const p = u.replace(/[?#].*$/, ""), rest = u.slice(p.length);
    if (rest.includes("?")) return u;
    const k = key(from, decodeURIComponent(p));
    return k && H[k] ? `${p}?v=${H[k]}${rest}` : u;
  };
  const cssUrls = (from, css) => css.replace(/url\((['"]?)([^'")]+)\1\)/g, (m, q, u) => `url(${q}${tag(from, u)}${q})`);

  // CSS files (fonts and images inside), then their own hashes.
  for (const f of files.filter((f) => f.endsWith(".css"))) {
    const r = rel(f);
    const t = cssUrls(r, fs.readFileSync(f, "utf8"));
    fs.writeFileSync(f, t);
    H[r] = hash(t);
  }

  // v.js: the hash table and the run-time hooks. A classic script, so it runs before the module bundles.
  const runtime = `(function(){var V=${JSON.stringify(H)},P=${JSON.stringify(P)};
function b(u){try{if(typeof u!=="string"&&!(u instanceof URL))return u;var x=new URL(String(u),document.baseURI);
if(x.origin!==location.origin||x.searchParams.has("v"))return u;var p=decodeURIComponent(x.pathname);if(p.indexOf(P)!==0)return u;
var h=V[p.slice(P.length)];if(!h)return u;x.searchParams.set("v",h);return x.href}catch(e){return u}}
window.__bust=b;
var F=window.fetch;window.fetch=function(i,o){if(typeof Request!=="undefined"&&i instanceof Request){var n=b(i.url);if(n!==i.url)i=new Request(n,i)}else{i=b(i)}return F.call(this,i,o)};
function hook(C,k){if(!C)return;var d=Object.getOwnPropertyDescriptor(C.prototype,k);if(!d||!d.set)return;
Object.defineProperty(C.prototype,k,{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){d.set.call(this,b(v))}})}
var E=[window.HTMLImageElement,window.HTMLMediaElement,window.HTMLSourceElement,window.HTMLScriptElement];
E.forEach(function(C){hook(C,"src")});hook(window.HTMLLinkElement,"href");
var SA=Element.prototype.setAttribute;Element.prototype.setAttribute=function(n,v){
if((n==="src"&&E.some(function(C){return C&&this instanceof C},this))||(n==="href"&&this instanceof HTMLLinkElement))v=b(v);return SA.call(this,n,v)};
var A=window.Audio;if(A){var NA=function(u){return arguments.length?new A(b(u)):new A()};NA.prototype=A.prototype;window.Audio=NA}
})();
`;
  fs.writeFileSync(path.join(PUB, "v.js"), runtime);
  const vHash = hash(runtime);

  // HTML: attributes and inline CSS; the game pages load v.js before anything else.
  for (const f of files.filter((f) => f.endsWith(".html"))) {
    const r = rel(f);
    let t = fs.readFileSync(f, "utf8");
    // relative URLs resolve from the page's <base> ("../" for the workshop, "../../" for a page one folder below it)
    const up = t.match(/<base href="((?:\.\.\/)+)">/)?.[1];
    const base = up ? path.posix.join(path.posix.dirname(r), up, "x") : r;
    t = t.replace(/\b(src|href|data-src)="([^"]+)"/g, (m, a, u) => `${a}="${tag(base, u)}"`);
    t = t.replace(/<style>([\s\S]*?)<\/style>/g, (m, css) => `<style>${cssUrls(base, css)}</style>`);
    if (/<script[^>]*type="module"|s\.type = "module"/.test(t) && !t.includes("v.js?v=")) {
      t = t.replace(/(<meta name="viewport"[^>]*>\n)/, `$1<script src="/portals/v.js?v=${vHash}"></script>\n`);
    }
    fs.writeFileSync(f, t);
  }
  return Object.keys(H).length;
}
