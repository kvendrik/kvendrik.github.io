import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scrubPosition } from '../public/meditation/scrub.js';

const start = () => ({ x:100, y:100, base:22, touch:true, at:0 });
const gap = 16;

test('a few pixels of sideways movement cannot swallow a vertical swipe', () => {
  for (const direction of [-1, 1]) {
    const g = start();
    scrubPosition(g,103,100 + direction*2,8,gap,false);
    scrubPosition(g,104,100 + direction*24,16,gap,false);
    const position = scrubPosition(g,104,100 + direction*86,32,gap,false);
    assert.equal(g.axis,'y');
    assert.equal(Math.round(position),22 - direction*5);
  }
});

test('up and left increase time equally, down and right decrease it equally', () => {
  for (const direction of [-1, 1]) {
    const point = 100 + direction*19;
    const vertical = scrubPosition(start(),100,point,16,gap,false);
    const horizontal = scrubPosition(start(),point,100,16,gap,false);
    assert.equal(vertical,22 - direction);
    assert.equal(horizontal,vertical);
  }
});

test('diagonal drift after the first notch preserves the chosen axis', () => {
  const g = start();
  assert.equal(scrubPosition(g,100,81,16,gap,false),23);
  assert.equal(scrubPosition(g,160,65,32,gap,false),24);
  assert.equal(g.axis,'y');
});

test('running taps tolerate 15 pixels and a longer drag skips the tap distance', () => {
  const g = start();
  assert.equal(scrubPosition(g,100,85,16,gap,true),null);
  assert.equal(scrubPosition(g,100,68,32,gap,true),23);
});
