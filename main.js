import * as THREE from 'three';

// --- Web Audio Synthesizer ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const t = audioCtx.currentTime;

  if (type === 'bark') {
    // Senior Dev: Realistic Bark using filtered noise bursts
    const bufferSize = audioCtx.sampleRate * 0.2; const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0); for (let i=0; i<bufferSize; i++) data[i] = Math.random()*2-1;
    const noise = audioCtx.createBufferSource(); noise.buffer = buffer;
    const filter = audioCtx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 500;
    const noiseGain = audioCtx.createGain(); noiseGain.gain.setValueAtTime(0, t); noiseGain.gain.linearRampToValueAtTime(1.0, t + 0.02); noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    noise.connect(filter); filter.connect(noiseGain); noiseGain.connect(audioCtx.destination); noise.start(t);
    return;
  }

  const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination); 
  
  if (type === 'jump') {
    // Cute Mew 🐾
    osc.type = 'sine'; osc.frequency.setValueAtTime(600, t); osc.frequency.exponentialRampToValueAtTime(800, t + 0.1);
    gain.gain.setValueAtTime(0.0, t); gain.gain.linearRampToValueAtTime(0.08, t+0.05); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15); osc.start(t); osc.stop(t + 0.15);
  } else if (type === 'duck') {
    osc.type = 'triangle'; osc.frequency.setValueAtTime(300, t); osc.frequency.exponentialRampToValueAtTime(150, t + 0.15);
    gain.gain.setValueAtTime(0.08, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15); osc.start(t); osc.stop(t + 0.15);
  } else if (type === 'coin') {
    // Collect Heart 💖 (sparkle sound)
    osc.type = 'square'; osc.frequency.setValueAtTime(1200, t); osc.frequency.setValueAtTime(1800, t + 0.05);
    gain.gain.setValueAtTime(0.04, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1); osc.start(t); osc.stop(t + 0.1);
  } else if (type === 'powerup') {
    osc.type = 'sine'; osc.frequency.setValueAtTime(500, t); osc.frequency.linearRampToValueAtTime(1200, t + 0.3);
    gain.gain.setValueAtTime(0.1, t); gain.gain.linearRampToValueAtTime(0.01, t + 0.3); osc.start(t); osc.stop(t + 0.3);
  } else if (type === 'explode') {
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(150, t); osc.frequency.exponentialRampToValueAtTime(30, t + 0.4);
    gain.gain.setValueAtTime(0.4, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.4); osc.start(t); osc.stop(t + 0.4);
  } else if (type === 'over') {
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(120, t); osc.frequency.exponentialRampToValueAtTime(40, t + 0.3);
    gain.gain.setValueAtTime(0.2, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3); osc.start(t); osc.stop(t + 0.3);
  } else if (type === 'star') {
    osc.type = 'sine'; osc.frequency.setValueAtTime(800, t); osc.frequency.linearRampToValueAtTime(1200, t + 0.1); osc.frequency.linearRampToValueAtTime(1600, t+0.2);
    gain.gain.setValueAtTime(0.1, t); gain.gain.linearRampToValueAtTime(0.01, t + 0.2); osc.start(t); osc.stop(t + 0.2);
  } else if (type === 'meow') {
    // Senior Dev: Formant-style cat yowl with a bandpass filter
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(600, t); osc.frequency.exponentialRampToValueAtTime(900, t + 0.15); osc.frequency.exponentialRampToValueAtTime(300, t + 0.6);
    const filter = audioCtx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 1500; filter.Q.value = 5;
    osc.disconnect(gain); osc.connect(filter); filter.connect(gain);
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(0.4, t + 0.1); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.6); osc.start(t); osc.stop(t + 0.6);
  }
}

// --- Profile Data ---
const defaultProfile = { name: 'Princess', highScore: 0, totalCoins: 0, unlockedSkins: ['white'], currentSkin: 'white', magnetLevel: 1, hoverboards: 5 };
let userProfile = JSON.parse(localStorage.getItem('meowSurferProfile')) || defaultProfile;
if (!userProfile.unlockedSkins) { userProfile.unlockedSkins = ['white']; userProfile.currentSkin = 'white'; userProfile.magnetLevel = 1; userProfile.hoverboards = 5; }
if (!userProfile.name) userProfile.name = 'Princess';
function saveProfile() { localStorage.setItem('meowSurferProfile', JSON.stringify(userProfile)); }
function updateBoardUI() { document.getElementById('board-count').innerText = userProfile.hoverboards; }

document.getElementById('welcome-text').innerText = 'Welcome, ' + userProfile.name + '! 💕';

// --- Game State ---
let isPlaying = false; let isPaused = false; let score = 0; let coinsCollected = 0; let baseSpeed = 0.45; let currentSpeed = baseSpeed; 
let magnetTimer = 0; let multTimer = 0; let isHoverboardActive = false; let hoverboardTimer = 0;

// Dynamic Pause Overlay Structure
const pauseOverlay = document.createElement('div');
pauseOverlay.innerHTML = `
  <h1 style="text-shadow:4px 4px 0 #fff; color:#ff3366; font-size:56px; margin-bottom: 40px;">PAUSED ⏸️</h1>
  <div style="display:flex; flex-direction:column; gap:25px; text-align:center;">
    <p style="color:#fff; font-size:26px; font-weight:900; background:linear-gradient(45deg, #ff3399, #ff66b2); padding:15px 40px; border:4px solid #fff; border-radius:40px; cursor:pointer; margin:0; box-shadow:0 8px 20px rgba(255,102,178,0.5);" id="resume-btn-overlay">Resume 💕</p>
    <p style="color:#fff; font-size:26px; font-weight:900; background:linear-gradient(45deg, #33ccff, #80dfff); padding:15px 40px; border:4px solid #fff; border-radius:40px; cursor:pointer; margin:0; box-shadow:0 8px 20px rgba(51,204,255,0.5);" id="quit-home-overlay">Quit to Menu 🏠</p>
  </div>
`;
pauseOverlay.style.cssText = 'position:absolute; top:0; left:0; width:100%; height:100%; display:none; flex-direction:column; justify-content:center; align-items:center; background:rgba(255,182,193,0.85); z-index:99; backdrop-filter:blur(10px);';
document.body.appendChild(pauseOverlay);

