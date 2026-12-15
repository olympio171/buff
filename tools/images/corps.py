"""Corps detailles des dechus : anatomie, peau, cheveux en meches, masque d'or brise."""
from sky import *
from body import *

unit=lambda v:np.asarray(v,float)/(np.linalg.norm(v)+1e-9)

# ---------- anatomie ----------
def torse(S,f=lambda p:p):
    e=lambda c,r,k=.016,R0=None,sub=False:S.ell(f(A3(*c)),r,k,R0,sub); q=lambda a,b,ra,rb,k=.016,sub=False:S.cap(f(A3(*a)),f(A3(*b)),ra,rb,k,sub)
    # masses
    e((0,.008,1.325),(.138,.100,.175),.03); e((0,.004,1.12),(.112,.076,.16),.05); e((0,.014,.955),(.146,.100,.10),.05)
    e((0,.045,1.44),(.135,.055,.075),.04)
    for s in(1,-1):
        # grand dorsal, trapeze, epaules
        q((s*.142,.030,1.385),(s*.092,.030,1.13),.050,.026,.035); e((s*.072,.088,1.37),(.064,.026,.095),.025)
        q((s*.014,.040,1.585),(s*.150,.018,1.492),.034,.028,.030); q((s*.010,.060,1.54),(s*.12,.05,1.45),.034,.030,.03)
        # pectoral : trois faisceaux en eventail
        R1=axes((s*.95,.18,.40));R2=axes((s*.98,.20,.10));R3=axes((s*.90,.22,-.36))
        e((s*.082,-.066,1.425),(.030,.026,.082),.014,R1); e((s*.080,-.080,1.388),(.036,.032,.080),.012,R2); e((s*.074,-.082,1.350),(.034,.030,.070),.012,R3)
        q((s*.112,-.066,1.385),(s*.168,-.030,1.425),.032,.026,.018)
        # clavicule
        q((s*.016,-.066,1.470),(s*.085,-.062,1.482),.0085,.0075,.009); q((s*.085,-.062,1.482),(s*.170,-.018,1.500),.0075,.010,.010)
        # dentele et cotes
        for i in range(5):
            z=1.318-.034*i; e((s*(.126-.006*i),-.044+.005*i,z),(.013,.009,.038),.024,axes((s*.45,-.62,-.52)))
        for i in range(4):
            z=1.292-.034*i; q((s*(.126-.005*i),-.052,z),(s*(.092-.004*i),-.083,z-.034),.0040,.0030,.010,True)
        # abdominaux
        for z,w,h,y in((1.272,.033,.028,-.0775),(1.216,.034,.029,-.0775),(1.157,.034,.031,-.0735),(1.072,.031,.060,-.0685)): e((s*.032,y,z),(w,.0165,h),.015)
        q((s*.068,-.078,1.262),(s*.064,-.068,1.02),.0060,.0060,.014,True)
        # obliques, crete iliaque, pli de l'aine
        e((s*.098,-.030,1.085),(.030,.046,.075),.022); e((s*.104,-.026,1.030),(.030,.048,.030),.018)
        q((s*.128,-.040,1.005),(s*.070,-.086,.955),.013,.010,.018); q((s*.116,-.072,.985),(s*.040,-.098,.900),.0065,.0060,.014,True)
        e((s*.078,-.1135,1.360),(.0068,.0035,.0068),.003)
    q((0,-.116,1.44),(0,-.112,1.29),.0065,.0070,.016,True); q((0,-.104,1.28),(0,-.094,.99),.0055,.0050,.010,True)
    for s in(1,-1): q((s*.010,-.112,1.290),(s*.090,-.088,1.170),.0055,.0045,.012,True)
    e((0,-.094,1.098),(.0050,.012,.0085),.007,None,True); e((0,-.078,1.488),(.016,.016,.014),.014,None,True)
    # cou
    q((0,.014,1.47),(0,.006,1.62),.052,.047,.03); e((0,-.042,1.565),(.011,.011,.016),.012)
    for s in(1,-1): q((s*.050,.010,1.640),(s*.013,-.062,1.478),.0115,.0090,.010); q((s*.044,.020,1.63),(s*.085,.010,1.50),.016,.012,.016)
