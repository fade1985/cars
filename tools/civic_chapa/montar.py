"""Junta las piezas nuevas con lo que sigue valiendo del modelo actual: lunas, ruedas, bajos y espejos. Los faros, los pilotos y la parrilla son los de opticas.py."""
from curvas import *
import pickle,json
B=Path(D+'base.glb').read_bytes(); n=int.from_bytes(B[12:16],'little'); j=json.loads(B[20:20+n]); bin_=B[28+n:]
def acc(i): a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; return np.frombuffer(bin_,{5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']],a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
f=c.LARGO/2; M=sum(c.EJES)/2; kk=c.BATALLA/(c.EJES[1]-c.EJES[0]); zn=[-f,M+(c.EJES[0]-M)*kk,M+(c.EJES[1]-M)*kk,f]
def des(P): P=P.astype(float).copy(); P[:,2]=np.interp(P[:,2],zn,[-f,*c.EJES,f]); P[:,1]-=c.SUBE; return P
m=next(m for m in j['meshes'] if m['name']=='carroceria')['primitives'][0]; at=m['attributes']; W=np.hstack([des(acc(at['POSITION'])),acc(at['NORMAL']),acc(at['TEXCOORD_0'])]).astype(float); I=acc(m['indices']).reshape(-1,3).astype(np.int64); uv=[0.614990234375, 0.017333984375]; uv_n=[0.738037109375, 0.300537109375]  # un píxel de chapa limpia y otro de negro en la textura
Z_={}; [Z_.update(pickle.load(open(D+f'pz{k}.pkl','rb'))) for k in (1,2,3)]; SIM={'capo','techo','porton','porton_a','aleron'}; faltan={'puerta_d','puerta_t','bajos','costado','canal','trasero','delantero','labio','marco_p','tira_l','pie',*SIM}-set(Z_); print('faltan',faltan)
# 1. quitar la chapa vieja que tapan
def mascara(p,crece,px=.002):
    a0,b0,a1,b1=p.dom.bounds; o=np.array([a0-.06,b0-.06]); H,Wd=int((b1-b0+.12)/px),int((a1-a0+.12)/px); im=np.zeros((H,Wd),'u1'); q=lambda l:[np.round((np.array(l)-o)/px*16).astype(int)]; cv2.fillPoly(im,q(p.dom.exterior.coords),1,cv2.LINE_8,4); [cv2.fillPoly(im,q(i.coords),0,cv2.LINE_8,4) for i in p.dom.interiors]; d=(cv2.distanceTransform(im,cv2.DIST_L2,5)-cv2.distanceTransform(1-im,cv2.DIST_L2,5))*px; return lambda a,b:map_coordinates(d,[(b-o[1])/px,(a-o[0])/px],order=1,cval=-.05)
quit_=0
for n_,p in Z_.items():
    for l in ((1,) if n_ in SIM else (1,-1)):
        X=p.v.de3(W[:,:3]*[l,1,1]); d=mascara(p,0)(X[:,0],X[:,1])+(.0005 if n_ in('labio','aleron','marco_p') else .0062); k=d>-.01; h=np.full(len(W),9.); a,b0,a1,b1=p.dom.bounds; h[k]=np.abs(X[k,2]-p.alt(np.clip(X[k,0],a,a1),np.clip(X[k,1],b0,b1))); tol=.022 if n_!='capo' else .03; t=np.full(len(W),tol)
        if p.hoyo: t[p.hoyo.esc(X[:,0],X[:,1])<1.3]=.06
        if n_=='aleron': t[:]=.05
        W,den,I=c.cortar(W,I,np.minimum(d,t-h)); quit_+=len(den)
# lo suelto que queda sin material propio: virutas entre juntas
s=c.soldar(W[:,:3]); T=s[I]; g=coo_matrix((np.ones(len(T)*2),(np.r_[T[:,0],T[:,1]],np.r_[T[:,1],T[:,2]])),shape=(s.max()+1,)*2); _,co=connected_components(g,directed=False); e=W[I,:3]; ar=np.linalg.norm(np.cross(e[:,1]-e[:,0],e[:,2]-e[:,0]),axis=1)/2; sa=np.bincount(co[T[:,0]],ar,co.max()+1); I=I[sa[co[T[:,0]]]>.0015]; print('viejos quitados',quit_,'quedan',len(I))
VU=12
W,den,I=c.cortar(W,I,np.where(W[:,2]<-1.6,np.maximum(c.al_borde(W[:,0],W[:,1],c.PARRILLA),c.al_borde(np.abs(W[:,0]),W[:,1],c.ANTINIEBLA)),-1)+np.where((W[:,1]>.385)&(np.abs(W[:,0])<.47),.014,.001))  # la parrilla y los antinieblas son nuevos
# retrovisores y antena: del molde, alisados
k=(np.abs(W[:,0])<.05)&(np.abs(W[:,2]-1.155)<.09)&(W[:,1]>1.39); I=I[~k[I].all(1)]; f_esp=lambda P:np.minimum.reduce([np.abs(P[:,0])-.812,P[:,1]-.920,1.09-P[:,1],P[:,2]+.90,-.48-P[:,2]])
W,den,I=c.cortar(W,I,f_esp(W)); uv_e=np.median(W[den.reshape(-1)][(W[den.reshape(-1),5]>.8)&(np.abs(W[den.reshape(-1),0])>.87)&(W[den.reshape(-1),1]>.95)&(W[den.reshape(-1),1]<1.02)&(W[den.reshape(-1),0]>0)][:,6:8],0); print('espejo uv',uv_e)
d=np.load(D+'scan.npz'); SP,SQ,SI=d['P'],d['Q'],d['I']
def trozo(f,n,vueltas,giro=None):
    X=np.hstack([SP,SQ]); k=(f(SP)>-.02)[SI].any(1); X,t,_=c.cortar(X,SI[k],f(SP)); u,t=np.unique(t,return_inverse=True); X=X[u]; t=t.reshape(-1,3); w=c.soldar(X[:,:3]); nn=w.max()+1; p=np.zeros((nn,3)); p[w]=X[:,:3]; t=w[t]; t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    e=np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); A=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(nn,nn)).tocsr(); A.data[:]=1; g=np.maximum(np.asarray(A.sum(1)).ravel(),1)[:,None]
    for _ in range(vueltas): p=p+.5*(A@p/g-p); p=p-.53*(A@p/g-p)
    def nor(t): cr=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]); N=np.zeros_like(p); [np.add.at(N,t[:,k],cr) for k in range(3)]; return una(N)
    N=nor(t); N=una(N+A@N); T=c.aligerar(np.hstack([p,N,np.zeros((nn,2))]),t,n,.004,.1,0.); return p,N,T
