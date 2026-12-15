import {Game,settings} from './game'
export class Soundscape{
 ctx?:AudioContext;bus!:GainNode;waves!:GainNode;filter!:BiquadFilterNode;noise!:AudioBuffer
 next=0;note=0
 unlock(){
 if(this.ctx){void this.ctx.resume();return}
 const c=this.ctx=new AudioContext()
 this.bus=c.createGain();this.bus.gain.value=settings.volume*.58
 this.filter=c.createBiquadFilter();this.filter.frequency.value=14500
 this.bus.connect(this.filter).connect(c.destination)
 this.noise=c.createBuffer(1,c.sampleRate*4,c.sampleRate)
 const buf=this.noise.getChannelData(0)
 for(let i=0;i<buf.length;i++)buf[i]=Math.random()*2-1
 const air=c.createBufferSource();air.buffer=this.noise;air.loop=true
 const hiss=c.createBiquadFilter();hiss.type='lowpass';hiss.frequency.value=1020
 this.waves=c.createGain();this.waves.gain.value=.07
 air.connect(hiss).connect(this.waves).connect(this.bus);air.start()
 }
 tone(freq:number,d:number,g:number,delay=0,end=freq,type:OscillatorType='sine'){
 const c=this.ctx;if(!c)return
 const s=c.createOscillator(),gain=c.createGain(),t=c.currentTime+delay
 s.type=type;s.frequency.setValueAtTime(freq,t);s.frequency.exponentialRampToValueAtTime(end,t+d)
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(g,t+.025);gain.gain.exponentialRampToValueAtTime(.0001,t+d+.03)
 s.connect(gain).connect(this.bus);s.start(t);s.stop(t+d+.06)
 }
 burst(hz:number,d:number,g:number){
 const c=this.ctx;if(!c)return
 const s=c.createBufferSource(),f=c.createBiquadFilter(),a=c.createGain()
 s.buffer=this.noise;f.type='bandpass';f.frequency.value=hz
 const t=c.currentTime
 a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0001,t+d)
 s.connect(f).connect(a).connect(this.bus);s.start(t,Math.random()*2);s.stop(t+d)
 }
 fx(name:string){
 if(name==='found')[392,493.88,587.33,783.99,987.77].forEach((f,i)=>this.tone(f,1.82,.116,i*.134))
 else if(name==='step')this.burst(470+Math.random()*180,.24,.34)
 else if(name==='splash')this.burst(1350,.55,.32)
 else if(name==='stone'){this.burst(186,.66,.87);this.tone(160,.41,.18,0,73)}
 else if(name==='bite')this.burst(2670,.22,.36)
 else if(name==='call'){this.tone(867,.27,.144,0,1270);this.tone(1204,.47,.15,.21,890)}
 else if(name==='bark'){this.tone(392,.23,.128,0,165,'triangle');this.tone(650,.172,.076,.01,373,'triangle');this.burst(660,.2,.23)}
 else this.tone(576,.38,.068)
 }
 update(g:Game){
 const c=this.ctx;if(!c)return
 const t=c.currentTime
 this.bus.gain.setTargetAtTime(settings.volume*.58,t,.05)
 this.filter.frequency.setTargetAtTime(g.dive>.46?445:14500,t,.21)
 this.waves.gain.setTargetAtTime(.118+.061*Math.sin(t*.75)+.014*Math.sin(t*2.63),t,.21)
 if(t>this.next){
 const notes=[62,69,73,76,74,69,66,0,59,66,69,74,78,0,76,73,57,64,69,73,71,69,64,0,55,62,69,71,69,66,62,0],n=notes[this.note++%notes.length]
 if(n){const f=440*2**((n-69)/12)
 this.tone(f,2.9,.084);this.tone(f*2,.86,.016)
 if(this.note%8===1){this.tone(f*.5,6.2,.112);this.tone(f*.75,5.1,.072,.23)}
 }
 this.next=t+(this.note%32===0?12:.56)
 if(this.note%18===7&&g.dive<.3){this.tone(1330,.23,.033,0,2110);this.tone(1640,.18,.031,.21,2040)}
 }
 }
}
