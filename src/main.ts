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
import {snack} from './motion'
import {laboratory} from './lab'
kai.position.x=pip.position.x=0
const fruit=snack(K)
laboratory(scene,camera,renderer,K,D,fruit,sun)
