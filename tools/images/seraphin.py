"""blender -b --factory-startup -P seraphin.py -- LARGEUR HAUTEUR ECHANTILLONS SORTIE.png [plein|aile|buste]"""
import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
from etre import *
a=sys.argv[sys.argv.index("--")+1:]; W_,H_,SP,OUT=int(a[0]),int(a[1]),int(a[2]),a[3]; PORT=H_>W_; CAD=a[4] if len(a)>4 else "plein"
s=setup(W_,H_,SP,False); world((.08,.09,.14),.25)
etre(); ciel()
if CAD=="buste": camera((0,-10.5,1.45),(0,0,1.52),185)
elif CAD=="aile": camera((2.3,-10.5,1.2),(1.16,0,1.62),132)
elif PORT: camera((0,-11,.95),(0,0,1.02),48)
else: camera((0,-10.5,.9),(0,0,1.02),47)
render(OUT)
