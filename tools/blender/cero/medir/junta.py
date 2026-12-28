# Dibuja encima de cada foto las aristas que ha sacado sobre.py:  python junta.py prefijo foto,foto
import sys, os; from PIL import Image, ImageFilter
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../cache/orion'))
pre=sys.argv[1]; fs=sys.argv[2].split(','); caja={'lateral-rojo':(30,280,1000,640),'lateral-gris':(40,205,690,455),'delantera-34':(140,150,1640,900),'trasera-34':(40,110,1750,900),'trasera':(90,100,940,700),'frontal':(200,90,1240,950)}
if len(sys.argv)>3: caja={fs[0]:tuple(map(float,sys.argv[3].split(',')))}
for f in fs:
    p=Image.open(f'p_{f}.png'); r=Image.open(f'{pre}_{f}.png'); g=Image.new('RGB',p.size,(0,120,0)); g.paste(r.convert('RGB'),mask=r.getchannel('A')); W={'lateral-rojo':1024,'lateral-gris':726,'trasera':1024}.get(f,p.width); k=p.width/W; c=[v*k for v in caja[f]]
    q=1600/(c[2]-c[0]); T=(1600,round((c[3]-c[1])*q)); g=g.crop([int(v) for v in c]).resize(T,3); b=g.filter(ImageFilter.FIND_EDGES).convert('L').point(lambda v:255 if v>26 else 0); o=Image.blend(p.crop([int(v) for v in c]).resize(T,3),Image.new('RGB',T,(255,)*3),.15); o.paste((0,70,255) if '34' not in f and 'gris' not in f else (255,0,190),mask=b); o.save(f'{pre}_s_{f}.png')