def bras(S,sh,el,wr,ha,sd,palm=(0,-1,0),curl=.25,griffes=None):
    sh,el,wr,ha=map(lambda v:np.asarray(v,float),(sh,el,wr,ha)); f=unit(palm); d=unit(el-sh); f=unit(f-d*(f@d)); o=np.cross(d,f)
    mu=lambda a,b,r,off,at,ln,k=.010:muscle(S,a,b,r,off,at,ln,k)
    # deltoide en trois chefs
    up=unit(sh-el)
    for w,r in((A3(sd*.020,-.030,.000),.036),(A3(sd*.034,.000,.006),.040),(A3(sd*.018,.032,.000),.036)): S.ell(sh+w-up*.022,(r*.82,r*.82,.072),.011,axes(sh-el+w*.5))
    S.ell(sh,(.050,.050,.050),.02)
    S.cap(sh,el,.036,.030,.016)
    mu(sh,el,.0300,f*.020+o*.009,.56,.66); mu(sh,el,.0285,f*.021-o*.011,.58,.62)           # biceps
    mu(sh,el,.0300,-f*.021+o*.013,.46,.72); mu(sh,el,.0280,-f*.020-o*.014,.50,.66); mu(sh,el,.0190,-f*.026,.74,.40)     # triceps
    d2=unit(wr-el);f2=unit(f-d2*(f@d2));o2=np.cross(d2,f2)
    S.ell(el-f*.018,(.018,.018,.020),.010); S.cap(el,wr,.030,.0195,.016)
    mu(el,wr,.0245,f2*.010+o2*.016,.24,.70); mu(el,wr,.0250,f2*.010-o2*.014,.30,.66); mu(el,wr,.0200,-f2*.016+o2*.006,.34,.70); mu(el,wr,.0170,-f2*.014-o2*.013,.36,.72)
    for w in(.0045,-.0045): S.cap(el+(wr-el)*.62+f2*.019+o2*w,wr+f2*.0155+o2*w,.0036,.0030,.005)   # tendons
    S.ell(wr-f2*.010+o2*.017-d2*.006,(.0085,.0085,.0095),.006)
    main_(S,wr,ha,f2,sd,curl,griffes)
def main_(S,wr,ha,palm,sd,curl=.25,griffes=None):
    d=unit(ha-wr);n=unit(palm-d*(palm@d));x=np.cross(n,d);c=wr+d*.052
    S.cap(wr,c,.0190,.0200,.012); S.ell(c+d*.014,(.037,.0135,.044),.010,np.stack([x,n,d],-1)); S.ell(c-d*.004-x*.024+n*.009,(.014,.013,.028),.009,axes(d-x*.35)); S.ell(c-d*.002+x*.024+n*.007,(.011,.010,.028),.009,axes(d))
    for i in range(4):
        b=c+d*(.050-.005*abs(i-1.3))+x*(i-1.5)*.0190; ln=(.036,.042,.040,.031)[i]*1.04; e=b; dr=d+x*(i-1.5)*.13
        S.cap(c-n*.010+x*(i-1.5)*.010,b-n*.0075,.0030,.0042,.006); S.ell(b-n*.004,(.0092,.0092,.0092),.005)
        for j in range(3):
            dr=unit(dr+n*curl*(.35+.22*i*.5+.12*j)); L=ln*(1,.74,.56)[j]; q=e+dr*L; S.cap(e,q,.0086-.0009*j,.0078-.0009*j,.0025); S.ell(q,(.0084-.0010*j,)*3,.003); e=q
        if griffes is not None: griffes.append((e-dr*.006,dr,n))
    s0=c-d*.022+x*(-.026)+n*.004; e=s0+(d*.55-x*.75+n*.35)*.040; S.cap(s0,e,.0125,.0098,.007); d3=unit(d*.9-x*.42+n*.20); m=e+d3*.030; S.cap(e,m,.0094,.0084,.003); d4=unit(d3+n*.18+x*.1); S.cap(m,m+d4*.024,.0084,.0066,.003)
    if griffes is not None: griffes.append((m+d4*.020,d4,n))
