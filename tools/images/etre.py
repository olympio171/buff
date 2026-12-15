"""Le seraphin : un etre de plumes, d'or et de lumiere. Pas de visage, pas de chair."""
from sky import *

def unit(v): v=np.asarray(v,float); return v/(np.linalg.norm(v)+1e-9)
def plume(B,p,d,n,L,W,g,bend=0.,curl=-.06,camber=.3,asym=0.,tip=.62,layer=0,u=0.):
    """une plume posee en p, qui file vers d, face visible tournee vers n"""
    z=unit(d); y=-unit(np.asarray(n,float)-z*(np.asarray(n,float)@z)); x=np.cross(y,z)
    F=feather(L,W,bend,curl,camber,g,asym=asym,tip=tip)
    B.add(np.asarray(p,float)+F[...,0:1]*x+F[...,1:2]*y+F[...,2:3]*z,g.random(),layer,u)

# ---------- les yeux dans les plumes ----------
def eye_mats():
    m=bpy.data.materials.new("oeil");t=nt(m);N=t.nodes;K=t.links;out=N.new("ShaderNodeOutputMaterial");p=N.new("ShaderNodeBsdfPrincipled");K.new(p.outputs[0],out.inputs[0])
    uv=N.new("ShaderNodeUVMap");sp=N.new("ShaderNodeSeparateXYZ");K.new(uv.outputs[0],sp.inputs[0])
    nz=N.new("ShaderNodeTexNoise");nz.inputs["Scale"].default_value=1;nz.inputs["Detail"].default_value=4;cb=N.new("ShaderNodeCombineXYZ")
    q=N.new("ShaderNodeMath");q.operation="MULTIPLY";q.inputs[1].default_value=46;K.new(sp.outputs[0],q.inputs[0]);K.new(q.outputs[0],cb.inputs[0]);q2=N.new("ShaderNodeMath");q2.operation="MULTIPLY";q2.inputs[1].default_value=5;K.new(sp.outputs[1],q2.inputs[0]);K.new(q2.outputs[0],cb.inputs[1]);K.new(cb.outputs[0],nz.inputs["Vector"])
    ad=N.new("ShaderNodeMath");ad.operation="MULTIPLY_ADD";ad.inputs[1].default_value=.07;K.new(nz.outputs[0],ad.inputs[0]);s2=N.new("ShaderNodeMath");s2.operation="SUBTRACT";s2.inputs[1].default_value=.035;K.new(sp.outputs[1],s2.inputs[0]);K.new(s2.outputs[0],ad.inputs[2])
    r=N.new("ShaderNodeValToRGB");K.new(ad.outputs[0],r.inputs[0]);E=r.color_ramp.elements
    st=[(0,(.004,.003,.003)),(.150,(.004,.003,.003)),(.175,(.50,.26,.06)),(.27,(.86,.56,.20)),(.345,(.30,.14,.04)),(.375,(.05,.03,.02)),(.41,(.80,.74,.66)),(1,(.70,.60,.52))]
    while len(E)<len(st):E.new(.5)
    for i,(a,c) in enumerate(st):E[i].position=a;E[i].color=(*c,1)
    K.new(r.outputs[0],p.inputs["Base Color"]);p.inputs["Roughness"].default_value=.08;p.inputs["Coat Weight"].default_value=1;p.inputs["Specular IOR Level"].default_value=.7
    return m,simple_mat("paupiere",(.74,.62,.52),.6,.12,.3,.10),simple_mat("cil",(.10,.065,.045),.5,0,.3)
