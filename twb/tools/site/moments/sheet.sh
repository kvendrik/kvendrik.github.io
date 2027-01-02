#!/bin/sh
# rows of the pictures of a moment: sh tools/site/moments/sheet.sh <folder with jpgs> <out.jpg> <columns> <every nth> [first] [width]
cd "$1" || exit 1; L=$(ls *.jpg | awk -v n="$4" -v a="${5:-0}" 'NR>a && (NR-1-a)%n==0'); N=$(echo "$L" | wc -l); I=""; for f in $L; do I="$I -i $f"; done
W=${6:-480}; F=$(python3 -I -c "
n=$N;c=min($3,n);w=$W;h=w*9//16
print(';'.join(f'[{i}]scale={w}:{h}[s{i}]' for i in range(n))+';'+''.join(f'[s{i}]' for i in range(n))+(f'xstack=inputs={n}:layout='+'|'.join(f'{i%c*w}_{i//c*h}' for i in range(n))+':fill=black' if n>1 else 'null'))")
cd - >/dev/null; cd "$1"; ffmpeg -y -loglevel error $I -filter_complex "$F" -q:v 3 "$2"; echo "$N pictures"