function togglePause() {
  if (!isPlaying) return;
  isPaused = !isPaused; 
  pauseOverlay.style.display = isPaused ? 'flex' : 'none';
  if (!isPaused) clock.getDelta(); // reset clock drift
}

document.getElementById('resume-btn-overlay').addEventListener('click', togglePause);
document.getElementById('quit-home-overlay').addEventListener('click', () => {
   isPlaying = false;
   isPaused = false;
   if (score > userProfile.highScore) userProfile.highScore = Math.floor(score);
   userProfile.totalCoins += coinsCollected; saveProfile();
   
   pauseOverlay.style.display = 'none';
   document.getElementById('pause-btn').style.display = 'none';
   startScreen.style.display = 'block';
   camera.position.set(0, 5, 10); camera.lookAt(0, 1.5, -10);
   player.position.set(0, 0, 0); theDog.position.set(0, 0, 8);
   pStatusEl.style.display = 'none'; multUI.style.display = 'none';
});

const laneWidth = 3.2; const myLanes = [-laneWidth, 0, laneWidth]; let currentLane = 1;
let targetX = myLanes[currentLane]; let playerVelocityY = 0; let isJumping = false; let isDucking = false; let duckTimer = 0;
const gravity = -0.018; const jumpForce = 0.4; const duckDuration = 0.8; let targetRollZ = 0; let actualRollZ = 0; let actualPitchX = 0;

// --- Scene Setup ---
const canvas = document.getElementById('game-canvas'); const scene = new THREE.Scene();
const skyColor = 0xffe6f2; scene.background = new THREE.Color(skyColor); scene.fog = new THREE.Fog(skyColor, 15, 120);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 5, 10); let camTargetPos = new THREE.Vector3(0,5,10);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight); renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const hemiLight = new THREE.HemisphereLight(0xffffff, 0xffb6c1, 0.8); scene.add(hemiLight);
const dirLight = new THREE.DirectionalLight(0xffffff, 1.0); dirLight.position.set(20, 50, 20); dirLight.castShadow = true;
dirLight.shadow.camera.left = -30; dirLight.shadow.camera.right = 30; dirLight.shadow.camera.top = 30; dirLight.shadow.camera.bottom = -30;
dirLight.shadow.mapSize.width = 2048; dirLight.shadow.mapSize.height = 2048; scene.add(dirLight);

// --- Environment: Cute Train Tracks ---
const rSize = 512; const canvasRoad = document.createElement('canvas'); canvasRoad.width = rSize; canvasRoad.height = rSize; const ctx = canvasRoad.getContext('2d');
ctx.fillStyle = '#fce4ec'; ctx.fillRect(0, 0, rSize, rSize); // pastel gravel
ctx.fillStyle = '#f48fb1'; for(let y = 0; y < rSize; y += 40) ctx.fillRect(0, y, rSize, 20); // pink ties
ctx.fillStyle = '#ffffff'; const plw = rSize / 3;
for(let i=0; i<3; i++) { const c = i * plw + plw/2; ctx.fillRect(c - 20, 0, 8, rSize); ctx.fillRect(c + 12, 0, 8, rSize); } // white rails
const roadTex = new THREE.CanvasTexture(canvasRoad); roadTex.wrapS = THREE.RepeatWrapping; roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(1, 20);
const road = new THREE.Mesh(new THREE.PlaneGeometry(12, 400), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.8 }));
road.rotation.x = -Math.PI / 2; road.receiveShadow = true; scene.add(road);

// Lavender Grass & Decor
const grassMat = new THREE.MeshStandardMaterial({ color: 0xe6e6fa, roughness: 1.0 }); // Lavender grass
const leftGrass = new THREE.Mesh(new THREE.PlaneGeometry(100, 400), grassMat); leftGrass.rotation.x = -Math.PI/2; leftGrass.position.set(-56, -0.05, 0); leftGrass.receiveShadow = true; scene.add(leftGrass);
const rightGrass = new THREE.Mesh(new THREE.PlaneGeometry(100, 400), grassMat); rightGrass.rotation.x = -Math.PI/2; rightGrass.position.set(56, -0.05, 0); rightGrass.receiveShadow = true; scene.add(rightGrass);

const clouds = []; const cloudGeo = new THREE.SphereGeometry(2, 16, 16); const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true });
for (let i = 0; i < 20; i++) {
  const cloud = new THREE.Group();
  for (let j = 0; j < 5; j++) { const puff = new THREE.Mesh(cloudGeo, cloudMat); puff.position.set(Math.random() * 4 - 2, Math.random() * 2, Math.random() * 3 - 1.5); const scale = Math.random() * 0.6 + 0.6; puff.scale.set(scale, scale, scale); cloud.add(puff); }
  cloud.position.set((Math.random() - 0.5) * 120, 15 + Math.random() * 15, -Math.random() * 200 - 50); scene.add(cloud); clouds.push(cloud);
}

const trees = []; const trunkGeo = new THREE.CylinderGeometry(0.6, 0.8, 5, 8); const trunkMat = new THREE.MeshStandardMaterial({ color: 0xffb3de });
const leavesGeo = new THREE.SphereGeometry(3.5, 16, 16); const leavesMat = new THREE.MeshStandardMaterial({ color: 0xff99cc, flatShading: true });
for (let i = 0; i < 30; i++) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(trunkGeo, trunkMat); trunk.position.y = 2.5; trunk.castShadow = true; tree.add(trunk);
  const leaves = new THREE.Mesh(leavesGeo, leavesMat); leaves.position.y = 6; leaves.castShadow = true; tree.add(leaves);
  tree.position.set(Math.random() > 0.5 ? -9 - Math.random() * 12 : 9 + Math.random() * 12, 0, -Math.random() * 250); scene.add(tree); trees.push(tree);
}

