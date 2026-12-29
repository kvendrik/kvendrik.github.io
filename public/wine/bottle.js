// Bottle options and optional flat label artwork live in bottles.json.
// All measurements are millimetres. Rotate the geometry under stationary studio lights.
const tau = 2 * Math.PI;
const profiles = {
  burgundy: [[0,31],[.6,34],[1.8,36.6],[3.6,38.3],[6,39.3],[10,39.9],[16,40],
    [40,40],[100,40],[125,39.95],[140,39.5],[150,38.6],[160,37],[171,34.2],[183,30.1],
    [202,23.2],[214,19.5],[225,17.1],[237,15.5],[250,14.7],[268,14.1],[280,13.55]],
  bordeaux: [[0,29],[1,33],[3,36],[6,37.5],[11,38],[40,38],[145,38],[172,37.8],
    [183,36.6],[191,34],[199,29],[209,20],[214,16.3],[221,14.6],[235,14],[280,13.55]],
  flute: [[0,27],[1,30],[3,32.4],[9,33],[45,33],[110,33],[128,32.8],[154,31.4],
    [179,28.6],[203,24.3],[225,19.6],[248,15.7],[268,14.1],[280,13.55]]
};
const finishes = [
  [281,13.55],[281.5,13.7],[282,14.4],[282.8,14.8],[283.4,14.88],[289.9,14.8],
  [290.5,14.66],[291,14.2],[291.3,13.65],[291.8,13.55],[296.5,13.55],[297.7,13.4],
  [298.9,12.85],[299.6,12.05],[300,11.1],[300,10],[299.6,9.45],[298.8,9.2],[296,9.2]
];

// Smooth the shoulder with cubic Hermite interpolation while preserving the sharp lip.
function bodyRings(points) {
  const rings = [];
  const slope = i => {
    const [y0,r0] = points[Math.max(0,i-1)], [y1,r1] = points[Math.min(i+1,points.length-1)];
    return (r1-r0)/(y1-y0);
  };
  for (let i=0; i<points.length-1; ++i) {
    const [y,r] = points[i], [end,other] = points[i+1], h = end-y;
    const steps = Math.max(2, Math.ceil(h/3));
    for (let j=0; j<steps; ++j) {
      const t = j/steps, u = 1-t;
      rings.push([y+t*h, r+(other-r)*t*t*(3-2*t)+h*t*u*(slope(i)*u-slope(i+1)*t)]);
    }
  }
  return rings.concat([points.at(-1)],finishes);
}

function geometry({shape, label, frontWidth, frontHeight, frontBottom, neck}) {
  const vertices = [], indices = [];
  function revolve(rings, material, center=0, angle=tau) {
    const offset = vertices.length/8;
    const n = Math.ceil(192*angle/tau);
    for (let j=0; j<rings.length; ++j) {
      const [y,r] = rings[j];
      const prev = rings[Math.max(0,j-1)], next = rings[Math.min(rings.length-1,j+1)];
      const tilt = Math.atan2(prev[1]-next[1],next[0]-prev[0]);
      for (let i=0; i<=n; ++i) {
        const u = i/n, theta = center+(u-.5)*angle;
        const radius = r + (material === 0 ? .032*Math.sin(5*theta+.04*y) : 0);
        const v = [1,2,4].includes(material) ? (rings.at(-1)[0]-y)/(rings.at(-1)[0]-rings[0][0]) : y/300;
        vertices.push(radius*Math.sin(theta),y,radius*Math.cos(theta),theta,tilt,u,v,material);
        if (!i || !j) continue;
        const k = offset+j*(n+1)+i;
        indices.push(k-n-2,k-n-1,k, k-n-2,k,k-1);
      }
    }
  }
  const lines = profiles[shape], radius = lines.find(([y]) => y>=40)[1];
  const body = bodyRings(lines);
  revolve(body,0);
  revolve([[296,9.2],[296,.001]],3); // recessed cork
  revolve([[0,.001],[0,31]],0);
  // Real curved paper surfaces sit a fraction of a millimetre proud of the glass.
  if (label !== 'pending') {
    const arc = frontWidth ? frontWidth/radius : 3.02;
    const bottom = Number(frontBottom || 27);
    revolve([[bottom,radius+.18],[bottom+Number(frontHeight || 78),radius+.18]],1,0,arc);
  }
  revolve([[31,radius+.18],[96,radius+.18]],2,Math.PI,1.92);
  if (neck) {
    // Follow the sloping shoulder even under the die-cut vintage shield.
    const [low,high,arc] = {shield:[169,206,1.42],band:[250,258,tau],
      collar:[221,248,tau],line:[250,254,tau]}[neck];
    const stock = body.filter(([y])=>y>=low && y<=high).map(([y,r])=>[y,r+.2]);
    revolve(stock,4,0,arc);
  }
  return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}

