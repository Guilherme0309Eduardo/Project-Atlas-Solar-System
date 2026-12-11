import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import * as Astronomy from 'astronomy-engine';
import { planetsData } from './data/planetsData.js';
import { initUI } from './ui.js';

initUI();

const container = document.getElementById('sistema-solar');
const infoBox = document.getElementById('info-exploracao');

// 1. CENA, CÂMERA E RENDERIZADORES
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  60,
  container.clientWidth / container.clientHeight,
  0.1,
  3000
);
const defaultCameraPos = new THREE.Vector3(0, 55, 95);
camera.position.copy(defaultCameraPos);

const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
renderer.setSize(container.clientWidth, container.clientHeight);
container.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(container.clientWidth, container.clientHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0px';
labelRenderer.domElement.style.left = '0px';
labelRenderer.domElement.style.pointerEvents = 'none';
container.appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

const textureLoader = new THREE.TextureLoader();
function loadPlanetTexture(path) {
  const tex = textureLoader.load(path);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 2. ILUMINAÇÃO
const sunLight = new THREE.PointLight(0xffffff, 3.2, 0, 0);
scene.add(sunLight);

const ambientLight = new THREE.AmbientLight(0x666688, 1.2);
scene.add(ambientLight);

// 3. VIA LÁCTEA
function createStarfield() {
  const skyGeo = new THREE.SphereGeometry(1500, 64, 64);
  const skyMat = new THREE.MeshBasicMaterial({
    map: loadPlanetTexture('/textures/2k_stars_milky_way.jpg'),
    side: THREE.BackSide
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
}
createStarfield();

// 4. O SOL
const sun = new THREE.Mesh(
  new THREE.SphereGeometry(5.5, 64, 64),
  new THREE.MeshBasicMaterial({ map: loadPlanetTexture('/textures/2k_sun.jpg') })
);
scene.add(sun);

const sunDiv = document.createElement('div');
sunDiv.className = 'planet-label';
sunDiv.textContent = 'Sol';
sunDiv.style.borderColor = 'rgba(255, 221, 68, 0.6)';
const sunLabel = new CSS2DObject(sunDiv);
sunLabel.position.set(0, 6.5, 0);
sun.add(sunLabel);

// 5. CINTURÃO DE ASTEROIDES (800 rochas entre Marte e Júpiter usando InstancedMesh)
function createAsteroidBelt() {
  const count = 800;
  const geo = new THREE.DodecahedronGeometry(0.12, 0); // Formato irregular de rocha
  const mat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.9 });
  const instancedAsteroids = new THREE.InstancedMesh(geo, mat, count);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 27.5 + Math.random() * 3.5; // Entre Marte (24) e Júpiter (34)
    const yOffset = (Math.random() - 0.5) * 1.2;

    dummy.position.set(Math.cos(angle) * radius, yOffset, Math.sin(angle) * radius);
    dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    const scale = 0.5 + Math.random() * 1.3;
    dummy.scale.set(scale, scale, scale);

    dummy.updateMatrix();
    instancedAsteroids.setMatrixAt(i, dummy.matrix);
  }

  scene.add(instancedAsteroids);
  return instancedAsteroids;
}
const asteroidBelt = createAsteroidBelt();

// 6. SELEÇÃO DE PLANETA
let selectedPlanet = null;

function selectPlanet(mesh) {
  selectedPlanet = mesh;
  const data = mesh.userData;

  if (infoBox) {
    infoBox.innerHTML = `
      <h3>${data.name} <span style="color: var(--color-primary); font-size: 14px;">(${data.classification})</span></h3>
      <p style="margin: 8px 0;">${data.description}</p>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px; margin-top: 12px; font-size: 14px;">
        <div><strong>Diâmetro:</strong> ${data.diameter}</div>
        <div><strong>Distância do Sol:</strong> ${data.realDistance}</div>
        <div><strong>Temperatura:</strong> ${data.temperature}</div>
        <div><strong>Período Orbital:</strong> ${data.orbitalPeriod}</div>
        <div><strong>Rotação:</strong> ${data.rotationPeriod}</div>
        <div><strong>Luas:</strong> ${data.moons}</div>
      </div>
    `;
  }
}

// 7. PLANETAS, NUVENS, ANÉIS E LUA
const planetObjects = [];
const clickableMeshes = [];
let moonPivot = null;

planetsData.forEach((data) => {
  const orbitPoints = [];
  const segments = 128;
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    orbitPoints.push(
      new THREE.Vector3(Math.cos(theta) * data.distance, 0, Math.sin(theta) * data.distance)
    );
  }
  const orbitGeometry = new THREE.BufferGeometry().setFromPoints(orbitPoints);
  const orbitMaterial = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.5
  });
  scene.add(new THREE.LineLoop(orbitGeometry, orbitMaterial));

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(data.radius, 64, 64),
    new THREE.MeshStandardMaterial({
      map: loadPlanetTexture(data.texture),
      roughness: 0.85,
      metalness: 0.05
    })
  );
  mesh.userData = data;
  scene.add(mesh);
  clickableMeshes.push(mesh);

  let cloudsMesh = null;
  if (data.cloudsTexture) {
    const cloudsGeo = new THREE.SphereGeometry(data.radius * 1.015, 64, 64);
    const cloudsMat = new THREE.MeshStandardMaterial({
      map: loadPlanetTexture(data.cloudsTexture),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
    mesh.add(cloudsMesh);
  }

  if (data.id === 'terra') {
    moonPivot = new THREE.Object3D();
    mesh.add(moonPivot);

    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.27, 32, 32),
      new THREE.MeshStandardMaterial({
        map: loadPlanetTexture('/textures/2k_moon.jpg'),
        roughness: 0.9
      })
    );
    moonMesh.position.set(2.2, 0, 0);
    moonPivot.add(moonMesh);
  }

  const labelDiv = document.createElement('div');
  labelDiv.className = 'planet-label';
  labelDiv.textContent = data.name;
  labelDiv.addEventListener('click', (e) => {
    e.stopPropagation();
    selectPlanet(mesh);
  });

  const labelObject = new CSS2DObject(labelDiv);
  labelObject.position.set(0, data.radius + 0.8, 0);
  mesh.add(labelObject);

  if (data.hasRings) {
    const innerRadius = data.radius * 1.35;
    const outerRadius = data.radius * 2.4;
    const ringGeo = new THREE.RingGeometry(innerRadius, outerRadius, 64);

    const pos = ringGeo.attributes.position;
    const uv = ringGeo.attributes.uv;
    const v3 = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v3.fromBufferAttribute(pos, i);
      uv.setXY(i, v3.length() < (innerRadius + outerRadius) / 2 ? 0 : 1, 1);
    }

    const ringMat = new THREE.MeshStandardMaterial({
      map: loadPlanetTexture(data.ringTexture),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.3;
    mesh.add(ring);
  }

  planetObjects.push({
    mesh,
    cloudsMesh,
    data,
    angle: 0
  });
});

