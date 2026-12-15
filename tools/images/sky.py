from body import *
def em(name,c,st):
    m=bpy.data.materials.new(name);t=nt(m);o=t.nodes.new("ShaderNodeOutputMaterial");e=t.nodes.new("ShaderNodeEmission");e.inputs[0].default_value=(*c,1);e.inputs[1].default_value=st;t.links.new(e.outputs[0],o.inputs[0]);return m
# nuages
def cloud(name,loc,size,dens,scale,thr,shape,col=(1,.96,.9),seed=0,hard=10,aniso=.35):
    """shape(M,x,y,z) -> biais de densite"""
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.scale=size;m=bpy.data.materials.new(name);t=nt(m);N=t.nodes;K=t.links;out=N.new("ShaderNodeOutputMaterial");v=N.new("ShaderNodeVolumePrincipled");K.new(v.outputs[0],out.inputs[1]);v.inputs["Color"].default_value=(*col,1);v.inputs["Anisotropy"].default_value=aniso
    geo=N.new("ShaderNodeNewGeometry");nz=N.new("ShaderNodeTexNoise");nz.inputs["Scale"].default_value=scale;nz.inputs["Detail"].default_value=10;nz.inputs["Roughness"].default_value=.56;nz.inputs["Distortion"].default_value=.5
    mp=N.new("ShaderNodeMapping");mp.inputs["Location"].default_value=(seed*3.1,seed*1.7,seed);mp.inputs["Scale"].default_value=(1,1,1.35);K.new(geo.outputs["Position"],mp.inputs[0]);K.new(mp.outputs[0],nz.inputs["Vector"])
    sp=N.new("ShaderNodeSeparateXYZ");K.new(geo.outputs["Position"],sp.inputs[0])
    def M(op,a,b=0):
        x=N.new("ShaderNodeMath");x.operation=op
        for i,q in enumerate((a,b)):
            if hasattr(q,"links"):K.new(q,x.inputs[i])
            else:x.inputs[i].default_value=q
        return x.outputs[0]
    e=M("SUBTRACT",M("ADD",nz.outputs[0],shape(M,*sp.outputs[:3])),thr); K.new(M("MULTIPLY",M("MINIMUM",M("MAXIMUM",M("MULTIPLY",e,hard),0),1),dens),v.inputs["Density"]); o.data.materials.append(m);return o
def ring(cx,cz,rx,rz,k=.30):
    def f(M,x,y,z):
        a=M("DIVIDE",M("SUBTRACT",x,cx),rx);b=M("DIVIDE",M("SUBTRACT",z,cz),rz);r=M("SQRT",M("ADD",M("MULTIPLY",a,a),M("MULTIPLY",b,b)));return M("MULTIPLY",M("MINIMUM",M("SUBTRACT",r,1),1),k)
    return f
def floor(z0,k=.42,side=.05,cap=.3):
    return lambda M,x,y,z:M("MINIMUM",M("ADD",M("MULTIPLY",M("SUBTRACT",z0,z),k),M("MULTIPLY",M("ABSOLUTE",x),side)),cap)
def sky(y,cx,cz,stops,size=60,rad=9,st=1.0,sq=1.0):
    bpy.ops.mesh.primitive_plane_add(size=size,location=(cx,y,cz),rotation=(math.pi/2,0,0));o=bpy.context.object;m=bpy.data.materials.new("sky");t=nt(m);N=t.nodes;K=t.links;out=N.new("ShaderNodeOutputMaterial");e=N.new("ShaderNodeEmission");e.inputs[1].default_value=st
    tc=N.new("ShaderNodeTexCoord");ln=N.new("ShaderNodeVectorMath");ln.operation="LENGTH";mp=N.new("ShaderNodeMapping");mp.inputs["Scale"].default_value=(1/rad,sq/rad,0);K.new(tc.outputs["Object"],mp.inputs[0]);K.new(mp.outputs[0],ln.inputs[0]);r=N.new("ShaderNodeValToRGB");K.new(ln.outputs["Value"],r.inputs[0]);E=r.color_ramp.elements
    while len(E)<len(stops):E.new(.5)
    for i,(p,c) in enumerate(stops):E[i].position=p;E[i].color=(*c,1)
    K.new(r.outputs[0],e.inputs[0]);K.new(e.outputs[0],out.inputs[0]);o.data.materials.append(m);o.visible_diffuse=False;o.visible_volume_scatter=False;return o
