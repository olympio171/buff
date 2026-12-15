"""La chute : le masque d'or se brise, l'humain apparait. blender -b --factory-startup -P dechu.py -- LARGEUR HAUTEUR ECHANTILLONS SORTIE.png [buste]"""
import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
from corps import *
from etre import plume
a=sys.argv[sys.argv.index("--")+1:]; W_,H_,SP,OUT=int(a[0]),int(a[1]),int(a[2]),a[3]; PORT=H_>W_
s=setup(W_,H_,SP,False); world((.05,.07,.13),.22)
bk=feather_mat("bk",(.020,.021,.030),(.045,.045,.060),(.008,.008,.012),trans=.12,rough=.38,sheen=.35,spec=.6,tipcol=(.62,.55,.48),edge=.86)
sk=peau("peau",(.70,.52,.43),fissure=(1,.62,.22),force=2.4,larg=.010,ech=13.,rough=.40); cl=simple_mat("cloth",(.095,.055,.085),.8,0,.2,.08,sheen=.6); hr=crin("crin",(.026,.016,.012),(.085,.052,.036)); gold=simple_mat("gold",(.93,.63,.25),.24,0,.5,.05,1.0)
iv=feather_mat("iv",(.88,.80,.68),(.95,.90,.82),(.50,.43,.42),trans=.45,sheen=.2)
RM=np.array(__import__("mathutils").Euler((math.radians(-14),math.radians(152),math.radians(18)),"YXZ").to_matrix()); monde=lambda *v:RM.T@np.array(v,float)   # direction du monde -> repere du corps
S=Sdf((-.72,-.62,-.20),(.78,.40,2.12),.0046); torse(S)
bras(S,(.188,-.01,1.445),(.40,-.13,1.27),(.53,-.33,1.07),(.575,-.40,.985),1,palm=(-.5,-.6,.3),curl=.22)
bras(S,(-.188,.0,1.460),(-.365,.03,1.665),(-.47,-.06,1.90),(-.485,-.10,2.0),-1,palm=(.3,-.9,.1),curl=.34)
jambe(S,(-.085,.01,.93),(-.135,-.09,.50),(-.11,.07,.085),(-.11,.0,-.07),-1); jambe(S,(.085,.0,.93),(.205,-.30,.60),(.155,.03,.315),(.14,.10,.165),1)
X=tete(S,(-.02,.005,1.708),rx=-.16,ry=-.14,rz=.20); S.mesh("body",sk); chevelure(X,hr,seed=5,meches=170,ln=(.30,.62),wind=monde(.95,.35,.60),grav=0.,souple=.13,vague=.020,epais=.017,arriere=.5,fous=120)
masque(X,gold,coupe=zigzag(-.10,.22,9),av=.014)
eclats(gold,X(A3(.05,-.12,.02)),(.05,.05,.05),34,(.010,.036),seed=4,vers=monde(.30,-.10,.62))
bpy.ops.mesh.primitive_uv_sphere_add(radius=.0122,location=X(A3(.029,-.0665,-.006)),segments=24,ring_count=16);bpy.context.object.data.materials.append(simple_mat("oeil",(.10,.06,.035),.08,0,.8))
# les dernieres plumes blanches s'envolent
g=R(77);B=Bag()
for i in range(38):
    L=g.uniform(.06,.16);F=feather(L,L*.17,g.uniform(-.35,.35),g.uniform(-.5,.5),.35,g,asym=.15,tip=.4)
    for ax in "xyz":F=rot(F,ax,g.uniform(0,6.28))
    B.add(F+A3(-.06,-.08,1.45)+monde(g.uniform(-.25,.45),g.uniform(-.25,.0),g.uniform(.1,1))*g.uniform(.12,1.5)+g.normal(0,.10,3),g.random(),1,.2)
