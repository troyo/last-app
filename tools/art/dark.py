"""Makes the dark mode copies of the guide pictures and tile icons.

The drawings sit on pale paper with a cream sun behind them, and both glare on a dark page. This
treats the paper AND the sun as background: it cuts the drawing out, paints the app's dark green
behind it, puts a soft lamplight glow where the sun was, turns the shadow people stand on dark
green, and lightens navy cloth and dark hair so they stay clear.

It can't always tell a white cup from the paper, so about one picture in five has a line in
dark-fixes.json that says what is what. Check every new copy by eye next to the original:
nothing in a first aid picture may disappear.

Needs: pip install numpy pillow opencv-python-headless
Run from anywhere: python3 tools/art/dark.py [name ...]
With no names it makes only the copies that are missing. Then: node tools/art/index-dark.mjs

dark-fixes.json, in the dark copy's pixels (900 x 650). A shape is [x0,y0,x1,y1] for a box,
[x,y,r] for a circle, ["e",x,y,rx,ry] for an oval, or a list of points:
  hold     everything in the shape is drawing
  hug      the same, minus loose paper touching the shape's edge
  key      [shape, light]: anything in the shape brighter than this is background
           (skin is about 160-200, green 150-165, the sun 200-230, paper 230)
  wipe     everything in the shape is background
  clear    pale things in the shape are background
  sun      light warm things in the shape are background
  amber    strong orange sun in the shape is background
  bg, fg   [x,y]: the patch of one color at this point is background / drawing
  feather  fade out the drawing's edge here
  shade    the pale shadow under things in the shape is ground
  contrast [shape, k]: white on white in the shape gets k times clearer (clumps in a bad vial)
  smoke    redraw faint smoke, steam or motion lines here in light gray
"""
import glob
import json
import os
import sys
from multiprocessing import Pool

import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..', 'assets')
FIXES = json.load(open(os.path.join(HERE, 'dark-fixes.json')))
# Fixed by hand in a picture editor: never make these again with this.
BY_HAND = {'save-fill', 'save-gallon'}

cv2.setNumThreads(1)
W=np.array([.3,.59,.11],np.float32)
D=np.array([33,50,44],np.float32)      # PICTURE_DARK
GLOW=np.array([128,102,66],np.float32)  # the sun, as lamplight
GROUND=np.array([52,72,64],np.float32) # the soft patch people stand on
mx=lambda x:cv2.max(cv2.max(x[...,0],x[...,1]),x[...,2])
def pick(l,n,ids):
    t=np.zeros(n,bool); t[ids]=True; return t[l]
