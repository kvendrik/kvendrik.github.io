// The bundled gong.m4a is a single, fast-start AAC-LC track. Its first
// three audible-timeline frames and the encoder priming frame are padding.
// A local file with the spacers and gongs plays without a timer callback
// or a second media request while JavaScript is suspended.
//
// Rebuild the template with ffmpeg -i gong.mp3 -map_metadata -1
//   -af 'adelay=3072S:all=1' -ar 48000 -ac 2 -c:a aac -profile:a aac_low
//   -b:a 128k -movflags +faststart -movie_timescale 48000 -bitexact gong.m4a
export function makeTrack(templateArrayBuffer, remainingMs, intervalMs = 0, elapsedMs = 0) {
  if (!Number.isFinite(remainingMs) || remainingMs < 0 || remainingMs > 10800000) {
    throw new RangeError('Expected a delay between zero and three hours');
  }
  if (!Number.isSafeInteger(intervalMs) || intervalMs < 0 || intervalMs % 30000 ||
      !Number.isFinite(elapsedMs) || elapsedMs < 0 || elapsedMs > 10800000) {
    throw new RangeError('Expected a whole number of half minutes and valid elapsed time');
  }
  const bytes = new Uint8Array(templateArrayBuffer);
  const view = new DataView(templateArrayBuffer);
  const read = offset => view.getUint32(offset);
  const boxes = {};
  const containers = new Set(['moov', 'trak', 'edts', 'mdia', 'minf', 'stbl']);
  function scan(start, end) {
    for (let i = start; i < end;) {
      const size = read(i);
      if (size < 8 || i + size > end) throw new Error('Invalid gong template');
      const name = String.fromCharCode(...bytes.subarray(i+4, i+8));
      boxes[name] = i;
      if (containers.has(name)) scan(i+8, i+size);
      i += size;
    }
  }
  scan(0, bytes.length);
  const { mvhd, tkhd, elst, mdhd, stts, stsc, stsz, stco, sbgp, mdat } = boxes;
  const sampleTable = stsz + 20, samples = mdat + 8;
  const frameSize = read(sampleTable), rate = read(mdhd + 20);
  if (rate !== 48000 || read(mvhd+20) !== rate || read(stts+20) !== 1024 ||
      read(stco+12) !== 1 || read(stco+16) !== samples || frameSize !== 6) {
    throw new Error('Unexpected gong template format');
  }

  // Measure each cue backwards from the closing gong in whole AAC packets.
  // Rounding independently avoids cumulative drift. Resume starts at the
  // next multiple of active time, even if a break landed on a boundary.
  const end = Math.round(remainingMs * rate / 1000);
  const packets = read(stsz+16);
  const offsets = [];
  if (intervalMs) {
    const first = intervalMs - elapsedMs % intervalMs;
    for (let at = first; at < remainingMs; at += intervalMs) {
      const offset = Math.round((remainingMs-at) * rate / 1000 / 1024);
      // The shortest supported gap is 15 s, longer than the 12.5 s sample.
      if (offset >= packets) offsets.push(Math.min(offset, Math.floor(end/1024)));
    }
  }
  offsets.push(0); // The only closing gong, including exact interval multiples.

  // The edit list trims sub-frame excess, preserving the exact deadline.
  // If a cue is due immediately after resume it also trims its leading pad.
  const shift = end - 3072;
  const extra = Math.max(offsets[0], Math.ceil(shift / 1024));
  const tableBytes = extra * 4, extraSamples = extra * 1024;
  const header = bytes.slice(0, samples);
  const out = new DataView(header.buffer);
  const add = (offset, amount) => out.setUint32(offset, read(offset) + amount);

  for (const key of ['moov','trak','mdia','minf','stbl','stsz']) add(boxes[key],tableBytes);
  for (const offset of [stts+16, stsc+20, stsz+16, sbgp+20]) add(offset, extra);
  for (const offset of [mvhd+24, tkhd+28, elst+16]) add(offset, shift);
  add(mdhd+24, extraSamples);
  add(elst+20, extraSamples-shift);
  add(stco+16, tableBytes);
  const silentFrames = extra - (offsets.length - 1) * packets;
  const gong = new Blob([bytes.subarray(samples)]);
  add(mdat, silentFrames * frameSize + (offsets.length - 1) * gong.size);

  // Keep the encoded strike in a single immutable Blob, shared by every
  // cue. Only silence and the packet size table grow with session length.
  const silence = new Uint8Array(silentFrames * frameSize);
  if (silentFrames) silence.set(bytes.subarray(samples, samples + frameSize));
  for (let n = frameSize; n < silence.length; n *= 2) silence.copyWithin(n, 0, n);
  const sizes = new Uint8Array(tableBytes);
  for (let i = 3; i < tableBytes; i += 4) sizes[i] = frameSize;
  const gongSizes = bytes.subarray(sampleTable, sampleTable + packets*4);
  const parts = [];
  let cursor = 0;
  for (const offset of offsets) {
    const start = extra - offset;
    if (start > cursor) parts.push(silence.subarray(0,(start-cursor)*frameSize));
    parts.push(gong);
    // The final strike's table is already present in the template header.
    if (offset) sizes.set(gongSizes, start*4);
    cursor = start + packets;
  }
  return new Blob([
    header.subarray(0, sampleTable), sizes, header.subarray(sampleTable),
    ...parts
  ], { type:'audio/mp4' });
}
