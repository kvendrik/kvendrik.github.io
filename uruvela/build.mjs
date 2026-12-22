import esbuild from 'esbuild';
import fs from 'node:fs';
const out = new URL('../public/uruvela/', import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });
const o = {
  entryPoints: [new URL('./src/main.js', import.meta.url).pathname],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  minify: !process.argv.includes('--dev'),
  outfile: out + 'game.js',
  logLevel: 'info',
  legalComments: 'none',
};
fs.copyFileSync(new URL('./src/index.html', import.meta.url), out + 'index.html');
if (process.argv.includes('--watch')) await (await esbuild.context(o)).watch();
else await esbuild.build(o);
