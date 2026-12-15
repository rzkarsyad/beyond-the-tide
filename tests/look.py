from playwright.sync_api import sync_playwright
import os,sys,base64
from pathlib import Path
import json
out=Path(os.getenv('OUT','../shots'))
out.mkdir(exist_ok=True,parents=True)
def run(fn,w=960,h=720,url='?lab'):
 with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER','/usr/bin/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
    p=b.new_page(viewport=dict(width=w,height=h))
    p.on('console',lambda m:print(m.type,m.text[:1600],flush=True) if m.type in ('error','warning') else None)
    p.on('pageerror',lambda e:print('ERROR',e,e.stack,flush=True))
    if os.getenv('LIGHT'):p.add_init_script("""localStorage.setItem('btt.options', JSON.stringify({volume:0.1,sensitivity:1,quality:0,reduced:false,hints:true}))""")
    p.goto(os.environ.get('HOST','http://localhost:3000/')+url,timeout=170000)
    p.wait_for_function('window.ready',timeout=170000)
    p.evaluate('document.fonts.ready')
    def shot(name,expr='',ui=False):
        if expr:p.evaluate(expr)
        if ui:p.screenshot(path=str(out/(name+'.png')))
        else:(out/(name+'.png')).write_bytes(base64.b64decode(p.evaluate("document.querySelector('canvas').toDataURL().split(',')[1]")))
    fn(p,shot)
    b.close()
if __name__=='__main__':run(lambda p,s:[s('base'+str(i),'render('+str(a)+')') for i,a in enumerate((0,1.57,3.14))],800,660)
