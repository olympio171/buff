"""Prepare une peinture pour l'animation (assets/vie.js).
blender -b --factory-startup -P vie.py -- SCENE.py SORTIE LARGEUR HAUTEUR ECHANTILLONS [cadrage]
Ecrit SORTIE-fond.png (le ciel sans le personnage, a passer dans paint.py),
      SORTIE-carte.webp (en gris : en haut la silhouette ; en bas a gauche la souplesse des ailes, a droite celle des tissus et cheveux),
      SORTIE.json (position des yeux, de l'aureole, de l'astre... en fractions de l'image)."""
import sys,os,json,runpy; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
import bpy,numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=sys.argv[sys.argv.index("--")+1:]; SCENE,OUT,W,HT,SP=a[0],a[1],int(a[2]),int(a[3]),a[4]; CAD=a[5:6]
import lib,etre
from lib import nt
PORT=HT>W; NOM=os.path.basename(SCENE)[:-3]

# on note chaque oeil au moment ou la scene le fabrique
YEUX=[]; _eye=etre.eye
def eye(c,n,w,mats,g,roll=0.,open=.30,look=(0,0),iv=None,flow=(0,0,-1)):
    import math
    u=etre.unit; n_=u(n);up=np.array([0,0,1.])-n_*n_[2];up=u(up);x=np.cross(up,n_);cr,sr=math.cos(roll),math.sin(roll);x,up=x*cr+up*sr,up*cr-x*sr
    YEUX.append((np.asarray(c,float),x,up,w,open)); return _eye(c,n,w,mats,g,roll=roll,open=open,look=look,iv=iv,flow=flow)
etre.eye=eye

CIEL={"sky","back","front"}
AILES=("up","mid","lo","croix","R","L","plumes_oeil","paupiere","cil","oeil"); TISSUS=("skirt","rib","traine","traine2","voile","trainep"); LIBRES=("loose","duvet","eclats")
base=lambda n:n.split(".")[0]
def scene_points():
    if NOM=="seraphin": return dict(corps=(0,0,1.40),taille=(0,0,1.0),tete=(0,-.05,1.9),halo=(0,.12,1.95),coeur=(0,-.50,1.385)),dict(halo=.40,coeur=.06)
    if NOM=="dechu":
        C=0 if PORT else 1.15; p=bpy.data.objects["piv"].matrix_world
        return dict(corps=(C,0,1.15),taille=tuple(p@Vector((0,0,-.15))),tete=tuple(p@Vector((-.02,0,.56))),astre=(C*.5,14,5.4)),dict(astre=1.0)
    C=0 if PORT else -1.55
    return dict(corps=(C,0,1.35),taille=(C,0,1.0),tete=(C-.012,-.03,1.75),astre=(C*2.33,14,4.96),fruit=(C-.735,-.42,1.462),oeil=(C+.029-.012,-.10,1.706)),dict(astre=1.5,fruit=.045,oeil=.013)

def carte_mat(o,pts):
    """emission (1, ailes, tissus) selon l'objet et sa distance a son attache ; garde le bord effiloche des plumes"""
    src=o.data.materials[0]; nm=base(o.name); m=src.copy(); t=m.node_tree;N=t.nodes;K=t.links
    e=N.new("ShaderNodeEmission")
    def dist(c,r,top=1.):
        g=N.new("ShaderNodeNewGeometry");s=N.new("ShaderNodeVectorMath");s.operation="SUBTRACT";s.inputs[1].default_value=c;K.new(g.outputs["Position"],s.inputs[0])
        q=N.new("ShaderNodeVectorMath");q.operation="MULTIPLY";q.inputs[1].default_value=(1/r,0,1/r);K.new(s.outputs[0],q.inputs[0]);l=N.new("ShaderNodeVectorMath");l.operation="LENGTH";K.new(q.outputs[0],l.inputs[0])
        k=N.new("ShaderNodeMath");k.operation="MULTIPLY";k.use_clamp=True;k.inputs[1].default_value=top;K.new(l.outputs["Value"],k.inputs[0]);return k.outputs[0]
    c=N.new("ShaderNodeCombineColor");c.inputs[0].default_value=1;c.inputs[1].default_value=0;c.inputs[2].default_value=0
    if nm in AILES: K.new(dist(pts["corps"],2.2),c.inputs[1])
    elif nm in TISSUS: K.new(dist(pts["taille"],2.2),c.inputs[2])
    elif nm=="cheveux": K.new(dist(pts["tete"],.6,.45),c.inputs[2])
    elif nm in LIBRES: c.inputs[2].default_value=.30
    K.new(c.outputs[0],e.inputs[0])
    out=[n for n in N if n.type=="OUTPUT_MATERIAL"][0]; cur=out.inputs[0].links[0].from_node if out.inputs[0].links else None
    if cur and cur.type=="MIX_SHADER" and cur.inputs[2].links and cur.inputs[2].links[0].from_node.type=="BSDF_TRANSPARENT" and cur.inputs[0].links: K.new(e.outputs[0],cur.inputs[1])
    else: K.new(e.outputs[0],out.inputs[0])
    return m

