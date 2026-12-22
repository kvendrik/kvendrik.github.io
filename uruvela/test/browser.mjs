// What the two tests share: a file server for public/ and a headless Chromium that draws without a graphics card.
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('../../public/', import.meta.url).pathname;
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
};

export const options = (list) =>
  Object.fromEntries(list.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));

// `missing` collects every address that has no file
export function serve(missing = []) {
  const server = http
    .createServer((q, s) => {
      let f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
      if (f.endsWith('/')) f += 'index.html';
      fs.readFile(f, (e, data) => {
        if (e) {
          missing.push(q.url);
          s.writeHead(404);
          return s.end();
        }
        s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
        s.end(data);
      });
    })
    .listen(0);
  return { url: `http://localhost:${server.address().port}/uruvela/`, close: () => server.close() };
}

export async function launch(...args) {
  let pw;
  try {
    pw = await import('playwright');
  } catch {
    try {
      pw = createRequire('/')('playwright');
    } catch {
      console.error(
        'This needs Playwright: npm i --no-save playwright && npx playwright install chromium',
      );
      process.exit(1);
    }
  }
  return (pw.chromium || pw.default.chromium).launch({
    args: [
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      ...args,
    ],
  });
}