const vertex = `#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec2 angles;
layout(location=2) in vec2 coords;
layout(location=3) in float part;
uniform vec2 size;
uniform vec3 camera;
uniform float angle;
out vec3 position;
out vec2 surface;
out vec2 uv;
flat out int material;
void main(){
  float c=cos(angle), s=sin(angle);
  position=vec3(point.x*c+point.z*s,point.y-150.,point.z*c-point.x*s);
  surface=angles;
  uv=coords;
  material=int(part);
  float span=max(320., 96.*size.y/size.x);
  gl_Position=vec4((position.xy+vec2(0.,2.))*2./span*vec2(size.y/size.x,1.),-position.z/100.,1.-position.z/1120.);
  gl_Position.xy=gl_Position.xy*camera.x+camera.yz*gl_Position.w;
}`;

const fragment = `#version 300 es
precision highp float;
in vec3 position;
in vec2 surface;
in vec2 uv;
flat in int material;
uniform sampler2D labelFront;
uniform sampler2D labelBack;
uniform sampler2D neckPrint;
uniform sampler2D grain;
uniform vec3 tint;
uniform vec3 foil;
uniform float angle;
out vec4 color;

float band(float x,float middle,float width,float blur){
  return 1.-smoothstep(width-blur,width+blur,abs(x-middle));
}

float noise(vec2 p){return texture(grain,p).r-.5;}
void main(){
  float y=position.y+150.;
  float phi=surface.x+angle;
  vec3 view=normalize(vec3(0.,-2.,1120.)-position);
  vec2 local=vec2(uv.x,y/300.);
  float fleck=noise(uv*vec2(3.0,5.));
  if(material==1 || material==2 || material==4){
    vec4 print=material==4 ? texture(neckPrint,uv) :
      (material==1 ? texture(labelFront,uv) : texture(labelBack,uv));
    if(print.a<.5) discard;
    vec3 stock=print.rgb;
    float edge=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
    // Horizontal fibres wander through the pressed paper.
    vec2 fiber=uv*vec2(.51,1.35);
    fiber.y+=.008*noise(uv*vec2(.19,.12));
    float tooth=textureLod(grain,fiber,0.).g-.5;
    float light=.80+.2*max(0.,cos(phi+.21))+.052*band(cos(phi),.0,.10,.10);
    light+=.068*tooth+.04*fleck+.03*(.5-uv.y);
    light+=.044*(1.-smoothstep(.0,.012,edge));
    color=vec4(stock*light,1.);
    return;
  }
  if(material==3){
    color=vec4(vec3(.44,.29,.16)*(1.+fleck*.55),1.);
    return;
  }

  // Variations in the mould, a fine seam and the little indexing dots on the heel.
  vec2 waves=texture(grain,local*vec2(.13,.21)).rg-.5;
  float seam=sin(surface.x-1.6);
  float ripples=sin(surface.x*27.+y*.05)*.002+sin(surface.x*13.-y*.04)*.003;
  vec2 pits=textureLod(grain,local*vec2(1.6,1.8),0.).gb-.5;
  float az=phi+ripples+.041*waves.x+.029*pits.x+.022*band(seam,0.,.014,.009);
  float slope=surface.y+.03*waves.y+.035*pits.y;
  vec2 cell=vec2(fract(uv.x*68.)-.5,(y-6.3)*.26);
  float stud=band(length(cell),0.,.21,.17)*step(.28,fract(uv.x*19.));
  az+=cell.x*stud;
  slope+=cell.y*stud;
  vec3 N=vec3(sin(az)*cos(slope),sin(slope),cos(az)*cos(slope));
  vec3 ray=reflect(-view,N);
  float face=clamp(dot(N,view),0.,1.);
  float fresnel=.042+.958*pow(1.-face,5.);
  float a=atan(ray.x,ray.z);
  float h=ray.y;
  float neck=smoothstep(202.,264.,y);
  float bottom=1.-smoothstep(8.,117.,y);
  float punt=1.-smoothstep(1.,8.,y);
  float shoulder=band(y,163.,40.,38.);

  // The bottle is filled to the base of the neck. Light through two layers of
  // glass darkens near the rim and underneath the paper.
  float meniscus=smoothstep(246.,249.,y+.7*sin(az*3.));
  float path=.14+.86*pow(face,.55);
  float trans=(.51+.54*shoulder+.09*sin(phi*4.8+.35))*path;
  trans*=1.-.86*bottom;
  trans*=1.-.89*band(y,66.,39.,12.);
  trans*=1.-.78*band(y,3.,.65,1.35);
  trans*=1.-.59*band(y,247.,1.4,1.);
  trans*=1.-.45*band(y,256.,3.2,1.4);
  trans*=1.-.82*band(y,280.,1.3,1.);
  trans*=1.-.76*band(y,291.7,.7,.8);
  trans+=neck*meniscus*(.19+.26*band(abs(sin(phi)),.49,.11,.15));
  trans+=neck*.16*band(abs(sin(phi)),.78,.045,.02);
  trans+=.25*band(y,2.4,.6,.35);
  trans+=.18*band(y,297.,1.9,.45);
  vec3 base=vec3(.032,.030,.021)+tint*trans;
  if(tint.r>.75){
    // Clear glass, pale gold wine and a raised punt, visible below the label.
    float rim=pow(1.-face,1.8);
    float inset=band(y,8.+18.*face*face,1.45,1.3);
    base=mix(vec3(.99,.835,.38),vec3(1.,.945,.755),.7*shoulder+.18*face+.22*meniscus);
    base+=.045*sin(phi*6.2)+.052*waves.x;
    base*=1.-.40*rim-.24*inset-.27*band(y,4.,1.45,1.4);
    base+=.19*band(y,14.+18.*face*face,3.,2.);
  }
  base+=vec3(.034,.026,.008)*smoothstep(.35,.91,abs(sin(phi)))*shoulder;
  base*=1.-.46*band(sin(phi),.91,.042,.054);
  base*=1.-.38*band(sin(phi),-.89,.018,.04);
  base*=1.-.57*punt;
  base+=vec3(.026,.026,.029)*bottom*(1.-punt);

  // Tall diffusers, black flags, a high window reflected in the shoulder and
  // narrow edge lights. Their directions stay fixed as the glass turns.
  float upper=band(h,.23,.80,.35);
  float key=band(a,-1.84,.22,.036)*upper;
  float broad=band(a,-.52,.17,.045)*band(h,.22,.19,.15);
  float strip=band(a,.82,.073,.02)*band(h,.24,.11,.08);
  float glint=band(a,.925,.015,.01)*band(h,.21,.10,.1);
  float left=band(a,-2.36,.063,.029)*upper;
  float right=band(a,2.28,.074,.05)*upper;
  float window=band(a,.01,.58,.033)*(1.-.96*band(a,.015,.087,.015));
  window*=1.-.67*band(y,288.,.32,.25);
  window*=.92*band(y,287.,7.3,1.6)+.76*band(y,296.,2.,.65);
  window+=.77*band(a,.58,.104,.04)*band(y,251.,30.,18.);
  window+=.34*band(a,.94,.03,.01)*neck;
  float skylight=band(h,.78,.145,.05)*band(a,-.88,.46,.12);
  float softness=band(a,-1.4,.54,.3)*.22+band(a,1.64,.52,.33)*.15;
  float light=key*(.34+1.24*band(h,.22,.21,.16))+.72*broad+strip*1.92+glint+left*.52+right*.24+softness;
  light+=window*2.15+skylight*.84+neck*.48*band(a,-.66,.08,.04);
  light+=band(a,-1.32,.085,.016)*band(h,.59,.31,.23)*.45;
  light+=.28*band(a,1.76,.045,.04)+.24*band(a,2.52,.11,.03);
  light+=band(a,.26,.18,.27)*bottom*.29;
  light*=1.-.55*punt;
  light+=.85*stud*max(0.,sin(az*2.));
  vec3 env=vec3(.88,.925,1.0)*light;
  env+=vec3(.78,.77,.71)*smoothstep(2.44,3.,abs(a));
  env+=vec3(.75,.63,.45)*max(0.,-h)*.25;
  vec3 reflected=env*(.19+1.15*fresnel);
  vec3 glass=base*(1.-fresnel)+reflected;
  glass+=.018*fleck+.019*waves.x+.011*pits.x;
  if (foil.r>=0. && y>247.){
    float roll=band(y,249.,.5,.4)+band(y,280.,1.,.7)+band(y,291.5,.7,.5);
    float sheen=band(a,-1.,.38,.25)+.6*band(a,.38,.26,.23);
    vec3 cap=foil*(.46+.47*face+.1*fleck+.13*waves.x)+.16*sheen+.28*reflected;
    if (foil.r-foil.b>.48) cap+=vec3(.44,.27,.11)*(sheen+.26*fleck+.22*pits.x);
    glass=cap*(1.-.52*roll);
  }
  glass*=1.-.84*band(y,0.,.9,.45);
  color=vec4(glass,1.);
}`;

