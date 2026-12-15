import * as T from 'three'
import {V,group,grid,form,block,curve,rod,bake,oval,random,tau,pi} from './form'
import {Game,mark,shell,temple,solution,chest,reef,dist,height} from './game'
import {rock} from './island'
const {sin,cos}=Math
const amber=0xffba3d,stone=0x706754
export const paths=[
'M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.2 2.2m11.6 11.6L20 20M4 20l2.2-2.2M17.8 6.2L20 4 M18 12A6 6 0 1 1 6 12A6 6 0 1 1 18 12',
'M1 14Q4 9 8 13T15 13T23 13 M1 19Q4 14 8 18T15 18T23 18 M4 9Q10 -1 18 7Q12 4 12 10',
'M15 2A10 10 0 1 0 22 15A9 9 0 0 1 15 2Z',
'M12 1L14.6 9.2L23 12L14.6 14.8L12 23L9.4 14.8L1 12L9.4 9.2Z'
]
function glyph(idx:number){
 const c=document.createElement('canvas');c.width=c.height=128;const a=c.getContext('2d')!
 a.scale(5,5);a.translate(.8,.8);a.lineWidth=1.63;a.lineCap='round';a.strokeStyle='#fff1a1';a.shadowColor='#ffe381';a.shadowBlur=9;a.stroke(new Path2D(paths[idx]))
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map:t,transparent:true,side:T.DoubleSide,depthWrite:false})
}
function spiral(p:T.Object3D){
 const c=document.createElement('canvas');c.width=c.height=128
 const a=c.getContext('2d')!,g=a.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#ffeda8');g.addColorStop(.25,'#fac4508a');g.addColorStop(1,'#ffba2300')
 a.fillStyle=g;a.fillRect(0,0,128,128)
 const m=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,depthWrite:false}))
 m.position.y=.18;m.scale.setScalar(1.46);p.add(m);return m
}
export function discoveries(scene:T.Scene){
 const rand=random(318)
 const disc=group(scene,mark.x,height(mark.x,mark.z)+.25,mark.z),glow=spiral(disc)
 const icons=paths.map((_,i)=>glyph(i))
 const sun=form(disc,new T.CircleGeometry(.183,40),new T.MeshStandardMaterial({color:0x096869,side:T.DoubleSide}))
 form(disc,new T.TorusGeometry(.19,.027,9,32),amber)
 form(disc,new T.PlaneGeometry(.31,.31),icons[0],0,0,.011)
 const conch=group(scene,shell.x,height(shell.x,shell.z)+.12,shell.z)
 for(let i=0;i<10;i++)oval(conch,0xf69a79,0,0,i*.023,.162-i*.013,.125-i*.009,.061)
 spiral(conch)
 const floor=height(reef.x,reef.z)
 const board=group(scene,0,floor,-29)
 const rockBase=group(board)
 for(let i=0;i<3;i++)block(rockBase,0x416767,0,i*.21,0,3.1-.33*i,.25,2.6-.4*i,.076)
 block(rockBase,0x3e6963,0,1.08,0,2.06,1.24,.5,.12)
 block(rockBase,0x204747,0,1.13,.26,1.85,.79,.08,.04)
 for(let s of [-1,1])block(rockBase,0xd79846,0,1.13+s*.381,.31,1.86,.037,.06)
 bake(rockBase)
 solution.forEach((k,i)=>form(board,new T.PlaneGeometry(.45,.45),icons[k],(i-1)*.57,1.12,.325))
 const beacon=group(scene,0,0,-29)
 for(let i=0;i<3;i++){
 const m=form(beacon,new T.TorusGeometry(.43+i*.38,.015,5,56),new T.MeshBasicMaterial({color:0xe6ffcf,transparent:true,opacity:.77}))
 m.rotation.x=pi/2
 }
 const bubbles=new T.Group();scene.add(bubbles)
 const bubble=new T.MeshBasicMaterial({color:0xccffff,transparent:true,opacity:.63})
 for(let j=0;j<34;j++)oval(bubbles,bubble,sin(j*3.3)*.56,0,-29+cos(j*1.7)*.56,.015+rand()*.04,undefined,undefined,6)
 const coral=group(scene)
 for(let i=0;i<122;i++){
 const a=rand()*tau,r=1.66+rand()*9.47,x=r*sin(a),z=r*cos(a)-29,y=height(x,z)
 const h=.23+rand()**2*1.1
 rock(coral,x,y,z,h,h*.64,h*.95,0x637167,0)
 const color=[0xff724e,0xe35c75,0xc64d77,0xef9e28,0x9956ba,0xe55543,0x139889][i%7]
 for(let j=0;j<5;j++){
 const xx=x+h*(rand()-.5),zz=z+h*(rand()-.5),yy=y+h*.37,sz=h*(.3+rand()*.7)
 if(i%3===0){
 const m=rod(coral,color,[xx,yy,zz],[xx+.1,yy+sz,zz],.13*h,.16*h,8)
 rod(coral,0x5b2957,[xx+.1,yy+sz-.018,zz],[xx+.1,yy+sz+.011,zz],.098*h,.105*h,7)
 }else if(i%3===1){
 const top=[xx+sin(j)*sz*.55,yy+sz,zz]
 rod(coral,color,[xx,yy,zz],top,.088,.036,6)
 for(let k of [-1,1])rod(coral,color,[(top[0]+xx)*.5,yy+sz*.5,zz],[top[0]+k*.168,yy+sz*1.31,zz+cos(j)*.13],.049,.021,6)
 }else oval(coral,color,xx,yy+sz*.55,zz,sz*.68,.072,sz*.71,8).rotation.x=rand()-.5
 }
 }
 bake(coral)
 const fish: T.Group[]=[]
 for(let i=0;i<27;i++){
 const g=group(scene);fish.push(g)
 const color=[0xff9728,0x2b83e2,0xffda29][i%3]
 oval(g,color,0,0,0,.173,.093,.05,9)
 oval(g,0x232238,.08,.025,.045,.015)
 oval(g,0x232238,.08,.025,-.045,.015)
 for(let j of [-1,1])oval(g,0xffefcb,.063*j,0,0,.018,.091,.051,7)
 rod(g,color,[-.136,0,0],[-.24,0,0],.018,.084,5).scale.z=.21
 bake(g)
 }
 const gulls=Array.from({length:13},(_,i)=>{
 const g=group(scene)
 for(const s of [1,-1]){
 form(g,grid(2,8,(u,v)=>[v*.76*s,.168*sin(v*pi)-.114*v,(u-.5)*(.22-.175*v)+.23*v*v]),i%3?0xfff7e5:0x344558)
 }
 return g})
 const plinth=group(scene,0,height(0,temple.z),temple.z)
 const masonry=group(plinth)
 block(masonry,stone,0,.154,0,2.85,.308,1.18,.08)
 block(masonry,0x4b5d52,0,.79,0,2.43,1.14,.77,.082)
 block(masonry,0x967248,0,1.37,0,2.58,.19,.91,.08)
 for(let s of [-1,1]){
 const x=s*2.48
 for(let j=0;j<8;j++)block(masonry,j%3?stone:0x81795a,x,.32+j*.564,-2.44,1.04+Number(j===0)*.26,.55,1.12,.072).rotation.y=rand()*.048
 block(masonry,0x907b5a,x,4.64,-2.44,1.46,.42,1.42,.1)
 for(let i=0;i<4;i++)block(masonry,0x367968,x,1.26+i*.84,-1.9,.36,.36,.11,.04).rotation.z=pi/4
 }
 block(masonry,stone,0,4.99,-2.44,7.29,.58,1.43,.1)
 bake(masonry)
 const wheels=[-1,0,1].map(n=>{
 const g=group(plinth,n*.743,.84,.46)
 rod(g,0xcc914a,[0,0,-.08],[0,0,.068],.348,.348,24)
 rod(g,0x155757,[0,0,.06],[0,0,.085],.301,.295,24)
 return form(g,new T.PlaneGeometry(.438,.438),icons[0],0,0,.09)
 })
 const gate=group(plinth,0,0,-2.39)
 for(let i=0;i<9;i++)block(gate,i%2?0x537169:0x49615c,0,.26+i*.507,0,3.97,.5,.57,.035)
 for(let i=0;i<2;i++)block(gate,0xad7b42,0,2.15,.29,1.69-i*.21,1.69-i*.21,.1,.035).rotation.z=pi/4
 bake(gate)
 const treasure=group(scene,0,height(0,chest.z)+.29,chest.z)
 block(treasure,0x7f3c1b,0,0,0,1.36,.57,.82,.064)
 const lid=group(treasure,0,.29,-.41)
 block(lid,0xb9742d,0,.11,.41,1.36,.34,.82,.085)
 for(let s of [-1,1]){block(treasure,amber,s*.46,0,0,.108,.61,.88,.025);block(lid,amber,s*.46,.125,.41,.11,.37,.87,.045)}
 const prize=group(treasure,0,.64,0);form(prize,new T.TorusGeometry(.157,.035,8,32),amber)
 form(prize,new T.PlaneGeometry(.243,.243),icons[3]);spiral(prize)
 return (g:Game,t:number,camera:T.Camera)=>{
 disc.visible=!g.stage;disc.rotation.y=sin(t)*.56;disc.position.y=height(mark.x,mark.z)+.33+.063*sin(t*2);glow.material.opacity=.78+.19*sin(t*3)
 conch.visible=!g.shell;beacon.visible=g.stage<4;beacon.position.y=.12+.04*sin(t*1.26)
 beacon.scale.setScalar(1+.15*sin(t*2.46))
 bubbles.children.forEach((m,i)=>{m.position.y=((t*(.74+i*.014)+i*1.56)%5.31)-4.86})
 fish.forEach((f,i)=>{
 const a=.32*t+i*2,r=2.8+i%6
 f.position.set(sin(a)*r,-1.65+.68*sin(i+t*.5),-29+cos(a)*r)
 f.rotation.y=a+.13*cos(t*10+i)
 if(i<6)f.position.set(sin(a)*3.6,-.55+sin(i+t)*.19,-5+cos(a)*1.6)
 f.visible=camera.position.distanceTo(f.position)<20
 })
 gulls.forEach((m,i)=>{
 const a=i*2.73+t*(.083+i*.002)
 m.position.set(sin(a)*(10+i*.76)-3,7+i*.74+cos(a*3)*1.6,-35+cos(a)*8)
 m.rotation.y=a;m.rotation.z=.28*sin(2*a)
 m.children.forEach((w,j)=>w.rotation.z=(j?1:-1)*(.14+.39*sin(i*3+t*3.2)))
 })
 wheels.forEach((m,i)=>m.material=icons[g.wheels[i]])
 gate.position.y=-4.76*g.gate;prize.visible=g.stage>=6
 lid.rotation.x=g.stage===6?-1.67:0
 coral.visible=board.visible=bubbles.visible=camera.position.z< -8
 }
}
