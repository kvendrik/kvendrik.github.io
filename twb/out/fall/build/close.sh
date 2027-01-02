#!/bin/sh
# sh close.sh out.jpg "men" times [cam] [to] [fov] [WxH] [cols]: a fall from 3.5 m away on the grey stage (view/fall.html), in one sheet
O=/tmp/twb;cd $O;exec timeout 170 sh tools/heavy.sh node tools/film.mjs "view/fall.html?fx=&men=$2&cam=${4:-1.2,1.3,3.6}&to=${5:-0,.55,0}&fov=${6:-26}" "$1" --t "$3" --size ${7:-560x480} --cols ${8:-4}