// Generate a print-ready front and reverse texture. This is label artwork only,
// not a photograph of the glass. The mesh supplies curvature, shading and perspective.
function labelTexture(data, front) {
  const page = document.createElement('canvas');
  page.width = front ? 1200 : 800;
  page.height = front ? 780 : 680;
  const g = page.getContext('2d'), w = page.width, h = page.height;
  g.fillStyle = data.paper || (data.label === 'pearl' ? '#fff1df' : '#f6f1e7');
  g.fillRect(0,0,w,h);
  g.translate(w/2,0);
  g.textAlign = 'center';
  const ink = data.ink || (data.label === 'pearl' ? '#283c56' : '#24231f');
  function text(value,y,size,max,face='Instrument Serif',color=ink,skew=0) {
    if (!value) return;
    g.save();
    g.fillStyle = color;
    g.font = size + 'px "' + face + '", serif';
    g.translate(0,y);
    g.transform(1,0,skew,1,0,0);
    g.fillText(value,0,0,max);
    g.restore();
  }
  function rule(y,half) {
    g.fillStyle = ink;
    g.fillRect(-half,y,half*2,1.4);
  }
  if (front && data.label === 'pearl') {
    // Botanical sprig and a fine blue pen line, drawn to match the 2023 front.
    g.save();
    g.translate(0,164);
    g.strokeStyle = ink;
    g.lineWidth = 3.2;
    g.lineJoin = g.lineCap = 'round';
    g.stroke(new Path2D('M-28 55 Q4 27 9 -9 Q7 -27 -36 -37 M5 10 Q-6 2 -35 19 M8 -4 Q13 -22 27 -32 M8 -4 Q18 -6 46 -7 M-31 -35 q-28 1 -21 -16 q6 -5 16 2 q-2 -10 6 -5 q8 1 11 22 M-40 17 q-16 5 -11 14 q4 2 6 0 q8 10 14 -14 M-31 -35 l-13 -10 M-37 18 l-7 10'));
    g.fillStyle = ink;
    g.fill(new Path2D('M10 -4Q30 -25 49 -6Q30 6 10 -4M10 -6 Q7 -36 32 -39Q31 -24 10 -6M3 -12Q-24 -6 -37 -24Q-17 -24 3 -12'));
    g.restore();
    g.save();
    g.scale(1.13,1);
    g.translate(-153,298);
    g.strokeStyle='#687da5';
    g.lineWidth=2.3;
    g.lineJoin=g.lineCap='round';
    g.stroke(new Path2D('M0 5Q15 -15 15 -35Q6 -29 9 -20 Q34 -31 17 -35 M10 -14 Q14 -20 20 -3T31 -3 Q24 4 31 4T32 -8 Q35 -5 41 -5 L49 -11Q42 -7 49 -2T41 4 Q57 3 62 -7 Q51 -5 57 3L65 -3Q67 7 76 -7Q97 -46 88 -32L74 0Q82 7 91 -4Q88 5 103 1Q112 -12 100 -3Q99 6 132 3 M94 -13l1 -2 M161 -24C169 -47 128 -25 136 -3Q141 7 157 0L167 -6Q162 7 177 -4Q176 5 185 -1L186 -10L189 -2Q192 -10 199 -6 M212 -23L209 5M201 -8L223 -9 M228 -6Q223 6 234 0 M231 -16l1 -2 M242 1L244 -6L246 2Q254 -8 260 0T307 3'));
    g.restore();
    g.save();
    g.scale(1.19,1);
    text(data.wine,457,87,530,'Instrument Serif',ink,-.21);
    g.restore();
    text(data.vintage?.split('').join(' '),652,32,158,'Allo','#576d96');
  } else {
    // Simplified back design with the journal's known facts.
    text(data.winery,104,64,620);
    text([data.wine,data.vintage].filter(Boolean).join('  ·  '),185,44,632,'Instrument Serif',ink,-.14);
    rule(230,296);
    text((data.grapes || data.type || '').replaceAll(';',','),327,31,570,'Allo');
    text([data.region,data.country].filter(Boolean).join('  ·  '),393,33,570,'Allo');
    rule(488,296);
    text(data.label === 'pearl' ? 'LANDWEIN DER MOSEL' : 'KVENDRIK.COM / WINE',561,24,532,'Space Mono');
    if (data.label === 'pearl') text('750 ml      12.5% vol.',616,20,540,'Space Mono');
  }
  return page;
}

