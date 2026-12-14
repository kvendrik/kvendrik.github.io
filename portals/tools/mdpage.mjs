// Turns credits.md into /portals/credits/: a plain blog-post page, black ground, white text at 90%.
// Handles what credits.md uses: # and ## headings, "- " lists (with indented continuation lines),
// **bold**, `code`, ``` blocks and bare URLs. Rebuilt from the .md on every release, so the two never drift.
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function inline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  s = esc(s);
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/https?:\/\/[^\s<]+/g, (u) => {
    const m = u.match(/^(.*?)([.,;:)]*)$/);
    const url = m[1], tail = m[2];
    const label = url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
    return `<a href="${url}" target="_blank" rel="noopener">${label}</a>${tail}`;
  });
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[+i])}</code>`);
}

export function mdToHtml(md) {
  const lines = md.replace(/\r/g, "").split("\n");
  const out = [];
  let list = null, para = [], title = "";
  const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(" "))}</p>`); para = []; } };
  const flushList = () => { if (list) { out.push(`<ul>${list.map((li) => `<li>${li.map(inline).join("<br>")}</li>`).join("")}</ul>`); list = null; } };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^```/.test(l)) {
      flushPara(); flushList();
      const body = [];
      for (i++; i < lines.length && !/^```/.test(lines[i]); i++) body.push(lines[i]);
      out.push(`<pre>${inline(body.join("\n")).replace(/<br>/g, "\n")}</pre>`);
      continue;
    }
    let m;
    if ((m = l.match(/^(#{1,3})\s+(.*)$/))) {
      flushPara(); flushList();
      const n = m[1].length, text = m[2].trim();
      if (n === 1) { title = text.charAt(0).toUpperCase() + text.slice(1); out.push(`<h1>${inline(title)}</h1>`); }
      else out.push(`<h${n}>${inline(text)}</h${n}>`);
      continue;
    }
    if ((m = l.match(/^[-*]\s+(.*)$/))) { flushPara(); (list ||= []).push([m[1]]); continue; }
    if (list && /^\s{2,}\S/.test(l)) { list[list.length - 1].push(l.trim()); continue; }
    if (!l.trim()) { flushPara(); flushList(); continue; }
    flushList(); para.push(l.trim());
  }
  flushPara(); flushList();
  return { title, html: out.join("\n") };
}

export function creditsPage(md) {
  const { html } = mdToHtml(md);
  const desc = "Everyone whose work is in Portals: code, models, textures, sounds, voice and the games that inspired it.";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#000000">
<title>Portals credits</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="https://kvendrik.com/portals/credits/">
<link rel="icon" href="/portals/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/portals/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/portals/apple-touch-icon.png" sizes="180x180">
<meta property="og:type" content="article">
<meta property="og:url" content="https://kvendrik.com/portals/credits/">
<meta property="og:title" content="Portals credits">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="https://kvendrik.com/portals/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@kvendrik">
<link rel="preload" href="/portals/assets/fonts/inter-latin-wght.woff2" as="font" type="font/woff2" crossorigin>
<style>
@font-face{font-family:"Inter";src:url("/portals/assets/fonts/inter-latin-wght.woff2") format("woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:"JetBrains Mono";src:url("/portals/assets/fonts/jetbrains-mono-latin-wght.woff2") format("woff2");font-weight:100 800;font-display:swap}
:root{color-scheme:dark;--bg:#000;--ink:rgba(255,255,255,.9);--soft:rgba(255,255,255,.72);--muted:rgba(255,255,255,.5);--rule:rgba(255,255,255,.12);--panel:rgba(255,255,255,.04)}
*{box-sizing:border-box;min-width:0}
html,body{margin:0;background:var(--bg)}
body{color:var(--ink);font:400 17px/1.7 "Inter",system-ui,-apple-system,"Segoe UI",sans-serif;font-feature-settings:"cv11","ss01";-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
main{max-width:680px;margin:0 auto;padding:max(56px,env(safe-area-inset-top)) max(20px,env(safe-area-inset-right)) 96px max(20px,env(safe-area-inset-left));overflow-wrap:break-word}
nav{margin-bottom:64px;font-size:15px}
nav a{color:var(--muted);text-decoration:none;transition:color .15s ease-out}
nav a:hover{color:var(--ink)}
h1{font-size:clamp(40px,7vw,52px);line-height:1.08;font-weight:700;letter-spacing:-.025em;margin:0 0 28px;text-wrap:balance}
h1+p{font-size:20px;line-height:1.6;color:var(--ink)}
h2{font-size:22px;line-height:1.3;font-weight:650;letter-spacing:-.012em;margin:64px 0 16px;padding-top:28px;border-top:1px solid var(--rule)}
h3{font-size:18px;font-weight:600;margin:40px 0 12px}
p{margin:0 0 20px}
strong{color:var(--ink);font-weight:600}
ul{margin:0 0 24px;padding:0;list-style:none}
li{position:relative;padding-left:22px;margin:0 0 14px}
li::before{content:"";position:absolute;left:4px;top:.78em;width:5px;height:5px;border-radius:50%;background:var(--muted)}
a{color:var(--ink);text-decoration:underline;text-decoration-color:rgba(255,255,255,.3);text-underline-offset:3px;text-decoration-thickness:1px;overflow-wrap:anywhere;transition:text-decoration-color .15s ease-out}
a:hover{text-decoration-color:var(--ink)}
code{font:500 .86em/1 "JetBrains Mono",ui-monospace,Menlo,monospace;color:var(--ink);background:var(--panel);border:1px solid var(--rule);border-radius:5px;padding:.12em .36em;overflow-wrap:anywhere}
pre{font:400 13px/1.7 "JetBrains Mono",ui-monospace,Menlo,monospace;color:var(--ink);background:var(--panel);border:1px solid var(--rule);border-radius:12px;padding:18px 20px;margin:0 0 28px;white-space:pre-wrap;overflow-wrap:anywhere}
pre a{color:var(--ink)}
footer{margin-top:80px;padding-top:28px;border-top:1px solid var(--rule);font-size:14px;color:var(--muted)}
footer a{color:var(--muted)}
::selection{background:rgba(255,255,255,.22)}
@media (max-width:520px){body{font-size:16px}h1+p{font-size:18px}nav{margin-bottom:44px}h2{margin-top:52px}}
</style>
</head>
<body>
<main>
<nav><a href="/portals/">← Portals</a></nav>
<article>
${html}
</article>
<footer>This page is <a href="/portals/credits.md">credits.md</a>, set as a page. Agents: start at <a href="/portals/llms.md">llms.md</a>.</footer>
</main>
</body>
</html>
`;
}
