"""Faros, pilotos, antinieblas y rejillas: un interior con relieve y, delante, un cristal liso. Solo la mitad derecha; montar.py la copia a la otra.

Cada pieza se dibuja sobre una vista a 45 grados: `hondo` es cuánto se mete cada punto desde el cristal. De ahí salen la malla y las normales, que van en la textura
como diferencia con las del cristal (src/orion.js las suma). Todas comparten una sola textura. `python tools/civic_chapa/opticas.py` las rehace y deja la textura en la caché, para verla.
"""
from curvas import *
import io,pickle
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
PX,ESC,AN,AL=.00052,2,2048,1024  # metros por píxel, cuánto más fino se dibuja, y la textura
paso=c.paso; campana=lambda d,a,b:paso(a,b,d)
mezcla=lambda a,b,t:a+(np.asarray(b,'f4')-a)*np.asarray(t,'f4')[...,None]
def caja(x,y,cx,cy,w,h,r): u,v=np.abs(x-cx)-w+r,np.abs(y-cy)-h+r; return r-np.hypot(np.maximum(u,0),np.maximum(v,0))-np.minimum(np.maximum(u,v),0)  # rectángulo redondeado: positivo dentro
def panal(x,y,R=.0173,k=1.38):  # distancia al borde de la celda más cercana de un panal apaisado
    x=x/k; qx,qy=1.5*R,3**.5*R; m=-np.inf
    for o in (0,1): cx=(np.round(x/(2*qx)-o/2)+o/2)*2*qx; cy=(np.round(y/qy-o/2)+o/2)*qy; u,v=np.abs(x-cx),np.abs(y-cy); m=np.maximum(m,qy/2-np.maximum(v,u*3**.5/2+v/2))
    return m
def emblema(x,y,cx,cy,w,h):  # la H con su marco: distancia al marco y a la letra
    m=caja(x,y,cx,cy,w,h,.016); marco=np.minimum(m,.0068-m); t=(y-cy)/h; u=np.abs(x-cx)/w; pata=np.minimum(u-(.27+.10*t),(.60+.17*t)-u)*w; letra=np.maximum(np.minimum(pata,(.74-np.abs(t))*h),np.minimum(.0062-np.abs(y-cy+.002),(.40-u)*w)); return m,marco,letra

