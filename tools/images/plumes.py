"""Les plumes qui tombent (assets/vie.js) : 4 blanches en haut, 4 noires en bas, fond transparent.
blender -b --factory-startup -P plumes.py -- SORTIE.webp"""
import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
from body import *
OUT=sys.argv[sys.argv.index("--")+1]; CW,CH=176,264
s=setup(CW*4,CH*2,200,True); world((.50,.44,.38),.60)
iv=feather_mat("iv",(.93,.84,.70),(.98,.93,.84),(.66,.53,.42),trans=.45,sheen=.2)
bk=feather_mat("bk",(.008,.008,.012),(.018,.018,.026),(.003,.003,.005),trans=.05,rough=.34,sheen=.10,spec=.55)
ti=(simple_mat("tige",(.90,.78,.60),.5,0,.4),simple_mat("tigen",(.045,.042,.050),.35,0,.6))
def tourne(P,ax,a):
    i,j={"x":(1,2),"y":(2,0),"z":(0,1)}[ax]; Q=P.copy(); c,n=math.cos(a),math.sin(a); Q[...,i]=P[...,i]*c-P[...,j]*n; Q[...,j]=P[...,i]*n+P[...,j]*c; return Q
for r,m in enumerate((iv,bk)):
    g=R(8); B=Bag(); Q=Bag()
    for i,(b,c,k,y,w,tp) in enumerate(((.20,.12,.40,.22,.205,.62),(-.34,-.16,.46,-.30,.185,.55),(.42,.22,.42,.40,.175,.66),(-.14,.26,.55,-.45,.225,.50))):
        L=1.06; o=np.array([(i-1.5)*1.0,0,(.5-r)*1.5]); mil=np.array([b*L*.33,0,L*.42])
        F=feather(L,w,b,c,k,g,asym=.26,tip=tp); z=np.linspace(-.20,.94,40); t=np.clip(z,0,1)
        axe=np.stack([b*L*t**2-.10*b*np.clip(-z,0,1),c*L*t**2-.012,z*L],-1)      # la tige depasse sous la plume
        duv=[]
        for q in range(34):                                                          # duvet a la base
            h=g.uniform(-.02,.20); sd=g.choice([-1,1]); l=g.uniform(.07,.15); u=np.linspace(0,1,9)[:,None]
            duv.append(np.array([b*L*max(h,0)**2,0,h*L])+u*l*np.array([sd*.86,g.uniform(-.3,.3),.42])+u**2*l*np.array([0,0,-.35+g.normal(0,.15)]))
        f=lambda P:tourne(tourne(P-mil,"z",y),"x",.10)+o
        B.add(f(F),g.random(),0,.2); Q.add(tube(f(axe),.0125*(1-np.linspace(0,1,40))**.6+.002,8),0,0)
        for P in duv: Q.add(tube(f(P),.0042*(1-np.linspace(0,1,9))+.0008,5),0,0)
    B.mesh("p",m); Q.mesh("t",ti[r])
c=camera((0,-10,0),(0,0,0)); c.data.type="ORTHO"; c.data.ortho_scale=4.0
light("AREA",(-3,-5,5),(0,0,0),600,(1,.90,.74),1.4); light("AREA",(4,3,3),(0,0,0),420,(.92,.90,1),2); light("AREA",(3,-4,-3),(0,0,0),70,(.8,.8,1),3)
t=OUT+".png"; render(t); im=bpy.data.images.load(t)
s.view_settings.view_transform="Standard"; s.view_settings.look="None"; s.render.image_settings.file_format="WEBP"; s.render.image_settings.quality=88; s.render.image_settings.color_mode="RGBA"
im.save_render(OUT,scene=s); print("OK",OUT,os.path.getsize(OUT)//1024,"Ko")
