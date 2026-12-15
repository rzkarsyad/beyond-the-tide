import * as T from 'three'
import {Actor} from './cast'
import {V,rad,clamp,smooth,pi,mix,group,oval,curve} from './form'
export const actions=['Idle','Walk','Run','Jump','Tread','Swim','Dive','Sit','Paddle','Eat','Pet','Feed','Grip','Climb'] as const
export type Action=typeof actions[number]
export type Frame={action:Action,phase:number,time:number,move?:number,run?:number,turn?:number,lean?:number,gaze?:number,face?:number,depth?:number,ankles?:number[],ik?:boolean,secondary?:boolean,fingers?:boolean,blink?:number,look?:number}
type Track=number[][]
// Equally spaced cyclic keys and Catmull-Rom interpolation. Degrees, metres.
function key(table:Track,t:number,loop=true){
 const n=table.length,at=loop?((t%1+1)%1)*n:clamp(t,0,1)*(n-1),i=Math.floor(at),k=at-i
 const get=(i:number)=>table[loop?(i+n)%n:clamp(i,0,n-1)]
 const a=get(i-1),b=get(i),c=get(i+1),d=get(i+2)
 return b.map((v,j)=>v+.5*k*(c[j]-a[j]+k*(2*a[j]-5*v+4*c[j]-d[j]+k*(3*(v-c[j])+d[j]-a[j]))))
}
// thigh, knee, ankle, shoulder, elbow, wrist. +Z is forward.
const walk=[
 [-24,6,9,22,-12,-4],[-19,18,0,16,-10,-4],[-6,12,-7,1,-14,-3],[6,7,-11,-10,-18,0],
 [15,10,-11,-20,-23,2],[14,35,-13,-13,-30,1],[-7,59,-22,2,-27,-2],[-24,35,-14,16,-17,-5]]
const run=[
 [-36,23,10,41,-68,-8],[-31,42,-9,23,-75,-6],[-5,27,-14,-4,-84,-5],[18,32,-21,-34,-79,0],
 [14,70,-29,-47,-76,3],[-8,105,-25,-29,-89,2],[-48,107,-14,-5,-94,0],[-57,67,-8,25,-76,-6]]
// pelvis drop, torso pitch, shoulder, elbow, thigh, knee, ankle, asymmetry
const jump=[
 [0,0,2,-14,0,4,-4,0],[-.137,24,38,-18,-56,73,-17,0],[-.02,13,-24,-34,-20,23,12,4],
 [.016,5,-78,-28,-14,42,21,15],[.015,8,-90,-23,-29,58,12,21],[.01,12,-58,-30,-42,68,9,16],
 [0,8,-30,-27,-30,45,10,8],[-.024,6,7,-28,-12,20,-4,0],[-.148,26,26,-17,-58,77,-19,0],[-.047,12,10,-22,-30,43,-13,0],[0,0,2,-14,0,4,-4,0]]
