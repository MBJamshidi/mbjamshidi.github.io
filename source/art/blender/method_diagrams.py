"""Three-dimensional, conceptual method schematics. No plotted results or measured data."""
import sys
sys.path.insert(0, ".")
from kit import *
import json, sys
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi

PATHS=[]; LABELS=[]
def path(pts, kind="twin", rad=.024):
    m={"twin":"cy","measured":"amber","expert":"vio"}[kind]
    pts=[V(p) for p in pts]
    tube(pts,rad,m,res=4)
    PATHS.append((kind,pts))
def label(t,p):
    LABELS.append((t,V(p)))
def pad(p,w=1.1,d=.8):
    box(p,(w,d,.16),"base",bev=.10)
def node(p,m="glowC",r=.115):
    sph(p,r,m,q=3)
def net3d(center=(0,0,1.45),s=1,cols=4):
    c=V(center); P=[]
    for i,n in enumerate([3,5,5,2][:cols]):
        x=(i-(cols-1)/2)*.87
        p=[]
        for j in range(n):
            z=(j-(n-1)/2)*.39
            y=.33*sin((j+1)*1.6+i)
            p.append(c+s*V((x,y,z)))
        P.append(p)
    edge=mat("neural_edges","#73B7C3" if k.light else "#348EA3",.35,0,.2,alpha=.72)
    multi([[a,b] for A,B in zip(P,P[1:]) for a in A for b in B],.010*s,edge,res=2)
    for i,L in enumerate(P):
        for p in L:
            node(p,"glowA" if i==0 else "glowC",.105*s)
    return P
def module(p,kind="gateway"):
    x,y,z=p
    pad((x,y,z-.30),1.1,.86)
    box((x,y,z),(0.95,.65,.48),"navy",bev=.08)
    box((x,y-.335,z+.05),(.72,.025,.26),"black",bev=.01)
    for i in range(4):
        sph((x-.22+.14*i,y-.36,z+.06),.035,"glowA" if i%2 else "glowC",q=2)
def bust(p,s=1):
    x,y,z=p
    pad((x,y,z-.45),.95,.9)
    sph((x,y,z+.34*s),.23*s,"vio",q=4)
    sph((x,y,z-.05*s),.32*s,"vio",(.92,.65,1.1),q=4)
    box((x,y,z-.3*s),(.56*s,.42*s,.12*s),"vio",bev=.06)
def grid(p,s=1):
    x,y,z=p
    box((x,y,z),(1.1*s,.88*s,.09),"glassC",bev=.04)
    multi([[V((x-.5*s+i*.2*s,y-.4*s,z+.055)),V((x-.5*s+i*.2*s,y+.4*s,z+.055))] for i in range(6)]+[[V((x-.5*s,y-.4*s+i*.16*s,z+.055)),V((x+.5*s,y-.4*s+i*.16*s,z+.055))] for i in range(6)],.009,"cy",res=2)
def pai():
    module((-3.15,-.8,.72))
    grid((-3.2,.8,.45),1)
    bust((-3.1,2.1,.7),.9)
    box((0,0,1.42),(3.1,1.32,2.15),film("modelglass","#BCE6EB","#48B7CB",.16,r=.2),bev=.14)
    net3d((0,0,1.4),.95)
    module((3.2,0,.75))
    path([(-2.55,-.8,.72),(-1.9,-.8,.72),(-1.65,-.5,1.0)],"measured")
    path([(-2.65,.8,.49),(-1.8,.8,.49),(-1.45,.5,1.17)],"twin")
    path([(-2.6,2.1,.75),(-1.65,1.8,.75),(-1.25,.7,1.75)],"expert")
    path([(1.55,-.18,1.35),(2.25,-.18,1.35),(2.67,0,.75)],"twin")
    label("Data",(-3.15,-1.28,.22));label("Physics",(-3.2,.85,.88));label("Expert",(-3.1,2.1,1.45));label("Digital twin",(0,0,2.8));label("Prediction",(3.2,-.55,.22))
def pinn():
    P=net3d((-1.45,0,1.55),1.22)
    for x in (-3.0,-1.95,-.9,.15):
        box((x,0,.48),(.7,.95,.12),"base",bev=.04)
    box((2.7,0,1.35),(1.7,.7,1.52),film("residual","#B8E4E8","#1E87A2",.38,r=.25),bev=.12)
    grid((2.7,-.1,.63),1.2)
    for j in range(4):
        z=.95+.26*j
        tube([(2.1,-.39,z),(2.35,-.39,z+.05),(2.62,-.39,z-.06),(3.24,-.39,z+.04)],.018,"cy",res=3)
    path([P[-1][0],(1.25,0,1.55),(1.85,0,1.35)],"twin")
    path([(2.7,-.1,.55),(2.7,-1.25,.22),(-2.9,-1.25,.22),(-2.9,0,.9)],"twin",.018)
    label("Inputs (x, t)",(-3.15,-.65,.15));label("Differentiable model",(-1.25,0,2.72));label("PDE residual",(2.7,0,2.4));label("Loss feedback",(.05,-1.65,.12))
def hinn():
    bust((-3.2,0,1.2),1.3)
    p=V((-1.55,0,1.25))
    cyl(p+V((0,.20,0)),p+V((0,-.10,0)),.58,"base",n=64,bev=.04)
    tube([p+V((.46*cos(t),-.13,.46*sin(t))) for t in [i*pi/30 for i in range(31)]],.06,"vio")
    tube([p+V((0,-.18,0)),p+V((-.17,-.18,.35))],.035,"dark")
    P=net3d((1.7,0,1.45),1.05)
    path([(-2.57,0,1.25),(-2.2,0,1.25)],"expert")
    path([(-.96,0,1.25),(-.33,.0,1.25),P[0][1]],"expert")
    path([P[-1][0],(3.6,0,1.45)],"twin")
    label("Expert",(-3.2,-.5,.12));label("Trust weight",(-1.55,-.5,.35));label("Learned model",(1.7,0,2.65))