function neckTexture(data) {
  if (!data.neck) return new ImageData(1,1);
  const c=document.createElement('canvas');
  c.width=512;
  c.height=data.neck==='shield' ? 512 : 56;
  const g=c.getContext('2d');
  g.textAlign='center';
  if (data.neck==='shield') {
    const shield=new Path2D('M256 12 L493 103 Q486 341 256 499 Q26 341 19 103 Z');
    g.fillStyle=data.paper;
    g.fill(shield);
    g.translate(256,256);
    g.scale(.9,.9);
    g.translate(-256,-256);
    g.strokeStyle=g.fillStyle=data.ink;
    g.lineWidth=4;
    g.stroke(shield);
    g.font='110px Georgia, serif';
    g.fillText(data.vintage,256,292);
  } else {
    g.fillStyle=data.neck==='line' ? '#354436' : '#fffaf0';
    g.fillRect(0,0,512,56);
    if (data.neck==='band') {
      g.fillStyle='#242123';
      g.font='small-caps 28px Georgia, serif';
      g.fillText(data.winery,256,37,206);
    }
  }
  return c;
}

// One WebGL surface and shader program for the whole page. Each visible
// bottle keeps its last frame, so idle bottles need no animation loop.
const surface = document.createElement('canvas');
const gl = surface.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
let shared;
surface.addEventListener('webglcontextlost',event=>{ event.preventDefault(); shared=null; });

