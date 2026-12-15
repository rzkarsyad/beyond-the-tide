import * as T from "three";
import { V, form, grid, random, pi } from "./form";
import { Game, height, settings } from "./game";
const noiseCode = `
uniform float clock;
uniform sampler2D grain;
float N(vec2 uv){return texture2D(grain,uv/256.).r;}
float fb(vec2 p){
 mat2 q=mat2(1.61,1.27,-1.27,1.61);
 float f=.51*N(p);p=q*p;
 f+=.26*N(p);p=q*p;f+=.13*N(p);p=q*p;f+=.07*N(p);p=q*p;return f+.03*N(p);
}
`;
function grain() {
  const r = random(65),
    data = new Uint8Array(256 * 256);
  for (let i = 0; i < data.length; i++) data[i] = r() * 255;
  const t = new T.DataTexture(data, 256, 256, T.RedFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}
export function ocean(scene: T.Scene) {
  const uni = {
    clock: { value: 0 },
    grain: { value: grain() },
    wake: { value: V() },
    diver: { value: V() },
    sub: { value: 0 },
    rough: { value: 0 },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(164, 44, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: uni,
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        noiseCode +
        `
 varying vec3 ray;
 void main(){
 vec3 d=normalize(ray);
 vec3 sun=normalize(vec3(.28,.53,-1.));
 float cosTheta=max(dot(sun,d),0.);
 float up=max(0.,d.y);
 vec3 base=mix(vec3(.76,.94,.98),vec3(.05,.53,.86),smoothstep(-.07,.39,up));
 base=mix(base,vec3(.045,.29,.65),smoothstep(.29,.96,up));
 vec2 uv=d.xz/(up+.115)*2.22+vec2(17.3+clock*.012,6.3);
 float f=fb(uv)+.075*fb(uv*5.-clock*.03);
 float sunlit=fb(uv+vec2(.032,-.09))-f;
 vec3 cloud=mix(vec3(.60,.76,.86),vec3(1.,.992,.928),clamp(1.18-(f-.50)*3.+sunlit*1.8,0.,1.));
 float amount=smoothstep(.499,.583,f)*smoothstep(-.03,.12,up);
 vec3 col=mix(base,cloud,amount);
 col=mix(col,vec3(1.,.985,.88),.42*pow(cosTheta,9.));
 col+=vec3(1.,.86,.54)*(.28*pow(cosTheta,84.)+.84*pow(cosTheta,1250.));
 col=mix(col,vec3(.83,.95,.96),1.-smoothstep(.005,.083,up));
 gl_FragColor=vec4(col,1.);
 }`,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);
  const g = grid(150, 167, (u, v) => {
    const x = (u - 0.5) * 2,
      z = (v - 0.5) * 2;
    return [x * 42 + x ** 9 * 108, 0, z * 60 + z ** 9 * 96 - 15];
  });
  const p = g.attributes.position,
    bed = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) bed[i] = height(p.getX(i), p.getZ(i));
  g.setAttribute("bed", new T.BufferAttribute(bed, 1));
  const sea = new T.Mesh(
    g,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float clock;attribute float bed;varying vec3 P;varying float depth;
 void main(){
 P=position;float x=P.x,z=P.z,t=clock;
 P.y=.078*sin(x*.73+z*.89+1.5*t)+.048*sin(1.1*x-.43*z-1.17*t)+.022*cos(2.4*z+.8*x+t*2.2);
 depth=P.y-bed;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,
      fragmentShader:
        noiseCode +
        `
 varying vec3 P;varying float depth;uniform vec3 wake,diver;uniform float sub;
 float wavelet(vec2 u){
 return .50*N(u*vec2(2.75,6.2)+vec2(.62,-.65)*clock)+.30*N(u*vec2(6.6,10.4)-clock*1.1)+.20*N(u*vec2(11.8,27.7)+clock*.6);
 }
 void main(){
 vec2 u=P.xz;vec3 v=normalize(cameraPosition-P);float r=length(P-cameraPosition);
 float s=clock;
 float small=wavelet(u);
 float a=.73*u.x+.89*u.y+1.5*s,b=1.1*u.x-.43*u.y-1.17*s;
 vec2 grad=vec2(.057*cos(a)+.053*cos(b)-.0176*sin(2.4*u.y+.8*u.x+s*2.2),.0694*cos(a)-.0206*cos(b)-.053*sin(2.4*u.y+.8*u.x+s*2.2));
 grad+=(vec2(wavelet(u+vec2(.047,0)),wavelet(u+vec2(0,.035)))-small)*.54;
 float ring=distance(diver.xz,u);
 grad+=.10*sin(22.*ring-clock*8.)*exp(-ring*1.35);
 vec3 norm=normalize(vec3(-grad.x,1.,-grad.y));
 vec3 ref=reflect(-v,norm);
 float fr=pow(1.-clamp(dot(v,norm),0.,1.),3.);
 float noise=fb(.7*u+.23*small);
 float deep=smoothstep(.1,5.8,depth+noise*1.8-1.);
 vec3 water=mix(vec3(.20,.885,.804),vec3(.008,.54,.673),deep);
 water=mix(water,vec3(.035,.39,.6),smoothstep(18.,65.,r)*.85);
 water+=vec3(.02,.16,.145)*(noise-.5)*1.9;
 vec3 sky=mix(vec3(.75,.956,.99),vec3(.115,.59,.88),smoothstep(.0,.68,ref.y));
 // Reflected rock and dark fringe beneath the arch
 vec2 q=u+ref.xz*max(0.,(-50.-u.y)/min(-.01,ref.z));
 float cliff=(1.-smoothstep(17.,23.,abs(q.x)))*smoothstep(6.,10.,abs(q.x)+noise*4.)*(1.-smoothstep(0.,.15,ref.z));
 sky=mix(sky,vec3(.045,.37,.37),cliff*(1.-smoothstep(23.,49.,abs(P.z+50.)))*.79);
 vec3 col=mix(water,sky,.14+.68*fr);
 float glint=pow(max(0.,dot(ref,normalize(vec3(.28,.45,-1.)))),210.);
 float sp=smoothstep(.731,.865,small)*(.45+.65*pow(max(ref.z*-.95,0.),4.));
 float foam=1.-smoothstep(.015,.17,abs(depth-.13+.09*sin(clock*2.)+.23*(small-.5)));
 foam+=.6*(1.-smoothstep(.05,.45,abs(depth-.23)))*smoothstep(.54,.72,small);
 float trail=length(wake.xz-u);
 foam+=.94*(1.-smoothstep(.0,.49,abs(trail-1.47+noise*.45)))*smoothstep(.4,.69,small);
 foam+=.9*(1.-smoothstep(.05,.37,abs(ring-.46)))*smoothstep(.38,.74,small);
 col=mix(col,vec3(.92,1.,.985),clamp(foam+sp,0.,1.))+vec3(1.,.98,.82)*glint*1.63;
 col=mix(col,vec3(.68,.874,.92),smoothstep(41.,124.,r));
 float alpha=clamp(.25+deep*.60+fr*.66+foam+sp+glint,0.,1.);
 if(sub>.5){col=mix(vec3(.18,.82,.79),vec3(.76,1.,.95),smoothstep(.3,.91,small));alpha=.81;}
 gl_FragColor=vec4(col,alpha);
 }`,
    }),
  );
  sea.renderOrder = 1;
  scene.add(sea);
  const land = grid(154, 211, (u, v) => {
    const x = (u - 0.5) * 103,
      z = (v - 0.5) * 140 - 15;
    return [x, height(x, z), z];
  });
  const sand = new T.MeshStandardMaterial({
    roughness: 0.92,
    side: T.DoubleSide,
  });
  sand.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.vertexShader =
      "varying vec3 wPos;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nwPos=position;",
      );
    s.fragmentShader =
      noiseCode +
      "varying vec3 wPos;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `
 vec2 uv=wPos.xz;
 float f=fb(uv*1.5);
 vec3 beach=mix(vec3(.53,.37,.224),vec3(1.,.856,.60),smoothstep(-.05,.51,wPos.y+.115*(f-.5)));
 beach*=.81+.29*f+.15*N(uv*150.)+.046*sin(wPos.z*31.+f*14.);
 vec3 grass=mix(vec3(.08,.26,.067),vec3(.45,.61,.13),fb(uv*3.1));
 float path=smoothstep(.82,1.7,abs(wPos.x+1.+sin(wPos.z*.68)*.93));
 beach=mix(beach,grass,smoothstep(1.13,1.52,wPos.y+f*.74-.38)*path);
 float ripple=fb(uv*2.15+.19*clock)+.35*fb(uv*3.65-.176*clock);
 float light=pow(clamp(1.-abs(ripple-.721)*3.32,0.,1.),5.);
 vec3 bottom=mix(vec3(.079,.44,.38),vec3(.61,.79,.57),f)*(.65+.71*light);
 diffuseColor.rgb=mix(beach,bottom,1.-smoothstep(-1.94,-.04,wPos.y));
 `,
      );
  };
  const island = form(scene, land, sand);
  island.castShadow = false;
  // Local bubbles around the tablet, suspended plankton underwater
  const rand = random(98);
  const motes = new Float32Array(750 * 3);
  for (let i = 0; i < motes.length; i += 3) {
    const r = i < 180 ? 1.22 : 18;
    motes[i] = (rand() - 0.5) * r;
    motes[i + 1] = -rand() * 4.8;
    motes[i + 2] = -29 + (rand() - 0.5) * r;
  }
  const particles = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.BufferAttribute(motes, 3),
    ),
    new T.PointsMaterial({
      color: 0xcffdf8,
      size: 0.033,
      opacity: 0.68,
      transparent: true,
    }),
  );
  scene.add(particles);
  const fog = new T.Fog(0xafdaeb, 25, 115);
  scene.fog = fog;
  return (g: Game, c: T.Camera, t: number) => {
    sky.position.copy(c.position);
    uni.clock.value = t;
    uni.diver.value.copy(g.p);
    uni.wake.value.copy(g.boat);
    const sub = c.position.y < -0.042;
    uni.sub.value = +sub;
    fog.color.set(sub ? 0x087f93 : 0xbbe1ef);
    fog.near = sub ? 0.18 : 20;
    fog.far = sub ? 15 : 105;
    particles.position.y = (t * 0.37) % 1;
    particles.position.x = 0.13 * Math.sin(1.6 * t);
  };
}
