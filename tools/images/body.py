from lib import *
import openvdb as vdb
A3=lambda *p:np.array(p,float)
def rot(v,ax,a):
    v=np.asarray(v,float); c,s=math.cos(a),math.sin(a); x,y,z=v[...,0],v[...,1],v[...,2]
    if ax=="x": return np.stack([x,y*c-z*s,y*s+z*c],-1)
    if ax=="y": return np.stack([x*c+z*s,y,-x*s+z*c],-1)
    return np.stack([x*c-y*s,x*s+y*c,z],-1)
class Sdf:
    def __init__(s,lo,hi,h):
        s.lo=np.array(lo,float);s.h=h;s.n=np.ceil((np.array(hi)-s.lo)/h).astype(int)
        s.ax=[s.lo[i]+np.arange(s.n[i])*h for i in range(3)]; s.d=np.full(s.n,1.0,np.float32)
    def box(s,lo,hi,pad):
        sl=[]
        for i in range(3):
            a=int(max(0,np.floor((lo[i]-pad-s.lo[i])/s.h))); b=int(min(s.n[i],np.ceil((hi[i]+pad-s.lo[i])/s.h)+1)); sl.append(slice(a,max(a+1,b)))
        return tuple(sl),np.stack(np.meshgrid(*[s.ax[i][sl[i]] for i in range(3)],indexing="ij"),-1)
    def mixin(s,sl,d,k,sub=False):
        a=s.d[sl]
        if sub: d=-d; h=np.clip(.5-.5*(a-d)/k,0,1); s.d[sl]=a*(1-h)+d*h+k*h*(1-h)
        else: h=np.clip(.5+.5*(a-d)/k,0,1); s.d[sl]=a*(1-h)+d*h-k*h*(1-h)
    def ell(s,c,r,k=.02,R0=None,sub=False):
        c=np.asarray(c,float);r=np.asarray(r,float);m=r.max(); sl,P=s.box(c-m,c+m,k*2+.03); q=P-c
        if R0 is not None: q=q@R0
        k0=np.linalg.norm(q/r,axis=-1);k1=np.linalg.norm(q/(r*r),axis=-1); s.mixin(sl,(k0*(k0-1)/np.maximum(k1,1e-6)).astype(np.float32),k,sub)
    def cap(s,a,b,ra,rb,k=.02,sub=False):
        a=np.asarray(a,float);b=np.asarray(b,float);m=max(ra,rb); sl,P=s.box(np.minimum(a,b)-m,np.maximum(a,b)+m,k*2+.03)
        ba=b-a;t=np.clip(((P-a)@ba)/(ba@ba),0,1); s.mixin(sl,(np.linalg.norm(P-a-t[...,None]*ba,axis=-1)-(ra+(rb-ra)*t)).astype(np.float32),k,sub)
    def mesh(s,name,mat):
        g=vdb.FloatGrid(1.0); g.copyFromArray(s.d.astype(np.float32)); p,q=g.convertToQuads(isovalue=0.0)
        o=grid_mesh(name,p*s.h+s.lo,q[:,::-1].astype(int),mat);m=o.modifiers.new('sm','SMOOTH');m.factor=.5;m.iterations=3;return o
def axes(d,up=(0,-1,0)):
    """matrice dont la colonne 2 suit d (pour ellipsoides orientes)"""
    d=np.asarray(d,float);d/=np.linalg.norm(d);u=np.asarray(up,float);x=np.cross(u,d);x/=np.linalg.norm(x);y=np.cross(d,x);return np.stack([x,y,d],-1)
def muscle(S,a,b,r,off,at=.5,ln=.5,k=.015):
    a=np.asarray(a,float);b=np.asarray(b,float);d=b-a;L=np.linalg.norm(d);c=a+d*at+np.asarray(off); S.ell(c,(r,r*.9,L*ln*.5),k,axes(d))
def arm(S,sh,el,wr,ha,sd,palm=(0,-1,0)):
    sh,el,wr,ha=map(lambda q:np.asarray(q,float),(sh,el,wr,ha))
    S.ell(sh+A3(sd*.012,-.004,.0),(.062,.064,.078),.03,axes(sh-el)); S.cap(sh,el,.046,.036,.02)
    f=np.asarray(palm,float)
    muscle(S,sh,el,.036,f*.018,.55,.62); muscle(S,sh,el,.036,-f*.02,.45,.7)
    S.cap(el,wr,.037,.024,.02); muscle(S,el,wr,.034,f*.006+A3(sd*.008,0,0),.28,.62); muscle(S,el,wr,.03,-f*.008,.3,.6)
    hand(S,wr,ha,f,sd)
