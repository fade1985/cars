"""El molde de Tripo visto desde siete lados, en mapas de alturas de un milímetro por píxel: la media de las dos mitades del coche."""
import sys; from pathlib import Path; sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
import civic as c, numpy as np, cv2
from concurrent.futures import ProcessPoolExecutor
D=str(c.RAIZ/'tools/cache/civic')+'/'; r=2**-.5
# cada vista: eje a, eje b, altura (filas sobre x,y,z) y caja; un milímetro por píxel
VISTAS={'lado':([0,0,1],[0,1,0],[1,0,0],(-2.15,2.15,.10,1.48)),
 'arriba':([1,0,0],[0,0,1],[0,1,0],(-.95,.95,-2.15,2.15)),
 'hombro':([0,0,1],[-r,r,0],[r,r,0],(-2.15,2.15,-.56,.72)),
 'morro':([r,0,r],[0,1,0],[r,0,-r],(-1.75,.35,.08,1.0)),
 'zaga':([r,0,-r],[0,1,0],[r,0,r],(-1.75,.35,.08,1.48)),
 'aleron':([1,0,0],[0,r,-r],[0,r,r],(-.75,.75,-.62,.02)),
 'atras':([1,0,0],[0,1,0],[0,0,1],(-.95,.95,.08,1.48))}
MINH={'lado':.45,'arriba':.45,'hombro':.5,'morro':.9,'zaga':.9,'atras':1.0,'aleron':1.5}
def campo(a):
    nom,lado=a; A,B,H,caja=VISTAS[nom]; d=np.load(D+'scan.npz'); P,Q,I=d['P'].copy(),d['Q'].copy(),d['I']; P[:,0]*=lado; Q[:,0]*=lado; a_,b,h,m=P@A,P@B,P@H,Q@H; px=.001; W,Hh=round((caja[1]-caja[0])/px),round((caja[3]-caja[2])/px)
    k=(m[I]>.10).all(1)&(h[I]>MINH[nom]).all(1)&(a_[I].max(1)>caja[0])&(a_[I].min(1)<caja[1])&(b[I].max(1)>caja[2])&(b[I].min(1)<caja[3]); T=I[k]; im=np.full((Hh,W),-9.,'f4'); u=(a_-caja[0])/px; v=(b-caja[2])/px
    for t in T[np.argsort(h[T].mean(1))]:
        X0,Y0=u[t],v[t]; x0,x1=max(int(np.ceil(X0.min())),0),min(int(X0.max()),W-1); y0,y1=max(int(np.ceil(Y0.min())),0),min(int(Y0.max()),Hh-1)
        if x1<x0 or y1<y0: continue
        d_=(Y0[1]-Y0[2])*(X0[0]-X0[2])+(X0[2]-X0[1])*(Y0[0]-Y0[2])
        if abs(d_)<1e-9: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); l0=((Y0[1]-Y0[2])*(X-X0[2])+(X0[2]-X0[1])*(Y-Y0[2]))/d_; l1=((Y0[2]-Y0[0])*(X-X0[2])+(X0[0]-X0[2])*(Y-Y0[2]))/d_; l2=1-l0-l1; q=l0*h[t[0]]+l1*h[t[1]]+l2*h[t[2]]; o=(l0>-1e-3)&(l1>-1e-3)&(l2>-1e-3)&(q>im[Y,X]); im[Y[o],X[o]]=q[o]
    return nom,lado,im
def dibuja(nom,h):
    caja=VISTAS[nom][3]; k=h>-8; w=cv2.GaussianBlur(k.astype('f4'),(0,0),2.2); g=cv2.GaussianBlur(np.where(k,h,0),(0,0),2.2)/np.maximum(w,1e-3); gx,gy=cv2.Sobel(g,cv2.CV_32F,1,0,ksize=3)/8e-3,cv2.Sobel(g,cv2.CV_32F,0,1,ksize=3)/8e-3; l=-cv2.Laplacian(g,cv2.CV_32F,ksize=5); l[w<.97]=0
    n=1/np.sqrt(1+gx*gx+gy*gy); i=np.clip(150+l*22000,0,255); i=np.where(w>.5,i,70).astype('u1'); i=cv2.cvtColor(i,cv2.COLOR_GRAY2BGR); i[...,0]=np.clip(i[...,0]*.8+gx*30,0,255); i[...,2]=np.clip(i[...,2]*.8+gy*30,0,255); i=i[::-1].copy(); H,W=i.shape[:2]
    for v in np.arange(np.ceil(caja[0]*10),caja[1]*10)/10: x=int((v-caja[0])*1000); cv2.line(i,(x,0),(x,H),(0,200,200) if abs(v*2%1)<1e-6 else (120,150,60),1); cv2.putText(i,f'{v:.1f}',(x+2,12),0,.42,(0,255,255),1)
    for v in np.arange(np.ceil(caja[2]*10),caja[3]*10)/10: y=H-int((v-caja[2])*1000); cv2.line(i,(0,y),(W,y),(0,200,200) if abs(v*2%1)<1e-6 else (120,150,60),1); cv2.putText(i,f'{v:.1f}',(2,y-3),0,.42,(0,255,255),1)
    cv2.imwrite(D+f'g_{nom}.png',i)  # el relieve con cuadrícula, para medir los trazos encima
if __name__=='__main__':
    P,Q,U,I,_=c.leer(c.RAIZ/'modelos/civic_tripo.glb'); P,Q=c.sin_cuna(P,Q); np.savez(D+'scan.npz',P=P,Q=Q,I=I); R={}
    with ProcessPoolExecutor(4) as e:
        for nom,l,im in e.map(campo,[(n,l) for n in (sys.argv[1:] or VISTAS) for l in (1,-1)]): R[nom,l]=im
    for nom in (sys.argv[1:] or VISTAS):
        a,b=R[nom,1],R[nom,-1]; d=np.abs(a-b); m=np.where((a>-8)&(b>-8)&(d<.004),(a+b)/2,np.maximum(a,b)); np.savez(D+f'h_{nom}.npz',h=m); dibuja(nom,m); print(nom,m.shape,(d[(a>-8)&(b>-8)]>.004).mean().round(3))