def jambe(S,hip,kn,an,toe,sd):
    hip,kn,an,toe=map(lambda v:np.asarray(v,float),(hip,kn,an,toe));d=unit(kn-hip);fr=unit(A3(0,-1,0)-d*(-d[1]));o=np.cross(d,fr)*-sd*-1
    mu=lambda a,b,r,off,at,ln,k=.012:muscle(S,a,b,r,off,at,ln,k)
    S.cap(hip,kn,.070,.044,.025); mu(hip,kn,.046,fr*.034,.46,.80); mu(hip,kn,.046,fr*.020+A3(sd*.036,0,0),.50,.74); mu(hip,kn,.040,fr*.020-A3(sd*.034,0,0),.64,.48); mu(hip,kn,.050,-A3(sd*.034,-.01,0),.26,.60,.02)
    mu(hip,kn,.044,-fr*.034+A3(sd*.018,0,0),.50,.80); mu(hip,kn,.042,-fr*.034-A3(sd*.018,0,0),.52,.80)
    S.ell(kn+fr*.034,(.023,.016,.027),.008); S.cap(kn+fr*.030,kn+fr*.026+unit(an-kn)*.06,.010,.008,.008)
    d2=unit(an-kn);f2=unit(fr-d2*(fr@d2)); S.cap(kn,an,.040,.024,.016); S.cap(kn+f2*.030+d2*.05,an+f2*.014,.011,.009,.010)
    mu(kn,an,.039,-f2*.028+A3(sd*.018,0,0),.27,.56,.010); mu(kn,an,.040,-f2*.028-A3(sd*.016,0,0),.31,.60,.010); mu(kn,an,.022,f2*.010+A3(sd*.026,0,0),.36,.74,.010); S.cap(kn+(an-kn)*.62-f2*.030,an-f2*.026,.011,.0085,.010)
    S.ell(an+A3(sd*.021,.0,-.002),(.011,.013,.014),.007); S.ell(an+A3(-sd*.022,.0,.005),(.011,.013,.014),.007)
    F=toe-an;ff=unit(F);x=np.cross(ff,d2);x=unit(x) if np.linalg.norm(x)>.2 else A3(1,0,0);sole=unit(np.cross(x,ff));sole=sole if sole@d2>0 else -sole
    S.cap(an,an-ff*.030+sole*.040,.025,.026,.014); S.cap(an+F*.06,an+F*.74+sole*.018,.028,.021,.018); S.cap(an+F*.30+x*.014+sole*.014,an+F*.76+x*.016+sole*.026,.020,.018,.012); S.cap(an+F*.30-x*.014+sole*.016,an+F*.70-x*.020+sole*.028,.018,.015,.012)
    sx=1 if x[0]*sd<0 else -1
    for i in range(5):
        b=an+F*(.80-.018*i)+x*sx*(2-i)*.0175+sole*.026; S.cap(b,b+ff*(.046-.005*i),.0125-.0016*i,.0110-.0014*i,.005); S.cap(an+F*.28+x*sx*(2-i)*.006,b-sole*.010,.0035,.0040,.007)