def hand(S,wr,ha,palm,sd,curl=.25):
    d=ha-wr;L=np.linalg.norm(d);d=d/L;n=palm-d*(palm@d);n/=np.linalg.norm(n);x=np.cross(n,d)
    c=wr+d*.05; S.cap(wr,c,.021,.024,.015); S.ell(c+d*.012,(.038,.016,.046),.015,np.stack([x,n,d],-1))
    for i in range(4):
        o=(i-1.5)*.0195; b=c+d*(.048-.006*abs(i-1.3))+x*o; ln=(.034,.04,.038,.03)[i]; e=b
        dr=d+x*(i-1.5)*.10; 
        for j in range(3):
            dr=dr+n*curl*(.35+.25*i*.5); dr/=np.linalg.norm(dr); q=e+dr*ln*(1,.72,.55)[j]; S.cap(e,q,.0095-.001*j,.0088-.001*j,.004); e=q
    s0=c-d*.02+x*(-.03); e=s0+(d*.5-x*.8+n*.3)*.04; S.cap(s0,e,.013,.011,.008); S.cap(e,e+(d*.85-x*.4+n*.25)*.034,.0105,.0085,.004)
def leg(S,hip,kn,an,toe,sd):
    hip,kn,an,toe=map(lambda q:np.asarray(q,float),(hip,kn,an,toe))
    S.cap(hip,kn,.085,.052,.03); muscle(S,hip,kn,.062,(sd*.02,-.03,0),.45,.75,.02); muscle(S,hip,kn,.05,(-sd*.03,-.015,0),.62,.5,.02); muscle(S,hip,kn,.06,(0,.035,0),.45,.75,.02); muscle(S,hip,kn,.034,(-sd*.026,-.032,0),.83,.22,.012); muscle(S,hip,kn,.03,(sd*.03,-.03,0),.79,.22,.012)
    S.ell(kn+A3(0,-.038,.0),(.03,.022,.034),.014); S.cap(kn,an,.047,.028,.02)
    muscle(S,kn,an,.045,(sd*.012,.03,0),.28,.55,.015); muscle(S,kn,an,.042,(-sd*.018,.028,0),.32,.55,.015); muscle(S,kn,an,.026,(sd*.018,-.018,0),.4,.7,.015)
    S.ell(an+A3(sd*.02,.0,.0),(.013,.014,.016),.01); S.ell(an+A3(-sd*.022,.0,.006),(.013,.014,.016),.01)
    d=toe-an; S.cap(an,an+A3(0,.03,-.045),.03,.03,.02); S.cap(an+d*.12,an+d*.72,.032,.026,.025)
    f=d/np.linalg.norm(d); x=np.cross(f,(0,0,1.)); nn=np.linalg.norm(x); x=x/nn if nn>.2 else A3(1,0,0)
    for i in range(5):
        b=an+d*.7+x*(-sd)*(i-2)*-.018; S.cap(b,b+f*(.05-.005*i),.0135-.0016*i,.0115-.0014*i,.006)
def torso(S,f=lambda p:p):
    """f : deformation/pose appliquee aux centres"""
    e=lambda c,r,k=.02,R0=None,sub=False:S.ell(f(A3(*c)),r,k,R0,sub); q=lambda a,b,ra,rb,k=.02,sub=False:S.cap(f(A3(*a)),f(A3(*b)),ra,rb,k,sub)
    e((0,.005,1.31),(.148,.105,.185),.04); e((0,.0,1.12),(.120,.084,.17),.06); e((0,.012,.95),(.150,.105,.11),.06)
    for s in(1,-1):
        e((s*.085,-.005,1.435),(.10,.072,.055),.05)
        e((s*.072,-.066,1.372),(.086,.042,.064),.030,axes((s*.9,.25,.42))); e((s*.125,-.050,1.405),(.055,.036,.045),.035)
        q((s*.135,.035,1.37),(s*.098,.028,1.13),.056,.034,.05); e((s*.07,.080,1.36),(.065,.03,.10),.035)
        q((s*.015,.045,1.56),(s*.165,.015,1.478),.040,.034,.04)
        q((s*.018,-.062,1.462),(s*.165,-.022,1.490),.010,.011,.022)
        for z,w,y in((1.232,.037,-.074),(1.168,.036,-.072),(1.104,.035,-.067)): e((s*.034,y,z),(w,.019,.032),.016)
        e((s*.032,-.056,1.015),(.038,.022,.062),.03)
        e((s*.100,-.020,1.05),(.038,.055,.085),.045)
        for i in range(4): e((s*(.122-.005*i),-.050+.004*i,1.275-.034*i),(.024,.024,.015),.022,axes((s*.6,-.4,-.55)))
        e((s*.075,-.1085,1.348),(.0075,.004,.0075),.004)
    q((0,-.128,1.44),(0,-.112,1.08),.010,.007,.030,True); e((0,-.090,1.075),(.006,.012,.009),.010,None,True)
    q((0,.012,1.46),(0,.002,1.60),.056,.050,.04)
    for s in(1,-1): q((s*.048,.012,1.625),(s*.012,-.056,1.478),.012,.010,.018)
