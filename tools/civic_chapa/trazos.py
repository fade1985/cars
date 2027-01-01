"""Las líneas del coche: juntas, aristas y bordes. Cada una se da a ojo sobre una vista y se ajusta sola al surco (-1) o a la arista (1) más cercanos del molde."""
from red import *
C=Curva
def rueda(i,a0,a1):  # borde del paso de rueda y surco del labio, medidos ángulo a ángulo
    v=V('lado'); th=np.radians(np.arange(a0,a1+.1,1.)); r=np.arange(.47,.30,-.001); z=c.EJES[i]+r*np.cos(th)[:,None]; y=c.BUJE+r*np.sin(th)[:,None]; h=v.lee(v.h,z,y,0); ed,va=[],[]
    for k in range(len(th)):
        q=h[k]; d=np.flatnonzero((q[:-4]-q[4:]>.012)|(q[4:]<-8)); d=d[d>40]; e=r[d[0]] if len(d) else np.nan; ed.append(e); g=v.lee(v.liso,z[k],y[k]); cu=np.r_[np.zeros(6),g[12:]+g[:-12]-2*g[6:-6],np.zeros(6)]; m=(r>e+.022)&(r<e+.080)&(h[k]>-8); va.append(r[np.where(m,cu,-9).argmax()] if m.any() else np.nan)
    R=[]
    for q,er in ((np.array(ed),.0012),(np.array(va),.0010)):
        ok=~np.isnan(q); x,w=th[ok],q[ok]; md=np.array([np.median(w[max(0,j-9):j+10]) for j in range(len(w))]); k=np.abs(w-md)<.004; x,w=x[k],w[k]; sp=UnivariateSpline(x,w,k=4,s=len(x)*er**2); print('  rueda',i,len(x),'desvío mm',round(float(np.abs(sp(x)-w).mean()*1e3),2)); R.append(sp(np.clip(th,x[0],x[-1])))
    return [np.stack([c.EJES[i]+q*np.cos(th),c.BUJE+q*np.sin(th)],1) for q in R]
