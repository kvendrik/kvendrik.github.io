// Draw the social card from the same three comparisons as the page, at build time.
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { fileURLToPath } from 'node:url';
import { signed } from './wine-stats.mjs';

const asset = path => fileURLToPath(new URL('../public/' + path, import.meta.url));
const ink = '#141312', paper = '#F3EDE1', muted = '#69635A', down = '#A39A8B';
const fonts = {
  Display: 'investing/fonts/instrument-serif-400-normal-latin.woff2',
  Mono: 'investing/fonts/space-mono-400-normal-latin.woff2',
  Body: 'bodega/fonts/AlloVariable.woff2'
};

export async function renderPreview(rows, lo, hi) {
  for (const [family, name] of Object.entries(fonts)) {
    if (!GlobalFonts.registerFromPath(asset(name), family)) throw new Error('Missing font ' + name);
  }
  const canvas = createCanvas(1200, 630), ctx = canvas.getContext('2d');
  function text(label, x, y, font, color = ink, width = 1056) {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.fillText(label, x, y, width);
  }
  function dot(x, y, color, filled) {
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.fillStyle = filled ? color : paper;
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1200, 630);
  ctx.drawImage(await loadImage(asset('wine/favicon.svg')), 1072, 60, 56, 56);
  ctx.letterSpacing = '3px';
  text('KVENDRIK.COM/WINE', 72, 98, '19px Mono', muted);
  ctx.letterSpacing = '0px';
  text('Pick me a wine.', 66, 236, '140px Display');
  text('What I like, and everything an AI needs to order for', 72, 314, '34px Display');
  text('me from a photo of the wine list.', 72, 357, '34px Display');
  if (rows.length) {
    dot(968, 358, ink, true);
    text('ME', 986, 364, '16px Mono', muted);
    dot(1040, 358, ink, false);
    text('VIVINO', 1058, 364, '16px Mono', muted);
  }
  const x = value => 462 + (value - lo) / (hi - lo) * 544;
  rows.forEach(({ grape, region, mine, crowd, diff }, i) => {
    const y = 417 + i * 62;
    ctx.fillStyle = i ? '#D5CCBB' : ink;
    ctx.fillRect(72, y - 32, 1056, 1);
    text(grape, 72, y + 8, '23px Body', ink, 200);
    const offset = Math.min(200, ctx.measureText(grape).width) + 88;
    text(region.toUpperCase(), offset, y + 8, '15px Mono', muted, 430 - offset);
    const color = diff < 0 ? down : ink;
    ctx.fillStyle = color;
    ctx.fillRect(x(crowd), y - 1, x(mine) - x(crowd), 2);
    dot(x(crowd), y, color, false);
    dot(x(mine), y, ink, true);
    ctx.textAlign = 'right';
    text(signed(diff), 1128, y + 7, '20px Mono');
    ctx.textAlign = 'left';
  });
  return canvas.toBuffer('image/png');
}
