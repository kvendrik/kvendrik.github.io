// Abstract light on the record shelf. No image textures or per-frame readbacks.
const vertex = `
attribute vec2 point;
varying vec2 uv;
void main() {
  uv = point * vec2(.5, -.5) + .5;
  gl_Position = vec4(point, 0., 1.);
}`;

const fragment = `
precision highp float;
varying vec2 uv;
uniform vec3 ink, shadow, foil;
uniform float time, shape, aspect;

// A long soft shoulder on one side of the fold, a short falloff on the other.
float fold(float d, float width) {
  float t = d / width * mix(1., 3.2, smoothstep(-.04, .04, d));
  return exp(-t*t);
}
float glow(vec2 p) { return exp(-dot(p,p)); }

void main() {
  vec2 p = uv;
  float x = (p.x-.5) * clamp(aspect*.65, .86, 1.36) + .5;
  float a = sin(time*.077 + shape);
  float b = cos(time*.064 - shape*.7);
  float c = sin(time*.097 + 1.4);
  float phase = .66*shape + .28*b;
  float bend = .035*a + .02*shape;
  float sweep = .235 - .16*x + bend + .069*sin(5.5*x + phase);
  float crest = p.y - sweep - .026*sin(8.*x + 4.*p.y + .5*c);
  float arc = x-.27-.07*a;
  float ridge = p.y - .105 - .35*arc*arc - .025*b;
  float tail = p.y - (.86 + .127*sin(4.5*x + .45*a + 1.1 + shape) - .03*b);
  float edge = smoothstep(.10,.51,abs(p.x-.5));

  vec3 color = vec3(.034,.037,.046);
  color += shadow * (.052 + .16*glow((p-vec2(.72+.07*a,.36)) * vec2(2.2,3.8)));
  color += ink * (.25*glow((p-vec2(.24+.08*b,.34)) * vec2(2.9,3.4)));
  color += ink * (.32*fold(crest,.19) + .10*fold(crest,.048)) * (1.-.72*p.x);
  color += shadow * .26*fold(crest+.115+.045*b,.195);
  color += foil * (.18*fold(-ridge,.125) + .058*fold(-ridge,.035)) * smoothstep(.29,.98,p.x);
  color += ink * .16*fold(ridge-.011,.089) * (1.-smoothstep(.0,.71,p.x));
  color += ink * .23*fold(-tail,.21) * (.27+.73*edge);
  color += foil * .17*fold(-tail+.06+.02*b,.13) * (1.-smoothstep(.0,.62,p.x));
  color += shadow * .19*fold(tail+.045+.01*b, .19) * edge;

  // Preserve a quiet field for the type, also in the two-column phone layout.
  float veil = smoothstep(.37,.70,p.y);
  color *= 1.-.52*veil*(1.-edge*.78);
  color *= 1.-.28*smoothstep(.33,.77,length(p-.5));
  color *= 1.-.28*smoothstep(1.7,2.1,aspect)*smoothstep(.4,.8,p.x);
  // Stable dither. Never animate the noise itself.
  float grain = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  gl_FragColor = vec4(color + (grain-.5)*.012,1.);
}`;

// Normalize the sleeve swatches so a white jacket never lights up the page.
function palette({id, palette = ['#666870','#404248','#888a90']}) {
  const values = palette.flatMap(hex => {
    const channels = hex.slice(1).match(/../g).map(x => parseInt(x, 16) / 255);
    const [r,g,b] = channels;
    const gain = Math.min(1.7, .49 / (.25*r + .6*g + .15*b + .12));
    return channels.map(x => x * gain);
  });
  const seed = [...id].reduce((n,c) => (n*31 + c.charCodeAt(0)) % 997, 0);
  return new Float32Array([...values, seed/498 - 1]);
}

function renderer(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, 'point');
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  const [ink, shadow, foil, shape, time, aspect] =
    ['ink','shadow','foil','shape','time','aspect'].map(key => gl.getUniformLocation(program, key));
  return (v, elapsed) => {
    gl.uniform3f(ink,v[0],v[1],v[2]);
    gl.uniform3f(shadow,v[3],v[4],v[5]);
    gl.uniform3f(foil,v[6],v[7],v[8]);
    gl.uniform1f(shape,v[9]);
    gl.uniform1f(time,elapsed);
    gl.uniform1f(aspect,gl.drawingBufferWidth/gl.drawingBufferHeight);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

export function createArt(record, reduce, sheet) {
  const canvas = document.createElement('canvas');
  canvas.id = 'art';
  canvas.setAttribute('aria-hidden','true');
  // Retain the last frame during gestures and in reduced motion. WebKit can
  // otherwise clear a stationary canvas on an orientation change.
  const gl = canvas.getContext('webgl', {
    powerPreference:'low-power', preserveDrawingBuffer:true,
    antialias:false, depth:false, stencil:false
  });
  if (!gl) return;
  let draw = renderer(gl);
  if (!draw) return;

  const colors = palette(record);
  let fade, held = false, seconds = 0, last = 0, frame, timer, sizeFrame;
  function stop() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    last = 0;
  }
  function tick(now) {
    if (!draw || held || sheet.open || document.hidden) return;
    const dt = last ? Math.min(150, Math.max(0, now - last)) : 0;
    seconds += dt / 1000;
    last = now;
    if (fade) {
      // On a slow device a delayed frame must not skip the whole dissolve.
      fade.elapsed += Math.min(dt, 80);
      const t = reduce.matches ? 1 : Math.min(1, fade.elapsed / 500);
      const mix = t*t*(3-2*t);
      for (let i=0; i<colors.length; i++) {
        colors[i] = fade.from[i] + mix * (fade.to[i] - fade.from[i]);
      }
      if (t === 1) fade = null;
    }
    draw(colors, seconds);
    if (reduce.matches) return;
    // Run at display cadence only for a change of album. Drift is subpixel.
    if (fade) frame = requestAnimationFrame(tick);
    else timer = setTimeout(() => { frame = requestAnimationFrame(tick); }, 60);
  }
  function resume() {
    stop();
    if (draw && !held && !sheet.open && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function resize() {
    if (!draw) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    // Broad soft gradients need no retina-sized framebuffer.
    const scale = Math.min(1, Math.sqrt(168000/(w*h)));
    const width = Math.round(w*scale), height = Math.round(h*scale);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    gl.viewport(0,0,canvas.width,canvas.height);
    draw(colors,seconds);
  }
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    stop();
    draw = null;
    canvas.hidden = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    draw = renderer(gl);
    canvas.hidden = !draw;
    resize();
    resume();
  });
  document.body.prepend(canvas);
  // Redraw after layout even if reduced motion has stopped the clock.
  new ResizeObserver(() => {
    cancelAnimationFrame(sizeFrame);
    sizeFrame = requestAnimationFrame(resize);
  }).observe(canvas);
  resize();
  reduce.addEventListener('change', resume);
  document.addEventListener('visibilitychange', resume);
  sheet.addEventListener('close', resume);
  resume();
  return {
    // Pin the exact mix already drawn when a gesture interrupts a change.
    hold() {
      held = true;
      stop();
    },
    pan(x) {
      canvas.style.transform = x ? 'translate3d(' + -1.2*x + '%,0,0) scale(' + (1+.036*Math.abs(x)) + ')' : '';
    },
    select(next) {
      if (record !== next || fade) {
        fade = { from:colors.slice(), to:palette(next), elapsed:0 };
        record = next;
      }
      held = false;
      resume();
    }
  };
}
