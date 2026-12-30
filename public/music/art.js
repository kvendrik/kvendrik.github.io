// Album and vinyl pigments on the record shelf.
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

vec3 original() {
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
  return color;
}

// The same field travels with the paint at every scale. The texture is
// periodic, so drifting through the field never requires a reset or a cut.
uniform sampler2D field;
uniform vec3 wax, tint;
uniform float style, previous, blend;
vec2 noiseAt(vec2 p) { return texture2D(field,p).rg - .5; }
vec2 pigment(vec2 p) {
  vec2 low = noiseAt(p * .032);
  vec2 mid = noiseAt(p * .083 + low*.052);
  return low + mid*.38 + noiseAt(p*.21 + mid*.09)*.15;
}
vec2 rotateAt(vec2 p, vec2 center, float amount, float radius) {
  vec2 d = p-center;
  float angle = amount*exp(-dot(d,d)/(radius*radius));
  float c=cos(angle), s=sin(angle);
  return center + mat2(c,s,-s,c)*d;
}

// Stir two broad deposits in opposite directions, like a palette knife
// pulling adjoining pigments through one another.
vec3 oil(vec2 p, vec2 motion, float t) {
  vec2 q = p + .047*pigment(p*1.25 + .22*motion);
  q = rotateAt(q, vec2(.43,.16)+motion*.082, 3.1+.44*sin(t*.79), .30);
  q = rotateAt(q, vec2(.60,.88)-motion*.113, -3.25+.42*cos(t), .36);
  q = rotateAt(q, vec2(.015,.68)+motion.yx*.067, 2.8, .245);
  vec2 stain = pigment(q*1.7 + .28*motion.yx);
  float boundary = q.x + .13*(q.y-.4) + stain.x*.12 + .044*sin(t*.76+shape);
  float depth = q.y - .24*q.x + .19*stain.y;
  vec3 left = mix(shadow,ink,.18+.82*smoothstep(-.27,.15,depth));
  vec3 right = mix(wax,tint,.64*smoothstep(.03,.46,depth)*(1.-smoothstep(.60,1.1,depth)));
  vec3 paint = mix(left,right,smoothstep(.39,.58,boundary));
  paint = mix(paint,foil,.44*smoothstep(.54,.78,boundary)*smoothstep(.17,.48,depth));
  float body = .73 + .24*stain.y + .16*sin(10.*depth+stain.x);
  float wet = 1.-smoothstep(.003,.084,abs(boundary-.49));
  paint = mix(paint, .52*foil+.48*tint, wet*.32);
  return paint*body;
}

// Suspended pigment blooms outward through damp paper. Broken edges
// come from the same drifting field as the interiors of the pools.
vec3 bloom(vec2 p, vec2 motion, float t) {
  vec2 mist = pigment(.98*p+.21*motion);
  vec2 q = p + .155*mist;
  vec2 grain = pigment(q*3.1+.18*motion.yx);
  float a = length((q-vec2(.24,.23)-motion*.095)*vec2(.91,1.14))-.36;
  float b = length((q-vec2(.79,.12)+motion.yx*.092)*vec2(1.11,.84))-.32;
  float c = length((q-vec2(.47,.90)+motion*.12)*vec2(.74,1.11))-.36;
  vec3 paint = shadow * .52;
  paint = mix(paint,ink,1.-smoothstep(-.25,.12,a+.035*grain.x));
  paint = mix(paint,mix(foil,tint,.45),.77*(1.-smoothstep(-.24,.08,c+.05*grain.y)));
  paint = mix(paint,wax,.91*(1.-smoothstep(-.16,.11,b+.044*grain.y)));
  float dust = 1.-smoothstep(.005,.041,abs(b+.027*grain.y));
  paint = mix(paint,tint,.24*dust);
  return paint*(.72+.29*mist.x+.27*grain.y+.14*grain.x);
}

// Poured acrylic. Uneven round islands of one colour float in the other.
vec3 pour(vec2 p, vec2 motion, float t) {
  vec2 q = rotateAt(p,vec2(.48,.28)+.08*motion,-1.62,.49);
  q = rotateAt(q,vec2(.36,.86)-.09*motion.yx,2.38,.36);
  vec2 streak = pigment(q + .18*motion);
  q += .095*streak;
  float d = q.y + .36*q.x + .15*cos(6.6*q.x + t*.65) + .032*streak.y;
  vec2 cells = noiseAt(q*.05 + .009*motion.yx);
  float pool = .54*sin(6.9*d+.64) + cells.r*.92 + .4*streak.y;
  float rim = 1.-smoothstep(.018,.14,abs(pool+.04));
  vec3 paint = mix(shadow,ink,.56+.42*sin(q.y*7.+streak.x));
  paint = mix(paint,mix(wax,tint,smoothstep(.1,.64,cells.g+.14)),smoothstep(-.18,.15,pool));
  paint = mix(paint,foil,.35*rim);
  return paint * (.73+.24*cells.g+.24*streak.x);
}

