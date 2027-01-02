from curvas import *
import pickle
Zp,=[contorno('zaga',Z(k),clave=k) for k in ('piloto',)]; Zf=contorno('zaga',lambda P,N:np.where((P[:,2]>1.72)&(N[:,2]>-.4),c.al_borde(P[:,0],P[:,1],c.FALDON),-1),clave='faldon')
haz('trasero','zaga',(-.9,.56),['costura_t','pj_z','eje_t','borde_t','bajo_tz',[(-.84,.90),(-.45,.90)]],['cresta_z','arista_e','arista_b','arista_c','valle_zz','repisa1','repisa2','bisel1','bisel2','surco_t2'],resta=[*Zp,*Zf],quita=[[(-.893+.022*np.cos(t),.51+.022*np.sin(t)) for t in np.arange(0,6.3,.5)],[(-.90,.366),(-.85,.339),(-.80,.313),(-.74,.284),(-.69,.264),(-.645,.231),(-.63,.205),(-.90,.19)]],medio='eje_t',ligado=['eje_t'],muestras=40000)
F_=lambda P,N:np.where((P[:,2]<-1.6)&(N[:,2]<.3),c.al_borde(P[:,0],P[:,1],c.PARRILLA),-1); Mf,Mp,Mn=contorno('morro',Z('faro'),clave='faro'),contorno('morro',F_,clave='parrilla'),contorno('morro',lambda P,N:np.where((P[:,2]<-1.6)&(N[:,2]<.3),c.al_borde(np.abs(P[:,0]),P[:,1],c.ANTINIEBLA),-1),clave='anti')
rec=[(-1.69,.395),(-1.265,.395),(-1.265,.515),(-1.69,.515)]
v=V('morro'); g=v.h; X0,X1,Y0,Y1=[int(q) for q in (*(v.px(np.array([-1.69,-1.265]),0)[0]),*(v.px(0,np.array([.397,.515]))[1]))]; X0=max(X0,0); pol=Polygon(rec)
yy,xx=np.mgrid[Y0-0:Y1+50:4,X0:X1+90:4]; hh=g[yy,xx]; k=(hh>-8)&~((xx<X1)&(yy<Y1)); S_=Sup(v.caja[0]+xx[k]*.001,v.caja[2]+yy[k]*.001,hh[k],paso=.2,lam=1e-4,caja=(v.caja[0]+X0*.001-.01,v.caja[0]+(X1+90)*.001,v.caja[2]+Y0*.001-.01,v.caja[2]+(Y1+50)*.001)); yy,xx=np.mgrid[Y0:Y1,X0:X1]; g[Y0:Y1,X0:X1]=S_(v.caja[0]+xx*.001,v.caja[2]+yy*.001)
haz('delantero','morro',(-1.0,.55),['eje_d','boca_d','borde_d','junta_f','junta_f2','tapa_f',[(-1.60,y_b:=CURVAS['boca_d'].p[0,1]),(-1.30,y_b),(-1.28,.43)],[(-1.6,.61),(-1.05,.64),(-1.0,.72)]],['repisa_d1','repisa_d2','surco_d'],resta=[*Mf,*Mp,*Mn],nudo=.045,lam=5e-6,tol=.0008,ligado=['eje_d'],medio='eje_d',muestras=40000)
haz('labio','morro',(-.8,.225),['eje_d','boca_d','borde_d',[(-1.6,.2000),(-.5,.2000)],[(-1.60,.2525),(-.90,.2525)]],[],resta=[*Mp],ligado=['eje_d'],medio='eje_d',nudo=.05,lam=5e-6,tol=.0009,paso=.045)
haz('marco_p','morro',(-.965,.285),['eje_d','boca_d',[(-1.60,.2525),(-.82,.2525)],[(-1.60,.400),(-1.33,.400),(-1.30,.43)]],[],resta=[*Mp],nudo=.05,medio='eje_d',ligado=['eje_d'])
pickle.dump(PIEZAS,open(D+'pz3.pkl','wb'))