def head(S,c,rx=0,ry=0,rz=0):
    """tete ; c = centre du crane ; rx penche vers l'avant (+)"""
    c=np.asarray(c,float)
    def X(p): p=rot(np.asarray(p,float),"x",rx); p=rot(p,"y",ry); p=rot(p,"z",rz); return p+c
    M=np.stack([X(v)-c for v in np.eye(3)],-1)
    e=lambda p,r,k=.012,sub=False:S.ell(X(p),r,k,M,sub); q=lambda a,b,ra,rb,k=.008,sub=False:S.cap(X(a),X(b),ra,rb,k,sub)
    e((0,.012,.015),(.073,.092,.082),.02); e((0,-.028,-.042),(.054,.058,.068),.03); e((0,-.052,-.098),(.026,.024,.018),.02)
    for s in(1,-1):
        q((s*.056,.0,-.055),(s*.016,-.055,-.105),.013,.013,.02); e((s*.042,-.056,-.038),(.020,.018,.014),.014)
        e((s*.029,-.086,-.004),(.017,.014,.0105),.010,True); e((s*.029,-.069,-.006),(.0135,.0125,.0115),.003)
        q((s*.012,-.084,.013),(s*.046,-.066,.013),.008,.006,.01); q((s*.016,-.0815,-.0105),(s*.041,-.0715,-.0085),.0028,.002,.003)
        e((s*.0095,-.092,-.044),(.0075,.009,.0065),.005); e((s*.073,.010,-.018),(.008,.017,.028),.006)
    q((0,-.082,.012),(0,-.104,-.036),.0075,.0105,.010); e((0,-.1,-.042),(.0105,.010,.008),.006)
    e((0,-.084,-.0655),(.0195,.010,.0048),.004); e((0,-.083,-.0745),(.0165,.010,.0056),.004); q((-.021,-.092,-.0700),(.021,-.092,-.0700),.0014,.0014,.003,True)
    return X
def tube(P,r,seg=7):
    P=np.asarray(P,float);n=len(P);r=np.broadcast_to(r,(n,)); t=np.gradient(P,axis=0);t/=np.linalg.norm(t,axis=1)[:,None]+1e-9
    u=np.cross(t,A3(.3,.9,.2));u/=np.linalg.norm(u,axis=1)[:,None]+1e-9;w=np.cross(t,u);a=np.linspace(0,2*np.pi,seg+1)
    return P[:,None]+r[:,None,None]*(np.cos(a)[None,:,None]*u[:,None]+np.sin(a)[None,:,None]*w[:,None])
