import bpy, numpy as np, math, random
from mathutils import Vector
R=np.random.default_rng

# ---------- plumes ----------
NU,NV=20,9
T=np.linspace(0,1,NU); V=np.linspace(-1,1,NV)
def prof(t,tip=.72,p=2.2):
    a=np.clip(t/.16,0,1)**.55
    b=np.clip(1-np.clip((t-tip)/(1-tip),0,1)**p,0,1)**.6
    return a*b
def feather(L,W,bend,curl,camber,rng,asym=.0,tip=.72):
    """grille (NU,NV,3) : x=travers, y=normale (vers camera = -), z=longueur"""
    w=prof(T,tip)[:,None]*W
    v=V[None,:]
    side=np.where(v<0,1-asym,1+asym)
    x=v*w*side
    z=T[:,None]*L - np.abs(v)*w*.55*(1-T[:,None])      # barbes en arriere
    y=camber*W*(v**2)*(w/W) - .05*W*np.exp(-(v*6)**2)
    y=y+curl*L*(T[:,None]**2)
    x=x+bend*L*(T[:,None]**2)
    y=y+rng.normal(0,.03)*W*np.sin(T[:,None]*9+rng.uniform(0,6))*v
    z=np.broadcast_to(z,x.shape)
    return np.stack([x,np.broadcast_to(y,x.shape),z],-1)

class Bag:
    def __init__(s): s.v=[];s.f=[];s.uv=[];s.id=[];s.n=0
    def add(s,P,rid,layer,u=0):
        nu,nv=P.shape[:2]
        s.v.append(P.reshape(-1,3))
        i=np.arange(nu*nv).reshape(nu,nv)
        q=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)+s.n
        s.f.append(q); s.n+=nu*nv
        uu=np.stack([np.broadcast_to(np.linspace(0,1,nv)[None,:],(nu,nv)),np.broadcast_to(np.linspace(0,1,nu)[:,None],(nu,nv))],-1).reshape(-1,2)
        s.uv.append(uu); s.id.append(np.tile([rid,layer,u,1],(nu*nv,1)))
    def mesh(s,name,mat):
        v=np.concatenate(s.v);f=np.concatenate(s.f);uv=np.concatenate(s.uv);c=np.concatenate(s.id)
        return grid_mesh(name,v,f,mat,uv,c)
def grid_mesh(name,v,f,mat,uv=None,col=None):
    me=bpy.data.meshes.new(name)
    me.vertices.add(len(v)); me.vertices.foreach_set("co",v.astype(np.float32).ravel())
    me.loops.add(f.size); me.loops.foreach_set("vertex_index",f.astype(np.int32).ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set("loop_start",np.arange(0,f.size,f.shape[1],dtype=np.int32))
    me.update(calc_edges=True)
    if uv is not None:
        l=me.uv_layers.new(name="UVMap"); l.data.foreach_set("uv",uv[f.ravel()].astype(np.float32).ravel())
    if col is not None:
        a=me.color_attributes.new("fid","FLOAT_COLOR","POINT"); a.data.foreach_set("color",col.astype(np.float32).ravel())
    me.polygons.foreach_set("use_smooth",np.ones(len(f),bool))
    me.validate(); ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob)
    if mat: me.materials.append(mat)
    return ob

def crom(P,u):
    """courbe lisse passant par P, u dans [0,1]"""
    P=np.asarray(P,float); n=len(P)-1; Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]])
    s=np.clip(u,0,.99999)*n; i=int(s); t=s-i; a,b,c,d=Q[i:i+4]
    return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)

