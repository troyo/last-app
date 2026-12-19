"""Draws assets/show/ai/way-star.webp (Big Dipper pointing to the North Star) from real star positions.

    python3 tools/art/ai/way-star.py   (needs Pillow)
"""
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import math, random
W,H=2160,1560
stars={'Dubhe':(11.062,61.75),'Merak':(11.031,56.38),'Phecda':(11.897,53.69),'Megrez':(12.257,57.03),'Alioth':(12.900,55.96),'Mizar':(13.399,54.93),'Alkaid':(13.792,49.31),'Polaris':(2.530,89.26)}
def proj(ra,dec):
    r=90-dec;t=math.radians(ra*15); return (-r*math.cos(t), r*math.sin(t))   # mirrored = as seen looking up
P={k:proj(*v) for k,v in stars.items()}
dx=P['Polaris'][0]-P['Dubhe'][0];dy=P['Polaris'][1]-P['Dubhe'][1]
ang=math.radians(68)-math.atan2(dy,dx)   # pointer goes up and a bit right (math coords, y up)
P={k:(x*math.cos(ang)-y*math.sin(ang), x*math.sin(ang)+y*math.cos(ang)) for k,(x,y) in P.items()}
xs=[p[0] for p in P.values()];ys=[p[1] for p in P.values()]
s=min((W*0.70)/(max(xs)-min(xs)),(H*0.60)/(max(ys)-min(ys)))
cx=(max(xs)+min(xs))/2;cy=(max(ys)+min(ys))/2
Q={k:(W/2+(x-cx)*s, H*0.42-(y-cy)*s) for k,(x,y) in P.items()}
im=Image.new('RGB',(W,H),(30,42,84));d=ImageDraw.Draw(im)
random.seed(4)
for _ in range(70):
    x,y=random.uniform(0,W),random.uniform(0,H*0.8);r=random.choice([3,3,4,5])
    if all((x-a)**2+(y-b)**2>130**2 for a,b in Q.values()): d.ellipse((x-r,y-r,x+r,y+r),fill=(150,165,200))
glow=Image.new('RGB',(W,H),(0,0,0));g=ImageDraw.Draw(glow)
for k,(x,y) in Q.items():
    R=120 if k=='Polaris' else 60
    g.ellipse((x-R,y-R,x+R,y+R),fill=(120,80,30) if k!='Polaris' else (170,110,40))
glow=glow.resize((W//4,H//4)).filter(ImageFilter.GaussianBlur(14)).resize((W,H))
im=ImageChops.add(im,glow);d=ImageDraw.Draw(im)
order=['Alkaid','Mizar','Alioth','Megrez','Phecda','Merak','Dubhe','Megrez']
for a,b in zip(order,order[1:]): d.line((Q[a],Q[b]),fill=(150,178,150),width=7)
x0,y0=Q['Dubhe'];x1,y1=Q['Polaris'];L=math.hypot(x1-x0,y1-y0);n=int(L/42)
for i in range(2,n-1):
    t=i/n;x=x0+(x1-x0)*t;y=y0+(y1-y0)*t;d.ellipse((x-8,y-8,x+8,y+8),fill=(255,200,120))
for k,(x,y) in Q.items():
    R=34 if k=='Polaris' else 20
    d.ellipse((x-R,y-R,x+R,y+R),fill=(255,214,140) if k!='Polaris' else (255,170,80))
    if k in('Merak','Dubhe'): d.ellipse((x-R-12,y-R-12,x+R+12,y+R+12),outline=(255,200,120),width=5)
random.seed(2);x=0
d.rectangle((0,H-150,W,H),fill=(122,150,118))
while x<W:
    w=random.randint(70,130);h=random.randint(120,260)
    d.polygon([(x,H-140),(x+w/2,H-140-h),(x+w,H-140)],fill=(122,150,118));x+=w*0.7
