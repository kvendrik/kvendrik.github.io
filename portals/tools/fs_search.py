import sys, re, html, urllib.request, urllib.parse
q = sys.argv[1]
url = 'https://freesound.org/search/?' + urllib.parse.urlencode({'q': q, 'f': 'license:"Creative Commons 0"', 's': 'Downloads (most first)'})
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
s = urllib.request.urlopen(req).read().decode('utf8', 'replace')
for m in re.finditer(r'<div[^>]*class="bw-player"([^>]*)>', s):
    a = m.group(1)
    g = lambda k: html.unescape((re.search(k + r'="([^"]*)"', a) or [None, ''])[1])
    print(g('data-sound-id'), '|', g('data-title')[:60], '|', g('data-duration')[:5] + 's', '|', g('data-mp3').replace('-lq', '-hq'))
