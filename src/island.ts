import * as T from 'three'
import {V,grid,group,curve,oval,form,rod,block,random,bake,pi,tau,clamp,mix,smooth} from './form'
import {height} from './game'
const {sin,cos,pow,abs}=Math
const rand=random(1427),pick=<T,>(arr:T[])=>arr[Math.floor(rand()*arr.length)]
const foliage=[0x177555,0x43922f,0x1a8752,0x7bb23c,0x3a9b45,0x2b6c32,0x6eaa24]
const stone=[0xb39271,0xb89b7a,0xa78563,0x776858,0xc6aa83,0x8d775f]
function paintGeo(g:T.BufferGeometry,fun:(x:number,y:number,z:number,index:number)=>T.Color){
 const a=g.attributes.position,c=new Float32Array(a.count*3)
 for(let i=0;i<a.count;i++)fun(a.getX(i),a.getY(i),a.getZ(i),i).toArray(c,i*3)
 g.setAttribute('color',new T.BufferAttribute(c,3))
}
const signpow=(n:number,p:number)=>Math.sign(n)*pow(abs(n),p)
export function rock(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c=pick(stone),detail=1){
 const a=rand()*7,b=rand(),n=detail?17:9
 const g=grid(n,detail?10:5,(u,v)=>{
 const theta=u*tau,t=(v-.5)*pi
 const noise=1+.083*sin(5*theta+a+v*.8)+.042*sin(theta*9-a+v*5)+.065*sin(theta*3+v*3)+.042*sin(v*21+a)
 const r=pow(Math.max(0,cos(t)),.56)*noise
 const yy=signpow(sin(t),.66)
 return [w*(signpow(sin(theta),.78)*r+yy*(b-.4)*.34),h*(yy+r*.075*sin(3*theta+a)+.06*sin(5*v+theta)*r),d*(signpow(cos(theta),.77)*r+yy*.1)]
 })
 paintGeo(g,(xx,yy,zz,i)=>{
 const tint=.65+.2*(yy/h)+.11*sin(yy*6+a)+.09*cos(13*yy+xx*.42)+rand()*.092
 return new T.Color(c).multiplyScalar(tint+.14).lerp(new T.Color(0x718535),smooth(.57,1,yy/h)*.44)
 })
 const m=form(p,g,c,x,y,z);m.rotation.y=(b-.5)*.86;return m
}
function fronds(p:T.Object3D,scale:number,n:number){
 for(let i=0;i<n;i++){
 const leaf=group(p);leaf.rotation.y=i*2.4+rand()*.26
 const len=scale*(.74+rand()*.49),peak=scale*(.22+rand()*.61),drop=scale*(.15+rand()*.78)
 leaf.rotation.x=(i/n-.52)*.79
 const base=(v:number)=>peak*Math.sin(v*2.38)-v*v*drop
 const N=16
 const g=grid(2,N*3,(u,v)=>{
 const j=Math.round(v*N*3),edge=j%3===1?.24:1,x=u*2-1
 const width=pow(Math.max(0,sin(pi*v)),.64)*len*.14
 return [width*x*(1+rand()*.11)*edge+sin(v*2.95)*len*.051,base(v)-width*abs(x)*.51+.026*len*sin(v*17)*abs(x),v*len+abs(x)*width*.74*edge]
 })
 const c=new T.Color(pick(foliage))
 paintGeo(g,(x,y,z,j)=>c.clone().multiplyScalar((.51+.6*z/len+rand()*.19)*(j%3===1?1.6:1)))
 form(leaf,g,0xffffff)
 }
}
export function palm(p:T.Object3D,x:number,y:number,z:number,h:number,angle:number,count=13){
 const tree=group(p,x,y-.12,z);tree.rotation.y=angle
 const lean=(rand()*.18+.19)*h
 const point=(t:number)=>[lean*(1-cos(t*1.9))*.75,h*t,.35*sin(t*2.4)]
 const n=Math.floor(h*3.3)
 for(let i=0;i<n;i++){
 const a=i/n,t=(i+1)/n,r=h*.034*(1-a*.54)*(i===0?1.42:1)
 rod(tree,pick([0x855433,0xa26945,0x996641,0x785033]),point(a),point(t+.004),r*1.12,r*.93,8)
 }
 const crown=group(tree,...point(1) as [number,number,number])
 for(let i=0;i<6;i++)oval(crown,0x876522,sin(i)*.19,-.07+rand()*.19,cos(i)*.19,.13,.188,.135,7)
 fronds(crown,h*.54,count)
}
function tuft(p:T.Object3D,x:number,y:number,z:number,h:number,bloom=false){
 const root=group(p,x,y,z)
 for(let i=0;i<11;i++){
 const w=h*(.28+.5*rand()),a=i*2.4,L=h*(.62+rand()*.57)
 const g=grid(2,6,(u,v)=>{
 const width=w*pow(Math.max(0,sin(pi*v)),.63)*(u-.5),reach=v*v*L*.73
 return [width*cos(a)+reach*sin(a),L*v*(1.5-i*.062)-reach*.54-abs(width)*.38,-width*sin(a)+reach*cos(a)]})
 form(root,g,pick(foliage))
 }
 if(bloom){
 for(let j=0;j<4;j++){
 const xx=(rand()-.5)*h,yy=h*(.44+rand()*.5),zz=(rand()-.5)*h
 const flower=group(root,xx,yy,zz);flower.rotation.set(-rand(),rand()*tau,0)
 for(let i=0;i<5;i++)oval(flower,0xff5336,.11*h*cos(tau*i/5),.11*h*sin(tau*i/5),0,.113*h,.083*h,.035*h,7).rotation.z=tau*i/5
 oval(flower,0xffcb3c,0,0,.027*h,.067*h,.06*h,.06*h,6)
 }}
}
function canopy(p:T.Object3D,x:number,y:number,z:number,size:number){
 for(let i=0;i<7;i++){
 const a=rand()*tau,r=rand()*size
 const g=new T.IcosahedronGeometry(size*(.46+.48*rand()),1)
 const c=new T.Color(pick(foliage))
 paintGeo(g,(_,yy)=>c.clone().multiplyScalar(.74+.46*yy/size+rand()*.26))
 form(p,g,0,x+sin(a)*r,y+size*rand()*.62,z+cos(a)*r).scale.y=.77
 }
}
function hut(p:T.Object3D,x:number,z:number,rot:number){
 const g=group(p,x,height(x,z),z);g.rotation.y=rot
 for(let i=-2;i<=2;i+=4)for(let j=-1.7;j<=1.7;j+=3.4)rod(g,0x63361e,[i,-1,j],[i,3,j],.124)
 for(let i=0;i<18;i++){
 block(g,0xa76537,-2.19+i*.26,.51,0,.25,.16,4.65)
 if(abs(i-8)>2)block(g,pick([0x92603e,0xb17b48,0x975735]),-2.08+i*.245,1.59,1.06,.239,2,.12)
 }
 for(let s of [-1,1]){
 block(g,0x734028,2.05*s,1.52,-.3,.12,2,2.8)
 for(let i=0;i<6;i++){
 const m=block(g,pick([0xce9342,0xd9a255,0xb87935]),0,3.95-i*.29,(.31+i*.435)*s,5.24+i*.14,.21,.94)
 m.rotation.x=s*.55
 for(let j=0;j<15;j++)block(g,0xd89a45,(rand()-.5)*5.15,m.position.y-.07,m.position.z+.27*s,.14,.09,.78).rotation.x=s*(.51+rand()*.35)
 }
 }
 block(g,0x613c28,0,1.5,-1.64,4.1,2,.15)
 block(g,0x146f78,0,2.42,1.43,2.4,.13,.84).rotation.x=.29
}
export function island(scene:T.Scene){
 const cliff=group(scene)
 // Piers flare at the waterline. The soffit follows a broken arch, leaving a real opening.
 for(const s of [-1,1]){
 for(let i=0;i<6;i++){
 const y=1+i*3.53,span=7.4-.41*i,x=14.7-.56*i
 rock(cliff,s*x,y,-51,span,3.7+rand(),6.1+rand())
 for(let j=0;j<4;j++){
 const xx=x+(rand()-.5)*span*1.45
 rock(cliff,s*xx,y+rand()*1.65,-45.9+rand()*2.2,1.3+rand()*2.1,2.2+rand()*2.5,1.9)
 }
 }
 for(let j=0;j<12;j++){
 const x=s*(13+rand()*12),h=1+rand()*7
 rock(cliff,x,h*.33,-46+rand()*6,2.7+rand()*2,h,3.4)
 canopy(cliff,x,h*1.29,-45,1.3+rand()*1.2)
 }
 }
 for(let i=-4;i<=4;i++){
 const x=i*2.65,y=19-4*(i/4)**2
 rock(cliff,x,y,-50,4.6,3.4+rand(),5.2)
 rock(cliff,x,y+1.4,-46.6,2.8,2.65+rand(),2.9)
 canopy(cliff,x,y+3.86,-47,1.85+rand())
 if(i%2===0)palm(cliff,x,y+4.23,-47.32,3.5+rand()*2,rand()*6,7)
 }
 for(let i=0;i<30;i++){
 const x=(rand()-.5)*36
 canopy(cliff,x,20.5+rand()*2.1,-49+rand()*5,1.85+rand())
 }
 for(let i=0;i<24;i++){
 const a=i*tau/24,x=sin(a)*76,z=cos(a)*78-20
 const h=2+rand()*11
 for(let j=0;j<4;j++)rock(cliff,x+rand()*13,-3,z+rand()*12,3+rand()*9,h*rand()+3,10,0x24596b,0)
 }
 for(let i=0;i<48;i++){
 const x=(i%2===0?1:-1)*(9.75+rand()*11),z=-42+rand()*3.4,y=rand()*6.1
 canopy(cliff,x,y,z,1.09+rand()*.88)
 if(i%6===0)palm(cliff,x,y,z,3+rand()*3,rand()*tau,7)
 }
 for(let i=0;i<140;i++){
 const x=(rand()-.5)*39,y=20.1+rand()*3-Math.abs(x)*.161
 const r=.16+rand()*.45,h=.22+rand()*2.6
 oval(cliff,pick(foliage),x,y,-43.3+rand()*1.2,r,h,r,6)
 }
 const cliffs=bake(cliff)!
 cliffs.scale.y=.768
 cliffs.castShadow=false
 cliffs.material.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 worldP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworldP=position;')
 shader.fragmentShader='varying vec3 worldP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 p=worldP;
 float strata=.068*sin(14.*p.y+.35*p.x+sin(.8*p.x+p.y))+.105*sin(p.y*2.9+sin(p.x*.54+p.z)+sin(p.z*.75));
 diffuseColor.rgb*=.97+strata+.06*cos(38.*p.x+sin(p.y*11.))+.17*sin(1.2*p.x+.8*p.z);
 float k=sin(p.x*1.47+p.y*.89)+cos(p.y*3.+p.z*1.7)+sin(p.z*3.7+sin(p.x*8.5)+p.y*7.)*.56;
 diffuseColor.rgb*=.9+.19*k+.098*sin(19.*p.y+sin(p.x*12.+p.z)+k);
 diffuseColor.rgb*=mix(vec3(.45,.74,.84),vec3(1.18,1.,.93),smoothstep(3.,17.,p.y));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.04,.23,.075),smoothstep(1.87,2.51,k)*.53);
 diffuseColor.rgb*=mix(vec3(.14,.4,.43),vec3(1.),smoothstep(.1,2.25,p.y));`)
 }
 const beach=group(scene)
 hut(beach,-9,11,2.72);hut(beach,7,13,3.8)
 for(let i=0;i<16;i++){
 const a=.7+rand()*4.83,x=-4+sin(a)*15,z=15-cos(a)*10
 palm(beach,x,height(x,z),z,4+rand()*3,rand()*6,8)
 canopy(beach,x,height(x,z)+1.13,z+1.8,1.75)
 }
 for(const [x,z,h,a] of [[-6,2.22,6,.4],[5.7,3.6,6.6,3.45],[-12,4,5.6,1.4],[-15,6,7,4],[11,8,6,4],[8,5,5,3.2],[-12,7,6.2,0],[-15,4.7,4.4,-1.4],[-12.1,-43,6.7,2],[12,-43,6.2,-1.9],[14.5,-43,5,-.2]])palm(beach,x,height(x,z),z,h,a)
 for(let i=0;i<78;i++){
 const x=-20+rand()*34,z=1.7+rand()*14,h=height(x,z)
 if(h>.22&&abs(x+1)>2.6)tuft(beach,x,h-.06,z,.41+rand()*.79,i%4===1)
 }
 for(let j=0;j<42;j++){
 const x=(rand()<.5?-1:1)*(5+rand()*14),z=rand()*4.5,h=height(x,z)
 rock(beach,x,h-.14,z,.35+rand()*1.2,.17+rand()*.91,.7+rand()*.49,pick(stone),0)
 }
 for(let j=0;j<218;j++){
 const x=rand()*27-17,z=rand()*7,h=height(x,z)
 if(h>0)oval(beach,pick([0xf7d29d,0xc28454,0xecad83,0xf6e0bd]),x,h+.004,z,.018+rand()*.06,.014+rand()*.02,.043,5)
 }
 rod(beach,0x704127,[-5,1,7],[-5.35,4.9,6.9],.24,.18)
 canopy(beach,-5.3,4.91,6.9,1.58)
 for(let i=0;i<20;i++)oval(beach,0xff9425,-5.35+sin(i)*1.19,4.45+rand()*.7,6.9+cos(i)*1.19,.092,.135,.094,8)
 for(let i=0;i<22;i++)block(beach,pick([0xa6653e,0x935a35,0xc68550]),1.86,.515,2.47-i*.331,1.8+rand()*.14,.158,.314)
 for(let s of [-1,1])for(let i=0;i<5;i++){
 const x=1.86+s*.936,z=2-i*1.57
 rod(beach,0x7c4628,[x,-2.8,z],[x,.97,z],.097,.095,9)
 for(let n=0;n<3;n++)rod(beach,0xeab672,[x,.67+n*.055,z],[x,.716+n*.055,z],.112)
 }
 bake(beach)
}
export function raft(scene:T.Scene){
 const boat=group(scene),deck=group(boat),woods=[0xbc7742,0xb06532,0xc48853,0xce9053,0xac6130]
 for(let i=0;i<9;i++){
 const x=(i-4)*.235
 rod(deck,pick(woods),[x,-.145,-1.68-rand()*.14],[x,-.145,1.72+rand()*.06],.128,.131)
 for(const s of [-1,1])rod(deck,0xe6ad72,[x,-.145,s*1.68],[x,-.145,s*1.83],.092)
 }
 for(let i=-7;i<=7;i++){
 const c=pick(woods),w=2.18+rand()*.13
 block(deck,c,0,-.032,i*.196,w,.071,.189,.012)
 for(let j=0;j<4;j++){
 const x=rand()-.5
 block(deck,0x884324,x,-.0001,i*.196+(rand()-.5)*.145,rand()*.86,.008,.004)
 }
 for(let s of [-1,1])oval(deck,0x563420,s*.92,.003,i*.196,.014,.008,.014,5)
 }
 for(let s of [-1,1]){
 rod(deck,0x714325,[s*1.03,.035,-1.59],[s*1.03,.035,1.59],.083)
 for(let j of [-1,0,1])for(let k=0;k<5;k++){
 const z=j*1.31+k*.032
 const m=form(deck,new T.TorusGeometry(.161,.021,5,14),0xe6bb79,s*1.02,-.064,z);m.scale.y=1.24
 }
 }
 bake(deck);return boat
}
export function foreground(p:T.Object3D){
 const g=group(p)
 fronds(group(g,-3.52,2.25,-3.8),2.82,20)
 fronds(group(g,3.53,2.43,-4.1),2.45,17)
 tuft(g,-2.53,-1.76,-3.2,1.32,true);tuft(g,-1.58,-1.95,-3.49,.93,true)
 tuft(g,2.62,-1.89,-3.21,1.19,true)
 return bake(g)!
}