def pon(n,vista,p): k=object.__new__(Curva); k.n,k.vista,k.p,k.err=n,vista,remuestra(np.asarray(p,float),.003),0; CURVAS[n]=k; return k
b0,s0=rueda(0,-14,194); b1,s1=rueda(1,-14,194); fu=lambda l,i:np.array([c.EJES[i],c.BUJE])+(l-[c.EJES[i],c.BUJE])*(1+.0025/np.linalg.norm(l-[c.EJES[i],c.BUJE],axis=1,keepdims=True)); pon('borde_d','lado',fu(b0,0)); pon('borde_t','lado',fu(b1,1)); pon('surco_d','lado',s0)
k=(s1[:,0]<1.128)&(s1[:,1]>.20); j=(s1[:,0]>1.122)&(s1[:,1]>.20); pon('surco_t1','lado',s1[k]); pon('surco_t2','lado',s1[j]); pz=s1[k][np.abs(s1[k][:,1]-.327).argmin()]
C('junta_d','lado',c.JUNTAS[0],-1,6); C('junta_m','lado',c.JUNTAS[1],-1,6); q=s1[np.abs(s1[:,0]-1.125).argmin()]; C('junta_t','lado',[*c.JUNTAS[2][:5],(1.1235,.86),(1.125,.78),tuple(q)],0)
C('solera','lado',[(-.800,.2475),(-.6,.2505),(.232,.269),(.5,.2765),(.80,.282),(.833,.284)],-1,6)
C('hombro_d','lado',[(-.925,.7235),(-.5,.766),(-.10,.806),(.236,.842)],1,6); C('hombro_t','lado',[(.236,.842),(.5,.878),(.8,.906),(1.0,.924),(1.11,.934)],1,6); C('hombro_u','lado',[(1.12,.934),(1.2,.938),(1.3,.940),(1.42,.942)],1,5)
C('mold_d1','lado',[(-.885,.460),(-.84,.4639),(-.7,.4752),(-.4,.4933),(0,.5118),(.218,.5226)],-1,5); C('mold_d2','lado',[(-.885,.4575),(-.84,.4586),(-.7,.4671),(-.4,.4827),(0,.5021),(.218,.5140)],1,5)
C('mold_t1','lado',[(.222,.5222),(.5,.537),(.7,.546),(.92,.5535)],-1,5); C('mold_t2','lado',[(.222,.513),(.5,.527),(.7,.5385),(.85,.548),(.92,.552)],1,4)
mb=sorted([p for p in c.MARCO if p[1]<1.05 and p!=(-1.0,.938) and p!=(-.8,1.036)]); C('marco_b','lado',mb,0)
ma=[(-1.0,.938),(-.8,1.036),(-.67,1.106),(-.5,1.187),(-.35,1.252),(-.2,1.297),(0,1.329),(.2,1.341),(.5,1.347),(.7,1.342),(.77,1.326),(.85,1.260),(.9,1.215),(1.0,1.122),(1.037,1.056)]; C('marco_a','lado',ma,0)
junta('cerco_d','junta_d','solera'); pon('pie_d','lado',[(-.822,.262),(-.820,.19)]); pon('pie_t','lado',[(pz[0]-.02,.327),(.97,.327)]); pon('bajo','lado',[(-1.0,.212),(1.0,.214)])
C('capo_j','arriba',[(.521,-1.928),*c.CAPO[1:]],-1,6)
C('canal_e','arriba',[(.684,-1.19),(.684,-1.10),*c.MONTANTE[::-1],(.52,.1),(.50,.3),(.478,.5),(.46,.75),(.447,1.0),(.441,1.13)],-1,8,.001)
C('canal_i','arriba',[(.53,-.235),(.49,.1),(.455,.5),(.435,.75),(.42,1.0),(.415,1.12)],-1,9,.001)
C('luneta_e','hombro',[(1.14,.66),(1.16,.62),(1.205,.545),(1.31,.465),(1.43,.385),(1.555,.317),(1.66,.275),(1.765,.226)],-1,7,.0008)
C('junta_f','hombro',[(-1.560,-.088),(-1.511,-.103),(-1.467,-.138)],-1,6)
C('ceja','hombro',[(-1.505,-.098),(-1.442,-.073),(-1.394,-.066),(-1.298,-.062),(-1.202,-.067),(-1.106,-.076),(-1.01,-.094),(-.925,-.090)],1,7)
C('costura_t','lado',[(1.665,.895),(1.635,.835),(1.602,.78),(1.575,.72),(1.52,.63)],0)
pon('bajo_d','lado',[(-1.0,.2145),(-.78,.2145)]); pon('junta_f2','hombro',[(-1.469,-.137),(-1.42,-.185)]); pon('tapa_f','hombro',[(-1.955,.16),(-1.95,.095),(-1.86,.03),(-1.70,-.055),(-1.59,-.105),(-1.575,-.05)]); pon('tapa_p','lado',[(1.77,1.02),(1.72,.95),(1.66,.895)])
# techo, capó y zaga
for n in ('capo_j','canal_i'): espejo(n)
pon('capo_f','arriba',[(-.58,-1.89),(-.52,-1.93),(-.35,-1.985),(-.2,-2.012),(0,-2.032),(.2,-2.012),(.35,-1.985),(.52,-1.93),(.58,-1.89)]); pon('capo_b','arriba',[(-.72,-1.14),(-.5,-1.25),(-.32,-1.32),(0,-1.37),(.32,-1.32),(.5,-1.25),(.72,-1.14)])
pon('techo_f','arriba',[(-.56,-.262),(-.42,-.294),(-.3,-.311),(-.15,-.324),(0,-.328),(.15,-.324),(.3,-.311),(.42,-.294),(.56,-.262)]); pon('techo_t','arriba',[(-.46,1.14),(-.40,1.168),(-.3,1.186),(-.2,1.2),(0,1.215),(.2,1.2),(.3,1.186),(.40,1.168),(.46,1.14)])
pon('canal_p','arriba',[(.500,-.262),(.545,-.272),(.542,-.40),(.592,-.70),(.628,-.94),(.650,-1.12)]); pon('canal_f','arriba',[(.63,-1.095),(.70,-1.10)]); pon('canal_t','arriba',[(.40,1.118),(.46,1.118)])
C('pj','atras',[*c.PORTON[:-1],(.001,.5265)],-1,6); espejo('pj')
C('cresta_h','atras',[(.001,.631),(.3,.631),(.597,.632)],1,6); C('valle_z','atras',[(.327,.701),(.45,.722),(.55,.757),(.643,.792)],-1,8); C('hueco_l','atras',[(.404,.866),(.365,.785),(.327,.703)],1,6); C('hueco_v','atras',[(.352,.852),(.34,.78),(.327,.703)],-1,5)
for n in ('cresta_h','valle_z','hueco_l','hueco_v'): espejo(n)
pon('pil_c','atras',[(-.72,.94),(.72,.94)]); pon('lun_c','atras',[(-.72,1.14),(-.655,1.115),(-.56,1.083),(-.42,1.06),(0,1.05),(.42,1.06),(.56,1.083),(.655,1.115),(.72,1.14)])
al=[(.616,-.200),(.620,-.215),(.625,-.245),(.6285,-.280),(.626,-.302),(.604,-.337),(.568,-.374),(.533,-.420),(.5,-.462),(.35,-.522),(.3,-.535),(.2,-.546),(0,-.553)]; al=c.curvo(al,False); al=np.array(al)*[.994,1]+[0,.005]; al=np.vstack([al,(al*[-1,1])[::-1]]); pon('al_f','aleron',al); C('al_r','aleron',[(.606,-.235),(.598,-.29),(.5,-.42),(.3,-.495),(.2,-.508),(.001,-.514)],1,8,.001); espejo('al_r')
_c=[(.66,-.200),(.60,-.211),(.583,-.232),(.55,-.268),(.5,-.320),(.45,-.350),(.38,-.375),(.2,-.41)]; pon('al_c','aleron',[(-x,y) for x,y in _c]+[(0,-.42)]+_c[::-1])
# parachoques de atrás (vista a 45 grados)
pon('eje_t','atras',[(0,.20),(0,.56)]); C('pj_z','zaga',[(-1.76,.5265),(-1.5,.531),(-1.25,.534),(-1.1,.5385),(-1.055,.541),(-1.03,.552),(-1.015,.58),(-1.0,.625),(-.98,.645),(-.925,.69),(-.875,.75),(-.84,.82),(-.815,.878)],-1,7)
C('cresta_z','zaga',[(-1.0,.632),(-.9,.632),(-.752,.633)],1,6); C('arista_e','zaga',[(-.748,.633),(-.69,.725),(-.628,.825)],1,6); C('arista_b','zaga',[(-.746,.630),(-.725,.60),(-.715,.55),(-.712,.475)],1,6); C('valle_zz','zaga',[(-.86,.776),(-.75,.806),(-.68,.825),(-.62,.832)],-1,6)
C('repisa1','zaga',[(-.965,.476),(-.85,.480),(-.75,.474),(-.715,.467)],-1,6); C('repisa2','zaga',[(-.965,.466),(-.85,.467),(-.75,.465),(-.715,.462)],1,4)
C('bisel1','zaga',[(-1.60,.476),(-1.4,.476),(-1.15,.473),(-1.03,.462),(-.97,.443),(-.93,.413)],-1,6); C('bisel2','zaga',[(-1.60,.45),(-1.4,.45),(-1.15,.447),(-1.03,.436),(-.985,.418)],1,6); C('repisa_b','zaga',[(-.86,.318),(-.82,.311),(-.78,.307),(-.735,.303)],-1,6)
pon('bajo_t','lado',[(1.66,.2125),(2.0,.2125)]); pon('bajo_tz','zaga',[(-1.5,.2125),(-.1,.2125)])
def sigue(n,b=(),a=()): k=CURVAS[n]; k.p=remuestra(np.vstack([*[np.array([q]) for q in b],k.p,*[np.array([q]) for q in a]]),.003)
q=CURVAS['bisel1'].p; q=q[np.abs(q[:,0]+1.03).argmin()]; sigue('repisa1',b=[q]); sigue('valle_zz',a=[(-.57,.832),(-.53,.825)]); sigue('bisel1',a=[(-.918,.398),(-.913,.35)]); sigue('repisa_b',b=[(-.90,.332)]); pon('arista_c','zaga',[(-.713,.475),(-.738,.40),(-.752,.33),(-.765,.19)])
# parachoques de delante
pon('eje_f','atras',[(0,0),(0,0)]); pon('eje_d','morro',[(-1.45,.15),(-1.45,.75)])
C('parpado','hombro',[(-1.896,-.022),(-1.804,-.088),(-1.727,-.126),(-1.65,-.14),(-1.58,-.126),(-1.511,-.098)],1,6)
C('bigote','morro',[(-1.6,.505),(-1.28,.507),(-1.1,.514),(-1.0,.522),(-.85,.535),(-.7,.546)],1,6); k=CURVAS['parpado'].en('morro'); k=k[np.argsort(k[:,0])]; print('parpado',k[::20].round(3).tolist())
pon('parpado_m','morro',np.vstack([[(-1.25,.548),(-1.1,.567)],k[k[:,0]>-1.0]]))
C('repisa_d1','morro',[(-.965,.418),(-.85,.428),(-.75,.432),(-.605,.434)],-1,6); C('repisa_d2','morro',[(-.965,.410),(-.85,.414),(-.75,.417),(-.605,.419)],1,7,.001)
C('boca_d','morro',[(-1.27,.403),(-1.17,.402),(-1.1,.392),(-1.03,.365),(-.97,.322),(-.92,.277),(-.885,.256),(-.85,.248),(-.75,.245),(-.63,.244)],-1,6)
Z=lambda k,s=0.:(lambda P,N:c.zonas(P,N)[k]-s)
sigue('repisa_d1',b=[(-1.06,.372),(-1.02,.398)],a=[(-.56,.434)])
sigue('bigote',a=[(-.55,.56)]); q=CURVAS['canal_e'].p; pon('_ce','arriba',q[q[:,1]>-1.165]); junta('cerco_a','capo_j','_ce')
def eje(n,vista,y0,y1):  # por dónde pasa el centro del coche en una vista a 45 grados
    v=V(vista); a=np.arange(-1.62,-1.30,.0005); ys=np.arange(y0,y1,.003); ex=[]
    for yy in ys: P=v.a3(a,np.full(len(a),yy),v.lee(v.liso,a,np.full(len(a),yy))); ex.append(a[np.abs(P[:,0]).argmin()])
    ex=np.array(ex); ex=np.array([np.median(ex[max(0,k-4):k+5]) for k in range(len(ex))]); print(n,ex[::8].round(3).tolist()); pon(n,vista,np.stack([gaussian_filter1d(ex,1),ys],1))
