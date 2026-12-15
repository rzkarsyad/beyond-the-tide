"""Sculpt and bind the two original characters. All coordinates here are millimetres.
The exported glTF uses metres, +Z facing, local joint frames parallel at bind."""
import numpy as np, trimesh, json,struct
from skimage.measure import marching_cubes
from scipy.sparse import csr_matrix
from scipy.ndimage import gaussian_filter
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'public'
def S(t):
    a=np.clip(t,0,1)
    return a*a*(3-2*a)
def smooth(f,g,k):
    return np.minimum(f,g)-np.maximum(k-np.abs(f-g),0)**2/(4*k)
def field(low,high,res):
    global o,step,d,bones
    bones={};o=np.array(low);step=res
    d=np.full(np.ceil((np.array(high)-o)/step).astype(int),150,np.float32)
def part(a,b,r,s=None,k=10,cut=False):
    a,b=np.array(a),np.array(b);r=np.array(r);s=r if s is None else np.array(s)
    m=np.maximum(r,s)+k*1.6+step*3
    lo=np.maximum(np.floor((np.minimum(a,b)-m-o)/step).astype(int),0)
    hi=np.minimum(np.ceil((np.maximum(a,b)+m-o)/step).astype(int),d.shape)
    idx=tuple(slice(l,h) for l,h in zip(lo,hi))
    X=[i*step+j for i,j in zip(np.ogrid[idx],o)]
    v=b-a
    t=np.clip(sum((x-y)*z for x,y,z in zip(X,a,v))/max(1,v@v),0,1)
    h=(np.sqrt(sum(((x-y-z*t)/(u+(w-u)*t))**2 for x,y,z,u,w in zip(X,a,v,r,s)))-1)*min(r.min(),s.min())
    d[idx]=-smooth(-d[idx],h,k) if cut else smooth(d[idx],h,k)
def oval(a,r,k=10,cut=False):part(a,a,r,None,k,cut)
def line(points,k=10):
    for a,b in zip(points,points[1:]): part(a[:3],b[:3],a[3:],b[3:],k)
def bone(name,parent,*pos):
    bones[name]=(parent,np.array(pos,dtype=float))
def extract(count,sigma=.62):
    global x,y,z,u,w,c
    v,f,n,_=marching_cubes(gaussian_filter(d,sigma),0,gradient_direction="ascent")
    mesh=trimesh.Trimesh(v*step+o,f,process=False)
    mesh=mesh.simplify_quadric_decimation(face_count=count,aggression=5)
    trimesh.repair.fix_normals(mesh)
    mesh=mesh.split(only_watertight=False)
    mesh=max(mesh,key=lambda p:len(p.faces))
    if mesh.volume<0:mesh.invert()
    assert mesh.volume>0 and mesh.is_winding_consistent
    mesh=trimesh.Trimesh(mesh.vertices.copy(),mesh.faces.copy(),process=False)
    print(len(mesh.vertices),len(mesh.faces),'closed',mesh.is_watertight, 'euler',mesh.euler_number,flush=True)
    x,y,z=mesh.vertices.T;u=abs(x)
    w=np.zeros((len(x),len(bones)));c=np.zeros((len(x),3))
    return mesh
def weight(name,strength):
    h=np.broadcast_to(strength,len(x))[:,None]
    w[:]*=1-h
    w[:,list(bones).index(name)]+=h[:,0]
def tint(col,strength=1):
    h=np.broadcast_to(strength,len(x))[:,None]
    c[:]=c*(1-h)+h*np.array(list(bytes.fromhex(col)))
