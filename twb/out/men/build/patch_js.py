"""python patch_js.py file <<< json [[old,new],...] : exact replacements in a file others may be editing too; stops when a text is not there exactly once"""
import sys,json,os
f=sys.argv[1];R=json.load(sys.stdin);s=open(f).read()
for a,b in R:
    if b in s and a not in s:print('already in:',a[:50]);continue
    assert s.count(a)==1,(s.count(a),a[:80]);s=s.replace(a,b)
t=f+'.tmp_men';open(t,'w').write(s);os.replace(t,f);print('ok',f,len(R))