B.mesh("duvet",iv)
skirt(cl,z0=1.0,z1=.70,r0=(.158,.118),r1=(.235,.20),nf=11,amp=.035,sway=(.02,.05))
ribbon([(.13,.02,.97),(.26,.16,.70),(.18,.30,.30),(.40,.34,-.10),(.22,.42,-.55),(.46,.45,-1.0),(.40,.5,-1.45)],.15,cl,seed=3,folds=4,amp=.05,up=(1,.2,.2))
ribbon([(-.13,.05,.95),(-.30,.20,.62),(-.24,.34,.22),(-.44,.36,-.2),(-.36,.42,-.7)],.085,cl,seed=9,folds=3,amp=.035,up=(1,.1,.1))
L5=((1,32,1),(.64,38,1),(.45,44,1),(.31,52,1),(.20,60,1))
wing("R",bk,(.08,.15,1.38),1,seed=31,width=.088,depth=(.02,-.02),sweep=.18,layers=L5,drop=.08,ruffle=1.7,arm=[(0,0),(.56,.22),(1.22,.10),(1.62,-.38)],ang=lambda u:2+52*u**1.2,length=lambda u:.74+1.05*math.sin(min(1,u*1.03)*math.pi*.60)**1.25)
wing("L",bk,(-.08,.15,1.38),-1,seed=47,width=.088,depth=(.02,.10),sweep=.1,layers=L5,drop=.22,ruffle=2.8,arm=[(0,0),(.42,.40),(.98,.40),(1.22,-.10)],ang=lambda u:-8+46*u**1.1,length=lambda u:.70+.98*math.sin(min(1,u)*math.pi*.6)**1.2)
for sd in(1,-1): wing("lo",bk,(sd*.08,.10,1.12),sd,seed=60+sd,width=.074,depth=(.04,.12),sweep=.1,layers=L5,drop=.1,ruffle=2,arm=[(0,0),(.32,.08),(.62,-.10),(.80,-.46)],ang=lambda u:-4+42*u,length=lambda u:.50+.70*u)
# aureole brisee
hm=em("hal",(1,.62,.26),3.2);c0=X(A3(0,.12,.10))
for t0,t1,off in((.3,2.5,A3(0,0,0)),(2.75,4.3,A3(-.07,-.05,.10)),(4.6,5.9,A3(.10,.04,.20))):
    th=np.linspace(t0,t1,70);B=Bag();B.add(tube(np.stack([np.cos(th)*.22,.10*np.sin(th*1.3),np.sin(th)*.22],-1)+c0+off,.0055,10),0,0);B.mesh("halo",hm)
piv=bpy.data.objects.new("piv",None);bpy.context.collection.objects.link(piv);piv.location=(0,0,1.15)
bpy.context.view_layer.update()
for o in list(bpy.data.objects):
    if o.type=="MESH": o.parent=piv;o.matrix_parent_inverse=piv.matrix_world.inverted()
CX=0 if PORT else 1.15
piv.location=(CX,0,1.0); piv.rotation_mode="YXZ"; piv.rotation_euler=(math.radians(-14),math.radians(152),math.radians(18))
# plumes perdues
g=R(12);B=Bag()
for i in range(80):
    L=g.uniform(.10,.30);F=feather(L,L*.13,g.uniform(-.25,.25),g.uniform(-.35,.35),.35,g,asym=.2,tip=.30);F=F-A3(0,0,L/2)
    for ax in "xyz":F=rot(F,ax,g.uniform(0,6.28))
    z=g.uniform(-.9,4.2);p=A3(CX+g.normal(0,.55+.36*max(0,z-.3)),g.uniform(-2.2,1.6),z);q=(g.random(),g.choice([0,0,0,1]))
    if p[1]<.4 and abs(p[0]-CX-.2)<1.0 and -.3<p[2]<2.2: continue
    B.add(F+p,q[0],0,q[1])
B.mesh("loose",bk)
sky(14,CX*.5,5.4,[(0,(1,.90,.72)),(.10,(.66,.60,.54)),(.26,(.20,.23,.30)),(.5,(.045,.06,.095)),(1,(.010,.012,.022))],st=.95,rad=10)
cloud("back",(0,3.6,1.8),(15,3.6,11),4.5,.60,.60,ring(CX*.5,5.4,1.7,3.6,.25),seed=7,hard=9,col=(.86,.90,1))
cloud("front",(0,.2,-1.5),(13,3.6,3.0),5,.9,.62,floor(-.95),seed=9,hard=8,col=(.8,.82,.95))
light("SPOT",(CX*.6+.4,1.6,8.2),(CX,.0,.9),5200,(1,.93,.82),.5,44)
light("AREA",(CX*.5,8,6.4),(CX,0,1.4),1500,(.95,.90,.84),2.2)
light("AREA",(CX-3.0,-5,4.6),(CX,0,1.0),170,(1,.86,.70),.8)
light("AREA",(CX+3.2,2.0,1.8),(CX,0,1.1),300,(.46,.60,1),1.6,vol=False)
light("AREA",(CX+.9,-2.6,-.6),(CX+.45,0,.45),26,(1,.80,.62),.5,vol=False)
light("AREA",(CX-1.0,-.6,-2.2),(CX,0,.8),80,(1,.45,.22),1.6,vol=False)
if len(a)>4: camera((CX+.22,-11,.5),(CX+.22,0,.72),150)
elif PORT: camera((0,-11,.9),(0,0,1.18),48)
else: camera((0,-10.5,.8),(0,0,1.12),47)
render(OUT)
