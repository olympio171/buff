"""Lucifer, mi-ange mi-demon. blender -b --factory-startup -P porteur.py -- LARGEUR HAUTEUR ECHANTILLONS SORTIE.png [buste]"""
import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
from corps import *
a=sys.argv[sys.argv.index("--")+1:]; W_,H_,SP,OUT=int(a[0]),int(a[1]),int(a[2]),a[3]; PORT=H_>W_; CAD=a[4] if len(a)>4 else ""
s=setup(W_,H_,SP,False); world((.06,.06,.10),.22)
CX=0 if PORT else -1.55
bk=feather_mat("bk",(.022,.021,.028),(.050,.044,.052),(.008,.008,.012),trans=.14,rough=.36,sheen=.35,spec=.6,tipcol=(.30,.17,.10),edge=.95)
sk=peau("peau",(.62,.45,.36),sombre=(.020,.016,.017),bord=(1.0,.10,-.166),force=11.,rough=.40,larg=.016,ech=13.,fissure=(1,.30,.06))
cl=simple_mat("cloth",(.050,.030,.044),.8,0,.2,.08,sheen=.7); hr=crin("crin",(.020,.013,.011),(.060,.036,.026)); hn=simple_mat("horn",(.050,.036,.030),.30,0,.6,.5); gold=simple_mat("gold",(.93,.63,.25),.24,0,.5,.05,1.0); ong=simple_mat("ongle",(.012,.010,.011),.18,0,.6)
S=Sdf((-.95,-.62,.78),(.75,.30,1.95),.0042); torse(S); gr=[]
bras(S,(-.188,.0,1.445),(-.40,-.10,1.265),(-.60,-.30,1.345),(-.675,-.365,1.375),-1,palm=(.15,-.15,1),curl=.45)
bras(S,(.188,.0,1.445),(.350,.02,1.215),(.43,-.10,1.00),(.455,-.14,.92),1,palm=(-.7,-.6,.1),curl=.40,griffes=gr)
X=tete(S,(-.012,-.030,1.712),rx=.05,ry=-.06,rz=-.24); S.mesh("body",sk)
B=Bag()
for p,d,n in gr: pointe(B,p,d,.040,.0068,n*.012)
B.mesh("griffes",ong)
chevelure(X,hr,seed=8,meches=190,ln=(.28,.50),wind=(.10,.16,0),grav=1.,vague=.012,arriere=1.)
# visage : moitie de masque d'or cote ange, oeil de braise cote demon
masque(X,gold,coupe=zigzag(.16,.17,5),av=.014)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.0126,location=X(A3(.029,-.0668,-.006)),segments=24,ring_count=16);bpy.context.object.data.materials.append(em("oeil",(1,.40,.10),16))
# cornes : longues, torsadees, baguees d'or
for sd in(1,-1):
    K=[A3(sd*.040,-.026,.066),A3(sd*.096,-.050,.120),A3(sd*.158,-.030,.190),A3(sd*.168,.030,.285),A3(sd*.108,.050,.372),A3(sd*.060,.020,.415)]
    t=np.linspace(0,1,150);P=np.array([X(crom(K,u)) for u in t]);B=Bag();B.add(tube(P,(.0245*(1-t)**.72+.0008)*(1+.10*np.abs(np.sin(t*62))**.6*(1-t)),18),0,0);B.mesh("corne",hn)
    B=Bag()
    for u in(.10,.135,.30):
        i=int(u*149);T=unit(P[i+1]-P[i-1]);ux=unit(np.cross(T,A3(0,1,.2)));w=np.cross(T,ux);th=np.linspace(0,2*np.pi,48);rr=.0245*(1-u)**.72*1.10;B.add(tube(P[i]+rr*(np.cos(th)[:,None]*ux+np.sin(th)[:,None]*w),.0030,8),0,0)
    B.mesh("bague",gold)
# parure : gorgerin d'or brise, ceinture, bracelet
B=Bag();th=np.linspace(-math.pi*.98,.02*math.pi,120)
for k in range(5):
    fr=np.maximum(0,-np.sin(th));P=np.stack([np.cos(th)*(.086+.019*k),-.020+np.sin(th)*(.070+.0185*k),1.520-.011*k-(.010+.0195*k)*fr**1.5],-1);e=(120,104,112,92,84)[k];B.add(tube(P[:e],(.0060,.0036,.0050,.0034,.0046)[k],8),0,0)
