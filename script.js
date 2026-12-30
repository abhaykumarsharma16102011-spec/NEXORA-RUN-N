import * as THREE from
"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

// NEXORA RUN - 3D RUNNING GAME

const container = document.getElementById("game-container");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x83c9ed);
scene.fog = new THREE.Fog(0x83c9ed, 35, 110);

const camera = new THREE.PerspectiveCamera(
  65, innerWidth / innerHeight, 0.1, 200
);
camera.position.set(0, 5, 9);
camera.lookAt(0, 1, -5);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// LIGHTS
scene.add(new THREE.HemisphereLight(0xffffff, 0x536477, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(-5, 12, 8);
sunlight.castShadow = true;
scene.add(sunlight);

// MATERIALS
const roadMat = new THREE.MeshStandardMaterial({color:0x303b48});
const grassMat = new THREE.MeshStandardMaterial({color:0x397d48});
const lineMat = new THREE.MeshStandardMaterial({color:0xffffff});
const playerMat = new THREE.MeshStandardMaterial({color:0x00bfff});
const darkMat = new THREE.MeshStandardMaterial({color:0x17263b});
const coinMat = new THREE.MeshStandardMaterial({
  color:0xffd700, metalness:0.8, roughness:0.2
});

// ROAD
const road = new THREE.Mesh(
  new THREE.BoxGeometry(9,0.2,120),roadMat
);
road.position.set(0,-0.15,-45);
road.receiveShadow = true;
scene.add(road);

for(const x of [-8,8]){
  const grass = new THREE.Mesh(
    new THREE.BoxGeometry(8,0.15,120),grassMat
  );
  grass.position.set(x,-0.2,-45);
  scene.add(grass);
}

// LANE MARKINGS
const markings=[];
for(let z=5;z>-110;z-=8){
  for(const x of [-1.5,1.5]){
    const mark=new THREE.Mesh(
      new THREE.BoxGeometry(0.08,0.03,3),lineMat
    );
    mark.position.set(x,-0.02,z);
    scene.add(mark);
    markings.push(mark);
  }
}

// CITY
for(let i=0;i<34;i++){
  for(const side of [-1,1]){
    const h=4+Math.random()*12;
    const building=new THREE.Mesh(
      new THREE.BoxGeometry(3,h,4),
      new THREE.MeshStandardMaterial({
        color:new THREE.Color().setHSL(
          0.55+Math.random()*0.12,
          0.35,0.25+Math.random()*0.15
        )
      })
    );
    building.position.set(
      side*(9+Math.random()*5),h/2-0.1,-i*4-8
    );
    scene.add(building);
  }
}

// PLAYER
const player=new THREE.Group();

const body=new THREE.Mesh(
  new THREE.BoxGeometry(0.8,1.1,0.5),playerMat
);
body.position.y=1.2;
player.add(body);

const head=new THREE.Mesh(
  new THREE.SphereGeometry(0.32,16,16),
  new THREE.MeshStandardMaterial({color:0xc98b62})
);
head.position.y=2;
player.add(head);

const hair=new THREE.Mesh(
  new THREE.SphereGeometry(0.33,16,10),darkMat
);
hair.scale.y=0.55;
hair.position.y=2.17;
player.add(hair);

const legs=[];
const arms=[];

for(const x of [-0.22,0.22]){
  const leg=new THREE.Mesh(
    new THREE.BoxGeometry(0.23,0.75,0.28),darkMat
  );
  leg.position.set(x,0.45,0);
  player.add(leg);
  legs.push(leg);
}

for(const x of [-0.55,0.55]){
  const arm=new THREE.Mesh(
    new THREE.BoxGeometry(0.2,0.75,0.22),playerMat
  );
  arm.position.set(x,1.25,0);
  player.add(arm);
  arms.push(arm);
}

player.position.set(0,0,2);
scene.add(player);

// GAME VARIABLES
let lane=0;
let score=0;
let coins=0;
let speed=18;
let running=false;
let paused=false;
let jumping=false;
let jumpVelocity=0;
let spawnTimer=0;
let elapsed=0;
let objects=[];

let best=Number(localStorage.getItem("nexoraBest")||0);
document.getElementById("best").textContent=best;

const clock=new THREE.Clock();

// CREATE OBJECTS
function createObject(){
  const group=new THREE.Group();
  const isCoin=Math.random()<0.35;

  if(isCoin){
    const coin=new THREE.Mesh(
      new THREE.TorusGeometry(0.42,0.12,12,24),
      coinMat
    );
    coin.rotation.y=Math.PI/2;
    coin.position.y=1.3;
    group.add(coin);
    group.userData.type="coin";
  }else{
    const obstacle=new THREE.Mesh(
      new THREE.BoxGeometry(1.25,1.5,1),
      new THREE.MeshStandardMaterial({
        color:Math.random()>0.5?0xe74c3c:0xff922b
      })
    );
    obstacle.position.y=0.75;
    obstacle.castShadow=true;
    group.add(obstacle);
    group.userData.type="obstacle";
  }

  const randomLane=Math.floor(Math.random()*3)-1;
  group.position.set(randomLane*3,0,-65);
  group.userData.lane=randomLane;
  scene.add(group);
  objects.push(group);
}

// CONTROLS
function moveLeft(){
  if(running&&!paused)lane=Math.max(-1,lane-1);
}
function moveRight(){
  if(running&&!paused)lane=Math.min(1,lane+1);
}
function jump(){
  if(running&&!paused&&!jumping){
    jumping=true;
    jumpVelocity=9;
  }
}

document.getElementById("left-btn").onclick=moveLeft;
document.getElementById("right-btn").onclick=moveRight;
document.getElementById("jump-btn").onclick=jump;

addEventListener("keydown",e=>{
  if(e.key==="ArrowLeft"||e.key==="a")moveLeft();
  if(e.key==="ArrowRight"||e.key==="d")moveRight();
  if(e.key==="ArrowUp"||e.key===" ")jump();
});

// SWIPE
let startX=0,startY=0;

renderer.domElement.addEventListener("touchstart",e=>{
  startX=e.changedTouches[0].clientX;
  startY=e.changedTouches[0].clientY;
},{passive:true});

renderer.domElement.addEventListener("touchend",e=>{
  const dx=e.changedTouches[0].clientX-startX;
  const dy=e.changedTouches[0].clientY-startY;

  if(Math.abs(dx)>35){
    dx>0?moveRight():moveLeft();
  }else if(dy<-35){
    jump();
  }
},{passive:true});

// START
function startGame(){
  objects.forEach(o=>scene.remove(o));
  objects=[];
  score=0;
  coins=0;
  speed=18;
  lane=0;
  elapsed=0;
  spawnTimer=0;
  jumping=false;
  player.position.set(0,0,2);

  running=true;
  paused=false;

  document.getElementById("menu").classList.add("hidden");
  document.getElementById("pause-screen").classList.add("hidden");
  document.getElementById("pause-btn").style.display="block";
}

document.getElementById("start-btn").onclick=startGame;

// GAME OVER
function gameOver(){
  running=false;
  best=Math.max(best,Math.floor(score));
  localStorage.setItem("nexoraBest",best);
  document.getElementById("best").textContent=best;

  document.getElementById("menu-title").textContent="GAME OVER";
  document.getElementById("menu-description").textContent=
    "Score: "+Math.floor(score)+" | Coins: "+coins;
  document.getElementById("start-btn").textContent="PLAY AGAIN";
  document.getElementById("menu").classList.remove("hidden");
  document.getElementById("pause-btn").style.display="none";
}

// PAUSE
document.getElementById("pause-btn").onclick=()=>{
  if(!running)return;
  paused=true;
  document.getElementById("pause-screen").classList.remove("hidden");
};

document.getElementById("resume-btn").onclick=()=>{
  paused=false;
  document.getElementById("pause-screen").classList.add("hidden");
  clock.getDelta();
};

document.getElementById("restart-btn").onclick=startGame;

// UPDATE
function update(dt){
  if(!running||paused)return;

  elapsed+=dt;
  score+=dt*10;
  speed=Math.min(35,18+score/300);

  document.getElementById("score").textContent=Math.floor(score);
  document.getElementById("coins").textContent=coins;

  player.position.x=THREE.MathUtils.lerp(
    player.position.x,lane*3,Math.min(1,dt*12)
  );

  // JUMP PHYSICS
  if(jumping){
    player.position.y+=jumpVelocity*dt;
    jumpVelocity-=24*dt;

    if(player.position.y<=0){
      player.position.y=0;
      jumping=false;
      jumpVelocity=0;
    }
  }

  // RUN ANIMATION
  if(!jumping){
    legs[0].rotation.x=Math.sin(elapsed*12)*0.65;
    legs[1].rotation.x=-Math.sin(elapsed*12)*0.65;
    arms[0].rotation.x=-Math.sin(elapsed*12)*0.5;
    arms[1].rotation.x=Math.sin(elapsed*12)*0.5;
  }

  // ROAD MOVEMENT
  markings.forEach(mark=>{
    mark.position.z+=speed*dt;
    if(mark.position.z>7)mark.position.z-=120;
  });

  // SPAWN
  spawnTimer+=dt;
  if(spawnTimer>Math.max(0.65,1.3-score/4000)){
    createObject();
    spawnTimer=0;
  }

  // OBJECT MOVEMENT AND COLLISION
  for(let i=objects.length-1;i>=0;i--){
    const o=objects[i];
    o.position.z+=speed*dt;

    if(o.userData.type==="coin")o.rotation.y+=dt*3;

    const sameLane=o.userData.lane===lane;
    const close=o.position.z>-0.5&&o.position.z<3.5;

    if(sameLane&&close){
      if(o.userData.type==="coin"){
        coins++;
        scene.remove(o);
        objects.splice(i,1);
        continue;
      }

      if(!jumping||player.position.y<1.3){
        gameOver();
        return;
      }
    }

    if(o.position.z>8){
      scene.remove(o);
      objects.splice(i,1);
    }
  }

  camera.position.x=THREE.MathUtils.lerp(
    camera.position.x,player.position.x*0.2,dt*2
  );
}

// GAME LOOP
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),0.04);
  update(dt);
  renderer.render(scene,camera);
}
animate();

// SCREEN RESIZE
addEventListener("resize",()=>{
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});