// --- Player Setup ---
function createCat() {
  const cat = new THREE.Group();
  const wMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }); const pMat = new THREE.MeshStandardMaterial({ color: 0xff66b2 }); const bMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
  const bodyGroup = new THREE.Group(); 
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 1.8), wMat); body.position.y = 0.5; body.castShadow = true; bodyGroup.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), wMat); head.position.set(0, 1.2, -0.8); head.castShadow = true; bodyGroup.add(head);
  const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), bMat); lEye.position.set(-0.25, 1.3, -1.35); bodyGroup.add(lEye);
  const rEye = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), bMat); rEye.position.set(0.25, 1.3, -1.35); bodyGroup.add(rEye);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.1), pMat); nose.position.set(0, 1.15, -1.38); bodyGroup.add(nose);
  const earGeo = new THREE.ConeGeometry(0.25, 0.4, 4); const lEar = new THREE.Mesh(earGeo, wMat); lEar.position.set(-0.35, 1.8, -0.8); lEar.rotation.x = -Math.PI / 8; bodyGroup.add(lEar);
  const rEar = lEar.clone(); rEar.position.set(0.35, 1.8, -0.8); bodyGroup.add(rEar);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1), wMat); tail.position.set(0, 0.8, 1); tail.rotation.x = Math.PI / 4; bodyGroup.add(tail);
  
  cat.add(bodyGroup); cat.bodyGroup = bodyGroup;
  const collisionBox = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 1.8), new THREE.MeshBasicMaterial({visible: false})); collisionBox.position.y = 0.7; cat.add(collisionBox); cat.collisionBox = collisionBox;

  const legGeo = new THREE.BoxGeometry(0.25, 0.5, 0.25); cat.legs = [];
  [[-0.4, 0.25, -0.5], [0.4, 0.25, -0.5], [-0.4, 0.25, 0.5], [0.4, 0.25, 0.5]].forEach(pos => { const leg = new THREE.Mesh(legGeo, wMat); leg.position.set(...pos); leg.castShadow = true; cat.add(leg); cat.legs.push(leg); });
  
  cat.bodyMeshes = [body, head, lEar, rEar, tail, ...cat.legs]; return cat;
}
const player = createCat(); player.position.set(myLanes[currentLane], 0, 0); scene.add(player); 
function updateCatSkin() {
  let colorHex = 0xffffff;
  if (userProfile.currentSkin === 'shadow') colorHex = 0x222222;
  else if (userProfile.currentSkin === 'ginger') colorHex = 0xffa500;
  else if (userProfile.currentSkin === 'pink') colorHex = 0xff66b2;
  else if (userProfile.currentSkin === 'crystal') colorHex = 0x99ccff;
  else if (userProfile.currentSkin === 'galaxy') colorHex = 0xab47bc;
  else if (userProfile.currentSkin === 'gold') colorHex = 0xffd700;
  else if (userProfile.currentSkin === 'demon') colorHex = 0xff0000;
  else if (userProfile.currentSkin === 'angel') colorHex = 0xffffff;
  
  const isGold = userProfile.currentSkin === 'gold';
  const isCrystal = userProfile.currentSkin === 'crystal';
  const isAngel = userProfile.currentSkin === 'angel';
  const newMat = new THREE.MeshStandardMaterial({ 
    color: colorHex, 
    roughness: isGold ? 0.2 : (isCrystal ? 0.1 : 0.5),
    metalness: isGold ? 1.0 : (isCrystal ? 0.5 : 0.0),
    emissive: isCrystal ? 0x003366 : (isAngel ? 0xccffff : 0x000000),
    emissiveIntensity: isCrystal ? 0.5 : (isAngel ? 0.8 : 0)
  }); 
  player.bodyMeshes.forEach(m => { m.material = newMat; });
}
updateCatSkin();

const auraGeo = new THREE.TorusGeometry(1.5, 0.1, 8, 24); const auraMat = new THREE.MeshBasicMaterial({ color: 0xff66b2, transparent: true, opacity: 0.6 });
const magnetAura = new THREE.Mesh(auraGeo, auraMat); magnetAura.rotation.x = Math.PI/2; magnetAura.position.y = 0.1; magnetAura.visible = false; player.add(magnetAura);

const boardMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1.5, 4, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff3399, emissiveIntensity: 0.8 }));
boardMesh.rotation.z = Math.PI/2; boardMesh.position.y = -0.1; boardMesh.visible = false; player.add(boardMesh);

// --- Dog ---
function createDog() {
  const dog = new THREE.Group(); const br = new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.9 }); const dk = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.9 }); const bk = new THREE.MeshStandardMaterial({ color: 0x222222 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 2.0), br); body.position.y = 0.6; body.castShadow = true; dog.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.0), br); head.position.set(0, 1.4, -0.8); head.castShadow = true; dog.add(head);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), br); snout.position.set(0, 1.1, -1.3); snout.castShadow = true; dog.add(snout);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.15, 0.15), bk); nose.position.set(0, 1.3, -1.6); dog.add(nose);
  const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), bk); lEye.position.set(-0.25, 1.6, -1.35); dog.add(lEye); const rEye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), bk); rEye.position.set(0.25, 1.6, -1.35); dog.add(rEye);
  const lEar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.7, 0.4), dk); lEar.position.set(-0.55, 1.2, -0.6); lEar.rotation.z = Math.PI/10; dog.add(lEar);
  const rEar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.7, 0.4), dk); rEar.position.set(0.55, 1.2, -0.6); rEar.rotation.z = -Math.PI/10; dog.add(rEar);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2), dk); tail.position.set(0, 0.9, 1.2); tail.rotation.x = Math.PI/3; dog.add(tail);
  const legG = new THREE.BoxGeometry(0.3, 0.6, 0.3); dog.legs = [];
  [[-0.5, 0.3, -0.6], [0.5, 0.3, -0.6], [-0.5, 0.3, 0.8], [0.5, 0.3, 0.8]].forEach(pos => { const leg = new THREE.Mesh(legG, br); leg.position.set(...pos); leg.castShadow=true; dog.add(leg); dog.legs.push(leg); });
  return dog;
}
const theDog = createDog(); theDog.position.set(myLanes[1], 0, 8); scene.add(theDog);