vec3 artwork(float kind) {
  if (kind > 2.5) return original();
  float t = time*(kind < .5 ? .105 : .135);
  vec2 motion = vec2(sin(t+shape*.83), cos(t*.91+shape*.72));
  vec2 span = vec2(clamp(aspect,.83,1.48),clamp(1./aspect,.91,1.48));
  vec2 p = (uv - vec2(.5,.16))*span + vec2(.5,.16);
  p.y -= .43*(span.y-1.)*smoothstep(.24,.86,uv.y);
  p += .063*vec2(cos(.72*t+.4+shape),sin(.89*t-.12));
  p.x += shape*.063;
  vec3 paint;
  if (kind < .5) paint=oil(p,motion,t);
  else if (kind < 1.5) paint=bloom(p,motion,t);
  else paint=pour(p,motion,t);
  float edge=smoothstep(.12,.59,abs(uv.x-.5));
  float light=1.-.67*smoothstep(.20,.69,uv.y) + .24*edge;
  light+=.22*smoothstep(.74,.97,uv.y);
  light*=1.-.41*smoothstep(.43,.77,length(uv-.5));
  light*=1.-.62*smoothstep(1.7,2.1,aspect)*smoothstep(.42,.77,uv.x);
  return vec3(.032,.034,.042) + .73*paint*light;
}