// 8. CÁLCULO DE POSIÇÃO REAL POR DATA (ASTRONOMY ENGINE)
function setRealPositionsForDate(dateObj) {
  planetObjects.forEach((item) => {
    // Calcula o vetor heliocêntrico (x, y, z) real do planeta na data informada
    const vec = Astronomy.HelioVector(item.data.enName, dateObj);
    // Converte as coordenadas astronômicas para o ângulo na nossa órbita 3D
    item.angle = Math.atan2(vec.y, vec.x);
    item.mesh.position.x = Math.cos(item.angle) * item.data.distance;
    item.mesh.position.z = Math.sin(item.angle) * item.data.distance;
  });
}

// Inicia o mapa na posição real de HOJE!
const today = new Date();
setRealPositionsForDate(today);

// 9. CONTROLES DE SIMULAÇÃO, DATA E TELA CHEIA
let isPaused = false;
let timeSpeed = 1;

// Grupo superior direito (Visão Geral + Tela Cheia)
const topRightGroup = document.createElement('div');
topRightGroup.className = 'top-right-controls';

const resetBtn = document.createElement('button');
resetBtn.textContent = 'Visão Geral';
resetBtn.className = 'btn-reset-camera';

const fullscreenBtn = document.createElement('button');
fullscreenBtn.textContent = 'Tela Cheia';
fullscreenBtn.className = 'btn-reset-camera';

topRightGroup.appendChild(resetBtn);
topRightGroup.appendChild(fullscreenBtn);
container.appendChild(topRightGroup);

resetBtn.addEventListener('click', () => {
  selectedPlanet = null;
  controls.target.set(0, 0, 0);
  camera.position.copy(defaultCameraPos);
  if (infoBox) {
    infoBox.innerHTML = `
      <h3>Escolha um planeta</h3>
      <p>Clique em um dos planetas ou em seu nome no mapa 3D para visualizar suas informações.</p>
    `;
  }
});

fullscreenBtn.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    container.requestFullscreen().catch((err) => console.warn(err));
  } else {
    document.exitFullscreen();
  }
});

