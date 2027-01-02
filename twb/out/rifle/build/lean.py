"""lean.py <size> <A|B>: runs paint.py unchanged, but frees every big array right after its last use (for a machine that is short of memory). Same numbers, same pictures."""
import ast,sys,os,ctypes,resource
D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D); src=open(D+'/paint.py').read(); tree=ast.parse(src)
class N(ast.NodeVisitor):
    def __init__(s): s.names=set()
    def visit_Name(s,n): s.names.add(n.id)
def names(n): v=N(); v.visit(n); return v.names
def held(n):
    h=set()
    for q in ast.walk(n):
        if isinstance(q,(ast.Lambda,ast.FunctionDef)): h|=names(q)
    return h
for f in tree.body:
    if not(isinstance(f,ast.FunctionDef) and f.name in('sheetA','sheetB')): continue
    last={}; made=set(); keep=held(ast.Module(body=f.body,type_ignores=[])); gone={}
    for i,s in enumerate(f.body):
        if isinstance(s,ast.Return): keep|=names(s)
        for q in ast.walk(s):
            if isinstance(q,ast.Name):
                last[q.id]=i
                if isinstance(q.ctx,ast.Store): made.add(q.id)
                if isinstance(q.ctx,ast.Del): keep.add(q.id)      # the script frees it itself
    at={}
    for k,i in last.items():
        if k in made and k not in keep: at.setdefault(i,[]).append(k)
    body=[]
    for i,s in enumerate(f.body):
        body.append(s)
        if i in at and not isinstance(s,ast.Return): body.append(ast.parse('_free('+','.join("'%s'"%k for k in at[i])+')').body[0]); body.append(ast.Try(body=[ast.Delete(targets=[ast.Name(id=k,ctx=ast.Del())]) for k in at[i]] if len(at[i])==1 else [ast.Delete(targets=[ast.Name(id=k,ctx=ast.Del()) for k in at[i]])],handlers=[ast.ExceptHandler(type=ast.Name(id='UnboundLocalError',ctx=ast.Load()),name=None,body=[ast.Pass()])],orelse=[],finalbody=[]))
    f.body=body
_c=ctypes.CDLL('libc.so.6'); _n=[0]
def _free(*k):
    _n[0]+=1
    if _n[0]%6==0: _c.malloc_trim(0)
g={'__name__':'__main__','__file__':D+'/paint.py','_free':_free}
exec(compile(ast.fix_missing_locations(tree),D+'/paint.py','exec'),g); print('peak GB',round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1e6,2))