class Pieza:
    def __init__(s,n,vista,dom,pinta,material,sup,tri=900,cristal=None,px=PX,tol=.0006,eje=True,entero=None):
        s.n,s.v,s.dom,s.mat=n,V(vista),dom,material; p=px/ESC; a0,b0,a1,b1=dom.bounds; s.w,s.h=int(np.ceil((a1-a0)/px))+16,int(np.ceil((b1-b0)/px))+16; s.p,s.px,s.o=p,px,(a0-8*px,b0-8*px); W,H=s.w*ESC,s.h*ESC
        a,b=np.meshgrid(s.o[0]+(np.arange(W)+.5)*p,s.o[1]+(np.arange(H)+.5)*p); s.sup=sup; fila=lambda f:np.concatenate([f(a[i:i+64],b[i:i+64]) for i in range(0,H,64)]); h=fila(sup); P=s.v.a3(a,b,h); e=.002; N=una(np.stack([-(fila(lambda a,b:sup(a+e,b))-fila(lambda a,b:sup(a-e,b)))/(2*e),-(fila(lambda a,b:sup(a,b+e))-fila(lambda a,b:sup(a,b-e)))/(2*e),np.ones_like(h)],-1))@s.v.M
        im=np.zeros((H,W),'u1'); q=lambda l:[np.round((np.array(l)-s.o)/p*16-8).astype(int)]; cv2.fillPoly(im,q((entero or dom).exterior.coords),1,cv2.LINE_8,4); borde=cv2.distanceTransform(im,cv2.DIST_L2,5)*p
        largo=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P[H//2],axis=0),axis=1))]; i0=np.abs(P[H//2,:,0]).argmin(); S_=np.broadcast_to(largo-largo[i0]+P[H//2,i0,0],a.shape)
        hondo,K,M,E,malla=pinta(dict(a=a,b=b,x=np.abs(P[...,0]) if eje else P[...,0],y=P[...,1],z=P[...,2],s=S_,e=borde,en=im>0)); s.hondo=cv2.GaussianBlur((malla if malla is not None else hondo).astype('f4'),(0,0),.0022/p)  # la malla, sin los escalones: esos los dan las normales
        D=P-N*cv2.GaussianBlur(hondo.astype('f8'),(0,0),.8)[...,None]; gx,gy=np.gradient(D,axis=1),np.gradient(D,axis=0); Nd=una(np.cross(gx,gy)); Nd*=np.sign((Nd*N).sum(-1,keepdims=True)); d=Nd-N
        _,l=cv2.distanceTransformWithLabels(1-im,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); cual=np.zeros(l.max()+1,int); cual[l[im>0]]=np.flatnonzero(im); cerca=cual[l]; chico=lambda t:cv2.resize(t.reshape(-1,3)[cerca].astype('f4'),(s.w,s.h),interpolation=cv2.INTER_AREA)
        s.K,s.M,s.E,s.D=[chico(np.broadcast_to(t,(H,W,3))) for t in (K,M,E,128+127*np.clip(d,-1,1))]; s.P,s.N=P,N; s.Pd=P-N*s.hondo[...,None]
        s.malla(tri,tol,eje,cristal)
    def lee(s,T,x): u=((x-s.o)/s.p-.5).T[::-1]; return np.stack([map_coordinates(T[...,k],u,order=1,mode='nearest') for k in range(T.shape[2])],1)
    def red(s,T,tri,tol,paso):  # malla que se afina donde más se aparta
        r=np.array(LineString(s.dom.exterior.coords).simplify(.00012).coords); r=np.vstack([a+(b-a)*np.arange(k)[:,None]/k for a,b in zip(r,r[1:]) for k in [max(1,int(np.ceil(np.linalg.norm(b-a)/paso)))]]); k=np.linalg.norm(r-np.roll(r,1,0),axis=1)>.0005; r=r[k]; m=len(r); E=np.stack([np.arange(m),np.roll(np.arange(m),-1)],1); a0,b0,a1,b1=s.dom.bounds; g=np.stack(np.meshgrid(np.arange(a0,a1,paso),np.arange(b0,b1,paso)),-1).reshape(-1,2); dentro=s.dom.buffer(-.0015); g=g[shapely.contains_xy(s.dom.buffer(-paso*.4),g[:,0],g[:,1])]
        for _ in range(40):
            mi=triangle.MeshInfo(); mi.set_points(np.vstack([r,g]).tolist()); mi.set_facets(E.tolist()); t=triangle.build(mi,quality_meshing=False,allow_boundary_steiner=False); X=np.array(t.points); I=np.array(t.elements)
            if len(I)>=tri: break
            q=X[I]; pr=np.concatenate([q.mean(1),(q[:,0]+q[:,1])/2,(q[:,1]+q[:,2])/2,(q[:,2]+q[:,0])/2]); C=s.lee(T,X)[I]; li=np.concatenate([C.mean(1),(C[:,0]+C[:,1])/2,(C[:,1]+C[:,2])/2,(C[:,2]+C[:,0])/2]); e=np.linalg.norm(s.lee(T,pr)-li,axis=1); e[~shapely.contains_xy(dentro,pr[:,0],pr[:,1])]=0; o=np.argsort(-e); o=o[e[o]>tol][:max(12,(tri-len(I))//5)]
            if not len(o): break
            nu=pr[o]; par=cKDTree(nu).query_pairs(.0022,output_type='ndarray'); k=np.ones(len(nu),bool); k[par[:,1]]=False; nu=nu[k]; nu=nu[cKDTree(np.vstack([r,g])).query(nu)[0]>.0018]
            if not len(nu): break
            g=np.vstack([g,nu])
        q=X[I]; mal=(q[:,1,0]-q[:,0,0])*(q[:,2,1]-q[:,0,1])-(q[:,1,1]-q[:,0,1])*(q[:,2,0]-q[:,0,0])<0; I[mal]=I[mal][:,::-1]; I=I[:,::-1] if np.linalg.det(s.v.M)<0 else I; return X,I,m
    def malla(s,tri,tol,eje,cristal):
        X,I,m=s.red(s.Pd,tri,tol,.022); P,N=s.lee(s.Pd,X),una(s.lee(s.N,X)); med=(np.abs(P[:,0])<.0035)&(np.arange(len(P))<m)&eje; P[med,0]=0; N[med,0]=0; N=una(N)
        i=np.arange(m); j=np.roll(i,-1); k=~(med[i]&med[j]); f=len(P); area=(X[i,0]*X[j,1]-X[j,0]*X[i,1]).sum(); t=una(X[j]-X[i-1]); af=np.stack([t[:,1],-t[:,0],np.zeros(m)],1)*np.sign(area)@s.v.M; af=una(af-N[:m]*(af*N[:m]).sum(1,keepdims=True)); ba=P[:m]-N[:m]*.013+af*.0045; ba[med[:m],0]=0  # el canto, hacia dentro, y abierto por detrás para tapar la junta
        P=np.vstack([P,ba]); N=np.vstack([N,N[:m]]); q=np.concatenate([np.stack([i,i+f,j+f],1)[k],np.stack([i,j+f,j],1)[k]]); n=np.cross(P[q[:,1]]-P[q[:,0]],P[q[:,2]]-P[q[:,0]]); ma=(n*np.concatenate([af[k],af[k]])).sum(1)<0; q[ma]=q[ma][:,::-1]
        s.X=np.vstack([X,X[:m]]); s.malla_=P,N,np.vstack([I,q]); s.cristal=None
        if cristal: X,I,m=s.red(s.P,cristal,.00035,.03); P,N=s.lee(s.P,X),una(s.lee(s.N,X)); med=(np.abs(P[:,0])<.0035)&(np.arange(len(P))<m)&eje; P[med,0]=0; N[med,0]=0; s.cristal=P,una(N),I
    def uv(s): return ((s.X-s.o)/s.px+s.sitio)/[AN,AL]

def sobre(vista,dom,lam=3e-5,celda=.016,alto=88,nudo=.10):  # el cristal: una superficie muy lisa por encima de lo que sobresale en el molde, sin entrar en sus huecos
    v=V(vista); dom=dom.intersection(shapely.box(-1.60,0,1,2)); a0,b0,a1,b1=dom.bounds; cj=(a0-.02,a1+.02,b0-.02,b1+.02); g=np.stack(np.meshgrid(np.arange(*cj[:2],.0015),np.arange(*cj[2:],.0015)),-1).reshape(-1,2); g=g[shapely.contains_xy(dom.buffer(-.002),g[:,0],g[:,1])]; h=v.lee(v.h,g[:,0],g[:,1],0); g,h=g[h>-8],h[h>-8]
    _,k=np.unique(np.floor(g/celda).astype(int),axis=0,return_inverse=True); k=k.reshape(-1); o=np.argsort(k,kind='stable'); gr=[q for q in np.split(o,np.flatnonzero(np.diff(k[o]))+1) if len(q)>12]; ce=np.array([g[q].mean(0) for q in gr]); z=np.array([np.percentile(h[q],alto) for q in gr])
    for _ in range(6): f=Sup(ce[:,0],ce[:,1],z,paso=nudo,lam=lam,caja=cj,corte=.003,vueltas=5); e=h-f(g[:,0],g[:,1]); z=f(ce[:,0],ce[:,1])+np.array([np.percentile(e[q],alto) for q in gr])
    e=h-f(g[:,0],g[:,1]); print('   cristal, mm por encima de lo medido:',(np.percentile(e,[1,10,50,90,99])*1e3).round(1).tolist()); return f
def medio(vista,f,b0,b1):  # por dónde pasa el centro del coche: x = (a + h) / raíz de 2, en las dos vistas a 45 grados
    b=np.arange(b0,b1,.004); a=np.full(len(b),-1.45)
    for _ in range(60): a=.5*a-.5*f(a,b)
    return np.stack([a,b],1)
def trozos(dom,*lineas,ancho=.0009):
    for l in lineas: dom=dom.difference(LineString(l).buffer(ancho,cap_style=2))
    return sorted([g for g in getattr(dom,'geoms',[dom]) if g.area>4e-4],key=lambda g:g.centroid.x)
def derecha(dom,eje): q=Polygon(np.vstack([eje,[(0,eje[-1,1]),(0,eje[0,1])]])); d=dom.intersection(q); return max(d.geoms,key=lambda g:g.area) if d.geom_type!='Polygon' else d
mayor=lambda l:max(l,key=lambda g:g.area)
def limpio(vista,f,clave,punta):  # el contorno más alisado, menos en la punta
    a,b=mayor(contorno(vista,f,suave=14,clave=clave+'_liso')),mayor(contorno(vista,f,clave=clave)); x=b.bounds[2]-punta; return mayor(list(getattr(u:=unary_union([a.intersection(shapely.box(-2,0,x,2)),b.intersection(shapely.box(x-.001,0,1,2))]),'geoms',[u])))
def mr(rug,metal,masc=127): return np.array([masc,rug,metal],'f4')

CROMO,NEGRO=(232.,236,240),(15.,16,18)
def lienzo_(g,color,rug,metal,masc=127): f=g['a'].shape+(3,); return np.broadcast_to(np.array(color,'f4'),f).copy(),np.broadcast_to(mr(rug,metal,masc),f).copy(),np.zeros(f,'f4')
def filo(g,K,M,ancho=.0016,color=NEGRO): t=paso(ancho+.0007,ancho-.0007,g['e']); return mezcla(K,color,t),mezcla(M,mr(150,0),t)

def faro(g):
    s,b,e=g['s'],g['b'],g['e']; en=g['en']; fi=np.where(en,b,np.nan); lo,hi=np.nanmin(fi,0),np.nanmax(fi,0); ok=~np.isnan(lo); i=np.arange(len(lo)); lo,hi=np.interp(i,i[ok],lo[ok]),np.interp(i,i[ok],hi[ok]); med=gaussian_filter1d((lo+hi)/2,60)[None]; alto=gaussian_filter1d((hi-lo)/2,60)[None]
    s0,s1=s[en].min(),s[en].max(); L=s1-s0; u=s-(b-.60)*.55*paso(.30,.0,(s-s0)/L); f=(u-s0)/L
    K,M,E=lienzo_(g,(150,154,160),70,205); pared=paso(.0015,.012,e); d=.020*pared
    # dos parábolas grandes y, en la punta, la del intermitente
    for cx,an,ho,r in ((.325,.118,.034,.0105),(.573,.124,.036,.0115),(.800,.097,.024,.0080)):
        w=an*L; c_=s0+cx*L; j=np.abs(s[0]-c_).argmin(); cy=med[0,j]; rh=alto*1.25; q=(np.abs((u-c_)/w)**3.2+np.abs((b-med)/rh)**3.2)**(2/3.2); k=paso(1.03,.97,q); d=d+ho*np.clip(1-q,0,1)*pared
        estria=.0008*np.cos(2*np.pi*(u-c_)/.0105)*np.clip(1-q,0,1)**.3*pared; d=d+estria*(cx!=.575)+(cx==.575)*.0010*np.cos(2*np.pi*(u-c_)/.0125)*np.cos(2*np.pi*(b-cy)/.016)*k*pared
        K=mezcla(K,CROMO,k); M=mezcla(M,mr(28,205),k); aro=paso(.06,.01,np.abs(q-1)); K=mezcla(K,(64,67,72),aro*.8); ro=np.hypot(u-c_,b-cy)
        cap=np.sqrt(np.clip(1-(ro/r)**2,0,1)); k=paso(r+.0005,r-.0005,ro); d=d-.017*cap*pared; ambar=cx>.7; K=mezcla(K,(214,128,46) if ambar else (206,211,217),k); M=mezcla(M,mr(30,110 if ambar else 170),k); K=mezcla(K,(26,27,30),paso(.0022,.0008,np.abs(ro-r-.0012))); E+=np.asarray((0,0,0) if ambar else (255,250,238),'f4')*(np.exp(-(ro/(r*1.9))**2)*pared)[...,None]
    # la pieza lisa y brillante junto a la franja, y el hueco oscuro que la separa
    k=paso(.022,.028,f)*paso(.128,.122,f)*paso(.0045,.0065,e); d=d*(1-k)+.007*k; K=mezcla(K,(232,235,239),k); M=mezcla(M,mr(60,90),k); k=paso(.126,.132,f)*paso(.208,.196,f); K=mezcla(K,(84,86,93),k*.9); M=mezcla(M,mr(95,120),k*.9)
    k=paso(.0105,.006,e); K=mezcla(K,(60,62,67),k*.85); M=mezcla(M,mr(120,60),k*.85); K,M=filo(g,K,M); return np.maximum(d,.0012),K,M,E,None

def franja(g):  # entre los faros: la marca sobre una uve cromada, una banda oscura y dos lamas claras
    x,y,e=g['x'],g['y'],g['e']; w=x-(y-.605)*.55; K,M,E=lienzo_(g,(104,106,116),75,150); pared=paso(.0015,.010,e); d=.019*pared
    def lama(a,b_,ho,color,rug,metal,K,M,d,bisel=.0035): q=np.minimum(w-a,b_-w); k=paso(-.0004,.0006,q); q2=np.minimum(q,e-.003); d=np.where(q2>0,np.minimum(d,ho+.010*paso(bisel,0,q2)),d); return mezcla(K,color,k),mezcla(M,mr(rug,metal),k),d
    K,M,d=lama(.116,.170,.014,(96,97,107),55,130,K,M,d); K,M,d=lama(.177,.231,.006,(236,239,242),58,85,K,M,d); K,M,d=lama(.239,.293,.006,(236,239,242),58,85,K,M,d)
    uve=.108-np.abs(w)-.030*paso(.0,.06,np.abs(y-.605))*0; k=paso(-.0004,.0006,uve); d=np.where(uve>0,.006+.010*(np.clip(x,0,.1)/.1-.55)**2/.30+.006*paso(.004,0,uve),d); K=mezcla(K,(228,231,235),k); M=mezcla(M,mr(45,140),k)
    m,marco,letra=emblema(x,y,0,.607,.058,.045); k=paso(-.0030,-.0016,m); d=np.where(m>-.003,.0075,d); K=mezcla(K,(38,40,46),k); M=mezcla(M,mr(80,90),k)
    for q,al in ((marco,.0068),(letra,.0052)): k=paso(-.0003,.0003,q); d=d-al*paso(0,.0022,q); K=mezcla(K,(244,246,248),k); M=mezcla(M,mr(36,120),k)
    k=paso(.0085,.005,e)*.85*(m<-.003); K=mezcla(K,(56,58,63),k); M=mezcla(M,mr(120,60),k); K,M=filo(g,K,M); return np.maximum(d,.0010),K,M,E,None

ROJO=(168.,7,15)
def rejas(g,x,y,px,py,h): return h*(np.abs(np.sin(np.pi*x/px))**.7*(np.abs(np.sin(np.pi*y/py))**.7 if py else 1))
def borde_piloto(g,K,M): e=g['e']; k=paso(.0068,.0058,e); K=mezcla(K,(120,82,84),k); M=mezcla(M,mr(60,60),k); return filo(g,K,M,.0016)
def piloto_centro(g):  # la franja del portón: arriba, rojo de rayas finas; abajo, la marcha atrás; en medio, la marca
    x,y,e=g['x'],g['y'],g['e']; K,M,E=lienzo_(g,(120,5,11),60,60); pared=paso(.0015,.009,e); d=.016*pared
    dentro=paso(.0075,.0085,e); arriba=paso(.9290,.9300,y)*dentro; d=d-.006*arriba*pared-rejas(g,x,y,.0052,0,.0011)*arriba; K=mezcla(K,(196,10,20),arriba); ra=paso(.0016,.0006,np.abs((x/.0052+.5)%1-.5)*.0052); K=K*(1-.28*ra*arriba)[...,None]
    q=np.minimum(np.minimum(x-.238,.3835+(y-.885)*.5-x),np.minimum(y-.8865,.9235-y)); k=paso(-.0004,.0006,q); marco=paso(-.0035,-.0025,q)*(1-k); d=np.where(q>0,.010+.006*((y-.905)/.019)**2+rejas(g,x-(y-.9)*.3,y,.0115,0,.0022)*.9,d); K=mezcla(K,(52,8,12),marco); K=mezcla(K,(226,229,230),k); M=mezcla(M,mr(42,190),k)
    m,mar,letra=emblema(x,y,0,.9225,.055,.0455); k=paso(-.0028,-.0016,m); d=np.where(m>-.003,.0070,d); K=mezcla(K,(150,7,14),k); M=mezcla(M,mr(70,40),k)
    for q,al in ((mar,.0062),(letra,.0050)): k=paso(-.0003,.0003,q); d=d-al*paso(0,.0022,q); K=mezcla(K,(244,246,248),k); M=mezcla(M,mr(36,120),k)
    K,M=borde_piloto(g,K,M); return np.maximum(d,.0010),K,M,E,None
def piloto_dentro(g):  # el del portón: la luz de posición y freno
    s,b,e=g['s'],g['b'],g['e']; K,M,E=lienzo_(g,(118,4,10),60,70); pared=paso(.0015,.010,e); d=.020*pared; q=e-.014; k=paso(-.0006,.0006,q); u=s-(b-.93)*.35; d=d+.012*paso(0,.014,q)+rejas(g,u,b,.0115,.0115,.0022)*k; K=mezcla(K,(206,11,20),k)
    for bb in (.918,.945): r=paso(.0016,.0006,np.abs(b-bb)); K=mezcla(K,(128,5,12),r*k); d=d-.006*r*k
    E+=np.array([190.,4,6],'f4')*(k*(.55+.45*np.exp(-((b-.93)/.03)**2)))[...,None]; K,M=borde_piloto(g,K,M); return np.maximum(d,.0012),K,M,E,None
def piloto_fuera(g):  # el de la aleta: marco rojo y, dentro, el intermitente tras un cristal claro
    a,b,e=g['a'],g['b'],g['e']; K,M,E=lienzo_(g,(150,7,14),58,60); pared=paso(.0015,.010,e); d=.015*pared; u=a-(b-.935)*.45
    q=np.minimum(np.minimum(e-.0150,u+.690),-.492-u); k=paso(-.0005,.0005,q); K=mezcla(K,(66,6,10),paso(-.0026,-.0014,q)*(1-k)); d=d+k*.016*paso(0,.010,q); K=mezcla(K,(214,217,220),k); M=mezcla(M,mr(32,245),k); d=d+rejas(g,u,b,.0125,0,.0016)*k
    ro=np.hypot((a+.618)*1.0,(b-.9385)); r=.0105; cap=np.sqrt(np.clip(1-(ro/r)**2,0,1)); d=d-.014*cap; kk=paso(r+.0005,r-.0005,ro); K=mezcla(K,(222,120,34),kk); M=mezcla(M,mr(50,70),kk); K=mezcla(K,(40,42,46),paso(.002,.0008,np.abs(ro-r-.001)))
    r_=paso(-.700,-.706,u)*paso(.0075,.0085,e); d=d-rejas(g,u,b,.0085,0,.0018)*r_; K=mezcla(K,(190,9,18),r_); E+=np.array([150.,3,5],'f4')*r_[...,None]; K,M=borde_piloto(g,K,M); return np.maximum(d,.0012),K,M,E,None

def antiniebla(g):
    a,b,e=g['a'],g['b'],g['e']; K,M,E=lienzo_(g,CROMO,38,170); pared=paso(.005,.016,e); d=.0015+.026*pared; c_=(-.800,.345); ro=np.hypot(a-c_[0],b-c_[1]); d=d+(.0011*np.cos(2*np.pi*(a+.35*b)/.0125))*paso(.008,.014,e)
    K=mezcla(K,(214,217,221),paso(.0062,.0052,e)); M=mezcla(M,mr(70,210),paso(.0062,.0052,e)); K=mezcla(K,(34,36,39),paso(.0016,.0006,np.abs(e-.0066))); r=.0165; cap=np.sqrt(np.clip(1-(ro/r)**2,0,1)); d=d-.016*cap; k=paso(r+.0005,r-.0005,ro); K=mezcla(K,(190,196,202),k); M=mezcla(M,mr(22,150),k); K=mezcla(K,(30,32,35),paso(.0026,.0012,np.abs(ro-r-.0012))); ce=paso(.0062,.0052,ro); K=mezcla(K,(46,49,54),ce); K,M=filo(g,K,M,.0012); return np.maximum(d,.0012),K,M,E,None
def rejilla(g,x,y,dentro,K,M,d,malla):  # panal: nervios delante y huecos hondos y oscuros
    q=panal(x,y)-.0021; k=paso(-.0003,.0007,q)*dentro; d=d+(.0035*paso(-.0021,0,q)+.006*k)*dentro; K=mezcla(K,(4,4,5),k); M=mezcla(M,mr(235,0,25),k); return K,M,d
def parrilla(g):
    x,y,e=g['x'],g['y'],g['e']; K,M,E=lienzo_(g,(40,41,43),130,0,90); malla=.0075+.008*paso(.001,.012,e)+.012*paso(.372,.390,y)*paso(.33,.27,x); d=malla.copy(); K,M,d=rejilla(g,x,y-.010,paso(.0050,.0060,e),K,M,d,malla); return d,K,M,E,malla
def hazla(l): *a,k=l; p=Pieza(*a,**k); p.v=p.P=p.N=p.Pd=p.hondo=p.sup=None; return p  # sin lo que pesa
def haz_opticas():
    R=[]; f=limpio('morro',Z('faro'),'op_faro',.09); sf=sobre('morro',f); ej=medio('morro',sf,.45,.80); ce,fa=trozos(f.intersection(shapely.box(-1.60,0,1,2)).buffer(-.0012),[(-1.2255,.505),(-1.0975,.733)]); R+=[('faro','morro',fa,faro,'faro',sf,900,200,{}),('franja','morro',derecha(ce,ej),franja,'faro',sf,560,90,dict(entero=ce))]
    p=limpio('zaga',Z('piloto'),'op_piloto',.09); sp=sobre('zaga',p); ej=medio('zaga',sp,.75,1.10); ce_,de,fu=trozos(p.intersection(shapely.box(-1.60,0,1,2)).buffer(-.0012),[(-1.1635,.815),(-1.0165,1.055)],[(-.8385,.820),(-.815,.878),(-.7975,.925),(-.776,.990),(-.755,1.05)]); R+=[('centro','zaga',derecha(ce_,ej),piloto_centro,'piloto',sp,440,90,dict(entero=ce_)),('dentro','zaga',de,piloto_dentro,'piloto',sp,260,60,{}),('fuera','zaga',fu,piloto_fuera,'piloto',sp,420,140,{})]
    an=contorno('morro',lambda P,N:np.where((P[:,2]<-1.6)&(N[:,2]<.3),c.al_borde(np.abs(P[:,0]),P[:,1],c.ANTINIEBLA),-1),clave='op_anti'); an=max(an,key=lambda g:g.centroid.x).buffer(-.0010); R.append(('antiniebla','morro',an,antiniebla,'faro',sobre('morro',an),300,40,dict(eje=False)))
    pa=mayor(contorno('morro',lambda P,N:np.where((P[:,2]<-1.6)&(N[:,2]<.3),c.al_borde(P[:,0],P[:,1],c.PARRILLA),-1),clave='op_parrilla')); so=sobre('morro',pa); pa=pa.intersection(shapely.box(-1.60,0,1,2)).buffer(-.0010); q=CURVAS['boca_d'].p; q=q[(q[:,0]>-1.262)&(q[:,0]<-1.10)]-[0,.0030]; pa=pa.union(Polygon([(-1.60,.37),(-1.60,q[0,1]),*q,(-1.10,.36)])).buffer(.003).buffer(-.003); R.append(('parrilla','morro',derecha(pa,medio('morro',so,.15,.50)),parrilla,'faro',so,220,None,dict(tol=.001,entero=pa)))
    with ProcessPoolExecutor(4) as e: R=list(e.map(hazla,R))  # cada una por su lado
    # todas en la misma textura
    T=[np.zeros((AL,AN,3),'f4') for _ in range(4)]; T[3][:]=128; filas=[]
    for p in sorted(R,key=lambda p:-p.h):  # en filas, de la más alta a la más baja, cada una en la primera donde quepa
        q=next((q for q in filas if q[0]+p.w<=AN),None)
        if not q: filas.append(q:=[0,sum(x[2] for x in filas),p.h])
        p.sitio=(q[0],q[1]); q[0]+=p.w; x,y=p.sitio
        if y+p.h>AL: raise SystemExit(f'{p.n} no cabe en la textura de las ópticas: {[(p.n,p.w,p.h) for p in R]}')
        for t,k in zip(T,(p.K,p.M,p.E,p.D)): t[y:y+p.h,x:x+p.w]=k
    for p in R: print(f'{p.n:11s} {len(p.malla_[2]):5d} tri, cristal {len(p.cristal[2]) if p.cristal else 0:4d}  {p.w}x{p.h} en {p.sitio}')
    def jpg(t,q,k=1): o=io.BytesIO(); Image.fromarray(np.clip(np.round(t),0,255).astype('u1')).resize((AN//k,AL//k),Image.LANCZOS).save(o,'JPEG',quality=q,subsampling=0,optimize=True); return o.getvalue()
    I=dict(color=jpg(T[0],88),mr=jpg(T[1],84),luz=jpg(T[2],85,2),normal=jpg(T[3],90)); print('texturas KB',{k:len(v)//1024 for k,v in I.items()})
    for k,t in zip(('color','normal'),(T[0],T[3])): cv2.imwrite(D+f'op_{k}.png',np.clip(t,0,255).astype('u1')[::-1,:,::-1])
    return dict(img=I,piezas=[dict(n=p.n,mat=p.mat,malla=p.malla_,uv=p.uv(),cristal=p.cristal) for p in R])
if __name__=='__main__': pickle.dump(haz_opticas(),open(D+'op.pkl','wb'))
