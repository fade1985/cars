"""Núcleo: curvas del coche -> paneles -> superficie lisa por zona -> malla ligera con normales exactas."""
import sys; from pathlib import Path; sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
import civic as c, numpy as np, cv2, warnings
from functools import lru_cache
from scipy.interpolate import UnivariateSpline, PchipInterpolator
from scipy.ndimage import map_coordinates
from scipy.spatial import Delaunay, cKDTree
from shapely.geometry import LineString, Polygon, Point, MultiPoint
from shapely.ops import unary_union, polygonize
import shapely
from meshpy import triangle
from scipy.ndimage import gaussian_filter1d
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from superficie import Sup
from vistas import VISTAS, D
warnings.filterwarnings('ignore')
una=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
class Vista:
    def __init__(s,n): s.n=n; A,B,H,s.caja=VISTAS[n]; s.M=np.array([A,B,H],float); s.h=np.load(D+f'h_{n}.npz')['h']; s.H,s.W=s.h.shape
    def px(s,a,b): return (np.asarray(a)-s.caja[0])*1000,(np.asarray(b)-s.caja[2])*1000
    def lee(s,im,a,b,orden=1,fuera=-9.): x,y=s.px(a,b); return map_coordinates(im,[np.ravel(y),np.ravel(x)],order=orden,cval=fuera).reshape(np.shape(a))
    def a3(s,a,b,h): return np.stack(np.broadcast_arrays(a,b,h),-1)@s.M
    def de3(s,P): return P@s.M.T
    @property
    def liso(s):
        if not hasattr(s,'_l'): k=s.h>-8; w=cv2.GaussianBlur(k.astype('f4'),(0,0),2.2); g=cv2.GaussianBlur(np.where(k,s.h,0),(0,0),2.2); s._l=np.where(w>.5,g/np.maximum(w,1e-3),-9).astype('f4')
        return s._l
V=lru_cache(None)(Vista)
def remuestra(l,paso): d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(l,axis=0),axis=1))]; t=np.linspace(0,d[-1],max(2,int(np.ceil(d[-1]/paso))+1)); return np.stack([np.interp(t,d,l[:,k]) for k in range(l.shape[1])],1)
CURVAS={}
class Curva:  # línea en una vista; signo +1 arista, -1 surco, 0 tal cual
    def __init__(s,n,vista,pts,signo=0,ancho=8,err=.0006,quiebro=40):
        s.n,s.vista=n,vista; p=remuestra(c.curvo(tuple(map(tuple,pts)),False,quiebro),.003); s.err=0
        if signo:
            v=V(vista); t=una(np.gradient(p,axis=0)); g=np.degrees(np.arccos(np.clip((t[1:]*t[:-1]).sum(1),-1,1))); no=np.stack([-t[:,1],t[:,0]],1); k=np.arange(-ancho-3,ancho+4); q=p[:,None]+no[:,None]*k[None,:,None]*.001; h=v.lee(v.liso,q[...,0],q[...,1]); mal=(h<-8).any(1); cu=-signo*(h[:,6:]+h[:,:-6]-2*h[:,3:-3]); cu[mal]=-1; j=cu.argmax(1); borde=(j==0)|(j==cu.shape[1]-1)|mal; o=(j-ancho)*.001; w=np.clip(cu.max(1),0,None); ok=~borde&(w>.15*np.median(w[~borde]) if (~borde).any() else ~borde); s_=np.arange(len(p))*.003
            if ok.sum()>12:
                x,y=s_[ok],o[ok]
                for _ in range(4): sp=UnivariateSpline(x,y,k=3,s=len(x)*err**2); e=np.abs(sp(x)-y); m=e<max(2.5*np.median(e),.0008); x,y=(x[m],y[m]) if m.sum()>12 else (x,y)
                d=np.interp(s_,s_[ok],sp(s_[ok])); p=p+no*d[:,None]; s.err=e.mean()*1e3
            else: print('  sin ajustar',n,ok.sum(),len(p))
        s.p=p; CURVAS[n]=s
    def en(s,vista):
        if vista==s.vista: return s.p
        if not hasattr(s,'_c'): s._c={}
        if vista not in s._c: v=V(s.vista); h=v.lee(v.liso,s.p[:,0],s.p[:,1],0); k=h>-8; i_=np.arange(len(h)); h=np.interp(i_,i_[k],h[k]); md=np.array([np.median(h[max(0,j-25):j+26]) for j in i_]) if len(h)>60 else h; k=np.abs(h-md)<.012; h=np.interp(i_,i_[k],h[k]); h=gaussian_filter1d(h,3,mode='nearest') if len(h)>30 else h; s._c[vista]=V(vista).de3(v.a3(s.p[:,0],s.p[:,1],h))[:,:2]
        return s._c[vista]