x,y,z=W[:,:3].T; ax=np.abs(x); nz=W[:,5]; F_=np.maximum.reduce([np.where(z>1.72,np.maximum(c.al_borde(x,y,c.FALDON),c.al_borde(ax,y,c.ESCAPE)),-1),np.where((z>-.9)&(z<-.45)&(ax>.70),-.01,-1),np.where((z>1.35)&(y>1.08)&~((z>1.47)&(ax<.668)),.01,-1)]); W,ok_,mal=c.cortar(W,I,F_+.0015)
k=W[mal].mean(1); mal=mal[~((k[:,1]>1.2)&(k[:,2]<0)|(k[:,1]>1.06)&(k[:,2]>1.47)&(np.abs(k[:,0])<.668))]; u,i=np.unique(mal,return_inverse=True); X=W[u].copy(); X[:,6:8]=uv_n; esp_=(np.abs(X[:,0])>.70)&(X[:,1]>.86)&(X[:,2]>-.9)&(X[:,2]<-.45); X[:,:3]-=una(X[:,3:6])*np.where(esp_,.0,.014)[:,None]; i=i.reshape(-1,3)
def tapado(P,T):  # lo que queda entero detrás de una pieza nueva no se ve
    r=np.zeros(len(T),bool)
    for n_,p in Z_.items():
        for l in ((1,) if n_ in SIM else (1,-1)):
            X_=p.v.de3(P*[l,1,1]); d=mascara(p,0)(X_[:,0],X_[:,1]); a,b0,a1,b1=p.dom.bounds; k=d>.0005; h=np.full(len(P),-9.); h[k]=p.alt(np.clip(X_[k,0],a,a1),np.clip(X_[k,1],b0,b1)); q=k&(h-X_[:,2]>-.003)&(h-X_[:,2]<(.10 if n_!='aleron' else .02)); r|=q[T].all(1)
    return r
