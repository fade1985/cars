"""Las líneas de trazos.py, guardadas mientras no cambien, y cómo se pide un panel."""
from red import *
import pickle,hashlib,os
_h=hashlib.md5(open(Path(__file__).with_name('trazos.py'),'rb').read()).hexdigest()
if os.path.exists(D+'cur.pkl') and (_d:=pickle.load(open(D+'cur.pkl','rb')))[0]==_h: CURVAS.update({k:(lambda o:(o.__dict__.update(v),o)[1])(object.__new__(Curva)) for k,v in _d[1].items()})
else:
    import trazos; pickle.dump((_h,{k:v.__dict__ for k,v in CURVAS.items()}),open(D+'cur.pkl','wb'))
Z=lambda k,s=0.:(lambda P,N:c.zonas(P,N)[k]-s)
pon=lambda n,vista,p:(lambda k:(k.__dict__.update(n=n,vista=vista,p=remuestra(np.asarray(p,float),.003),err=0),CURVAS.__setitem__(n,k)))(object.__new__(Curva))
def haz(*a,**k):
    guarda(Panel(*a,**k))