// --- Particles ---
const particles = []; const particleGeo = new THREE.TetrahedronGeometry(0.25); const defMat = new THREE.MeshBasicMaterial({ color: 0xff66b2 });
function spawnParticles(pos, colorHex = 0xff66b2, amount = 20) {
  const mat = colorHex !== 0xff66b2 ? new THREE.MeshBasicMaterial({ color: colorHex }) : defMat;
  for (let i = 0; i < amount; i++) {
    const p = new THREE.Mesh(particleGeo, mat); p.position.copy(pos);
    p.velocity = new THREE.Vector3((Math.random()-0.5)*0.6, Math.random()*0.6+0.2, (Math.random()-0.5)*0.6); p.life = 1.0;
    p.rotationVelocity = new THREE.Vector3(Math.random(), Math.random(), Math.random()); scene.add(p); particles.push(p);
  }
}

// --- Collectibles & Obstacles ---
const collectibles = []; const obstacles = [];
// Creating Heart Geometry!
const heartShape = new THREE.Shape();
heartShape.moveTo(0, 0.5); heartShape.bezierCurveTo(0, 0.5, -0.5, 0, -1.0, 0); heartShape.bezierCurveTo(-1.5, 0, -1.5, 1.0, -1.5, 1.0);
heartShape.bezierCurveTo(-1.5, 1.5, -0.5, 2.5, 0, 3.2); heartShape.bezierCurveTo(0.5, 2.5, 1.5, 1.5, 1.5, 1.0);
heartShape.bezierCurveTo(1.5, 1.0, 1.5, 0, 1.0, 0); heartShape.bezierCurveTo(0.5, 0, 0, 0.5, 0, 0.5);
const ext = { depth: 0.4, bevelEnabled: true, bevelSegments: 2, steps: 2, bevelSize: 0.1, bevelThickness: 0.1 };
const heartGeoRAW = new THREE.ExtrudeGeometry(heartShape, ext); heartGeoRAW.center(); heartGeoRAW.scale(0.35, 0.35, 0.35); heartGeoRAW.rotateZ(Math.PI);
const heartMat = new THREE.MeshStandardMaterial({ color: 0xff3366, emissive: 0xff0066, emissiveIntensity: 0.5, metalness: 0.8, roughness: 0.2 }); 

const magGeo = new THREE.TorusGeometry(0.4, 0.15, 8, 16); const magMat = new THREE.MeshStandardMaterial({ color: 0x33ccff, emissive: 0x0055ff, emissiveIntensity: 0.6, metalness: 0.9, roughness: 0.1 });
const starGeo = new THREE.OctahedronGeometry(0.5); const starMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffcc00, emissiveIntensity: 0.8, metalness: 0.9, roughness: 0.1 });
const archMat = new THREE.MeshStandardMaterial({ color: 0xffb3de, roughness: 0.8 }); // pink arches
const mouseGeo = new THREE.ConeGeometry(0.6, 2, 8); const mouseMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.5 }); // white moving mice

function spawnCollectible(lane, zPos, cType = 'heart') {
    const group = new THREE.Group();
    let mesh; if (cType === 'magnet') { mesh = new THREE.Mesh(magGeo, magMat); mesh.rotation.x = Math.PI / 4; } 
    else if (cType === 'star') { mesh = new THREE.Mesh(starGeo, starMat); mesh.rotation.x = Math.PI / 4; } 
    else { mesh = new THREE.Mesh(heartGeoRAW, heartMat); } // hearts!
    group.add(mesh); group.position.set(myLanes[lane], 1.2, zPos); scene.add(group);
    collectibles.push({ group, hit: false, type: cType });
}

function spawnObstacle() {
  if (!isPlaying) return;
  const lane = Math.floor(Math.random() * 3); const zSpawn = -160 - Math.random() * 60; const typeRoll = Math.random(); let obsMesh;

  if (typeRoll < 0.25) {
    // Archway
    const archGroup = new THREE.Group(); const postGeo = new THREE.BoxGeometry(0.4, 3.2, 0.4);
    const p1 = new THREE.Mesh(postGeo, archMat); p1.position.set(-1.4, 1.6, 0); p1.castShadow=true; archGroup.add(p1);
    const p2 = new THREE.Mesh(postGeo, archMat); p2.position.set(1.4, 1.6, 0); p2.castShadow=true; archGroup.add(p2);
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.6, 0.6), archMat); top.position.set(0, 3.5, 0); top.castShadow=true; archGroup.add(top);
    archGroup.position.set(myLanes[lane], 0, zSpawn); obsMesh = archGroup; obsMesh.isArch = true; scene.add(obsMesh);
    spawnCollectible(lane, zSpawn);
  } else if (typeRoll < 0.45) {
    // Mouse incoming
    obsMesh = new THREE.Mesh(mouseGeo, mouseMat); obsMesh.rotation.x = -Math.PI/2; obsMesh.rotation.y = Math.PI; 
    const mEar = new THREE.Mesh(new THREE.SphereGeometry(0.2), new THREE.MeshStandardMaterial({color:0xff66b2})); mEar.position.set(0.4, 0.2, 0.5); obsMesh.add(mEar); // pink ears
    const mEar2 = mEar.clone(); mEar2.position.set(-0.4, 0.2, 0.5); obsMesh.add(mEar2);
    obsMesh.position.set(myLanes[lane], 0.6, zSpawn); obsMesh.castShadow = true; obsMesh.isMoving = true; scene.add(obsMesh);
    const adjLane = lane === 1 ? 0 : 1;
    let rnd = Math.random();
    if (rnd > 0.9) spawnCollectible(adjLane, zSpawn, 'magnet'); 
    else if (rnd > 0.8) spawnCollectible(adjLane, zSpawn, 'star'); 
    else { spawnCollectible(adjLane, zSpawn - 5, 'heart'); spawnCollectible(adjLane, zSpawn, 'heart'); spawnCollectible(adjLane, zSpawn + 5, 'heart'); }
  } else {
    // MASSIVE SUBWAY TRAINS
    const isMoving = Math.random() > 0.5; const trainLength = 18;
    const trainMat = new THREE.MeshStandardMaterial({ color: Math.random() > 0.5 ? 0xff3399 : 0xff99cc, roughness: 0.5 }); // Hot Pink or Light Pink
    const trainMesh = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.8, trainLength), trainMat); body.position.y = 1.9; body.castShadow = true; trainMesh.add(body);
    const winMat = new THREE.MeshStandardMaterial({color: 0x111111});
    for(let w = -6; w <= 6; w+=3) {
       const win1 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), winMat); win1.position.set(1.41, 2.0, w); win1.rotation.y = Math.PI/2; trainMesh.add(win1);
       const win2 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), winMat); win2.position.set(-1.41, 2.0, w); win2.rotation.y = -Math.PI/2; trainMesh.add(win2);
    }
    const frontWin = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), winMat); frontWin.position.set(0, 2.0, trainLength/2 + 0.01); trainMesh.add(frontWin);
    const backWin = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), winMat); backWin.position.set(0, 2.0, -trainLength/2 - 0.01); backWin.rotation.y = Math.PI; trainMesh.add(backWin);
    
    trainMesh.position.set(myLanes[lane], 0, zSpawn); obsMesh = trainMesh; obsMesh.isTrain = true; obsMesh.isMoving = isMoving; scene.add(obsMesh);
    if (!isMoving && Math.random() > 0.3) spawnCollectible(lane === 1 ? 2 : 1, zSpawn);
  }
  obstacles.push(obsMesh);
}

