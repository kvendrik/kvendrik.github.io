// The general skills live in public/skills/llms.txt. public/brand/llms.txt carries copies of them next to
// the site's own skills, so an agent building for kvendrik.com needs one file. This replaces each copy
// with the version from /skills, matched by its ### name. Edit general skills in /skills, never in /brand.
import fs from "node:fs";

const section = (txt, name) => {
  const start = txt.indexOf(`\n## ${name}\n`);
  if (start < 0) throw new Error(`no "## ${name}" section`);
  const end = txt.indexOf("\n## ", start + 1);
  return [start, end < 0 ? txt.length : end];
};
const blocks = (txt) => {
  const out = new Map();
  for (const b of txt.split(/\n(?=### )/).slice(1)) out.set(b.split("\n")[0].slice(4).trim(), b.trimEnd());
  return out;
};

const general = fs.readFileSync("public/skills/llms.txt", "utf8");
const [gs, ge] = section(general, "Skills");
const source = blocks(general.slice(gs, ge));

const p = "public/brand/llms.txt", brand = fs.readFileSync(p, "utf8");
const [bs, be] = section(brand, "Skills");
let skills = brand.slice(bs, be), synced = [];
for (const [name, block] of source) {
  const re = new RegExp(`### ${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\n[\\s\\S]*?(?=\\n### |$)`);
  if (!re.test(skills)) throw new Error(`brand llms.txt has no "### ${name}" to sync`);
  skills = skills.replace(re, block + "\n");
  synced.push(name);
}
fs.writeFileSync(p, brand.slice(0, bs) + skills.replace(/\n{3,}/g, "\n\n") + brand.slice(be));
console.log("brand llms.txt: synced " + synced.join(", ") + " from /skills");