def save(name,mesh):
    # Smooth with the 1-ring before truncating and normalizing weights
    E=mesh.edges;A=csr_matrix((np.ones(len(E)),E.T),shape=(len(x),)*2)
    for _ in range(2):w[:]=w*.54+(A@w)/np.maximum(A.sum(axis=1).A,1)*.46
    J=(-w).argsort(axis=1)[:,:4]
    W=np.take_along_axis(w,J,axis=1);W/=W.sum(axis=1)[:,None]
    assert np.isfinite(W).all() and np.allclose(W.sum(axis=1),1)
    views=[];acc=[];data=bytearray()
    def put(array,t='VEC3',dtype='f'):
        a=np.array(array,dtype=dtype)
        views.append(dict(buffer=0,byteOffset=len(data),byteLength=a.nbytes))
        data.extend(a.tobytes());data.extend(bytes(-len(data)%4))
        r=dict(bufferView=len(views)-1,type=t,count=len(a),componentType={'f':5126,'H':5123,'I':5125}[dtype])
        if not acc:r.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
        acc.append(r);return len(acc)-1
    attrs=dict(POSITION=put(mesh.vertices/1000),NORMAL=put(mesh.vertex_normals),COLOR_0=put(((np.clip(c,0,255)/255+.055)/1.055)**2.4),JOINTS_0=put(J,'VEC4','H'),WEIGHTS_0=put(W,'VEC4'))
    nodes=[];inverses=[]
    for n,(p,b) in bones.items():
        node=dict(name=n,translation=((b-(bones[p][1] if p else 0))/1000).tolist())
        children=[i for i,(k,_) in enumerate(bones.values()) if k==n]
        if children:node['children']=children
        nodes.append(node)
        m=np.eye(4);m[3,:3]=-b/1000;inverses.append(m)
    nodes.append(dict(name=name,mesh=0,skin=0))
    obj=dict(asset=dict(version="2.0",generator="Beyond the Tide • cast.py"),scene=0,scenes=[dict(nodes=[0,len(bones)])],nodes=nodes,meshes=[dict(primitives=[dict(attributes=attrs,indices=put(mesh.faces.flatten(),'SCALAR','I'),material=0)])],materials=[dict(pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.84))],skins=[dict(joints=list(range(len(bones))),skeleton=0,inverseBindMatrices=put(inverses,'MAT4'))],accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(data))])
    js=json.dumps(obj,separators=(',',':')).encode()
    js+=b' '*(-len(js)%4)
    (out/(name+'.glb')).write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(js)+len(data),len(js),b'JSON')+js+struct.pack('<I4s',len(data),b'BIN\0')+data)
    print(name,len(bones),len(data),'bytes',flush=True)