void main() {
  vec3 color=artwork(style);
  if (blend < 1.) color=mix(artwork(previous),color,blend);
  float grain=texture2D(field,gl_FragCoord.xy/256.).b;
  gl_FragColor=vec4(color + (grain-.5)*.021,1.);
}
`;

// Pick a stable patch of the field for each sleeve and interpolate to it
// without changing the speed or phase of the fluid when an album snaps.
function palette({id, palette: cover, vinylPalette: disc}) {
  const values = [...cover,...(disc ?? cover.slice(0,2))].flatMap(hex => {
    const channels = hex.slice(1).match(/../g).map(x => parseInt(x, 16) / 255);
    const [r,g,b] = channels;
    const gain = Math.min(1.7, .49 / (.25*r + .6*g + .15*b + .12));
    return channels.map(x => x * gain);
  });
  const seed = [...id].reduce((n,c) => (n*31 + c.charCodeAt(0)) % 997, 0);
  return new Float32Array([...values, seed/498 - 1]);
}

// A small tile of smoothly interpolated random vectors. Building it once
// keeps the shader inexpensive and avoids shimmering noise on moving edges.
function makeField(gl) {
  const size=256;
  let seed=846;
  const grid=Uint8Array.from({length:64*64*2}, () => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed>>>24;
  });
  const data = new Uint8Array(size*size*4);
  const at=(x,y,k) => grid[2*((x&63)+64*(y&63))+k];
  const curve=t=>t*t*(3-2*t);
  for (let y=0;y<size;y++) {
    const j=y>>2, v=curve((y%4)/4);
    for (let x=0;x<size;x++) {
      const i=x>>2, u=curve((x%4)/4);
      // An independent grain channel breaks up banding on dark gradients.
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      data[4*(y*size+x)+2]=seed>>>24;
      for (let k=0;k<2;k++) {
        const a=at(i,j,k)*(1-u)+at(i+1,j,k)*u;
        const b=at(i,j+1,k)*(1-u)+at(i+1,j+1,k)*u;
        data[4*(y*size+x)+k]=a*(1-v)+b*v;
      }
    }
  }
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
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
  makeField(gl);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, 'point');
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  const [ink, shadow, foil, wax, tint, shape, time, aspect, style, previous, blend] =
    ['ink','shadow','foil','wax','tint','shape','time','aspect','style','previous','blend'].map(key => gl.getUniformLocation(program, key));
  return (v, elapsed, mode, old, progress) => {
    gl.uniform3f(ink,v[0],v[1],v[2]);
    gl.uniform3f(shadow,v[3],v[4],v[5]);
    gl.uniform3f(foil,v[6],v[7],v[8]);
    gl.uniform3f(wax,v[9],v[10],v[11]);
    gl.uniform3f(tint,v[12],v[13],v[14]);
    gl.uniform1f(style,mode);
    gl.uniform1f(previous,old);
    gl.uniform1f(blend,progress);
    gl.uniform1f(shape,v[15]);
    gl.uniform1f(time,elapsed);
    gl.uniform1f(aspect,gl.drawingBufferWidth/gl.drawingBufferHeight);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}


const styles = ['oil','bloom','pour','art'];
function comparison(initial, change) {
  const group = document.createElement('div');
  group.id='compare';
  group.className='glass';
  group.setAttribute('role','group');
  group.setAttribute('aria-label','Background style');
  for (const [i,name] of ['Oil','Bloom','Pour','Original'].entries()) {
    const button=document.createElement('button');
    button.type='button';
    button.textContent=name;
    button.setAttribute('aria-pressed',String(initial===i));
    button.onclick=()=>{
      if (button.getAttribute('aria-pressed')==='true') return;
      for (const item of group.children) item.setAttribute('aria-pressed',String(item===button));
      const url=new URL(location.href);
      url.searchParams.set('bg',styles[i]);
      history.replaceState(null,'',url);
      change(i);
    };
    group.append(button);
  }
  document.body.append(group);
}

export function createArt(record, reduce, background, compare) {
  const canvas = document.createElement('canvas');
  canvas.id = 'art';
  canvas.setAttribute('aria-hidden','true');
  // WebKit can clear a stationary canvas on an orientation change.
  const gl = canvas.getContext('webgl', {
    powerPreference:'low-power', preserveDrawingBuffer:true,
    antialias:false, depth:false, stencil:false
  });
  if (!gl) return;
  let draw = renderer(gl);
  if (!draw) return;

  const colors = palette(record);
  let style=Math.max(0,styles.indexOf(background)), previous=style, blend=1;
  let requested=style;
  let fade, held=false, seconds=0, last=0, frame=0, sizeFrame;
  const smooth=t=>t*t*(3-2*t);
  const render=()=>draw(colors,seconds,style,previous,smooth(blend));

  // The flow clock belongs to the page. A gesture pins only the pigment
  // mix. It never resets the flow, even if it interrupts a colour change.
  function schedule() {
    if (!frame && draw && !document.hidden) frame=requestAnimationFrame(tick);
  }
  function tick(now) {
    frame=0;
    if (!draw || document.hidden) return;
    const dt=last ? Math.max(0,now-last) : 0;
    const moving=!reduce.matches;
    if (moving) schedule();
    // About 30 fps at rest. Follow the display during a short dissolve.
    if (moving && last && (!fade || held) && blend===1 && dt<31) return;
    if (moving) seconds+=Math.min(dt,250)/1000;
    last=now;
    const step=moving ? Math.min(dt,80) : 500;
    if (fade && !held) {
      fade.elapsed+=step;
      const t=smooth(Math.min(1,fade.elapsed/500));
      for(let i=0;i<colors.length;i++) colors[i]=fade.from[i]+t*(fade.to[i]-fade.from[i]);
      if (t===1) fade=null;
    }
    if ((!moving || blend===1) && style!==requested) {
      previous=style;
      style=requested;
      blend=0;
    }
    blend=Math.min(1,blend+step/280);
    render();
  }
  function restart() {
    cancelAnimationFrame(frame);
    frame=last=0;
    schedule();
  }
  function resize() {
    if (!draw) return;
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!w || !h) return;
    const scale=Math.min(1, Math.sqrt(190000/(w*h)));
    const width=Math.round(w*scale),height=Math.round(h*scale);
    if (canvas.width!==width) canvas.width=width;
    if (canvas.height!==height) canvas.height=height;
    gl.viewport(0,0,width,height);
    render();
  }
  canvas.addEventListener('webglcontextlost', e=>{
    e.preventDefault();
    draw=null;
    canvas.hidden=true;
    restart();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    draw=renderer(gl);
    canvas.hidden=!draw;
    resize();
    restart();
  });
  document.body.prepend(canvas);
  new ResizeObserver(()=>{
    cancelAnimationFrame(sizeFrame);
    sizeFrame=requestAnimationFrame(resize);
  }).observe(canvas);
  resize();
  reduce.addEventListener('change',restart);
  document.addEventListener('visibilitychange',restart);
  addEventListener('pageshow',restart);
  if(compare) comparison(style,next=>{
    requested=next;
    // Reverse in place on a second tap. If a third style is requested,
    // let the current dissolve finish before blending in the latest one.
    if (blend<1 && next===previous) {
      [style,previous]=[previous,style];
      blend=1-blend;
    }
    schedule();
  });
  schedule();
  return {
    hold() { held=true; },
    pan(x) {
      canvas.style.transform=x?'translate3d('+ -1.2*x+'%,0,0) scale('+(1+.036*Math.abs(x))+')':'';
    },
    select(next) {
      if (record!==next || fade) {
        fade={from:colors.slice(),to:palette(next),elapsed:0};
        record=next;
      }
      held=false;
      schedule();
    }
  };
}