eje('eje_t','zaga',.20,.60); eje('eje_d','morro',.17,.68)
pon('lun_i','hombro',[(1.10,.70),(1.19,.68),(1.225,.60),(1.33,.51),(1.425,.435),(1.46,.408),(1.50,.398),(1.55,.380),(1.585,.376),(1.63,.352),(1.63,.25)])
_z=CURVAS['pj_z'].en('atras'); _a=CURVAS['pj'].en('atras'); _z=_z[(_z[:,0]>.50)&(_z[:,1]<.845)][::-1]; _up=_a[_a[:,1]>.905]; _ce=_a[(_a[:,0]<.46)&(_a[:,1]<.6)]; _up=_up[np.argsort(-_up[:,1])]; _ce=_ce[np.argsort(-_ce[:,0])]  # junta del portón: la misma línea para sus dos lados
_j=np.vstack([_up,_z,_ce]); _j=remuestra(_j,.004); _j=np.stack([gaussian_filter1d(_j[:,k],2,mode='nearest') for k in (0,1)],1); _j[-1]=(.001,.5285); pon('pj','atras',_j); espejo('pj')
sigue('mold_t1',a=[(.96,.5553),(1.01,.5575)]); sigue('mold_t2',a=[(.96,.5535),(1.01,.5565)])