// --- Inputs ---
let touchStartX = 0; let touchStartY = 0; let lastTouchTime = 0; const minSwipeDistance = 30;
function activateHoverboard() {
  if (!isHoverboardActive && userProfile.hoverboards > 0 && isPlaying) {
    userProfile.hoverboards--; saveProfile(); updateBoardUI();
    isHoverboardActive = true; hoverboardTimer = 15; boardMesh.visible = true; playSound('powerup');
  }
}

window.addEventListener('touchstart', (e) => { 
  touchStartX = e.changedTouches[0].screenX; touchStartY = e.changedTouches[0].screenY; 
  const now = Date.now(); if (now - lastTouchTime < 300) activateHoverboard(); lastTouchTime = now;
}, {passive: false});

window.addEventListener('touchend', (e) => {
  if (!isPlaying) return;
  let touchEndX = e.changedTouches[0].screenX; let touchEndY = e.changedTouches[0].screenY;
  let dx = touchEndX - touchStartX; let dy = touchEndY - touchStartY;
  if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > minSwipeDistance) {
    if (dx > 0 && currentLane < 2) { currentLane++; targetRollZ = -0.5; } else if (dx < 0 && currentLane > 0) { currentLane--; targetRollZ = 0.5; }
  } else if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > minSwipeDistance) {
    if (dy < 0 && !isJumping && !isDucking) { playerVelocityY = jumpForce; isJumping = true; playSound('jump'); }
    else if (dy > 0) { if (!isJumping && !isDucking) { isDucking = true; duckTimer = 0; actualPitchX = 0; playSound('duck'); } else if (isJumping) playerVelocityY -= 0.3; }
  }
  targetX = myLanes[currentLane];
}, {passive: false});

canvas.addEventListener('touchmove', (e) => e.preventDefault(), {passive: false});

window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'p') togglePause();
  if (!isPlaying || isPaused) return;

  if (e.key === 'ArrowLeft' || e.key === 'a') { if (currentLane > 0) { currentLane--; targetRollZ = 0.5; } }
  else if (e.key === 'ArrowRight' || e.key === 'd') { if (currentLane < 2) { currentLane++; targetRollZ = -0.5; } }
  else if (e.key === 'ArrowUp' || e.key === 'w') { if (!isJumping && !isDucking) { playerVelocityY = jumpForce; isJumping = true; playSound('jump'); } }
  else if (e.key === 'ArrowDown' || e.key === 's') { if (!isJumping && !isDucking) { isDucking = true; duckTimer = 0; actualPitchX = 0; playSound('duck'); } else if (isJumping) playerVelocityY -= 0.3; }
  else if (e.key === ' ') { activateHoverboard(); }
  targetX = myLanes[currentLane];
});

// --- UI Logic ---
updateBoardUI();
const startScreen = document.getElementById('start-screen'); const gameOverScreen = document.getElementById('game-over');
const scoreEl = document.getElementById('score'); const coinScoreEl = document.getElementById('coin-score'); const pStatusEl = document.getElementById('powerup-status'); const multUI = document.getElementById('multiplier-ui');
const profileModal = document.getElementById('profile-modal'); const profileBtn = document.getElementById('profile-btn'); const closeProfileBtn = document.getElementById('close-profile-btn');
const playerNameInput = document.getElementById('player-name'); const highScoreDisplay = document.getElementById('high-score-display'); const totalCoinsDisplay = document.getElementById('total-coins-display');

profileBtn.addEventListener('click', () => { playerNameInput.value = userProfile.name; highScoreDisplay.innerText = userProfile.highScore; totalCoinsDisplay.innerText = userProfile.totalCoins; profileModal.style.display = 'block'; });
closeProfileBtn.addEventListener('click', () => { if(playerNameInput.value) userProfile.name = playerNameInput.value; saveProfile(); document.getElementById('welcome-text').innerText = 'Welcome, ' + userProfile.name + '! 💕'; profileModal.style.display = 'none'; });

