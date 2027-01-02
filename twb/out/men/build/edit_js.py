"""small, quick edits of a shared file: reads, replaces, writes at once (another builder works on src/men.js too)"""
import os
def edit(p,L):
    s=open(p).read()
    for a,b in L:
        assert s.count(a)==1,(s.count(a),a[:100]);s=s.replace(a,b)
    t=p+'.tmp_men';open(t,'w').write(s);os.replace(t,p)
J='/tmp/twb/src/men.js'
