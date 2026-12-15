from look import *
def run_sheet(p,s):
 clips={'Walk':(12,82),'Run':(12,65),'Jump':(16,69),'Swim':(8,55),'Dive':(6,133),'Tread':(6,34),'Pet':(8,94),'Eat':(8,67),'Feed':(8,86),'Paddle':(8,48),'Climb':(4,67)}
 for name,(count,yaw) in clips.items():
    if os.getenv('OAR') and name!='Paddle':continue
    if os.getenv('DETAILS') and name not in ['Walk','Paddle']:continue
    for i in range(count):
        view='Pair' if name in ['Pet','Feed'] else 'Full body'
        phase=i/(count-1) if name in ['Pet','Eat','Feed','Jump'] else i/count
        s(f'{name}-{i:02}',f"render('{name}',{phase},{yaw},'{view}',{14 if name in ['Swim','Dive','Tread'] else 4})")
    print(name,flush=True)
 if os.getenv('OAR'):return
 for view in ['Pip','Muzzle','Face','Hair','Shoulder','Wrist','Hand','Foot','Elbow']:
    s('view-'+view,f"render('Idle',.2,{70 if view in ['Pip','Hand','Wrist','Shoulder','Elbow'] else 24},'{view}',4)")
 for yaw in [0,-90,90,180,33]:
    for name in ['Idle','Walk','Jump']:
        s(name+'-yaw'+str(yaw),f"render('{name}',.26,{yaw},'Full body',4)")
 for i,name in enumerate(['Pet','Feed','Eat','Grip']):
    s(name+'-close',f"render('{name}',.46,{52 if i<2 else 76},'{['Contact','Contact','Fruit','Hand'][i]}',6)")
 s("lab","render('Walk',.3,24,'Full body',1)",True)
run(run_sheet,380,398,'?lab&test')
