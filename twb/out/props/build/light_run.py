import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); from light import run; from light_spec import SPEC
run(sys.argv[1],sys.argv[2],SPEC,sys.argv[3].split(',') if len(sys.argv)>3 else None)