sides=[(-1,'R'),(1,'L')]
def explorer():
    field([-361,-22,-187],[361,1646,199],3)
    bone('base',None,0,0,0);bone('hips','base',0,795,0)
    bone('spine','hips',0,886,0);bone('chest','spine',0,1040,0);bone('upper','chest',0,1165,0)
    bone('neck','upper',0,1250,0);bone('head','neck',0,1330,0)
    bone('jaw','head',0,1375,22)
    # Silhouette including cut of tunic and shorts
    line([(0,797,-10,152,88,106),(0,885,0,136,65,92),(0,932,5,136,61,99),(0,1020,2,128,95,91),(0,1137,-2,155,110,106),(0,1191,0,147,59,90)],19)
    part((0,1200,0),(0,1350,1),(65,50,61),(51,55,56),21)
    oval((0,1457,-6),(132,148,136))
    oval((0,1401,27),(116,102,108),23)
    oval((0,1348,64),(68,48,58),21)
    oval((0,1358,101),(49,31,29),13)
    part((0,1444,117),(0,1398,141),(12,22,16),(15,13,16),12)
    for s,l in sides:
        oval((s*56,1398,83),(50,40,39),21)
        oval((s*13,1394,138),(10,8,11),6)
        oval((s*51,1432,140),(37,23,28),13,True)
        oval((s*57,1461,103),(48,14,17),12)
        oval((s*129,1419,-1),(23,39,22),10)
        oval((s*143,1422,13),(14,24,15),5,True)
        bone('collar'+l,'upper',s*45,1206,0);bone('arm'+l,'collar'+l,s*183,1198,0)
        bone('elbow'+l,'arm'+l,s*213,926,0);bone('wrist'+l,'elbow'+l,s*231,686,0)
        line([(s*98,1199,0,68,47,66),(s*175,1190,0,67,62,73),(s*197,1093,0,65,46,70),(s*200,1079,0,65,23,68)],12)
        line([(s*202,1087,0,43,46,49),(s*209,977,-3,39,49,43),(s*213,927,0,35,34,37),(s*217,871,0,39,49,42),(s*228,733,0,24,31,29),(s*231,685,0,22,23,28),(s*233,633,1,20,30,42),(s*233,614,-1,16,15,39)],7)
        part((s*227,654,19),(s*206,594,56),(16,23,18),(9,10,10),6)
        for i,(h,zz) in enumerate([(653,21),(627,37),(610,48)]):
            bone(f'd0{i}'+l,'wrist'+l if not i else f'd0{i-1}'+l,s*(228-i*8),h,zz)
        for i,(a,h) in enumerate([(30,71),(9,78),(-12,73),(-32,58)],1):
            for j,t in enumerate([0,.44,.75]):
                bone(f'd{i}{j}'+l,'wrist'+l if not j else f'd{i}{j-1}'+l,s*233,615-t*h,a*(1+.21*t))
            part((s*233,615,a),(s*233,615-h,a*1.21),(10,14,9.2),(7.8,9,7.6),3.6)
        bone('thigh'+l,'hips',s*87,795,0);bone('knee'+l,'thigh'+l,s*87,426,0)
        bone('ankle'+l,'knee'+l,s*87,85,0);bone('toe'+l,'ankle'+l,s*87,40,99)
        line([(s*79,803,-4,88,97,99),(s*92,669,6,84,72,88),(s*93,578,8,84,29,86)],12)
        line([(s*88,611,6,68,79,72),(s*87,469,6,53,52,56),(s*87,427,7,48,47,51),(s*87,343,-7,51,71,60),(s*87,211,-9,34,61,39),(s*87,93,0,29,39,32)],9)
        line([(s*87,50,-13,37,39,46),(s*87,53,30,38,39,55),(s*87,42,96,48,26,47)],11)
        for i in range(5):
            oval((s*(53+18*i),34,144-2*i*i),(12-i*.95,15-i,24-i),4)
    mesh=extract(65000,.7)
    weight('hips',1);weight('spine',S((y-839)/111));weight('chest',S((y-983)/118));weight('upper',S((y-1114)/94))
    weight('neck',S((y-1215)/60));weight('head',S((y-1282)/52))
    weight('jaw',S((1360-y)/40)*S((z-30)/60)*S((y-1291)/17)*.55)
    tint('cf7848');tint('e79966',S((z+86)/176)*.96)
    tint('c85d48',np.exp(-((u-68)/35)**2-((y-1400)/23)**2)*S(z/68)*.56)
    tint('b76647',S((u-111)/24)*S((y-1330)/58))
    tint('9a482d',S((y-1220)/39)*S((1326-y)/46))
    boundary = np.interp(y,[495,618,687,805,876,969,1024,1070,1160],[185,185,182,171,158,150,142,136,136])
    limb=(u>boundary)&(y>511)
    for s,l in sides:
        side=(s*x>0)
        leg=side*S((864-y)/154)*(~limb)
        weight('thigh'+l,leg);weight('knee'+l,leg*S((477-y)/101))
        weight('ankle'+l,leg*S((120-y)/63));weight('toe'+l,leg*S((z-81)/57)*S((110-y)/45))
        arm=side*limb*(1-S((y-1012)/133)*(1-S((u-132)/49)))*S((1292-y)/50)
        weight('collar'+l,side*S((u-45)/130)*S((y-1090)/121)*S((1270-y)/27))
        weight('arm'+l,arm*S((1265-y)/91));weight('elbow'+l,arm*S((972-y)/94));weight('wrist'+l,arm*S((726-y)/74))
        for i,(lo,hi,h) in enumerate([(43,88,60),(20,48,71),(-1,20,78),(-23,-1,73),(-55,-23,58)]):
            m=arm*((u<222)&(z>26) if not i else (z>=lo)&(z<hi)&~((u<222)&(z>26)&(y>578)))
            for j,t in enumerate([0,.44,.75]):
                weight(f'd{i}{j}'+l,m*S(((653 if not i else 615)-t*h-y+9)/18))

    tint('2a608e',((y>520)&(y<905)&(~limb)))
    tint('174065',((y<890)&(y>849)&(~limb)))
    tint('f8e1ad',((y>=889)&(y<1244)&(u<146))|((y>=1058)&(y<1258)))
    tint('1a938b',(y>=1055)&(y<1102)&(u>139))
    tint('e7a641',(y>=1090)&(y<1097)&(u>139))
    tint('75adbf',((y<582)&(y>520)&(~limb)))
    c[:]*=np.where((u<38)&(y<832)&(y>545),.86,1)[:,None]
    save('Kai',mesh)
