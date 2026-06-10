
// renderer

const renderer = new THREE.WebGLRenderer({
  antialias:true
});

renderer.setSize(
  window.innerWidth,
  window.innerHeight
);

renderer.shadowMap.enabled = true;

document.body.appendChild(renderer.domElement);

// scene

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x87CEEB);

// camera

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth/window.innerHeight,
  0.1,
  1000
);

// lights

scene.add(
  new THREE.AmbientLight(0xffffff,0.7)
);

const sun = new THREE.DirectionalLight(
  0xffffff,
  1
);

sun.position.set(20,40,10);

sun.castShadow = true;

scene.add(sun);

// chao

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200,1000),
  new THREE.MeshLambertMaterial({
    color:0x4a7c3f
  })
);

ground.rotation.x = -Math.PI/2;

ground.receiveShadow = true;

scene.add(ground);

// rua

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(10,1000),
  new THREE.MeshLambertMaterial({
    color:0x222222
  })
);

road.rotation.x = -Math.PI/2;

road.position.y = 0.01;

scene.add(road);


//parede

// paredes laterais

const paredeEsquerda = new THREE.Mesh(
  new THREE.BoxGeometry(0.4, 1.5, 1000),
  new THREE.MeshLambertMaterial({
    color: 0x888888
  })
);

paredeEsquerda.position.set(
  -5,
  0.75,
  0
);

scene.add(paredeEsquerda);

const paredeDireita = new THREE.Mesh(
  new THREE.BoxGeometry(0.4, 1.5, 1000),
  new THREE.MeshLambertMaterial({
    color: 0x888888
  })
);

paredeDireita.position.set(
  5,
  0.75,
  0
);

scene.add(paredeDireita);

// area da baliza

const vaga = new THREE.Mesh(
  new THREE.PlaneGeometry(3,6),
  new THREE.MeshLambertMaterial({
    color:0xffffff,
    side:THREE.DoubleSide
  })
);

vaga.rotation.x = -Math.PI/2;

vaga.position.set(0,0.02,80);

scene.add(vaga);

// borda da vaga

function linha(x,z,w,h){

  const l = new THREE.Mesh(
    new THREE.BoxGeometry(w,0.05,h),
    new THREE.MeshLambertMaterial({
      color:0xffff00
    })
  );

  l.position.set(x,0.05,z);

  scene.add(l);

}

linha(-1.5,80,0.1,6);
linha(1.5,80,0.1,6);
linha(0,77,3,0.1);
linha(0,83,3,0.1);

// linha da rua

const linhas = [];

for(let i=0;i<80;i++){

  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2,3),
    new THREE.MeshLambertMaterial({
      color:0xffdd00
    })
  );

  line.rotation.x = -Math.PI/2;

  line.position.z = i*8;

  line.position.y = 0.02;

  scene.add(line);

  linhas.push(line);

}

// carro

const carro = new THREE.Group();

scene.add(carro);

const body = new THREE.Mesh(
  new THREE.BoxGeometry(2,0.65,4),
  new THREE.MeshLambertMaterial({
    color:0xcc2222
  })
);

body.position.y = 0.65;

body.castShadow = true;

carro.add(body);

const cab = new THREE.Mesh(
  new THREE.BoxGeometry(1.5,0.55,2),
  new THREE.MeshLambertMaterial({
    color:0xdd3333
  })
);

cab.position.set(0,1.3,-0.2);

carro.add(cab);

// rodas

const wheels = [];

function wheel(x,z){

  const w = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.36,
      0.36,
      0.28,
      14
    ),
    new THREE.MeshLambertMaterial({
      color:0x111111
    })
  );

  w.rotation.z = Math.PI/2;

  w.position.set(x,0.36,z);

  carro.add(w);

  wheels.push(w);

}

wheel(-1.1,1.35);
wheel(1.1,1.35);
wheel(-1.1,-1.35);
wheel(1.1,-1.35);

// fisica

let vel = 0;
let angle = 0;

let targetSteer = 0;
let steer = 0;

let throttle = 0;
let brake = false;

// hud

const scoreEl = document.getElementById("score");
const hitsEl = document.getElementById("hits");
const parkingEl = document.getElementById("parking");
const handDebug = document.getElementById("handDebug");

let score = 0;
let hits = 0;

// coletaveis

const coins = [];

function createCoin(x,z){

  const coin = new THREE.Mesh(
    new THREE.BoxGeometry(
      0.7,
      0.7,
      0.7
    ),
    new THREE.MeshLambertMaterial({
      color:0xffff00
    })
  );

  coin.rotation.x = Math.PI/2;

  coin.position.set(x,1,z);

  scene.add(coin);

  coins.push(coin);

}

createCoin(-2,20);
createCoin(2,35);
createCoin(0,50);
createCoin(-1,65);

// obstaculos

const obstacles = [];

function createCone(x,z){

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(
      0.4,
      0.8,
      8
    ),
    new THREE.MeshLambertMaterial({
      color:0xff6600
    })
  );

  cone.position.set(x,0.4,z);

  scene.add(cone);

  obstacles.push(cone);

}

createCone(2,25);
createCone(-2,40);
createCone(1,55);

// mediapipe

const video = document.createElement("video");

