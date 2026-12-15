"""Drive actual key handlers on the production game, advancing its simulation deterministically."""
from look import *
import time
def game(p,s):
 def act(name):p.locator('[data-do="'+name+'"]').first.click(timeout=20000)
 def key(k):p.keyboard.press(k)
 def snap(name):
    p.evaluate('draw()')
    p.evaluate('document.getAnimations().forEach(a=>a.finish())')
    s(name,'',True)
    print(name,p.evaluate('[g.stage,g.page,g.prompt,g.p.toArray(),g.dive]'),flush=True)
 def hold(sec,*keys):
    for k in keys:p.keyboard.down(k)
    p.evaluate('(t)=>{for(let i=0;i<Math.round(t*90);i++)g.step(1/90)}',sec)
    for k in keys:p.keyboard.up(k)
 def approach(z):
    p.keyboard.down('Shift');p.keyboard.down('w')
    p.evaluate('(z)=>{let i=0;while(g.p.z>z&&i++<1800)g.step(1/90)}',z)
    p.keyboard.up('w');p.keyboard.up('Shift');hold(.55)
 print('ready',flush=True)
 snap('title')
 act('settings');p.locator('#volume').fill('0.3');act('back')
 act('new');key('Enter');hold(.15)
 snap('shore')
 assert p.evaluate('audio.ctx.state')=='running'
 key('f');hold(1.9);snap('pet');hold(4.1)
 key('b');hold(6);key('r');hold(4)
 assert p.evaluate('g.apples')==1
 approach(2.26);snap('disc');key('e');approach(-.73);key('e')
 assert p.evaluate('g.mounted')
 hold(2.96,'w');snap('raft')
 approach(-25.55);snap('reefboat');key('e')
 assert p.evaluate('g.swimming')
 hold(1.38,'q');snap('dive');key('e');snap('tablet')
 assert p.evaluate('g.page')=='clue'
 act('play');hold(2,'Space');approach(-45.4);snap('arch');key('e')
 assert p.evaluate('g.page')=='puzzle'
 snap('wheels')
 for k in ['1','1','3']:key(k)
 assert p.evaluate('g.stage')==5
 hold(.44,'a','Shift');approach(-50.6);hold(.5,'d','Shift');snap('chest');key('e')
 assert p.evaluate('g.stage')==6
 snap('ending');act('play');key('j');snap('journal');key('m');key('Escape');key('m');snap('chart');key('Escape')
 key('p');snap('photo');key('Escape')
 key('Escape');act('home')
 assert p.evaluate("JSON.parse(localStorage.getItem('btt.s1')).stage") ==6
 p.reload();p.wait_for_function('window.ready',timeout=120000)
 act('load');assert p.evaluate("g.stage===6&&g.page==='play'&&g.apples===1")
 print('PASS complete adventure and reload',flush=True)
 p.evaluate("localStorage.setItem('btt.s1','{invalid');g.setPage('menu')")
 assert p.locator('[data-do=load]').count()==0
 print('PASS corrupted save fallback',flush=True)
run(game,1152,692,'?test')
