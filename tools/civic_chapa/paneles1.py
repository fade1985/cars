from curvas import *
import pickle
tir=[(.0345+.155*np.cos(t),.820+.016*np.cos(t)+.062*np.sin(t)) for t in np.linspace(0,2*np.pi,30)]; esp=[(-.86,.852),(-.55,.874),(-.55,1.0),(-.95,.95)]
hs=CURVAS['hombro_d'].p; z0=.0345; y0=np.interp(z0,hs[:,0],hs[:,1])
haz('puerta_d','lado',(-.4,.65),['cerco_d','junta_m','marco_b'],['hombro_d','mold_d1','mold_d2'],quita=[tir,esp],hoyo=Hoyo((z0,y0),np.arctan(.0855),.138,.046,.026))
haz('puerta_t','lado',(.6,.65),['junta_m','solera','marco_b','marco_a','junta_t','surco_t1'],['hombro_t','mold_t1','mold_t2'])
haz('bajos','lado',(.1,.245),['solera','pie_d','bajo','surco_t1','pie_t','borde_t'],[],paso=.05,nudo=.12)
Hm,Hf,Hp=[contorno('hombro',Z(k),clave=k) for k in ('marco','faro','piloto')]
pon('corte_p','hombro',[(.86,-.377),(.94,-.377)]); pon('pie_a','lado',[(.86,.346),(.97,.346)])  # el pie sube un poco por detrás del costado: así no queda corte
haz('costado','hombro',(-1.5,.05),['cerco_a','luneta_e','tapa_p','costura_t','borde_t','corte_p','surco_t1','junta_t','marco_b','cerco_d','pie_d','bajo_d','borde_d','junta_f','junta_f2','tapa_f'],['ceja','hombro_u','surco_d','surco_t2','surco_t1'],resta=[*Hm,*Hf,*Hp],ligado=['corte_p'],fin={'junta_t':.022},muestras=70000,nudo=.07,lam=8e-5,quita=[[(-1.12,.025),(-.88,.025),(-.88,.125),(-1.12,.125)],[(1.455,.16),(1.50,.16),(1.50,.27),(1.57,.315),(1.55,.335),(1.455,.27)]])
haz('tira_l','hombro',(1.28,.515),['luneta_e','lun_i'],[],resta=[*Hm,shapely.box(1.500,0,2,1)],nudo=.08,paso=.05)
haz('pie','lado',(.905,.27),['surco_t1','pie_a','borde_t','bajo'],[],paso=.05,nudo=.10,baja=.0004)
pickle.dump(PIEZAS,open(D+'pz1.pkl','wb'))