B.mesh("gorgerin",gold)
B=Bag();th=np.linspace(0,2*np.pi,160)
for z,r in((1.004,.0085),(.984,.0046),(1.022,.0046)): B.add(tube(np.stack([np.cos(th)*.166,.010+np.sin(th)*.124,z+.010*np.cos(th*2)+0*th],-1),r,10),0,0)
el,wr=A3(-.40,-.10,1.265),A3(-.60,-.30,1.345);T=unit(wr-el);ux=unit(np.cross(T,A3(0,0,1)));w=np.cross(T,ux)
for u in(.70,.74,.78,.82): rr=.0335-.016*u*.6+.002;B.add(tube(el+(wr-el)*u+rr*(np.cos(th)[:,None]*ux+np.sin(th)[:,None]*w),.0040,8),0,0)
B.mesh("ceinture",gold)
skirt(cl,r1=(.36,.30),z1=-.45,sway=(.14,.16),nf=14,amp=.065,seed=6)
ribbon([(-.02,-.135,1.00),(-.07,-.17,.80),(-.02,-.21,.55),(.06,-.25,.25),(.04,-.27,-.1)],.060,cl,seed=14,folds=4,amp=.022,up=(1,.1,0))
L5=((1,34,1),(.64,40,1),(.45,46,1),(.31,54,1),(.20,62,1))
for sd in(1,-1):
    wing("up",bk,(sd*.08,.18,1.40),sd,seed=73+sd,width=.092,depth=(.04,.02),sweep=.08,layers=L5,ruffle=1.4,drop=.04,arm=[(0,0),(.36,.52),(.92,1.02),(1.36,1.06)],ang=lambda u:14+74*u**1.25,length=lambda u:.80+1.10*math.sin(min(1,u*1.02)*math.pi*.60)**1.2)
    wing("lo",bk,(sd*.08,.10,1.14),sd,seed=83+sd,width=.082,depth=(0,-.06),sweep=-.1,layers=L5,ruffle=1.6,arm=[(0,0),(.36,.08),(.72,-.10),(.84,-.46)],ang=lambda u:-4+42*u,length=lambda u:.64+.80*u)
# le fruit
F=Sdf((-.85,-.52,1.36),(-.62,-.28,1.60),.0022); c=A3(-.735,-.405,1.462)
for k in range(5):
    q=k/5*6.283; F.ell(c+A3(math.cos(q)*.013,math.sin(q)*.013,0),(.040,.040,.043),.012)
F.ell(c+A3(0,0,.052),(.013,.013,.018),.016,None,True)
ap=simple_mat("apple",(.86,.50,.16),.22,0,.6,0,.55); b=[n for n in ap.node_tree.nodes if n.type=="BSDF_PRINCIPLED"][0]; b.inputs["Emission Color"].default_value=(1,.55,.18,1); b.inputs["Emission Strength"].default_value=.55
F.mesh("apple",ap); B=Bag();B.add(tube(np.array([crom([c+A3(0,0,.034),c+A3(.003,0,.060),c+A3(.014,-.004,.078)],u) for u in np.linspace(0,1,14)]),.0028,8),0,0);B.mesh("stem",hn)
for o in list(bpy.data.objects):
    if o.type=="MESH": o.location.x+=CX
# eclipse
EX=CX*2.33; EZ=4.96
sky(14,EX,EZ,[(0,(.006,.006,.009)),(.148,(.010,.008,.010)),(.153,(1,.88,.66)),(.172,(.98,.66,.38)),(.25,(.46,.27,.18)),(.42,(.15,.10,.10)),(.66,(.035,.034,.05)),(1,(.010,.011,.020))],st=1.15,rad=10)
cloud("back",(0,3.6,1.8),(15,3.6,11),4.5,.60,.62,ring(CX*1.2,2.5,2.9,2.5,.32),seed=31,hard=9,col=(.92,.86,.86))
cloud("front",(0,.1,-1.0),(13,3.6,3.4),6,.92,.60,floor(-.15),seed=12,hard=9,col=(.86,.82,.86))
light("AREA",(EX,9,5.0),(CX,0,1.6),1500,(1,.70,.42),2.2)
light("POINT",(CX-.735,-.50,1.60),(0,0,1),5,(1,.66,.32),.05,vol=False)
light("AREA",(CX-3.0,-4.8,4.4),(CX,0,1.4),150,(1,.84,.68),.8)
light("AREA",(CX+3.4,-1.2,2.6),(CX,0,1.4),190,(.46,.58,1),1.6,vol=False)
light("AREA",(CX-.6,-3.6,1.9),(CX,0,1.45),16,(1,.80,.62),.5,vol=False)
light("AREA",(CX+1.5,-1.4,1.7),(CX+.1,0,1.4),15,(.50,.62,1),.4,vol=False)
if CAD=="buste": camera((CX-.1,-11,1.45),(CX-.1,0,1.53),185)
elif PORT: camera((0,-11,.95),(0,0,1.12),46)
else: camera((0,-10.5,.9),(0,0,1.14),47)
render(OUT)