ok_=ok_[~tapado(W[:,:3],ok_)]; i=i[~tapado(X[:,:3],i)]; n_ok,n_mal=len(ok_),len(mal); X[:,3:6]=una(X[:,3:6]); ok_=c.aligerar(W,ok_,min(8000,len(ok_)),.0032,.15,.2); w_=c.soldar(np.round(X[:,:3]/.0015)*.0015); nn_=w_.max()+1; Y_=np.zeros((nn_,8)); Y_[w_]=X; q_=np.zeros((nn_,3)); np.add.at(q_,w_,X[:,3:6]); Y_[:,3:6]=una(q_+1e-9); X=Y_; i=w_[i]; i=i[(i[:,0]!=i[:,1])&(i[:,1]!=i[:,2])&(i[:,0]!=i[:,2])]
i=c.aligerar(X,i,2600,.03,.0,0.); print('aligerado',n_ok,len(ok_),n_mal,len(i)); I=np.concatenate([ok_,i+len(W)]); W=np.concatenate([W,X]); print('viejo con pintura',len(ok_),'a oscuro',len(mal))
def hunde(P,baja=.004,arriba=.02):  # lo viejo que asoma por encima de una pieza nueva se mete debajo
    P=P.copy(); tot=0
    for n_,p in Z_.items():
        for l in ((1,) if n_ in SIM else (1,-1)):
            X=p.v.de3(P*[l,1,1]); d=mascara(p,0)(X[:,0],X[:,1]); k=np.flatnonzero(d>.0004)
            if not len(k): continue
            a,b0,a1,b1=p.dom.bounds; h=p.alt(np.clip(X[k,0],a,a1),np.clip(X[k,1],b0,b1)); e=X[k,2]-(h-baja); q=(e>0)&(e<arriba+baja); P[k[q]]-=e[q][:,None]*p.v.M[2]*[l,1,1]; tot+=int(q.sum())
    print('hundidos',tot,'de',len(P)); return P
W[:,:3]=hunde(W[:,:3])
# 2. piezas
PP,NN,TT,nb=[],[],[],0
def mete(P,N,T,esp=True):
    global nb
    for l in ((1,-1) if esp else (1,)): PP.append(P*[l,1,1]); NN.append(N*[l,1,1]); TT.append((T if l==1 else T[:,::-1])+nb); nb+=len(P)
def hondo(P): r=np.minimum(np.hypot(P[:,2]-c.EJES[0],P[:,1]-c.BUJE),np.hypot(P[:,2]-c.EJES[1],P[:,1]-c.BUJE)); return np.where(r<.385,.045,HONDO)
for n_,p in Z_.items():
    if n_=='aleron': continue  # solo sirve para quitar lo viejo: el bueno va aparte
    p.pestana(sin=(lambda P:P[:,0]<.002) if p.medio else (lambda P:(P[:,1]>.322)&(P[:,1]<.350)&(P[:,2]>.87)&(P[:,2]<.97)) if n_ in('costado','pie') else None,hondo=hondo if n_ not in SIM else HONDO); mete(p.P,una(p.N),p.T,n_ not in SIM)
# alerón: una sección cerrada que va del centro a la junta del costado, donde acaba en punta. Por estación: canto de delante, canto de atrás (x, y, z), cuánto se abomba y cuánto engorda
AL=np.array([(0,1.2200,1.820, 0,1.2140,1.971, 1,1),(.1,1.2195,1.819, .1,1.2135,1.968, 1,1),(.2,1.2200,1.812, .2,1.2105,1.958, 1,1),(.3,1.2160,1.785, .3,1.2060,1.940, 1,1),(.38,1.2125,1.748, .39,1.2010,1.897, .9,.95),(.45,1.2090,1.698, .47,1.1960,1.842, .8,.9),
    (.51,1.2030,1.638, .535,1.1900,1.760, .7,.8),(.56,1.1930,1.562, .585,1.1810,1.664, .5,.65),(.595,1.1800,1.505, .618,1.1620,1.590, .35,.5),(.622,1.1660,1.480, .640,1.1390,1.548, .2,.35),(.6385,1.1515,1.470, .6515,1.1185,1.532, .05,.25)])
