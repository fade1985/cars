"""Descarga de Overture Maps (OSM) una zona a tools/cache/<zona>/ov/.

Uso: python3 tools/extraer_overture.py [lago|lomba]
"""
import requests,re,io,json,os,sys
ZONA=sys.argv[1] if len(sys.argv)>1 else 'lago'
CAJAS=dict(lago=(-6.80,42.08,-6.64,42.16),lomba=(-6.72,42.03,-6.60,42.115))
SALIDA=os.path.join(os.path.dirname(os.path.abspath(__file__)),'cache',ZONA,'ov'); os.makedirs(SALIDA,exist_ok=True)
import pyarrow.parquet as pq, pyarrow.compute as pc, pyarrow as pa
from concurrent.futures import ThreadPoolExecutor
from shapely import wkb; from shapely.geometry import mapping
B="https://overturemaps-us-west-2.s3.amazonaws.com/"; W,S,E,N=CAJAS[ZONA]
s=requests.Session(); s.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=40,max_retries=4))
class F(io.RawIOBase):
    def __init__(f,k,n): f.u=B+k;f.n=n;f.p=0;f.c={}
    def readable(f):return True
    def seekable(f):return True
    def tell(f):return f.p
    def size(f):return f.n
    def seek(f,o,w=0): f.p=[0,f.p,f.n][w]+o; return f.p
    def read(f,n=-1):
        if n<0:n=f.n-f.p
        if n==0:return b''
        r=s.get(f.u,headers={'Range':f'bytes={f.p}-{f.p+n-1}'},timeout=90);r.raise_for_status();f.p+=len(r.content);return r.content
    def readinto(f,b): d=f.read(len(b)); b[:len(d)]=d; return len(d)
def do(t):
    x=s.get(B+f"?list-type=2&prefix=release/2026-12-16.0/theme={t.split('/')[0]}/type={t.split('/')[1]}/").text
    ks=[(a,int(b)) for a,b in re.findall(r'<Key>(.*?)</Key>.*?<Size>(\d+)</Size>',x)]
    def one(k):
        f=pq.ParquetFile(F(*k)); m=f.metadata; out=[]
        idx={m.row_group(0).column(i).path_in_schema:i for i in range(m.num_columns)}
        for g in range(m.num_row_groups):
            r=m.row_group(g); st=lambda c:r.column(idx['bbox.'+c]).statistics
            if st('xmin').min>E or st('xmax').max<W or st('ymin').min>N or st('ymax').max<S: continue
            tb=f.read_row_group(g); b=pc.struct_field; q=tb['bbox']
            mk=pc.and_(pc.and_(pc.less(b(q,'xmin'),E),pc.greater(b(q,'xmax'),W)),pc.and_(pc.less(b(q,'ymin'),N),pc.greater(b(q,'ymax'),S)))
            out+=tb.filter(mk).to_pylist()
        return out
    rows=[r for l in ThreadPoolExecutor(12).map(one,ks) for r in l]
    fs=[]
    for r in rows:
        g=mapping(wkb.loads(r.pop('geometry'))); r.pop('bbox'); fs.append(dict(type='Feature',geometry=g,properties=r))
    json.dump(dict(type='FeatureCollection',features=fs),open(os.path.join(SALIDA,t.replace('/','_')+'.json'),'w'),default=str)
    print(t,len(ks),len(fs),flush=True)
for t in ('transportation/segment','base/water','buildings/building'): do(t)