function studio() {
  const program = gl.createProgram();
  for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,0);
  const uni = name => gl.getUniformLocation(program,name);
  ['labelFront','labelBack','grain','neckPrint'].forEach((name,i)=>gl.uniform1i(uni(name),i));
  const noise = new ImageData(256,256);
  let seed = 937;
  for (let i=0; i<noise.data.length; ++i) {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    noise.data[i] = i%4===3 ? 255 : seed>>>24;
  }
  return {uni,grain:texture(noise,true)};
}

function texture(source,repeat=false) {
  const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  if (!repeat) for (const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) {
    gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  }
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  return tex;
}

function renderer(canvas,data,frontArt,backArt) {
  const {uni,grain}=shared ||= studio();
  const output=canvas.getContext('2d');
  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  const model = geometry(data);
  function buffer(target,array) {
    gl.bindBuffer(target,gl.createBuffer());
    gl.bufferData(target,array,gl.STATIC_DRAW);
  }
  buffer(gl.ARRAY_BUFFER,model.vertices);
  buffer(gl.ELEMENT_ARRAY_BUFFER,model.indices);
  for (const [i,n,start] of [[0,3,0],[1,2,3],[2,2,5],[3,1,7]]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,start*4);
  }
  const size = uni('size'), angle = uni('angle'), camera = uni('camera');
  const tint = uni('tint'), cap = uni('foil');
  const colors = { olive:[.266,.215,.014], forest:[.032,.043,.039], amber:[.41,.19,.022], clear:[.81,.72,.46] };
  const foil = data.foil ? data.foil.slice(1).match(/../g).map(pair=>parseInt(pair,16)/255) : [-1,0,0];
  const textures = [texture(frontArt || new ImageData(1,1)),texture(backArt || labelTexture(data,false)),grain,texture(neckTexture(data))];
  return {
    render(turn,zoom,x,y) {
      const {width:w,height:h}=canvas;
      if (surface.width<w) surface.width=w;
      if (surface.height<h) surface.height=h;
      gl.bindVertexArray(vao);
      textures.forEach((tex,i)=>{
        gl.activeTexture(gl.TEXTURE0+i);
        gl.bindTexture(gl.TEXTURE_2D,tex);
      });
      gl.uniform3fv(tint,colors[data.glass]);
      gl.uniform3fv(cap,foil);
      gl.viewport(0,0,w,h);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(size,w,h);
      gl.uniform1f(angle,turn%tau);
      gl.uniform3f(camera,zoom,x,y);
      gl.drawElements(gl.TRIANGLES,model.indices.length,gl.UNSIGNED_SHORT,0);
      output.globalCompositeOperation='copy';
      output.drawImage(surface,0,surface.height-h,w,h,0,0,w,h);
    }
  };
}

