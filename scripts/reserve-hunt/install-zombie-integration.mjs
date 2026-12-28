import { readFileSync, writeFileSync } from 'node:fs';
const file=process.argv[2]??'public/assets/reserve-hunt/index.html';
let source=readFileSync(file,'utf8');
function replaceOnce(oldText,newText,label){
 const count=source.split(oldText).length-1;
 if(count!==1)throw new Error(label+': expected one match, found '+count);
 source=source.replace(oldText,newText);
 console.log('Applied:',label);
}
replaceOnce(
 '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script>',
 '<script type="importmap">{"imports":{"three":"./three.module.js","three/addons/":"./three-addons/"}}</script>',
 'local Three.js imports'
);
replaceOnce(
 "for(let i=0;i<100;i++){let x=(rnd()-.5)*330,z=(rnd()-.5)*330;if(Math.hypot(x,z-20)<38|| (x>35&&x<100&&z>-65&&z<5))continue;tree(x,z,.7+rnd()*.8)}",
 "for(let i=0;i<100;i++){let x=(rnd()-.5)*330,z=(rnd()-.5)*330;if(Math.hypot(x,z-20)<38||Math.hypot(x+6,z-82)<17||Math.hypot(x-7,z-70)<17||(x>35&&x<100&&z>-65&&z<5))continue;tree(x,z,.7+rnd()*.8)}",
 'clear trees around zombie spawns'
);
replaceOnce(
 "for(let i=0;i<35;i++){const x=(rnd()-.5)*300,z=(rnd()-.5)*300;if(Math.hypot(x,z-20)<45)continue;const o=new THREE.Mesh(new THREE.SphereGeometry(2+rnd()*5,7,5),i%3?groundMat:mud);o.scale.y=.22;o.position.set(x,.3,z);o.receiveShadow=true;scene.add(o)}",
 "for(let i=0;i<35;i++){const x=(rnd()-.5)*300,z=(rnd()-.5)*300;if(Math.hypot(x,z-20)<45||Math.hypot(x+6,z-82)<17||Math.hypot(x-7,z-70)<17)continue;const o=new THREE.Mesh(new THREE.SphereGeometry(2+rnd()*5,7,5),i%3?groundMat:mud);o.scale.y=.22;o.position.set(x,.3,z);o.receiveShadow=true;scene.add(o)}",
 'clear rocks around zombie spawns'
);
replaceOnce(
 "const zombieGltf=await new Promise((resolve,reject)=>gltfLoader.load('./zombies/zombie.glb',resolve,undefined,reject));",
 "const zombieGltf=await new Promise((resolve,reject)=>gltfLoader.load('./zombies/zombie.glb',resolve,undefined,reject));\nconst zombieSkinnedMeshes=[];zombieGltf.scene.traverse(o=>{if(o.isSkinnedMesh)zombieSkinnedMeshes.push(o)});\nconst zombieClipNames=new Set(zombieGltf.animations.map(clip=>clip.name));\nfor(const required of ['Idle','Walk_InPlace','Run_InPlace','Attack','FallingForward'])if(!zombieClipNames.has(required))throw new Error('Missing zombie animation: '+required);\nif(!zombieSkinnedMeshes.length)throw new Error('zombie.glb has no skinned meshes');",
 'validate zombie rig and animation clips'
);
replaceOnce(
 " // One zombie slowly wanders inside the manor, away from the graveyard.\n [new THREE.Vector3(-34,0,-3),new THREE.Vector3(-22,0,-3),new THREE.Vector3(-22,0,3),new THREE.Vector3(-34,0,3)],\n // The second zombie patrols only the cemetery and tombstones.\n [new THREE.Vector3(38,0,10),new THREE.Vector3(62,0,28),new THREE.Vector3(48,0,42),new THREE.Vector3(31,0,30)]",
 " [new THREE.Vector3(-6,0,88),new THREE.Vector3(-12,0,88),new THREE.Vector3(-12,0,76),new THREE.Vector3(0,0,76),new THREE.Vector3(0,0,88)],\n [new THREE.Vector3(7,0,76),new THREE.Vector3(13,0,76),new THREE.Vector3(13,0,64),new THREE.Vector3(1,0,64),new THREE.Vector3(1,0,76)]",
 'patrol routes in visible open forest'
);
replaceOnce(
 " const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());\n const scale=1.82/Math.max(size.y,.001);",
 " root.updateMatrixWorld(true);\n const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());\n if(!Number.isFinite(size.y)||size.y<.05)throw new Error('Invalid zombie model height: '+size.y);\n const scale=1.82/size.y;",
 'normalize model from measured bounds'
);
replaceOnce(
 "root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material)o.material.side=THREE.DoubleSide;}});",
 "root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;if(o.material)o.material.side=THREE.DoubleSide;}});",
 'disable incorrect skinned-mesh frustum culling'
);
replaceOnce("root.userData.visionRange=22;","root.userData.visionRange=28;",'increase nearby player detection');
replaceOnce("makeZombie(-28,0,0);makeZombie(38,10,1);","makeZombie(-6,82,0);makeZombie(7,70,1);",'spawn both zombies ahead of start camera');
replaceOnce("playZombie(z,'Run');\n say('Влучання в зомбі","playZombie(z,'Run_InPlace');\n say('Влучання в зомбі",'in-place hit animation');
replaceOnce("if(z.userData.state==='roam'&&seesPlayer){z.userData.state='chase';playZombie(z,'Run');say('Зомбі помітив тебе!');}","if(z.userData.state==='roam'&&seesPlayer){z.userData.state='chase';playZombie(z,'Run_InPlace');say('Зомбі помітив тебе!');}",'in-place pursuit animation');
replaceOnce("else{p.x+=vx/vl*.72*dt;p.z+=vz/vl*.72*dt;z.rotation.y=Math.atan2(vx,vz);if(z.userData.active?.getClip?.().name!=='Walk')playZombie(z,'Walk');}","else{p.x+=vx/vl*.8*dt;p.z+=vz/vl*.8*dt;z.rotation.y=Math.atan2(vx,vz);if(z.userData.active?.getClip?.().name!=='Walk_InPlace')playZombie(z,'Walk_InPlace');}",'in-place walking animation');
replaceOnce("if(dist>2.0){z.userData.state='chase';p.x+=dx/Math.max(dist,.001)*2.55*dt;p.z+=dz/Math.max(dist,.001)*2.55*dt;z.rotation.y=Math.atan2(dx,dz);if(z.userData.active?.getClip?.().name!=='Run')playZombie(z,'Run');}","if(dist>2.0){z.userData.state='chase';p.x+=dx/Math.max(dist,.001)*2.35*dt;p.z+=dz/Math.max(dist,.001)*2.35*dt;z.rotation.y=Math.atan2(dx,dz);if(z.userData.active?.getClip?.name!=='Run_InPlace')playZombie(z,'Run_InPlace');}",'in-place running animation');
if(!source.includes("makeZombie(-6,82,0)")||!source.includes("Walk_InPlace")||!source.includes('"three":"./three.module.js"'))throw new Error('Post-patch zombie integration validation failed');
writeFileSync(file,source);
console.log('Installed zombie integration into built Reserve Hunt page:',file);
