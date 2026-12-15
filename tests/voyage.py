"""Focused regression capture for both hands and the paddle."""
from look import *
def inspect(p,s):
 p.evaluate("""()=>{ g.setPage('play');g.mounted=true;g.stage=2;g.boat.z=-16;
 g.p.copy(g.boat);g.keys.add('KeyW'); for(let i=0;i<227;i++)g.step(1/90);draw()}""")
 for i,yaw in enumerate([0,-1.21,-.46]):
    p.evaluate('(a)=>{g.orbit=a;draw()}',yaw)
    s(['raft','side','stroke'][i],'',True)
 print('paddle render',p.evaluate("renderer.info.render"))
run(inspect,1040,635,'?test')
