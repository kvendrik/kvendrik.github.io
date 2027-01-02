#!/bin/sh
# crop.sh name "w:h:x:y" cols width : cuts the single pictures of name and lays them side by side
cd "$(dirname "$0")/../shots"; n=$(ls $1_*.jpg | wc -l); I=""; for i in $(seq 0 $((n-1))); do I="$I -i $1_$i.jpg"; done
ffmpeg -y -loglevel error $I -filter_complex "$(for i in $(seq 0 $((n-1))); do printf '[%d]crop=%s[a%d];' $i $2 $i; done)$(for i in $(seq 0 $((n-1))); do printf '[a%d]' $i; done)xstack=inputs=$n:fill=black:layout=$(for i in $(seq 0 $((n-1))); do c=$((i%$3)); r=$((i/$3)); W=${2%%:*}; H=${2#*:}; H=${H%%:*}; printf "%d_%d" $((c*W)) $((r*H)); [ $i -lt $((n-1)) ] && printf "|"; done),scale=$4:-1:flags=lanczos" $1s.jpg
