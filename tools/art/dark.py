"""Makes the dark mode copies of the guide pictures and tile icons.

The drawings sit on pale paper, which glares on a dark page. This lifts the paper out, puts the
drawing on the app's dark green, keeps the warm sun behind it as a glow, and lightens navy
cloth and dark hair so they stay clear. Check every new copy by eye next to the original:
nothing in a first aid picture may disappear.

Needs: pip install numpy pillow scipy. Run from anywhere: python3 tools/art/dark.py [name ...]
With no names it makes only the copies that are missing.
"""
import glob
import os
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image
from scipy import ndimage as nd
W=np.array([.3,.59,.11],np.float32);D=np.array([33,50,44],np.float32);SUN=np.array([236,176,112],np.float32);TONE=np.array([.95,.91,.86],np.float32)
gf=lambda x,s:nd.gaussian_filter(x.astype(np.float32),s,truncate=2.5)
def blur(x,m,s):
    k=np.maximum(gf(m,s),1e-4)
    return np.dstack([gf(np.where(m,x[...,c],0),s)/k for c in range(3)]),k
def dark(path,size=(900,650),G=7.0,holes=True):
    name=os.path.basename(path)[:-5]
    p=np.asarray(Image.open(path).convert('RGB').resize(size,Image.LANCZOS)).astype(np.float32)
    b=np.concatenate([p[:4].reshape(-1,3),p[-4:].reshape(-1,3),p[:,:4].reshape(-1,3),p[:,-4:].reshape(-1,3)])
    light=(b.min(1)>205)&(b.max(1)-b.min(1)<26)
    if light.mean()<.12: return None,light.mean()
    bg=np.median(b[light],0)
    s=np.dstack([gf(p[...,c],1.1) for c in range(3)])
    g=np.hypot(np.abs(np.roll(s,-2,0)-np.roll(s,2,0)).max(2),np.abs(np.roll(s,-2,1)-np.roll(s,2,1)).max(2))
    d=s-bg;L=d@W;warm=d[...,0]-d[...,2]
    # paper, its soft shadow and the warm glow. Nothing clearly whiter or greener than that.
    ok=(g<G)&(L>-42)&(np.abs(d).max(2)<np.maximum(11,95*(warm>9)))&(d[...,1]<13)&~((L>9)&(warm<8))
    lab,n=nd.label(ok)
    m=np.zeros(ok.shape,bool);m[:3]=m[-3:]=True;m[:,:3]=m[:,-3:]=True
    near=np.abs(d).max(2)<11
    ids=np.unique(lab[m&ok&near])
    cnt=np.bincount(lab.ravel());nn=np.bincount(lab.ravel(),(np.abs(d).max(2)<6).ravel().astype(float))
    hole=np.nonzero((cnt>60)&(cnt<2600)&(nn/np.maximum(cnt,1)>.75))[0]
    if holes: ids=np.union1d(ids,hole)
    # Bigger patches of bare paper shut in between legs, under a table or behind a bench. Only
    # when they are the paper's own color all over: a sheet, a wall or a jar never is.
    big=np.nonzero((cnt>=2600)&(nn/np.maximum(cnt,1)>.8))[0] if holes and name not in KEEP else []
    ids=np.union1d(ids,big)
    ids=ids[ids>0]
    reg=nd.binary_opening(np.isin(lab,ids),iterations=1)
    far=np.abs(d).max(2)
    # Into the tight corners between legs and under a chin, where bare paper was left as specks.
    # Only round those patches: along the sun's own rim it would eat into the sun.
    if len(big): reg|=nd.binary_dilation(np.isin(lab,big),iterations=9,mask=far<10)
    c,_=blur(p,reg,7);dd=c-bg
    w=np.clip((dd[...,0]-dd[...,2]-6)/50+np.maximum(dd@W-2,0)/16,0,1);w=w*w*(3-2*w)
    w=np.where(reg,gf(np.where(reg,w,0),7)/np.maximum(gf(reg,7),1e-4),0)
    sh=np.clip((-(dd@W)-3)/45,0,.6)*(w<.1)
    under=(D*(1-sh[...,None]))*(1-w[...,None])+(c*TONE*w[...,None]+SUN*(1-w[...,None]))*w[...,None]
    # carry the new background a little way under the edges of things
    U,_=blur(under,reg,3);B,_=blur(p,reg,3)
    inner=~nd.binary_dilation(reg,iterations=5);F,k=blur(p,inner,3)
    edge=nd.binary_dilation(reg,iterations=5)&~reg
    v=F-B;vv=(v*v).sum(2);good=(k>.003)&(vv>350)
    t=np.clip(((p-B)*v).sum(2)/np.maximum(vv,1),0,1)
    t2=np.clip(np.abs(p-B).max(2)/45,0,1)          # thin things with no inside: strength against paper
    t=np.where(good,t,t2);t=np.clip((t-.22)/.68,0,1)[...,None]
    fgc=np.where(good[...,None],F,p);fgc=p*t+fgc*(1-t)
    art=p*TONE
    # lift near-black parts so hair, boots and navy cloth stay clear of the dark
    lum=p@W;lift=np.clip((70-lum)/70,0,1)[...,None]*np.array([26,32,40]);art=art+lift;fgc=fgc*TONE+np.clip((70-fgc@W)/70,0,1)[...,None]*np.array([26,32,40])
    out=np.where(edge[...,None],fgc*t+U*(1-t),art)
    out=np.where(reg[...,None],under,out)
    return np.clip(out,0,255).astype(np.uint8),reg.mean()

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')


