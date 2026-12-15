from look import *
def scout(p,s):
 print(p.evaluate('renderer.info.render'))
 s('menu','',True)
 s('start',"g.setPage('play');g.step(.016);draw()",True)
 s('bay',"g.orbit=3.35;draw()",True)
run(scout,1240,740,'?test')