g=lambda x,s:cv2.GaussianBlur(x.astype(np.float32),(0,0),s)
def wide(x,s):
    k=max(1,int(s//3)); h,w=x.shape[:2]
    y=cv2.resize(x.astype(np.float32),(w//k,h//k),interpolation=cv2.INTER_AREA)
    return cv2.resize(cv2.GaussianBlur(y,(0,0),s/k,borderType=cv2.BORDER_REPLICATE),(w,h),interpolation=cv2.INTER_LINEAR)
def fill(x,m,s):
    "x averaged over the pixels in m only, carried smoothly under everything else"
    m=m.astype(np.float32); out=None; done=None
    for q in (s,s*4,s*16):
        k=wide(m,q); v=wide(x*(m[...,None] if x.ndim==3 else m),q)/np.maximum(k,1e-5)[...,None] if x.ndim==3 else wide(x*m,q)/np.maximum(k,1e-5)
        c=np.clip(k*8,0,1)
        if out is None: out=v*(c[...,None] if x.ndim==3 else c); done=c
        else:
            a=(1-done)*c; out=out+v*(a[...,None] if x.ndim==3 else a); done=done+a
    return out/np.maximum(done,1e-4)[...,None] if x.ndim==3 else out/np.maximum(done,1e-4)
K=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def comps(m):
    n,l,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=4); return n,l,st
def region(p):
    H,Wd=p.shape[:2]
    b=np.concatenate([p[:6].reshape(-1,3),p[-6:].reshape(-1,3),p[:,:6].reshape(-1,3),p[:,-6:].reshape(-1,3)])
    ok=(b.min(1)>205)&(b.max(1)-b.min(1)<28)
    if ok.mean()<.12: return None
    paper=np.median(b[ok],0)
    s=g(p,1.0); d=s-paper
    gx=cv2.Sobel(s,cv2.CV_32F,1,0)/8; gy=cv2.Sobel(s,cv2.CV_32F,0,1)/8
    G=np.hypot(gx,gy)
    warm=(s[...,0]-s[...,2])-(paper[0]-paper[2])
    # paper to sun: red stays up, green falls slowly as the blue drops away
    fam=(d[...,0]>-16)&(d[...,1]>-14-.36*np.maximum(warm,0))&(d[...,1]<14)&(d[...,2]<12)&(warm>-9)&(warm<120)
    fam&=(d[...,1]<9)|(warm>12)
    smooth=(G[...,1]<2.4)&(G[...,0]<6)&(G[...,2]<9)
    m=fam&smooth
    n,l,st=comps(m)
    e=np.zeros_like(m); e[:3]=e[-3:]=True; e[:,:3]=e[:,-3:]=True
    cnt=np.bincount(l.ravel(),minlength=n)
    ids=np.unique(l[m&e&(warm<14)]); ids=ids[ids>0]
    reg=pick(l,n,ids)
    if reg.mean()<.05: return None
    return paper,s,d,G,warm,smooth,m,l,n,cnt,reg
def shape(sh,q):
    z=np.zeros(sh,np.uint8)
    if q[0]=='e': cv2.ellipse(z,(int(q[1]),int(q[2])),(int(q[3]),int(q[4])),0,0,360,1,-1)
    elif not isinstance(q[0],(int,float)): cv2.fillPoly(z,[np.array(q,np.int32)],1)
    elif len(q)==3: cv2.circle(z,(int(q[0]),int(q[1])),int(q[2]),1,-1)
    else: z[int(q[1]):int(q[3]),int(q[0]):int(q[2])]=1
    return z>0
def flood(s,q,tol):
    t=q[2] if len(q)>2 else tol; im=np.clip(s,0,255).astype(np.uint8).copy(); z=np.zeros((s.shape[0]+2,s.shape[1]+2),np.uint8)
    cv2.floodFill(im,z,(int(q[0]),int(q[1])),0,(t,)*3,(t,)*3,4|cv2.FLOODFILL_FIXED_RANGE|cv2.FLOODFILL_MASK_ONLY|(1<<8))
    return cv2.morphologyEx(z[1:-1,1:-1],cv2.MORPH_CLOSE,K(5))>0
def sunny(p): return (p[...,0]>222)&(p[...,1]>140)&(p[...,2]>75)&(p[...,2]<205)&(p[...,0]-p[...,2]>22)&(p[...,0]>p[...,1]+6)
def pale(p): return (p.min(2)>140)&(p[...,0]>=p[...,1]-1)&(p[...,0]>=p[...,2]-10)
def circle(x,y,cx_=None,cy_=None):
    "is this edge the rim of the sun? x,y: the edge; cx_,cy_: every pixel of the patch"
    if len(x)<30: return False
    n0=len(cx_)
    if len(x)>1500: k=np.linspace(0,len(x)-1,1500).astype(int); x,y=x[k],y[k]
    if n0>3000: k=np.linspace(0,n0-1,3000).astype(int); cx_,cy_=cx_[k],cy_[k]
    keep=np.ones(len(x),bool)
    for _ in range(6):
        if keep.sum()<12: return False
        c=np.linalg.lstsq(np.c_[x[keep],y[keep],np.ones(keep.sum())],-(x[keep]**2+y[keep]**2),rcond=None)[0]
        cx,cy=-c[0]/2,-c[1]/2; q=cx*cx+cy*cy-c[2]
        if q<=0: return False
        rr=np.sqrt(q); e=np.abs(np.hypot(x-cx,y-cy)-rr); keep=e<max(3.,np.median(e)*1.2)
    e=e<4; arc=len(np.unique((np.arctan2(y-cy,x-cx)[e]*18/np.pi).astype(int)))*10
    return bool(e.mean()>.6 and 110<rr<430 and arc>=50 and (np.hypot(cx_-cx,cy_-cy)<rr+4).mean()>.985 and n0>.10*np.pi*rr*rr)
def cutout(p,fix):
    r=region(p)
    if r is None: return None
    paper,s,d,G,warm,smooth,m,l,n,cnt,reg=r
    # Smooth patches, each decided whole. It is background when it runs on from background
    # with no real change of color, or when its edge there is part of the sun's circle.
    core=(mx(G)<1.7)&(G[...,1]<1.2)
    cn,cl,cs=comps(core); A4=cs[:,4]
    fr=np.bincount(cl.ravel(),(m|((s[...,0]>222)&(s[...,1]>158)&(s[...,2]>95)&(warm>9))).ravel().astype(np.float32),minlength=cn)/np.maximum(A4,1)
    e=np.zeros(reg.shape,bool); e[:3]=e[-3:]=True; e[:,:3]=e[:,-3:]=True
    ed=np.zeros(cn); np.add.at(ed,cl[e&(warm<14)&m],1)
    okc=(ed>12)&(fr>.6); okc[0]=False
    cands=[i for i in np.nonzero((A4>120)&(fr>.6))[0] if i and not okc[i]]
    flo=np.bincount(cl.ravel(),reg.ravel().astype(np.float32),minlength=cn)/np.maximum(A4,1)
    # Skin next to an orange sun: redder for how strong it is than any sun is
    lb=cl.ravel(); mean=np.stack([np.bincount(lb,s[...,k].ravel(),minlength=cn) for k in range(3)],1)/np.maximum(A4,1)[:,None]
    rg=mean[:,0]-mean[:,1]; gb=mean[:,1]-mean[:,2]; skin=(rg+gb>45)&(rg>1.32*gb)&(A4>120)&~okc; skin[0]=False
    no=set(np.nonzero(skin)[0].tolist())
    for i in no: okc[i]=False
    cands=[i for i in cands if i not in no]
    for _ in range(4):
        A=okc[cl]; Bn=fill(s,A,3); nA=cv2.dilate(A.astype(np.uint8),K(19))>0; hit=False
        for i in cands:
            if okc[i]: continue
            x0,y0,w0,h0,_a=cs[i]; q=(slice(max(y0-9,0),y0+h0+9),slice(max(x0-9,0),x0+w0+9))
            c=cl[q]==i; edg=c&nA[q]; k=edg.sum()
            if k<25: continue
            dd=np.median((s[q]-Bn[q])[edg],0); wmed=np.median(warm[q][c]); good=np.abs(dd).max()<(5 if wmed>30 else 11 if flo[i]>.5 else 7) and dd[2]<5
            if not good and A4[i]>900:
                c2=cv2.dilate(c.astype(np.uint8),K(5))>0; yy_,xx_=np.nonzero(c2&(cv2.dilate((nA[q]&~c2).astype(np.uint8),K(3))>0)&nA[q]&~(cv2.erode(c2.astype(np.uint8),K(3))>0))
                sm=np.median(s[q][c],0)
                if sm[0]-sm[2]>paper[0]-paper[2]+8 and sm[0]>222 and len(xx_)>30:
                    good=circle(xx_.astype(float),yy_.astype(float),*np.nonzero(c)[::-1])
            if good: okc[i]=True; hit=True
        if not hit: break
    bad=(A4>120)&~okc; bad[list(no)]=True; bad[0]=False; lock=np.zeros(cn,bool); lock[list(no)]=True; lock[0]=False; lockm=cv2.dilate(lock[cl].astype(np.uint8),K(7))>0
    reg=(reg&~(cv2.dilate(bad[cl].astype(np.uint8),K(5))>0))|okc[cl]
    held=np.zeros(reg.shape,bool)
    for q in fix.get('hold',[]): held|=shape(reg.shape,q)
    if fix.get('hug'):
        hs=np.zeros(reg.shape,bool)
        for q in fix['hug']: hs|=shape(reg.shape,q)
        kk=np.zeros(reg.shape,bool)
        for q,T in fix.get('key',[]): kk|=shape(reg.shape,q)&((s@W)>T)
        for q in fix.get('bg',[]): kk|=flood(s,q,24)
        Bo=fill(p,(reg&~hs)|(cv2.erode((kk&~hs).astype(np.uint8),K(5))>0),6); near_=(mx(np.abs(s-Bo))<8)&hs
        near_=cv2.morphologyEx(near_.astype(np.uint8),cv2.MORPH_OPEN,K(3))>0
        hn,hl,_h=comps(near_); rim_=hs&~(cv2.erode(hs.astype(np.uint8),K(5))>0)
        t_=np.zeros(hn,bool); t_[np.unique(hl[rim_&near_])]=True; t_[0]=False
        out_=cv2.dilate((t_[hl]).astype(np.uint8),K(5))>0
        held|=hs&~out_; HUG=hs&out_
    for q in fix.get('fg',[]): held|=flood(s,q,22)
    gone=np.zeros(reg.shape,bool)
    if fix.get('hug'): gone|=HUG
    for q in fix.get('bg',[]):
        c=s[int(q[1]),int(q[0])]
        if c@W<150 or c[0]<c[1]-2 and c[2]<c[1]: print('dark seed',q,c.astype(int)); continue
        gone|=flood(s,q,24)
    for q in fix.get('clear',[]): gone|=shape(reg.shape,q)&pale(p)
    for q in fix.get('wipe',[]): gone|=shape(reg.shape,q)
    for q in fix.get('sun',[]): gone|=shape(reg.shape,q)&sunny(s)
    for q,T in fix.get('key',[]): gone|=shape(reg.shape,q)&(cv2.erode((s@W).astype(np.float32),K(3))>T-6)&((s@W)>T)
    for q in fix.get('amber',[]): gone|=shape(reg.shape,q)&(s[...,1]-s[...,2]>66)&(s[...,0]>232)&(s[...,1]>155)
    gone&=~held
    held|=lockm&~gone
    reg|=gone; reg&=~held
    mR,mG,mB=[np.bincount(l.ravel(),s[...,k].ravel(),minlength=n)/np.maximum(cnt,1) for k in range(3)]
    pink=(mR-mB>24)&(mR-mG>1.05*(mG-mB))
    for _ in range(3):
        B=fill(p,reg,10)
        dB=s-B; far=mx(np.abs(dB)); near=(far<np.where(warm>30,8,np.where(warm>10,17,12)))&(dB[...,2]<5)&(dB@W<5)
        frac=np.bincount(l.ravel(),near.ravel().astype(np.float32),minlength=n)/np.maximum(cnt,1)
        add=(cnt>14)&(frac>.65)&~pink; add[0]=False
        new=reg|add[l]
        # the line where the sun meets the paper: background on both sides, one much warmer
        hi=cv2.dilate(np.where(new,warm,-99).astype(np.float32),K(11)); lo=-cv2.dilate(np.where(new,-warm,-99).astype(np.float32),K(11))
        rim=(hi-lo>12)&(hi>-90)&(lo<90)&(s[...,0]>205)&(s[...,1]>140)&(warm>lo-4)&(warm<hi+14)
        new|=(cv2.morphologyEx(new.astype(np.uint8),cv2.MORPH_CLOSE,K(11))>0)&rim
        # crumbs of the sun's rim: small, and hardly different from what is around them
        fn,fl,fs=comps(~new); diff=np.where(new,0,mx(np.abs(p-B)))
        big=np.zeros(fn); q=(fs[:,4]<2500)[fl]&~new; np.maximum.at(big,fl[q],diff[q])
        dt=cv2.distanceTransform((~new).astype(np.uint8),cv2.DIST_L2,3); th=np.zeros(fn); np.maximum.at(th,fl[q],dt[q])
        c=(fs[:,4]<2500)&((big<30)|((th<3.3)&(big<48))); c[0]=False; new|=c[fl]
        # slivers of the sun's rim
        wm=np.zeros(fn); wm[:]=np.bincount(fl.ravel(),((s[...,0]>205)&(warm>8)&(s[...,1]>140)).ravel().astype(np.float32),minlength=fn)/np.maximum(fs[:,4],1)
        for i in np.nonzero((fs[:,4]<2500)&(fs[:,4]>25)&(th<5)&(wm>.7)&~c)[0]:
            if not i: continue
            x0,y0,w0,h0,_=fs[i]; yy_,xx_=np.nonzero(fl[y0:y0+h0,x0:x0+w0]==i)
            if max(w0,h0)<=20: continue
            xf,yf=xx_.astype(float),yy_.astype(float); cc=np.linalg.lstsq(np.c_[xf,yf,np.ones(len(xf))],-(xf**2+yf**2),rcond=None)[0]
            rr=np.sqrt(max(cc[0]**2/4+cc[1]**2/4-cc[2],0))
            if rr>60 and (np.abs(np.hypot(xf+cc[0]/2,yf+cc[1]/2)-rr)<3.5).mean()>.85: new[y0:y0+h0,x0:x0+w0]|=fl[y0:y0+h0,x0:x0+w0]==i
        new&=~held
        if (new&~reg).sum()<20: break
        reg=new
    B=fill(p,reg,10); dl=(s-B)@W; dc=mx(np.abs((s-B)-dl[...,None])); GG=mx(G)
    # ground: a flat gray-beige patch next to the paper, decided whole
    H=p.shape[0]; low=(GG<1.7)&~reg
    gn,gl,gs=comps(low); ga=gs[:,4]; inn=(dl<-5)&(dl>-62)&(dc<8)
    gf=np.bincount(gl.ravel(),inn.ravel().astype(np.float32),minlength=gn)/np.maximum(ga,1)
    touch=np.bincount(gl[cv2.dilate(reg.astype(np.uint8),K(15))>0].ravel(),minlength=gn)
    ids=[i for i in np.nonzero((ga>60)&(gf>.8))[0] if i and gs[i][1]+gs[i][3]/2>H*.5 and gs[i][2]>1.6*gs[i][3] and touch[i]>.25*np.sqrt(ga[i])]
    ground=pick(gl,gn,ids)&~held
    for q in fix.get('shade',[]):
        # a shadow is the paper made darker, about the same in every color
        rt=s/np.maximum(B,1); k=shape(reg.shape,q)&~held&(rt.mean(2)>.7)&(rt.mean(2)<.985)&(rt.max(2)-rt.min(2)<.13)&(rt[...,2]<rt[...,0]+.07)&(rt[...,1]<rt[...,0]+.02)
        k=cv2.morphologyEx(k.astype(np.uint8),cv2.MORPH_OPEN,K(3)); kn,kl,ks=comps(k); ground|=(ks[:,4]>40)[kl]&(k>0)
    ground&=~held
    # soft shadows and the patch's own rim: gray, no hard edge between them and the background
    soft=(dl<3)&(dl>-75)&(dc<10)&(GG<7)&~reg&~held
    rim=(dl<2)&(dl>-62)&(dc<12)&~reg
    if ground.any():
        for _ in range(6): ground|=(cv2.dilate(ground.astype(np.uint8),K(3))>0)&rim
    f=reg.copy()
    for _ in range(16): f|=(cv2.dilate(f.astype(np.uint8),K(3))>0)&soft&~ground
    reg=f; ground&=~reg
    # Hand-marked places have rough edges where something white meets the paper: round them off and
    # sweep up crumbs. Only pale pixels may change sides, so lines and dark things stay as they are.
    z=np.zeros(reg.shape,np.uint8)
    for k in ('hug','clear','sun','wipe','amber'):
        for q in fix.get(k,[]): z|=shape(reg.shape,q)
    for q,T in fix.get('key',[]): z|=shape(reg.shape,q)
    if z.any():
        may=(cv2.dilate(z,K(11))>0)&(mx(np.abs(s-B))<55)&~ground
        for r_ in (3.,2.): reg=np.where(may,g(reg|ground,r_)>.5,reg)
        n_,l_,t_=comps(~(reg|ground)); reg|=(t_[:,4]<90)[l_]&may&~(reg|ground)
        n_,l_,t_=comps(reg); reg&=~((t_[:,4]<60)[l_]&may&reg)
    return p,reg,ground,B,warm,s,G,fix
def compose(t):
    p,reg,ground,B,warm,s,G,fix=t
    # grow both back to the true edges
    sure=cv2.erode((~(reg|ground)).astype(np.uint8),K(7))>0
    bgAll=reg|ground
    w=np.clip((warm-7)/60,0,1); 
    wf=fill(w,reg,22); wf=np.clip(wide(wf,14),0,1)
    under=D+(GLOW-D)*(wf[...,None]**.85)*.85
    # ground
    gB=fill(p,ground,4) if ground.any() else B
    ga=np.zeros(reg.shape,np.float32)
    if ground.any():
        gg=cv2.morphologyEx(ground.astype(np.uint8),cv2.MORPH_CLOSE,K(9))
        ga=np.clip((g(gg,2.2)-.3)/.4,0,1)
    U=under*(1-ga[...,None])+(GROUND+.35*(under-D))*ga[...,None]
    # what lies behind each edge pixel, in the light picture
    Bl=np.where(ga[...,None]>.5,gB,B)
    out=~(bgAll)
    band=(cv2.dilate(bgAll.astype(np.uint8),K(9))>0)&out
    F=fill(p,sure,2.0); 
    hasF=wide(sure.astype(np.float32),2.0)>.004 
    v=F-Bl; vv=(v*v).sum(2)
    a1=((p-Bl)*v).sum(2)/np.maximum(vv,1)
    a2=mx(np.abs(p-Bl))/42
    a=np.where(hasF&(vv>500),a1,a2)
    a=np.clip((a-.12)/.76,0,1)
    a=np.where(band,a,np.where(out,1,0)).astype(np.float32)[...,None]
    for q in fix.get('feather',[]):
        k=shape(reg.shape,q)&((p@W)>120); soft=np.clip(g(out,10)*2.2-1.15,0,1); a=np.where(k[...,None],a*soft[...,None],a)
    for q in fix.get('smoke',[]):
        k=shape(reg.shape,q); b0=fill(p,reg&~cv2.dilate(k.astype(np.uint8),K(9)).astype(bool),12)
        t_=np.clip(g(np.abs((p-b0)@W),1.2)/30-.12,0,.62)*g(k,5)*reg
        U=U+(np.array([176,176,172],np.float32)-U)*t_[...,None]
    col=(p-(1-a)*Bl)/np.maximum(a,.25); col=np.where(a>.98,p,np.clip(col,0,255))
    for q,k in fix.get('contrast',[]):
        m=g(shape(reg.shape,q),1.5)[...,None]; b0=np.stack([wide(col[...,i],14) for i in range(3)],2)
        col=col+(np.clip(b0*.84+(col-b0)*k,0,255)-col)*m
    col=tone(col)
    return np.clip(col*a+U*(1-a),0,255).astype(np.uint8)
def tone(c):
    L=c@W; ch=c.max(2)-c.min(2)
    # bright pale things come down
    x=np.clip((L-150)/105,0,1); k=1-.16*x-.12*x*np.clip(1-ch/60,0,1)
    out=c*k[...,None]*np.array([1,.985,.95],np.float32)
    # near-black cloth, hair and boots come up so they stay clear of the page; eyes and thin lines do not
    dk=np.clip((105-L)/75,0,1); area=np.clip(wide(dk,6)*1.7,0,1)
    lift=(dk*area)[...,None]
    blue=np.clip((c[...,2]-c[...,0])/30,0,1)[...,None]
    return out+lift*(np.array([34,42,58])*blue+np.array([44,41,38])*(1-blue))


def picture(f):
    n = os.path.basename(f)[:-5]
    im = Image.open(f).convert('RGB').resize((900, 650), Image.LANCZOS)
    parts = cutout(np.asarray(im).astype(np.float32), FIXES.get(n, {}))
    if parts is None:  # a full scene with no paper: only dimmed
        r = (np.asarray(im) * np.array([.86, .86, .84])).astype(np.uint8)
    else:
        r = compose(parts)
    Image.fromarray(r).save(f.replace('/ai/', '/dark/'), quality=74, method=6)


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
    for n in sorted(names & BY_HAND):
        print('skipped, fixed by hand:', n)
    pics = [f for f in pics if os.path.basename(f)[:-5] not in BY_HAND]
    with Pool() as pool:
        pool.map(picture, pics)
        pool.map(icon, icons)
    print(len(pics), 'pictures,', len(icons), 'icons')