def wing(name,mat,root,side,arm,ang,length,width=.085,depth=(0,0),layers=((1,30,1),(.62,34,1),(.42,40,1),(.28,46,1),(.18,54,1)),sweep=.0,seed=1,drop=0.0,ruffle=1.0,yaw=0):
    """arm: points (x,z) du bord d'attaque ; ang(u): angle plume depuis le bas vers l'exterieur ; length(u)."""
    g=R(seed); B=Bag(); cy,sy=math.cos(yaw),math.sin(yaw)
    def place(Pl,x0,y0,z0,th,tilt,roll):
        # plume locale -> plan de l'aile
        x,y,z=Pl[...,0],Pl[...,1],Pl[...,2]
        cr,sr=math.cos(roll),math.sin(roll); x,y=x*cr-y*sr,x*sr+y*cr
        ct,st=math.cos(tilt),math.sin(tilt); y,z=y*ct-z*st, y*st+z*ct
        # z local -> direction (sin th, -cos th)
        X=x0+z*math.sin(th)+x*math.cos(th); Z=z0-z*math.cos(th)+x*math.sin(th); Y=y0+y
        Xr=X*cy-Y*sy; Yr=X*sy+Y*cy
        return np.stack([root[0]+side*Xr,root[1]+Yr,root[2]+Z],-1)
    for j,(lf,n,_) in enumerate(layers):
        for i in range(n):
            u=(i+.5+g.uniform(-.2,.2))/n
            if drop and j<3 and g.random()<drop: continue
            p=crom(arm,u); th=math.radians(ang(u))+g.normal(0,.022*ruffle)+ (.06*j)
            L=length(u)*lf*g.uniform(.93,1.05); W=width*(1.0 if j==0 else 1.0-.07*j)*(.85+.3*math.sin(u*3.1))*(1 if j<3 else .86)
            back=depth[0]+depth[1]*u+sweep*u*u
            tilt=-.02-.035*j+g.normal(0,.02*ruffle)
            F=feather(L,W,bend=-.10*(.4+u)*g.uniform(.6,1.3),curl=-.05*(1 if j<2 else 1.6),camber=.28,rng=g,asym=.28*u,tip=.78 if j==0 else .62)
            y0=back-.018*j-.0016*(i%2)-.0004*i
            B.add(place(F,p[0],y0,p[1]+ .012*j,th,tilt,g.normal(.12,.07*ruffle)),g.random(),j/5,u)
    # duvet du bord d'attaque
    n=230
    for i in range(n):
        u=g.random()**.9; p=crom(arm,u); q=crom(arm,min(1,u+.02)); d=math.atan2(q[0]-p[0],-(q[1]-p[1])) if u<.97 else math.radians(ang(1))
        back=depth[0]+depth[1]*u+sweep*u*u
        th=d*.65+math.radians(ang(u))*.35+g.normal(0,.12)
        L=g.uniform(.075,.125)*(.8+.4*length(u)/max(.1,length(.5))*.5); F=feather(L,L*.34,-.1,-.10,.4,g,tip=.55)
        o=g.uniform(-.045,.035)
        B.add(place(F,p[0]-math.cos(d)*o*-1,back-.10-.02*g.random(),p[1]-math.sin(d)*o,th,-.18,g.normal(0,.2)),g.random(),1,u)
    return B.mesh(name,mat)

# ---------- matieres ----------
def nt(mat):
    mat.use_nodes=True; n=mat.node_tree; n.nodes.clear(); return n