def eye(c,n,w,mats,g,roll=0.,open=.30,look=(0,0),iv=None,flow=(0,0,-1)):
    """c : centre, n : vers ou il regarde, w : largeur de la fente"""
    n=unit(n);up=A3(0,0,1)-n*n[2];up=unit(up);x=np.cross(up,n);cr,sr=math.cos(roll),math.sin(roll);x,up=x*cr+up*sr,up*cr-x*sr
    c=np.asarray(c,float);r=w*.46;o=c-n*r*.72
    gz=unit(n+x*look[0]+up*look[1]);gx=unit(np.cross(up,gz));gu=np.cross(gz,gx)
    az=np.linspace(0,2*np.pi,49);po=np.linspace(0,1.75,30);A,Pp=np.meshgrid(az,po)
    k=1+.05*np.exp(-(Pp/.42)**4)
    S=o+r*k[...,None]*(np.cos(Pp)[...,None]*gz+np.sin(Pp)[...,None]*(np.cos(A)[...,None]*gx+np.sin(A)[...,None]*gu))
    i=np.arange(A.size).reshape(A.shape);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    grid_mesh("oeil",S.reshape(-1,3),f,mats[0],np.stack([A/(2*np.pi),Pp/1.75],-1).reshape(-1,2))
    a=np.linspace(0,2*np.pi,81);ex=np.cos(a)*w*.5;ez=np.sign(np.sin(a))*np.abs(np.sin(a))**1.25*w*np.where(np.sin(a)>0,open,open*.72)
    def surf(X,Z,h):
        d=np.sqrt(np.maximum((r*1.06)**2-X**2-Z**2,0));return np.maximum(d-r*.72,-r*.10)+h
    q=np.linspace(0,1,12)[:,None];gr=1+q*.46
    X=ex*gr;Z=ez*gr+np.sin(a)*q*w*.20;H=surf(X,Z,.0)+w*.035*np.sin(q*np.pi)**.8-q**2*w*.14
    L=c+X[...,None]*x+Z[...,None]*up+H[...,None]*n
    B=Bag();B.add(L,0,0);B.mesh("paupiere",mats[1])
    B=Bag();B.add(tube(c+ex[:,None]*x+ez[:,None]*up+(surf(ex,ez,w*.010))[:,None]*n,w*.016,7),0,0)
    # pli de la paupiere
    s=(a>.25)&(a<2.9);ff=1.34;B.add(tube(c+(ex*ff)[s][:,None]*x+(ez*ff+w*.07)[s][:,None]*up+(surf(ex*ff,ez*ff,w*.030))[s][:,None]*n,w*.008,6),0,0);B.mesh("cil",mats[2])
    # les plumes voisines recouvrent le bord de la paupiere, dans le sens de l'aile
    if iv is not None:
        fl=np.asarray(flow,float);fl=unit(fl-n*(fl@n));cx=np.cross(n,fl);B=Bag()
        for rg,m in((.58,26),(.78,28)):
            for i in range(m):
                t=(i+g.uniform(-.35,.35))/m*2*np.pi;rd=x*math.cos(t)+up*math.sin(t)*.74;k=unit(rd)@fl;L_=w*g.uniform(.60,1.15);hgt=.10-.22*(rg-.58)
                amont=max(0,-k);d=unit(fl+rd*.30*(1-amont)+cx*g.normal(0,.10))
                b=c+rd*w*(rg*(.98 if k<0 else .86))-d*L_*(.86*amont+.35*(1-abs(k)))
                plume(B,b+n*w*(hgt*(1 if k<.2 else -.2)-.10),d-n*(.10 if k<0 else .02),n,L_,L_*.19,g,bend=g.uniform(-.08,.08),curl=-.05,layer=1,u=.2)
        B.mesh("plumes_oeil",iv)

