# blender -b X.blend -P sobre.py -- COLECCION prefijo foto,foto   (siluetas y cortes vistos desde las cámaras nuevas)
import bpy, sys, os, json
from mathutils import Matrix
D=os.path.dirname(os.path.abspath(__file__)); S=os.path.join(D,'../../../cache/orion'); col,pre,fs=sys.argv[sys.argv.index('--')+1:][:3]; e=bpy.context.scene; cam=json.load(open(D+'/cam.json'))
for c in bpy.data.collections:
    for o in c.objects:
        if o.type=='MESH': o.hide_render=c.name!=col
e.render.engine='BLENDER_WORKBENCH'; s=e.display.shading; s.light='STUDIO'; s.color_type='MATERIAL'; s.show_cavity=True; s.show_object_outline=False; e.render.film_transparent=True; e.render.image_settings.file_format='PNG'; e.render.image_settings.color_mode='RGBA'; e.view_settings.view_transform='Standard'
for f in fs.split(','):
    k=cam[f]; c=bpy.data.cameras.new(f); o=bpy.data.objects.new(f,c); e.collection.objects.link(o); R=Matrix(k['R']).transposed().to_4x4(); R.translation=k['sitio']; o.matrix_world=R
    c.sensor_fit='HORIZONTAL'; c.sensor_width=36; c.lens=36*k['focal']; c.shift_x=-k['centro'][0]; c.shift_y=k['centro'][1]; c.clip_start=.05; e.render.resolution_x=k['ancho']; e.render.resolution_y=k['alto']; e.render.resolution_percentage=100; e.camera=o; e.render.filepath=f'{S}/{pre}_{f}.png'; bpy.ops.render.render(write_still=True)
