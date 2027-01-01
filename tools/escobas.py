"""Dos ramos de escoba pintados vara a vara -> public/datos/firmes/escobas.webp

    python3 tools/escobas.py

MEDIO es el tono medio (lineal); el de cada mata lo pone MATIZ, en src/vegetacion.js.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
DESTINO=Path(__file__).resolve().parent.parent/'public/datos/firmes/escobas.webp'
R=np.random.default_rng(11); N=512; K=4; G=N*K; MEDIO=np.array([.165,.235,.092])
VERDE,GRIS,PARDO=np.array([.72,1.05,.38]),np.array([.80,.98,.56]),np.array([.62,.46,.30])
def vara(d,x,y,a,largo,ancho,luz,t,nivel,curva):
    n=max(6,int(largo/26)); p=[(x,y)]; an=[a]; paso=largo/n
    for i in range(n):
        a+=curva/n+R.normal(0,.022); a*=.985 if nivel else 1; x+=np.sin(a)*paso; y-=np.cos(a)*paso; p.append((x,y)); an.append(a)
    hijas=[]
    for i in range(n):
        s=i/n; w=ancho*(1-.62*s); (x0,y0),(x1,y1)=p[i],p[i+1]; h=(G-y0)/G; c=(PARDO+(t-PARDO)*np.clip((h-.10)/.30,0,1) if nivel==0 else t)*luz*(.42+.58*min(1,h/.62)); nx,ny=np.cos(an[i]),np.sin(an[i])
        q=lambda e,f:[(x0+nx*w*e,y0+ny*w*e),(x0+nx*w*f,y0+ny*w*f),(x1+nx*w*f,y1+ny*w*f),(x1+nx*w*e,y1+ny*w*e)]
        d.polygon(q(-1,1),fill=(*srgb(c*.74),255)); d.polygon(q(-.1,.75),fill=(*srgb(c*1.22),255)) # la vara tiene aristas: un lado en sombra
        if nivel and R.random()<.24: # hojillas
            l=G*.006*R.uniform(.7,1.4); b=an[i]+R.choice([-1,1])*R.uniform(.5,1.); ex,ey=x0+np.sin(b)*l*2,y0-np.cos(b)*l*2; mx,my=(x0+ex)/2,(y0+ey)/2; d.polygon([(x0,y0),(mx+np.cos(b)*l*.4,my+np.sin(b)*l*.4),(ex,ey),(mx-np.cos(b)*l*.4,my-np.sin(b)*l*.4)],fill=(*srgb(c*1.15),255))
        if nivel<2 and s>(.15 if nivel==0 else .12) and R.random()<(.62 if nivel==0 else .5): hijas.append((x1,y1,an[i]+(1 if (i+nivel)%2 else -1)*R.uniform(.20,.48),largo*(1-s*.55)*(.44 if nivel==0 else .42)*R.uniform(.6,1.15),max(w*.68,G*.0017)))
    for hx,hy,ha,hl,hw in hijas: vara(d,hx,hy,ha,hl,hw,luz*R.uniform(.86,1.14),t,nivel+1,-np.sign(ha)*R.uniform(0,.25))
srgb=lambda c: tuple(int(v) for v in 255*np.clip(c*.5,0,1)**(1/2.2))
celdas=[]
for c,(n,abre) in enumerate([(17,.31),(13,.22)]):
    im=Image.new('RGBA',(G,G),(0,0,0,0)); d=ImageDraw.Draw(im)
    for k in range(n):
        f=(k*.618)%1; a=(f-.5)*2*abre+R.normal(0,.03); luz=.55+.6*k/n; t=(VERDE if R.random()<.7 else GRIS)*R.uniform(.9,1.1)
        vara(d,G*(.5+(f-.5)*.20),G*1.0,a,G*R.uniform(.68,.86)*(1-abs(a)*.30),G*.0042,luz,t,0,a*R.uniform(-.2,.5))
    a=np.asarray(im).astype(float)/255; a=np.dstack([a[...,:3]**2.2*a[...,3:],a[...,3:]]).reshape(N,K,N,K,4).mean((1,3)); rgb=a[...,:3]/np.maximum(a[...,3:],1e-4); m=(rgb*a[...,3:]).sum((0,1))/a[...,3].sum(); rgb=rgb*(MEDIO/m)
    i=distance_transform_edt(a[...,3]<.25,return_distances=False,return_indices=True); celdas.append(np.dstack([np.clip(rgb[tuple(i)],0,1)**(1/2.2),a[...,3]]))
    print(c,'cubre',round(a[...,3].mean(),3),'borde',a[:,[0,-1],3].max().round(2),a[0,:,3].max().round(2))
im=Image.fromarray((np.clip(np.concatenate(celdas,1),0,1)*255+.5).astype(np.uint8),'RGBA'); im.save(DESTINO,quality=84,alpha_quality=88,exact=True)
