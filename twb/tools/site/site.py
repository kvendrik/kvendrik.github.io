# The packed game as the folder public/twb of kvendrik.com. python3 tools/site/site.py <pack folder> <site repository>
# What the website adds to the pack: a page for phones instead of the game (as /portals has), name and picture for links, icons, credits. The Studio models live in models/ and are not touched.
import sys,os,re,shutil
pack,site=sys.argv[1].rstrip('/'),sys.argv[2].rstrip('/'); W=os.path.dirname(os.path.abspath(__file__))+'/web/'; D=site+'/public/twb'; os.makedirs(D,exist_ok=True)
MINE={'models','llms','llms.txt','index.html','credits.txt','phone.jpg','og.jpg','favicon.svg','favicon-32.png','apple-touch-icon.png'}
for f in os.listdir(D):
    if f not in MINE: (shutil.rmtree if os.path.isdir(D+'/'+f) else os.remove)(D+'/'+f)
for f in os.listdir(pack):
    if f!='index.html': (shutil.copytree if os.path.isdir(pack+'/'+f) else shutil.copyfile)(pack+'/'+f,D+'/'+f)
for f in MINE-{'models','llms','llms.txt','index.html'}: shutil.copyfile(W+f,D+'/'+f)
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
#phone img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;transform:scale(1.04);animation:ph-settle 2.4s cubic-bezier(.23,1,.32,1) forwards}
#phone::after{content:"";position:absolute;inset:0;background:linear-gradient(to bottom,rgba(0,0,0,.4) 0%,rgba(0,0,0,0) 28%,rgba(0,0,0,0) 48%,rgba(0,0,0,.84) 74%,#000 100%)}
#phone .copy{position:absolute;left:0;right:0;bottom:0;z-index:1;padding:0 max(7vw,24px,env(safe-area-inset-left,0px)) calc(max(28px,env(safe-area-inset-bottom,0px)) + 26px)}
#phone h1{margin:0 0 12px;font-size:clamp(38px,11.5vw,56px);line-height:1;letter-spacing:-.025em;font-weight:800;color:rgba(255,255,255,.94);text-wrap:balance}
#phone p{margin:0 0 26px;font-size:16px;line-height:1.45;color:rgba(255,255,255,.72);max-width:30ch;text-wrap:pretty}
#phone button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 22px;border-radius:999px;background:#fff;color:#000;font-size:15px;font-weight:600;cursor:pointer;transition:transform 160ms cubic-bezier(.23,1,.32,1)}
#phone button:active{transform:scale(.97)}
#phone button:focus-visible{outline:2px solid rgba(255,255,255,.5);outline-offset:3px}
#phone button i{width:8px;height:8px;border-radius:50%;background:#d8351f}
#phone .f{opacity:0;animation:ph-in 1.4s cubic-bezier(.23,1,.32,1) forwards}
#phone .f1{animation-delay:.35s}#phone .f2{animation-delay:.9s}
@keyframes ph-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes ph-settle{to{transform:none}}
@media (prefers-reduced-motion:reduce){#phone img,#phone .f{animation:none;opacity:1;transform:none}}
'''+h[i:]
h,n=re.subn(r'(<div id="go">.*?)(</div>)',r'\1<a id="credits" href="credits.txt" target="_blank" rel="noopener">credits</a>\2',h,count=1,flags=re.S); assert n
once('<script type="importmap">','''<div id="phone" hidden>
<img data-src="phone.jpg" alt="Gloved hands at a sniper rifle on a snowy ledge, high above a valley before sunrise.">
<div class="copy"><h1 class="f">They Waved Back</h1><p class="f f1">A realistic sniping game in the snow. Open it on a big screen to play.</p><div class="f f2"><button type="button" id="phone-share"><i></i><span>Copy the link</span></button></div></div>
</div>
<script type="importmap">''')
once('<script type="module">','<script type="text/plain" id="game">')
i=h.rindex('</html>'); h=h[:i]+'''<script>
// A phone or tablet with no mouse can't play (the mouse aims): show #phone and don't load the game at all. ?play loads it anyway.
{
  const phone=matchMedia('(pointer: coarse)').matches&&!matchMedia('(any-pointer: fine)').matches&&!/[?&]play\\b/.test(location.search);
  if(phone){
    const el=document.getElementById('phone'),btn=document.getElementById('phone-share'),label=btn.querySelector('span'),img=el.querySelector('img'),url=location.href.split(/[?#]/)[0];
    document.getElementById('all').remove();img.src=img.dataset.src;el.hidden=false;
    btn.addEventListener('click',async()=>{
      try{if(navigator.share)return await navigator.share({title:'They Waved Back',text:'Play this on a big screen',url})}catch(e){if(e&&e.name==='AbortError')return}
      try{await navigator.clipboard.writeText(url);label.textContent='Link copied'}catch{label.textContent=url.replace(/^https?:\\/\\//,'')}
    });
  }else{const s=document.createElement('script');s.type='module';s.textContent=document.getElementById('game').textContent;document.body.appendChild(s)}
}
</script>
'''+h[i:]
open(D+'/index.html','w').write(h); n=sum(len(f) for _,_,f in os.walk(D)); print('public/twb:',n,'files',round(sum(os.path.getsize(os.path.join(a,x)) for a,_,f in os.walk(D) for x in f)/1e6),'MB')