const crawl=[[-165,-14,14,-14,16],[-132,-43,16,1,25],[-72,-69,21,16,11],[-21,-41,9,0,16],[16,-20,20,-14,21],[35,-72,55,0,32],[-64,-87,69,14,9],[-119,-57,37,0,14]]
const tread=[[-58,-29,26,-40,77],[-45,-42,42,-29,38],[-33,-56,48,-16,42],[-47,-55,33,-35,73]]
const trot=[[-28,8,12,17,-36,22],[-11,17,-8,2,-22,15],[14,10,-14,-24,-13,17],[26,-8,-21,-37,-12,13],[16,16,-19,-26,-36,29],[-14,40,-15,1,-51,28],[-36,33,-9,22,-48,17],[-39,18,4,29,-38,15]]
export const duration:Partial<Record<Action,number>>={Eat:2.9,Pet:3.2,Feed:3.1,Jump:1.07,Walk:.94,Run:.69,Swim:1.45,Dive:1.45,Paddle:1.36,Climb:1.5}
const q=()=>new T.Quaternion()
const axes=(x:number,y=0,z=0)=>q().setFromEuler(new T.Euler(x*rad,y*rad,z*rad,'YXZ'))
function reset(a:Actor){
 for(const k in a.b){a.b[k].position.copy(a.rest[k]);a.b[k].quaternion.identity()}
}
function rot(b:T.Object3D,x=0,y=0,z=0){b.quaternion.copy(axes(x,y,z))}
function blink(t:number){
 const k=(t+1.92)%4.77
 return smooth(.0,.061,k)*(1-smooth(.073,.165,k))
}
export function pup(a:Actor,f:Frame){
 reset(a)
 const b=a.b,t=f.time,k=f.phase,m=f.move??+(f.action==='Walk'||f.action==='Run'),pet=f.action==='Pet',feed=f.action==='Feed',hold=smooth(.1,.4,k)*smooth(.95,.75,k),attention=(pet||feed)?hold:0
 const wet=['Swim','Dive','Tread'].includes(f.action)
 b.rump.position.y+=key([[0],[.012],[.024],[.011]],2*k)[0]*m
 rot(b.mid,1.5*m*key([[1],[0],[-1],[0]],2*k)[0],0,0)
 rot(b.ruff,0,9*(f.gaze||0))
 rot(b.skull,(feed?-8:pet?7:0)*attention+key([[2],[0],[-4],[-1],[3]],t/6)[0],14*(f.gaze||0),key([[0],[0],[8],[1],[-3]],t/7)[0])
 if(wet)rot(b.ruff,-16)
 for(let s of [-1,1]){
 const l=s===1?'L':'R',p=k+(s===1?0:.5)
 const [A,B,C,H,K,F]=key(trot,p)
 for(const [name,v] of Object.entries({front:A,frontB:B,frontC:C,frontD:-A-B-C,back:H,backB:K+26,backC:F-19,backD:-H-K-F-7}))rot(b[name+l],v*m*(wet?1.24:1))
 rot(b['ear'+l],-7*m+5*attention,2*s,s*(attention*4+key([[0],[4],[0],[-4]],p*2)[0]*m))
 }
 for(let j=0;j<4;j++)rot(b['tail'+j],-4+(f.secondary===false?0:5*key([[0],[1],[0],[-1]],t*1.24-.08*j)[0]),f.secondary===false?0:(9+8*attention)*key([[0],[1],[0],[-1]],t*1.86-j*.084)[0])
 const pant=.45+.23*key([[0],[1],[0],[-1]],t*2)[0]
 rot(b.jowl,pant*5);a.face(Math.max(blink(t+.5),pet?attention*.76:0),f.gaze,.65,feed?Math.max(pant,hold):pant)
 a.root.updateMatrixWorld(true)
}
// Solve a two-link chain in parent coordinates. Local basis keeps the hinge on X.
export function solve(a:T.Bone,b:T.Bone,end:T.Bone,target:T.Vector3,pole:T.Vector3,bend:number,amount:number,min:number,max:number){
 const p=a.parent!,D=p.worldToLocal(target.clone()).sub(a.position),l=b.position.length(),r=end.position.length(),dist=D.length()
 if(dist<1e-6||!Number.isFinite(dist))return false
 D.normalize()
 const normal=pole.clone().addScaledVector(D,-D.dot(pole))
 if(normal.lengthSq()<1e-8)return false
 normal.normalize()
 const angle=clamp(Math.acos(clamp((dist*dist-l*l-r*r)/(2*l*r),-1,1)),min*rad,max*rad)
 const alpha=Math.atan2(r*Math.sin(angle),l+r*Math.cos(angle))
 const y=D.clone().multiplyScalar(-Math.cos(alpha)).addScaledVector(normal,-Math.sin(alpha))
 const x=V().crossVectors(y,normal).normalize().multiplyScalar(bend)
 const z=V().crossVectors(x,y)
 const base=q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
 const upper=q().setFromUnitVectors(b.position.clone().normalize(),V(0,-1,0)),lower=q().setFromUnitVectors(end.position.clone().normalize(),V(0,-1,0))
 const first=base.clone().multiply(upper),second=upper.clone().invert().multiply(axes(angle/rad*bend)).multiply(lower)
 a.quaternion.slerp(first,amount);b.quaternion.slerp(second,amount)
 return dist<l+r+.005
}
function orient(b:T.Bone,goal:T.Quaternion,k:number,limit:number){
 const desired=b.parent!.getWorldQuaternion(q()).invert().multiply(goal)
 b.quaternion.slerp(desired,k)
 const theta=b.quaternion.angleTo(q())
 if(theta>limit*rad)b.quaternion.slerp(q(),1-limit*rad/theta)
}
export function snack(a:Actor){
 const g=group(a.b.wristL,-.043,-.081,.005);g.name='snack'
 oval(g,0xff9e24,0,0,0,.043,.048,.044,24);curve(g,0x633517,[[0,0,0],[0,.025,.038],[.008,.031,.051]],.003)
 oval(g,0x4f942b,.015,.024,.044,.021,.004,.009).rotation.z=-.32;g.visible=false
 return g
}
export function pose(a:Actor,d:Actor,fruit:T.Group,f:Frame){
 reset(a)
 const b=a.b,t=f.time,k=f.phase,A=f.action
 const m=f.move??+(A==='Walk'||A==='Run'),fast=f.run??+(A==='Run')
 const jumpNow=A==='Jump',sit=A==='Sit'||A==='Paddle',eat=A==='Eat',feed=A==='Feed',pet=A==='Pet',swim=A==='Swim'||A==='Dive',water=swim||A==='Tread',climb=A==='Climb'
 const reach=(pet||feed||eat)?smooth(.02,.39,k)*smooth(.98,.71,k):0
 const crouch=pet||feed?reach:0,chew=eat?smooth(.35,.48,k)*smooth(.82,.55,k):0
 const breath=f.secondary===false?0:key([[0],[1],[.4],[-.5]],t/3.9)[0]
 const j=key(jump,k,false),[drop,travel,twist,roll]=key([[-.051,.003,-6,-1],[-.065,.02,-4,-3],[-.025,.029,0,-2],[-.028,.021,4,0],[-.051,-.003,6,1],[-.065,-.02,4,3],[-.025,-.029,0,2],[-.028,-.021,-4,0]],k)
 const yaw=(f.gaze||0)*23
 b.hips.position.set(travel*m,.788+(drop-.026*fast)*m,-.008)
 if(jumpNow)b.hips.position.y+=j[0]
 if(sit)b.hips.position.set(0,.127,0)
 if(water)b.hips.position.set(0,swim?-.235:-.612,swim?-.34:0)
 if(climb)b.hips.position.z=-.14
 b.hips.position.y-=crouch*.302;b.hips.position.z-=crouch*.092
 rot(b.hips,water?(swim?(A==='Dive'?85:67):4):0,twist*m,roll*m+(f.lean||0))
 const pitch=jumpNow?j[1]:crouch*37+(sit?8:0)+(4+fast*10)*m+breath*.7
 rot(b.spine,pitch*.52,-twist*m,roll*m*-.46)
 const row=A==='Paddle'?key([[0,14,-10],[-12,25,0],[11,0,9],[25,-13,-2]],k):[0,0,0]
 rot(b.chest,pitch*.48+row[2],-twist*m*1.11+row[1]-8*crouch,swim?key([[0],[16],[1],[-16]],k)[0]:-roll*m*.6)
 rot(b.neck,-pitch*.36+4*chew,yaw*.32)
 rot(b.head,water?(swim?-39:-5):-pitch*.22+24*crouch+8*chew+breath*1.2+yaw*.10,yaw*.68-11*chew,breath*1.6)
 if(f.look)rot(b.head,f.look,yaw)
 const happy=f.face??Math.max(crouch,.58*chew,.25*breath)
 const open=eat?smooth(.27,.405,k)*smooth(.51,.428,k)+.27*key([[0],[1],[0],[.2]],t*4)[0]*chew:m*.21
 rot(b.jaw,open*8);a.face(f.blink??blink(t),(f.gaze||0)*.68-.45*chew,happy,open,happy-.33*m)
 const tie=a.root.getObjectByName('ties');if(tie)tie.rotation.set(breath*.11+m*.38,0,breath*.09-m*.25)
 for(const s of [-1,1]){
 const l=s>0?'L':'R',p=(k+(s>0?0:.5))%1
 const w=key(walk,p),r=key(run,p),path=w.map((v,i)=>mix(v,r[i],fast))
 let [hip,knee,ankle,arm,elbow,wrist]=path.map((v,i)=>mix([-4,7,-3,7,-14,-1][i],v,m))
 let spread=1+3*m,clav=0
 if(jumpNow){hip=j[4]+j[7]*s;knee=j[5]-s*j[7]*.46;ankle=j[6];arm=j[2]+s*j[7]*.59;elbow=j[3];spread=4+7*Math.abs(j[7]/21)}
 if(water){[arm,elbow,spread,hip,knee]=key(swim?crawl:tread,p);ankle=swim?30:-2;clav=Math.max(0,-arm-87)*.19}
 if(sit){hip=-102+s*1.8;knee=21+s*3;ankle=10;arm=-28+row[0];elbow=-24;spread=5}
 if(A==='Paddle'){arm=s>0?-48+row[0]:-72+row[0];elbow=s>0?-19:-42;spread=s>0?20:-25}
 if(climb){const pose=key([[-151,-17,-15,28],[-106,-44,-54,75],[-86,-51,-69,85],[-139,-34,-32,48]],p);[arm,elbow,hip,knee]=pose;ankle=-26;spread=8}
 hip=mix(hip,-61,crouch);knee=mix(knee,91,crouch);ankle=mix(ankle,-30,crouch)
 if(s>0){arm=mix(arm,eat?-21:6,reach);elbow=mix(elbow,eat?-119:-51,reach)}
 else if(crouch){arm+=5*crouch;elbow-=20*crouch}
 const H=b['thigh'+l],K=b['knee'+l],F=b['ankle'+l],U=b['arm'+l],E=b['elbow'+l],W=b['wrist'+l]
 rot(H,hip,0,s*(sit?9:crouch*10));rot(K,clamp(knee,0,144));rot(F,clamp(ankle,-45,46))
 rot(b['collar'+l],0,s*arm*.055,s*clav)
 rot(U,arm,0,s*spread);rot(E,clamp(elbow,-147,0));rot(W,wrist)
 const grip=(A==='Grip'||A==='Paddle'||climb)?1:(s>0&&(eat||feed))?smooth(.02,.13,k)*smooth(.71,.54,k):0
 if(f.fingers!==false)for(let i=0;i<5;i++)for(let j=0;j<3;j++){
 const curl=i===0?[19,17,14][j]*grip:([10,13,6][j]+i*1.7)*(1-crouch)+grip*[43,59,38][j]
 rot(b['d'+i+j+l],i===0?22*grip:0,i===0?-s*grip*22:0,-s*curl)
 }
 if(f.ik!==false&&!water&&!climb&&!sit){
 const ground=f.ankles?.[s>0?0:1]||0
 const stance=fast>.5?.32:.56,locked=smooth(stance+.065,stance,p)+smooth(.92,1,p)
 const step=fast>.5?2.75:1.02
 const forward=((p>.88?p-1:p)-stance/2)*-step
 const rollUp=m*(smooth(.33,.55,p)*smooth(.69,.6,p)*21-10*smooth(.109,0,p))
 const lift=Math.abs(Math.sin(rollUp*rad))*(rollUp>0?.166:.058)
 const footTarget=a.root.localToWorld(V(s*(.087+.09*crouch),.085+ground+lift,m*forward+.078*crouch))
 const lock=jumpNow?smooth(.245,.14,k)+smooth(.59,.679,k):mix(1,locked,m)
 solve(H,K,F,footTarget,V(0,0,1),1,lock,2,135)
 orient(F,a.root.getWorldQuaternion(q()).multiply(axes(rollUp)),lock,46)
 }
 if(f.ik!==false&&s>0&&reach>0){
 const contact=smooth(.17,.4,k)*smooth(.87,.677,k)
 const local=eat?V(0,.013,.175):feed?V(0,-.045,.27):V(0,.187,.016)
 const target=(eat?b.head:d.b.skull).localToWorld(local)
 if(pet)target.addScaledVector(V(0,0,1).applyQuaternion(a.root.quaternion),key([[-.034],[.018],[.045],[0]],3*k)[0])
 const wish=a.root.getWorldQuaternion(q()).multiply(eat?axes(-158,0,4):feed?axes(-86,2,0):q().setFromEuler(new T.Euler(-pi/2,0,pi/2,'ZXY')))
 const palm=pet?V(0,-.069,0):fruit.position.clone()
 target.sub(palm.applyQuaternion(wish))
 solve(U,E,W,target,V(eat?1:pet?.95:.39,-.7,-.88),-1,contact,4,146)
 orient(W,wish,contact,pet?92:64)
 }
 }
 fruit.visible=(eat||feed)&&k>.084&&k<(feed?.58:.52)
 a.root.updateMatrixWorld(true)
}