// Shop
const shopModal = document.getElementById('shop-modal'); const shopBtn = document.getElementById('shop-btn'); const closeShopBtn = document.getElementById('close-shop-btn');
const shopVaultDisplay = document.getElementById('shop-vault'); 
const btnShadow = document.getElementById('btn-shadow-skin'); const btnGinger = document.getElementById('btn-ginger-skin'); const btnPink = document.getElementById('btn-pink-skin');
const btnCrystal = document.getElementById('btn-crystal-skin'); const btnGalaxy = document.getElementById('btn-galaxy-skin'); const btnGold = document.getElementById('btn-gold-skin');
const btnDemon = document.getElementById('btn-demon-skin'); const btnAngel = document.getElementById('btn-angel-skin');
const btnMagnetUp = document.getElementById('btn-magnet-up'); const btnBuyBoard = document.getElementById('btn-buy-board');

function getSkinBtnUi(skinId, btnEl, cost) {
  if (userProfile.unlockedSkins.includes(skinId)) {
    btnEl.innerText = userProfile.currentSkin === skinId ? 'Equipped' : 'Equip';
    btnEl.className = userProfile.currentSkin === skinId ? 'buy-btn btn-equipped' : 'buy-btn';
  } else {
    btnEl.innerText = `Buy (${cost} 💖)`;
    btnEl.className = userProfile.totalCoins >= cost ? 'buy-btn' : 'buy-btn btn-disabled';
  }
}

function handleSkinBuy(skinId, cost) {
  if (userProfile.unlockedSkins.includes(skinId)) { userProfile.currentSkin = skinId; saveProfile(); updateCatSkin(); updateShopUI(); } 
  else if (userProfile.totalCoins >= cost) { userProfile.totalCoins -= cost; userProfile.unlockedSkins.push(skinId); userProfile.currentSkin = skinId; saveProfile(); updateCatSkin(); updateShopUI(); playSound('powerup'); } 
}

function updateShopUI() {
  shopVaultDisplay.innerText = userProfile.totalCoins;
  getSkinBtnUi('ginger', btnGinger, 500);
  getSkinBtnUi('pink', btnPink, 800);
  getSkinBtnUi('shadow', btnShadow, 1000);
  getSkinBtnUi('crystal', btnCrystal, 1500);
  getSkinBtnUi('galaxy', btnGalaxy, 2000);
  getSkinBtnUi('gold', btnGold, 3000);
  getSkinBtnUi('demon', btnDemon, 4000);
  getSkinBtnUi('angel', btnAngel, 5000);
  if (userProfile.magnetLevel >= 2) { btnMagnetUp.innerText = 'Max Level'; btnMagnetUp.className = 'buy-btn btn-equipped'; } else { btnMagnetUp.innerText = 'Buy (1000 💖)'; btnMagnetUp.className = userProfile.totalCoins >= 1000 ? 'buy-btn' : 'buy-btn btn-disabled'; }
  btnBuyBoard.className = userProfile.totalCoins >= 300 ? 'buy-btn' : 'buy-btn btn-disabled';
}

shopBtn.addEventListener('click', () => { updateShopUI(); shopModal.style.display = 'block'; });
closeShopBtn.addEventListener('click', () => { shopModal.style.display = 'none'; });

btnGinger.addEventListener('click', () => handleSkinBuy('ginger', 500));
btnPink.addEventListener('click', () => handleSkinBuy('pink', 800));
btnShadow.addEventListener('click', () => handleSkinBuy('shadow', 1000));
btnCrystal.addEventListener('click', () => handleSkinBuy('crystal', 1500));
btnGalaxy.addEventListener('click', () => handleSkinBuy('galaxy', 2000));
btnGold.addEventListener('click', () => handleSkinBuy('gold', 3000));
btnDemon.addEventListener('click', () => handleSkinBuy('demon', 4000));
btnAngel.addEventListener('click', () => handleSkinBuy('angel', 5000));

btnMagnetUp.addEventListener('click', () => {
  if (userProfile.magnetLevel < 2 && userProfile.totalCoins >= 1000) { userProfile.totalCoins -= 1000; userProfile.magnetLevel = 2; saveProfile(); updateShopUI(); playSound('powerup'); } 
});
btnBuyBoard.addEventListener('click', () => {
  if (userProfile.totalCoins >= 300) { userProfile.totalCoins -= 300; userProfile.hoverboards++; saveProfile(); updateShopUI(); updateBoardUI(); playSound('powerup'); }
});

const cheatModal = document.getElementById('cheat-modal');
document.getElementById('cheat-menu-btn').addEventListener('click', () => { cheatModal.style.display = 'block'; });
document.getElementById('close-cheat-btn').addEventListener('click', () => { cheatModal.style.display = 'none'; });

const cheatInputMain = document.getElementById('cheat-code-input-main');
document.getElementById('btn-submit-cheat-main').addEventListener('click', () => {
   if (cheatInputMain.value.trim().toLowerCase() === 'lamia') {
      userProfile.totalCoins = 9999999;
      userProfile.unlockedSkins = ['white', 'shadow', 'ginger', 'pink', 'crystal', 'galaxy', 'gold', 'demon', 'angel'];
      userProfile.hoverboards = 999; userProfile.magnetLevel = 2;
      saveProfile(); updateShopUI(); playSound('powerup');
      alert('Secret Code Accepted! 🎁 You unlocked everything entirely for free!');
      cheatModal.style.display = 'none';
   } else {
      alert('Invalid code!');
   }
   cheatInputMain.value = '';
});

document.getElementById('start-btn').addEventListener('click', () => { setTimeout(startGame, 100); });
document.getElementById('restart-btn').addEventListener('click', startGame);
document.getElementById('home-btn').addEventListener('click', () => {
   gameOverScreen.style.display = 'none';
   document.getElementById('pause-btn').style.display = 'none';
   startScreen.style.display = 'block';
   camera.position.set(0, 5, 10); camera.lookAt(0, 1.5, -10);
   player.position.set(0, 0, 0); theDog.position.set(0, 0, 8);
});
document.getElementById('pause-btn').addEventListener('click', togglePause);

