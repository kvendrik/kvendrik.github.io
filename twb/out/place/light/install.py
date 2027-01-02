# puts the light ledge into the game: only if nobody changed the two files since I took my copies. python3 out/place/light/install.py   (from the project folder)
import filecmp,shutil,os,sys
if not filecmp.cmp('src/ledge.js','old/place-ledge.js',False): sys.exit('src/ledge.js was changed by somebody else: merge by hand')
a=open('test/scene.mjs').read();n=open('out/place/light/t/test/scene.mjs').read()
i,j=a.index("const Q=JSON.parse(fs.readFileSync(new URL('../assets/place/station.json'"),a.index('export const P={root,')
k,l=n.index("const Q=JSON.parse(fs.readFileSync(new URL('../assets/place/station2.json'"),n.index('export const P={root,')
if not os.path.exists('old/place-scene.mjs'): shutil.copy2('test/scene.mjs','old/place-scene.mjs')
open('test/scene.mjs.tmp','w').write(a[:i]+n[k:l]+a[j:]);os.replace('test/scene.mjs.tmp','test/scene.mjs')
shutil.copy('out/place/light/ledge_new.js','src/ledge.js.tmp');os.replace('src/ledge.js.tmp','src/ledge.js');print('installed')