q=PchipInterpolator(np.arange(len(AL)),AL)(np.linspace(0,len(AL)-1,27)); Fa,Ra,ab,en_=q[:,:3],q[:,3:6],q[:,6:7],q[:,7:8]; y_=np.array([0,1.,0]); z_=np.array([0,0,1.])
SE=[Fa+(Ra-Fa)*s_+y_*b_*ab for s_,b_ in ((0,0),(.25,.0035),(.5,.0070),(.75,.0110),(.90,.0090),(.97,.0050))]+[Ra-y_*.003*en_,Ra-y_*.014*en_-z_*.003*en_,Ra-y_*.021*en_-z_*.008*en_]+[Fa+(Ra-Fa)*s_-y_*b_*en_ for s_,b_ in ((.88,.0230),(.5,.0200),(.04,.0100))]+[Fa]
SE=np.stack(SE,1); mu,mv=SE.shape[:2]; i=np.arange(mu*mv).reshape(mu,mv); a,b,d_,e=i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]; T=np.concatenate([np.stack([a,d_,b],-1).reshape(-1,3),np.stack([a,e,d_],-1).reshape(-1,3)]); P=SE.reshape(-1,3); cr=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); ar=P[T].mean(1)-SE.mean(1)[T.min(1)//mv]
if (cr*ar).sum()<0: T=T[:,::-1]; cr=-cr
N=np.zeros_like(P); [np.add.at(N,T[:,k],cr) for k in range(3)]; N[:mv,0]=0; mete(P,una(N),T); print('alerón',2*len(T))
# tirador
pu=Z_['puerta_d']; h_=pu.hoyo; us=np.linspace(-1,1,23); us=np.sign(us)*(1-(1-np.abs(us))**1.5); ps=np.radians(np.arange(0,360,30)); fu=np.maximum(1-np.abs(us)**2.4,0); R=[]; e_=lambda v:np.sign(v)*np.abs(v)**.75; sup=lambda z,y:pu.alt(z,y)+h_(z,y)
for u_,ff in zip(us,fu): zz,yy=h_.c[0]+u_*(h_.A-.002)*np.cos(h_.fi),h_.c[1]+u_*(h_.A-.002)*np.sin(h_.fi)+.002; x=sup(np.array([zz]),np.array([yy]))[0]; b_=.0245*ff**.75+.0006; o=.0125*ff**.6-.0045; t_=.0115*ff**.5+.0008; R.append(np.stack([x+o+t_*e_(np.sin(ps)),yy+b_*e_(np.cos(ps)),np.full(len(ps),zz)],-1))
R=np.array(R); mu,mv=R.shape[:2]; i=np.arange(mu*mv).reshape(mu,mv); a,b,d_,e=i[:-1],i[1:],np.roll(i,-1,1)[1:],np.roll(i,-1,1)[:-1]; T=np.concatenate([np.stack([a,b,d_],-1).reshape(-1,3),np.stack([a,d_,e],-1).reshape(-1,3)]); P=R.reshape(-1,3); ce=R.mean(1).repeat(mv,0); cr=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); ma=(cr*(P[T].mean(1)-ce[T].mean(1))).sum(1)<0; T[ma]=T[ma][:,::-1]; cr[ma]*=-1; N=np.zeros_like(P); [np.add.at(N,T[:,k],cr) for k in range(3)]; mete(P,una(N),T)
P,N,T=trozo(lambda P:np.minimum(f_esp(P),P[:,0]),900,VU); mete(P,N,T); print('espejo',len(T))
te=Z_['techo']; P,N,T=trozo(lambda P:np.minimum.reduce([.045-np.abs(P[:,0]),.075-np.abs(P[:,2]-1.155),P[:,1]-te.alt(np.clip(P[:,0],-.1,.1),np.clip(P[:,2],.9,1.20))-.0015]),160,8); mete(P,N,T,False); print('antena',len(T),P.min(0),P.max(0))
# sensores de aparcamiento: dos a cada lado, pintados como el parachoques y con un cerco oscuro
tr=Z_['trasero']; sen=[]; an_=np.linspace(0,2*np.pi,15)[:-1]; ro_=np.stack([np.cos(an_),np.sin(an_)],1); a_i=-1.29
for _ in range(40): a_i+=.5*(.25-tr.v.a3(np.array([a_i]),np.array([.503]),tr.alt([a_i],[.503]))[0,0])
for a_,b_ in ((-.893,.510),(a_i,.503)):
    zq=tr.zz(np.array([a_]),np.array([b_])); h_s=tr.alt([a_],[b_],zq); n_s=una(tr.nor(np.array([a_]),np.array([b_]),zq)@tr.v.M)[0]; c_s=tr.v.a3(np.array([a_]),np.array([b_]),h_s)[0]; e1=una(np.cross([0,1.,0],n_s)); e2=np.cross(n_s,e1); ar=lambda r,h:c_s+ro_[:,:1]*r*e1+ro_[:,1:]*r*e2+n_s*h; m_=len(an_); i=np.arange(m_); k_=(i+1)%m_
    P=np.vstack([c_s+n_s*.0019,ar(.0088,.0018),ar(.0098,.0006)]); N=np.vstack([n_s,np.tile(n_s,(m_,1)),una(ro_[:,:1]*e1+ro_[:,1:]*e2+n_s*.3)]); T=np.concatenate([np.stack([0*i,i+1,k_+1],1),np.stack([i+1,i+1+m_,k_+1+m_],1),np.stack([i+1,k_+1+m_,k_+1],1)]); mete(P,N,T)
    k0=nb; P=np.vstack([ar(.0094,.0007),ar(.0124,.0005)]); mete(P,np.tile(n_s,(2*m_,1)),np.concatenate([np.stack([i,i+m_,k_+m_],1),np.stack([i,k_+m_,k_],1)])); sen.append((k0,nb))