def blur(m,r):
    for ax in(0,1):
        for _ in range(3):
            c=np.cumsum(np.concatenate([np.repeat(m.take([0],ax),r+1,ax),m,np.repeat(m.take([-1],ax),r,ax)],ax),ax);L=m.shape[ax]
            m=(c.take(range(2*r+1,2*r+1+L),ax)-c.take(range(0,L),ax))/(2*r+1)
    return m
def etale(v,w):
    """prolonge v en douceur la ou le poids w est nul"""
    h=v.shape[0]; r=v*0;k=w*0
    num,den=v*w,w.copy(); out=None; acc=np.zeros_like(v); tot=np.zeros_like(v)
    for rad in (2,6,16,40,100):
        rad=max(1,int(rad*h/540)); n=blur(num,rad);d=blur(den,rad);q=np.clip(d*6,0,1);acc+=(1-tot)*q*n/np.maximum(d,1e-5);tot+=(1-tot)*q
    return np.clip(acc/np.maximum(tot,1e-3),0,1)

def sortie(path):
    s=bpy.context.scene; bpy.context.view_layer.update(); cam=s.camera
    proj=lambda p:(lambda q:(round(q.x,5),round(1-q.y,5)))(world_to_camera_view(s,cam,Vector(p)))
    pts,rays=scene_points(); R_=np.array(cam.matrix_world.to_3x3()); droite=Vector(R_[:,0])
    J=dict(w=W,h=HT,points={k:proj(v) for k,v in pts.items()},rayons={k:round(abs(proj(Vector(pts[k])+droite*r)[0]-proj(pts[k])[0]),5) for k,r in rays.items()},yeux=[])
    for c,x,up,w,op in YEUX:
        p=proj(c);qx=proj(c+x*w*.5);qu=proj(c+up*w*.5)
        if -.1<p[0]<1.1 and -.1<p[1]<1.1: J["yeux"].append([*p,round(qx[0]-p[0],5),round(qx[1]-p[1],5),round(qu[0]-p[0],5),round(qu[1]-p[1],5),op])
    json.dump(J,open(OUT+".json","w"))
    ciel=[o for o in bpy.data.objects if o.type=="MESH" and o.data.materials and base(o.data.materials[0].name) in CIEL]; fig=[o for o in bpy.data.objects if o.type=="MESH" and o not in ciel]
    print("CIEL",[o.name for o in ciel]); print("FIGURE",sorted({base(o.name) for o in fig}))
    # 1. le ciel seul
    for o in fig: o.hide_render=True
    lib.render(OUT+"-fond.png") if False else _render(OUT+"-fond.png")
    # 2. la carte
    for o in fig: o.hide_render=False; o.data.materials[0]=carte_mat(o,pts)
    for o in bpy.data.objects:
        if o.type=="LIGHT": o.hide_render=True
    for o in ciel:
        m=o.data.materials[0]
        if base(m.name)=="sky": o.hide_render=True
        else:
            for n in m.node_tree.nodes:
                if n.type=="PRINCIPLED_VOLUME": n.inputs["Color"].default_value=(0,0,0,1)
    lib.world((0,0,0),0); s.view_settings.view_transform="Raw"; s.view_settings.look="None"; s.cycles.samples=64; s.render.resolution_percentage=50
    tmp=OUT+"-carte.png"; _render(tmp)
    im=bpy.data.images.load(tmp); w,h=im.size; p=np.empty(w*h*4,np.float32); im.pixels.foreach_get(p); p=p.reshape(h,w,4)
    al=np.clip(p[...,0],0,1); pw=np.clip((al-.25)*4,0,1); ga=etale(np.clip(p[...,1]/np.maximum(al,.05),0,1),pw); bb=etale(np.clip(p[...,2]/np.maximum(al,.05),0,1),pw)
    hw,hh=w//2,h//2; half=lambda m:m[:hh*2,:hw*2].reshape(hh,2,hw,2).mean((1,3))
    at=np.zeros((h+hh,w),np.float32); at[hh:]=al; at[:hh,:hw]=half(ga); at[:hh,hw:hw*2]=half(bb)      # pixels de bas en haut
    z=np.ones((h+hh,w,4),np.float32); z[...,:3]=at[...,None]
    o=bpy.data.images.new("o",w,h+hh); o.pixels.foreach_set(z.ravel()); s.view_settings.view_transform="Standard"; s.render.resolution_percentage=100
    s.render.image_settings.file_format="WEBP"; s.render.image_settings.quality=88; s.render.image_settings.color_mode="RGB"; o.save_render(OUT+"-carte.webp",scene=s); os.remove(tmp)
    print("OK",OUT,os.path.getsize(OUT+"-carte.webp")//1024,"Ko",J)

_render=lib.render
for m in list(sys.modules.values()):
    if getattr(m,"render",None) is _render: m.render=sortie
sys.argv=[sys.argv[0],"--",str(W),str(HT),SP,OUT+".png",*CAD]
runpy.run_path(os.path.join(H,os.path.basename(SCENE)),run_name="__main__")
