# The pictures of film.mjs as a film that goes round without a seam: the last .8 s is faded over the first .8 s.  python3 join.py <folder> <out.mp4> <poster.jpg> [sound.wav from sound.py]
import sys,os,subprocess,glob;from PIL import Image
d,out,poster=sys.argv[1:4];wav=sys.argv[4:5];F=sorted(glob.glob(d+'/0*.jpg'));FPS=24;X=round(.8*FPS);L=len(F)-X
assert [int(os.path.basename(f)[:4]) for f in F]==list(range(len(F))),'a picture is missing'
w,h=Image.open(F[0]).size;w-=w%2;h-=h%2
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r',str(FPS),'-i','-',*(['-i',wav[0],'-c:a','aac','-b:a','112k'] if wav else ['-an']),'-c:v','libx264','-preset','slow','-crf',os.environ.get('CRF','24'),'-profile:v','high','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-movflags','+faststart',out],stdin=subprocess.PIPE)
for i in range(L):
    a=Image.open(F[i]).convert('RGB').crop((0,0,w,h))
    if i<X:
        k=(i+1)/(X+1);k=k*k*(3-2*k);a=Image.blend(Image.open(F[L+i]).convert('RGB').crop((0,0,w,h)),a,k)
    if i==0:a.save(poster,quality=86)
    p.stdin.write(a.tobytes())
p.stdin.close();assert p.wait()==0;print(out,round(os.path.getsize(out)/1e6,2),'MB',round(L/FPS,2),'s')
