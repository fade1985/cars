# Calcula a la vez dónde estaba cada cámara y dónde está cada punto marcado en puntos.py:  python ajuste.py; luego python ancho.py .838 (anchura oficial entre molduras / 2) y python planas.py
import numpy as np, json, sys
import os; os.chdir(os.path.dirname(os.path.abspath(__file__))); CACHE='../../../cache/orion/'; os.makedirs(CACHE,exist_ok=True)
from puntos import *
OB=list(obs()); NP_=list(P); F=list(TAM); BAT=2.525
def rot(r):
    t=np.linalg.norm(r); 
    if t<1e-12: return np.eye(3)
    k=r/t; K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
# cámaras de partida, a ojo por el tipo de foto: posición y punto al que mira (x derecha, y delante, z arriba)
INI={'delantera-34':((3.5,6.5,1.5),1.6),'trasera-34':((3.8,-6,1.6),1.6),'trasera':((0,-6,1.6),1.2),'frontal':((0,5.5,1.9),1.2),'lateral-rojo':((-7,0,1.2),1.6),'lateral-gris':((-7,.3,1.6),1.6)}
def mira(p):
    p=np.array(p,float); d=np.array([0,0,.65])-p; d/=np.linalg.norm(d); r=np.cross(d,[0,0,1]); r/=np.linalg.norm(r); return np.array([r,np.cross(r,d),-d])
R0={f:mira(INI[f][0]) for f in F}; nc=10  # rot3 pos3 logf cx cy k1
idx={n:i for i,n in enumerate(NP_)}; cam0=[]
for f in F: cam0+= [0,0,0,*INI[f][0],np.log(INI[f][1]),0,0,0]
cen={n for n,l in P.items() if all(o[3]=='C' for o in l)}
X0=[]
rng=np.random.default_rng(1)
GUESS={'del':(.6,1.5,.7),}
for n in NP_: X0+=[0 if n in cen else .7,0,.7]
X0=np.array(X0,float); iD,iT=idx['buje_del'],idx['buje_tras']
ob_f=np.array([F.index(o[1]) for o in OB]); ob_p=np.array([idx[o[0]] for o in OB]); ob_s=np.array([{'D':1,'I':-1,'C':0}[o[2]] for o in OB]); ob_u=np.array([[o[3],o[4]] for o in OB]); ob_w=np.array([o[5] for o in OB]); W=np.array([TAM[f][0] for f in F]); H=np.array([TAM[f][1] for f in F])
RR=np.array([R0[f] for f in F])
def proy(c,X,fi,s):
    c=c.reshape(-1,nc); R=np.array([rot(c[i,:3])@RR[i] for i in range(len(c))]); Q=X*np.stack([s,np.ones_like(s),np.ones_like(s)],1); d=np.einsum('nij,nj->ni',R[fi],Q-c[fi,3:6]); z=np.maximum(-d[:,2],.3); a=d[:,0]/z; b=-d[:,1]/z; fo=np.exp(c[fi,6]); r2=a*a+b*b; k=1+c[fi,9]*r2
    return np.stack([W[fi]*(.5+c[fi,7]+fo*a*k),H[fi]/2+W[fi]*(c[fi,8]+fo*b*k)],1)
def res(v,sig,rob=True):
    c=v[:len(F)*nc]; X=v[len(F)*nc:].reshape(-1,3); s=ob_s.astype(float).copy()
    e=(proy(c,X[ob_p],ob_f,s)-ob_u)/W[ob_f][:,None]*1000*ob_w[:,None]  # milésimas del ancho de la foto
    if rob: n=np.linalg.norm(e,axis=1); g=np.where(n>3,np.sqrt(6*np.maximum(n,1e-9)-9)/np.maximum(n,1e-9),1); e=e*g[:,None]
    return np.concatenate([e.ravel(),priors(v,sig)])
