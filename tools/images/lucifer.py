import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
from sky import *
a=sys.argv[sys.argv.index("--")+1:]; W_,H_,SP,OUT=int(a[0]),int(a[1]),int(a[2]),a[3]; PORT=H_>W_
s=setup(W_,H_,SP,False); world((.06,.06,.10),.22)
CX=0 if PORT else -1.55
bk=feather_mat("bk",(.022,.021,.028),(.050,.044,.052),(.008,.008,.012),trans=.14,rough=.36,sheen=.35,spec=.6,tipcol=(.30,.17,.10),edge=.95)
sk=simple_mat("skin",(.50,.36,.285),.44,.10,.4,.05); cl=simple_mat("cloth",(.050,.030,.044),.8,0,.2,.08,sheen=.7); hr=simple_mat("hair",(.030,.020,.018),.36,0,.5); hn=simple_mat("horn",(.10,.075,.06),.35,0,.5,.3)
S=Sdf((-.95,-.62,.7),(.85,.35,1.95),.005); torso(S)
arm(S,(.190,.0,1.440),(.350,.02,1.215),(.43,-.10,1.00),(.455,-.14,.92),1,palm=(-.7,-.6,.1))
arm(S,(-.190,.0,1.440),(-.40,-.10,1.265),(-.60,-.30,1.345),(-.675,-.365,1.375),-1,palm=(.15,-.15,1))
X=head(S,(-.012,-.035,1.712),rx=.20,ry=-.06,rz=-.30); S.mesh("body",sk); hair(X,hr,n=950,ln=(.20,.40),wind=(.10,.10,.0))
# cornes
for sd in(1,-1):
    P=np.array([crom([X(A3(sd*.046,-.030,.070)),X(A3(sd*.082,-.052,.135)),X(A3(sd*.104,-.020,.205)),X(A3(sd*.078,.020,.268))],u) for u in np.linspace(0,1,40)]);t=np.linspace(0,1,40)
    B=Bag();B.add(tube(P,(.0175*(1-t)**.75+.001)*(1+.07*np.sin(t*70)),12),0,0);B.mesh("horn",hn)
skirt(cl,r1=(.36,.30),z1=-.45,sway=(.14,.16),nf=14,amp=.065,seed=6)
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
if len(a)>4: camera((CX-.3,-11,1.4),(CX-.3,0,1.50),150)
elif PORT: camera((0,-11,.95),(0,0,1.12),46)
else: camera((0,-10.5,.9),(0,0,1.14),47)
render(OUT)