video.style.display = "none";

document.body.appendChild(video);

const preview = document.getElementById("mpPreview");

preview.width = 640;
preview.height = 480;

const ctx = preview.getContext("2d");

const hands = new Hands({
  locateFile:(file)=>{
    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4/${file}`;
  }
});

hands.setOptions({
  maxNumHands:1,
  modelComplexity:0,
  minDetectionConfidence:0.5,
  minTrackingConfidence:0.5
});

hands.onResults(onResults);

function onResults(results){

  ctx.save();

  ctx.scale(-1,1);

  if(results.image){

    ctx.drawImage(
      results.image,
      -preview.width,
      0,
      preview.width,
      preview.height
    );

  }

  ctx.restore();

  if(
    results.multiHandLandmarks &&
    results.multiHandLandmarks.length > 0
  ){

    const lm = results.multiHandLandmarks[0];

    const px = lm[9].x;
    const py = lm[9].y;

    const pinch = Math.hypot(
      lm[8].x - lm[4].x,
      lm[8].y - lm[4].y
    );

    targetSteer = -(px - 0.5) * 2;

    throttle = (0.5 - py) * 2;
    
    
    brake = pinch < 0.03;

    const pxCanvas = (1 - px) * preview.width;
    const pyCanvas = py * preview.height;

    ctx.strokeStyle = "yellow";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pxCanvas-10, pyCanvas);
    ctx.lineTo(pxCanvas+10, pyCanvas);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pxCanvas, pyCanvas-10);
    ctx.lineTo(pxCanvas, pyCanvas+10);
    ctx.stroke();

    handDebug.innerHTML =
      `X:${px.toFixed(2)} Y:${py.toFixed(2)}<br>
       Direção:${targetSteer.toFixed(2)}<br>
       Aceleração:${throttle.toFixed(2)}<br>
       Freio:${brake ? "SIM" : "NÃO"}`;


  }

}

async function startCamera(){

  const stream =
    await navigator.mediaDevices.getUserMedia({
      video:true
    });

  video.srcObject = stream;

  await video.play();

  loopMP();

}

async function loopMP(){

  if(
    video.readyState >= 2 &&
    video.videoWidth > 0
  ){

    try{

      await hands.send({
        image:video
      });

    }catch(e){
      console.log(e);
    }

  }

  requestAnimationFrame(loopMP);

}

startCamera();

// animate

function animate(){

  requestAnimationFrame(animate);

  // smooth steer

  steer += (
    targetSteer - steer
  ) * 0.08;

  // zona morta do volante

  if(Math.abs(steer) < 0.05){

    steer = 0;

  }

  // aceleração

  if(throttle > 0.08){

    vel = Math.min(
      vel + 0.008 * throttle,
      0.3
    );

  }

  // re marcha

  if(throttle < -0.2){

    vel = Math.max(
      vel + 0.008 * throttle,
      -0.15
    );

  }

  // freio

  if(brake){

    vel *= 0.85;

  }

  vel *= 0.96;

  // curva
  if(Math.abs(vel) > 0.004){

    angle -= steer * 0.03;

  }

  // movimento

  carro.position.x +=
    Math.sin(angle) * vel;

  carro.position.z +=
    Math.cos(angle) * vel;

  carro.rotation.y = angle;

  wheels.forEach(w=>{

    w.rotation.x += vel * 7;

  });

  // camera

  camera.position.x =
    carro.position.x -
    Math.sin(angle) * 10;

  camera.position.z =
    carro.position.z -
    Math.cos(angle) * 10;

  camera.position.y = 5;

  camera.lookAt(
    carro.position.x,
    1,
    carro.position.z
  );

  // colisoes

  const carBox =
    new THREE.Box3().setFromObject(carro);

//parede
    const leftWallBox =
  new THREE.Box3().setFromObject(
    paredeEsquerda
  );

const rightWallBox =
  new THREE.Box3().setFromObject(
    paredeDireita
  );
  if(carBox.intersectsBox(leftWallBox)){

  carro.position.x += 0.15;

  vel *= 0.5;

}

if(carBox.intersectsBox(rightWallBox)){

  carro.position.x -= 0.15;

  vel *= 0.5;

}

  obstacles.forEach(o=>{

    const box =
      new THREE.Box3().setFromObject(o);

    if(carBox.intersectsBox(box)){

      vel *= -0.4;

      o.material.color.set(0xff0000);

      hits++;

      hitsEl.textContent = hits;

    }

  });

  // coletaveis

  coins.forEach((c,index)=>{

    c.rotation.z += 0.05;

    const box =
      new THREE.Box3().setFromObject(c);

    if(carBox.intersectsBox(box)){

      scene.remove(c);

      coins.splice(index,1);

      score += 10;

      scoreEl.textContent = score;

    }

  });

  // parking

  const dist =
    carro.position.distanceTo(
      vaga.position
    );

  if(
    dist < 1.5 &&
    Math.abs(vel) < 0.02
  ){

    parkingEl.textContent =
      "BALIZA COMPLETA";

    vaga.material.color.set(0x00ff00);

  }

  renderer.render(scene,camera);

}

animate();

// resize

window.addEventListener("resize",()=>{

  camera.aspect =
    window.innerWidth /
    window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

});
