# patches what is in src/ and view/ now, tests, and puts it in. Only once: afterwards play.js, marksman.js, scope-lines.js are edited directly
cd "$(dirname "$0")/../../.."; set -e; mkdir -p old/shot-jan2; cp src/play.js src/scope-lines.js view/play.html old/shot-jan2/
(cd out/shot/feel/dev; python3 patch_play.py ../../../src/play.js play.js; python3 patch_page.py ../../../view/play.html play.html)
node --import ./out/motion/build/hook.mjs --import ./out/shot/feel/devhook.mjs tools/play-test.mjs > out/shot/feel/test.txt 2>&1; ! grep -v "^ok\|^floor" out/shot/feel/test.txt
cp out/shot/feel/dev/marksman.js src/marksman.js; cp out/shot/feel/dev/scope-lines.js src/scope-lines.js; cp out/shot/feel/dev/play.js src/play.js; cp out/shot/feel/dev/play.html view/play.html; node tools/files.mjs | sort > tools/files.txt; echo installed; rm -f out/shot/feel/dev/*.js out/shot/feel/dev/play.html