def junta(n,*l,paso=.003,suave=.006):  # varias curvas seguidas en una sola, redondeando el empalme
    from scipy.ndimage import gaussian_filter1d as gf
    v=CURVAS[l[0]].vista; p=remuestra(np.vstack([CURVAS[k].p if isinstance(k,str) else k for k in l]),paso); q=gf(p,suave/paso,axis=0,mode='nearest'); q[0],q[-1]=p[0],p[-1]; k=object.__new__(Curva); k.n,k.vista,k.p,k.err=n,v,q,0; CURVAS[n]=k; return k
def alarga(l,d,d2=None):
    d2=d if d2 is None else d2; a=l[0]+una(l[0]-l[min(4,len(l)-1)])*d; b=l[-1]+una(l[-1]-l[max(-5,-len(l))])*d2; return np.vstack([a,l,b])
RADIO,HONDO=.0022,.011; PIEZAS={}
def espejo(n): k=object.__new__(Curva); o=CURVAS[n]; k.n,k.vista,k.p,k.err=n+'_',o.vista,(o.p*[-1,1])[::-1],0; CURVAS[n+'_']=k; return n+'_'
def contorno(vista,f,suave=3,minimo=.0004,crece=0.,clave=None):
    import pickle,os; a=D+f'z_{vista}_{clave}.pkl'
    if clave and os.path.exists(a): r=pickle.load(open(a,'rb'))
    else:
        r=_contorno(vista,f,suave,minimo)
        if clave: pickle.dump(r,open(a,'wb'))
    return [p.buffer(crece) for p in r]
def _contorno(vista,f,suave=3,minimo=.0004,crece=0.):  # polígonos donde f(P,N)>0 en una vista
    from scipy.ndimage import gaussian_filter1d as gf
    v=V(vista); g=v.liso; y,x=np.nonzero(g>-8); P=v.a3(v.caja[0]+x*.001,v.caja[2]+y*.001,g[y,x]); gx,gy=cv2.Sobel(g,cv2.CV_32F,1,0,ksize=3)/8e-3,cv2.Sobel(g,cv2.CV_32F,0,1,ksize=3)/8e-3; N=una(np.stack([-gx[y,x],-gy[y,x],np.ones(len(x))],1))@v.M; d=np.full(g.shape,-1.,'f4'); d[y,x]=f(P,N)
    m=cv2.morphologyEx((d>0).astype('u1'),cv2.MORPH_CLOSE,np.ones((9,9),'u1')); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),'u1')); cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); r=[]
    for q in cs:
        q=q[:,0].astype(float)
        if len(q)<40: continue
        q=gf(q,suave,axis=0,mode='wrap'); p=Polygon(np.stack([v.caja[0]+q[:,0]*.001,v.caja[2]+q[:,1]*.001],1)).buffer(0).buffer(crece)
        if p.area>minimo: r.append(p)
    return r
