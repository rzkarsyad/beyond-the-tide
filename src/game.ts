import * as T from 'three'
import {V,clamp,mix,smooth,pi} from './form'
import {Action,duration,Frame} from './motion'
const {sin,cos,hypot,max,min,abs}=Math
export function height(x:number,z:number){
 const beach=1-Math.hypot((x+5)/21,(z-15)/15)
 const shoal=1-hypot(x/9,(z+51)/9)
 const noise=.14*sin(x*.68+z*.22)+.12*cos(z*.77-x*.33)+.07*sin(x*1.1+z*.55)
 return max(min(3.25,beach*5.6)+noise,min(1.04,shoal*5.5)+noise*.46,-4.35+noise+.65*cos(z*.23)+.45*sin(x*.36))
}
export function floor(x:number,z:number){return abs(x-1.86)<.89&&z>-4.64&&z<2.6?max(.59,height(x,z)):height(x,z)}
export const mark=V(-1,0,1.85),reef=V(0,0,-29),temple=V(0,0,-47.7),chest=V(0,0,-51.6),tree=V(-5.35,0,6.9),shell=V(-9,0,2.6)
export const dist=(p:T.Vector3,q:T.Vector3)=>hypot(p.x-q.x,p.z-q.z)
export const dir=(a:number)=>V(sin(a),0,cos(a))
export const turn=(a:number,b:number,f:number)=>a+Math.atan2(sin(b-a),cos(b-a))*clamp(f,0,1)
export function wave(x:number,z:number,t:number){return .078*sin(x*.73+z*.89+1.5*t)+.048*sin(1.1*x-.43*z-1.17*t)+.022*cos(2.4*z+.8*x+t*2.2)}
export const stateKey='btt.s1'
export const settingsKey='btt.options'
export const settings={volume:.45,sensitivity:1,quality:1,reduced:false,hints:true}
try{
 const v=JSON.parse(localStorage.getItem(settingsKey)||'null')
 if(v&&v.volume>=0&&v.volume<=1&&[0,1,2].includes(v.quality)&&v.sensitivity>=.25&&v.sensitivity<=2.5)for(const k in settings)if(typeof v[k]===typeof (settings as any)[k])(settings as any)[k]=v[k]
}catch{}
export const objectives=['Find what washed ashore','Board the raft with Pip','Sail to the Coral Garden','Dive to the carved tablet','Unlock the Giant Arch','Open the hidden chest','The sea road is open']
export const clues=['Look for a glint by the water.','The raft is moored beside the dock.','Head straight for the rock arch. Watch for a ring of bubbles.','Swim down beside the bubbles. Read the three marks on the stone.','Match the reef’s three symbols on the stone wheels under the arch.','Step past the stone wheels into the open shrine.','Your journal holds the first story. The bay is yours to explore.']
export type Page='menu'|'play'|'pause'|'settings'|'credits'|'journal'|'map'|'bag'|'puzzle'|'clue'|'ending'|'photo'|'reset'|'opening'|'help'
export const symbols=['Sun','Wave','Moon','Star'],solution=[2,0,1]
export const walls:number[][]=[[-14,-50,7],[14,-50,7],[0,-48,.98],[-9,11,2.8],[7,13,2.9],[-5,7,.57],[-6,2,.37],[5.7,3.6,.35],[-12,4,.45]]
export function constrain(p:T.Vector3,raft=false){
 for(const [x,z,r] of walls){
 const d=hypot(p.x-x,p.z-z),limit=r+(raft?1.19:.26)
 if(d<limit&&d>.0001){p.x=x+(p.x-x)*limit/d;p.z=z+(p.z-z)*limit/d}
 }
 p.x=clamp(p.x,-37,37);p.z=clamp(p.z,-63,34)
}
type Task='Pet'|'Feed'|'Eat'|'Jump'|'Sit'
const start=()=>V(-1,0,6.6)
export class Game{
 page:Page='menu';back:Page='menu';stage=0;time=0;elapsed=0;intro=0
 p=start();dog=V(-2,0,6);boat=V(0,0,-3.56);yaw=pi;dogYaw=pi;course=pi;orbit=0;elev=.245;zoom=4.1
 keys=new Set<string>();speed=0;dogSpeed=0;stride=0;dogStep=0;air=0;vy=0;sitting=false;mounted=false;swimming=false;dive=0;oxygen=1;apples=3;shell=false;wet=0;wheels=[0,0,0];call=0;lastSound=-1
 task:Task|null=null;phase=0;ready=false;dogWait=0;message='';notice=0;stationary=0;reading=false;flash=0;gate=0
 velocity=V();photo=V();hintTime=0;seen=new Set<string>()
 fx=(name:string)=>{}
 ui=()=>{}
 get loc(){return this.p.z< -41?'Giant Arch':this.p.z< -19?'Coral Garden':this.p.z< -5?'Sapphire Sound':'Seabreeze Island'}
 get dry(){return !this.mounted&&!this.swimming&&!this.air}
 get prompt(){
 if(this.task)return this.task==='Sit'?'Stand up':''
 if(this.mounted)return this.stage===3&&dist(this.p,reef)<6?'Leave raft to dive':'Leave raft'
 if(this.stage===0&&dist(this.p,mark)<2.05)return 'Inspect the sun disc'
 if(this.stage>=2&&dist(this.p,reef)<3.35&&this.dive>1.25)return 'Read the reef tablet'
 if(this.stage>=4&&this.stage<5&&dist(this.p,temple)<3.1)return 'Turn the stone wheels'
 if(this.stage===5&&dist(this.p,chest)<2.45)return 'Open the chest'
 if(dist(this.p,this.boat)<3.18)return 'Board raft'
 if(dist(this.p,tree)<2.2&&this.apples<5)return 'Pick a mango'
 if(dist(this.p,shell)<1.7&&!this.shell)return 'Collect conch'
 return ''
 }
 tell(m:string){this.message=m;this.notice=3.5}
 setPage(p:Page){this.page=p;this.keys.clear();this.ui()}
 advance(n:number,m:string){if(n>this.stage){this.stage=n;this.fx('found');this.tell(m);this.hintTime=0;this.save()}}
 interact(){
 const action=this.prompt
 if(!action)return
 if(this.task==='Sit'){this.task=null;return}
 if(this.mounted){this.mounted=false;this.speed=0;this.velocity.setScalar(0)
 const side=dir(this.course+pi/2)
 this.p.copy(this.boat).addScaledVector(side,1.39)
 if(dist(this.boat,reef)<6)this.p.copy(this.boat).lerp(reef,.36).addScaledVector(side,1.06)
 this.dog.copy(this.boat).addScaledVector(side,-1.32);this.swimming=floor(this.p.x,this.p.z)<-.7;this.dive=0
 this.fx('splash');this.save();return}
 if(action==='Board raft'){
 if(this.stage===0){this.tell('Pip found something bright on the beach.');return}
 this.mounted=true;this.swimming=false;this.dive=0;this.speed=0;this.orbit=this.course-pi;this.elev=.2
 this.advance(2,'Pip is aboard. Follow the arch.');this.save()}
 else if(action.includes('disc'))this.advance(1,'Sun disc   ·   Added to journal')
 else if(action.includes('tablet')){this.advance(4,'A sequence carved in coral');this.setPage('clue')}
 else if(action.includes('wheels'))this.setPage('puzzle')
 else if(action.includes('chest')){this.advance(6,'The navigator’s compass');this.setPage('ending')}
 else if(action.includes('mango')){this.apples++;this.tell('A ripe mango for the journey');this.fx('found');this.save()}
 else if(action.includes('conch')){this.shell=true;this.tell('Rose conch   ·   A voice from the sea');this.fx('found');this.save()}
 }
 dial(i:number){
 if(this.page!=='puzzle')return
 this.wheels[i]=(this.wheels[i]+1)%4;this.fx('stone')
 if(this.wheels.every((v,i)=>v===solution[i])){this.advance(5,'The tide gate is opening');this.setPage('play')}
 this.save();this.ui()
 }
 startTask(task:Task){
 if(this.task||!this.dry)return
 if((task==='Feed'||task==='Eat')&&!this.apples){this.tell('Pick more fruit beside the village path.');return}
 this.task=task;this.phase=0;this.ready=task!=='Pet'&&task!=='Feed';this.dogWait=0
 if(task!=='Jump'){this.velocity.setScalar(0);this.speed=0}
 }
 press(key:string){
 if(this.page!=='play')return
 if(key==='KeyE')this.interact()
 else if(key==='KeyG'){this.call=4;this.fx('call')}
 else if(key==='KeyF')this.startTask('Pet')
 else if(key==='KeyB')this.startTask('Feed')
 else if(key==='KeyR')this.startTask('Eat')
 else if(key==='KeyX')this.startTask('Sit')
 else if(key==='Space')this.startTask('Jump')
 }
 step(dt:number){
 const down=(...keys:string[])=>+keys.some(k=>this.keys.has(k))
 this.time+=dt;this.elapsed+=dt;this.hintTime+=dt;this.notice-=dt;this.call-=dt
 if(this.stage>=5)this.gate=min(1,this.gate+dt*.5)
 const x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),z=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')
 const last=this.p.clone()
 if(this.mounted){
 this.course-=x*dt*1.08;this.yaw=this.course
 this.speed=mix(this.speed,z*5.6,dt*1.66)
 const next=this.boat.clone().addScaledVector(dir(this.course),this.speed*dt);constrain(next,true)
 if(height(next.x,next.z)<-.12&&!(abs(next.x-1.86)<1.65&&next.z>-5.7))this.boat.copy(next)
 else this.speed*=.81
 this.p.copy(this.boat);this.dog.copy(this.boat);this.p.y=wave(this.p.x,this.p.z,this.time)+.31
 this.stride=(this.stride+dt/1.36)%1
 if(x||z)this.orbit=turn(this.orbit,this.course-pi,dt*2.4)
 }else{
 const sprint=down('ShiftLeft','ShiftRight'),move=V(x,0,-z).applyAxisAngle(V(0,1),this.orbit).normalize()
 if(this.task==='Sit'&&(x||z))this.task=null
 if(this.task&&this.task!=='Jump')move.setScalar(0)
 if(z||x)this.seen.add('move')
 const speed=this.swimming?2.65+sprint*1.27:sprint?4.02:down('AltLeft','KeyC')?2.06:1.16
 this.velocity.lerp(move.multiplyScalar(speed),dt*(this.air?4:this.swimming?5:12))
 this.speed=this.velocity.length()
 if(this.speed>.075)this.yaw=turn(this.yaw,Math.atan2(this.velocity.x,this.velocity.z),dt*13)
 this.p.addScaledVector(this.velocity,dt);constrain(this.p)
 const h=floor(this.p.x,this.p.z)
 const swim=h< (this.swimming?-.58:-.78)&&this.air<.01&&this.task!=='Jump'
 if(swim!==this.swimming){this.fx('splash');this.swimming=swim;if(swim)this.task=null}
 if(swim){
 const dive=down('ControlLeft','ControlRight','KeyQ')-down('Space')
 const bottom=max(0,-h-.65)
 this.dive=clamp(this.dive+(this.oxygen<=0?-3:dive*2.1)*dt,0,bottom)
 if(this.dive>.33)this.oxygen=max(0,this.oxygen-dt/48)
 else this.oxygen=min(1,this.oxygen+dt*.4)
 this.p.y=wave(this.p.x,this.p.z,this.time)-this.dive
 this.wet=1
 }else{
 this.dive=0;this.oxygen=1;this.wet=max(0,this.wet-dt*.024)
 if(this.task==='Jump'&&this.phase>=.185&&this.phase<.69){
 if(!this.air&&!this.vy)this.vy=3.05
 this.vy-=11.15*dt;this.air=max(.00001,this.air+this.vy*dt)
 }else if(this.air){this.air=0;this.vy=0;this.fx('step')}
 this.p.y=h+this.air
 }
 const stride=this.swimming?1.45:mix(1.02,2.75,smooth(1.16,3.85,this.speed))
 this.stride=(this.stride+(this.swimming?dt/stride:dist(this.p,last)/stride))%1
 if(!this.task&&this.speed>.35&&this.lastSound!==Math.floor(this.stride*2)){
 this.lastSound=Math.floor(this.stride*2);this.fx(this.swimming||h<-.04?'splash':'step')}
 this.follow(dt)
 }
 if(this.stage===2&&dist(this.p,reef)<6)this.advance(3,'Coral Garden   ·   Something glows below')
 if(this.task&&this.ready){
 const prev=this.phase
 this.phase+=dt/(duration[this.task]||3)
 if(this.task==='Sit')this.phase%=1
 if(this.task==='Feed'||this.task==='Eat'){
 const bite=this.task==='Eat'?.52:.58
 if(prev<bite&&this.phase>=bite){this.apples--;this.fx('bite');this.save()}
 }
 if(this.phase>=1){if(this.task==='Pet'||this.task==='Feed')this.fx('bark');this.task=null;this.phase=0}
 }
 this.stationary=this.speed<.05?this.stationary+dt:0
 }
 follow(dt:number){
 const sync=this.task==='Pet'||this.task==='Feed'
 const target=sync?this.p.clone().addScaledVector(dir(this.yaw),this.task==='Pet'?.88:1.055).addScaledVector(dir(this.yaw+pi/2),.245):
 this.stage===0&&dist(this.p,mark)<6&&this.call<0?mark.clone().add(V(-.72,0,.21)):
 this.p.clone().addScaledVector(dir(this.yaw),this.call>0?.64:-.48).addScaledVector(dir(this.yaw+pi/2),1.04)
 const d=dist(this.dog,target)
 const pace=sync?min(3,d*9):min(5.4,max(0,d-.43)*3.25)
 this.dogSpeed=pace
 if(pace>.05){
 const a=Math.atan2(target.x-this.dog.x,target.z-this.dog.z)
 this.dog.addScaledVector(dir(a),min(d,pace*dt))
 this.dogYaw=turn(this.dogYaw,sync&&d<.4?this.yaw+pi:a,dt*11)
 this.dogStep=(this.dogStep+dt*min(pace/.72,3.3))%1
 }else this.dogYaw=turn(this.dogYaw,sync?this.yaw+pi:Math.atan2(this.p.x-this.dog.x,this.p.z-this.dog.z),dt*5)
 const h=floor(this.dog.x,this.dog.z)
 this.dog.y=sync?mix(h,this.p.y,smooth(.65,.05,d)):max(h,wave(this.dog.x,this.dog.z,this.time)-.355)
 if(sync&&d<.034){this.ready=true;this.dogSpeed=0}
 }
 frame():Frame{
 let action:Action=this.mounted?(abs(this.speed)>.25?'Paddle':'Sit'):this.swimming?(this.dive>.27?'Dive':this.speed>.3?'Swim':'Tread'):this.speed>2.3?'Run':this.speed>.08?'Walk':'Idle'
 if(this.task&&this.ready)action=this.task
 const p=this.p,n=dir(this.yaw+pi/2)
 const ankles=[1,-1].map(s=>clamp(floor(p.x+.087*n.x*s,p.z+.087*n.z*s)-p.y+this.air,-.09,.09))
 return {action,time:this.time,phase:this.task?this.phase:this.stride,move:this.task||this.swimming||this.mounted?0:smooth(0,1.16,this.speed),run:smooth(1.16,3.8,this.speed),ankles,gaze:this.stationary>2?.32*sin(this.time*.74):0}
 }
 data(){return {v:1,p:this.p.toArray(),dog:this.dog.toArray(),boat:this.boat.toArray(),yaw:this.yaw,course:this.course,orbit:this.orbit,mounted:this.mounted,dive:this.dive,stage:this.stage,shell:this.shell,apples:this.apples,wheels:this.wheels}}
 save(){try{localStorage.setItem(stateKey,JSON.stringify(this.data()));return true}catch{this.tell('Storage unavailable. Export your journey from Settings.');return false}}
 restore(data:any){
 if(!valid(data))return false
 this.p.fromArray(data.p);this.dog.fromArray(data.dog);this.boat.fromArray(data.boat)
 for(const k of ['yaw','course','orbit','mounted','dive','stage','shell','apples','wheels'] as const)(this as any)[k]=data[k]
 this.swimming=!this.mounted&&floor(this.p.x,this.p.z)<-.7
 this.gate=+(this.stage>=5);this.velocity.setScalar(0);this.speed=this.air=this.vy=this.phase=this.notice=0;this.task=null
 this.oxygen=1;this.elev=.245;this.zoom=4.1;this.hintTime=0;this.seen.clear()
 return true
 }
}
export function valid(o:any){
 const triple=(a:any)=>Array.isArray(a)&&a.length===3&&a.every((n:any)=>Number.isFinite(n)&&Math.abs(n)<100)&&a[0]>=-37&&a[0]<=37&&a[2]>=-63&&a[2]<=34
 return !!(o&&o.v===1&&[o.p,o.dog,o.boat].every(triple)&&[o.yaw,o.course,o.orbit,o.dive].every(Number.isFinite)&&o.dive>=0&&o.dive<8&&Number.isInteger(o.stage)&&o.stage>=0&&o.stage<=6&&typeof o.mounted==='boolean'&&typeof o.shell==='boolean'&&Number.isInteger(o.apples)&&o.apples>=0&&o.apples<=5&&Array.isArray(o.wheels)&&o.wheels.length===3&&o.wheels.every((v:any)=>Number.isInteger(v)&&v>=0&&v<4))
}
export function saved(){
 try{const v=JSON.parse(localStorage.getItem(stateKey)||'null');return valid(v)?v:null}catch{return null}
}