def tete(S,c,rx=0,ry=0,rz=0):
    """visage humain plus fin ; renvoie la transformation locale -> monde"""
    c=np.asarray(c,float)
    def X(p): p=rot(np.asarray(p,float),"x",rx); p=rot(p,"y",ry); p=rot(p,"z",rz); return p+c
    M=np.stack([X(v)-c for v in np.eye(3)],-1)
    e=lambda p,r,k=.008,sub=False,A=None:S.ell(X(p),r,k,M if A is None else M@A,sub); q=lambda a,b,ra,rb,k=.006,sub=False:S.cap(X(a),X(b),ra,rb,k,sub)
    e((0,.014,.018),(.070,.090,.080),.02); e((0,-.022,-.030),(.058,.062,.072),.025); e((0,-.046,-.078),(.034,.036,.036),.018); e((0,-.072,-.101),(.0145,.0130,.0120),.010)
    for s in(1,-1):
        q((s*.057,.004,-.050),(s*.050,-.020,-.080),.011,.009,.012); q((s*.050,-.020,-.080),(s*.012,-.066,-.107),.009,.0085,.012)
        e((s*.041,-.058,-.030),(.0175,.0125,.0105),.010,False,axes((s*.8,.5,.2),(0,0,1))); e((s*.040,-.060,-.066),(.016,.012,.020),.014,True)
        e((s*.029,-.087,-.004),(.0175,.0130,.0110),.007,True); e((s*.029,-.0665,-.006),(.0122,.0122,.0122),.002)
        q((s*.010,-.0865,.014),(s*.030,-.0835,.0185),.0062,.0058,.006); q((s*.030,-.0835,.0185),(s*.050,-.063,.010),.0058,.0045,.006)
        q((s*.0150,-.0785,-.0055),(s*.0290,-.0805,.0015),.0024,.0026,.002); q((s*.0290,-.0805,.0015),(s*.0430,-.0705,-.0045),.0026,.0022,.002); q((s*.0160,-.0775,-.0105),(s*.0410,-.0705,-.0110),.0018,.0016,.002)
        e((s*.0100,-.0920,-.0445),(.0064,.0082,.0060),.003); e((s*.0056,-.0955,-.0500),(.0032,.0050,.0022),.0015,True)
        q((s*.016,-.0865,-.044),(s*.026,-.0760,-.070),.0030,.0024,.007,True)
        e((s*.072,.010,-.014),(.0065,.016,.026),.004); e((s*.077,.006,-.013),(.004,.0095,.016),.003,True)
    q((0,-.0855,.012),(0,-.1070,-.0370),.0055,.0078,.007); e((0,-.1040,-.0415),(.0078,.0080,.0068),.004)
    q((0,-.0920,-.052),(0,-.0915,-.061),.0026,.0030,.003,True)
    for s in(1,-1): q((0,-.0935,-.0650),(s*.0190,-.0835,-.0705),.0040,.0016,.003)
    q((-.0125,-.0880,-.0785),(.0125,-.0880,-.0785),.0052,.0052,.004); q((-.0205,-.0885,-.0715),(0,-.0965,-.0722),.0013,.0014,.0015,True); q((.0205,-.0885,-.0715),(0,-.0965,-.0722),.0013,.0014,.0015,True)
    e((0,-.0870,-.0905),(.014,.007,.004),.005,True)
    return X