# luna del espejo
q=np.array(Polygon(c.RETROVISOR).buffer(-.022).buffer(.016).exterior.coords)[:-1:3]; k=(SP[:,2]>-.9)&(SP[:,2]<-.45)&(SQ[:,2]>.75)&shapely.contains_xy(Polygon(q),SP[:,0],SP[:,1]); G=SP[k]; A=np.c_[G[:,:2],np.ones(len(G))]; co=np.linalg.lstsq(A,G[:,2],rcond=None)[0]; h2=np.c_[q,np.ones(len(q))]@co+np.percentile(G[:,2]-A@co,97)+.001; print('luna',k.sum(),co); nl=una(np.array([-co[0],-co[1],1.])); LP=np.c_[q,h2]; LT=Delaunay(q).simplices; e=q[LT]; s_=(e[:,1,0]-e[:,0,0])*(e[:,2,1]-e[:,0,1])-(e[:,1,1]-e[:,0,1])*(e[:,2,0]-e[:,0,0]); LT[s_<0]=LT[s_<0][:,::-1]
i_luna=nb; mete(LP,np.tile(nl,(len(LP),1)),LT); f_luna=nb
Pn,Nn,Tn=np.concatenate(PP),np.concatenate(NN),np.concatenate(TT); e=Pn[Tn]; ok=np.linalg.norm(np.cross(e[:,1]-e[:,0],e[:,2]-e[:,0]),axis=1)>1e-10; Tn=Tn[ok]; print('nuevos',len(Tn),'al revés',int(((np.cross(e[:,1]-e[:,0],e[:,2]-e[:,0])[ok]*Nn[Tn].sum(1)).sum(1)<0).sum()))
# 3. fondo oscuro detrás de las juntas
FP,FT,fb=[],[],0
for n_ in ('junta_d','junta_m','junta_t','solera','surco_t1','capo_j','canal_e','canal_i','luneta_e','pj','costura_t','junta_f','junta_f2','pie_d','pie_t','boca_d','bajo_d'):
    k=CURVAS[n_]; v=V(k.vista); p=remuestra(k.p,.004)[(10 if n_ in('junta_d','junta_t') else 4):-4]; p=remuestra(p,.036); t=una(np.gradient(p,axis=0)); no=np.stack([-t[:,1],t[:,0]],1); L=[]
    for o in (-.011,.011): q=p+no*o; L.append(v.lee(v.liso,q[:,0],q[:,1],0))
    h=np.array(L); h=np.where(h<-8,h[::-1],h); ok=(h>-8).all(0); ok&=np.abs(h[0]-h[1])<.03; ve=ok&((n_!='pj')|(p[:,1]<.775)|(p[:,1]>.994))&((n_!='boca_d')|(p[:,0]>-1.16))  # ni detrás de los pilotos ni de la matrícula
    if ok.sum()<4: continue
    h=np.array([gaussian_filter1d(np.interp(np.arange(len(p)),np.flatnonzero(ok),x[ok]),1.5,mode='nearest') for x in h]); A,B_=[v.a3((p+no*o)[:,0],(p+no*o)[:,1],x) for o,x in zip((-.011,.011),h)]; n3=una(np.cross(B_-A,np.gradient(A,axis=0))); n3*=np.sign(n3@v.M[2])[:,None]; A,B_=A-n3*.0095,B_-n3*.0095; mm=len(p); i=np.arange(mm-1); s_=ve[:-1]&ve[1:]
    T=np.concatenate([np.stack([i,i+1,i+mm+1],1)[s_],np.stack([i,i+mm+1,i+mm],1)[s_]])
    for l in (1,-1): FP.append(np.concatenate([A,B_])*[l,1,1]); FT.append(T+fb); fb+=2*mm