async function mount(table) {
  const canvas = table.querySelector('canvas'), slot = table.parentNode;
  const tools = table.querySelector('.turn-tools'), still = table.querySelector('.bottle-still');
  const dialog = slot.querySelector('.bottle-dialog'), expand = slot.querySelector('.enlarge');
  const data = table.dataset;
  const center = tools.querySelector('.spin-action');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  // Decode before showing the bottle so a slow or broken texture can never
  // briefly show another label. Keep the same sources for WebGL restoration.
  async function artwork(path) {
    if (!path) return;
    const image = new Image();
    image.src = '/wine/' + path;
    try {
      await image.decode();
      if (!gl || Math.max(image.naturalWidth,image.naturalHeight) <= gl.getParameter(gl.MAX_TEXTURE_SIZE)) return image;
    } catch { /* Leave the paper off the model when the file is unreadable. */ }
    console.warn('Bottle label unavailable',path);
  }
  const fonts = ['38px "Instrument Serif"','16px "Allo"','12px "Space Mono"'];
  const [frontFile,backArt] = await Promise.all([artwork(data.front), artwork(data.back),
    Promise.allSettled(fonts.map(f=>document.fonts.load(f)))]);
  const frontArt = data.label === 'pearl' ? labelTexture(data,true) : frontFile;
  if (!frontArt) {
    data.label = 'pending';
    still.querySelector('image')?.remove();
    table.querySelector('.label-status').hidden = false;
  } else if (data.label === 'pearl') {
    const img = document.createElementNS(still.namespaceURI,'image');
    for (const [k,v] of Object.entries({x:10,y:201,width:80,height:78,preserveAspectRatio:'none',href:frontArt.toDataURL()})) img.setAttribute(k,v);
    still.append(img);
  }
  if (!gl) return;
  const ground = table.querySelector('.ground');
  const front = tools.querySelector('[data-face="front"]'), back = tools.querySelector('[data-face="back"]');
  let model, turn=0, spin=0, frame=0, targetFace=null, drag=null, pinch=null;
  let zoom=1, panX=0, panY=0, width=0, height=0, span=320;
  let wheelFrame=0, wheelGoal=1, lastWheel=-Infinity;
  function paint() {
    frame=0;
    if (!model || canvas.hidden || !width || !height) return;
    model.render(turn,zoom,2*panX/width,-2*panY/height);
    const degrees = (Math.round(turn*360/tau)%360+360)%360;
    const action = zoom>1 ? 'Fit' : '360°';
    if (center.textContent !== action) {
      center.textContent = action;
      center.setAttribute('aria-label',zoom>1 ? 'Reset zoom' : 'Spin bottle once');
    }
    center.disabled=motion.matches && zoom===1;
    front.setAttribute('aria-pressed',degrees===0);
    back.setAttribute('aria-pressed',degrees===180);
    canvas.setAttribute('aria-valuenow',degrees);
    const face=degrees===0 ? (frontArt ? 'Front label' : 'Front label pending') : degrees===180 ? 'Back label' : degrees+' degrees';
    canvas.setAttribute('aria-valuetext',face+', '+Math.round(zoom*100)+'% zoom');
  }
  function repaint() {
    if (!frame) frame=requestAnimationFrame(paint);
  }
  // Coordinates are CSS pixels relative to the centre of the model viewport.
  // Keep the glass centred until it fills the available width.
  function setView(scale,x,y) {
    zoom=scale;
    const limitX=Math.max(0,42*height*zoom/span-width/2);
    const limitY=height*(zoom-1)/2;
    panX=Math.max(-limitX,Math.min(limitX,x));
    panY=Math.max(-limitY,Math.min(limitY,y));
    canvas.toggleAttribute('data-zoomed',zoom>1);
    const floor=panY+(zoom-1)*height*150.8/span;
    ground.style.transform='translateX(-50%) translate('+panX+'px,'+floor+'px) scale('+zoom+')';
    repaint();
  }
  const clampZoom = value => value<1.005 ? 1 : Math.min(5,value);
  function zoomAt(value,x,y) {
    const scale=clampZoom(value), ratio=scale/zoom;
    setView(scale,x-(x-panX)*ratio,y-(y-panY)*ratio);
  }
  function stopWheel() {
    cancelAnimationFrame(wheelFrame);
    wheelFrame=0;
  }
  function fit() {
    stopWheel();
    setView(1,0,0);
  }
  function resize() {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 3, 2400/h, 2800/w);
    if (canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
      canvas.width=Math.round(w*ratio);
      canvas.height=Math.round(h*ratio);
    }
    span=Math.max(320,96*h/w);
    table.style.setProperty('--floor', ((.5-150.8/span)*100)+'%');
    table.style.setProperty('--bottle-shadow', (h*154/span)+'px');
    const change=height ? h/height : 1;
    width=w;
    height=h;
    setView(zoom,panX*change,panY*change);
  }
  function ready() {
    model = renderer(canvas,data,frontArt,backArt);
    canvas.hidden=tools.hidden=false;
    if (expand) expand.hidden=false;
    still.setAttribute('hidden','');
    resize();
  }
  function stop() {
    cancelAnimationFrame(spin);
    spin=0;
    targetFace=null;
  }
  function rotate(delta, duration=420, easeOut=false) {
    stop();
    if (motion.matches || Math.abs(delta)<.001) { turn+=delta; repaint(); return; }
    const start=performance.now(), from=turn;
    function tick(now) {
      const t = Math.max(0,Math.min(1,(now-start)/duration));
      turn=from+delta*(easeOut ? 1-(1-t)**3 : .5-.5*Math.cos(t*Math.PI));
      if (t===1) targetFace=null;
      repaint();
      spin=t<1 ? requestAnimationFrame(tick) : 0;
    }
    spin=requestAnimationFrame(tick);
  }
  // The labels have fixed positions, even after multiple manual revolutions.
  // Stop any coast and take the shortest arc from the current rendered angle.
  function showFace(face) {
    if (targetFace===face) return;
    drag=null;
    const distance=(face==='front' ? 0 : Math.PI)-turn;
    let delta=Math.atan2(Math.sin(distance),Math.cos(distance));
    if (Math.abs(Math.abs(delta)-Math.PI)<1e-6) delta=face==='front' ? -Math.PI : Math.PI;
    rotate(delta,155+245*Math.abs(delta)/Math.PI);
    if (spin) targetFace=face;
  }
  front.onclick=()=>showFace('front');
  back.onclick=()=>showFace('back');
  center.onclick=()=>zoom>1 ? fit() : rotate(tau,1450);
  motion.addEventListener('change',()=>{ stop(); stopWheel(); repaint(); });
  canvas.addEventListener('keydown',e=>{
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    switch(e.key) {
      case 'Enter': case ' ': openViewer(); break;
      case 'Home': case 'ArrowLeft': case 'ArrowDown': showFace('front'); break;
      case 'End': case 'ArrowRight': case 'ArrowUp': showFace('back'); break;
      case '+': case '=': case '-': {
        stopWheel();
        // Aim keyboard zoom at the centre of the actual label.
        const mid=Math.cos(turn)<0 ? 63.5 : Number(data.frontBottom || 27)+Number(data.frontHeight || 78)/2;
        zoomAt(zoom*(e.key==='-' ? .8 : 1.25),0,height*(148-mid)*1.5/span);
        break;
      }
      case '0': fit(); break;
      default: return;
    }
    e.preventDefault();
  });

  // Wheel and trackpad zoom stay local to the model. Once fitted, ordinary
  // downward scrolling continues through the page, outside the full-screen view.
  canvas.addEventListener('wheel',e=>{
    if (!e.deltaY || pinch || !e.cancelable) return;
    if (!dialog.open && !e.ctrlKey && zoom===1 && !wheelFrame && e.deltaY>0 && e.timeStamp-lastWheel>150) return;
    e.preventDefault();
    lastWheel=e.timeStamp;
    const unit=e.deltaMode===1 ? 16 : e.deltaMode===2 ? height : 1;
    const change=Math.max(-.55,Math.min(.55,-e.deltaY*unit*(e.ctrlKey ? .01 : .0025)));
    const x=e.offsetX-width/2, y=e.offsetY-height/2;
    wheelGoal=clampZoom((wheelFrame ? wheelGoal : zoom)*Math.exp(change));
    stopWheel();
    if (motion.matches || e.ctrlKey || Math.abs(change)<.06) {
      zoomAt(wheelGoal,x,y);
      return;
    }
    const from=zoom, start=performance.now();
    function tick(now) {
      const t=Math.max(0,Math.min(1,(now-start)/130));
      zoomAt(t===1 ? wheelGoal : from+(wheelGoal-from)*(1-(1-t)**3),x,y);
      wheelFrame=t<1 ? requestAnimationFrame(tick) : 0;
    }
    wheelFrame=requestAnimationFrame(tick);
  },{passive:false});

  // Keep the point between both fingers fixed on the label, even while the
  // midpoint moves. Ending a pinch must never fling the bottle.
  function fingers(touches) {
    const a=touches[0], b=touches[1], rect=canvas.getBoundingClientRect();
    return {
      x:(a.clientX+b.clientX)/2-rect.left-rect.width/2,
      y:(a.clientY+b.clientY)/2-rect.top-rect.height/2,
      distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
    };
  }
  function startPinch(e) {
    if (e.targetTouches.length<2) { pinch=null; return; }
    if (e.cancelable) e.preventDefault();
    stop();
    stopWheel();
    drag=null;
    pinch={...fingers(e.targetTouches),zoom,panX,panY};
  }
  canvas.addEventListener('touchstart',startPinch,{passive:false});
  canvas.addEventListener('touchmove',e=>{
    if (!pinch || e.targetTouches.length<2) return;
    if (e.cancelable) e.preventDefault();
    const pair=fingers(e.targetTouches);
    const scale=clampZoom(pinch.zoom*pair.distance/pinch.distance);
    const ratio=scale/pinch.zoom;
    setView(scale,pair.x-(pinch.x-pinch.panX)*ratio,pair.y-(pinch.y-pinch.panY)*ratio);
  },{passive:false});
  for (const type of ['touchend','touchcancel']) canvas.addEventListener(type,startPinch);
  canvas.addEventListener('pointerdown', e=>{
    if (!e.isPrimary || e.button!==0 || pinch) return;
    stop();
    stopWheel();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,speed:0,distance:0};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e=>{
    if (e.pointerId!==drag?.id || pinch) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y, dt=Math.max(1,e.timeStamp-drag.time);
    drag.distance+=Math.hypot(dx,dy);
    const delta=dx*Math.PI/Math.max(102,height*.31*zoom);
    turn+=delta;
    if (zoom>1) setView(zoom,panX,panY+dy);
    drag.speed = .42*drag.speed + .58*delta/dt;
    drag.time=e.timeStamp;
    drag.x=e.clientX;
    drag.y=e.clientY;
    repaint();
  });
  function release(e) {
    if (e.pointerId!==drag?.id) return;
    const tap=e.type==='pointerup' && drag.distance<6 && !dialog.open;
    const speed = e.type==='pointerup' && e.timeStamp-drag.time<75 ? drag.speed : 0;
    drag=null;
    if (tap) {
      if (zoom===1) openViewer();
      else if (!expand) fit();
      return;
    }
    if (!motion.matches && Math.abs(speed)>.001) rotate(Math.max(-1.3,Math.min(1.3,speed*85)),255,true);
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,release);
  function openViewer() {
    if (dialog.open) return;
    stop();
    drag=pinch=null;
    slot.style.minHeight=slot.offsetHeight+'px';
    dialog.append(table);
    dialog.showModal();
    fit();
    resize();
  }
  if (expand) expand.onclick=openViewer;
  dialog.querySelector('.exit-bottle').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    stop();
    surface.width=surface.height=1;
    slot.prepend(table);
    slot.style.minHeight='';
    drag=pinch=null;
    fit();
    resize();
    if (!canvas.hidden) (expand || canvas).focus({preventScroll:true});
  });
  surface.addEventListener('webglcontextlost',()=>{
    stop();
    stopWheel();
    drag=pinch=null;
    model=null;
    if (dialog.open) dialog.close();
    canvas.hidden=tools.hidden=true;
    if (expand) expand.hidden=true;
    still.removeAttribute("hidden");
  });
  surface.addEventListener('webglcontextrestored',ready);
  if (!gl.isContextLost()) ready();
  new ResizeObserver(resize).observe(table.querySelector('.stage'));
}

const start = table => mount(table).catch(error=>console.warn('Bottle preview unavailable',error));
const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) if (isIntersecting) {
    observer.unobserve(target);
    start(target);
  }
},{rootMargin:'320px'});
for (const table of document.querySelectorAll('.turntable')) {
  if (observer && table.closest('.shelf')) observer.observe(table);
  else start(table);
}
