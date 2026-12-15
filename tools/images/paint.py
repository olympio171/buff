import bpy,sys,os,numpy as np
a=sys.argv[sys.argv.index("--")+1:]; src,dst,mode=a[0],a[1],a[2]; DET=float(a[3]) if len(a)>3 else .22
s=bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
c=bpy.data.cameras.new("c");co=bpy.data.objects.new("c",c);bpy.context.collection.objects.link(co);s.camera=co
im=bpy.data.images.load(src); w,h=im.size
orig=np.empty(w*h*4,np.float32); im.pixels.foreach_get(orig); orig=orig.reshape(h,w,4)[...,:3]
s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.render.engine="CYCLES";s.cycles.samples=1;s.cycles.use_denoising=False
s.view_settings.view_transform="Standard";s.view_settings.look="None";s.render.use_compositing=True
t=bpy.data.node_groups.new("comp","CompositorNodeTree");s.compositing_node_group=t
t.interface.new_socket("Image",in_out="OUTPUT",socket_type="NodeSocketColor")
n=t.nodes.new("CompositorNodeImage");n.image=im;k=t.nodes.new("CompositorNodeKuwahara");o=t.nodes.new("NodeGroupOutput")
print("KUW",[(i.name,i.type,getattr(i,"default_value",None)) for i in k.inputs])
for i in k.inputs:
    if i.name=="Size": i.default_value=5 if w>h else 4
    if i.name=="Sharpness": i.default_value=.75
    if i.name=="Uniformity": i.default_value=4
    if i.name=="Eccentricity": i.default_value=1.4
    if i.name=="Type":
        try: i.default_value="Anisotropic"
        except Exception as e: print(e)
t.links.new(n.outputs[0],k.inputs[0]);t.links.new(k.outputs[0],o.inputs[0])
tmp=dst+".tmp.png";s.render.filepath=tmp;s.render.image_settings.file_format="PNG";bpy.ops.render.render(write_still=True)
q=bpy.data.images.load(tmp);p=np.empty(w*h*4,np.float32);q.pixels.foreach_get(p);p=p.reshape(h,w,4)[...,:3]
print("diff",float(np.abs(p-orig).mean()))
x=p*(1-DET)+orig*DET
def blur(m,r):
    for ax in(0,1):
        for _ in range(3):
            c=np.cumsum(np.concatenate([np.repeat(m.take([0],ax),r+1,ax),m,np.repeat(m.take([-1],ax),r,ax)],ax),ax)
            L=m.shape[ax];m=(c.take(range(2*r+1,2*r+1+L),ax)-c.take(range(0,L),ax))/(2*r+1)
    return m
L=lambda v:(v@np.array([.2126,.7152,.0722],np.float32))[...,None]
# halo lumineux
b=np.clip(x-.62,0,1);x=1-(1-x)*(1-blur(b,max(8,w//70))*.55)
# contraste doux, ombres profondes
x=np.clip(x,0,1);x=x*x*(3-2*x)*.55+x*.45
l=L(x);x=l+(x-l)*(1.30 if mode=="ciel" else 1.18)
sh=(1-l)**2
if mode=="ciel": x=x*np.array([1.03,.985,.90],np.float32)+sh*np.array([.012,.008,.016],np.float32)
else: x=x*np.array([1.02,.985,.965],np.float32)+sh*np.array([.010,.008,.018],np.float32)
yy,xx=np.mgrid[0:h,0:w].astype(np.float32);r=np.sqrt(((xx/w-.5)/.72)**2+((yy/h-.54)/.78)**2)[...,None];x=x*(1-np.clip(r-.45,0,1)*.75)
# toile
g=np.random.default_rng(3);nz=g.normal(0,1,(h,w)).astype(np.float32);can=(np.sin(xx*2.1)+np.sin(yy*2.1))*.25+blur(nz[...,None],1)[...,0]*1.6
x=x+(can[...,None]*.011)*(.35+l)
x=np.clip(x,0,1);x=x*(1-.10*np.clip((L(x)-.5)*2,0,1));out=bpy.data.images.new("o",w,h);z=np.ones((h,w,4),np.float32);z[...,:3]=x;out.pixels.foreach_set(z.ravel());out.file_format="PNG"
s.render.use_compositing=False;s.render.image_settings.file_format="WEBP";s.render.image_settings.quality=86;s.render.image_settings.color_mode="RGB"
out.save_render(dst,scene=s);os.remove(tmp);print("OK",dst,os.path.getsize(dst)//1024,"Ko")
