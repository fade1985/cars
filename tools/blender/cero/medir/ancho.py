import sys; A=float(sys.argv[1]); import numpy as np
import ajuste as a; from ajuste import CACHE
a.ANCHO=A; sig={'pp':25,'k':60,'f':1,'x':.02}; v=np.load(CACHE+'ba.npy'); nC=len(a.F)*a.nc
if A: v[nC::3]*=A/.808
v,r=a.lm(v,sig,40); a.ANCHO=0; c=a.res(v,sig); np.save(f'w{int(A*1000)}.npy',v); X=v[nC:].reshape(-1,3)
C=v[:nC].reshape(-1,a.nc); e=np.linalg.norm(a.proy(v[:nC],X[a.ob_p],a.ob_f,a.ob_s.astype(float))-a.ob_u,axis=1)
print(A,'coste',round(float(c@c),1),'px por foto',[round(float(e[a.ob_f==i].mean()),2) for i in range(6)],'focales',np.round(np.exp(C[:,6])*36),'jB_mold',X[a.idx['jB_moldura']].round(3),'antena z',X[a.idx['antena'],2].round(3))
