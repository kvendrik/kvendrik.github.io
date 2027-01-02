# The packed game as the folder public/twb of kvendrik.com. python3 out/studio/site.py <pack folder> <site repository>
# What the website adds to the pack: a page for phones instead of the game (as /portals has), name and picture for links, icons, credits. The Studio models live in models/ and are not touched.
import sys,os,re,shutil
pack,site=sys.argv[1].rstrip('/'),sys.argv[2].rstrip('/'); W=os.path.dirname(os.path.abspath(__file__))+'/web/'; D=site+'/public/twb'; os.makedirs(D,exist_ok=True)
PIECES={'moments.json','moves.html','moment.html','sound.html','clips','voice','sounds'}; MINE={'models','llms','llms.txt','index.html','credits.txt','phone.jpg','phone.mp4','phone-wind.mp3','phone-hand.mp3','stencil.woff2','digits.woff2','condensed.woff2','og.jpg','favicon.svg','favicon-32.png','apple-touch-icon.png'}
for f in os.listdir(D):
    if f not in MINE|PIECES: (shutil.rmtree if os.path.isdir(D+'/'+f) else os.remove)(D+'/'+f)
for f in os.listdir(pack):
    if f!='index.html': (shutil.copytree if os.path.isdir(pack+'/'+f) else shutil.copyfile)(pack+'/'+f,D+'/'+f)
for f in MINE-{'models','llms','llms.txt','index.html'}: shutil.copyfile(W+f,D+'/'+f)
# the pack carries the licences as .html (an artifact takes no .txt); this site never commits .html there, so they go back to text
import html
for f in os.listdir(D+'/credits'):
    if f.endswith('.html'):
        t=open(D+'/credits/'+f).read(); t=re.sub(r'<(style|title)\b.*?</\1>','',t,flags=re.S); open(D+'/credits/'+f[:-5]+'.txt','w').write(html.unescape(re.sub(r'<(?:!doctype|!--.*?--|/?(?:html|head|meta|body|pre))\b[^>]*>','',t,flags=re.I|re.S)).strip()+'\n'); os.remove(D+'/credits/'+f)
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../docs/'); shutil.rmtree(D+'/llms',ignore_errors=True); os.makedirs(D+'/llms'); shutil.copyfile(G+'llms.txt',D+'/llms.txt')   # the guide for the next agent
for f in os.listdir(G):
    if f.endswith('.md') and f not in('README.md','AGENTS.md'): shutil.copyfile(G+f,D+'/llms/'+f)
h=open(pack+'/index.html').read(); say='A realistic sniping game in the browser. Ruth is on the radio, the red flag shows the wind, and the man you wait for walks with a limp.'
h=re.sub(r'<meta name="claude:search"[^>]*>','',h)
def once(a,b):
    global h
    assert h.count(a)==1,(h.count(a),a[:60]); h=h.replace(a,b)