function startGame() {
  if (audioCtx.state === 'suspended') audioCtx.resume(); playSound('powerup');
  isPlaying = true; isPaused = false; pauseOverlay.style.display = 'none';
  document.getElementById('pause-btn').style.display = 'flex';
  score = 0; coinsCollected = 0; currentSpeed = baseSpeed; currentLane = 1; targetX = myLanes[currentLane];
  player.position.set(targetX, 0, 0); player.bodyGroup.rotation.x = 0; actualPitchX = 0; actualRollZ = 0; player.rotation.z = 0; isJumping = false; isDucking = false; player.scale.y = 1; 
  magnetTimer = 0; multTimer = 0; isHoverboardActive = false; boardMesh.visible = false;
  theDog.position.set(targetX, 0, 8);
  obstacles.forEach(obs => scene.remove(obs)); obstacles.length = 0; collectibles.forEach(col => scene.remove(col.group)); collectibles.length = 0; particles.forEach(p => scene.remove(p)); particles.length = 0;
  startScreen.style.display = 'none'; gameOverScreen.style.display = 'none'; pStatusEl.style.display = 'none'; multUI.style.display = 'none'; updateScore();
}

function updateScore() { scoreEl.innerHTML = `Score: ${Math.floor(score)} <span id="multiplier-ui" style="display:${multTimer>0?'inline':'none'}; color:#ffff00; text-shadow:none; font-size:24px;">⭐ x2</span>`; coinScoreEl.innerText = `💖 ${coinsCollected}`; }

function gameOver() {
  isPlaying = false; playSound('over'); playSound('bark'); setTimeout(()=>playSound('meow'), 200); // epic gameover sounds
  if (score > userProfile.highScore) userProfile.highScore = Math.floor(score);
  userProfile.totalCoins += coinsCollected; saveProfile();
  gameOverScreen.style.display = 'block'; pStatusEl.style.display = 'none'; multUI.style.display = 'none';
  document.getElementById('pause-btn').style.display = 'none';
  const finalScoreEl = document.getElementById('final-score'); finalScoreEl.innerText = Math.floor(score); 
  if (score >= userProfile.highScore && score > 0) finalScoreEl.innerText += ' (NEW RECORD!)';
  document.getElementById('final-coins').innerText = coinsCollected;
}

// --- Main Game Loop ---
const clock = new THREE.Clock(); let spawnTimer = 0; let runTime = 0;