class Hoyo:
    def __init__(s,c,fi,A,B,prof,n=44): s.c,s.fi,s.A,s.B,s.p,s.n=np.array(c,float),fi,A,B,prof,n
    def esc(s,a,b): u,v=np.asarray(a)-s.c[0],np.asarray(b)-s.c[1]; p,q=u*np.cos(s.fi)+v*np.sin(s.fi),-u*np.sin(s.fi)+v*np.cos(s.fi); return ((np.abs(p)/s.A)**2+(np.abs(q)/s.B)**(2/1.3))**.5
    def __call__(s,a,b): return s.p*np.maximum(1-s.esc(a,b)**2,0)**.8
    def anillo(s,k): t=np.linspace(0,2*np.pi,s.n+1); p,q=k*s.A*np.cos(t),k**1.3*s.B*np.sign(np.sin(t))*np.abs(np.sin(t))**1.3; return np.stack([s.c[0]+p*np.cos(s.fi)-q*np.sin(s.fi),s.c[1]+p*np.sin(s.fi)+q*np.cos(s.fi)],1)
class Panel:
    def __init__(s,n,vista,semilla,bordes,rasgos=(),ins=.0016,quita=(),paso=.034,lam=3e-5,nudo=.07,tol=.00045,simetrico=False,medio=False,estira=.08,ver=True,mat='chapa',zona_lam={},baja=0.,ligado=(),hoyo=None,resta=(),muestras=26000,fin={}):
        s.hoyo=hoyo; s.medio=LineString(CURVAS[medio].en(vista)) if isinstance(medio,str) else None
        s.n,s.v=n,V(vista); v=s.v; s.mat=mat; s.ins=ins
        # contorno: el trozo de plano que rodea a la semilla
        L=[]; 
        for b in bordes: l=CURVAS[b].en(vista) if isinstance(b,str) else np.asarray(b,float); L.append(LineString(alarga(l,estira,fin.get(b,estira) if isinstance(b,str) else estira)))
        nod=unary_union(L); pol=[p for p in polygonize(nod) if p.contains(Point(semilla))]
        if not pol:
            for k,(b,l) in enumerate(zip([*bordes,'medio'],L)): print('   ',b if isinstance(b,str) else 'puntos',[ [round(float(t),3) for t in q]+['toca' if sum(l.intersects(o) for j,o in enumerate(L) if j!=k)>1 else 'SUELTA'] for q in (l.coords[0],l.coords[-1])],[ (bordes[j] if j<len(bordes) and isinstance(bordes[j],str) else j) for j,o in enumerate(L) if j!=k and l.intersects(o)])
        if not pol: raise SystemExit(f'{n}: la semilla no cae en ningún hueco cerrado')
        s.entero=min(pol,key=lambda p:p.area); ext=s.entero.exterior.buffer(2e-5); sep=[g.buffer(ins+RADIO if not (isinstance(b,str) and b in ligado) else 1e-5,join_style=1) for b,l in zip(bordes,L) for g in [l.intersection(ext)] if g.length>.004]; d=s.entero.difference(unary_union(sep)); d=max(d.geoms,key=lambda g:g.area) if d.geom_type!='Polygon' else d; d=Polygon(d.exterior)
        for q in resta: d=d.difference(q)
        d=[x for x in ([d] if d.geom_type=='Polygon' else d.geoms) if x.geom_type=='Polygon']; d=min(d,key=lambda x:x.distance(Point(semilla))); s.dom=d.buffer(-.0025,join_style=2).buffer(.0025,join_style=2); s.dom=max(s.dom.geoms,key=lambda x:x.area) if s.dom.geom_type!='Polygon' else s.dom; s.dom=Polygon(s.dom.exterior,[i for i in s.dom.interiors if Polygon(i).area>1e-4])
        s.lineas=[]
        for r in rasgos:
            g=LineString(alarga(CURVAS[r].en(vista),.008)).intersection(s.dom); g=g.difference(Polygon(hoyo.anillo(1.02))) if hoyo else g; g=[g] if g.geom_type=='LineString' else [x for x in g.geoms if x.geom_type=='LineString']; s.lineas+=[(r,np.array(x.coords)) for x in g if x.length>.006]
        # zonas
        H,W=v.h.shape; m=np.zeros((H,W),'u1'); pinta=lambda im,p,val: cv2.fillPoly(im,[np.round(np.stack(v.px(*np.asarray(p).T),1)*16).astype(int)],val,cv2.LINE_8,4); pinta(m,s.entero.buffer(.012).exterior.coords,1); corte=np.zeros((H,W),'u1'); [pinta(m,g.exterior.coords,0) for q in resta for g in (lambda x:[x] if x.geom_type=='Polygon' else x.geoms)(q.buffer(-.012)) if not g.is_empty]
        for r in rasgos: cv2.polylines(corte,[np.round(np.stack(v.px(*alarga(CURVAS[r].en(vista),.045).T),1)*16).astype(int)],False,1,2,cv2.LINE_8,4)
        nz,s.zona,st,_=cv2.connectedComponentsWithStats((m&(1-corte)).astype('u1'),connectivity=4); dentro=np.zeros((H,W),'u1'); pinta(dentro,s.dom.exterior.coords,1); [pinta(dentro,i.coords,0) for i in s.dom.interiors]
        lej=cv2.distanceTransform((dentro&(1-corte)).astype('u1'),cv2.DIST_L2,5); val=(v.h>-8)&(dentro>0)
        for q in quita: mm=np.zeros((H,W),'u1'); pinta(mm,q,1); val&=mm==0
        s.S={}; s.fina={}; res=np.zeros((H,W),'f4'); info=[]
        for k in range(1,nz):
            z=(s.zona==k); zi=z&val; area=(z&(dentro>0)).sum()
            if area<150: s.zona[z]=0; continue
            ancho=lej[z&(dentro>0)].max(); s.fina[k]=ancho<11; mar=min(5,.45*ancho); j=np.flatnonzero((zi&(lej>mar)).ravel())
            if len(j)<60: j=np.flatnonzero(zi.ravel())
            if len(j)<30: s.zona[z]=0; continue
            j=j[np.random.default_rng(1).permutation(len(j))[:muestras]]; y,x=np.divmod(j,W); a=v.caja[0]+x*.001; b=v.caja[2]+y*.001; h=v.h.ravel()[j]
            if simetrico: a=np.r_[a,-a]; b=np.r_[b,b]; h=np.r_[h,h]
            yy,xx=np.nonzero(z); cj=(v.caja[0]+xx.min()*.001-.004,v.caja[0]+xx.max()*.001+.004,v.caja[2]+yy.min()*.001-.004,v.caja[2]+yy.max()*.001+.004)
            if simetrico: e=max(abs(cj[0]),abs(cj[1])); cj=(-e,e,*cj[2:])
            f=Sup(a,b,h,paso=nudo if not s.fina[k] else .10,lam=lam if not s.fina[k] else lam*.3,caja=cj,corte=.0010,vueltas=5); s.S[k]=f; info.append((k,int(area/100),'fina' if s.fina[k] else '',round(float(np.abs(f.e).mean()*1e3),2),round(float(np.percentile(np.abs(f.e),95)*1e3),2)))
            if ver: jj=np.flatnonzero((z&val).ravel())[::3]; y,x=np.divmod(jj,W); res.ravel()[jj]=(v.h.ravel()[jj]-f(v.caja[0]+x*.001,v.caja[2]+y*.001))*1e3
        s.res,s.val=res,val; s.info=info; s.baja=baja
        # etiquetas hasta el borde
        _,lab=cv2.distanceTransformWithLabels((s.zona==0).astype('u1'),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); t=np.zeros(lab.max()+1,int); t[lab[s.zona>0]]=s.zona[s.zona>0]; s.etiq=t[lab]
        s.malla(paso,tol)
    def zz(s,a,b): x,y=s.v.px(a,b); return s.etiq[np.clip(np.round(y).astype(int),0,s.v.H-1),np.clip(np.round(x).astype(int),0,s.v.W-1)]
    def alt(s,a,b,z=None):
        a,b=np.asarray(a,float),np.asarray(b,float); z=s.zz(a,b) if z is None else z; r=np.zeros(len(a))
        for k in np.unique(z): m=z==k; r[m]=s.S[k](a[m],b[m]) if k in s.S else 0
        return r-s.baja-(s.hoyo(a,b) if s.hoyo else 0)
    def nor(s,a,b,z): e=.002; gx=(s.alt(a+e,b,z)-s.alt(a-e,b,z))/(2*e); gy=(s.alt(a,b+e,z)-s.alt(a,b-e,z))/(2*e); return una(np.stack([-gx,-gy,np.ones_like(gx)],-1))
    def malla(s,paso,tol):
        ligeros=lambda l,t=.00022,mx=paso*.9:(lambda q:np.vstack([np.vstack([a+(b-a)*np.arange(k)[:,None]/k for a,b in zip(q,q[1:]) for k in [max(1,int(np.ceil(np.linalg.norm(b-a)/mx)))]]),q[-1:]]))(np.array(LineString(l).simplify(t).coords))
        pts,tipo,seg,n,lin=[],[],[],0,[]
        for c_ in [s.dom.exterior,*s.dom.interiors]: ring=ligeros(np.array(c_.coords))[:-1]; pts.append(ring); tipo.append(np.zeros(len(ring),int)); seg.append(np.stack([np.arange(len(ring)),np.roll(np.arange(len(ring)),-1)],1)+n); n+=len(ring)
        for _,l in s.lineas: q=ligeros(l); q_=q; lin.append(q); seg.append(np.stack([np.arange(len(q)-1),np.arange(1,len(q))],1)+n); pts.append(q); tipo.append(np.ones(len(q),int)); n+=len(q)
        if s.hoyo: q=s.hoyo.anillo(1.)[:-1]; seg.append(np.stack([np.arange(len(q)),np.roll(np.arange(len(q)),-1)],1)+n); pts.append(q); tipo.append(np.full(len(q),-1)); n+=len(q)
        todo=LineString([(9,9),(9,9.1)]) if not lin else unary_union([LineString(q) for q in lin]); bor=s.dom.boundary; of=[]
        for q in lin:
            t=una(np.gradient(q,axis=0)); no=np.stack([-t[:,1],t[:,0]],1)
            for d in (): o=q+no*d; pp=shapely.points(o); of.append(o[shapely.contains_xy(s.dom,o[:,0],o[:,1])&(shapely.distance(pp,todo)>.0028)&(shapely.distance(pp,bor)>.003)])
        a0,b0,a1,b1=s.dom.bounds; g=np.stack(np.meshgrid(np.arange(a0,a1,paso),np.arange(b0,b1,paso*.866)),-1); g[1::2,:,0]+=paso/2; g=g.reshape(-1,2); pp=shapely.points(g); g=g[shapely.contains_xy(s.dom,g[:,0],g[:,1])&(shapely.distance(pp,bor)>paso*.45)&(shapely.distance(pp,todo)>paso*.45)]
        if s.hoyo: g=np.vstack([g[s.hoyo.esc(g[:,0],g[:,1])>1.22],*[s.hoyo.anillo(k)[:-1:p] for k,p in ((1.08,1),(.97,1),(.9,1),(.75,1),(.5,2),(.25,4))],[s.hoyo.c]])
        # une los puntos casi repetidos y triangula respetando las líneas
        base=np.vstack(pts); E=np.vstack(seg); pr=cKDTree(base).query_pairs(.0008,output_type='ndarray'); _,co=connected_components(coo_matrix((np.ones(len(pr)),(pr[:,0],pr[:,1])),shape=(len(base),)*2),directed=False); u,pri=np.unique(co,return_index=True); base=base[pri]; E=np.unique(np.sort(co[E],1),axis=0); E=E[E[:,0]!=E[:,1]]; libre=np.vstack([*of,g]) if of else g
        for vez in range(5):
            k=cKDTree(base).query(libre)[0]>.0016; libre=libre[k]; pr=cKDTree(libre).query_pairs(.0016,output_type='ndarray'); k=np.ones(len(libre),bool); k[pr[:,1]]=False; libre=libre[k] if not s.hoyo else libre
            mi=triangle.MeshInfo(); mi.set_points(np.vstack([base,libre]).tolist()); mi.set_facets(E.tolist()); me_=triangle.build(mi,quality_meshing=False,allow_boundary_steiner=False); X=np.array(me_.points); T=np.array(me_.elements)
            me=X[T].mean(1); T=T[shapely.contains_xy(s.dom,me[:,0],me[:,1])]; p=X[T]; T=T[np.abs((p[:,1,0]-p[:,0,0])*(p[:,2,1]-p[:,0,1])-(p[:,1,1]-p[:,0,1])*(p[:,2,0]-p[:,0,0]))>1e-8]
            if vez==4: break
            me=X[T].mean(1); z=s.zz(me[:,0],me[:,1]); q=X[T].reshape(-1,2); h=s.alt(q[:,0],q[:,1],np.repeat(z,3)).reshape(-1,3).mean(1); err=np.abs(s.alt(me[:,0],me[:,1],z)-h); gr=np.array([not s.fina.get(k,True) for k in z]); gr&=(s.hoyo.esc(me[:,0],me[:,1])>1.25) if s.hoyo else True; nu=me[(err>tol)&gr]; pp=shapely.points(nu); nu=nu[(shapely.distance(pp,bor)>.005)&(shapely.distance(pp,todo)>.006)]
            if not len(nu): break
            libre=np.vstack([libre,nu])
        u,i=np.unique(T,return_inverse=True); X=X[u]; T=i.reshape(-1,3); s.faltan=0
        # alturas y normales; en las líneas, la media de las zonas que se juntan, algo redondeada
        z=s.zz(X[:,0],X[:,1]); h=s.alt(X[:,0],X[:,1],z); N=s.nor(X[:,0],X[:,1],z); ci=np.stack([np.cos(np.arange(16)*np.pi/8),np.sin(np.arange(16)*np.pi/8)],1)
        L=np.flatnonzero(shapely.distance(shapely.points(X),todo)<.0012)
        for i in L:
            q=X[i]+ci*.0042; zq=s.zz(q[:,0],q[:,1]); ks=[k for k in np.unique(zq) if k in s.S]; an=[k for k in ks if not s.fina[k]] or ks; hs=[]; ns=[]
            for k in ks:
                d=una(ci[zq==k].mean(0))*.0011; x=X[i]+d; ns.append(s.nor(x[:1],x[1:],np.array([k]))[0]); 
                if k in an: hs.append(float(s.alt(x[:1],x[1:],np.array([k]))[0]))
            h[i]=np.mean(hs); N[i]=una(np.sum(ns,0))
        p=X[T]; cr=(p[:,1,0]-p[:,0,0])*(p[:,2,1]-p[:,0,1])-(p[:,1,1]-p[:,0,1])*(p[:,2,0]-p[:,0,0]); T[cr<0]=T[cr<0][:,::-1]; T=T[:,::-1] if np.linalg.det(s.v.M)<0 else T
        s.canto=L; ta=s.zz(*X[T].mean(1).T); ctr=X[T].mean(1)
        s.P=s.v.a3(X[:,0],X[:,1],h); s.N=una(N@s.v.M); s.T=T; s.X=X
        # contorno en orden
        s.zt=ta; s.ct=ctr
        if s.medio: bo=np.zeros(len(X),bool); bo[:]=shapely.distance(shapely.points(X),s.medio)<.0015; k=bo; s.P[k,0]=0; s.N[k,0]=0; s.N=una(s.N)
        e=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); cu=set(map(tuple,e.tolist())); sue={a:b for a,b in cu if (b,a) not in cu}; s.anillos=[]; s.sueltos=0
        while sue:
            i0=next(iter(sue)); r=[i0]; q=sue.pop(i0)
            while q!=i0 and q in sue: r.append(q); q=sue.pop(q)
            if q==i0 and len(r)>5: s.anillos.append(np.array(r))
            else: s.sueltos+=len(r)
    def pestana(s,sin=None,hondo=HONDO):  # dobla el canto hacia dentro, menos donde `sin(P)` diga
        for r in s.anillos:
            P,N=s.P,s.N; p,n=P[r],N[r]; f=una(np.cross(una(np.roll(p,-1,0)-np.roll(p,1,0)),n)); filas=[p]; nn=[n]
            for a in (50,): a=np.radians(a); filas.append(p+f*RADIO*np.sin(a)-n*RADIO*(1-np.cos(a))); nn.append(f*np.sin(a)+n*np.cos(a))
            ho=hondo(p)[:,None] if callable(hondo) else hondo; filas.append(p+f*RADIO-n*ho); nn.append(f); m=len(r); base=len(P); i=np.vstack([r,base+np.arange(2*m).reshape(2,m)]); q=[]; k=np.ones(m,bool) if sin is None else ~(sin(p)&sin(np.roll(p,-1,0)))
            a,b=i[0],i[1]; a2,b2=np.roll(a,-1),np.roll(b,-1); q+=[np.stack([a,b,b2],1)[k],np.stack([a,b2,a2],1)[k]]
            g=i[2][(np.arange(m)//3)*3]; a,b=i[1],g; a2,b2=np.roll(a,-1),np.roll(b,-1); q+=[np.stack([a,b,a2],1)[k],np.stack([b,b2,a2],1)[k&(b!=b2)]]
            s.P,s.N,s.T=np.vstack([P,*filas[1:]]),np.vstack([N,*nn[1:]]),np.vstack([s.T,*q])
        nt=len(s.zt); T=s.T[:nt].copy(); es=np.zeros(len(s.P),bool); es[s.canto]=True; t,k=np.nonzero(es[T]); par=np.stack([T[t,k],s.zt[t]],1); u,inv=np.unique(par,axis=0,return_inverse=True); inv=inv.reshape(-1); X=s.X[u[:,0]]; ce=np.zeros((len(u),2)); np.add.at(ce,inv,s.ct[t]); ce/=np.bincount(inv)[:,None]; x=X+una(ce-X)*.0015; N=una(s.nor(x[:,0],x[:,1],u[:,1])@s.v.M); T[t,k]=len(s.P)+inv; s.T=np.vstack([T,s.T[nt:]]); s.P=np.vstack([s.P,s.P[u[:,0]]]); s.N=np.vstack([s.N,N])
        return s
    def __getstate__(s): return {k:x for k,x in s.__dict__.items() if k not in ('res','val','v')}|{'_v':s.v.n}  # sin los mapas, que pesan cientos de megas
    def __setstate__(s,d): s.__dict__.update(d); s.v=V(d['_v'])
    def resumen(s): print(f'{s.n:12s} {len(s.T):5d} tri  sin cerrar {s.faltan},{s.sueltos}  zonas',' '.join(f'{k}:{a}cm²{f} {m}/{p}' for k,a,f,m,p in s.info)); return s
    def imagen(s,esc=1):
        if 'dibujos' not in sys.argv: return s
        r=np.clip(128+s.res*40,0,255).astype('u1'); i=cv2.applyColorMap(r,cv2.COLORMAP_TWILIGHT_SHIFTED); i[~s.val]=60
        q=np.round(np.stack(s.v.px(s.X[:,0],s.X[:,1]),1)).astype(int)
        for t in s.T: 
            if t.max()<len(q): cv2.polylines(i,[q[t]],True,(70,160,70),1)
        a0,b0,a1,b1=s.dom.bounds; x0,y0=s.v.px(a0,b0); x1,y1=s.v.px(a1,b1); i=i[max(int(y0)-15,0):int(y1)+15,max(int(x0)-15,0):int(x1)+15][::-1]; cv2.imwrite(D+f'r_{s.n}.png',i); return s
def guarda(s): PIEZAS[s.n]=s; s.resumen().imagen(); return s
