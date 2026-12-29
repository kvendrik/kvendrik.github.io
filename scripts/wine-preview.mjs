// Offline art export. Run "node scripts/wine-preview.mjs" with Playwright Core,
// Chromium and FFmpeg installed. Set CHROME to use an existing executable.
// The production build uses the committed assets and needs no browser.
// The poster is frame zero of the loop, with the title in the square crop.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright-core');
const root = 'public/wine';

const frames = mkdtempSync(join(tmpdir(),'wine-motion-'));
const fps=30, count=fps*6;
const glass = readFileSync('scripts/wine-template.html','utf8').match(/<svg class="glass"[^>]*>[\s\S]*?<\/svg>/)[0]
  .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="510" height="600" ')
  .replaceAll('currentColor','#271811').replace('fill="#271811"','fill="#762038"')
  .replace('var(--paper)','#fff2de').replace('stroke-width="1.7"','stroke-width="2.6"');
const browser=await chromium.launch({
  executablePath:process.env.CHROME || undefined, args:['--enable-unsafe-swiftshader']
});
try {
  const page=await browser.newPage();
  const face=(name,path)=>'@font-face{font-family:"'+name+'";src:url(data:font/woff2;base64,'+
    readFileSync('public/investing/fonts/'+path+'-latin.woff2').toString('base64')+')}';
  await page.setContent('<style>'+face('Instrument Serif','instrument-serif-400-normal')+
    face('Space Mono','space-mono-400-normal')+'</style>');
  await page.addScriptTag({content:readFileSync(root+'/bottle.js','utf8')});
  await page.evaluate(async svg=>{
    const mark=new Image();
    mark.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    await Promise.all([mark.decode(),document.fonts.load('300px "Instrument Serif"'),document.fonts.load('34px "Space Mono"')]);
    function canvas(width,height) {
      return Object.assign(document.createElement('canvas'),{width,height});
    }
    const label=canvas(2400,1560), g=label.getContext('2d');
    g.scale(2,2);
    g.fillStyle='#fff4dd';
    g.fillRect(0,0,1200,780);
    g.textAlign='center';
    g.translate(600,0);
    g.drawImage(mark,-87,68,174,205);
    g.fillStyle='#201715';
    g.font='316px "Instrument Serif"';
    g.letterSpacing='-10px';
    g.fillText('Wine.',-6,526);
    g.font='34px "Space Mono"';
    g.letterSpacing='7px';
    g.fillText('KOEN VENDRIK',3,650);
    const object=canvas(800,1050);
    const gl=object.getContext('webgl2',{alpha:true,antialias:true});
    const bottle=renderer(gl,{shape:'burgundy',glass:'olive',wine:'Wine.',winery:'Koen Vendrik'});
    bottle.upload(0,label);

    const image=canvas(1200,630), c=image.getContext('2d');
    const paper=canvas(1200,630), p=paper.getContext('2d');
    const light=p.createLinearGradient(360,-120,790,760);
    light.addColorStop(0,'#a64250');
    light.addColorStop(.4,'#842335');
    light.addColorStop(1,'#46101f');
    p.fillStyle=light;
    p.fillRect(0,0,1200,630);
    const texture=p.getImageData(0,0,1200,630);
    let seed=217;
    for (let k=0;k<texture.data.length;k+=4){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const grain=(seed/4294967296-.5)*8;
      for(let j=0;j<3;j++) texture.data[k+j]+=grain;
    }
    p.putImageData(texture,0,0);
    // Late light from the left. The edge of the window travels over the glass.
    const windowLight=c.createLinearGradient(375,-130,825,760);
    for(const [x,opacity] of [[0,.26],[.14,.20],[.23,0],[.59,0],[.73,.14],[.80,.08],[.92,.36],[1,.40]]){
      windowLight.addColorStop(x,'rgba(39,7,9,'+opacity+')');
    }
    window.renderCover=phase=>{
      const a=phase*Math.PI*2;
      const t=(1-Math.cos(a))*.5;
      const roll=-.315+.30*t, turn=.43*Math.sin(a);
      const mm=6.65-1.08*t;
      const cx=600-50*Math.sin(a), cy=315+20*t;
      const factor=mm*320/object.height;
      bottle.render(turn,factor,0,2*mm*82/(object.height*(1-40/1120)));
      c.drawImage(paper,0,0);
      c.save();
      c.translate(cx,cy);
      c.rotate(roll);
      const radius=40*mm;
      const shade=c.createLinearGradient(-radius-95,0,radius+290,0);
      shade.addColorStop(0,'rgba(28,4,10,0)');
      shade.addColorStop(.13,'rgba(28,4,10,.26)');
      shade.addColorStop(.6,'rgba(28,4,10,.85)');
      shade.addColorStop(.74,'rgba(28,4,10,.55)');
      shade.addColorStop(1,'rgba(28,4,10,0)');
      c.fillStyle=shade;
      c.fillRect(-radius-96,-700,radius*2+390,1400);
      c.drawImage(object,-object.width/2,-object.height/2);
      c.restore();
      c.save();
      c.translate(-42*t,0);
      c.fillStyle=windowLight;
      c.fillRect(0,0,1300,630);
      c.restore();
      return { png:image.toDataURL('image/png').split(',')[1],
        poster:phase===0 ? image.toDataURL('image/jpeg',.95).split(',')[1] : null };
    };
  },glass);
  for(let i=0;i<count;i++){
    const {png,poster}=await page.evaluate(t=>window.renderCover(t),i/count);
    if(poster) writeFileSync(root+'/og.jpg',Buffer.from(poster,'base64'));
    writeFileSync(join(frames,String(i)+'.png'),Buffer.from(png,'base64'));
    if (i%30===0) console.log('Frame '+i+' of '+count);
  }
  execFileSync('ffmpeg',['-v','error','-y','-framerate',String(fps),'-i',join(frames,'%d.png'),
    '-an','-vcodec','libx264','-preset','slow','-crf','22','-pix_fmt','yuv420p',
    '-vf','scale=out_color_matrix=bt709','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-movflags','+faststart',root+'/wine.mp4']);
} finally {
  await browser.close();
  rmSync(frames,{recursive:true,force:true});
}