def iot():
    for j,(x,y) in enumerate([(-3.2,-1.45),(-3.1,0),(-3.0,1.45),(-1.9,1.65)]):
        pad((x,y,.18),.65,.65)
        cyl((x,y,.25),(x,y,.72),.23,"steel",bev=.05)
        node((x,y,.78),"glowA",.09)
        path([(x,y,.55),(-1.1,y*.5,.45),(-.65,0,.62)],"measured",.016)
    module((0,0,.75))
    for t in [-.3,0,.3]: cyl((0.18+t,-.05,1),(0.18+t,-.05,1.45),.025,"steel")
    for p,r in [((2.65,0,1.4),.72),((3.18,.1,1.25),.63),((2.10,-.05,1.15),.49)]:
        sph(p,r,film("cloudbody","#BAE8EE","#3EAFC6",.42,r=.22),q=4)
    net3d((2.66,0,1.34),.42)
    path([(.55,0,.75),(1.38,0,.9),(1.9,0,1.12)],"twin")
    label("Sensor nodes",(-2.9,-1.9,.14));label("Gateway",(0,-.65,.12));label("Connected twin",(2.65,-.6,2.3))
def iiot():
    # Three industrial devices share a telemetry bus; a distinct edge box exchanges signals.
    pad((-2.7,.5,.12),1.5,1.1); cyl((-3.22,.5,.65),(-2.22,.5,.65),.45,"steel",bev=.04)
    cyl((-2.2,.5,.65),(-1.93,.5,.65),.13,"amber")
    pad((0,.8,.12),1.35,1.12)
    a=V((-.25,.8,.4));b=V((-.25,.8,1.45));c=V((.68,.8,1.78));d=V((.96,.8,.88))
    for u,v in zip([a,b,c],[b,c,d]): cyl(u,v,.15,"amber",bev=.03)
    for p in [a,b,c,d]: sph(p,.20,"gun",q=3)
    pad((2.75,.8,.12),1.62,1.24)
    box((2.75,.8,.52),(1.48,.85,.25),"navy",bev=.04)
    for i in range(8): cyl((2.1+.18*i,.4,.70),(2.1+.18*i,1.2,.70),.07,"steel")
    path([(-3.35,-.6,.25),(3.4,-.6,.25)],"twin",.028)
    for x in (-2.7,0,2.75): path([(x,.4,.45),(x,-.6,.25)],"measured",.021)
    module((.0,-1.6,.52))
    path([(0,-.6,.25),(0,-1.05,.25),(0,-1.15,.50)],"twin",.024)
    label("Motor",(-2.7,.5,1.27));label("Robot arm",(0,.8,2.25));label("Conveyor",(2.75,.8,1.3));label("Edge twin",(0,-2.03,.13))
def iobnt():
    # Generic cell geometry and a generic molecular-to-digital signal chain: illustration only.
    c=V((-2.8,0,1.3))
    sph(c,.86,film("membrane","#F1C8B5","#A87A99",.42,r=.26),sc=(1,1.05,1.02),q=5)
    sph(c+V((-.1,.0,.04)),.33,"vio",q=4)
    for j in range(8):
        t=2*pi*j/8
        sph(c+V((.53*cos(t),.37*sin(t),.2*sin(2*t))),.09,"amber",q=3)
    for j in range(5):
        p=V((-1.65+j*.28, -.15+.13*sin(j*2),1.2+.1*cos(j)))
        node(p,"glowA",.077)
    cyl((.26,0,.38),(.26,0,1.38),.52,"steel",n=6,bev=.04)
    sph((.26,0,1.44),.20,"glowA",q=3)
    path([(-1.8,0,1.25),(-1.5,0,1.25),(-.7,0,1.25),(-.25,0,1.22)],"measured",.018)
    module((2.7,0,.9))
    box((2.7,0,1.45),(.62,.23,1.0),"navy",bev=.08)
    box((2.7,-.13,1.45),(.5,.02,.76),"glassC",bev=.02)
    path([(.8,0,1.08),(1.6,0,1.08),(2.4,0,1.1)],"twin")
    label("Cell",(-2.8,-.6,.25));label("Molecular signals",(-1.2,-.6,.24));label("Nanosensor",(.26,.0,1.91));label("Digital gateway",(2.7,-.45,.13))
def network():
    net3d((0,0,1.35),1.75)
    for x in [-2.3,-.77,.77,2.3]:
        box((x,.25,1.35),(.09,1.4,2.2),film("neuralplate","#C1E6EA","#3899AC",.09,r=.3),bev=.06)
SCENES={"pai":pai,"pinn":pinn,"hinn":hinn,"iot":iot,"iiot":iiot,"iobnt":iobnt,"network":network}
n,theme,out=sys.argv[1:]
reset(theme=="light")
SCENES[n]()
render(out,(0,-12.8,7),(0,0,1.1),45,900,540,80)
if theme=="light":
    def xy(p):
        x,y=project(p)
        return [round(x*3,2),round(y*1.8,2)]
    paths=[{"kind":kind,"d":"M"+"L".join(f"{x:.2f} {y:.2f}" for x,y in [xy(p) for p in pts])} for kind,pts in PATHS]
    labels=[{"text":t,"x":x,"y":y} for t,p in LABELS for x,y in [xy(p)]]
    Path(out).with_suffix(".json").write_text(json.dumps({"paths":paths,"labels":labels}))
