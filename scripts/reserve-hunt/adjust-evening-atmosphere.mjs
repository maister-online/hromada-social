import { readFileSync, writeFileSync } from 'node:fs';

const path = process.argv[2] ?? 'dist/index.html';
let html = readFileSync(path, 'utf8');

function replaceExactlyOnce(from, to, label) {
  const count = html.split(from).length - 1;
  if (count !== 1) {
    throw new Error(`Expected exactly one ${label} block, found ${count}; refusing an unsafe atmosphere patch.`);
  }
  html = html.replace(from, to);
}

replaceExactlyOnce(
  'const scene=new THREE.Scene();scene.background=new THREE.Color(0x82918b);scene.fog=new THREE.FogExp2(0x788a83,.009);',
  'const scene=new THREE.Scene();scene.background=new THREE.Color(0xb7a18a);scene.fog=new THREE.FogExp2(0xb7a18a,.0022);',
  'scene sky and distance fog'
);

replaceExactlyOnce(
  'scene.add(new THREE.HemisphereLight(0xbac9c2,0x1b211b,1.25));const moon=new THREE.DirectionalLight(0xd8e0dc,1.35);moon.position.set(-65,100,40);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);scene.add(moon);',
  'scene.add(new THREE.HemisphereLight(0xd8c3a2,0x4b503c,1.35));const eveningSun=new THREE.DirectionalLight(0xffc18b,1.75);eveningSun.position.set(-65,70,40);eveningSun.castShadow=true;eveningSun.shadow.mapSize.set(1024,1024);scene.add(eveningSun);',
  'moon lighting'
);

replaceExactlyOnce(
  'const groundMat=mat(0x30372c),mud=mat(0x242820),stone=mat(0x555950),bark=mat(0x282b25),leaf=mat(0x17271f),leaf2=mat(0x26382b),roof=mat(0x252925),brick=mat(0x383b35),bone=mat(0xb4ad91),waterMat=',
  'const groundMat=mat(0x48503a),mud=mat(0x514334),stone=mat(0x6a695d),bark=mat(0x493b2d),leaf=mat(0x354c32),leaf2=mat(0x50603a),roof=mat(0x45463c),brick=mat(0x595044),bone=mat(0xb4ad91),waterMat=',
  'dark environment material palette'
);

replaceExactlyOnce(
  '// low drifting fog layers\nconst fogMat=new THREE.MeshBasicMaterial({color:0xc1cbc5,transparent:true,opacity:.075,depthWrite:false});\nfor(let i=0;i<8;i++){const f=new THREE.Mesh(new THREE.PlaneGeometry(70,12),fogMat);f.rotation.x=-Math.PI/2;f.position.set((rnd()-.5)*220,.6+rnd()*2,(rnd()-.5)*220);scene.add(f)}\n',
  '// Removed the eight pale ground-level fog planes that washed out the scene.\n',
  'white drifting fog planes'
);

replaceExactlyOnce(
  '#fade{position:fixed;inset:0;background:radial-gradient(ellipse,transparent 30%,#000b 100%);pointer-events:none}',
  '#fade{display:none}',
  'dark night vignette'
);

if (html.includes('fogMat') || html.includes('new THREE.FogExp2(0x788a83,.009)') || html.includes('const moon=new THREE.DirectionalLight')) {
  throw new Error('Old night/fog settings remain after the atmosphere patch.');
}
writeFileSync(path, html);
console.log('Reserve atmosphere updated: warm natural evening, softer distance haze, no pale ground fog planes or night vignette.');
