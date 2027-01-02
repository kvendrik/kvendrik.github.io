#!/bin/sh
# sh film.sh out.jpg "params" times [WxH] [cols]: moments of one fall or burst from view/fall.html in one sheet
O=/tmp/twb;cd $O;exec sh tools/heavy.sh node tools/film.mjs "view/fall.html?$2" "$1" --t "$3" --size ${4:-480x420} --cols ${5:-8}
