from curvas import *
import pickle
e_=lambda l:[x for n in l for x in (n,n+'_')]
Am=contorno('arriba',Z('marco'),clave='marco'); Af=contorno('arriba',Z('faro'),clave='faro'); Tm,Tp=[contorno('atras',Z(k),clave=k) for k in ('marco','piloto')]; Lm=contorno('aleron',Z('marco'),clave='marco')
ant=[(.03*np.cos(t),1.155+.055*np.sin(t)) for t in np.linspace(0,2*np.pi,20)]
haz('capo','arriba',(0,-1.6),[*e_(['capo_j']),'capo_f','capo_b'],resta=[*Am,*Af],nudo=.2,lam=2e-5,simetrico=True,paso=.045)
haz('techo','arriba',(0,.4),[*e_(['canal_i']),'techo_f','techo_t'],resta=Am,nudo=.16,simetrico=True,quita=[ant],paso=.055)
haz('canal','arriba',(.50,.15),['canal_e','canal_i','canal_p','canal_f','canal_t'],resta=Am,paso=.05,nudo=.10)
mat_=Polygon([(-.273,.705),(.273,.705),(.273,.836),(-.273,.836)])
haz('porton','atras',(0,.60),[*e_(['pj']),'pil_c'],e_(['cresta_h','valle_z','hueco_l','hueco_v']),resta=[*Tp,*Tm,mat_],simetrico=True)
haz('porton_a','atras',(0,1.01),[*e_(['pj']),'pil_c','lun_c'],resta=[*Tp,*Tm],simetrico=True,nudo=.05,ligado=['pj','pj_'])  # por los lados va muy de canto: la junta la deja solo el costado
haz('aleron','aleron',(0,-.47),['al_f','al_c'],e_(['al_r']),resta=Lm,simetrico=True,nudo=.05,tol=.0008)
pickle.dump(PIEZAS,open(D+'pz2.pkl','wb'))
