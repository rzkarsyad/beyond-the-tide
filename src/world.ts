import {discoveries} from './discovery'
import * as T from 'three'
import {Game,wave,settings,dir,height,floor,turn,walls} from './game'
import {ocean} from './sea'
import {island,raft,foreground} from './island'
import {Actor} from './cast'
import {pose,pup,Frame} from './motion'
import {V,form,group,pi,clamp,rad,mix,smooth,block,rod,oval,bake} from './form'
function shadow(scene:T.Scene,r:number){
 const c=document.createElement('canvas');c.width=c.height=128
 const a=c.getContext('2d')!,g=a.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'rgba(36,15,10,.67)');g.addColorStop(.52,'rgba(42,20,10,.31)');g.addColorStop(1,'rgba(52,29,12,0)')
 a.fillStyle=g;a.fillRect(0,0,128,128)
 const m=form(scene,new T.PlaneGeometry(r,r*1.54),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,side:T.DoubleSide}))
 m.rotation.x=-pi/2;m.castShadow=false
 return m
}
export function world(scene:T.Scene,camera:T.PerspectiveCamera,R:T.WebGLRenderer,g:Game,K:Actor,D:Actor,fruit:T.Group,sun:T.DirectionalLight){
 const sea=ocean(scene)
 const discover=discoveries(scene)
 island(scene);const boat=raft(scene)
 scene.add(camera,sun.target)
 const trim=foreground(camera);trim.castShadow=false
 const sunHem=new T.HemisphereLight(0xbce8ff,0xffd6b6,1.56)
 scene.children.filter(c=>c instanceof T.HemisphereLight).forEach(c=>scene.remove(c))
 scene.add(sunHem)
 sun.color.set(0xffeed4);sun.intensity=2.42;sun.castShadow=true
 sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.2,far:70})
 sun.shadow.bias=-.00023;sun.shadow.normalBias=.018;sun.shadow.radius=2
 R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap
 const shadows=[shadow(scene,.81),shadow(scene,.58)]
 const paddle=group(scene)
 rod(paddle,0x8e5429,[0,-.9,0],[0,.46,0],.023)
 block(paddle,0xca7d33,0,-.85,0,.21,.43,.044,.02)
 block(paddle,0x238c86,0,-.94,0,.216,.074,.045)
 bake(paddle)
 const at=V()
 function render(t:number,dt=.016,snap=false){
 const menu=g.page==='menu'||g.page==='reset'||(['credits','settings','help'].includes(g.page)&&g.back==='menu')
 const intro=g.page==='opening',title=intro||menu
 const x=g.boat.x,z=g.boat.z
 const heave=wave(x,z,t)
 boat.position.set(x,.31+heave,z)
 const pitch=(wave(x,z-1.52,t)-wave(x,z+1.52,t))/3.04,roll=(wave(x+1,z,t)-wave(x-1,z,t))/2
 boat.quaternion.setFromEuler(new T.Euler(pitch,0,roll)).multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),g.course))
 boat.updateMatrixWorld()
 const seat=g.mounted||title
 const f:Frame=title?{action:'Sit',phase:0,time:t,face:.74,gaze:-.58+.3*Math.sin(t*.7),lean:-roll*30}:g.frame()
 if(seat){
 K.root.position.copy(boat.localToWorld(V(.235,.006,-.32)))
 D.root.position.copy(boat.localToWorld(V(-.49,.005,-.04)))
 K.root.quaternion.copy(boat.quaternion);D.root.quaternion.copy(boat.quaternion)
 K.root.rotateY(title?-.14:0);D.root.rotateY(title?-.19:.14)
 }else{
 K.root.position.copy(g.p);D.root.position.copy(g.dog)
 K.root.rotation.set(0,g.yaw,0);D.root.rotation.set(0,g.dogYaw,0)
 }
 const pair=f.action==='Feed'||f.action==='Pet'
 pup(D,pair?f:{time:t,phase:g.dogStep,move:seat?0:clamp(g.dogSpeed*1.4,0,1),action:g.swimming&&!seat?'Swim':'Idle',gaze:seat?.2+.64*Math.sin(.8*t):0})
 pose(K,D,fruit,f)
 K.skin.material.color.setScalar(1-g.wet*.29);K.skin.material.roughness=.85-.41*g.wet
 D.skin.material.color.setScalar(g.swimming?.78:1)
 paddle.visible=f.action==='Paddle'
 if(paddle.visible){
 const start=K.b.wristL.localToWorld(V(-.025,-.07,0)),end=K.b.wristR.localToWorld(V(.025,-.07,0))
 paddle.position.copy(start);paddle.quaternion.setFromUnitVectors(V(0,1,0),end.sub(start).normalize())
 }
 shadows.forEach((m,i)=>{
 const p=i?D.root.position:K.root.position
 m.position.copy(p);m.visible=seat||floor(p.x,p.z)>-.1
 m.position.y+=.014-(i?0:g.air)
 m.rotation.set(-pi/2,0,i?g.dogYaw:g.yaw)
 if(seat){m.quaternion.copy(boat.quaternion);m.rotateX(-pi/2)}
 else{
 const gradX=(floor(p.x+.1,p.z)-floor(p.x-.1,p.z))*5,gradZ=(floor(p.x,p.z+.1)-floor(p.x,p.z-.1))*5
 m.quaternion.setFromUnitVectors(V(0,0,1),V(-gradX,1,-gradZ).normalize())
 }
 })
 trim.visible=menu
 camera.fov=title?54:58
 if(title){
 const a=camera.aspect,wide=clamp(a/1.68,.67,1.41)
 camera.position.set(.03+Math.sin(t*.16)*.092,1.44+.037*Math.cos(t*.53),.05)
 camera.rotation.set(.048+.005*Math.sin(t*.25),.326*wide,0,'YXZ')
 if(intro){
 const v=smooth(0,1,g.intro/5.5)
 camera.position.set(-3.85*Math.sin(v*pi),mix(1.62,.39,Math.sin(v*pi)),.05-3.98*Math.sin(pi*v))
 camera.lookAt(V(0,1,-3.92).lerp(V(-5,1,-18),Math.abs(v-.5)*2))
 }
 }else{
 const pivot=g.p.clone();pivot.y+=(g.mounted?.95:g.swimming?-.03:g.task==='Sit'?.54:pair?.75:1.025)-g.air*.6
 if(g.page==='photo')pivot.add(g.photo)
 at.lerp(pivot,snap||settings.reduced?1:1-Math.exp(-dt*12))
 const aim=g.orbit+(pair?1.24*smooth(.01,.34,g.phase)*smooth(.994,.67,g.phase):0)
 const dist=pair?mix(g.zoom,2.61,smooth(.02,.4,g.phase)*smooth(.98,.72,g.phase)):g.mounted?g.zoom+1.4:g.zoom
 const offset=dir(aim).multiplyScalar(Math.cos(g.elev));offset.y=Math.sin(g.elev)
 let len=dist
 for(let d=.54;d<dist;d+=.17){
 const probe=at.clone().addScaledVector(offset,d)
 if(walls.some(([x,z,r])=>Math.hypot(probe.x-x,probe.z-z)<r&&probe.y<(z===-48?2.36:6))||probe.y<height(probe.x,probe.z)+.18){len=Math.max(.66,d-.19);break}
 }
 camera.position.copy(at).addScaledVector(offset,len)
 if(g.dive>.5)camera.position.y=Math.min(-.22,at.y+.81)
 else if(g.page!=='photo')camera.position.y=Math.max(.19,camera.position.y)
 camera.lookAt(at)
 }
 camera.updateProjectionMatrix()
 sun.target.position.copy(K.root.position)
 sun.position.copy(sun.target.position).add(V(14,17,6))
 sea(g,camera,t)
 discover(g,t,camera)
 R.render(scene,camera)
 }
 return render
}