def dog():
    field([-209,-45,-622],[209,729,552],3)
    bone('root',None,0,0,0);bone('rump','root',0,315,-175);bone('mid','rump',0,334,-55)
    bone('breast','mid',0,340,136);bone('ruff','breast',0,411,195);bone('skull','ruff',0,510,247);bone('jowl','skull',0,488,288)
    line([(0,319,-184,103,114,112),(0,340,-52,91,95,123),(0,346,104,121,148,156),(0,366,169,113,137,106),(0,473,223,93,108,110)],19)
    oval((0,552,257),(130,128,131),16)
    oval((0,516,292),(125,96,112),16)
    part((0,505,348),(0,502,453),(87,66,82),(57,43,42),19)
    part((0,474,317),(0,450,435),(69,63,70),(44,22,40),9)
    for s,l in sides:
        bone('ear'+l,'skull',s*103,611,229)
        for n,par,a,b,h in [('front','breast',86,151,357),('back','rump',79,-196,317)]:
            bone(n+l,par,s*a,h,b)
            bone(n+'B'+l,n+l,s*a,202,123 if n=='front' else -133)
            bone(n+'C'+l,n+'B'+l,s*a,80,168 if n=='front' else -231)
            bone(n+'D'+l,n+'C'+l,s*a,40,174 if n=='front' else -222)
        line([(s*105,603,236,46,43,62),(s*144,559,225,34,58,76),(s*157,469,216,28,43,65),(s*149,436,221,24,29,49)],6)
        line([(s*77,357,151,62,82,81),(s*82,218,119,45,70,48),(s*85,99,169,29,45,34),(s*86,50,173,32,39,34)],14)
        line([(s*76,319,-183,68,101,106),(s*81,220,-151,59,75,67),(s*82,124,-228,36,53,41),(s*82,53,-227,28,39,31)],14)
        for zz in (174,-225):
            oval((s*83,34,zz+14),(46,34,61),7)
            for q in (-1,0,1):oval((s*(83+q*24),23,zz+54-abs(q)*8),(19,22,28),5)
    tail=[(0,350,-253,38,42,40),(0,394,-360,39,38,39),(0,467,-432,34,33,33),(0,553,-452,28,33,26),(0,606,-431,13,18,13)]
    line(tail,16)
    for i,a in enumerate(tail[:-1]):bone('tail'+str(i),'rump' if not i else 'tail'+str(i-1),*a[:3])
    mesh=extract(38900)
    weight('rump',1);weight('mid',S((z+169)/181));weight('breast',S((z+22)/152))
    weight('ruff',S((y-337)/93)*S((z-66)/131));weight('skull',S((y-423)/90)*S((z-89)/80))
    weight('jowl',S((477-y)/30)*S((z-330)/76))
    tint('b86331');tint('d5863f',S((y-321)/320))
    ear=S((u-104)/33)*S((y-379)/25)*S((350-z)/57)*S((z-115)/34)
    mask=np.maximum.reduce((S((z-197)/64)*S((510-y)/101)*S((96-u)/49),S((84-y)/36),S((z-344)/52)*S((563-y)/53),S((-z-380)/52)*S((y-491)/38),S((z-330)/41)*S((27-u+7*np.cos(y*.044))/18)))
    tint('ffedc5',mask);tint('623525',ear)
    tint('4a251d',S((z-324)/26)*np.exp(-((y-552)/34)**2-((u-62)/36)**2)*.84)
    tint('ffcf88',np.exp(-((u-67)/27)**2-((y-590)/16)**2)*S((z-305)/42))
    for s,l in sides:
        side=s*x>0
        weight('ear'+l,side*ear*S((625-y)/66))
        for n,h in [('front',z>0),('back',z<0)]:
            a=side*h*S((344-y)/141)*S((u-6)/50)
            weight(n+l,a);weight(n+'B'+l,a*S((248-y)/92));weight(n+'C'+l,a*S((132-y)/72))
            weight(n+'D'+l,a*S((64-y)/38))
    for i,(_,yy,zz,*_) in enumerate(tail[:-1]):weight('tail'+str(i),S((-z-247)/64)*S((y-yy+49)/96))
    save('Pip',mesh)
if __name__=='__main__':
    explorer();dog()