pr=next(p for q in j['meshes'] if q['name']=='rotulos' for p in q['primitives'] if acc(p['attributes']['POSITION'])[0,2]>0); G=des(acc(pr['attributes']['POSITION'])); co=np.linalg.lstsq(np.c_[G[:,1],np.ones(len(G))],G[:,2],rcond=None)[0]; zp=lambda y:co[0]*y+co[1]
y0,y1=.7035,.838; x1=.275; q=np.array([(-x1,y0),(x1,y0),(x1,y1),(-x1,y1)]); A=np.c_[q,zp(q[:,1])-.0035]; B_=np.c_[q,zp(q[:,1])-.05]; T=[(0,1,2),(0,2,3)]+[t for k in range(4) for t in ((k,(k+1)%4+4,(k+1)%4),(k,k+4,(k+1)%4+4))]; FP.append(np.concatenate([A,B_])); FT.append(np.array(T)+fb); fb+=8
FP,FT=np.concatenate(FP),np.concatenate(FT)
datos=bytearray(bin_)
# luneta de abajo: el cristal y su marco negro, en una sola superficie que sigue por detrás del alerón
from opticas import sobre
def red_(dom,hueco,paso):
    r=[np.array(LineString(q.coords).simplify(.0002).coords) for q in (dom.exterior,hueco.exterior)]; r=[np.vstack([a+(b-a)*np.arange(k)[:,None]/k for a,b in zip(q,q[1:]) for k in [max(1,int(np.ceil(np.linalg.norm(b-a)/paso)))]]) for q in r]; E=[np.stack([np.arange(len(q)),np.roll(np.arange(len(q)),-1)],1)+o for q,o in zip(r,(0,len(r[0])))]
    a0,b0,a1,b1=dom.bounds; g=np.stack(np.meshgrid(np.arange(a0,a1,paso),np.arange(b0,b1,paso)),-1).reshape(-1,2); pp=shapely.points(g); g=g[shapely.contains_xy(dom,g[:,0],g[:,1])&(shapely.distance(pp,dom.boundary)>paso*.4)&(shapely.distance(pp,hueco.boundary)>paso*.4)]
    mi=triangle.MeshInfo(); mi.set_points(np.vstack([*r,g]).tolist()); mi.set_facets(np.vstack(E).tolist()); t=triangle.build(mi,quality_meshing=False,allow_boundary_steiner=False); X,T=np.array(t.points),np.array(t.elements); ce=X[T].mean(1); T=T[shapely.contains_xy(dom,ce[:,0],ce[:,1])]; p=X[T]; ma=(p[:,1,0]-p[:,0,0])*(p[:,2,1]-p[:,0,1])-(p[:,1,1]-p[:,0,1])*(p[:,2,0]-p[:,0,0])<0; T[ma]=T[ma][:,::-1]; return X,T
lb=c.curvo(tuple(c.LUNETA_BAJA_FUERA[:7]),False); lb=lb[lb[:,1]<1.105]; x_j=.6530; me=np.vstack([lb[lb[:,0]<x_j-.004]+[0,.0012],[(x_j,1.1050),(x_j-.004,1.120),(x_j-.012,1.138),(x_j-.030,1.168),(.56,1.186),(.3,1.190),(0,1.191)]]); me[0,0]=0; LBD=Polygon(np.vstack([me,(me*[-1,1])[::-1]])).buffer(0)
fb=sobre('atras',LBD.intersection(shapely.box(-.632,1,.632,1.145)),lam=1e-4); bm=1.145; alb=lambda a,b:fb(a,np.minimum(b,bm))+(b-bm).clip(0)*(fb(a,np.full_like(b,bm))-fb(a,np.full_like(b,bm-.02)))/.02
LBV=Polygon(c.curvo(tuple(map(tuple,c.LUNETA_BAJA)),True)).buffer(.008).buffer(-.008); LX,LT_=red_(LBD,LBV,.040); en=shapely.contains_xy(LBV,*LX[LT_].mean(1).T); e_2=.002; gx=(alb(LX[:,0]+e_2,LX[:,1])-alb(LX[:,0]-e_2,LX[:,1]))/.004; gy=(alb(LX[:,0],LX[:,1]+e_2)-alb(LX[:,0],LX[:,1]-e_2))/.004; LP_=np.c_[LX,alb(LX[:,0],LX[:,1])-.0008]; LN=una(np.stack([-gx,-gy,np.ones_like(gx)],1)); print('luneta de abajo',len(LT_),'cristal',int(en.sum()))
baja_=lambda P,t:(lambda q,n:(q[:,2]>1.55)&(q[:,1]<1.19)&(q[:,1]>1.0)&(np.abs(q[:,0])<.69)&((q[:,1]<1.165)|(np.abs(n[:,2])>np.abs(n[:,1])*.8)))(P[t].mean(1),np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]))
q=next(x for x in j['meshes'] if x['name']=='cristales')['primitives'][0]; P=des(acc(q['attributes']['POSITION'])); t_=acc(q['indices']).reshape(-1,3).astype(np.int64); t_=t_[~baja_(P,t_)]; q['_v']=(np.concatenate([P,LP_]),np.concatenate([acc(q['attributes']['NORMAL']),LN]),np.concatenate([t_,LT_[en]+len(P)]))
for q in next(x for x in j['meshes'] if x['name']=='marcos')['primitives']: P=des(acc(q['attributes']['POSITION'])); t_=acc(q['indices']).reshape(-1,3); k=(f_esp(P)>.001)[t_].all(1)|baja_(P,t_.astype(np.int64)); print('marcos',len(t_),'dentro del espejo',int(k.sum())); t_=t_[~k].astype(np.int64); q['_i']=c.aligerar(np.hstack([P,acc(q['attributes']['NORMAL']),np.zeros((len(P),2))]),t_,min(4800,len(t_)),.004,.05,0.); q['_p']=hunde(P)
def bajo_aleron(P): x=np.abs(P[:,0]); z=np.interp(x,Fa[:,0],Fa[:,2]); k=(P[:,1]>1.14)&(x<.645); P=P.copy(); P[:,1]-=np.where(k,.009*c.paso(-.004,.012,P[:,2]-z),0); return P  # la luneta de arriba, por debajo del alerón
for q in next(x for x in j['meshes'] if x['name']=='marcos')['primitives']: q['_p']=bajo_aleron(q['_p'])
q=next(x for x in j['meshes'] if x['name']=='cristales')['primitives'][0]; q['_v']=(bajo_aleron(q['_v'][0]),*q['_v'][1:])
def vista(x,t):
    while len(datos)%4: datos.append(0)
    j['bufferViews'].append(dict(buffer=0,byteOffset=len(datos),byteLength=x.nbytes,target=t)); datos.extend(x.tobytes()); return len(j['bufferViews'])-1