once('<title>They Waved Back</title>',f'''<title>They Waved Back</title>
<meta name="description" content="{say}">
<link rel="canonical" href="https://kvendrik.com/twb/">
<link rel="alternate" type="text/plain" title="How this game is built" href="/twb/llms.txt">
<link rel="icon" href="/twb/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/twb/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/twb/apple-touch-icon.png" sizes="180x180">
<meta name="theme-color" content="#000000">
<meta name="color-scheme" content="dark">
<meta property="og:type" content="website">
<meta property="og:url" content="https://kvendrik.com/twb/">
<meta property="og:title" content="They Waved Back">
<meta property="og:description" content="{say}">
<meta property="og:image" content="https://kvendrik.com/twb/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@kvendrik">
<meta name="twitter:image" content="https://kvendrik.com/twb/og.jpg">
''')
i=h.index('</style>'); h=h[:i]+'''
#credits{position:fixed;right:max(14px,var(--r));bottom:max(12px,var(--b));font:10px/1 system-ui,sans-serif;color:#fff8;text-decoration:none;display:none}#go.up #credits{display:block}
/* Phones and tablets without a mouse get this instead, and never load the game */
#phone{position:fixed;inset:0;z-index:20;background:#000;color:#fff;overflow:hidden}
#phone[hidden]{display:none}
/* the film lies at the top and fades into the dark under the title, there where the cigarette goes to his lips */
#phone video{position:absolute;left:0;top:0;width:100%;height:min(100%,max(162vw,74%));object-fit:cover;object-position:50% 40%;-webkit-mask-image:linear-gradient(#000 70%,transparent 98%);mask-image:linear-gradient(#000 70%,transparent 98%);transform-origin:50% 0;transform:scale(1.04);animation:ph-settle 2.4s cubic-bezier(.23,1,.32,1) forwards}
#phone::after{content:"";position:absolute;inset:0;background:linear-gradient(to bottom,rgba(0,0,0,.4) 0%,rgba(0,0,0,0) 28%,rgba(0,0,0,0) 44%,rgba(0,0,0,.56) 58%,rgba(0,0,0,.88) 68%,#000 100%)}
#phone .copy{position:absolute;left:0;right:0;bottom:0;z-index:1;padding:0 max(7vw,24px,env(safe-area-inset-left,0px)) calc(max(28px,env(safe-area-inset-bottom,0px)) + 26px)}
#phone h1{margin:0 0 12px;font-size:clamp(28px,10vw,56px);white-space:nowrap;line-height:1;letter-spacing:-.025em;font-weight:800;color:rgba(255,255,255,.94)}
#phone p{margin:0 0 26px;font-size:16px;line-height:1.45;color:rgba(255,255,255,.72);max-width:30ch;text-wrap:pretty}
#phone button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 22px;border-radius:999px;background:#fff;color:#000;font-size:15px;font-weight:600;cursor:pointer;transition:transform 160ms cubic-bezier(.23,1,.32,1)}
#phone button:active{transform:scale(.97)}
#phone button:focus-visible{outline:2px solid rgba(255,255,255,.5);outline-offset:3px}
#phone button i{width:8px;height:8px;border-radius:50%;background:#d8351f}
#phone .row{display:flex;flex-wrap:wrap;gap:10px}#phone #phone-sound{padding:0 20px 0 16px;background:rgba(255,255,255,.14);color:#fff}#phone-sound svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}#phone-sound .on,#phone-sound[aria-pressed=true] .off{display:none}#phone-sound[aria-pressed=true] .on{display:inline}#phone button[hidden]{display:none}
#phone .f{opacity:0;animation:ph-in 1.4s cubic-bezier(.23,1,.32,1) forwards}
#phone .f1{animation-delay:.35s}#phone .f2{animation-delay:.9s}
@keyframes ph-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes ph-settle{to{transform:none}}
/* the field look: painted stencil letters, and what an instrument would show over the picture. To be seen at /twb/?field until it is chosen */
@font-face{font-family:twb-stencil;src:url(stencil.woff2) format("woff2");font-display:block}@font-face{font-family:twb-digits;src:url(digits.woff2) format("woff2");font-display:block}@font-face{font-family:twb-condensed;src:url(condensed.woff2) format("woff2");font-display:block}
#phone.field{color:#ebe7d8}#phone.field h1{font:400 clamp(34px,13.3vw,84px)/.88 twb-stencil,Impact,sans-serif;letter-spacing:.005em;text-transform:uppercase;color:#ebe7d8;margin-bottom:14px}
#phone.field p{font:400 19px/1.3 twb-condensed,sans-serif;letter-spacing:.015em;color:#c9c5b2;max-width:31ch;margin-bottom:24px}
#phone.field button{height:50px;padding:0 clamp(15px,5.6vw,24px);border-radius:0;background:#ebe7d8;color:#12140f;font:400 19px/1 twb-condensed,sans-serif;letter-spacing:.09em;text-transform:uppercase;clip-path:polygon(0 0,100% 0,100% calc(100% - 11px),calc(100% - 11px) 100%,0 100%)}
#phone.field button i{display:none}#phone.field button:focus-visible{outline-offset:-5px;outline-color:#12140f}#phone.field #phone-sound{padding:0 clamp(15px,5.6vw,24px) 0 clamp(12px,4.4vw,18px);background:rgba(190,188,166,.2);color:#ebe7d8}#phone.field #phone-sound:focus-visible{outline-color:#ebe7d8}
#phone-hud{display:none}#phone.field #phone-hud{display:flex;justify-content:space-between;position:absolute;z-index:1;left:max(7vw,24px,env(safe-area-inset-left,0px));right:max(7vw,24px,env(safe-area-inset-right,0px));top:calc(env(safe-area-inset-top,0px) + 20px);font:400 13px/1.5 twb-digits,ui-monospace,monospace;letter-spacing:.04em;color:rgba(240,237,224,.92);text-shadow:0 0 6px rgba(0,0,0,.55),0 1px 1px rgba(0,0,0,.5);white-space:pre}#phone-hud div+div{min-width:calc(14ch + .56em)}
@media (max-width:350px){#phone.field .row{flex-wrap:nowrap;gap:8px}#phone.field button{padding:0 13px;font-size:17px}#phone.field #phone-sound{padding:0 13px 0 10px}}
@media (prefers-reduced-motion:reduce){#phone video,#phone .f{animation:none;opacity:1;transform:none}}
'''+h[i:]
h,n=re.subn(r'(<div id="go">.*?)(</div>)',r'\1<a id="credits" href="credits.txt" target="_blank" rel="noopener">credits</a>\2',h,count=1,flags=re.S); assert n
once('<script type="importmap">','''<div id="phone" hidden>
<video muted loop playsinline disablepictureinpicture aria-label="He sits on a snowy ledge above the valley before sunrise, smoking slowly. He is waiting for you."></video>
<div id="phone-hud" aria-hidden="true"><div><span></span><br><span></span><br><span></span></div><div><span></span><br><span></span></div></div>
<div class="copy"><h1 class="f">They Waved Back</h1><p class="f f1">A realistic sniping game in the snow. Open it on a big screen to play.</p><div class="row f f2"><button type="button" id="phone-share"><i></i><span>Copy the link</span></button><button type="button" id="phone-sound" aria-pressed="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/><path class="on" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg><span>Sound</span></button></div></div>
</div>
<script type="importmap">''')
once('<script type="module">','<script type="text/plain" id="game">')
i=h.rindex('</html>'); h=h[:i]+'''<script>
// A phone or tablet with no mouse can't play (the mouse aims): show #phone and don't load the game at all. ?play loads it anyway.
{
  const phone=matchMedia('(pointer: coarse)').matches&&!matchMedia('(any-pointer: fine)').matches&&!/[?&]play\\b/.test(location.search);
  if(phone){
    const el=document.getElementById('phone'),btn=document.getElementById('phone-share'),label=btn.querySelector('span'),film=el.querySelector('video'),url=location.href.split(/[?#]/)[0];
    document.getElementById('all').remove();film.poster='phone.jpg';el.hidden=false;
    // the field look. The clock starts at the time on his watch (7:08:37), the wind is the one in the film (metres a second, twice a second, from src/wind.js), the coordinates tremble as those of a real receiver do. At first the lines are written letter by letter
    if(/[?&]field\\b/.test(location.search)){el.classList.add('field');const L=[...document.querySelectorAll('#phone-hud span')],W=[61,57,56,56,51,50,47,87,81,71,75,73,63,57,57,57,53,59,66,61,55,58,50,47,45,49,64,64,63,59,50,47,49,48,50,49,51,72,68,73,62,55,53,55,49,40,45,43,45,47,83,79,89,81,66,65,67,57,56,50],from=performance.now(),two=n=>String(n).padStart(2,'0');
      const write=()=>{const s=(performance.now()-from)/1e3,c=7*3600+8*60+37+Math.floor(s),k=Math.floor(s/2.7),n=(Math.abs(Math.sin(k*12.9)*43758)%1),e=(Math.abs(Math.sin(k*7.3+2)*24634)%1),w=W[Math.floor(film.currentTime*2)%W.length]/10;
        [`${two(Math.floor(c/3600)%24)}:${two(Math.floor(c/60)%60)}:${two(c%60)}`,`46°32′51.${n<.25?6:n<.8?7:8}″N`,`07°58′44.${e<.25?1:e<.8?2:3}″E`,'ALT   2847 M',`WIND  ${w.toFixed(1).padStart(4)} M/S`].forEach((x,i)=>{const y=x.slice(0,Math.max(0,Math.floor((s-.5-i*.28)*26)));if(L[i].textContent!==y)L[i].textContent=y})};
      write();const fast=setInterval(write,40);setTimeout(()=>{clearInterval(fast);setInterval(write,250)},3200)}
    // he smokes while he waits for you (made by twb/out/studio/waiting/film.mjs). Whoever wants little movement sees him sit still; a phone that saves power starts it at the first touch
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){film.src='phone.mp4';const play=()=>film.play().catch(()=>{}),ear=document.getElementById('phone-sound');play();el.addEventListener('pointerdown',play);document.addEventListener('visibilitychange',()=>document.hidden?film.pause():play());
      // a page may only make a sound after a touch, so there is a button. Not the sound of a film: a phone leaves a gap in it each time the film goes round. The wind goes round by itself; the ember and his breath start with every round of the film
      // An iPhone interrupts the sound when he leaves the page (another app, another tab, a call) and often doesn't give it back, or says that it runs while it stands still. So: the button only says "on" while the clock of the sound really moves; on the way back the page tries three times; if that fails, the next touch anywhere opens a new loudspeaker (only a touch may do that)
      let ac,all,wind,hand,part,last=0,want=false,live=false,turn=0;const show=y=>ear.setAttribute('aria-pressed',String(y)),wait=ms=>new Promise(r=>setTimeout(r,ms)),get=(c,f)=>fetch(f).then(r=>r.arrayBuffer()).then(b=>new Promise((y,n)=>c.decodeAudioData(b,y,n)));
      const draw=()=>{if(part){part.g.gain.setTargetAtTime(0,ac.currentTime,.03);part.s.stop(ac.currentTime+.2)}const s=ac.createBufferSource(),g=ac.createGain(),t=film.currentTime+.02;s.buffer=hand;s.connect(g).connect(all);g.gain.setValueAtTime(0,ac.currentTime);g.gain.linearRampToValueAtTime(1,ac.currentTime+.06);s.start(0,Math.min(t,hand.duration-.01));part={s,g,at:ac.currentTime-t}};
      const open=async()=>{try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
        const old=ac,me=ac=new(window.AudioContext||window.webkitAudioContext)();part=null;try{old?.close()?.catch(()=>{})}catch{}
        const out=all=me.createGain();out.gain.value=0;out.connect(me.destination);me.resume().catch(()=>{});me.onstatechange=()=>{if(me===ac&&want&&live&&!document.hidden&&me.state!=='running'){live=false;show(false);hear(false)}};
        if(!hand){const[w,h]=await Promise.all([get(me,'phone-wind.mp3'),get(me,'phone-hand.mp3')]);wind=w;hand=h}if(ac!==me)return;const s=me.createBufferSource();s.buffer=wind;s.loop=true;s.loopStart=.2;s.loopEnd=31.2;s.connect(out);s.start(0,.2)};
      const hear=async touch=>{const my=++turn,gone=()=>my!==turn||!want||document.hidden;want=true;if(touch){show(true);await open()}
        for(const ms of [0,300,900]){if(ms)await wait(ms);if(gone())return;const me=ac,t=me.currentTime;me.resume().catch(()=>{});await wait(220);if(gone())return;if(me===ac&&me.state==='running'&&me.currentTime>t&&hand){live=true;show(true);draw();all.gain.setTargetAtTime(1,me.currentTime,.25);return}}
        live=false;show(false)};
      const away=()=>{turn++;live=false;if(want)show(false);try{ac?.suspend()?.catch(()=>{})}catch{}},back=()=>{play();if(want&&!live)hear(false)};
      film.addEventListener('timeupdate',()=>{const t=film.currentTime;if(live&&part&&ac.state==='running'&&(t<last-1||Math.abs(ac.currentTime-part.at-t)>.3))draw();last=t});
      document.addEventListener('visibilitychange',()=>document.hidden?away():back());addEventListener('pagehide',away);addEventListener('pageshow',e=>{if(e.persisted)back()});
      document.addEventListener('click',e=>{if(want&&!live&&!ear.contains(e.target))hear(true).catch(()=>show(false))});
      ear.hidden=false;ear.addEventListener('click',()=>{play();if(ear.getAttribute('aria-pressed')!=='true')return void hear(true).catch(()=>show(false));
        want=live=false;turn++;show(false);const me=ac;all?.gain.setTargetAtTime(0,me.currentTime,.08);setTimeout(()=>{if(!want&&me===ac)me.suspend().catch(()=>{})},600)})}
    btn.addEventListener('click',async()=>{
      try{if(navigator.share)return await navigator.share({title:'They Waved Back',text:'Play this on a big screen',url})}catch(e){if(e&&e.name==='AbortError')return}
      try{await navigator.clipboard.writeText(url);label.textContent='Link copied'}catch{label.textContent=url.replace(/^https?:\\/\\//,'')}
    });
  }else{const s=document.createElement('script');s.type='module';s.textContent=document.getElementById('game').textContent;document.body.appendChild(s)}
}
</script>
'''+h[i:]
open(D+'/index.html','w').write(h); n=sum(len(f) for _,_,f in os.walk(D)); print('public/twb:',n,'files',round(sum(os.path.getsize(os.path.join(a,x)) for a,_,f in os.walk(D) for x in f)/1e6),'MB')
import subprocess; subprocess.run([sys.executable,os.path.dirname(os.path.abspath(__file__))+'/pieces.py',pack,D],check=True)   # pages of the single pieces for the Studio
