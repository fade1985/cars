# Del píxel de una foto al coche: cortes con un plano, puntos vistos en varias fotos y líneas vistas en dos
import numpy as np, json, ajuste as a
from puntos import T,TAM
v=np.load('w838.npy'); C=v[:len(a.F)*a.nc].reshape(-1,a.nc); PT=json.load(open(a.CACHE+'pts.json'))
def rayo(t,X,Y):  # recorte, píxel del recorte → origen y dirección
    f,x0,y0,k=T[t]; i=a.F.index(f); W,H=TAM[f]; c=C[i]; u,w=x0+X*k,y0+Y*k; fo=np.exp(c[6]); x=xd=(u/W-.5-c[7])/fo; y=yd=((w-H/2)/W-c[8])/fo
    for _ in range(8): q=1+c[9]*(x*x+y*y); x,y=xd/q,yd/q
    R=a.rot(c[:3])@a.RR[i]; return c[3:6],R.T@np.array([x,-y,-1])
def en(t,X,Y,**p):  # corta con x=, y= o z=
    o,d=rayo(t,X,Y); (k,q),=p.items(); i='xyz'.index(k); return o+d*((q-o[i])/d[i])
def tri(*l):  # varios (recorte,X,Y[,signo])
    A=np.zeros((3,3)); b=np.zeros(3)
    for m in l:
        o,d=rayo(*m[:3]); s=m[3] if len(m)>3 else 1; o=o*[s,1,1]; d=d*[s,1,1]; d=d/np.linalg.norm(d); M=np.eye(3)-np.outer(d,d); A+=M; b+=M@o
    p=np.linalg.solve(A,b); e=[]
    for m in l: o,d=rayo(*m[:3]); s=m[3] if len(m)>3 else 1; o=o*[s,1,1]; d=d*[s,1,1]; d=d/np.linalg.norm(d); e.append(np.linalg.norm((np.eye(3)-np.outer(d,d))@(p-o))*1000)
    return p,e
def ve(f,p,s=1):  # punto → píxel de la foto
    i=a.F.index(f); return a.proy(v[:len(a.F)*a.nc],np.atleast_2d(np.array(p,float)),np.full(len(np.atleast_2d(p)),i),np.full(len(np.atleast_2d(p)),s,float))
def linea(t,l): f,x0,y0,k=T[t]; return f,np.array([[x0+x*k,y0+y*k] for x,y in l])
def une(*ls): return ls[0][0],np.concatenate([l[1] for l in ls])
def dpol(q,L):
    A,B=L[:-1],L[1:]; d=B-A; t=np.clip(((q-A)*d).sum(1)/np.maximum((d*d).sum(1),1e-9),0,1); e=A+d*t[:,None]-q; n=np.hypot(*e.T); j=n.argmin(); return n[j]
def cruza(LA,sa,LB,sb,n=8,lo=None,x=(-.1,1.0),y=(-2.4,2.2),z=(0,1.45)):  # curva 3D vista en dos fotos
    f,A=LA; g,B=LB; i=a.F.index(f); W,H=TAM[f]; c=C[i]; s=np.r_[0,np.cumsum(np.hypot(*np.diff(A,axis=0).T))]; o=[]
    for q in np.linspace(0,s[-1],n):
        u,w=np.interp(q,s,A[:,0]),np.interp(q,s,A[:,1]); T['_']=(f,0,0,1); O,d=rayo('_',u,w); O=O*[sa,1,1]; d=d*[sa,1,1]; d=d/np.linalg.norm(d); D=np.linalg.norm(O); t=np.linspace(max(D-2.6,.5),D+2.6,2601); P=O+d*t[:,None]; ok=(P[:,0]>x[0])&(P[:,0]<x[1])&(P[:,1]>y[0])&(P[:,1]<y[1])&(P[:,2]>z[0])&(P[:,2]<z[1])
        if not ok.any(): o.append((None,99)); continue
        P=P[ok]; e=np.array([dpol(k,B) for k in ve(g,P,sb)]); j=e.argmin(); o.append((P[j].round(3).tolist(),round(float(e[j]),1)))
    return o
def pon(n,o): print(n); [print('   ',p,e) for p,e in o]
