# pair.py <dir> <out.jpg>: our pictures (44.4, 67.3, 97.2 s) on the left, the storyboard on the right, then details at 1:1.6
import sys,os; from PIL import Image
b=sys.argv[1]+'/'; c=lambda f,bx,w,h:Image.open(f).convert('RGB').crop(bx).resize((w,h),3) if os.path.exists(f) else Image.new('RGB',(w,h))
s=Image.new('RGB',(2100,2360))
s.paste(c(b+'44.4.png',(280,80,1680,680),1050,450),(0,0)); s.paste(c('ref/open3-unfold.jpg',(760,320,2100,894),1050,450),(1050,0))
s.paste(c(b+'67.3.png',(100,60,1920,900),1050,485),(0,450)); s.paste(c('ref/open4-suppressor.jpg',(1380,840,2720,1458),1050,485),(1050,450))
s.paste(c(b+'97.2.png',(660,300,1920,1080),1050,650),(0,935)); s.paste(c('ref/open5-round.jpg',(840,660,2100,1440),1050,650),(1050,935))
s.paste(c(b+'97.2.png',(900,660,1500,1080),1050,735),(0,1585)); s.paste(c(b+'67.3.png',(1240,520,1840,940),1050,735),(1050,1585)); s.save(sys.argv[2],quality=90)