def pon_(x,tipo): x=np.asarray(x); j['accessors'].append(dict(bufferView=vista(x,34963 if tipo=='SCALAR' else 34962),componentType={'f':5126,'I':5125}[x.dtype.char.replace('L','I')],count=x.size if tipo=='SCALAR' else len(x),type=tipo,**(dict(min=x.min(0).tolist(),max=x.max(0).tolist()) if tipo=='VEC3' else {}))); return len(j['accessors'])-1
def prim(P,N,U,I,mat): u,i=np.unique(I,return_inverse=True); return dict(attributes=dict(POSITION=pon_(c.encajar(P[u]).astype('<f4'),'VEC3'),NORMAL=pon_(N[u].astype('<f4'),'VEC3'),**(dict(TEXCOORD_0=pon_(U[u].astype('<f4'),'VEC2')) if U is not None else {})),indices=pon_(i.astype('<u4').ravel(),'SCALAR'),material=mat)
UVn=np.tile(uv,(len(Pn),1)); UVn[i_luna:f_luna]=uv_e; [UVn.__setitem__(slice(*q),uv_n) for q in sen]; Nw=una(W[:,3:6]); m.update(prim(np.concatenate([W[:,:3],Pn]),np.concatenate([Nw,Nn]),np.concatenate([W[:,6:8],UVn]),np.concatenate([I,Tn+len(W)]),m['material']))
q=next(x for x in j['meshes'] if x['name']=='cristales')['primitives'][0]; P,N,T=q.pop('_v'); q.update(prim(P,N,None,T,q['material'])); next(x for x in j['meshes'] if x['name']=='marcos')['primitives'].append(prim(LP_,LN,None,LT_[~en],next(i for i,x in enumerate(j['materials']) if x['name']=='negro')))
for q in [q for q in next(x for x in j['meshes'] if x['name']=='marcos')['primitives'] if '_p' in q]: q['attributes']['POSITION']=pon_(c.encajar(q.pop('_p')).astype('<f4'),'VEC3'); q['indices']=pon_(q.pop('_i').astype('<u4').ravel(),'SCALAR')
NV=np.hstack([np.concatenate([W[:,:3],Pn]),np.concatenate([Nw,Nn]),np.concatenate([W[:,6:8],UVn])]); TL=c.aligerar(NV,np.concatenate([I,Tn+len(W)]),12000,.02,.1,.3); mm_=next(x for x in j['meshes'] if x['name']=='lejos')['primitives'][0]; mm_.update(prim(NV[:,:3],NV[:,3:6],NV[:,6:8],TL,mm_['material']))
neg=next(i for i,x in enumerate(j['materials']) if x['name']=='negro'); next(x for x in j['meshes'] if x['name']=='marcos')['primitives'].append(prim(FP,np.tile([0.,1,0],(len(FP),1)),None,FT,neg))
q=next(x for x in j['meshes'] if x['name']=='forro')['primitives'][0]; P,N=[acc(q['attributes'][k]).astype(float) for k in('POSITION','NORMAL')]; T=acc(q['indices']).reshape(-1,3).astype(np.int64); T=c.aligerar(np.hstack([P,N,np.zeros((len(P),2))]),T,min(3300,len(T)),.012,.02,0.); q.update(prim(des(P),N,None,T,q['material']))  # por dentro no se nota
# 4. ópticas: las dos mitades usan la misma textura; la izquierda, con u + 1, para que src/orion.js sepa darle la vuelta al relieve
OP=pickle.load(open(D+'op.pkl','rb')); j['samplers'].append(dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=33071)); IM={}
def imagen(b): i_b=(vista(np.frombuffer(b,'u1'),0)); j['bufferViews'][i_b].pop('target'); j['images'].append(dict(bufferView=i_b,mimeType='image/jpeg')); j['textures'].append(dict(source=len(j['images'])-1,sampler=len(j['samplers'])-1)); return dict(index=len(j['textures'])-1)
IM={k:imagen(v) for k,v in OP['img'].items()}
for q in j['materials']:
    if q['name'] in('faro','piloto'): vieja=q['emissiveTexture']['index']; q['pbrMetallicRoughness'].update(baseColorTexture=IM['color'],metallicRoughnessTexture=IM['mr']); q.update(emissiveTexture=IM['luz'],normalTexture=IM['normal'])
