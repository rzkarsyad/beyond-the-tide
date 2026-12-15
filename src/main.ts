import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(32,innerWidth/innerHeight,.01,250)
document.body.prepend(renderer.domElement)
renderer.setSize(innerWidth,innerHeight)
const sun=new T.DirectionalLight(0xffedd6,2.1)
sun.position.set(4,6,4);scene.add(sun,new T.HemisphereLight(0xfffaff,0xc5bbbc,1.81))
scene.background=new T.Color(0x96acb5)
import {cast} from './cast'
const [K,D]=await Promise.all([cast('Kai'),cast('Pip')])
const kai=K.root,pip=D.root
scene.add(kai,pip);kai.position.x=.54;pip.position.x=-.48
K.face();D.face(0,0,.8,.8)
function render(y=0,n=0){
 kai.rotation.y=pip.rotation.y=y
 const at=[new T.Vector3(0,.794,0),new T.Vector3(.54,1.433,0),new T.Vector3(-.48,.5,0).add(new T.Vector3(0,0,.273).applyAxisAngle(new T.Vector3(0,1,0),y))][n]
 camera.position.copy(at).add(new T.Vector3(0,.04,[3.4,.92,1][n]));camera.lookAt(at)
 renderer.render(scene,camera)
}
render()
Object.assign(window,{ready:true,render})
