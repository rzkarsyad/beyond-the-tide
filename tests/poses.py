from look import *
def photos(p,s):
 for a,t,y,v in [('Idle',0,0,'Pair'),('Walk',.12,75,''),('Walk',.65,0,''),('Run',.24,80,''),('Jump',.08,80,''),('Jump',.4,40,''),('Jump',.8,75,''),('Sit',.1,145,'Pair'),('Pet',.5,90,'Pair'),('Pet',.5,40,'Contact'),('Feed',.5,90,'Contact'),('Eat',.4,20,'Face'),('Eat',.4,90,'Fruit'),('Swim',.25,90,''),('Grip',.4,170,'Hand'),('Climb',.1,60,'')]:
    i=photos.i;photos.i+=1
    s('p%02d'%i,f"render('{a}',{t},{y},'{v or 'Full body'}')")
photos.i=0
run(photos,454,430,'?lab&test')
