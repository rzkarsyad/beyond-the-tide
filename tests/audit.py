from look import *
def audit(p,s):
 result=p.evaluate("""()=>{
 const metrics={}
 for(let a of [K,D]){
 let g=a.skin.geometry,{position,skinWeight,skinIndex}=g.attributes,max=0,err=0
 for(let i=0;i<position.count;i++){
 let sum=0;for(let j=0;j<4;j++){sum+=skinWeight.getComponent(i,j);max=Math.max(max,skinIndex.getComponent(i,j))}
 err=Math.max(err,Math.abs(1-sum))}
 metrics[a.skin.name]={bones:Object.keys(a.b).length,maxJoint:max,maxSumError:err,vertices:position.count}
 if(max>=Object.keys(a.b).length||err>1e-5)throw Error("weights")
 }
 let count=0,nan=0,length=0,unit=0,tests={},reach={}
 for(let A of ['Idle','Walk','Run','Jump','Eat','Pet','Feed','Tread','Swim','Dive','Sit','Paddle','Climb','Grip']){
 let height=100,drift=[],last=null,max=0,contact=[],toe=100
 for(let i=0;i<=60;i++){
 let t=i/60;apply(A,t);count++
 for(let a of [K,D])for(let [name,b] of Object.entries(a.b)){
 if(!b.matrixWorld.elements.every(Number.isFinite))nan++
 unit=Math.max(unit,Math.abs(b.quaternion.length()-1))
 if(!['hips','rump'].includes(name))length=Math.max(length,Math.abs(b.position.length()-a.rest[name].length()))
 }
 const v=K.root.position.clone().setScalar(0),ankle=K.b.ankleL
 const pos=ankle.localToWorld(v.clone().set(0,-.085,0))
 height=Math.min(height,pos.y)
 toe=Math.min(toe,ankle.localToWorld(v.clone().set(0,-.085,.168)).y)
 if(A==='Walk'&&t>.112&&t<.43){pos.z+=1.02*t;drift.push(pos.z)}
 if(last)max=Math.max(max,K.b.armL.quaternion.angleTo(last)*180/Math.PI)
 last=K.b.armL.quaternion.clone()
 if(i>=25&&i<=30&&['Pet','Feed','Eat'].includes(A)){
 let goal=A==='Eat'?K.b.head.localToWorld(v.clone().set(0,.027,.133)):D.b.skull.localToWorld(A==='Feed'?v.clone().set(0,-.046,.225):v.clone().set(0,.168,.016))
 let tip=A==='Pet'?K.b.wristL.localToWorld(v.clone().set(-.02,-.069,0)):fruit.getWorldPosition(v.clone())
 contact.push({dist:+(tip.distanceTo(goal)*1000).toFixed(2),xyz:tip.sub(goal).toArray().map(v=>Math.round(v*1000))})
 }
 }
 tests[A]={minHeelMm:Math.round(height*1000),minToeMm:Math.round(toe*1000),maxArmStepDeg:+max.toFixed(2)}
 if(drift.length)tests[A].stanceSpreadMm=1000*(Math.max(...drift)-Math.min(...drift))
 if(contact.length)reach[A]=contact
 }
 if(nan||length>1e-6||unit>1e-5)throw Error("invalid transforms")
 return {metrics,count,nan,length,unit,tests,reach}
}""")
 print(json.dumps(result,indent=2))
 (out/'motion.json').write_text(json.dumps(result,indent=2))
run(audit,480,400,'?lab&test')
