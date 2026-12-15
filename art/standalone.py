"""Pack Vite's JS, styles, fonts, both rigs and attribution into one offline HTML."""
from pathlib import Path
import base64,json,re
out=Path(__file__).resolve().parents[1]/'dist'
def uri(path,mime):
    return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode()
cast={k:uri(out/(k+'.glb'),'model/gltf-binary') for k in ('Kai','Pip')}
page=(out/'index.html').read_text()
css=next((out/'assets').glob('*.css')).read_text()
def inline(m):
    f=out/'assets'/m[1]
    return 'url('+uri(f,'font/'+f.suffix[1:])+')'
css=re.sub(r'url\(\./([^)]*)\)',inline,css)
js=next((out/'assets').glob('*.js')).read_text()
page=re.sub('<script type="module"[^>]+></script>', '', page)
page=re.sub('<link rel="stylesheet"[^>]+>',lambda m:'<style>'+css+'</style>',page)
notice='\n'.join(f.read_text() for f in sorted((out.parent/'licenses').glob('*.txt')))
script='<script type="module">window.embeddedCast='+json.dumps(cast)+';\n'+js.replace('</script','<\\/script')+'</script>'
page=page.replace('</body>',script+'\n<!--\n'+notice.replace('--','—')+'\n-->\n</body>')
assert 'src="./assets' not in page and 'embeddedCast' in js
(out/'Beyond-the-Tide.html').write_text(page)
print('Packed',len(page),'characters')
