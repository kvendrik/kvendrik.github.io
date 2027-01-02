#!/bin/sh
# hide.sh name t fov y : the same picture with Garrow and with him hidden (is a fleck his or the ground's?)
cd /tmp/twb
timeout 115 sh tools/heavy.sh node out/men/build/many.mjs "view/men.html?views=$2:garrow:$3:$4&garrow=331&cut=1&both=1" out/men/shots/x/$1.jpg 2 900x900 "[{\"t\":$2,\"name\":\"with\"},{\"t\":$2,\"name\":\"without\",\"js\":\"{let g=null;const seen=new Set(),f=(o,d)=>{if(g||!o||typeof o!==\`object\`||seen.has(o)||d>4)return;seen.add(o);if(o.isObject3D){g=o;while(g.parent)g=g.parent;return}for(const k in o)f(o[k],d+1)};f(M,0);let n=0;g.traverse(o=>{if(o.isSkinnedMesh){o.layers.disableAll();n++}});console.error(\`hidden \`+n+\` \`+g.type)}\"}]" | tail -4 | cut -c1-200