def feather_mat(name,c1,c2,shadow,trans=.4,rough=.55,sheen=.3,spec=.3,tipcol=None,edge=.6):
    m=bpy.data.materials.new(name); t=nt(m); N=t.nodes; K=t.links
    out=N.new("ShaderNodeOutputMaterial"); uv=N.new("ShaderNodeUVMap"); sep=N.new("ShaderNodeSeparateXYZ"); K.new(uv.outputs[0],sep.inputs[0])
    at=N.new("ShaderNodeVertexColor"); at.layer_name="fid"; sc=N.new("ShaderNodeSeparateColor"); K.new(at.outputs[0],sc.inputs[0])
    def M(op,a,b=None,c=None):
        x=N.new("ShaderNodeMath"); x.operation=op
        for i,q in enumerate((a,b,c)):
            if q is None: continue
            if hasattr(q,"links"): K.new(q,x.inputs[i])
            else: x.inputs[i].default_value=q
        return x.outputs[0]
    v=M("ABSOLUTE",M("SUBTRACT",M("MULTIPLY",sep.outputs[0],2),1))
    barb=M("SUBTRACT",M("MULTIPLY",sep.outputs[1],1.0),M("MULTIPLY",v,.16))
    comb=N.new("ShaderNodeCombineXYZ"); K.new(M("MULTIPLY",barb,26),comb.inputs[0]); K.new(M("MULTIPLY",sc.outputs[0],91),comb.inputs[1]); K.new(M("MULTIPLY",M("GREATER_THAN",sep.outputs[0],.5),7.3),comb.inputs[2])
    nz=N.new("ShaderNodeTexNoise"); nz.inputs["Detail"].default_value=3; nz.inputs["Scale"].default_value=1; K.new(comb.outputs[0],nz.inputs["Vector"])
    fine=N.new("ShaderNodeTexWave"); fine.wave_type="BANDS"; fine.inputs["Scale"].default_value=1; fine.inputs["Distortion"].default_value=1.2
    comb2=N.new("ShaderNodeCombineXYZ"); K.new(M("MULTIPLY",barb,34),comb2.inputs[0]); K.new(sc.outputs[0],comb2.inputs[1]); K.new(comb2.outputs[0],fine.inputs["Vector"])
    # bord effiloche
    cut=M("GREATER_THAN",M("ADD",v,M("MULTIPLY",M("SUBTRACT",nz.outputs[0],.5),1.5)),1.12)
    mix=N.new("ShaderNodeMix"); mix.data_type="RGBA"; mix.inputs[6].default_value=(*c1,1); mix.inputs[7].default_value=(*c2,1)
    K.new(M("ADD",M("MULTIPLY",sc.outputs[0],.55),M("MULTIPLY",sep.outputs[1],.45)),mix.inputs[0])
    mx2=N.new("ShaderNodeMix"); mx2.data_type="RGBA"; mx2.inputs[7].default_value=(*shadow,1); K.new(mix.outputs[2],mx2.inputs[6])
    K.new(M("MULTIPLY",M("SUBTRACT",1,M("MINIMUM",M("MULTIPLY",sep.outputs[1],2.2),1)),.65),mx2.inputs[0])
    rac=M("LESS_THAN",v,.035)
    mx3=N.new("ShaderNodeMix"); mx3.data_type="RGBA"; K.new(mx2.outputs[2],mx3.inputs[6]); mx3.inputs[7].default_value=(*[min(1,x*1.15) for x in c1],1); K.new(M("MULTIPLY",rac,.6),mx3.inputs[0])
    final=mx3.outputs[2]
    if tipcol:
        mx4=N.new("ShaderNodeMix"); mx4.data_type="RGBA"; K.new(final,mx4.inputs[6]); mx4.inputs[7].default_value=(*tipcol,1)
        K.new(M("MINIMUM",M("MAXIMUM",M("MULTIPLY",M("SUBTRACT",M("ADD",sc.outputs[2],M("ADD",M("MULTIPLY",sc.outputs[0],.35),M("MULTIPLY",sep.outputs[1],.30))),edge+.3),4),0),1),mx4.inputs[0]); final=mx4.outputs[2]
    bump=N.new("ShaderNodeBump"); bump.inputs["Strength"].default_value=.35; bump.inputs["Distance"].default_value=.004; K.new(M("ADD",fine.outputs[1],M("MULTIPLY",nz.outputs[0],1.5)),bump.inputs["Height"])
    pb=N.new("ShaderNodeBsdfPrincipled"); K.new(final,pb.inputs["Base Color"]); pb.inputs["Roughness"].default_value=rough; pb.inputs["Sheen Weight"].default_value=sheen; pb.inputs["Specular IOR Level"].default_value=spec; K.new(bump.outputs[0],pb.inputs["Normal"])
    tr=N.new("ShaderNodeBsdfTranslucent"); K.new(final,tr.inputs[0]); K.new(bump.outputs[0],tr.inputs["Normal"])
    ms=N.new("ShaderNodeMixShader"); ms.inputs[0].default_value=trans; K.new(pb.outputs[0],ms.inputs[1]); K.new(tr.outputs[0],ms.inputs[2])
    tp=N.new("ShaderNodeBsdfTransparent"); m2=N.new("ShaderNodeMixShader"); K.new(cut,m2.inputs[0]); K.new(ms.outputs[0],m2.inputs[1]); K.new(tp.outputs[0],m2.inputs[2])
    K.new(m2.outputs[0],out.inputs[0]); return m
