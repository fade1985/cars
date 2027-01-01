"""Superficie lisa que pasa cerca de una nube de alturas: splines bicúbicos con la curvatura penalizada y sin hacer caso de los bultos."""
import numpy as np
from scipy.interpolate import BSpline
from scipy.sparse import csr_matrix, kron, vstack, diags
from scipy.sparse.linalg import spsolve


class Sup:  # superficie lisa h(a,b): splines bicúbicos con penalización de curvatura que varía
    def __init__(s,a,b,h,paso=.06,lam=1e-3,caja=None,vueltas=6,corte=.0012):
        s.caja=caja or (a.min(),a.max(),b.min(),b.max()); f=lambda l,r:np.concatenate([[l]*3,np.linspace(l,r,max(int(np.ceil((r-l)/paso)),2)+1),[r]*3])
        s.ta,s.tb=f(*s.caja[:2]),f(*s.caja[2:]); M=lambda a,b:s._m(a,b)
        A=M(a,b); w=np.ones(len(a)); na,nb=len(s.ta)-4,len(s.tb)-4
        ga=(s.ta[1:na+1]+s.ta[2:na+2]+s.ta[3:na+3])/3; gb=(s.tb[1:nb+1]+s.tb[2:nb+2]+s.tb[3:nb+3])/3
        def dif(g,o):
            E=np.eye(len(g))
            for _ in range(o): E=np.diff(E,axis=0)
            return csr_matrix(E)
        Ia,Ib=diags(np.ones(na)),diags(np.ones(nb)); R=vstack([kron(dif(ga,3),Ib),kron(Ia,dif(gb,3)),kron(dif(ga,1),dif(gb,2)),kron(dif(ga,2),dif(gb,1))]); RR=(R.T@R)*lam*len(a)
        for _ in range(vueltas):
            c_=spsolve((A.T@diags(w)@A+RR+1e-12*diags(np.ones(na*nb))).tocsc(),A.T@(w*h)); e=h-A@c_; w=1/(1+(e/corte)**2)
        s.C=c_.reshape(na,nb); s.e=e; s.w=w
    def _m(s,a,b):
        a=np.clip(a,*s.caja[:2]); b=np.clip(b,*s.caja[2:]); A=BSpline.design_matrix(a,s.ta,3).tocsr(); B=BSpline.design_matrix(b,s.tb,3).tocsr(); nb=B.shape[1]
        ia=A.indices.reshape(-1,4); va=A.data.reshape(-1,4); ib=B.indices.reshape(-1,4); vb=B.data.reshape(-1,4)
        return csr_matrix(((va[:,:,None]*vb[:,None]).ravel(),(ia[:,:,None]*nb+ib[:,None]).ravel(),np.arange(len(a)+1)*16),shape=(len(a),A.shape[1]*nb))
    def __call__(s,a,b): a,b=np.broadcast_arrays(np.asarray(a,float),np.asarray(b,float)); return (s._m(a.ravel(),b.ravel())@s.C.ravel()).reshape(a.shape)