def hair(X,mat,seed=4,n=760,ln=(.16,.34),wind=(0,.02,0),grav=1.0,r=.0042,part=.75,spread=0.):
    g=R(seed);B=Bag();wind=np.asarray(wind,float)
    for i in range(n):
        a=g.uniform(-3.14,3.14);b=math.asin(g.uniform(.0,1))     # azimut (0=arriere), elevation
        d=A3(math.sin(a)*math.cos(b),math.cos(a)*math.cos(b),math.sin(b))
        p=A3(0,.012,.018)+d*A3(.076,.095,.086)
        if p[1]<-.035 and p[2]<.066: continue
        L=g.uniform(*ln);m=26;pts=[X(p)];v=(X(p+d)-X(p))*.18+(X(p+A3(np.sign(p[0]-.012)*part,.55 if p[1]<.03 else .1,-.1*(part>.3)))-X(p))*.8;v/=np.linalg.norm(v);ph=g.uniform(0,6.3);w0=wind+g.normal(0,1,3)*spread;c0=X(A3(0,.012,.0))
        clump=round(a*3.2)+10*round(b*3); gg=R(abs(int(clump))+7); f=gg.uniform(16,26); ph=gg.uniform(0,6.3)+g.normal(0,.25); am=gg.uniform(.006,.015)
        for j in range(m):
            s=L/m; v=v+A3(0,0,-1)*grav*.16+w0*.22; v/=np.linalg.norm(v); q=pts[-1]+v*s
            o=q-c0;rr=np.linalg.norm(o/A3(.083,.103,.095))
            if rr<1 : q=c0+o/rr
            pts.append(q)
        pts=np.array(pts);t=np.linspace(0,1,m+1);side=np.cross(np.gradient(pts,axis=0),A3(0,1,0));side/=np.linalg.norm(side,axis=1)[:,None]+1e-9
        pts=pts+side*(np.sin(t*f*L*3.2+ph)*am*t**.7)[:,None]+A3(0,1,0)*(np.cos(t*f*L*3.2+ph)*am*.8*t**.7)[:,None]
        B.add(tube(pts,r*(1-.75*t**3)*g.uniform(.7,1.3),5),g.random(),0)
    return B.mesh("hair",mat)
def skirt(mat,z0=1.0,z1=-.12,r0=(.160,.118),r1=(.34,.26),nf=15,seed=2,sway=(0,0),twist=.5,amp=.05,nz=200,na=520,flare=1.3,name="skirt",center=(0,.01)):
    g=R(seed);a=np.linspace(0,2*np.pi,na);t=np.linspace(0,1,nz);A,TT=np.meshgrid(a,t); ph=g.uniform(0,6.3,6)
    e=TT**flare;rx=r0[0]+(r1[0]-r0[0])*e;ry=r0[1]+(r1[1]-r0[1])*e
    w=A+twist*TT*np.sin(A+ph[0])*.6+.18*np.sin(TT*4+A*2+ph[1])
    f1=1-np.abs(np.sin(w*nf/2+ph[2]+1.2*np.sin(TT*2.2+ph[3])))**.75; f2=1-np.abs(np.sin(w*nf*.82+ph[4]+TT*3))**.8
    D=amp*(.12+.88*TT**.8)*(f1*1.0+f2*.45-.6)+.012*np.sin(A*5+TT*14+ph[5])*(1-TT)
    D+=.018*np.exp(-((TT-.03)/.05)**2)+.010*np.sin(A*2+TT*60)*np.exp(-(TT/.12)**2)
    x=center[0]+np.cos(A)*(rx+D)+sway[0]*TT**1.6;y=center[1]+np.sin(A)*(ry+D)+sway[1]*TT**1.6;z=z0+(z1-z0)*TT+.02*np.sin(A*3+ph[1])*TT+.02*np.cos(A+.6)*(1-TT)
    P=np.stack([x,y,z],-1);B=Bag();B.add(P,0,0);o=B.mesh(name,mat);m=o.modifiers.new("s","SOLIDIFY");m.thickness=.006;return o
def ribbon(path,width,mat,seed=1,folds=5,amp=.03,n=260,nw=44,up=(0,0,1),name="rib"):
    g=R(seed);ph=g.uniform(0,6.3,5);P=np.array([crom(path,u) for u in np.linspace(0,1,n)]);t=np.gradient(P,axis=0);t/=np.linalg.norm(t,axis=1)[:,None];u=np.asarray(up,float)-t*(t@np.asarray(up,float))[:,None];u/=np.linalg.norm(u,axis=1)[:,None]+1e-9;w=np.cross(t,u)
    s=np.linspace(-1,1,nw)[None,:];q=np.linspace(0,1,n)[:,None];W=width*(.55+.45*np.sin(q*np.pi))*(1+.2*np.sin(q*9+ph[0]))*np.clip((1.02-q)/.30,0,1)**.7
    D=amp*((1-np.abs(np.sin(s*folds+1.4*np.sin(q*7+ph[1])+ph[2]))**.75)+.5*np.sin(q*22+s*2+ph[3])*.5)
    X=P[:,None]+u[:,None]*(s*W)[...,None]+w[:,None]*D[...,None];B=Bag();B.add(X,0,0);o=B.mesh(name,mat);m=o.modifiers.new("s","SOLIDIFY");m.thickness=.004;return o
