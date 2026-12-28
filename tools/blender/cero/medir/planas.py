# quita la distorsión a las fotos y guarda las cámaras como estenopeicas puras
import numpy as np, json, sys; from PIL import Image
import ajuste as a; from ajuste import CACHE
v=np.load('w838.npy'); C=v[:len(a.F)*a.nc].reshape(-1,a.nc); X=v[len(a.F)*a.nc:].reshape(-1,3); s={}
import os; R0='../../../../referencias/'
for i,f in enumerate(a.F):
    p=[x for x in os.listdir(R0) if x.startswith(f+'.')][0]; im=np.array(Image.open(R0+p).convert('RGB')).astype(np.float32); H,W=im.shape[:2]; assert (W,H)==a.TAM[f],(f,W,H)
    c=C[i]; fo=np.exp(c[6]); esc=2 if W<1100 else 1; w,h=W*esc,H*esc; V,U=np.mgrid[0:h,0:w]; x=((U+.5)/w-.5-c[7])/fo; y=((V+.5)/esc-H/2-W*c[8])/W/fo; k=1+c[9]*(x*x+y*y)
    su=W*(.5+c[7]+fo*x*k)-.5; sv=H/2+W*(c[8]+fo*y*k)-.5; su=su.clip(0,W-1.001); sv=sv.clip(0,H-1.001); iu,iv=su.astype(int),sv.astype(int); du,dv=(su-iu)[...,None],(sv-iv)[...,None]
    o=(im[iv,iu]*(1-du)+im[iv,iu+1]*du)*(1-dv)+(im[iv+1,iu]*(1-du)+im[iv+1,iu+1]*du)*dv; Image.fromarray(o.clip(0,255).astype(np.uint8)).save(f'{CACHE}p_{f}.png')
    s[f]=dict(R=(a.rot(c[:3])@a.RR[i]).tolist(),sitio=c[3:6].tolist(),focal=fo,centro=[c[7],c[8]],ancho=w,alto=h)
json.dump(s,open('cam.json','w')); json.dump({n:X[i].tolist() for n,i in a.idx.items()},open(CACHE+'pts.json','w'))