function animate() {
  requestAnimationFrame(animate); const delta = Math.min(clock.getDelta(), 0.1);

  if (isPlaying && !isPaused) {
    runTime += delta * 15;

    // Movement Cat
    player.position.x += (targetX - player.position.x) * 15 * delta;
    player.position.y += playerVelocityY; playerVelocityY += gravity;
    actualRollZ = THREE.MathUtils.lerp(actualRollZ, targetRollZ, 12 * delta); targetRollZ = THREE.MathUtils.lerp(targetRollZ, 0, 8 * delta); player.rotation.z = actualRollZ;

    if (isHoverboardActive) {
      hoverboardTimer -= delta; player.bodyGroup.position.y = 0.5; boardMesh.position.y = -0.1 + Math.sin(runTime * 0.5) * 0.05;
      if (player.position.y <= 0.2) { player.position.y = 0.2; playerVelocityY = 0; isJumping = false; }
      if (Math.random() > 0.5) spawnParticles(new THREE.Vector3(player.position.x, player.position.y, player.position.z + 1), 0xffffff, 1);
      if (hoverboardTimer <= 0) { isHoverboardActive = false; boardMesh.visible = false; }
    } else {
      if (player.position.y <= 0) { player.position.y = 0; playerVelocityY = 0; isJumping = false; }
    }

    if (isDucking) {
      duckTimer += delta; player.scale.y = THREE.MathUtils.lerp(player.scale.y, 0.4, 20 * delta); player.scale.z = THREE.MathUtils.lerp(player.scale.z, 1.4, 20 * delta);
      actualPitchX -= 15 * delta; player.bodyGroup.rotation.x = actualPitchX;
      if (duckTimer > duckDuration) { isDucking = false; player.bodyGroup.rotation.x = 0; }
    } else { 
      player.scale.y = THREE.MathUtils.lerp(player.scale.y, 1.0, 15 * delta); player.scale.z = THREE.MathUtils.lerp(player.scale.z, 1.0, 15 * delta); 
      if (player.bodyGroup.rotation.x !== 0) player.bodyGroup.rotation.x = THREE.MathUtils.lerp(player.bodyGroup.rotation.x, 0, 15 * delta);
    }

    if (!isJumping && !isDucking && !isHoverboardActive) {
      player.bodyGroup.position.y = 0.5 + Math.sin(runTime * 2) * 0.05; player.children[0].children[1].position.y = 1.2 + Math.sin(runTime * 2 + 1) * 0.05; player.children[0].children[7].rotation.z = Math.sin(runTime) * 0.2;
      player.legs[0].position.z = -0.5 + Math.sin(runTime * 0.3) * 0.4; player.legs[1].position.z = -0.5 - Math.sin(runTime * 0.3) * 0.4; player.legs[2].position.z = 0.5 - Math.sin(runTime * 0.3) * 0.4; player.legs[3].position.z = 0.5 + Math.sin(runTime * 0.3) * 0.4;  
    } else if (isHoverboardActive) {
      player.legs.forEach(l => l.position.z = THREE.MathUtils.lerp(l.position.z, 0, 10*delta));
    }

    // Dog logic
    theDog.position.x += (player.position.x - theDog.position.x) * 6 * delta;
    let targetDogZ = isHoverboardActive || currentSpeed > 0.6 ? 12.0 : 7.0;
    theDog.position.z += (targetDogZ - theDog.position.z) * 1.5 * delta;
    theDog.children[0].position.y = 0.6 + Math.sin(runTime * 1.8) * 0.08; theDog.children[1].position.y = 1.4 + Math.sin(runTime * 1.8 + 1) * 0.08; theDog.children[8].rotation.z = Math.sin(runTime * 1.5) * 0.3;
    theDog.legs[0].position.z = -0.6 + Math.sin(runTime * 0.25) * 0.5; theDog.legs[1].position.z = -0.6 - Math.sin(runTime * 0.25) * 0.5; theDog.legs[2].position.z = 0.8 - Math.sin(runTime * 0.25) * 0.5; theDog.legs[3].position.z = 0.8 + Math.sin(runTime * 0.25) * 0.5;
    
    // Occasional bark
    if (Math.random() < 0.005) playSound('bark');

    // Powerups
    if (magnetTimer > 0) { magnetAura.visible = true; magnetAura.rotation.z += 5 * delta; magnetTimer -= delta; if (magnetTimer <= 0) { magnetTimer = 0; magnetAura.visible = false; pStatusEl.style.display = 'none'; } }
    if (multTimer > 0) { multTimer -= delta; if (multTimer <= 0) { multTimer = 0; updateScore(); } }

    roadTex.offset.y -= currentSpeed * 0.25; 
    clouds.forEach(cloud => { cloud.position.z += currentSpeed * 0.2; if (cloud.position.z > 50) cloud.position.z = -150 - Math.random() * 50; });
    trees.forEach(tree => { tree.position.z += currentSpeed; if (tree.position.z > 20) tree.position.z = -150 - Math.random() * 50; });

    currentSpeed += 0.00015; let scoreInc = multTimer > 0 ? (currentSpeed * 6) : (currentSpeed * 3); score += scoreInc; updateScore();
    spawnTimer += delta; const spawnRate = Math.max(0.35, 1.2 - (currentSpeed - baseSpeed) * 1.5); 
    if (spawnTimer > spawnRate) { spawnObstacle(); spawnTimer = 0; }

    const playerBox = new THREE.Box3().setFromObject(player.collisionBox);
    playerBox.expandByScalar(-0.1); 
    
    // Collectibles & Magnet Pull
    for (let i = collectibles.length - 1; i >= 0; i--) {
        const col = collectibles[i];
        if (magnetTimer > 0 && col.type === 'heart' && Math.abs(col.group.position.z - player.position.z) < 25) {
           const dir = new THREE.Vector3().subVectors(player.position, col.group.position).normalize(); col.group.position.add(dir.multiplyScalar(35 * delta));
        } else col.group.position.z += currentSpeed;

        col.group.rotation.y += (col.type==='heart'?0.05:0.08); col.group.position.y += Math.sin(runTime * 0.5 + i) * 0.02;

        const colBox = new THREE.Box3().setFromObject(col.group.children[0]);
        if (!col.hit && playerBox.intersectsBox(colBox)) {
            col.hit = true;
            if (col.type === 'magnet') { magnetTimer = 10 + (userProfile.magnetLevel - 1) * 5; pStatusEl.innerText = "🧲 Magnet Active!"; pStatusEl.style.display = 'block'; pStatusEl.style.color = "#33ccff"; playSound('powerup'); spawnParticles(col.group.position, 0x33ccff); } 
            else if (col.type === 'star') { multTimer = 15; pStatusEl.innerText = "⭐ Score x2!"; pStatusEl.style.display = 'block'; pStatusEl.style.color = "#ffff00"; playSound('star'); spawnParticles(col.group.position, 0xffff00); }
            else { score += (multTimer > 0 ? 100 : 50); coinsCollected += 1; updateScore(); playSound('coin'); spawnParticles(col.group.position, 0xff3399); }
            scene.remove(col.group); collectibles.splice(i, 1); continue;
        }
        if (col.group.position.z > 20) { scene.remove(col.group); collectibles.splice(i, 1); }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]; p.position.add(p.velocity); p.rotation.x += p.rotationVelocity.x; p.rotation.y += p.rotationVelocity.y; p.life -= delta * 2; p.scale.setScalar(p.life);
        if (p.life <= 0) { scene.remove(p); particles.splice(i, 1); }
    }

    // Obstacles
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const obs = obstacles[i];
      let moveSpeed = currentSpeed; if (obs.isMoving) moveSpeed += 0.3; 
      obs.position.z += moveSpeed;
      if (!obs.isArch && !obs.isMoving && !obs.isTrain) obs.rotation.x -= currentSpeed * 0.1;

      let hit = false;
      if (obs.isArch) {
        const topBox = new THREE.Box3(); topBox.setFromCenterAndSize(new THREE.Vector3(obs.position.x, 3.5, obs.position.z), new THREE.Vector3(3.1, 0.6, 0.5));
        if (playerBox.intersectsBox(topBox)) hit = true;
      } else if (obs.isTrain) {
        const trainBox = new THREE.Box3().setFromObject(obs); trainBox.expandByScalar(-0.35); 
        if (playerBox.intersectsBox(trainBox)) hit = true;
      } else {
        const obsBox = new THREE.Box3().setFromObject(obs); obsBox.expandByScalar(-0.2); 
        if (playerBox.intersectsBox(obsBox)) hit = true;
      }

      if (hit) {
         if (isHoverboardActive) {
             isHoverboardActive = false; boardMesh.visible = false; hoverboardTimer = 0;
             spawnParticles(obs.position, 0xffffff, 40); spawnParticles(obs.position, 0xff66b2, 20);
             camera.position.x += (Math.random()-0.5)*2; camera.position.y += (Math.random()-0.5)*2; 
             playSound('explode'); scene.remove(obs); obstacles.splice(i, 1); continue; 
         } else gameOver();
      }
      if (obs.position.z > 30) { scene.remove(obs); obstacles.splice(i, 1); }
    }

    const targetCamX = player.position.x * 0.4; const targetCamY = player.position.y * 0.2 + 5.0;
    camTargetPos.set(targetCamX, targetCamY, 10); camera.position.lerp(camTargetPos, 8 * delta);
    camera.lookAt(player.position.x * 0.15, 1.5, -10);

  } else if (gameOverScreen.style.display === 'block') {
    theDog.position.x += (player.position.x - theDog.position.x) * 5 * delta;
    theDog.position.z -= 10 * delta; 
    if (theDog.position.z < player.position.z + 1.2) theDog.position.z = player.position.z + 1.2;
    camera.position.z -= 2 * delta; 
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

animate();