# ---------- l'etre ----------
def etre():
    g=R(11)
    iv=feather_mat("iv",(.88,.80,.68),(.95,.90,.82),(.50,.43,.42),trans=.45,sheen=.2)
    ivp=feather_mat("ivp",(.92,.85,.74),(.97,.93,.86),(.62,.50,.40),trans=.55,sheen=.3)
    gold=simple_mat("gold",(.93,.63,.25),.20,0,.5,.04,1.0)
    voile=simple_mat("voile",(.86,.77,.64),.8,.1,.15,.06,sheen=.5)
    t=voile.node_tree;pb=[n for n in t.nodes if n.type=="BSDF_PRINCIPLED"][0];ou=[n for n in t.nodes if n.type=="OUTPUT_MATERIAL"][0];tr=t.nodes.new("ShaderNodeBsdfTranslucent");tr.inputs[0].default_value=(.95,.80,.58,1);mx=t.nodes.new("ShaderNodeMixShader");mx.inputs[0].default_value=.45;t.links.new(pb.outputs[0],mx.inputs[1]);t.links.new(tr.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],ou.inputs[0])
    satin=simple_mat("satin",(.95,.66,.28),.34,0,.5,.02,1.0)
    em_=eye_mats()
    L5=((1,34,1),(.64,40,1),(.45,46,1),(.31,54,1),(.20,62,1))
    mid=dict(arm=[(0,0),(.46,.36),(1.12,.66),(1.62,.60)],ang=lambda u:10+84*u**1.3,length=lambda u:.66+.98*math.sin(min(1,u*1.03)*math.pi*.60)**1.25)
    up=dict(arm=[(0,0),(.20,.50),(.50,1.14),(.82,1.46)],ang=lambda u:36+112*u**1.15,length=lambda u:.60+.92*math.sin(min(1,u)*math.pi*.6))
    lo=dict(arm=[(0,0),(.34,.02),(.58,-.26),(.62,-.62)],ang=lambda u:-8+36*u,length=lambda u:.62+.78*u)
    for sd in(1,-1):
        for nm,W,rt,w_,dp,sw in(("up",up,(.07,.22,1.44),.082,(.05,.10),.1),("mid",mid,(.08,.14,1.38),.084,(0,-.12),-.22),("lo",lo,(.08,.08,1.08),.080,(0,-.10),-.1)):
            wing(nm,iv,(sd*rt[0],rt[1],rt[2]),sd,seed={"up":3,"mid":13,"lo":23}[nm]+sd,width=w_,depth=dp,sweep=sw,layers=L5,**W)
            for u,sz,off in {"up":((.63,.155,.12),),"mid":((.40,.185,.17),(.70,.165,.19)),"lo":()}[nm]:
                p=crom(W["arm"],u);q=crom(W["arm"],min(1,u+.03));d=unit(A3(q[0]-p[0],0,q[1]-p[1]));nn=A3(d[2],0,-d[0]);nn=nn*(1 if nm!="up" else 1)
                c=A3(sd*(rt[0]+p[0]+nn[0]*off),rt[1]+dp[0]+dp[1]*u+sw*u*u-.165,rt[2]+p[1]+nn[2]*off)
                eye(c,(-sd*.10,-1,-.05),sz,em_,g,roll=sd*math.atan2(d[2],d[0])*(.55 if nm=="mid" else .35),look=(-sd*.10,-.06),iv=iv,flow=(sd*math.sin(math.radians(W['ang'](u))),0,-math.cos(math.radians(W['ang'](u)))))
    # corps : un fuseau de petites plumes
    B=Bag();Z=np.linspace(.62,1.60,30)
    rad=lambda z:np.interp(z,[.5,.8,1.0,1.15,1.35,1.50,1.60,1.68],[.12,.17,.185,.165,.205,.20,.115,.07])
    for k,z in enumerate(Z):
        m=int(30+60*rad(z)/.2)
        for i in range(m):
            a=(i+.5*(k%2)+g.uniform(-.2,.2))/m*2*np.pi;r=rad(z);n=A3(math.cos(a),math.sin(a)*.9,.15)
            plume(B,A3(math.cos(a)*r,math.sin(a)*r*.72,z+.02),A3(math.cos(a)*.10,math.sin(a)*.10,-1)+g.normal(0,.05,3),n,g.uniform(.11,.16),.030,g,layer=1,u=.3)
    B.mesh("corps",ivp)
    # deux ailes croisees devant lui
    for sd,y in((1,-.20),(-1,-.29)):
        cr=dict(arm=[(0,0),(.09,.055),(.178,-.05),(.205,-.30)],ang=lambda u:-25+17*u,length=lambda u:.78+.72*u**.9)
        rt=(sd*.145,y,1.555);wing("croix",ivp,rt,sd,seed=91+sd,width=.054,depth=(0,.06),sweep=.0,layers=((1,26,1),(.70,30,1),(.50,34,1),(.34,40,1),(.22,44,1)),**cr)
        for dx,dz,sz in((.118,-.30,.125),(.070,-.56,.105)):
            eye((rt[0]+sd*dx*.92,y-.135,rt[2]+dz),(-sd*.05,-1,-.02),sz,em_,g,roll=-sd*.30,look=(-sd*.05,0),iv=ivp,flow=(-sd*.30,0,-1))
    # le coeur de lumiere
    k0=A3(0,-.455,1.385);KO=1.3
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.044,location=k0,segments=40,ring_count=24);bpy.context.object.data.materials.append(em("coeur",(1,.80,.46),11));bpy.context.object.scale=(1,.6,1)
    light("POINT",k0+A3(0,-.10,.02),(0,0,1),7,(1,.78,.46),.05,vol=False)
    B=Bag();th=np.linspace(0,2*np.pi,100)
    for rr,q in((.060*KO,.0075),(.076*KO,.0035)):B.add(tube(np.stack([np.cos(th)*rr,0*th-.012,np.sin(th)*rr],-1)+k0,q,10),0,0)
    for i in range(32):
        t=i/32*2*np.pi;l=(.040,.110,.040,.072)[i%4]*(1.35 if i in(8,24) else 1);d=A3(math.cos(t),0,math.sin(t));q=np.linspace(0,1,18);B.add(tube(k0+A3(0,-.010,0)+d*(.076*KO+l*q[:,None]),.0052*(1-q)**.8+.0004,6),0,0)
    B.mesh("ostensoir",gold)
    # gorgerin d'or
    B=Bag();a=np.linspace(0,2*np.pi,120);fr=np.maximum(0,-np.sin(a))
    cou=lambda k,a_,f_:np.stack([np.cos(a_)*(.115+.026*k),-.045+np.sin(a_)*(.105+.030*k),1.665-.012*k-(.030+.028*k)*f_**1.6],-1)
    for k in range(4):B.add(tube(cou(k,a,fr),(.0085,.0050,.0070,.0045)[k],10),0,0)
    for i in range(17):
        t=-np.pi/2+(i-8)*.155;f_=max(0,-math.sin(t));p=cou(3,np.array([t]),np.array([f_]))[0];l=(.050 if i%2 else .030)*(1+.5*f_**4);q=np.linspace(0,1,16);B.add(tube(p+A3(math.cos(t)*.25,math.sin(t)*.15,-1)*l*q[:,None],.0062*np.sin(np.clip(q*.92+.08,0,1)*np.pi)**.7+.0006,8),0,0)
    q=np.linspace(0,1,20);B.add(tube(A3(0,-.030,1.60)+np.stack([0*q,-.02*q,.13*q],-1),.040-.004*q,24),0,0)
    B.mesh("gorgerin",gold)
    # capuche de plumes autour du masque
    hc=A3(0,-.055,1.915);KM=1.34;B=Bag()
    for ring_,(m,rx,rz,y,L0) in enumerate(((46,.115,.165,.070,.46),(42,.104,.152,.035,.36),(38,.094,.142,.0,.27),(34,.086,.134,-.025,.18))):
        for i in range(m):
            t=(i+.5*(ring_%2))/m*2*np.pi;sx,cz=math.sin(t),math.cos(t)          # t=0 en haut
            if cz<-.93: continue
            p=hc+A3(sx*rx,y,cz*rz)*1.25;d=A3(sx*.95,.30,cz*.55-.55*(1-.2*cz))+g.normal(0,.07,3);L=1.35*L0*g.uniform(.8,1.2)*(1.18 if cz<.2 else .62)
            plume(B,p,d,A3(sx*.5,-1,.2+cz*.3),L,L*.115+.006,g,bend=.16*np.sign(sx)*-1*g.uniform(0,1),curl=.10,layer=1,u=.2,tip=.5)
    B.mesh("capuche",ivp)
    # le masque : une lame d'or lisse, sans yeux ni bouche
    nu,nv=90,70;U=np.linspace(-1,1,nu);V_=np.linspace(-1,1,nv);VV,UU=np.meshgrid(V_,U)          # U : menton -> front
    wd=np.interp(U,[-1,-.9,-.6,-.2,.2,.6,.9,1],[.004,.026,.056,.080,.089,.084,.056,.03]);wd=np.convolve(np.pad(wd,6,mode="edge"),np.ones(13)/13,"valid")
    Xm=VV*wd[:,None];Zm=UU*.158
    Ym=-(.078*(1-np.abs(VV)**2.3)*(1-.55*np.abs(UU)**3.2))
    nose=np.exp(-(VV/.10)**2)*np.interp(UU,[-1,-.42,-.30,.10,.34,1],[0,0,1,.42,0,0]);Ym-=.017*nose
    brow=np.exp(-((UU-.20-.16*np.abs(VV)**1.5)/.055)**2)*np.clip(np.abs(VV)/.12,0,1)*(1-np.abs(VV)**4);Ym-=.007*brow
    sock=np.exp(-((UU-.05)/.13)**2)*np.exp(-((np.abs(VV)-.46)/.26)**2);Ym+=.015*sock
    M_=np.stack([Xm,Ym,Zm],-1)*KM;M_=rot(M_,"x",.10)+hc+A3(0,-.03,0);B=Bag();B.add(M_,0,0);o=B.mesh("masque",satin);q=o.modifiers.new("s","SOLIDIFY");q.thickness=.006
    # larme de lumiere au front
    B=Bag();z=np.linspace(0,1,24);B.add(tube(hc+np.stack([0*z,-.114-.004*np.sin(z*3.1)+.030*z,.048+.074*z],-1)*KM*A3(1,1,1)+hc*0,.0055*np.sin(z*np.pi)**.6+.0004,8),0,0);B.mesh("fente",em("fente",(1,.86,.6),26))
    # la couronne
    B=Bag();a=np.linspace(-1.9,1.9,80);band=lambda t:hc+KM*A3(math.sin(t)*.104,-.052*math.cos(t)-.022,.092+.052*math.cos(t))
    for dz,rr in((0,.0075),(.020,.0048)): B.add(tube(np.array([band(t)+A3(0,0,dz) for t in a]),rr,10),0,0)
    for i,t in enumerate(np.linspace(-1.45,1.45,15)):
        h=(.20+.36*math.cos(t)**2)*(1 if i%2 else .62);b=band(t)+A3(0,0,.01);d=unit(A3(math.sin(t)*.78,.10,1));s=np.linspace(0,1,26)
        P=b+d*h*s[:,None]+A3(math.sin(t)*.06,0,0)*(s**2)[:,None];B.add(tube(P,.0105*(1-s)**.85*(1+.5*np.exp(-((s-.16)/.07)**2))+.0005,4 if i%2 else 8),0,0)
    B.mesh("couronne",gold)
    for i,t in enumerate(np.linspace(-1.45,1.45,15)):
        if i%2==0: bpy.ops.mesh.primitive_uv_sphere_add(radius=.0115,location=band(t)+A3(0,-.012,.012),segments=20,ring_count=12);bpy.context.object.data.materials.append(gold);bpy.ops.object.shade_smooth()
    # traine : voile effile, rubans et longues plumes
    skirt(voile,z0=1.02,z1=-1.05,r0=(.165,.12),r1=(.05,.045),nf=13,amp=.050,sway=(.04,.05),seed=5,flare=.9,name="traine")
    skirt(voile,z0=.98,z1=-.35,r0=(.185,.135),r1=(.17,.14),nf=11,amp=.045,sway=(-.06,.0),seed=9,flare=1.0,name="traine2")
    vl=voile.copy();t=vl.node_tree;ou=[n for n in t.nodes if n.type=="OUTPUT_MATERIAL"][0];src=ou.inputs[0].links[0].from_socket;tp=t.nodes.new("ShaderNodeBsdfTransparent");mx=t.nodes.new("ShaderNodeMixShader");mx.inputs[0].default_value=.42;t.links.new(src,mx.inputs[1]);t.links.new(tp.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],ou.inputs[0])
    for i,(x1,x2,x3,y,w) in enumerate(((.16,.42,.95,-.05,.15),(-.16,-.46,-.88,.0,.15),(.10,.22,.46,-.16,.12),(-.10,-.20,-.50,-.18,.12))):
        sg=np.sign(x1);ribbon([(x1*.5,y*.6,1.02),(x1,y,.74),(x2,y*1.4,.38),(x2+sg*.10,y*1.6-.05,.02),(x3,y*1.2,-.34),(x3*1.15,y,-.85)],w,vl,seed=20+i,folds=5,amp=.034,up=(1,.35,.25),name="voile")
    B=Bag()
    for i in range(64):
        a=g.uniform(0,2*np.pi);r=.15;p=A3(math.cos(a)*r,math.sin(a)*r*.7,g.uniform(.72,1.0));L=g.uniform(.7,1.55)
        plume(B,p,A3(math.cos(a)*.16,math.sin(a)*.10,-1)+g.normal(0,.04,3),A3(math.cos(a)*.6,math.sin(a)-.4,.1),L,.030+.014*L,g,bend=g.uniform(-.08,.08),curl=.03,tip=.6,layer=0,u=.3)
    B.mesh("trainep",ivp)
    # aureole
    ac=A3(.0,.12,1.95);th=np.linspace(0,2*np.pi,180);hm=em("hal",(1,.74,.36),9)
    B=Bag();B.add(tube(np.stack([np.cos(th)*.40,0*th,np.sin(th)*.40],-1)+ac,.0065,10),0,0);B.add(tube(np.stack([np.cos(th)*.36,0*th,np.sin(th)*.36],-1)+ac,.0022,8),0,0);B.mesh("halo",hm)
    B=Bag()
    for i in range(96):
        t=i/96*2*np.pi;l=(.10 if i%2 else .20)*(1.3 if i%8==0 else 1);w=.006;d=A3(np.cos(t),0,np.sin(t));n=A3(-np.sin(t),0,np.cos(t));P=np.stack([np.stack([ac+d*.42-n*w,ac+d*.42+n*w]),np.stack([ac+d*(.42+l)-n*.0006,ac+d*(.42+l)+n*.0006])]);B.add(P,0,0)
    B.mesh("rays",em("ray",(1,.72,.36),4))

def ciel():
    sky(14,0,3.1,[(0,(1,.86,.58)),(.16,(.95,.66,.36)),(.36,(.50,.36,.30)),(.62,(.13,.15,.22)),(1,(.035,.04,.065))],st=1.0,rad=10)
    cloud("back",(0,3.6,1.8),(15,3.6,11),5,.62,.60,ring(0,2.2,2.9,2.1,.26),seed=1,hard=9)
    cloud("front",(0,.1,-.9),(13,3.6,3.6),6,.95,.60,floor(-.05),seed=4,hard=9)
    light("POINT",(0,1.0,1.95),(0,0,1),430,(1,.74,.42),.16)
    light("AREA",(0,8.5,3.6),(0,0,1.6),2500,(1,.76,.44),3.0)
    light("AREA",(-3.8,-4.5,5.2),(0,0,1.5),230,(1,.84,.64),.9)
    light("AREA",(5,-3,.2),(0,0,1.2),110,(.42,.56,1),3)
    light("AREA",(0,-9,4.6),(0,0,1.9),110,(1,.86,.66),5,vol=False)