ANCHO=float(sys.argv[1]) if len(sys.argv)>1 and __name__=="__main__" else 0
def priors(v,sig):
    C=v[:len(F)*nc].reshape(-1,nc); X=v[len(F)*nc:].reshape(-1,3)
    pri=[C[:,7]*sig['pp'],C[:,8]*sig['pp'],C[:,9]*sig['k'],(C[:,6]-np.array([np.log(INI[f][1]) for f in F]))*sig['f'],(X[:,0]-.7)*sig['x']*np.array([n not in cen for n in NP_]),X[:,1]*sig['x'],(X[:,2]-.7)*sig['x'],
      np.array([X[iD,1]-X[iT,1]-BAT,X[iD,1]+X[iT,1],X[iD,2]-X[iT,2],X[iD,2]-.288,X[iD,0]-X[iT,0]])*np.array([3000,3000,3000,3000,30])]
    if ANCHO: pri.append(np.array([(X[idx['jB_moldura'],0]-ANCHO)*2000]))
    return np.concatenate(pri)
def lm(v,sig,n=60):
    lam=1e-2; r=res(v,sig); 
    for _ in range(n):
        h=1e-6; J=np.zeros((len(r),len(v))); no=2*len(ob_p); nC=len(F)*nc; co=np.repeat(ob_f,2); po=np.repeat(ob_p,2); fil=np.arange(no)
        for k in range(nc): q=v.copy(); q[k:nC:nc]+=h; d=(res(q,sig)[:no]-r[:no])/h; J[fil,co*nc+k]=d
        for k in range(3): q=v.copy(); q[nC+k::3]+=h; d=(res(q,sig)[:no]-r[:no])/h; J[fil,nC+po*3+k]=d
        pr0=priors(v,sig)
        for i in range(len(v)): q=v.copy(); q[i]+=h; J[no:,i]=(priors(q,sig)-pr0)/h
        A=J.T@J; g=J.T@r; ok=False
        for _ in range(8):
            d=np.linalg.solve(A+lam*np.diag(np.diag(A)+1e-6),-g); q=v+d; rq=res(q,sig)
            if rq@rq<r@r: ok=True; mej=(r@r-rq@rq)/(r@r); v,r=q,rq; lam=max(lam/5,1e-9); break
            lam*=5
        if not ok or mej<1e-7: break
    return v,r
if __name__=='__main__':
    v=np.concatenate([cam0,X0]).astype(float)
    for sig in ({'pp':200,'k':200,'f':20,'x':3},{'pp':60,'k':100,'f':5,'x':.3},{'pp':25,'k':60,'f':1,'x':.02}): v,r=lm(v,sig); print('coste',round(float(r@r),1))
    np.save(CACHE+'ba%s.npy'%(sys.argv[1] if ANCHO else ''),v); C=v[:len(F)*nc].reshape(-1,nc); X=v[len(F)*nc:].reshape(-1,3); e=np.linalg.norm(proy(v[:len(F)*nc],X[ob_p],ob_f,ob_s.astype(float))-ob_u,axis=1)
    for i,f in enumerate(F): m=ob_f==i; print(f'{f:13} n={m.sum():3} error medio {e[m].mean():.2f} px, máx {e[m].max():.1f}; focal {np.exp(C[i,6])*36:.0f} mm, cámara {np.round(C[i,3:6],2)}, centro {np.round(C[i,7:9],3)}, k1 {C[i,9]:.3f}')
    # error en mm sobre el coche
    for n in NP_:
        m=np.where(ob_p==idx[n])[0]; print(f'{n:17}',np.round(X[idx[n]],3),' '.join(f'{F[ob_f[j]][:3]+F[ob_f[j]][-1]}{"DCI"[1-ob_s[j]]}:{e[j]/W[ob_f[j]]*np.linalg.norm(C[ob_f[j],3:6]-X[idx[n]]*[ob_s[j],1,1])/np.exp(C[ob_f[j],6])*1000:.0f}' for j in m))