# ---------- matieres ----------
def peau(name,clair,sombre=None,bord=None,fissure=(1,.42,.12),force=0.,vmax=.0,rough=.42,larg=.030,ech=17.):
    """peau vivante ; sombre + bord=(nx,nz,decalage) : seconde peau brulee, fissures lumineuses"""
    m=bpy.data.materials.new(name);t=nt(m);N=t.nodes;K=t.links;out=N.new("ShaderNodeOutputMaterial");p=N.new("ShaderNodeBsdfPrincipled");K.new(p.outputs[0],out.inputs[0])
    co=N.new("ShaderNodeTexCoord").outputs["Object"]
    def noise(sc,det=5,rg=.55,vec=None):
        n=N.new("ShaderNodeTexNoise");n.inputs["Scale"].default_value=sc;n.inputs["Detail"].default_value=det;n.inputs["Roughness"].default_value=rg;K.new(vec or co,n.inputs["Vector"]);return n
    def math_(op,a,b=None,c=None):
        n=N.new("ShaderNodeMath");n.operation=op
        for i,v in enumerate((a,b,c)):
            if v is None: continue
            if hasattr(v,"links"): K.new(v,n.inputs[i])
            else: n.inputs[i].default_value=v
        return n.outputs[0]
    def mr(v,a,b,c=0,d=1):
        n=N.new("ShaderNodeMapRange");K.new(v,n.inputs[0])
        for i,x in enumerate((a,b,c,d)): n.inputs[i+1].default_value=x
        return n.outputs[0]
    def mix(f,a,b):
        n=N.new("ShaderNodeMix");n.data_type="RGBA"
        if hasattr(f,"links"): K.new(f,n.inputs[0])
        else: n.inputs[0].default_value=f
        for i,v in((6,a),(7,b)):
            if hasattr(v,"links"): K.new(v,n.inputs[i])
            else: n.inputs[i].default_value=(*v,1)
        return n.outputs[2]
    geo=N.new("ShaderNodeNewGeometry").outputs["Pointiness"]
    c=np.array(clair); col=mix(mr(noise(9).outputs[0],.35,.70),tuple(c*.93),tuple(np.clip(c*A3(1.10,1.0,.95),0,1))); col=mix(mr(noise(38,3).outputs[0],.5,.75,0,.45),col,tuple(c*A3(.95,.70,.62)))
    col=mix(mr(geo,.47,.505,.75,0),col,tuple(c*A3(.60,.38,.32))); col=mix(mr(geo,.515,.60,0,.45),col,tuple(np.clip(c*1.28,0,1)))
    hb=math_("MULTIPLY",noise(420,2).outputs[0],.22); hb=math_("ADD",hb,math_("MULTIPLY",noise(90,4).outputs[0],.62))
    ro=mr(noise(60,3).outputs[0],.3,.7,rough-.08,rough+.10); sss=.16
    # fissures
    dv=N.new("ShaderNodeVectorMath");dv.operation="MULTIPLY_ADD";K.new(noise(7,4).outputs["Color"],dv.inputs[0]);dv.inputs[1].default_value=(.11,)*3;K.new(co,dv.inputs[2])
    vo=N.new("ShaderNodeTexVoronoi");vo.feature="DISTANCE_TO_EDGE";vo.inputs["Scale"].default_value=ech;K.new(dv.outputs[0],vo.inputs["Vector"])
    vo2=N.new("ShaderNodeTexVoronoi");vo2.feature="DISTANCE_TO_EDGE";vo2.inputs["Scale"].default_value=ech*2.7;K.new(dv.outputs[0],vo2.inputs["Vector"])
    cr=mr(vo.outputs[0],0,larg,1,0); cr2=math_("MULTIPLY",mr(vo2.outputs[0],0,larg*.9,1,0),.45); crk=math_("MAXIMUM",cr,cr2);zo=mr(noise(4.5,3).outputs[0],.42,.62,.10,1)
    if sombre is not None:
        s=N.new("ShaderNodeSeparateXYZ");K.new(co,s.inputs[0]); v=math_("MULTIPLY",s.outputs[0],bord[0]); v=math_("ADD",v,math_("MULTIPLY",s.outputs[2],bord[1])); v=math_("ADD",v,bord[2]); v=math_("ADD",v,math_("MULTIPLY",math_("SUBTRACT",noise(6,7,.62).outputs[0],.5),.30)); v=math_("ADD",v,math_("MULTIPLY",cr,.028))
        M=mr(v,-.006,.006); near=mr(v,-.10,.04,0,1); deep=mr(v,.02,.34,1,.10)
        d=np.array(sombre); dk=mix(mr(noise(22,6).outputs[0],.35,.7),tuple(d*.55),tuple(d*1.5)); dk=mix(mr(geo,.51,.58,0,.55),dk,tuple(d*4.2))
        col=mix(M,mix(math_("MULTIPLY",math_("MULTIPLY",crk,near),.85),col,(.10,.030,.018)),dk); ro=mix(M,ro,mr(noise(60,3).outputs[0],.3,.7,.28,.50)); hb=math_("ADD",hb,math_("MULTIPLY",math_("MULTIPLY",crk,M),-1.6)); hb=math_("ADD",hb,math_("MULTIPLY",M,.8))
        glow=math_("MULTIPLY",math_("MULTIPLY",math_("POWER",crk,1.6),math_("MAXIMUM",math_("MULTIPLY",M,deep),math_("MULTIPLY",math_("SUBTRACT",near,M),.10))),math_("MULTIPLY",zo,force)); se=math_("SUBTRACT",1.,M); sss_=math_("MULTIPLY",se,sss); K.new(sss_,p.inputs["Subsurface Weight"])
    else:
        z=mr(noise(3.2,3).outputs[0],.50,.64); cz=math_("MULTIPLY",cr,z); col=mix(math_("MULTIPLY",cz,.9),col,(.85,.50,.16)); glow=math_("MULTIPLY",cz,force); p.inputs["Subsurface Weight"].default_value=sss
    K.new(col,p.inputs["Base Color"]); K.new(ro,p.inputs["Roughness"]); p.inputs["Subsurface Radius"].default_value=(.030,.012,.006); p.inputs["Specular IOR Level"].default_value=.45; p.inputs["Sheen Weight"].default_value=.10
    p.inputs["Emission Color"].default_value=(*fissure,1); K.new(glow,p.inputs["Emission Strength"])
    b=N.new("ShaderNodeBump");b.inputs["Strength"].default_value=.40;b.inputs["Distance"].default_value=.0035;K.new(hb,b.inputs["Height"]);K.new(b.outputs[0],p.inputs["Normal"])
    return m
