"""Short live (non-test mode) software rendering smoke sample."""
from look import *
def live(p,s):
 p.set_default_timeout(110000)
 p.evaluate("""()=>{let stamps=[];window.sample=stamps;
 function loop(t){stamps.push(t);if(stamps.length<6)requestAnimationFrame(loop)}requestAnimationFrame(loop)}""")
 p.wait_for_function('sample.length===6',timeout=170000)
 print('frame sample',p.evaluate('sample.slice(1).map((v,i)=>v-sample[i])'),flush=True)
 p.keyboard.press('Enter')
 p.wait_for_selector('.skip',state='attached')
 p.keyboard.press('Enter')
 p.wait_for_selector('#hud',state='attached')
 p.keyboard.down('w')
 p.wait_for_function("document.querySelector('#prompt')?.textContent.includes('disc')",timeout=170000)
 p.keyboard.up('w')
 p.keyboard.press('Escape')
 p.wait_for_selector('.panel',state='attached')
 print('PASS live main loop, entry, movement events, pause',flush=True)
run(live,720,432,'')