def simple_mat(name,col,rough=.5,sss=0,spec=.4,bump=0,metal=0,sheen=0):
    m=bpy.data.materials.new(name); t=nt(m); N=t.nodes; out=N.new("ShaderNodeOutputMaterial"); p=N.new("ShaderNodeBsdfPrincipled"); t.links.new(p.outputs[0],out.inputs[0])
    p.inputs["Base Color"].default_value=(*col,1); p.inputs["Roughness"].default_value=rough; p.inputs["Specular IOR Level"].default_value=spec; p.inputs["Metallic"].default_value=metal; p.inputs["Sheen Weight"].default_value=sheen
    if sss: p.inputs["Subsurface Weight"].default_value=sss; p.inputs["Subsurface Radius"].default_value=(.03,.012,.007); p.inputs["Subsurface Scale"].default_value=1
    if bump:
        n=N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=40; n.inputs["Detail"].default_value=6; b=N.new("ShaderNodeBump"); b.inputs["Strength"].default_value=bump; b.inputs["Distance"].default_value=.005; t.links.new(n.outputs[0],b.inputs["Height"]); t.links.new(b.outputs[0],p.inputs["Normal"])
    return m

# ---------- scene ----------
def setup(w,h,spp,transparent=True):
    s=bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    s.render.engine="CYCLES"; p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type="OPTIX"; p.get_devices()
    for d in p.devices: d.use=d.type=="OPTIX"
    c=s.cycles; c.device="GPU"; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser="OPENIMAGEDENOISE"
    c.max_bounces=8; c.transparent_max_bounces=24; c.volume_bounces=1
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.film_transparent=transparent; s.view_settings.view_transform="AgX"; s.view_settings.look="AgX - Medium High Contrast"
    wd=bpy.data.worlds.new("w"); s.world=wd; wd.use_nodes=True
    return s
def world(col,st):
    b=[n for n in bpy.context.scene.world.node_tree.nodes if n.type=="BACKGROUND"][0]; b.inputs[0].default_value=(*col,1); b.inputs[1].default_value=st
def light(kind,loc,target,energy,col,size=1,spot=None,vol=True):
    l=bpy.data.lights.new("l",kind); l.energy=energy; l.color=col
    if kind=="AREA": l.size=size
    elif kind in("POINT","SPOT"): l.shadow_soft_size=size
    if spot: l.spot_size=math.radians(spot); l.spot_blend=.6
    o=bpy.data.objects.new("l",l); bpy.context.collection.objects.link(o); o.visible_camera=False; o.visible_volume_scatter=vol; o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); return o
def camera(loc,target,lens=50,roll=0):
    c=bpy.data.cameras.new("c"); c.lens=lens; o=bpy.data.objects.new("c",c); bpy.context.collection.objects.link(o); o.location=loc
    q=(Vector(target)-Vector(loc)).to_track_quat("-Z","Y"); e=q.to_euler(); o.rotation_euler=e
    if roll: o.rotation_euler.rotate_axis("Z",roll)
    bpy.context.scene.camera=o; return o
def render(path):
    s=bpy.context.scene; s.render.filepath=path; s.render.image_settings.file_format="PNG"; s.render.image_settings.color_mode="RGBA"; bpy.ops.render.render(write_still=True)