def crin(name,c1,c2,rough=.30):
    m=bpy.data.materials.new(name);t=nt(m);N=t.nodes;K=t.links;out=N.new("ShaderNodeOutputMaterial");p=N.new("ShaderNodeBsdfPrincipled");K.new(p.outputs[0],out.inputs[0])
    g=N.new("ShaderNodeNewGeometry").outputs["Random Per Island"];r=N.new("ShaderNodeMix");r.data_type="RGBA";K.new(g,r.inputs[0]);r.inputs[6].default_value=(*c1,1);r.inputs[7].default_value=(*c2,1);K.new(r.outputs[2],p.inputs["Base Color"]);p.inputs["Roughness"].default_value=rough;p.inputs["Specular IOR Level"].default_value=.65;p.inputs["Sheen Weight"].default_value=.25;return m

# ---------- cheveux : des meches, chaque meche faite de cheveux fins ----------
def chevelure(X,mat,seed=4,meches=150,brins=34,ln=(.22,.42),wind=(0,0,0),grav=1.,raie=.012,souple=.16,vague=.010,epais=.0155,r=.00115,fous=160,arriere=0.):
    g=R(seed);wind=np.asarray(wind,float);c0=X(A3(0,.012,.004));ax=A3(.080,.102,.094);B=Bag();rep=np.stack([X(v)-X(A3(0,0,0)) for v in np.eye(3)],0)
    loc=lambda w:(w-c0)@rep.T
    def pousse(p,v,L,w0,m=34):
        pts=[X(p)];s=L/m
        for j in range(m):
            v=unit(v+(A3(0,0,-1)*grav+w0)*souple);q=pts[-1]+v*s;l=loc(q);rr=np.linalg.norm(l/ax)
            if rr<1: q=c0+(l/rr)@rep
            pts.append(q)
        return np.array(pts)
    t=np.linspace(0,1,35)
    def racine():
        while 1:
            a=g.uniform(-math.pi,math.pi);b=math.asin(g.uniform(-.25,1));d=A3(math.sin(a)*math.cos(b),math.cos(a)*math.cos(b),math.sin(b));p=A3(0,.012,.018)+d*A3(.071,.092,.083)
            if p[1]<-.028 and p[2]<.058: continue
            if p[2]<-.02 and p[1]<.02: continue
            return p,d
    def depart(p,d):
        s=1 if p[0]>raie else -1; l=d*.35+A3(s*.75*(1-.7*arriere),(.10 if p[1]<.02 else .55)+1.1*arriere,.10 if p[2]>.05 else -.4); return unit(X(l)-X(A3(0,0,0)))
    for i in range(meches):
        p,d=racine();L=g.uniform(*ln);w0=wind+g.normal(0,.16,3);P=pousse(p,depart(p,d),L,w0);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];u=np.cross(T,A3(.2,1,.1));u/=np.linalg.norm(u,axis=1)[:,None]+1e-9;w=np.cross(T,u)
        f,ph,ph2,am=g.uniform(2.2,4.2),g.uniform(0,6.3),g.uniform(0,6.3),vague*g.uniform(.6,1.5);P=P+(u*(np.sin(t*f*3.1+ph)-np.sin(ph))[:,None]+w*(np.cos(t*f*2.7+ph2)-np.cos(ph2))[:,None])*(am*t**.8)[:,None]
        ep=epais*g.uniform(.6,1.25);tw=g.uniform(-2.5,2.5)
        for k in range(brins):
            q=math.sqrt(g.random())*ep;a=g.uniform(0,6.3)+tw*t;pr=(.55+.65*np.sin(np.clip(t*1.15+.1,0,1)*math.pi)**.8)*(1-.72*t**2.2);e=int(g.uniform(24,35))
            Q=P+(u*np.cos(a)[:,None]+w*np.sin(a)[:,None]*.55)*(q*pr)[:,None]+(u*np.sin(t*g.uniform(14,26)+g.uniform(0,6))[:,None])*(.0011*t)[:,None]
            o=(Q-c0)@rep.T;rr=np.linalg.norm(o/(ax*.97),axis=1);Q=np.where((rr<1)[:,None],c0+(o/np.maximum(rr,1e-3)[:,None])@rep,Q)
            Q=Q[:e];tt=np.linspace(0,1,e);B.add(tube(Q,r*g.uniform(.7,1.35)*(1-.8*tt**4),4),g.random(),0)
    for i in range(fous):
        p,d=racine();P=pousse(p,unit(depart(p,d)+g.normal(0,.15,3)),g.uniform(ln[0]*.5,ln[1]*1.1),wind+g.normal(0,.40,3));P+=np.sin(t*g.uniform(5,14)+g.uniform(0,6))[:,None]*g.normal(0,1,3)*.006*t[:,None];B.add(tube(P,r*.62*(1-.8*t**3),3),g.random(),0)
    return B.mesh("cheveux",mat)

