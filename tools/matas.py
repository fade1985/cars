"""Cuatro matas de hierba seca pintadas brizna a brizna, con los tonos de una foto de pasto -> public/datos/firmes/matas.webp

    python3 tools/matas.py withered_grass_diff_2k.jpg

El color va casi en gris: el de verdad lo pone cada mata en src/vegetacion.js.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
DESTINO=Path(__file__).resolve().parent.parent/'public/datos/firmes/matas.webp'
R=np.random.default_rng(5); N=512; K=4; G=N*K
foto=(np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((256,256),Image.LANCZOS)).reshape(-1,3)/255.)**2.2
SECO,VERDE=np.array([1.13,1,.80]),np.array([.86,1.06,.78]); l=foto.mean(1); foto=foto[(l>np.quantile(l,.45))&(l<np.quantile(l,.97))]; foto=foto/foto.mean(0); tono=lambda: (SECO if R.random()<.62 else VERDE)*(1+(foto[R.integers(len(foto))]-1)*.6)
srgb=lambda c: tuple(int(v) for v in 255*np.clip(c,0,1)**(1/2.2))
def brizna(d,x0,alto,cae,ancho,luz,t,tallo=False):
    n=26; s=np.linspace(0,1,n); sg=np.sign(cae) or 1
    x=x0+cae*(s**1.9)+np.sin(s*5+x0)*G*.003; y=G*1.0-alto*(s-.28*abs(cae)/max(alto,1)*s**3)
    w=ancho*(np.ones(n)*.8 if tallo else np.sin(np.clip(s*.86+.14,0,1)*np.pi)**.6*.9+.1)*(1-s**4*.6)
    for i in range(n-1):
        o=luz*(.34+.66*min(1,(G-y[i])/(G*.42)))*.62; c=t*o
        q=lambda e,f:[(x[i]+e*w[i],y[i]),(x[i]+f*w[i],y[i]),(x[i+1]+f*w[i+1],y[i+1]),(x[i+1]+e*w[i+1],y[i+1])]
        d.polygon(q(-1,1),fill=(*srgb(c*.82),255)); d.polygon(q(-.15*sg,.9*sg),fill=(*srgb(c*1.14),255))
    return x,y
def espiga(d,x,y,luz,t,largo):
    k=len(x); P=np.c_[x,y]; L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; fin=L[-1]
    for u in np.linspace(0,1,24):
        q=fin-largo*(1-u); px,py=np.interp(q,L,x),np.interp(q,L,y); ax,ay=px-np.interp(q-20,L,x),py-np.interp(q-20,L,y); a=np.arctan2(ay,ax)
        for lado in (-1,1):
            b=a+lado*(.28+.5*(1-u))*R.uniform(.6,1.2); r=largo*.135*(1.05-u*.6)*R.uniform(.8,1.2); m=r*.17; ex,ey=px+np.cos(b)*r,py+np.sin(b)*r; nx,ny=-np.sin(b)*m,np.cos(b)*m
            c=t*luz*.66*R.uniform(.72,1.15); mx,my=(px+ex)/2,(py+ey)/2; d.polygon([(px,py),(mx+nx,my+ny),(ex,ey),(mx-nx,my-ny)],fill=(*srgb(c),255))
hoja=[]
for c,(n,alto,abre,cabezas,fino) in enumerate([(95,.62,.30,0,1.),(80,.84,.22,0,1.05),(70,.60,.24,9,.95),(60,.52,.26,15,.9)]):
    im=Image.new('RGBA',(G,G),(0,0,0,0)); d=ImageDraw.Draw(im); cosas=[(k/n,False) for k in range(n)]+[(R.uniform(.25,.95),True) for _ in range(cabezas)]
    for z,es in sorted(cosas):
        x0=G*(.5+np.clip(R.normal(0,.16),-.33,.33)); fuera=(x0/G-.5); luz=.62+.5*z; t=tono()
        if es:
            h=G*R.uniform(.72,.93); x,y=brizna(d,x0,h,G*np.clip(fuera*.35+R.normal(0,.07),-.14,.14),G*.0030,luz*1.05,t*np.array([1.04,1,.9]),True); espiga(d,x,y,luz*1.08,t*np.array([1.06,.98,.86]),G*R.uniform(.13,.2))
        else:
            h=G*alto*R.uniform(.45,1.12); cae=np.clip(fuera*.6+R.normal(0,abre*.5),-abs(.47-abs(fuera)) if fuera<0 else -.42,abs(.47-abs(fuera)) if fuera>0 else .42)*G
            brizna(d,x0,h,cae,G*R.uniform(.0038,.0075)*fino,luz,t)
    a=np.asarray(im).astype(float)/255; a=np.dstack([a[...,:3]**2.2*a[...,3:],a[...,3:]]).reshape(N,K,N,K,4).mean((1,3)); rgb=a[...,:3]/np.maximum(a[...,3:],1e-4)
    i=distance_transform_edt(a[...,3]<.25,return_distances=False,return_indices=True); hoja.append(np.dstack([rgb[tuple(i)]**(1/2.2),a[...,3]]))
    print(c,'cubre',round(a[...,3].mean(),3),'luz',round(float((rgb*a[...,3:]).sum()/a[...,3].sum()/3),3),'borde',a[:,[0,1,-1,-2],3].max().round(2))
o=np.concatenate(hoja,1); im=Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8),'RGBA'); im.save(DESTINO,quality=86,alpha_quality=90,exact=True)
