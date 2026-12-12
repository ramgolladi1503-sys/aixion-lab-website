"""blender -b -t 2 -P mark.py (from living/)"""
import bpy, json, math
from pathlib import Path
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.frame_end=144
scene.render.fps=24
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=800
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.35,.31,.28)
rig=bpy.data.objects.new('Aixion',None)
scene.collection.objects.link(rig)
def finish(o,name,c,m):
 o.name=name
 o.parent=rig
 mat=bpy.data.materials.new(name)
 mat.diffuse_color=(*c,1)
 mat.metallic=m
 mat.roughness=.24
 o.data.materials.append(mat)
def leg(name,path):
 points=[(x,y,z) for y in [.18,-.18] for x,z in path]
 faces=[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata(points,[],faces)
 mesh.update()
 o=bpy.data.objects.new(name,mesh)
 scene.collection.objects.link(o)
 finish(o,name,(.039,.037,.034),.68)
 bevel=o.modifiers.new('Machined edge','BEVEL')
 bevel.width=.055
 bevel.segments=4
 for p in mesh.polygons:p.use_smooth=True
 o.modifiers.new('Polished faces','WEIGHTED_NORMAL')
 return o
legs=[leg('Left',[(-1,-.78),(-.53,-.78),(.23,.87),(-.23,.87)]),leg('Right',[(.54,-.78),(1,-.78),(.312,.73),(.083,.225)])]
bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=.244)
bead=bpy.context.object
finish(bead,'Signal',(1,.108,.001),.24)
bpy.ops.object.shade_smooth()
for i in range(0,145,6):
 t=i*math.tau/144
 rig.rotation_euler=(.12+.09*math.sin(t),0,-.24+.34*math.sin(t))
 rig.keyframe_insert(data_path='rotation_euler',frame=i+1)
 bead.location=(.075*math.sin(t),-.14,-.43+.11*math.cos(t))
 bead.keyframe_insert(data_path='location',frame=i+1)
def aim(o):
 o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for x,y,z,p in [(-4,-3,5,520),(3,-2,1,180),(2,3,4,700)]:
 bpy.ops.object.light_add(type='AREA',location=(x,y,z))
 o=bpy.context.object
 o.data.energy=p
 o.data.size=3
 aim(o)
bpy.ops.object.camera_add(location=(0,-6,0))
scene.camera=bpy.context.object
aim(scene.camera)
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=2.32
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/'Aixion.blend'))
out=[]
for o in legs:
 mesh=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
 mesh.calc_loop_triangles()
 data=[[],[]]
 for tri in mesh.loop_triangles:
  for l in tri.loops:
   for a,v in zip(data,[mesh.vertices[mesh.loops[l].vertex_index].co,mesh.corner_normals[l].vector]):
    a.extend([round(s,5) for s in (v.x,v.z,-v.y)])
 out.append(data)
Path('mark.json').write_text(json.dumps(out,separators=(',',':')))
