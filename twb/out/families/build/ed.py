# ed.py file <<< pairs: small exact replacements ("a\n=>\nb\n---\n")
import sys
p=sys.argv[1];s=open(p).read()
for q in sys.stdin.read().split('\n---\n'):
    if '=>' not in q: continue
    a,b=q.strip('\n').split('\n=>\n'); n=s.count(a)
    if n!=1: print('!!',n,a[:90]); continue
    s=s.replace(a,b)
open(p,'w').write(s)