# ---------- le masque d'or, brise ----------
def masque(X,mat,coupe=None,seed=1,ex=.92,ez=.84,av=.012,nom="masque",cotes=None):
    """coupe : fonction u(-1 menton..1 front) -> limite v (-1..1) ; la partie v<limite reste (ou v>limite si cotes=-1)"""
    nu,nv=150,90;U=np.linspace(-1,1,nu);sg=cotes or 1
    lim=np.ones(nu) if coupe is None else np.clip(np.array([coupe(u) for u in U]),-1,1)
    VV=np.stack([np.linspace(-1,l,nv) for l in lim]);VV=VV*sg;UU=np.repeat(U[:,None],nv,1)
    wd=np.interp(U,[-1,-.9,-.6,-.2,.2,.6,.9,1],[.010,.030,.056,.078,.087,.082,.056,.03]);wd=np.convolve(np.pad(wd,9,mode="edge"),np.ones(19)/19,"valid")
    Ym=-(.078*(1-np.abs(VV)**2.3)*(1-.50*np.abs(UU)**3.2));n=np.exp(-(VV/.10)**2)*np.interp(UU,[-1,-.42,-.30,.10,.34,1],[0,0,1,.42,0,0]);Ym-=.015*n
    Ym-=.007*np.exp(-((UU-.20-.16*np.abs(VV)**1.5)/.055)**2)*np.clip(np.abs(VV)/.12,0,1)*(1-np.abs(VV)**4);Ym+=.013*np.exp(-((UU-.05)/.13)**2)*np.exp(-((np.abs(VV)-.46)/.26)**2)
    P=np.stack([VV*wd[:,None]*ex,Ym-.020-av,UU*.150*ez-.012],-1);P=X(P);i=np.arange(nu*nv).reshape(nu,nv);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    if sg<0: f=f[:,::-1]
    o=grid_mesh(nom,P.reshape(-1,3),f,mat,np.stack([UU,VV],-1).reshape(-1,2));m=o.modifiers.new("s","SOLIDIFY");m.thickness=.0045;m.offset=0;return o
def zigzag(base,amp,seed,n=13):
    g=R(seed);k=np.linspace(-1.02,1.02,n);v=base+g.uniform(-amp,amp,n);return lambda u:float(np.interp(u,k,v))
def eclats(mat,centre,etendue,n,taille,seed=3,vers=(0,0,0),nom="eclats",ep=.004):
    """morceaux de masque qui s'envolent : petites coques bombees aux bords casses"""
    g=R(seed);centre=np.asarray(centre,float);B=Bag();vers=np.asarray(vers,float)
    for i in range(n):
        m=g.integers(5,8);a=np.sort(g.uniform(0,6.283,m));s=g.uniform(*taille)*(1-.5*(i/n));k=np.linspace(0,2*np.pi,25);px=np.interp(k,np.r_[a-6.283,a,a+6.283],np.tile(np.cos(a)*g.uniform(.6,1.1,m),3));pz=np.interp(k,np.r_[a-6.283,a,a+6.283],np.tile(np.sin(a)*g.uniform(.6,1.1,m),3))
        q=np.linspace(0,1,7)[:,None];x=px*q;z=pz*q;y=.35*(x**2+z**2);P=np.stack([x,y,z],-1)*s
        for ax in "xyz":P=rot(P,ax,g.uniform(0,6.28))
        u=g.random()**.8;B.add(P+centre+vers*u+g.normal(0,1,3)*np.asarray(etendue)*(.25+u),g.random(),0)
    o=B.mesh(nom,mat);m=o.modifiers.new("s","SOLIDIFY");m.thickness=ep;return o
def pointe(B,p,d,L,r,courbe=(0,0,0),m=14):
    t=np.linspace(0,1,m);B.add(tube(np.asarray(p,float)+unit(d)*L*t[:,None]+np.asarray(courbe,float)*(t**2)[:,None],r*(1-t)**.8+.0003,8),0,0)