# White things drawn inside a picture (a paper cup, a label, sugar) that the hole step would turn dark.
SOLID = {'rb-no-cards-6', 'rb-house-fire-6', 'rb-eye-injury-4', 'rb-insulin-1', 'rb-poison-2', 'rb-poison-3', 'rb-low-sugar-3', 'rb-eye-injury-3'}
# Something pale and flat that really is there: a wall, a tablecloth, a cut-away room.
KEEP = {
    'rb-lithium-6', 'ors-wait', 'rb-camp-food-0', 'death-wrap', 'rb-camp-ticks-0',
    'rb-car-no-start-6', 'burn-no-ice', 'for-no', 'flood-no-walk', 'rb-poison-8',
    'rb-low-sugar-2', 'rb-head-injury-7', 'rb-save-seed-8', 'ors-pee', 'rb-baby-feed-3',
    'rb-car-battery-3', 'wound-no-alcohol', 'rb-well-flood-0', 'rb-pets-1', 'power-no-candle',
    'rb-germs-7', 'light-lamp', 'ors-fresh', 'ors-sugar', 'ors-water',
    'ors-stir', 'save-fill', 'fire-no-tent', 'rb-pets-5', 'for-acorn',
    'rb-camp-plan-6', 'rb-pandemic-0', 'rb-roof-tarp-5', 'rb-roof-tarp-3', 'snake-cover',
    'soap-cure', 'rb-inverter-3', 'step-tooth-2', 'rb-tan-5', 'rb-pandemic-3',
    'rb-mold-4', 'hz-basement', 'rb-pandemic-6', 'rb-solar-12v-5', 'rb-camp-long-1',
    'rb-grain-2', 'rb-calendar-4', 'rb-siphon-5', 'rb-unrest-5', 'cold-wrap',
}
# save-gallon was fixed by hand (its circle filled with peach first): do not make it again with this.
# Thin dark wires or pale line art that would vanish on the dark page: only dimmed.
DIM = {'rb-tree-line-0', 'rb-tree-line-4', 'rb-asthma-3', 'rb-well-flood-1', 'rb-well-flood-7'}


def picture(f):
    n = os.path.basename(f)[:-5]
    r = None if n in DIM else dark(f, holes=n not in SOLID)[0]
    if r is None:  # a full scene with no paper: only dimmed
        p = np.asarray(Image.open(f).convert('RGB').resize((900, 650), Image.LANCZOS))
        r = (p * np.array([.86, .86, .84])).astype(np.uint8)
    Image.fromarray(r).save(f.replace('/ai/', '/dark/'), quality=74, method=4)


def icon(f):
    a = np.asarray(Image.open(f).convert('RGBA')).astype(np.float32)
    p = a[..., :3]
    k = np.clip((100 - p @ W) / 75, 0, 1)[..., None]
    navy = p[..., 2:] > p[..., :1] - 4
    lift = np.where(navy, np.array([44, 66, 104]), np.array([40, 40, 36]))
    a[..., :3] = np.clip(p + k * lift, 0, 255)
    out = os.path.join(os.path.dirname(f), 'dark', os.path.basename(f))
    Image.fromarray(a.astype(np.uint8)).save(out, quality=86, method=6)


if __name__ == '__main__':
    for d in ('show/dark', 'icons/dark'):
        os.makedirs(os.path.join(ROOT, d), exist_ok=True)
    names = set(sys.argv[1:])
    want = lambda f, d: (os.path.basename(f)[:-5] in names) if names else not os.path.exists(os.path.join(ROOT, d, os.path.basename(f)))
    pics = [f for f in sorted(glob.glob(os.path.join(ROOT, 'show/ai/*.webp'))) if want(f, 'show/dark')]
    icons = [f for f in sorted(glob.glob(os.path.join(ROOT, 'icons/*.webp'))) if want(f, 'icons/dark')]
    with Pool() as pool:
        pool.map(picture, pics)
        pool.map(icon, icons)
    print(len(pics), 'pictures,', len(icons), 'icons')
