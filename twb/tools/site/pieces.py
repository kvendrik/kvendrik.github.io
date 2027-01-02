# The pages of the single pieces (view/moves.html, moment.html, sound.html) for the website, run by the packed game next to them. Called by site.py: python3 tools/site/pieces.py <pack> <public/twb>
import sys,re,os,shutil,subprocess
pack,D=sys.argv[1].rstrip('/'),sys.argv[2].rstrip('/'); G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
P=re.search(r'<script>window\.PACK=.*?</script>',open(pack+'/index.html').read(),re.S).group(0)
for n in('moves','moment','sound'):
    f=G+'view/%s.html'%n
    if not os.path.exists(f): print('no page',n); continue
    h=open(f).read().replace("'../src/","'./src/").replace("'../assets/","'./assets/").replace('"/vendor/','"./vendor/')
    h=h.replace('</title>','</title>\n<meta name="robots" content="noindex">\n'+P,1)
    open(D+'/%s.html'%n,'w').write(h); print(n,round(len(h)/1e3),'kB')
    for x in set(re.findall(r"from *'\./(src/[\w-]+\.js)'|import\('\./(src/[\w-]+\.js)'\)",h)):
        x=x[0] or x[1]; 
        if not os.path.exists(D+'/'+x): print('MISSING in the pack:',x)
for k in('clips','voice','sounds'):
    s=G+'tools/site/site/'+k
    if os.path.isdir(s): shutil.rmtree(D+'/'+k,ignore_errors=True); shutil.copytree(s,D+'/'+k)