v_=j['textures'].pop(vieja)['source']; j['images'].pop(v_); baja=lambda o,n,k:o.__setitem__(k,o[k]-(o[k]>n))  # la luz de antes ya no la usa nadie
for q in j['textures']: baja(q,v_,'source')
for q in j['materials']: [baja(o,vieja,'index') for o in (*[x for k,x in q['pbrMetallicRoughness'].items() if k.endswith('Texture')],*[x for k,x in q.items() if k.endswith('Texture')])] if q['name'] not in('faro','piloto') else None
for o in {id(x):x for x in IM.values()}.values(): baja(o,vieja,'index')
j['materials'].append(dict(name='cristal',pbrMetallicRoughness=dict(baseColorFactor=[0,0,0,.05],metallicFactor=0,roughnessFactor=.03),alphaMode='BLEND'))
def doble(l): PQ=[]; n_=0; [(PQ.append((P*[s_,1,1],una(N)*[s_,1,1],U+[s_<0,0],(T if s_>0 else T[:,::-1])+n_)),n_:=n_+len(P)) for P,N,T,U in l for s_ in (1,-1)]; return [np.concatenate(x) for x in zip(*PQ)]
for malla,mat in (('faros','faro'),('pilotos','piloto')):
    q=next(x for x in j['meshes'] if x['name']==malla)['primitives']; k=next(i for i,x in enumerate(j['materials']) if x['name']==mat); q[:]=[prim(*doble([(*p['malla'],p['uv']) for p in OP['piezas'] if p['mat']==mat]),k)]
j['meshes'].append(dict(name='opticas',primitives=[prim(*(lambda r:(r[0],r[1],None,r[3]))(doble([(*p['cristal'],np.zeros((len(p['cristal'][0]),2))) for p in OP['piezas'] if p['cristal']])),len(j['materials'])-1)])); j['nodes'].append(dict(name='opticas',mesh=len(j['meshes'])-1)); next(x for x in j['nodes'] if x['name']=='caja')['children'].append(len(j['nodes'])-1)
us=sorted({j['accessors'][i]['bufferView'] for x in j['meshes'] for q in x['primitives'] for i in [*q['attributes'].values(),q['indices']]} | {i['bufferView'] for i in j.get('images',[])})
ac=sorted({i for x in j['meshes'] for q in x['primitives'] for i in [*q['attributes'].values(),q['indices']]}); nu=bytearray(); nv=[]
for i in us:
    v=dict(j['bufferViews'][i]); o=v.get('byteOffset',0); nu.extend(b'\0'*(-len(nu)%4)); v['byteOffset']=len(nu); nu.extend(datos[o:o+v['byteLength']]); nv.append(v)
mv={i:k for k,i in enumerate(us)}; ma_={i:k for k,i in enumerate(ac)}; j['bufferViews']=nv; j['accessors']=[{**j['accessors'][i],'bufferView':mv[j['accessors'][i]['bufferView']]} for i in ac]
for x in j.get('images',[]): x['bufferView']=mv[x['bufferView']]
for x in j['meshes']:
    for q in x['primitives']: q['attributes']={k:ma_[i] for k,i in q['attributes'].items()}; q['indices']=ma_[q['indices']]
datos=nu; print({x['name']:sum(j['accessors'][q['indices']]['count']//3 for q in x['primitives']) for x in j['meshes']})
while len(datos)%4: datos.append(0)
j['buffers'][0]['byteLength']=len(datos); t=json.dumps(j,separators=(',',':')).encode(); t+=b' '*(-len(t)%4); u4=lambda n:n.to_bytes(4,'little'); out=b'glTF'+u4(2)+u4(28+len(t)+len(datos))+u4(len(t))+b'JSON'+t+u4(len(datos))+b'BIN\0'+bytes(datos); (c.RAIZ/'public/datos/civic.glb').write_bytes(out); print('chapa',len(I)+len(Tn),'KB',len(out)//1024)
