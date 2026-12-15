import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(32,innerWidth/innerHeight,.01,250)
document.body.prepend(renderer.domElement)
renderer.setSize(innerWidth,innerHeight)
const sun=new T.DirectionalLight(0xffedd6,2.1)
sun.position.set(4,6,4);scene.add(sun,new T.HemisphereLight(0xfffaff,0xc5bbbc,1.81))
scene.background=new T.Color(0x96acb5)
const load=new GLTFLoader()
const [kai,pip]=await Promise.all(['Kai','Pip'].map(async name=>(await load.loadAsync('./'+name+'.glb')).scene))
scene.add(kai,pip);kai.position.x=.54;pip.position.x=-.48
scene.traverse((m:any)=>{if(m.isSkinnedMesh){m.frustumCulled=false;m.material.vertexColors=false}})
camera.position.set(0,1,3.4);camera.lookAt(0,.794,0)
renderer.render(scene,camera)
Object.assign(window,{ready:true,render:(y:number)=>{kai.rotation.y=pip.rotation.y=y;renderer.render(scene,camera)}})