// Barra HUD inferior (Pausar, Velocidade e Seletor de Data Real)
// Barra HUD inferior (Pausar, Velocidade e Seletor de Data Real)
const hudControls = document.createElement('div');
hudControls.className = 'sim-controls';
const todayISO = today.toISOString().split('T')[0];

hudControls.innerHTML = `
  <button id="btn-pause">Pausar</button>
  <label for="speed-slider">Velocidade: <span id="speed-value">1.0x</span></label>
  <input type="range" id="speed-slider" min="0.1" max="5" step="0.1" value="1">
  <label for="date-picker">Data Real:</label>
  <input type="date" id="date-picker" value="${todayISO}">
`;
container.appendChild(hudControls);


const btnPause = hudControls.querySelector('#btn-pause');
const speedSlider = hudControls.querySelector('#speed-slider');
const speedValue = hudControls.querySelector('#speed-value');
const datePicker = hudControls.querySelector('#date-picker');
btnPause.addEventListener('click', () => {
isPaused = !isPaused;
btnPause.textContent = isPaused ? 'Continuar' : 'Pausar';
});
speedSlider.addEventListener('input', (e) => {
timeSpeed = parseFloat(e.target.value);
speedValue.textContent = `${timeSpeed.toFixed(1)}x`;
});

// Quando o usuário escolhe uma data no calendário, posiciona os planetas exatamente como estavam/estarão naquele dia!
datePicker.addEventListener('change', (e) => {
if (!e.target.value) return;

const chosenDate = new Date(`${e.target.value}T12:00:00Z`);


setRealPositionsForDate(chosenDate);
isPaused = true; // Pausa para o usuário observar o alinhamento exato daquela data
btnPause.textContent = 'Continuar';
});
// 10. RAYCASTER
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
function updateMouseCoords(event) {
const rect = renderer.domElement.getBoundingClientRect();
mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}
renderer.domElement.addEventListener('pointermove', (event) => {
updateMouseCoords(event);
raycaster.setFromCamera(mouse, camera);
const intersects = raycaster.intersectObjects(clickableMeshes);
renderer.domElement.style.cursor = intersects.length > 0 ? 'pointer' : 'grab';
});
renderer.domElement.addEventListener('click', (event) => {
updateMouseCoords(event);
raycaster.setFromCamera(mouse, camera);
const intersects = raycaster.intersectObjects(clickableMeshes);
if (intersects.length > 0) {
selectPlanet(intersects[0].object);
}
});
// 11. LOOP DE ANIMAÇÃO
function animate() {
requestAnimationFrame(animate);
if (!isPaused) {
sun.rotation.y += 0.002 * timeSpeed;
asteroidBelt.rotation.y += 0.0008 * timeSpeed; // Gira o cinturão de asteroides
planetObjects.forEach((item) => {
item.angle += item.data.speed * 0.5 * timeSpeed;
item.mesh.position.x = Math.cos(item.angle) * item.data.distance;
item.mesh.position.z = Math.sin(item.angle) * item.data.distance;
item.mesh.rotation.y += item.data.rotationSpeed * timeSpeed;
if (item.cloudsMesh) {
item.cloudsMesh.rotation.y += 0.004 * timeSpeed;
}
});
if (moonPivot) {
moonPivot.rotation.y += 0.03 * timeSpeed;
}
}
if (selectedPlanet) {
const targetPos = selectedPlanet.position;
controls.target.lerp(targetPos, 0.08);
const offsetDistance = selectedPlanet.userData.radius * 4.5 + 3;
const desiredCameraPos = new THREE.Vector3(
targetPos.x + offsetDistance,
targetPos.y + offsetDistance * 0.6,
targetPos.z + offsetDistance
);
camera.position.lerp(desiredCameraPos, 0.05);
}
controls.update();
renderer.render(scene, camera);
labelRenderer.render(scene, camera);
}
animate();
// 12. RESPONSIVIDADE (Funciona tanto ao redimensionar a janela quanto ao entrar/sair de Tela Cheia)
function handleResize() {
camera.aspect = container.clientWidth / container.clientHeight;
camera.updateProjectionMatrix();
renderer.setSize(container.clientWidth, container.clientHeight);
labelRenderer.setSize(container.clientWidth, container.clientHeight);
}
window.addEventListener('resize', handleResize);
document.addEventListener('fullscreenchange', () => {
fullscreenBtn.textContent = document.fullscreenElement ? 'Sair da Tela Cheia' : 'Tela Cheia';
handleResize();
});