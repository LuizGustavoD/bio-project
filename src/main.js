import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadMeshes } from './meshes.js';
import { CORD, CAUDA, CNS, nerveDefs, GANGLIA, INFO, cordAt, EYES, REF, HEART_CENTER, LEVEL } from './anatomy.js';
const GEO = await loadMeshes(THREE);
import { SCENARIOS, ORDER, BASELINE as B0 } from './scenarios.js';
import { HEAT, HEAT_TEMPS } from './heat.js';
import { LIGHT, LIGHT_LEVELS } from './light.js';
import { COLD, COLD_TEMPS } from './cold.js';
import { makeShockScenario, SHOCK_STAGES, SHOCK_EXPLAIN, SHOCK_HR0, taserStage, TASER_PHASES } from './shock.js';
import { makeFoodScenario, FOODS, foodTargets, satietyOf, FOOD_PHASES, FOOD_MIN_PER_SEC, STOMACH_LIMIT } from './food.js';
import { makeCutScenario, bleedFor, classOf, CLASSES, hemoTargets, BLOOD_VOLUME, ARREST_FRAC, MAX_CUTS, MIN_PER_SEC } from './cut.js';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree; THREE.Mesh.prototype.raycast = acceleratedRaycast;
const BASELINE = { ...B0, core: 36.8, rr: 14, sweat: 6, flow: 0.3, tremor: 0, sys: 120 };
const TAB_NAMES = { choque: 'Choque', frio: 'Frio', corte: 'Corte', luz: 'Luz', calor: 'Calor', comida: 'Comida' };

const $ = (s) => document.querySelector(s);
const COLORS = {
  aff: '#E3A008', cns: '#7C5CE0', mot: '#2F6FEB', simp: '#EA7317', para: '#1F9D63', slow: '#D9480F',
  nerve: '#E2B33C', cord: '#EBCB8B', brain: '#E7B7AE', symp: '#EA7317', parasym: '#1F9D63',
};
const KIND_LABEL = { aff: 'Via aferente (sensitiva)', cns: 'Integração no SNC', mot: 'Via motora somática', simp: 'Via simpática', para: 'Via parassimpática', slow: 'Fibras C (dor lenta)' };

// ======================= CENA =======================
const viewport = $('#viewport');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
const HOME = { target: new THREE.Vector3(0, 0.88, 0), dist: 3.7 };
camera.position.set(0, 0.95, HOME.dist);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(HOME.target);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 0.25; controls.maxDistance = 7;
controls.rotateSpeed = 0.7; controls.zoomSpeed = 0.9;

const hemi = new THREE.HemisphereLight(0xffffff, 0xe8e2dc, 0.9); scene.add(hemi);
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(1.5, 3, 2.5); scene.add(key);
const fill = new THREE.DirectionalLight(0xdfe8ff, 0.55); fill.position.set(-2.5, 1.5, 1.2); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, 0.9); rim.position.set(0, 2, -3); scene.add(rim);
const ROOM_LIGHTS = [[hemi, 0.9], [key, 1.6], [fill, 0.55], [rim, 0.9]];

// sombra de contato
{
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(40,40,50,0.32)'); gr.addColorStop(1, 'rgba(40,40,50,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.0005; scene.add(m);
}

const bodyRoot = new THREE.Group(); scene.add(bodyRoot);
const pickables = [];

// ---------- pele ----------
const skinBase = new THREE.Color('#E0B096');
const skinMat = new THREE.MeshPhysicalMaterial({
  color: skinBase.clone(), roughness: 0.56, metalness: 0, sheen: 0.45, sheenRoughness: 0.55, sheenColor: new THREE.Color('#ffc9b0'),
  clearcoat: 0.04, clearcoatRoughness: 0.5, transparent: true, opacity: 1,
});
const ghostMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uColor: { value: new THREE.Color('#8E9BB0') }, uOpacity: { value: 1 } },
  vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying vec3 vN; varying vec3 vV; void main(){ float r = 1.0-abs(dot(normalize(vN),normalize(vV))); float a = (pow(r,2.6)*0.42+0.025)*uOpacity; gl_FragColor = vec4(uColor, a); }`,
});
const breath = { value: 0 }; const frostU = { value: 0 }; const muscleU = { value: 0 }; const zoneA = { value: new THREE.Vector3(0, -9, 0) }; const zoneB = { value: new THREE.Vector3(0, -9, 0) };
skinMat.onBeforeCompile = (sh) => {
  sh.uniforms.uBreath = breath; sh.uniforms.uFrost = frostU; sh.uniforms.uMuscle = muscleU; sh.uniforms.uZA = zoneA; sh.uniforms.uZB = zoneB;
  sh.fragmentShader = 'uniform float uFrost; uniform float uMuscle; uniform vec3 uZA; uniform vec3 uZB; varying vec3 vPos;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    float ext = max(smoothstep(0.19, 0.24, abs(vPos.x)) * (1.0 - smoothstep(0.86, 0.95, vPos.y)), 1.0 - smoothstep(0.06, 0.13, vPos.y));
    vec3 frostC = mix(vec3(0.80, 0.86, 0.95), vec3(0.42, 0.38, 0.50), clamp((uFrost - 0.75) / 0.25, 0.0, 1.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, frostC, uFrost * ext * 0.85);
    vec3 ab = uZB - uZA; float hh = clamp(dot(vPos - uZA, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0); float fa = 1.0 - smoothstep(0.035, 0.11, length(vPos - uZA - ab * hh));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.25, 0.22), uMuscle * fa * 0.75);`);
  sh.vertexShader = 'uniform float uBreath; varying vec3 vPos;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vPos = position;
    float bm = smoothstep(1.08, 1.2, position.y) * (1.0 - smoothstep(1.38, 1.47, position.y)) * (1.0 - smoothstep(0.12, 0.19, abs(position.x)));
    transformed += normal * uBreath * bm * (0.4 + 0.6 * smoothstep(0.0, 0.1, position.z));`);
};
let skin;
{
  skin = new THREE.Mesh(GEO.skin, skinMat); GEO.skin.computeBoundsTree();
  skin.renderOrder = 5;
  skin.userData = { kind: 'skin' };
  bodyRoot.add(skin);
}
const auraMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uOpacity: { value: 0 }, uTime: { value: 0 }, uHeat: { value: 0.5 }, uCold: { value: 0 } },
  vertexShader: `uniform float uTime; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec3 p = position + normal * (0.008 + 0.003 * sin(uTime * 2.0 + position.y * 30.0)); vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vY = position.y; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uOpacity; uniform float uTime; uniform float uHeat; uniform float uCold; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float r = 1.0 - abs(dot(normalize(vN), normalize(vV))); float sh = 0.7 + 0.3 * sin(uTime * 3.0 - vY * 22.0); vec3 c = mix(mix(vec3(1.0, 0.62, 0.18), vec3(0.93, 0.2, 0.1), uHeat), vec3(0.72, 0.86, 1.0), uCold); gl_FragColor = vec4(c, pow(r, 1.7) * uOpacity * sh); }`,
});
const aura = new THREE.Mesh(skin.geometry, auraMat); aura.renderOrder = 7; aura.visible = false; bodyRoot.add(aura);

// ---------- sistema nervoso ----------
const nervous = new THREE.Group(); bodyRoot.add(nervous);
const grp = { snc: new THREE.Group(), snp: new THREE.Group(), sna: new THREE.Group(), org: new THREE.Group() };
Object.values(grp).forEach((g) => nervous.add(g));

const mkMat = (hex, opts = {}) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45, metalness: 0.0, emissive: new THREE.Color(hex), emissiveIntensity: 0.12, ...opts });
function addPick(mesh, info, extra = {}) { mesh.userData = { info, ...extra }; pickables.push(mesh); return mesh; }
function tube(pts, r, segScale = 0.004, closed = false) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'centripetal');
  const segs = Math.max(8, Math.ceil(curve.getLength() / segScale));
  return { curve, geo: new THREE.TubeGeometry(curve, segs, r, 8, false) };
}
function proxyFor(curve, r, parent, info, extra) {
  const g = new THREE.TubeGeometry(curve, Math.max(6, Math.ceil(curve.getLength() / 0.01)), r, 5, false);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ visible: false }));
  parent.add(m); addPick(m, info, extra); return m;
}

// Encéfalo (malhas reais)
const real = (g, mat, parent, info, extra) => { const m = new THREE.Mesh(GEO[g], mat); parent.add(m); if (info) addPick(m, info, extra); return m; };
const brainMat = new THREE.MeshPhysicalMaterial({ color: '#E8B9AF', roughness: 0.55, sheen: 0.3, sheenColor: new THREE.Color('#ffd9d0'), transparent: true, opacity: 0.62, depthWrite: false, emissive: new THREE.Color('#E8B9AF'), emissiveIntensity: 0.08 });
const brain = real('cerebrum', brainMat, grp.snc, INFO.encefalo); brain.renderOrder = 4;
real('cerebellum', mkMat('#D9A196', { roughness: 0.6 }), grp.snc, INFO.cerebelo);
real('brainstem', mkMat('#E2B9A4', { roughness: 0.5 }), grp.snc, INFO.tronco);
real('thalamus', mkMat('#9A85E8', { emissiveIntensity: 0.25 }), grp.snc, INFO.talamo);
real('hypothalamus', mkMat('#7C5CE0', { emissiveIntensity: 0.3 }), grp.snc, INFO.hipotalamo);
real('optic', mkMat('#E8C27A', { emissiveIntensity: 0.18 }), grp.snc, INFO.optico);
// núcleos do SNC
const nuclei = {};
const nucleusDefs = [['hypothalamus', INFO.hipotalamo, '#7C5CE0'], ['preoptic', INFO.hipotalamo, '#7C5CE0'], ['thalamusL', INFO.talamo, '#9A85E8'], ['thalamusR', INFO.talamo, '#9A85E8'], ['pretectal', INFO.pretectal, '#1F9D63'], ['medulla', INFO.bulbo, '#7C5CE0'], ['cortexL', INFO.encefalo, '#7C5CE0'], ['cortexR', INFO.encefalo, '#7C5CE0']];
for (const [k, info, col] of nucleusDefs) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 16, 12), mkMat(col, { emissiveIntensity: 0.4 }));
  m.position.set(...CNS[k]); m.renderOrder = 3; grp.snc.add(addPick(m, info)); nuclei[k] = m;
}
// Medula
{
  const t = tube(CORD, 0.0052); const m = new THREE.Mesh(t.geo, mkMat(COLORS.cord)); grp.snc.add(addPick(m, INFO.medula));
  proxyFor(t.curve, 0.012, grp.snc, INFO.medula);
  for (const dx of [-0.004, 0, 0.004]) {
    const c = tube(CAUDA.map(([x, y, z], i) => [x + dx * (i / (CAUDA.length - 1)), y, z]), 0.002);
    const mm = new THREE.Mesh(c.geo, mkMat(COLORS.cord)); grp.snc.add(addPick(mm, INFO.cauda));
  }
}

// Nervos periféricos e autônomos
const nerveCurves = {};
const nerveMeshes = {};
const R = { plexoBraquial: 0.0036, mediano: 0.0023, ulnar: 0.0021, radial: 0.0022, musculocutaneo: 0.0016, femoral: 0.003, safeno: 0.0015, isquiatico: 0.0042, tibial: 0.0026, fibular: 0.0021, intercostal: 0.0013, optico: 0.0022, tratoOptico: 0.0016, oculomotor: 0.0012, vago: 0.0017, cadeiaSimpatica: 0.0017, cardiacoSimp: 0.0012, esplancnico: 0.0012 };
for (const d of nerveDefs()) {
  const r = d.thin ? 0.0011 : (R[d.base] ?? 0.002);
  const t = tube(d.pts, r);
  nerveCurves[d.id] = t.curve;
  const info = INFO[d.base];
  const cat = info?.tipo || 'snp';
  const color = cat === 'simp' ? COLORS.symp : cat === 'para' ? COLORS.parasym : cat === 'snc' ? '#E8C27A' : COLORS.nerve;
  const m = new THREE.Mesh(t.geo, mkMat(color, { emissiveIntensity: 0.18 }));
  const parent = cat === 'simp' || cat === 'para' ? grp.sna : cat === 'snc' ? grp.snc : grp.snp;
  parent.add(m);
  const lado = d.side === 'L' ? 'esquerdo' : 'direito';
  const nm = info ? { ...info, nome: info.nome + (d.base === 'intercostal' ? ` T${d.level}` : '') + ` (${lado})` } : null;
  if (nm) { addPick(m, nm, { visual: m }); proxyFor(t.curve, Math.max(r * 2.6, 0.007), parent, nm, { visual: m }); }
  nerveMeshes[d.id] = m;
}
// fibras simpáticas oculares: gânglio cervical superior → plexo carotídeo → órbita → músculo dilatador
for (const side of ['L', 'R']) {
  const g0 = GANGLIA[side][0]; const e = side === 'L' ? EYES.L : EYES.R; const sx = side === 'L' ? 1 : -1;
  const pts = [g0, [g0[0] - 0.004 * sx, g0[1] + 0.04, g0[2] + 0.012], [e[0] - 0.012 * sx, e[1] - 0.025, e[2] - 0.045], [e[0] - 0.004 * sx, e[1] - 0.006, e[2] - 0.022], [e[0], e[1], e[2] - 0.01]];
  const t = tube(pts, 0.0011); nerveCurves['simpOcular' + side] = t.curve;
  const m = new THREE.Mesh(t.geo, mkMat(COLORS.symp, { emissiveIntensity: 0.2 })); grp.sna.add(m);
  const info = { nome: 'Fibras simpáticas oculares (' + (side === 'L' ? 'esquerda' : 'direita') + ')', tipo: 'simp', f: 'Do gânglio cervical superior, acompanham a artéria carótida até a órbita e inervam o músculo dilatador da pupila (midríase).' };
  addPick(m, info, { visual: m }); proxyFor(t.curve, 0.006, grp.sna, info, { visual: m });
}
// gânglios simpáticos (sobre os corpos vertebrais reais)
const GLAB = ['Gânglio cervical superior', 'Gânglio cervical médio', 'Gânglio estrelado (cervicotorácico)'];
for (const side of ['L', 'R']) {
  GANGLIA[side].forEach((p, i) => {
    const big = i < 3;
    const g = new THREE.Mesh(new THREE.SphereGeometry(big ? 0.0046 : 0.0032, 12, 10), mkMat(COLORS.symp, { emissiveIntensity: 0.25 }));
    g.position.set(...p); if (big) g.scale.set(1, 1.6, 1);
    grp.sna.add(addPick(g, { ...INFO.ganglio, nome: (GLAB[i] || 'Gânglio simpático paravertebral') + (side === 'L' ? ' (esquerdo)' : ' (direito)') }));
  });
}
// gânglios ciliares
for (const s of [1, -1]) {
  const g = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 10, 8), mkMat(COLORS.parasym, { emissiveIntensity: 0.3 }));
  { const e = s > 0 ? EYES.L : EYES.R; g.position.set(e[0] - 0.006 * s, e[1] - 0.002, e[2] - 0.03); } grp.sna.add(addPick(g, { nome: 'Gânglio ciliar', tipo: 'para', f: 'Sinapse das fibras parassimpáticas do III nervo; os neurônios pós-ganglionares inervam o esfíncter da pupila.' }));
}

// ---------- órgãos-alvo (malhas reais) ----------
const omat = (col, o = {}) => new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5, emissive: new THREE.Color(col).multiplyScalar(0.25), emissiveIntensity: 0.4, ...o });
const heart = new THREE.Group();
{
  const g = GEO.heart.clone(); const c = new THREE.Vector3(...HEART_CENTER); g.translate(-c.x, -c.y, -c.z);
  const m = new THREE.Mesh(g, omat('#B8322F', { clearcoat: 0.5 })); heart.add(m); heart.position.copy(c);
  grp.org.add(heart); addPick(m, INFO.coracao); heart.userData.mesh = m;
  real('aorta', omat('#C24A3D'), grp.org, { nome: 'Aorta', tipo: 'orgao', f: 'Principal artéria do corpo; barorreceptores do arco aórtico informam o bulbo sobre a pressão arterial.' });
}
const lungs = real('lungs', omat('#E7A9A6', { transparent: true, opacity: 0.28, depthWrite: false, roughness: 0.6 }), grp.org, { nome: 'Pulmões', tipo: 'orgao', f: 'Simpático dilata os brônquios; parassimpático (vago) os contrai. No calor, a frequência respiratória aumenta.' });
lungs.renderOrder = 3;
const organRefs = { rins: [], gi: [] };
for (const [g, nome, col] of [['kidneyL', 'Rim esquerdo', '#9C4A3E'], ['kidneyR', 'Rim direito', '#9C4A3E']]) organRefs.rins.push(real(g, omat(col), grp.org, { ...INFO.rim, nome }));
const adrenals = [real('adrenalL', omat('#E0A33C'), grp.org, { ...INFO.adrenal, nome: 'Glândula adrenal esquerda' }), real('adrenalR', omat('#E0A33C'), grp.org, { ...INFO.adrenal, nome: 'Glândula adrenal direita' })];
for (const [g, nome, col, f] of [
  ['liver', 'Fígado', '#8E3B30', 'Recebe sangue do território esplâncnico; no calor extremo a hipoperfusão e a hipertermia causam lesão hepática.'],
  ['stomach', 'Estômago', '#D98E7E', 'Trato digestório: o simpático reduz sua perfusão quando o sangue é desviado para a pele; o vago estimula a digestão.'],
  ['smallint', 'Intestino delgado', '#E2A090', 'A vasoconstrição esplâncnica reduz sua perfusão no estresse térmico; na hipertermia grave a isquemia aumenta a permeabilidade.'],
  ['largeint', 'Intestino grosso', '#C98B78', 'Trato digestório inferior; inervação parassimpática vagal e sacral, simpática pelos esplâncnicos.'],
  ['pancreas', 'Pâncreas', '#E6B989', 'Órgão digestório e endócrino; o simpático reduz a secreção de insulina no estresse.'],
]) organRefs.gi.push(real(g, omat(col), grp.org, { nome, tipo: 'orgao', f }));
real('spleen', omat('#7E3A4A'), grp.org, { nome: 'Baço', tipo: 'orgao', f: 'Recebe inervação simpática; contrai-se no estresse liberando hemácias na circulação.' });
real('bladder', omat('#D8B07A'), grp.org, { nome: 'Bexiga urinária', tipo: 'orgao', f: 'Parassimpático (S2–S4) contrai a bexiga; simpático favorece o armazenamento de urina.' });
real('esophagus', omat('#D4917F'), grp.org, { nome: 'Esôfago', tipo: 'orgao', f: 'O nervo vago acompanha o esôfago até o abdome.' });
real('trachea', omat('#E3C9B8'), grp.org, { nome: 'Traqueia', tipo: 'orgao', f: 'Via aérea; os nervos vagos descem lateralmente a ela no pescoço.' });
// esqueleto (camada opcional)
const bones = new THREE.Group(); bones.visible = false; bodyRoot.add(bones);
const boneMat = new THREE.MeshStandardMaterial({ color: '#EFE6D6', roughness: 0.62 });
for (const [g, nome] of [['osso_cranio', 'Crânio'], ['osso_coluna', 'Coluna vertebral'], ['osso_torax', 'Costelas e esterno'], ['osso_cintura', 'Clavículas, escápulas e pelve'], ['osso_msup', 'Ossos dos membros superiores'], ['osso_minf', 'Ossos dos membros inferiores']]) {
  const m = new THREE.Mesh(GEO[g], boneMat); bones.add(m); addPick(m, { nome, tipo: 'osso', f: 'Esqueleto: referência para o trajeto dos nervos, que acompanham ossos e articulações.' });
}
// olhos: globo ocular real + íris/pupila animadas
const eyeballs = new THREE.Mesh(GEO.eye, new THREE.MeshPhysicalMaterial({ color: '#F4F1EC', roughness: 0.2, clearcoat: 1 })); bodyRoot.add(eyeballs);
addPick(eyeballs, { ...INFO.olho, nome: 'Globos oculares' }, { always: true });
const pupils = []; const eyeDecals = [];
for (const s of [1, -1]) {
  const e = s > 0 ? EYES.L : EYES.R; const r = s > 0 ? EYES.rL : EYES.rR;
  const d = new THREE.Group();
  const iris = new THREE.Mesh(new THREE.CircleGeometry(r * 0.46, 40), new THREE.MeshStandardMaterial({ color: '#5B3A24', roughness: 0.5 }));
  d.add(iris);
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: '#0b0b0b' }));
  pupil.position.z = 0.00008; pupil.scale.setScalar(0.0027); d.add(pupil); pupils.push(pupil);
  // posição na superfície (raio a partir da frente) — pele ou globo ocular
  const rc = new THREE.Raycaster(new THREE.Vector3(e[0], e[1], e[2] + 0.2), new THREE.Vector3(0, 0, -1));
  const hs = rc.intersectObject(skin)[0]; const he = rc.intersectObject(eyeballs)[0];
  d.userData.zSkin = hs ? hs.point.z + 0.0004 : e[2] + r; d.userData.zEye = he ? he.point.z + 0.0003 : e[2] + r;
  d.position.set(e[0], e[1], d.userData.zSkin); bodyRoot.add(d); eyeDecals.push(d);
}
// ======================= REGIÕES DA PELE =======================
function regionAt(p) {
  const x = p.x, y = p.y, ax = Math.abs(x); const lado = x > 0 ? 'esquerdo' : 'direito'; const ladoA = x > 0 ? 'esquerda' : 'direita';
  if (y > REF.chin) return { nome: 'Cabeça', f: 'Pele da face e couro cabeludo — inervação sensitiva pelo nervo trigêmeo (V) e ramos cervicais (C2–C3).' };
  if (y > REF.shoulder - 0.01 && ax < 0.09) return { nome: 'Pescoço', f: 'Dermátomos C2–C4 (plexo cervical). Contém o tronco simpático cervical e o nervo vago.' };
  if (ax > REF.armX - 0.012 && y > REF.wrist - 0.22 && y < REF.shoulder + 0.03) {
    if (y > REF.elbow) return { nome: 'Braço ' + lado, f: 'Dermátomos C5 e T1–T2; nervos musculocutâneo, radial e ulnar percorrem o braço.' };
    if (y > REF.wrist) return { nome: 'Antebraço ' + lado, f: 'Dermátomos C6–C8; nervos mediano, ulnar e radial.' };
    return { nome: 'Mão ' + ladoA, f: 'Alta densidade de receptores táteis, térmicos e nociceptores. Inervação: mediano (palma lateral), ulnar (4º–5º dedos) e radial (dorso) — C6–C8.' };
  }
  if (y < REF.hip - 0.02) {
    if (y > REF.knee + 0.05) return { nome: 'Coxa ' + ladoA, f: 'Dermátomos L1–L3; nervo femoral (anterior) e isquiático (posterior).' };
    if (y > REF.ankle) return { nome: 'Perna ' + ladoA, f: 'Dermátomos L4–L5; nervos safeno, fibular e tibial.' };
    return { nome: 'Pé ' + lado, f: 'Dermátomos L5–S1; planta inervada pelo nervo tibial, dorso pelo fibular.' };
  }
  if (y > REF.chest) return { nome: 'Tórax', f: 'Dermátomos T2–T6 (nervos intercostais). Internamente: coração e cadeia simpática torácica.' };
  if (y > REF.hip + 0.08) return { nome: 'Abdome', f: 'Dermátomos T7–L1. Internamente: nervos esplâncnicos, adrenais e rins.' };
  return { nome: 'Pelve', f: 'Dermátomos L1 e sacrais; origem dos nervos femoral e isquiático.' };
}

// ======================= ROTAS / PULSOS =======================
function routeCurve(route) {
  const pts = [];
  const push = (v) => { if (pts.length && pts[pts.length - 1].distanceTo(v) < 0.0025) return; pts.push(v.clone()); };
  for (const r of route) {
    if (r[0] === 'n') {
      const c = nerveCurves[r[1]]; const n = Math.max(4, Math.ceil(c.getLength() * Math.abs(r[3] - r[2]) / 0.006));
      for (let i = 0; i <= n; i++) push(c.getPointAt(r[2] + (r[3] - r[2]) * i / n));
    } else if (r[0] === 'cord') {
      const [, a, b] = r; const n = Math.max(2, Math.ceil(Math.abs(b - a) / 0.008));
      for (let i = 0; i <= n; i++) push(new THREE.Vector3(...cordAt(a + (b - a) * i / n)));
    } else if (r[0] === 'c') push(new THREE.Vector3(...CNS[r[1]]));
    else if (r[0] === 'p') push(new THREE.Vector3(...r[1]));
  }
  if (pts.length < 2) pts.push(pts[0].clone().add(new THREE.Vector3(0, 0.001, 0)));
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal');
}
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
})();
const overlay = new THREE.Group(); bodyRoot.add(overlay);
const flows = [];
function spawnFlow(route, kind, dur, opts = {}) {
  const curve = routeCurve(route);
  const color = new THREE.Color(COLORS[kind]);
  const f = { curve, kind, dur, age: 0, hold: opts.hold ?? 1.6, fade: 1.4, sprites: [], tube: null, ambient: !!opts.ambient };
  if (!f.ambient) {
    const segs = Math.max(10, Math.ceil(curve.getLength() / 0.003));
    const geo = new THREE.TubeGeometry(curve, segs, opts.r ?? 0.0042, 6, false);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false });
    f.tube = new THREE.Mesh(geo, mat); f.tube.renderOrder = 20; f.tube.geometry.setDrawRange(0, 0); f.segIdx = 6 * 6; f.segs = segs;
    overlay.add(f.tube);
  }
  const n = f.ambient ? 2 : 4;
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthTest: false, depthWrite: false }));
    const sc = (f.ambient ? 0.02 : opts.small ? 0.016 : 0.036) * (1 - i * 0.18);
    s.scale.set(sc, sc, sc); s.renderOrder = 21; s.visible = false; overlay.add(s); f.sprites.push(s);
  }
  flows.push(f); return f;
}
function updateFlows(dt) {
  for (let k = flows.length - 1; k >= 0; k--) {
    const f = flows[k]; f.age += dt;
    const p = f.age / f.dur;
    f.sprites.forEach((s, i) => {
      const q = p - i * 0.045;
      if (q >= 0 && q <= 1) { s.visible = true; s.position.copy(f.curve.getPointAt(q)); s.material.opacity = 1 - i * 0.15; } else s.visible = false;
    });
    if (f.tube) {
      const reveal = Math.min(1, Math.max(0, p));
      f.tube.geometry.setDrawRange(0, Math.floor(f.segs * reveal) * f.segIdx);
      const tEnd = f.dur + f.hold;
      f.tube.material.opacity = f.age < tEnd ? 0.8 : Math.max(0, 0.8 * (1 - (f.age - tEnd) / f.fade));
    }
    const life = f.ambient ? f.dur * 1.25 : f.dur + f.hold + f.fade;
    if (f.age > life) {
      f.sprites.forEach((s) => { overlay.remove(s); s.material.dispose(); });
      if (f.tube) { overlay.remove(f.tube); f.tube.geometry.dispose(); f.tube.material.dispose(); }
      flows.splice(k, 1);
    }
  }
}
function clearFlows() { while (flows.length) { const f = flows.pop(); f.sprites.forEach((s) => overlay.remove(s)); if (f.tube) overlay.remove(f.tube); } }

// marcador do local do estímulo
const stimMarker = (() => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff3b3b', transparent: true, depthTest: false }));
  s.renderOrder = 22; s.visible = false; overlay.add(s);
  const ringGeo = new THREE.RingGeometry(0.85, 1, 48);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, depthTest: false, side: THREE.DoubleSide }));
  ring.renderOrder = 22; ring.visible = false; overlay.add(ring);
  return { s, ring };
})();
const STIM_COLOR = { choque: '#F2C200', frio: '#38A3E8', corte: '#D7263D', luz: '#F5B700', calor: '#F0642A', comida: '#2E9E5B' };

// ======================= CÂMERA =======================
let camAnim = null;
function flyTo(target, pos, dur = 0.8) {
  camAnim = { t: 0, dur, fromT: controls.target.clone(), toT: target.clone(), fromP: camera.position.clone(), toP: pos.clone() };
}
function viewDir(dir) {
  const t = controls.target.clone(); const d = camera.position.distanceTo(t);
  const v = { front: [0, 0.08, 1], back: [0, 0.08, -1], left: [1, 0.08, 0], right: [-1, 0.08, 0] }[dir];
  flyTo(t, t.clone().add(new THREE.Vector3(...v).normalize().multiplyScalar(d)));
}
function fitDist() { const a = camera.aspect; const h = 1.9; const w = 0.8; const dv = (h / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); const dh = (w / 2) / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * a); return Math.max(dv, dh) * 1.04; }
function resetView() { const d = fitDist(); flyTo(HOME.target, new THREE.Vector3(0, HOME.target.y + 0.06, d)); }
const REGIONS = {
  corpo: null,
  cabeca: { t: [0, 1.64, 0], d: 0.85, dir: [0.32, 0.08, 1] },
  torax: { t: [0, 1.29, 0], d: 1.0, dir: [0.25, 0.1, 1] },
  abdome: { t: [0, 1.08, 0], d: 1.0, dir: [0.3, 0.1, 1] },
  superiores: { t: [0, 1.08, 0], d: 1.45, dir: [0, 0.05, 1] },
  inferiores: { t: [0, 0.48, 0], d: 1.75, dir: [0.15, 0.1, 1] },
  coluna: { t: [0, 1.25, -0.05], d: 1.2, dir: [0.6, 0.1, -1] },
};
function focusRegion(k) {
  const r = REGIONS[k]; if (!r) return resetView();
  const t = new THREE.Vector3(...r.t); flyTo(t, t.clone().add(new THREE.Vector3(...r.dir).normalize().multiplyScalar(r.d)));
}

// ======================= INTERAÇÃO / PICKING =======================
const ray = new THREE.Raycaster(); const mouse = new THREE.Vector2();
const tip = $('#tooltip');
let hovered = null, selected = null;
const state = { skinOn: true, skinOpacity: 1, nervesOn: true };
function effectiveVisible(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function pick(ev) {
  const r = renderer.domElement.getBoundingClientRect();
  mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const skinOpaque = state.skinOn && state.skinOpacity > 0.55;
  const list = pickables.filter((m) => m.userData.always || (!skinOpaque && (isIn(m, nervous) || isIn(m, bones)) && effectiveVisibleGroup(m)));
  if (skinOpaque) list.push(skin);
  const hits = ray.intersectObjects(list, false);
  return hits[0] || null;
}
function isIn(o, root) { while (o) { if (o === root) return true; o = o.parent; } return false; }
function effectiveVisibleGroup(m) { let o = m.parent; while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function setHighlight(obj, on) {
  if (!obj) return; const vis = obj.userData.visual || obj;
  const mat = vis.material; if (!mat || !('emissiveIntensity' in mat)) return;
  if (on) { if (vis.userData._ei === undefined) vis.userData._ei = mat.emissiveIntensity; mat.emissiveIntensity = 0.95; }
  else if (vis.userData._ei !== undefined) { mat.emissiveIntensity = vis.userData._ei; delete vis.userData._ei; }
}
function infoOf(hit) { if (!hit) return null; if (hit.object === skin) return { ...regionAt(hit.point), tipo: 'pele' }; return hit.object.userData.info; }
const TIPO_LABEL = { snc: 'Sistema nervoso central', snp: 'Sistema nervoso periférico', simp: 'SNA — simpático', para: 'SNA — parassimpático', orgao: 'Órgão-alvo', pele: 'Região corporal', osso: 'Esqueleto' };
renderer.domElement.addEventListener('pointermove', (ev) => {
  if (ev.buttons || cuts.drawing) { tip.style.opacity = 0; return; }
  if (cuts.mode && cuts.active) { tip.style.opacity = 0; renderer.domElement.style.cursor = SCALPEL_CURSOR; return; }
  if (shock.mode && shock.active && !shock.dead) { tip.style.opacity = 0; renderer.domElement.style.cursor = TASER_CURSOR; return; }
  const h = pick(ev); const obj = h?.object && h.object !== skin ? h.object : null;
  if (hovered !== obj) { if (hovered && hovered !== selected) setHighlight(hovered, false); hovered = obj; if (obj) setHighlight(obj, true); }
  const info = infoOf(h);
  if (info) {
    tip.innerHTML = `<b>${info.nome}</b><span class="tt-type t-${info.tipo}">${TIPO_LABEL[info.tipo] || ''}</span>`;
    const r = viewport.getBoundingClientRect();
    tip.style.left = Math.min(ev.clientX - r.left + 14, r.width - 230) + 'px'; tip.style.top = (ev.clientY - r.top + 14) + 'px'; tip.style.opacity = 1;
    renderer.domElement.style.cursor = 'pointer';
  } else { tip.style.opacity = 0; renderer.domElement.style.cursor = 'grab'; }
});
renderer.domElement.addEventListener('pointerleave', () => { tip.style.opacity = 0; });
let downAt = null;
renderer.domElement.addEventListener('pointerdown', (ev) => { downAt = [ev.clientX, ev.clientY]; });
renderer.domElement.addEventListener('pointerup', (ev) => {
  if (cuts.mode && cuts.active) return;
  if (shock.mode && shock.active) return;
  if (!downAt || Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]) > 4) return;
  const h = pick(ev); const info = infoOf(h);
  if (selected) setHighlight(selected, false);
  selected = h && h.object !== skin ? h.object : null;
  if (selected) setHighlight(selected, true);
  showSelected(info);
});
function showSelected(info) {
  const box = $('#selInfo');
  if (!info) { box.innerHTML = '<div class="sel-empty">Passe o mouse ou clique em uma estrutura do modelo para identificá-la.</div>'; return; }
  box.innerHTML = `<div class="sel-type t-${info.tipo}">${TIPO_LABEL[info.tipo] || ''}</div><div class="sel-name">${info.nome}</div><div class="sel-desc">${info.f}</div>`;
}

// ======================= CONTROLES DO PAINEL ESQUERDO =======================
function applySkin() {
  const onSkin = state.skinOn && state.skinOpacity > 0.6; eyeDecals.forEach((d) => { d.position.z = onSkin ? d.userData.zSkin : d.userData.zEye; });
  if (!state.skinOn) { skin.material = ghostMat; skin.visible = true; }
  else { skin.material = skinMat; skinMat.opacity = state.skinOpacity; skinMat.depthWrite = state.skinOpacity > 0.97; skinMat.transparent = state.skinOpacity < 0.999; skinMat.needsUpdate = true; }
  $('#opRow').classList.toggle('disabled', !state.skinOn);
}
$('#tgSkin').addEventListener('change', (e) => { state.skinOn = e.target.checked; applySkin(); });
$('#skinOp').addEventListener('input', (e) => { state.skinOpacity = e.target.value / 100; $('#skinOpVal').textContent = e.target.value + '%'; applySkin(); });
$('#tgNerves').addEventListener('change', (e) => { nervous.visible = e.target.checked; document.querySelectorAll('.sub-toggle input').forEach((i) => (i.disabled = !e.target.checked)); $('#subToggles').classList.toggle('disabled', !e.target.checked); });
for (const k of ['snc', 'snp', 'sna', 'org']) $('#tg_' + k).addEventListener('change', (e) => { grp[k].visible = e.target.checked; });
$('#tg_osso').addEventListener('change', (e) => { bones.visible = e.target.checked; });
document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => viewDir(b.dataset.view)));
document.querySelectorAll('[data-region]').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('[data-region]').forEach((x) => x.classList.toggle('active', x === b)); focusRegion(b.dataset.region);
}));
$('#btnReset').addEventListener('click', () => { document.querySelectorAll('[data-region]').forEach((x) => x.classList.toggle('active', x.dataset.region === 'corpo')); resetView(); });
$('#btnZoomIn').addEventListener('click', () => zoomBy(0.75));
$('#btnZoomOut').addEventListener('click', () => zoomBy(1.33));
function zoomBy(f) { const t = controls.target; const d = camera.position.clone().sub(t); const nd = THREE.MathUtils.clamp(d.length() * f, controls.minDistance, controls.maxDistance); flyTo(t, t.clone().add(d.setLength(nd)), 0.4); }
$('#btnRevealNerves').addEventListener('click', () => { $('#tgSkin').checked = false; state.skinOn = false; applySkin(); $('#tgNerves').checked = true; nervous.visible = true; });

// ======================= SIMULAÇÃO =======================
let SIM_TOTAL = 40, STIM_AT = 1.5;
const sim = { id: null, sc: null, t: 0, running: false, paused: false, fired: new Set(), data: [], lastRec: -1, phase: -1, done: false };
const vals = { ...BASELINE, hrShow: BASELINE.hr, rhythm: 'sinus' };
const hrHist = [];
function interpKeys(keys, ts) {
  if (ts <= keys[0][0]) return keys[0].slice(1);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (ts <= b[0]) { const u = (ts - a[0]) / (b[0] - a[0]); const e = u * u * (3 - 2 * u); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * e); }
  }
  return keys[keys.length - 1].slice(1);
}
const VAR = {
  calor: { data: HEAT, keys: HEAT_TEMPS, label: (k) => `${k}&nbsp;°C`, cls: (k) => 't' + k, icon: 'thermo', status: 'Aguardando temperatura', chart: 'Selecione a temperatura ambiente...', title: 'Calor — escolha a temperatura',
    lead: 'Selecione a <b>temperatura ambiente</b> ao lado do modelo (25, 40, 60 ou 100 °C).', steps: ['Aumento da temperatura ambiental', 'Termorreceptores da pele e tecidos profundos → SNC', 'Hipotálamo ajusta a resposta', 'Ativação das vias simpáticas', 'Sudorese e vasodilatação cutânea', 'Adaptação do coração e da circulação'] },
  frio: { data: COLD, keys: COLD_TEMPS, label: (k) => `${k < 0 ? '−' + -k : k}&nbsp;°C`, cls: (k) => 'c' + (k < 0 ? 'm' + -k : k), icon: 'thermo', status: 'Aguardando temperatura', chart: 'Selecione a temperatura ambiente...', title: 'Frio — escolha a temperatura',
    lead: 'Selecione a <b>temperatura ambiente</b> ao lado do modelo (25, 0, −5, −15 ou −60 °C).', steps: ['Queda da temperatura ambiental', 'Termorreceptores da pele e tecidos profundos → SNC', 'Hipotálamo: conservar e produzir calor', 'Vias simpáticas e sistema nervoso somático', 'Vasoconstrição cutânea e tremor (termogênese)', 'Coração e circulação: centralização do fluxo'] },
  luz: { data: LIGHT, keys: LIGHT_LEVELS, label: (k) => 'Luz ' + k, cls: (k) => 'l-' + k, icon: 'sun', status: 'Aguardando intensidade de luz', chart: 'Selecione a intensidade da luz...', title: 'Luz — escolha a intensidade',
    lead: 'O ambiente está escuro. Selecione a <b>intensidade da luz</b> ao lado do modelo (baixa, moderada ou alta).', steps: ['Luz chega à retina', 'Nervo óptico → quiasma → trato óptico', 'Área pré-tectal / hipotálamo', 'Via parassimpática (miose) ou simpática (midríase)', 'Ajuste do diâmetro da pupila', 'Possível efeito sobre a frequência cardíaca'] },
};
const ICONS = {
  thermo: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 14.8V4a2 2 0 1 0-4 0v10.8a4 4 0 1 0 4 0z"/><path d="M12 9v8"/></svg>',
  sun: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/></svg>',
};
function buildVarButtons(id) {
  const v = VAR[id]; const box = $('#tempBtns'); if (box.dataset.for === id) return; box.dataset.for = id; box.innerHTML = '';
  for (const k of v.keys) {
    const b = document.createElement('button'); b.className = 'temp-btn ' + v.cls(k); b.dataset.temp = k;
    b.innerHTML = `${ICONS[v.icon]}<span class="tb-txt"><b>${v.label(k)}</b><small>${v.data[k].curto}</small></span><span class="tb-go">▶</span>`;
    b.title = 'Clique para aplicar: ' + v.data[k].nome; b.addEventListener('click', () => startScenario(id, k)); box.appendChild(b);
  }
}
function awaitVariant(id) {
  const v = VAR[id]; buildVarButtons(id); clearCuts(); setCutMode(false); resetShock(); setShockMode(false); resetFood(); setFoodMode(false);
  clearStepLabels();
  sim.id = id; sim.sc = null; sim.temp = null; sim.running = false; sim.paused = false; sim.done = false; sim.data = []; sim.t = 0; sim.phase = -1; sim.livePhase = -1; sim.viewPhase = null;
  clearFlows(); stimMarker.s.visible = stimMarker.ring.visible = false; Object.assign(vals, BASELINE); vals.hrShow = BASELINE.hr; skinMat.color.copy(skinBase);
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.id === id));
  document.querySelectorAll('.temp-btn').forEach((b) => b.classList.remove('active'));
  $('#tempSel').classList.add('show', 'pulse'); $('#sysCard').classList.remove('show'); $('#eyeCard').classList.remove('show');
  $('#chartWaiting').style.display = ''; $('#chartWaiting span').textContent = v.chart;
  $('#simStatus').textContent = v.status; $('#simStatus').className = 'sim-status base';
  $('#btnPause').disabled = true; $('#btnReplay').disabled = true;
  $('#descTitle').textContent = v.title;
  $('#descBody').innerHTML = `<p class="d-lead">${v.lead}</p><ol class="phases">${v.steps.map((t, i) => `<li><span class="dot"></span><span class="ph-t">${i + 1}</span><span class="ph-n">${t}</span></li>`).join('')}</ol>`;
  if (id === 'luz') { focusRegion('cabeca'); document.querySelectorAll('[data-region]').forEach((x) => x.classList.toggle('active', x.dataset.region === 'cabeca')); }
  try { history.replaceState(null, '', '#' + id); } catch (e) { /* ignore */ }
}
function startScenario(id, temp) {
  if (VAR[id] && temp == null) return awaitVariant(id);
  const isVar = !!VAR[id]; const isHeat = id === 'calor';
  if (isVar) buildVarButtons(id);
  $('#tempSel').classList.toggle('show', isVar); $('#tempSel').classList.remove('pulse');
  $('#sysCard').classList.toggle('show', isHeat || id === 'frio'); $('#sysCard').dataset.fam = id; $('#eyeCard').classList.toggle('show', id === 'luz');
  document.querySelectorAll('.temp-btn').forEach((b) => b.classList.toggle('active', isVar && b.dataset.temp === String(temp)));
  $('#chartWaiting span').textContent = 'Aguardando estímulo...';
  sim.temp = isVar ? temp : null;
  sim.id = id; sim.sc = isVar ? VAR[id].data[temp] : id === 'corte' ? makeCutScenario() : id === 'choque' ? makeShockScenario() : id === 'comida' ? makeFoodScenario() : SCENARIOS[id];
  sim.order = sim.sc.steps.map((_, k) => k).sort((a, b) => sim.sc.steps[a].at - sim.sc.steps[b].at); SIM_TOTAL = sim.sc.total || 52; STIM_AT = sim.sc.stimAt ?? 1.5; sim.t = 0; sim.running = true; sim.paused = false; sim.done = false;
  sim.fired = new Set(); sim.data = []; sim.ack = true; sim.waiting = false; sim.lastRec = -1; sim.phase = -1; sim.livePhase = -1; sim.viewPhase = null; sim.phaseAt = 0;
  clearFlows(); clearStepLabels(); clearCuts(); stimMarker.s.visible = stimMarker.ring.visible = false;
  setCutMode(id === 'corte'); resetShock(); setShockMode(id === 'choque'); resetFood(); setFoodMode(id === 'comida');
  Object.assign(vals, BASELINE); if (id === 'choque') vals.hr = vals.hrShow = SHOCK_HR0; vals.hrShow = BASELINE.hr; skinMat.color.copy(skinBase); updatePanels.prev = null;
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.id === id));
  $('#btnPause').disabled = false; $('#btnReplay').disabled = false; $('#btnPause').innerHTML = ICON_PAUSE + 'Pausar';
  $('#chartWaiting').style.display = 'none';
  $('#simStatus').textContent = sim.sc.cut ? 'Arraste o bisturi sobre a pele' : sim.sc.food ? 'Arraste a comida até a boca' : sim.sc.shock ? 'Mire o taser e clique no corpo' : 'Registrando linha de base…'; $('#simStatus').className = 'sim-status base';
  if (id === 'choque') resetView();
  else if (sim.sc.focus === 'head' || id === 'luz') { focusRegion('cabeca'); document.querySelectorAll('[data-region]').forEach((x) => x.classList.toggle('active', x.dataset.region === 'cabeca')); } else if (camera.position.distanceTo(controls.target) < 1.3) resetView();
  renderDescription();
  try { history.replaceState(null, '', '#' + id + (temp ? '-' + temp : '')); } catch (e) { /* ignore */ }
}
function stepSim(dt) {
  if (!sim.running || sim.paused || sim.waiting) return;
  sim.t += dt;
  const ts = sim.t - STIM_AT; const sc = sim.sc;
  // disparo de rotas
  if (ts >= 0) {
    if (!sim.fired.has('stim')) {
      sim.fired.add('stim');
      let o = null;
      if (sc.originAt) o = sc.originAt[0] === 'eyes' ? new THREE.Vector3((EYES.L[0] + EYES.R[0]) / 2, EYES.L[1], eyeDecals[0].position.z + 0.02) : nerveCurves[sc.originAt[0]].getPointAt(sc.originAt[1]);
      if (o) { const col = new THREE.Color(STIM_COLOR[sim.id]);
      stimMarker.s.position.copy(o); stimMarker.s.material.color = col; stimMarker.s.visible = true;
      stimMarker.ring.position.copy(o); stimMarker.ring.material.color = col; stimMarker.ring.visible = true;
      }
      if (!sc.interactive) { $('#simStatus').textContent = 'Simulação em andamento'; $('#simStatus').className = 'sim-status live'; }
    }
    for (const i of sim.order) {
      const s = sc.steps[i];
      if (sim.fired.has(i) || ts < s.at) continue;
      sim.fired.add(i); spawnFlow(s.route, s.kind, s.dur, sim.id === 'luz' ? { r: 0.0017, small: true } : {});

    }
  }
  if (sim.t >= SIM_TOTAL) { sim.running = false; sim.done = true; $('#simStatus').textContent = 'Simulação concluída'; $('#simStatus').className = 'sim-status done'; $('#btnPause').disabled = true; }
}
// caixa "via ativa": cada etapa fica 10 s na tela (fila própria); a simulação segue no seu ritmo
const STEP_SECS = 10;
let stepLog = [], stepView = -1, stepAge = 0; const stepQ = [];
function clearStepLabels() { stepQ.length = 0; stepLog = []; stepView = -1; stepAge = 0; sim.ack = true; sim.waiting = false; renderSteps(); }
function setWaitStatus() { if (sim.running && !sim.paused) { $('#simStatus').textContent = 'Simulação em andamento'; $('#simStatus').className = 'sim-status live'; } }
function renderSteps() {
  return;
  const el = $('#stepLabel');
  if (!stepLog.length) { el.classList.remove('show'); return; }
  const total = sim.sc ? sim.sc.steps.filter((x) => x.label).length : stepLog.length;
  const s = stepLog[stepView];
  el.innerHTML = `<div class="st-top"><span class="st-n">Etapa ${stepView + 1} de ${total}</span></div>
    <div class="st-h"><i style="background:${COLORS[s.kind]}"></i><span class="k">${KIND_LABEL[s.kind]}</span></div>
    <div class="st-t">${s.label}</div><div class="st-bar"><div id="stBar"></div></div>`;
  el.classList.add('show');
}
function updateSteps(dt) {
  if (sim.paused) return;
  if (stepQ.length && (!stepLog.length || stepAge >= STEP_SECS)) { stepLog.push(stepQ.shift()); stepView = stepLog.length - 1; stepAge = 0; renderSteps(); }
  if (!stepLog.length) return;
  stepAge += dt;
  const bar = document.getElementById('stBar'); if (bar) bar.style.width = Math.min(100, (stepAge / STEP_SECS) * 100) + '%';
}
function updatePhysio(dt, now) {
  let target = [BASELINE.sns, BASELINE.pns, BASELINE.hr];
  const ts = sim.sc ? sim.t - STIM_AT : -1;
  if (sim.sc && ts >= 0) target = interpKeys(sim.sc.keys, ts);
  if (sim.sc?.cut) {
    const h = hemoTargets(hemo.lost / BLOOD_VOLUME);
    let pain = 0; for (const c of cuts.list) pain += Math.exp(-(hemo.min - c.bornMin) / 4);
    pain = hemo.dead ? 0 : Math.min(2.5, pain);
    target = [Math.min(98, h.sns + pain * 6), Math.max(0, h.pns - pain * 4), h.hr ? h.hr + pain * 4 : 0];
    vals.sys += ((h.sys) - (vals.sys ?? 120)) * (1 - Math.exp(-dt / 0.8));
  }
  if (sim.sc?.food) { const ft = foodTargets(food.ml, food.ceph, food.glu - 90, food.kcalIn); target = [ft.sns, ft.pns, ft.hr]; }
  if (target.length < 7) target = [...target.slice(0, 3), BASELINE.core, BASELINE.rr, BASELINE.sweat, BASELINE.flow];
  const a = 1 - Math.exp(-dt / 0.4), a2 = 1 - Math.exp(-dt / 0.6);
  vals.sns += (target[0] - vals.sns) * a; vals.pns += (target[1] - vals.pns) * a; vals.hr += (target[2] - vals.hr) * a2;
  vals.core += (target[3] - vals.core) * a2; vals.rr += (target[4] - vals.rr) * a2; vals.sweat += (target[5] - vals.sweat) * a2; vals.flow += (target[6] - vals.flow) * a2; vals.tremor += ((target[7] ?? 0) - vals.tremor) * a2;
  vals.rhythm = 'sinus';
  if (sim.sc?.shock && shock.n) { const tg = taserStage(shock.n, shock.trans); vals.rhythm = shock.dead ? (sim.t - (shock.deadT || (shock.deadT = sim.t)) > 12 ? 'asystole' : 'vf') : tg.rhythm === 'irregular' ? 'irregular' : 'sinus'; }
  if (sim.sc?.cut) { const f = hemo.lost / BLOOD_VOLUME; vals.rhythm = hemo.dead ? 'asystole' : f > 0.47 ? 'irregular' : 'sinus'; }
  if (sim.sc?.rhythm && ts >= 0) sim.sc.rhythm.forEach(([t, r]) => { if (ts >= t) vals.rhythm = r; });
  // arritmia sinusal respiratória (proporcional ao tônus vagal)
  const rsa = vals.hr < 5 ? 0 : 2.2 * Math.sin(now * 2 * Math.PI / 4.6) * (vals.pns / 62);
  vals.hrShow = vals.hr + rsa;
  if (sim.running && !sim.paused && sim.t - sim.lastRec >= 0.1) {
    sim.lastRec = sim.t;
    sim.data.push([sim.t, vals.sns + Math.sin(sim.t * 3.1) * 0.6, vals.pns + Math.sin(sim.t * 2.3 + 1) * 0.6, vals.hrShow]);
  }
  hrHist.push([now, vals.hrShow]); while (hrHist.length && now - hrHist[0][0] > 4) hrHist.shift();
}

// ---------- efeitos corporais ----------
const tmpC = new THREE.Color(); let breathPhase = 0, frameDt = 0.016, pupilMM = 4;
function updateBodyEffects(now) {
  const sc = sim.sc, ts = sc ? sim.t - STIM_AT : -1;
  const eff = sc?.effects || {};
  // cor da pele: palidez (frio) ou rubor (calor)
  const sAct = Math.max(0, (vals.sns - BASELINE.sns) / 45);
  tmpC.copy(skinBase);
  if (eff.pallor && ts > 0) tmpC.lerp(new THREE.Color('#D6C2BC'), Math.min(1, sAct * 1.1));
  if (eff.flush && ts > 0) tmpC.lerp(new THREE.Color('#E28E78'), Math.min(1, sAct * 1.2));
  if (sc?.flush && ts > 0) tmpC.lerp(new THREE.Color('#DE7F68'), sc.flush * Math.min(1, vals.flow / 6.5) * 1.1);
  if (sim.id === 'corte' && hemo.lost > 0) { const f = hemo.lost / BLOOD_VOLUME; tmpC.lerp(new THREE.Color('#E6D6D0'), Math.min(1, f / 0.4)); if (hemo.dead) tmpC.lerp(new THREE.Color('#C8C2C2'), 0.6); }
  if (sim.id === 'frio' && sc && ts > 0) { const cf = sc.cold * Math.min(1, 0.3 + (0.3 - Math.min(0.3, vals.flow)) / 0.3); tmpC.lerp(new THREE.Color('#CBC8D8'), cf * 0.85); if (vals.core < 31) tmpC.lerp(new THREE.Color('#A7ADC0'), Math.min(1, (31 - vals.core) / 5)); }
  frostU.value += ((sim.id === 'frio' && sc && ts > 0 ? sc.frost * Math.min(1, ts / 8) : 0) - frostU.value) * 0.05;
  if (sc?.rhythm && vals.rhythm === 'asystole') { const ta = sc.rhythm.find((r) => r[1] === 'asystole')[0]; tmpC.lerp(new THREE.Color('#B9A5A8'), Math.min(1, Math.max(0, (ts - ta) / 3))); }
  skinMat.color.lerp(tmpC, 0.05);
  const sweat = sc?.temp ? Math.min(1, vals.sweat / 90) : eff.flush && ts > 3 ? Math.min(1, (ts - 3) / 15) : 0;
  skinMat.clearcoat = 0.04 + sweat * 0.55; skinMat.clearcoatRoughness = 0.5 - sweat * 0.35;
  // aura de calor ambiental
  const auraOn = sc?.temp != null && ts >= -0.2;
  aura.visible = auraOn && sc.aura > 0;
  if (aura.visible) { auraMat.uniforms.uOpacity.value += (sc.aura * 0.85 - auraMat.uniforms.uOpacity.value) * 0.03; auraMat.uniforms.uTime.value = now; auraMat.uniforms.uHeat.value = Math.max(0, sc.temp) / 100; auraMat.uniforms.uCold.value = sim.id === 'frio' ? 1 : 0; }
  else auraMat.uniforms.uOpacity.value = 0;
  // respiração
  breathPhase += (1 / 60) * 2 * Math.PI * (vals.rr / 60) * 60 * frameDt;
  breath.value = vals.rr < 0.5 ? breath.value * 0.95 : 0.0038 * Math.sin(breathPhase) * (1 + Math.min(1, (vals.rr - 14) / 20));
  // órgãos em sofrimento
  const org = sc?.organs && ts >= 0 ? at(sc.organs, ts) : null;
  const glowOrg = (list, lvl) => list.forEach((m) => { m.material.emissive.set(lvl >= 2 ? '#ff2a12' : m.material.color.clone().multiplyScalar(0.25)); m.material.emissiveIntensity = lvl >= 2 ? 0.35 + 0.35 * (lvl >= 3 ? 1 : 0.5) * (0.5 + 0.5 * Math.sin(now * 5)) : 0.4; });
  glowOrg(organRefs.rins, org?.rins ? org.rins[0] : 0); glowOrg(organRefs.gi, org?.gi ? org.gi[0] : 0);
  if (sim.sc?.food) foodGlow(now);
  // núcleos do SNC acendem quando o impulso passa
  for (const n of Object.values(nuclei)) { n.userData.g = Math.max(0, (n.userData.g || 0) - frameDt * 1.5); }
  for (const f of flows) { if (f.ambient) continue; const q = f.age / f.dur; if (q < 0 || q > 1.05) continue; const hp = f.curve.getPointAt(Math.min(1, q)); for (const n of Object.values(nuclei)) if (hp.distanceTo(n.position) < 0.012) n.userData.g = 1; }
  for (const n of Object.values(nuclei)) { n.material.emissiveIntensity = 0.4 + 2.2 * n.userData.g; n.scale.setScalar(1 + 0.8 * n.userData.g); }
  // tremor
  const trem = (vals.tremor || 0) / 100;
  if (eff.shiver && ts > eff.shiver) { const k = Math.min(1, (ts - eff.shiver) / 4) * 0.0011; bodyRoot.position.set((Math.random() - 0.5) * k, 0, (Math.random() - 0.5) * k); }
  else if (sim.id === 'choque' && (shock.busy > 0 || muscleU.value > 0.05)) { const u = Math.max(muscleU.value, shock.busy > 0 ? 0.45 : 0); const k = u * 0.006; bodyRoot.position.set((Math.random() - 0.5) * k, (Math.random() - 0.5) * k * 0.5, (Math.random() - 0.5) * k); bodyRoot.rotation.set((Math.random() - 0.5) * u * 0.012, (Math.random() - 0.5) * u * 0.02, (Math.random() - 0.5) * u * 0.012); }
  else if (trem > 0.04) { const k = trem * 0.0014; bodyRoot.position.set((Math.random() - 0.5) * k, (Math.random() - 0.5) * k * 0.5, (Math.random() - 0.5) * k); }
  else bodyRoot.position.set(0, 0, 0);
  if (!(sim.id === 'choque' && (shock.busy > 0 || muscleU.value > 0.05))) bodyRoot.rotation.set(0, 0, 0);
  // pupila
  // pupila (mm): luz → alvo da variante (constrição rápida, dilatação lenta); demais → leve efeito simpático
  let pmm = 4 + (vals.sns - BASELINE.sns) * 0.04;
  if (sim.id === 'luz') pmm = sc && ts >= 0 ? sc.pupil : 5;
  const tau = pmm < pupilMM ? 0.45 : 2.2; pupilMM += (pmm - pupilMM) * (1 - Math.exp(-frameDt / tau));
  const pr = (pupilMM / 2000) * 1.057; pupils.forEach((p) => p.scale.setScalar(pr));
  // marcador do estímulo
  if (stimMarker.s.visible) {
    const age = ts; const persist = ['frio', 'calor', 'luz'].includes(sim.id);
    const life = persist || sim.sc?.interactive ? 1e9 : 4.5; if (sim.sc?.interactive) { if (performance.now() / 1000 - (stimMarker.born || 0) > 4) { stimMarker.s.visible = stimMarker.ring.visible = false; } }
    if (age > life) { stimMarker.s.visible = stimMarker.ring.visible = false; }
    const ph = (now * 1.6) % 1;
    const base = sim.id === 'luz' ? 0.022 : 0.04;
    stimMarker.s.scale.setScalar(base * (1 + 0.25 * Math.sin(now * 8)));
    stimMarker.ring.scale.setScalar(base * (0.3 + ph * 1.2)); stimMarker.ring.material.opacity = (1 - ph) * 0.8;
    stimMarker.ring.quaternion.copy(camera.quaternion);
    stimMarker.s.material.opacity = persist && age > 6 ? 0.55 : 1;
  }
}

// ======================= BISTURI / CORTES =======================
const LEVEL_T2 = LEVEL.T2, LEVEL_T6 = LEVEL.T6;
const SCALPEL_CURSOR = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path d="M3 29 L13 19" stroke="#4b5563" stroke-width="4" stroke-linecap="round"/><path d="M13 19 L27 4 C29 3 30 5 28 7 L16 21 Z" fill="#e5e7eb" stroke="#374151" stroke-width="1.2"/><path d="M15 20 L27 6" stroke="#9ca3af" stroke-width="0.8"/></svg>')}") 2 30, crosshair`;
const cuts = { mode: false, active: true, list: [], drawing: null, group: new THREE.Group(), drops: [] };
bodyRoot.add(cuts.group);
const woundMat = new THREE.MeshPhysicalMaterial({ color: '#5E0B0B', roughness: 0.35, clearcoat: 0.8, emissive: '#2a0000', emissiveIntensity: 0.4 });
const woundInner = new THREE.MeshPhysicalMaterial({ color: '#B3121B', roughness: 0.2, clearcoat: 1, emissive: '#4a0000', emissiveIntensity: 0.5 });
const bloodMat = new THREE.MeshPhysicalMaterial({ color: '#8E0F14', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1, emissive: '#250000', emissiveIntensity: 0.4 });
const dropGeo = new THREE.SphereGeometry(1, 10, 8);
const previewMat = new THREE.LineBasicMaterial({ color: '#D7263D', depthTest: false });
const NOCI = ['mediano', 'ulnar', 'radial', 'musculocutaneo', 'femoral', 'safeno', 'isquiatico', 'tibial', 'fibular', 'digitalMed1', 'digitalMed2', 'digitalMed3', 'digitalUln4', ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => 'intercostal' + k)];
const PROX = { mediano: 'plexoBraquial', ulnar: 'plexoBraquial', radial: 'plexoBraquial', musculocutaneo: 'plexoBraquial', safeno: 'femoral', tibial: 'isquiatico', fibular: 'isquiatico', digitalMed1: 'mediano', digitalMed2: 'mediano', digitalMed3: 'mediano', digitalUln4: 'ulnar' };
const skinRay = new THREE.Raycaster(); skinRay.firstHitOnly = true;
const hemo = { min: 0, lost: 0, rate: 0, cls: 0, dead: false };
function hitSkin(ev) {
  const r = renderer.domElement.getBoundingClientRect();
  mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  skinRay.setFromCamera(mouse, camera); const h = skinRay.intersectObject(skin, false)[0];
  if (!h) return null; const n = h.face.normal.clone().normalize();
  return { p: bodyRoot.worldToLocal(h.point.clone()), n };
}
function setCutMode(on) {
  cuts.mode = on; $('#cutTools').classList.toggle('show', on); $('#cutCard').classList.toggle('show', on);
  renderer.domElement.style.cursor = on && cuts.active ? SCALPEL_CURSOR : 'grab'; updateCutUI();
}
const fmtL = (ml) => (ml / 1000).toFixed(2).replace('.', ',');
// cortes que ainda faltam até a parada: considera o sangue já perdido e o que os cortes abertos ainda vão perder
function cutEstimate(avg) {
  if (hemo.dead) return 'Ocorrida';
  const cm = avg || 5; const per = bleedFor(cm).total;
  const pending = cuts.list.reduce((a, c) => a + c.rate * c.tau, 0);
  const left = ARREST_FRAC * BLOOD_VOLUME - hemo.lost - pending;
  const cmTxt = cm.toFixed(1).replace('.', ',').replace(',0', '');
  if (left <= 0) return 'Nenhum: a perda em curso já leva à parada';
  const k = Math.ceil(left / per);
  return `${cuts.list.length ? 'Faltam ' : ''}~${k} corte${k > 1 ? 's' : ''} de ${cmTxt} cm`;
}
function updateCutUI() {
  const n = cuts.list.length; const f = hemo.lost / BLOOD_VOLUME; const c = classOf(f);
  $('#cutCount').textContent = `${n}`;
  $('#btnScalpel').classList.toggle('active', cuts.active);
  $('#btnScalpel').querySelector('small').textContent = cuts.active ? 'Ativo — arraste na pele' : 'Clique para ativar';
  $('#ctLost').textContent = `${Math.round(hemo.lost)} mL (${(f * 100).toFixed(0)}%)`;
  $('#ctVolTxt').textContent = `${fmtL(BLOOD_VOLUME - hemo.lost)} L de ${fmtL(BLOOD_VOLUME)} L`;
  $('#ctVolBar').style.width = Math.max(0, (1 - f) * 100) + '%';
  $('#ctVolBar').style.background = f >= 0.4 ? '#7A0E12' : f >= 0.3 ? '#A3151C' : f >= 0.15 ? '#C2262E' : '#D94A4F';
  const cl = $('#ctClass'); cl.textContent = hemo.dead ? 'Parada cardíaca' : c.nome; cl.className = 'chipv l' + (hemo.dead ? 4 : Math.min(3, Math.max(0, c.cls - 1)));
  const sys = Math.round(vals.sys ?? 120);
  $('#ctPA').textContent = hemo.dead ? 'Ausente' : f < 0.15 ? 'Normal' : f < 0.3 ? 'Normal, pressão de pulso ↓' : f < 0.4 ? `Baixa (~${sys} mmHg)` : `Muito baixa (~${sys} mmHg)`;
  $('#ctRate').textContent = hemo.lost >= BLOOD_VOLUME - 1 ? 'Sem sangue' : `${Math.round(hemo.rate)} mL/min`;
  const avg = n ? cuts.list.reduce((a, k) => a + k.cm, 0) / n : 0;

}
function clearCuts() {
  while (cuts.group.children.length) cuts.group.remove(cuts.group.children[0]);
  cuts.list = []; cuts.drops = []; cuts.drawing = null; cuts.active = true;
  Object.assign(hemo, { min: 0, lost: 0, rate: 0, cls: 0, dead: false, empty: false }); pool.visible = false; pool.scale.setScalar(0.001);
  if ($('#cutCount')) updateCutUI();
}
// poça de sangue no chão (cresce com o volume perdido)
const pool = (() => {
  const shp = new THREE.Shape(); const N = 48;
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; const r = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5 + 2) + 0.05 * Math.sin(a * 9); const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.8; i ? shp.lineTo(x, y) : shp.moveTo(x, y); }
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shp), new THREE.MeshPhysicalMaterial({ color: '#6E0A0E', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, emissive: '#1c0000', emissiveIntensity: 0.4 }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, 0.0015, 0.06); m.visible = false; scene.add(m); return m;
})();
renderer.domElement.addEventListener('pointerdown', (ev) => {
  if (!cuts.mode || !cuts.active || ev.button !== 0) return;
  const h = hitSkin(ev); if (!h) return;
  controls.enabled = false; tip.style.opacity = 0;
  const geo = new THREE.BufferGeometry(); const line = new THREE.Line(geo, previewMat); line.renderOrder = 30; cuts.group.add(line);
  cuts.drawing = { pts: [h.p.clone().addScaledVector(h.n, 0.0008)], ns: [h.n], line };
}, { capture: true });
renderer.domElement.addEventListener('pointermove', (ev) => {
  const d = cuts.drawing; if (!d) return;
  const h = hitSkin(ev); if (!h) return;
  const p = h.p.clone().addScaledVector(h.n, 0.0008);
  if (p.distanceTo(d.pts[d.pts.length - 1]) < 0.003) return;
  d.pts.push(p); d.ns.push(h.n); d.line.geometry.setFromPoints(d.pts);
  let len = 0; for (let i = 1; i < d.pts.length; i++) len += d.pts[i].distanceTo(d.pts[i - 1]);
  flashCutHint(`${(len * 100 / 1.057).toFixed(1).replace('.', ',')} cm`, true);
}, { capture: true });
window.addEventListener('pointerup', () => {
  const d = cuts.drawing; if (!d) return; cuts.drawing = null; controls.enabled = true; cuts.group.remove(d.line);
  let len = 0; for (let i = 1; i < d.pts.length; i++) len += d.pts[i].distanceTo(d.pts[i - 1]);
  if (len < 0.012 || d.pts.length < 3) { flashCutHint('Arraste um pouco mais para fazer o corte'); return; }
  makeCut(d.pts, d.ns, (len * 100) / 1.057);
});
function flashCutHint(t, short) { const el = $('#cutHint'); el.textContent = t; el.classList.add('show'); clearTimeout(flashCutHint.t); flashCutHint.t = setTimeout(() => el.classList.remove('show'), short ? 700 : 2600); }
function pushPhase(title, text, sns, pns) { const ts = sim.t - STIM_AT; sim.sc.phases.push([ts, title, text, sns, pns]); sim.viewPhase = null; renderDescription(); }
function makeCut(pts, ns, cm) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const segs = Math.max(8, Math.ceil(curve.getLength() / 0.002));
  const w = Math.min(1.6, 0.8 + cm / 12);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 0.0028 * w, 8, false), woundMat));
  const inner = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 0.0016 * w, 8, false), woundInner);
  inner.position.copy(ns[Math.floor(ns.length / 2)]).multiplyScalar(0.0006); g.add(inner); cuts.group.add(g);
  const b = bleedFor(cm);
  const c = { mesh: g, curve, ns, cm, ...b, bornMin: hemo.min, streaks: [], nextStreak: 0, born: performance.now() / 1000, rate: b.rate0, lost: 0 };
  cuts.list.push(c);
  const n = cuts.list.length; const ts = sim.t - STIM_AT;
  sim.sc.events.push([ts, `Corte ${n} · ${cm.toFixed(0)} cm`]);
  pushPhase(`Corte ${n}: ${cm.toFixed(1).replace('.', ',')} cm`,
    `Corte ${b.tipo}. Sangramento inicial estimado: <b>${Math.round(b.rate0)} mL/min</b>, diminuindo à medida que a hemostasia (coágulo e vasoconstrição local) atua.` +
    (n === 1 ? '<ul class="d-list"><li>Nociceptores enviam o sinal pelo nervo periférico, medula, tálamo e córtex (percepção da dor).</li><li>O hipotálamo ativa o simpático: as adrenais liberam principalmente <b>adrenalina</b> e as terminações simpáticas liberam <b>noradrenalina</b>. Ambas atuam nos receptores beta-1 do coração (↑ FC e força de contração); a noradrenalina, nos receptores alfa-1 dos vasos, causa vasoconstrição.</li><li>A dor intensa também acelera a respiração e eleva a pressão arterial.</li><li>A influência parassimpática (vagal) sobre o coração diminui.</li></ul>' : ''),
    'Ativação por dor (nocicepção) e pelo início da perda sanguínea.', 'Redução da influência vagal sobre o coração.');
  if (!hemo.dead) { $('#simStatus').textContent = 'Sangramento em andamento'; $('#simStatus').className = 'sim-status live'; }
  flashCutHint(`Corte de ${cm.toFixed(1).replace('.', ',')} cm — ${cm < 3 ? 'superficial' : cm < 8 ? 'médio' : 'extenso'}: ~${Math.round(b.rate0)} mL/min`);
  renderer.domElement.style.cursor = cuts.active ? SCALPEL_CURSOR : 'grab';
  updateCutUI(); adrenalGlow = 1;
  stimMarker.s.position.copy(curve.getPointAt(0.5)); stimMarker.s.material.color = new THREE.Color('#D7263D'); stimMarker.s.visible = true;
  stimMarker.ring.position.copy(stimMarker.s.position); stimMarker.ring.material.color = new THREE.Color('#D7263D'); stimMarker.ring.visible = true; stimMarker.born = performance.now() / 1000;
  fireNociception(curve.getPointAt(0.5));
}
let adrenalGlow = 0;
function fireNociception(mid) {
  let best = null;
  for (const base of NOCI) for (const sd of ['L', 'R']) {
    const id = base + sd; const cv = nerveCurves[id]; if (!cv) continue;
    for (let i = 0; i <= 60; i++) { const t = i / 60; const d = cv.getPointAt(t).distanceTo(mid); if (!best || d < best.d) best = { d, id, base, sd, t }; }
  }
  const route = [['p', mid.toArray()], ['n', best.id, best.t, 0]];
  let base = best.base; const sd = best.sd;
  while (PROX[base]) { const nb = PROX[base]; route.push(['n', nb + sd, 1, 0]); base = nb; }
  const endY = (nerveCurves[base + sd] || nerveCurves[best.id]).getPointAt(0).y;
  const contra = sd === 'L' ? 'R' : 'L';
  spawnFlow(route, 'aff', 1.4);
  setTimeout(() => spawnFlow([['cord', endY, 1.58], ['c', 'medulla'], ['c', 'thalamus' + contra], ['c', 'cortex' + contra]], 'cns', 1.2), 1300);
  setTimeout(() => { for (const s2 of ['L', 'R']) spawnFlow([['c', 'hypothalamus'], ['c', 'medulla'], ['cord', 1.58, LEVEL_T2], ['n', 'cadeiaSimpatica' + s2, 0.2, 0.27], ['n', 'cardiacoSimp' + s2, 0, 1]], 'simp', 1.6); }, 2600);
  setTimeout(() => { for (const s2 of ['L', 'R']) spawnFlow([['c', 'hypothalamus'], ['c', 'medulla'], ['cord', 1.58, LEVEL_T6], ['n', 'cadeiaSimpatica' + s2, 0.4, 0.45], ['n', 'esplancnico' + s2, 0, 1]], 'simp', 1.7); }, 3000);
}
// hemorragia: volume perdido, classes ATLS, parada
function updateHemo(dt) {
  if (sim.id !== 'corte' || !sim.sc || sim.paused) return;
  if (hemo.lost >= BLOOD_VOLUME - 0.5) { hemo.rate = 0; return; }
  const dMin = dt * MIN_PER_SEC; hemo.min += dMin; let rate = 0;
  for (const c of cuts.list) { c.rate = hemo.dead ? Math.max(c.rate, 40, c.rate0 * 0.6) : c.rate0 * Math.exp(-(hemo.min - c.bornMin) / c.tau); c.lost += c.rate * dMin; rate += c.rate; }
  const sum = cuts.list.reduce((a, c) => a + c.lost, 0); if (sum > BLOOD_VOLUME) { const k2 = BLOOD_VOLUME / sum; cuts.list.forEach((c) => (c.lost *= k2)); }
  hemo.rate = rate; hemo.lost = Math.min(BLOOD_VOLUME, cuts.list.reduce((a, c) => a + c.lost, 0));
  const f = hemo.lost / BLOOD_VOLUME; const k = classOf(f);
  if (k.cls > hemo.cls) {
    hemo.cls = k.cls; const ts = sim.t - STIM_AT;
    if (k.cls >= 2) sim.sc.events.push([ts, k.nome.split(' (')[0]]);
    pushPhase(k.title, k.txt, k.sns, k.pns);
  }
  if (f >= ARREST_FRAC && !hemo.dead) {
    hemo.dead = true; const ts = sim.t - STIM_AT;
    sim.sc.events.push([ts, 'Parada cardíaca / óbito']);
    pushPhase('Parada cardíaca e óbito por exsanguinação', 'Com cerca de metade do volume sanguíneo perdido, não há sangue suficiente para manter a perfusão do coração e do cérebro. A atividade elétrica sem pulso evolui para assistolia: parada cardíaca e morte por exsanguinação (choque hemorrágico).', 'Ausente.', 'Ausente.');
    $('#simStatus').textContent = 'Óbito — exsanguinação'; $('#simStatus').className = 'sim-status done';
  }
  if (hemo.lost >= BLOOD_VOLUME - 0.5 && !hemo.empty) { hemo.empty = true; sim.sc.events.push([sim.t - STIM_AT, 'Todo o sangue perdido']); pushPhase('Todo o volume sanguíneo perdido', `Os ${fmtL(BLOOD_VOLUME)} L de sangue do corpo foram perdidos pelos cortes. Observação: após a parada cardíaca, sem o bombeamento do coração, o sangramento real diminui muito e passa a ocorrer só pela gravidade. Aqui ele foi mantido para visualizar a perda total.`, 'Ausente.', 'Ausente.'); }
  if (hemo.lost > 1) { pool.visible = true; pool.scale.setScalar(Math.sqrt(hemo.lost) * 0.0058); }
  updateCutUI.t = (updateCutUI.t || 0) + dt; if (updateCutUI.t > 0.15) { updateCutUI.t = 0; updateCutUI(); }
}
// sangramento visual proporcional ao fluxo de cada corte
const downRay = new THREE.Raycaster(); downRay.firstHitOnly = true;
function updateBleeding(dt) {
  const now = performance.now() / 1000;
  for (const c of cuts.list) {
    const age = now - c.born; const r = hemo.lost >= BLOOD_VOLUME - 0.5 ? 0 : c.rate; const k = Math.min(1, r / 60);
    const maxStreaks = Math.min(9, 1 + Math.floor(r / 12));
    if (r > 1.5 && c.streaks.filter((x) => !x.done).length < maxStreaks && age >= c.nextStreak) {
      const t = 0.1 + Math.random() * 0.8; const p = c.curve.getPointAt(t); const nn = c.ns[Math.min(c.ns.length - 1, Math.floor(t * c.ns.length))].clone();
      c.streaks.push({ pts: [p.clone()], n: nn, max: 0.03 + Math.random() * (0.05 + 0.12 * k), len: 0, acc: 0, mesh: null, done: false, dropT: 0, w: 0.0012 + 0.0016 * k });
      c.nextStreak = age + 2.5 / (0.4 + 2.5 * k) * (0.6 + Math.random() * 0.8);
    }
    for (const st of c.streaks) {
      if (!st.done) {
        st.acc += dt * (0.006 + 0.03 * Math.sqrt(k)) * (r > 0.5 ? 1 : 0);
        while (st.acc > 0.0035 && !st.done) {
          st.acc -= 0.0035;
          const last = st.pts[st.pts.length - 1]; const target = last.clone().add(new THREE.Vector3(0, -0.0035, 0));
          const o = bodyRoot.localToWorld(target.clone().addScaledVector(st.n, 0.03));
          downRay.set(o, st.n.clone().negate()); downRay.far = 0.06;
          const h = downRay.intersectObject(skin, false)[0];
          if (!h) { st.done = true; break; }
          const np = bodyRoot.worldToLocal(h.point.clone()).addScaledVector(h.face.normal, 0.0016);
          if (np.distanceTo(last) > 0.012) { st.done = true; break; }
          st.n = h.face.normal.clone(); st.pts.push(np); st.len += np.distanceTo(last);
          if (st.len >= st.max) st.done = true;
          if (st.pts.length >= 2) {
            if (st.mesh) { cuts.group.remove(st.mesh); st.mesh.geometry.dispose(); }
            st.mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(st.pts), Math.max(4, st.pts.length * 2), st.w, 6, false), bloodMat); cuts.group.add(st.mesh);
          }
        }
      }
      if (st.pts.length > 1 && r > 4) {
        st.dropT -= dt;
        if (st.dropT <= 0) { st.dropT = (0.4 + Math.random() * 1.2) * 40 / (r + 10); const d = new THREE.Mesh(dropGeo, bloodMat); const sz = 0.002 + 0.0015 * k; d.scale.set(sz, sz * 1.3, sz); d.position.copy(st.pts[st.pts.length - 1]); d.userData.v = 0; d.userData.hang = 0.5; cuts.group.add(d); cuts.drops.push(d); }
      }
    }
  }
  for (let i = cuts.drops.length - 1; i >= 0; i--) {
    const d = cuts.drops[i];
    if (d.userData.hang > 0) { d.userData.hang -= dt; continue; }
    d.userData.v += 9.8 * dt * 0.35; d.position.y -= d.userData.v * dt;
    if (d.position.y < 0.003) { cuts.group.remove(d); cuts.drops.splice(i, 1); }
  }
  const n = cuts.list.length; const on = n && sim.id === 'corte' && !hemo.dead;
  adrenals.forEach((m) => { m.material.emissive.set(on ? '#ff7a00' : '#7a4a0a'); m.material.emissiveIntensity = on ? 0.35 + 0.35 * Math.min(1, hemo.lost / 1500 + 0.2) * (0.5 + 0.5 * Math.sin(now * 4)) : 0.25; });
}
// ======================= COMIDA: arrastar alimentos até a boca =======================
const food = { mode: false, ml: 0, kcalIn: 0, carb: 0, n: 0, ceph: 0, glu: 90, items: [], flags: {}, drag: null, mouth: null, eaten: [] };
const stomachMesh = organRefs.gi[1], pancreasMesh = organRefs.gi[4], intestMeshes = [organRefs.gi[2], organRefs.gi[3]];
stomachMesh.geometry.computeBoundingBox(); const stomachC = stomachMesh.geometry.boundingBox.getCenter(new THREE.Vector3());
let foodSkinPrev = null;
function setFoodMode(on) {
  food.mode = on; $('#foodTools').classList.toggle('show', on); $('#foodCard').classList.toggle('show', on);
  // pele translúcida para ver o estômago enchendo
  if (on && foodSkinPrev == null) { foodSkinPrev = state.skinOpacity; setSkinOp(0.6); }
  else if (!on && foodSkinPrev != null) { setSkinOp(foodSkinPrev); foodSkinPrev = null; }
  if (on) updateFoodUI();
}
function setSkinOp(v) { const el = $('#skinOp'); el.value = Math.round(v * 100); el.dispatchEvent(new Event('input')); }
function resetFood() {
  Object.assign(food, { ml: 0, kcalIn: 0, carb: 0, n: 0, ceph: 0, glu: 90, items: [], flags: {}, eaten: [] });
  stomachMesh.scale.setScalar(1); stomachMesh.position.set(0, 0, 0);
  if ($('#foodCount')) updateFoodUI();
}
function foodPhase(key) { if (food.flags[key]) return; food.flags[key] = 1; const [t, x, a, b] = FOOD_PHASES[key]; pushPhase(t, x, a, b); }
function mouthPoint() {
  if (food.mouth) return food.mouth;
  const y = REF.chin + 0.4 * (EYES.L[1] - REF.chin); const rc = new THREE.Raycaster(); rc.firstHitOnly = true;
  rc.set(bodyRoot.localToWorld(new THREE.Vector3(0, y, 1)), new THREE.Vector3(0, 0, -1)); const h = rc.intersectObject(skin, false)[0];
  food.mouth = h ? bodyRoot.worldToLocal(h.point.clone()) : new THREE.Vector3(0, y, 0.09); return food.mouth;
}
function mouthScreen() {
  const p = bodyRoot.localToWorld(mouthPoint().clone()).project(camera); const r = renderer.domElement.getBoundingClientRect();
  return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height, back: p.z > 1 };
}
// vias nervosas
const VAGO_STOMACH = (s) => [['c', 'medulla'], ['n', 'vago' + s, 0, 1]];
function cephalicFlows() {
  spawnFlow([['n', 'opticoL', 0, 1], ['n', 'tratoOpticoR', 0, 1]], 'aff', 1.0); spawnFlow([['n', 'opticoR', 0, 1], ['n', 'tratoOpticoL', 0, 1]], 'aff', 1.0);
  setTimeout(() => spawnFlow([['c', 'cortexL'], ['c', 'hypothalamus'], ['c', 'medulla']], 'cns', 1.0), 900);
  setTimeout(() => { spawnFlow(VAGO_STOMACH('L'), 'para', 1.6); spawnFlow(VAGO_STOMACH('R'), 'para', 1.6); }, 1800);
}
function eatFlows(big) {
  spawnFlow([['c', 'medulla'], ['n', 'vagoL', 0, 0.35]], 'mot', 0.8);
  setTimeout(() => { spawnFlow(VAGO_STOMACH('L'), 'para', 1.4); }, 600);
  setTimeout(() => { spawnFlow([['n', 'vagoR', 1, 0], ['c', 'medulla']], 'aff', 1.4); }, 1700);
  setTimeout(() => { spawnFlow(VAGO_STOMACH('R'), 'para', 1.5); spawnFlow(VAGO_STOMACH('L'), 'para', 1.5); }, 3000);
  if (big) setTimeout(() => { for (const s2 of ['L', 'R']) spawnFlow([['c', 'hypothalamus'], ['c', 'medulla'], ['cord', 1.58, LEVEL_T6], ['n', 'cadeiaSimpatica' + s2, 0.4, 0.45], ['n', 'esplancnico' + s2, 0, 1]], 'simp', 1.6); }, 3600);
}
function eatFood(f) {
  if (!sim.sc?.food) return false;
  if (food.ml >= STOMACH_LIMIT) { foodPhase('limite'); flashFoodHint('O estômago está no limite: não cabe mais comida'); return false; }
  if (!food.flags.cefalica) { foodPhase('cefalica'); food.ceph = 1; cephalicFlows(); }
  food.n++; food.ml += f.ml; food.kcalIn += f.kcal; food.carb += f.carb; food.items.push({ ...f, left: f.ml, kleft: f.kcal, cleft: f.carb });
  const ts = sim.t - STIM_AT; sim.sc.events.push([ts, f.nome]);
  if (!food.flags.degluticao) foodPhase('degluticao');
  if (food.ml >= 300) foodPhase('gastrica');
  if ((food.ml >= 600 || food.kcalIn >= 400) && food.kcalIn > 0) foodPhase('cardio');
  if (food.ml >= 900) foodPhase('saciedade');
  if (food.ml >= 2000) foodPhase('excesso');
  if (food.ml >= STOMACH_LIMIT) foodPhase('limite');
  if (!food.flags.excesso || food.ml >= 2000) eatFlows(food.ml > 500);
  $('#simStatus').textContent = 'Digestão em andamento'; $('#simStatus').className = 'sim-status live';
  flashFoodHint(`${f.em} ${f.nome}: ${f.kcal} kcal · ${f.ml} mL`);
  updateFoodUI(); return true;
}
function flashFoodHint(t) { const el = $('#cutHint'); el.textContent = t; el.classList.add('show'); clearTimeout(flashFoodHint.t); flashFoodHint.t = setTimeout(() => el.classList.remove('show'), 2200); }
function updateFood(dt) {
  if (!sim.sc?.food || sim.paused) return;
  const dMin = dt * FOOD_MIN_PER_SEC;
  food.ceph = Math.max(0, food.ceph - dMin / 25);
  // esvaziamento gástrico: água em minutos; alimentos limitados pelas calorias (cerca de 2,5 kcal/min)
  let carbOut = 0; let kcalBudget = 2.5 * dMin; const solids = food.items.filter((it) => !it.water && it.left > 0); const kTot = solids.reduce((a, it) => a + it.kleft, 0);
  for (const it of food.items) {
    if (it.left <= 0) continue;
    if (it.water) { const out = it.left * (1 - Math.exp(-dMin / 15)); it.left -= out; continue; }
    const share = kTot > 0 ? Math.min(1, (kcalBudget * it.kleft / kTot) / Math.max(1e-6, it.kleft)) : 0;
    const fr = it.kleft > 0 ? share : 1 - Math.exp(-dMin / 30);
    carbOut += it.cleft * fr; it.cleft -= it.cleft * fr; it.kleft -= it.kleft * fr; it.left -= it.left * fr;
  }
  food.ml = food.items.reduce((a, it) => a + Math.max(0, it.left), 0);
  // glicose: absorção dos carboidratos esvaziados e captação estimulada pela insulina
  food.glu += (carbOut * 3) - (food.glu - 90) * (1 - Math.exp(-dMin / 40));
  food.glu = Math.min(185, food.glu);
  if (food.glu > 105) foodPhase('intestinal');
  if (food.flags.gastrica && food.ml < 40 && food.glu < 100 && !food.flags.vazio) { foodPhase('vazio'); $('#simStatus').textContent = 'Estômago vazio'; $('#simStatus').className = 'sim-status done'; }
  // estômago distende com o volume
  const sc = 1 + 0.45 * Math.min(1.6, food.ml / 1500) ** 0.8; stomachMesh.scale.setScalar(sc); stomachMesh.position.copy(stomachC).multiplyScalar(1 - sc);
  updateFoodUI.t = (updateFoodUI.t || 0) + dt; if (updateFoodUI.t > 0.2) { updateFoodUI.t = 0; updateFoodUI(); }
  updateMouthRing();
}
function foodGlow(now) {
  const fill = Math.min(1, food.ml / 1500); const over = food.ml >= 2000;
  stomachMesh.material.emissive.set(over ? '#ff5a2a' : '#2E9E5B'); stomachMesh.material.emissiveIntensity = food.ml > 5 ? 0.25 + 0.55 * fill * (0.65 + 0.35 * Math.sin(now * 3)) : 0.1;
  const intest = Math.min(1, Math.max(0, food.glu - 92) / 40) + (food.flags.intestinal ? 0.2 : 0);
  for (const m of intestMeshes) { m.material.emissive.set('#2E9E5B'); m.material.emissiveIntensity = 0.1 + 0.45 * Math.min(1, intest) * (0.7 + 0.3 * Math.sin(now * 2 + 1)); }
  pancreasMesh.material.emissive.set('#2E9E5B'); pancreasMesh.material.emissiveIntensity = 0.1 + 0.6 * Math.min(1, Math.max(food.ceph * 0.6, (food.glu - 92) / 40));
}
function updateFoodUI() {
  if (!$('#foodCount')) return;
  $('#foodCount').textContent = food.n;
  const fill = Math.min(1, food.ml / STOMACH_LIMIT);
  $('#fdMl').textContent = `${Math.round(food.ml)} mL`;
  $('#fdBar').style.width = fill * 100 + '%'; $('#fdBar').style.background = food.ml >= 2000 ? '#D9480F' : food.ml >= 900 ? '#2E9E5B' : '#5CB87A';
  $('#fdKcal').textContent = `${Math.round(food.kcalIn)} kcal`;
  $('#fdGlu').textContent = `${Math.round(food.glu)} mg/dL`;
  const [st, lv] = satietyOf(food.ml); const se = $('#fdSat'); se.textContent = st; se.className = 'chipv l' + lv;
  const ins = food.glu > 125 ? ['Alta', 2] : food.glu > 100 || food.ceph > 0.3 ? ['Em elevação', 1] : ['Basal', 0];
  const ie = $('#fdIns'); ie.textContent = ins[0]; ie.className = 'chipv l' + ins[1];
  const spl = food.kcalIn > 0 && food.ml > 50 ? (food.ml > 900 ? ['Muito aumentado', 1] : ['Aumentado', 1]) : ['Basal', 0];
  const pe = $('#fdSpl'); pe.textContent = spl[0]; pe.className = 'chipv l' + spl[1];
  const mot = food.ml > 2000 ? 'Distensão excessiva' : food.ml > 50 ? 'Contrações do antro' : food.ceph > 0.2 ? 'Secreção cefálica' : 'Repouso';
  $('#fdMot').textContent = mot;
  document.querySelectorAll('.food-it').forEach((b) => b.classList.toggle('off', food.ml >= STOMACH_LIMIT || !sim.sc?.food));
}
// arrastar
function updateMouthRing() {
  const ring = $('#mouthRing'); if (!food.drag) { ring.classList.remove('show'); return; }
  const m = mouthScreen(); const st = document.querySelector('.stage').getBoundingClientRect();
  ring.style.left = (m.x - st.left) + 'px'; ring.style.top = (m.y - st.top) + 'px'; ring.classList.add('show');
  const d = Math.hypot(food.drag.x - m.x, food.drag.y - m.y); ring.classList.toggle('near', d < 60);
}
function startFoodDrag(ev, f, btn) {
  if (!sim.sc?.food || food.ml >= STOMACH_LIMIT) { if (food.ml >= STOMACH_LIMIT) flashFoodHint('O estômago está no limite: não cabe mais comida'); return; }
  ev.preventDefault();
  if (!food.flags.cefalica) { foodPhase('cefalica'); food.ceph = 1; cephalicFlows(); }
  const el = document.createElement('div'); el.className = 'food-drag'; el.textContent = f.em; document.body.appendChild(el);
  food.drag = { f, el, x: ev.clientX, y: ev.clientY }; moveDrag(ev); controls.enabled = false;
}
function moveDrag(ev) { const d = food.drag; if (!d) return; d.x = ev.clientX; d.y = ev.clientY; d.el.style.left = d.x + 'px'; d.el.style.top = d.y + 'px'; updateMouthRing(); }
window.addEventListener('pointermove', moveDrag);
window.addEventListener('pointerup', () => {
  const d = food.drag; if (!d) return; food.drag = null; controls.enabled = true; updateMouthRing();
  const m = mouthScreen(); const dist = Math.hypot(d.x - m.x, d.y - m.y);
  // aceita se soltar perto da boca (ou sobre a cabeça, abaixo dos olhos)
  let ok = dist < 60;
  if (!ok) { const h = hitSkin({ clientX: d.x, clientY: d.y }); if (h && h.p.y > REF.chin - 0.01 && h.p.y < EYES.L[1] - 0.02 && Math.abs(h.p.x) < 0.05 && h.p.z > 0) ok = true; }
  if (ok && eatFood(d.f)) { d.el.style.transition = 'all .35s ease-in'; d.el.style.left = m.x + 'px'; d.el.style.top = m.y + 'px'; d.el.style.transform = 'translate(-50%,-50%) scale(.1)'; d.el.style.opacity = '0'; setTimeout(() => d.el.remove(), 380); }
  else { if (!ok) flashFoodHint('Solte a comida sobre a boca'); d.el.style.transition = 'opacity .25s'; d.el.style.opacity = '0'; setTimeout(() => d.el.remove(), 260); }
});
{
  const box = $('#foodItems');
  for (const f of FOODS) {
    const b = document.createElement('button'); b.className = 'food-it'; b.title = `${f.nome}: ${f.kcal} kcal, ${f.ml} mL. Arraste até a boca`;
    b.innerHTML = `<span class="em">${f.em}</span>`;
    b.addEventListener('pointerdown', (ev) => startFoodDrag(ev, f, b)); box.appendChild(b);
  }
  $('#btnFoodReset').addEventListener('click', () => startScenario('comida'));
}
// ======================= CHOQUE: TASER (dardos, disparos, força muscular) =======================
const TASER_CURSOR = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34"><path d="M2 14h20l4 3h6v6h-8l-2 9h-6l1-9H2z" fill="#F2C200" stroke="#1D2433" stroke-width="1.4" stroke-linejoin="round"/><rect x="4" y="16" width="10" height="3" fill="#1D2433"/><circle cx="2" cy="16" r="1.6" fill="#D7263D"/></svg>')}") 1 16, crosshair`;
const shock = { mode: false, active: true, n: 0, trains: [], busy: 0, trace: [], group: new THREE.Group(), probes: null, arcs: [], trans: false, flags: {}, dead: false };
bodyRoot.add(shock.group);
const dartMat = new THREE.MeshStandardMaterial({ color: '#9AA3AF', metalness: 0.7, roughness: 0.3 });
const markMat = new THREE.MeshBasicMaterial({ color: '#B42318' });
const twitch = (x) => (x > 0 ? (x / 0.08) * Math.exp(1 - x / 0.08) : 0);
const sat = (r) => 1 - Math.exp(-0.9 * r);
const TASER_PULSES = Array.from({ length: 95 }, (_, i) => i / 19);
function stageInfo(n) {
  if (n <= 5) return { ...SHOCK_STAGES[n], pulses: SHOCK_STAGES[n].pulses };
  const fat = 1 - Math.min(0.45, (n - 5) * 0.035);
  return { nome: `${n}º disparo`, sub: 'Ciclo de 5 s a 19 pulsos/s', tipo: 'Contração sub-tetânica (19 Hz)', rec: 'Zona de captura', force: Math.round(88 * fat), pulses: TASER_PULSES };
}
function stagePeak(pulses) { let m = 0; for (let x = 0; x < 5.5; x += 0.01) { let r = 0; for (const p of pulses) r += twitch(x - p); m = Math.max(m, sat(r)); } return m; }
const PEAK_T = stagePeak(TASER_PULSES);
SHOCK_STAGES.forEach((st) => { if (st) st.peak = stagePeak(st.pulses); });
function forceAt(t) {
  let F = 0;
  for (const tr of shock.trains) {
    const st = tr.st; let r = 0; for (const p of st.pulses) { const x = t - tr.t0 - p; if (x > 0 && x < 1.2) r += twitch(x); }
    let f = st.force * sat(r) / (tr.n <= 5 ? st.peak : PEAK_T);
    if (tr.n === 5) f *= 1 - 0.12 * Math.min(1, Math.max(0, (t - tr.t0 - 0.6) / 0.8));
    F = Math.max(F, f);
  }
  return F;
}
function setShockMode(on) { shock.mode = on; shock.group.visible = on; $('#shockTools').classList.toggle('show', on); $('#shockCard').classList.toggle('show', on); if (on) renderer.domElement.style.cursor = shock.active ? TASER_CURSOR : 'grab'; updateShockUI(); }
function resetShock() {
  shock.n = 0; shock.trains = []; shock.busy = 0; shock.trace = []; shock.trans = false; shock.flags = {}; shock.dead = false; shock.active = true; shock.probes = null;
  muscleU.value = 0; zoneA.value.set(0, -9, 0); zoneB.value.set(0, -9, 0);
  while (shock.group.children.length) shock.group.remove(shock.group.children[0]); shock.arcs = []; shock.flash = 0;
  if ($('#shockCount')) updateShockUI();
}
const ACID = ['Ausente', 'Leve', 'Moderada', 'Grave'], KLV = ['Normal', 'Elevado', 'Muito elevado'], CKL = ['Normal', 'Elevada', 'Lesão muscular', 'Rabdomiólise'];
function updateShockUI() {
  const n = shock.n; const st = n ? stageInfo(n) : null; const ts = n ? taserStage(n, shock.trans) : null;
  $('#shockCount').textContent = `${n}`;
  const b = $('#btnShock'); b.disabled = shock.busy > 0 || shock.dead; b.classList.toggle('active', shock.active && !shock.dead);
  b.querySelector('b').textContent = shock.dead ? 'Parada cardíaca' : shock.busy > 0 ? 'Disparando…' : 'Taser';
  b.querySelector('small').textContent = shock.dead ? 'Reinicie para repetir' : shock.busy > 0 ? `${n}º disparo em curso` : shock.active ? `Clique no corpo · ${n + 1}º disparo` : 'Clique para ativar';
  $('#skType').textContent = st ? st.tipo : '—'; $('#skRec').textContent = st ? st.rec : '—';
  $('#skHR').textContent = ts ? `72 → ${ts.hr} bpm` : '72 bpm';
  $('#skExp').textContent = `${ts ? ts.E : 0} s`;
  const set = (id, txt, l) => { const e = $(id); e.textContent = txt; e.className = 'chipv l' + l; };
  set('#skAcid', ACID[ts ? ts.acid : 0], ts ? ts.acid : 0); set('#skK', KLV[ts ? ts.k : 0], ts ? ts.k : 0); set('#skCK', CKL[ts ? ts.ck : 0], ts ? ts.ck : 0);
  set('#skTrans', shock.trans ? 'Sobre o coração' : shock.probes ? 'Longe do coração' : '—', shock.trans ? 3 : 0);
}
function placeProbes(h) {
  // 1º dardo no ponto clicado; 2º dardo ~20 cm abaixo (abertura típica dos dardos)
  const p1 = h.p.clone(); const rc = new THREE.Raycaster(); rc.firstHitOnly = true; let p2 = null, n2 = null;
  for (const [dy, dx] of [[-0.2, 0], [-0.14, 0.04], [0.2, 0], [0, 0.15], [0, -0.15]]) {
    const o = bodyRoot.localToWorld(p1.clone().add(new THREE.Vector3(dx, dy, 0)).addScaledVector(h.n, 0.25));
    rc.set(o, h.n.clone().negate()); rc.far = 0.6; const hh = rc.intersectObject(skin, false)[0];
    if (hh) { p2 = bodyRoot.worldToLocal(hh.point.clone()); n2 = hh.face.normal.clone(); break; }
  }
  if (!p2) { p2 = p1.clone().add(new THREE.Vector3(0, -0.12, 0)); n2 = h.n.clone(); }
  // marcas de queimadura nos pontos de contato (sem dardos/fios)
  for (const [p, n] of [[p1, h.n], [p2, n2]]) {
    const mk = new THREE.Mesh(new THREE.CircleGeometry(0.003, 14), markMat); mk.position.copy(p).addScaledVector(n, 0.0009); mk.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); shock.group.add(mk);
  }
  shock.probes = { a: p1, b: p2, na: h.n.clone(), nb: n2.clone() };
  zoneA.value.copy(p1); zoneB.value.copy(p2);
  const hc = new THREE.Vector3(...HEART_CENTER); const ab = p2.clone().sub(p1); const t = THREE.MathUtils.clamp(hc.clone().sub(p1).dot(ab) / ab.lengthSq(), 0, 1);
  const q = p1.clone().add(ab.multiplyScalar(t)); const dist = Math.hypot(q.x - hc.x, q.y - hc.y);
  return dist < 0.085 && Math.max(p1.y, p2.y) > 1.15 && Math.min(p1.y, p2.y) < 1.42;
}
renderer.domElement.addEventListener('pointerdown', (ev) => {
  if (!shock.mode || !shock.active || shock.busy > 0 || shock.dead || ev.button !== 0) return;
  const h = hitSkin(ev); if (!h) return; controls.enabled = false; shock.pending = h;
}, { capture: true });
window.addEventListener('pointerup', () => { if (!shock.pending) return; const h = shock.pending; shock.pending = null; controls.enabled = true; fireTaser(h); });
function fireTaser(h) {
  if (!sim.sc) return;
  const trans = placeProbes(h); const firstTrans = trans && !shock.trans; if (trans) shock.trans = true;
  shock.n++; const n = shock.n; const st = stageInfo(n); const ts = sim.t - STIM_AT; const sc = sim.sc; const tg = taserStage(n, shock.trans);
  shock.trains.push({ n, st, t0: sim.t }); shock.busy = Math.max(1.4, n <= 5 ? (st.pulses[st.pulses.length - 1] || 0) + 0.9 : 5.2);
  sc.keys.push([ts, vals.sns, vals.pns, vals.hr], [ts + 2.5, tg.sns, tg.pns, tg.hr]);
  sc.events.push([ts, n <= 5 ? SHOCK_STAGES[n].nome.replace('estímulo', 'disparo') : `${n}º disparo`]);
  if (n <= 5) {
    sc.phases.push([ts, `${n}º disparo: ${st.sub.toLowerCase()}`, `${st.txt}<ul class="d-list"><li><b>Tipo de resposta:</b> ${st.tipo}.</li><li><b>Frequência cardíaca:</b> ${st.hrTxt}</li></ul>${n === 5 ? SHOCK_EXPLAIN : ''}`, st.snsT, st.pnsT]);
  } else {
    sc.phases.push([ts, `${n}º disparo: exposição acumulada de ${tg.E} s`, `Novo ciclo de 5 s a 19 pulsos por segundo: contração muscular involuntária na região entre os dois pontos de contato, dor intensa e liberação de catecolaminas. Frequência cardíaca estimada: ${tg.hr} bpm.`, 'Ativação simpática crescente (dor, estresse, catecolaminas).', 'Tônus vagal progressivamente reduzido.']);
  }
  for (const th of [15, 35, 60, 70]) if (tg.E >= th && !shock.flags[th]) { shock.flags[th] = 1; const [t1, t2] = TASER_PHASES[th]; sc.phases.push([ts, t1, t2, 'Ativação simpática elevada.', 'Tônus vagal reduzido.']); if (th >= 35) sc.events.push([ts, t1]); }
  if (firstTrans) { const [t1, t2] = TASER_PHASES.trans; sc.phases.push([ts, t1, t2, 'Ativação simpática pelo estresse e pela dor.', 'Tônus vagal reduzido.']); sc.events.push([ts, 'Disparo sobre o coração']); }
  sim.viewPhase = null; renderDescription();
  $('#simStatus').textContent = `${n}º disparo`; $('#simStatus').className = 'sim-status live';
  // vias: motora (nervo mais próximo → músculos), sensitiva (→ córtex), simpática (→ coração e adrenais)
  const mid = shock.probes.a.clone().lerp(shock.probes.b, 0.5);
  let best = null;
  for (const base of NOCI) for (const sd of ['L', 'R']) { const cv = nerveCurves[base + sd]; if (!cv) continue; for (let i = 0; i <= 50; i++) { const t = i / 50; const d = cv.getPointAt(t).distanceTo(mid); if (!best || d < best.d) best = { d, id: base + sd, base, sd, t }; } }
  spawnFlow([['p', shock.probes.a.toArray()], ['n', best.id, best.t, Math.min(1, best.t + 0.15)]], 'mot', 0.6);
  const route = [['p', mid.toArray()], ['n', best.id, best.t, 0]]; let base = best.base;
  while (PROX[base]) { const nb = PROX[base]; route.push(['n', nb + best.sd, 1, 0]); base = nb; }
  const endY = (nerveCurves[base + best.sd] || nerveCurves[best.id]).getPointAt(0).y; const contra = best.sd === 'L' ? 'R' : 'L';
  spawnFlow(route, 'aff', 1.2);
  setTimeout(() => spawnFlow([['cord', endY, 1.58], ['c', 'medulla'], ['c', 'thalamus' + contra], ['c', 'cortex' + contra]], 'cns', 1.0), 1150);
  setTimeout(() => { for (const s2 of ['L', 'R']) spawnFlow([['c', 'hypothalamus'], ['c', 'medulla'], ['cord', 1.58, LEVEL_T2], ['n', 'cadeiaSimpatica' + s2, 0.2, 0.27], ['n', 'cardiacoSimp' + s2, 0, 1]], 'simp', 1.4); }, 2100);
  setTimeout(() => { for (const s2 of ['L', 'R']) spawnFlow([['c', 'hypothalamus'], ['c', 'medulla'], ['cord', 1.58, LEVEL_T6], ['n', 'cadeiaSimpatica' + s2, 0.4, 0.45], ['n', 'esplancnico' + s2, 0, 1]], 'simp', 1.5); }, 2400);
  updateShockUI();
}
const boltMat = new THREE.MeshBasicMaterial({ color: '#FFB300', transparent: true, depthTest: false, depthWrite: false });
const boltCore = new THREE.MeshBasicMaterial({ color: '#FFF4A8', transparent: true, depthTest: false, depthWrite: false });
const shockLight = new THREE.PointLight('#FFD23F', 0, 1.4, 1.6); bodyRoot.add(shockLight);
const shockGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#FFD84A', transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
shockGlow.renderOrder = 30; shockGlow.visible = false; bodyRoot.add(shockGlow);
function boltPts(a, b, rough, depth) {
  let pts = [a.clone(), b.clone()];
  for (let d = 0; d < depth; d++) {
    const nx = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i]; const L = p.distanceTo(q);
      const m = p.clone().lerp(q, 0.5).add(new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(L * rough));
      nx.push(m, q);
    }
    pts = nx;
  }
  return pts;
}
function addBolt(pts, r, life) {
  const cv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1);
  for (const [mat, rr] of [[boltMat, r], [boltCore, r * 0.4]]) {
    const m = new THREE.Mesh(new THREE.TubeGeometry(cv, pts.length * 2, rr, 4, false), mat);
    m.renderOrder = 32; m.userData.life = life; shock.group.add(m); shock.arcs.push(m);
  }
}
function sparkArc() {
  if (!shock.probes) return;
  const { a, b, na, nb } = shock.probes;
  const A = a.clone().addScaledVector(na, 0.012), B = b.clone().addScaledVector(nb || na, 0.012);
  // raio principal entre os dois pontos de contato
  addBolt(boltPts(A, B, 0.55, 4), 0.0032, 0.11);
  // ramificações saindo dos pontos de contato
  for (const [p, n] of [[A, na], [B, nb || na]]) for (let i = 0; i < 3; i++) {
    const e = p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.14, (Math.random() - 0.5) * 0.14, (Math.random() - 0.5) * 0.04)).addScaledVector(n, 0.02 + Math.random() * 0.05);
    addBolt(boltPts(p, e, 0.7, 3), 0.0016, 0.08);
  }
  shock.flash = 1;
}
function updateShock(dt) {
  if (!shock.mode) { muscleU.value = 0; return; }
  const t = sim.t; const F = forceAt(t);
  muscleU.value = F / 100;
  for (const tr of shock.trains) { tr.k = tr.k || 0; while (tr.k < tr.st.pulses.length && t - tr.t0 >= tr.st.pulses[tr.k]) { tr.k++; if (tr.k % 2 || tr.n <= 5) sparkArc(); } }
  for (let i = shock.arcs.length - 1; i >= 0; i--) { const a = shock.arcs[i]; a.userData.life -= dt; if (a.userData.life <= 0) { shock.group.remove(a); a.geometry.dispose(); shock.arcs.splice(i, 1); } }
  if (shock.busy > 0 && !sim.paused) { shock.sparkT = (shock.sparkT || 0) - dt; if (shock.sparkT <= 0) { shock.sparkT = 0.06 + Math.random() * 0.05; sparkArc(); } }
  shock.flash = Math.max(0, (shock.flash || 0) - dt * 7);
  const on = shock.busy > 0 && shock.probes; const fl = on ? Math.max(shock.flash, 0.25 + 0.2 * Math.random()) : shock.flash;
  if (shock.probes) { const mid = shock.probes.a.clone().lerp(shock.probes.b, 0.5).addScaledVector(shock.probes.na, 0.06); shockLight.position.copy(mid); shockGlow.position.copy(mid); }
  shockLight.intensity = fl * 3.2; shockGlow.visible = fl > 0.02; shockGlow.material.opacity = Math.min(0.8, fl * 0.8); shockGlow.scale.setScalar(0.1 + 0.08 * fl);
  $('#shockFlash').style.opacity = Math.min(0.7, fl * 0.6);
  if (shock.busy > 0 && !sim.paused) { shock.busy -= dt; if (shock.busy <= 0) { shock.busy = 0; checkTaserArrest(); updateShockUI(); } }
  if (!sim.paused) { shock.trace.push([t, F]); while (shock.trace.length && t - shock.trace[0][0] > 6) shock.trace.shift(); }
  $('#skForce').textContent = Math.round(F) + '%';
  drawForce();
}
function checkTaserArrest() {
  if (!shock.n || shock.dead) return; const tg = taserStage(shock.n, shock.trans);
  if (tg.rhythm === 'vf') {
    shock.dead = true; const ts = sim.t - STIM_AT; const [t1, t2] = TASER_PHASES.vf;
    sim.sc.keys.push([ts, vals.sns, vals.pns, vals.hr], [ts + 6, 10, 5, 0]);
    sim.sc.phases.push([ts, t1, t2, 'Falência.', 'Falência.']); sim.sc.events.push([ts, 'Fibrilação ventricular']); sim.viewPhase = null; renderDescription();
    $('#simStatus').textContent = 'Parada cardíaca'; $('#simStatus').className = 'sim-status done'; renderer.domElement.style.cursor = 'grab';
  }
}
function drawForce() {
  const cv = $('#forceCv'); const r = cv.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
  const g = cv.getContext('2d'); const W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
  g.strokeStyle = '#EEF1F4'; g.lineWidth = dpr; for (const v of [0.25, 0.5, 0.75]) { g.beginPath(); g.moveTo(0, H - v * H); g.lineTo(W, H - v * H); g.stroke(); }
  if (!shock.trace.length) return; const t1 = shock.trace[shock.trace.length - 1][0];
  g.strokeStyle = '#C2262E'; g.lineWidth = 1.8 * dpr; g.beginPath();
  shock.trace.forEach(([t, F], i) => { const x = W - ((t1 - t) / 6) * W, y = H - 2 * dpr - (F / 100) * (H - 4 * dpr); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
}
// ---------- ambiente escuro e luminária (aba Luz) ----------
const lamp = new THREE.Group(); scene.add(lamp);
const lampPos = new THREE.Vector3(-0.2, 1.77, (EYES.L[2] + 0.3));
const eyeMid = new THREE.Vector3((EYES.L[0] + EYES.R[0]) / 2, EYES.L[1], EYES.L[2] + 0.01);
const spot = new THREE.SpotLight(0xfff3dc, 0, 2.5, 0.42, 0.6, 1.2); spot.position.copy(lampPos); spot.target.position.copy(eyeMid); scene.add(spot, spot.target);
const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff1cc, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); lampGlow.position.copy(lampPos); lamp.add(lampGlow);
const beamLen = lampPos.distanceTo(eyeMid);
const beamGeo = new THREE.ConeGeometry(0.11, beamLen, 40, 1, true); beamGeo.translate(0, -beamLen / 2, 0);
const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uO: { value: 0 }, uL: { value: beamLen } },
  vertexShader: 'varying float vT; uniform float uL; void main(){ vT = -position.y / uL; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'varying float vT; uniform float uO; void main(){ gl_FragColor = vec4(1.0,0.93,0.75, uO * (1.0 - vT) * (1.0 - vT) * 0.55); }' });
const beam = new THREE.Mesh(beamGeo, beamMat); beam.position.copy(lampPos); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), eyeMid.clone().sub(lampPos).normalize()); lamp.add(beam);
let darkF = 0, roomF = 1, lampF = 0;
function updateLighting(dt) {
  const isLuz = sim.id === 'luz'; const sc = sim.sc; const ts = sc ? sim.t - STIM_AT : -1;
  darkF += ((isLuz ? 1 : 0) - darkF) * (1 - Math.exp(-dt / 0.5));
  const room = isLuz ? (sc && ts >= 0 ? sc.room : 0.22) : 1; roomF += (room - roomF) * (1 - Math.exp(-dt / 0.6));
  const lt = isLuz && sc && ts >= 0 ? sc.lamp : 0; lampF += (lt - lampF) * (1 - Math.exp(-dt / 0.35));
  const f = 1 - darkF * (1 - roomF);
  for (const [l, b] of ROOM_LIGHTS) l.intensity = b * f;
  scene.environmentIntensity = 0.55 * f;
  spot.intensity = lampF * 9; lamp.visible = lampF > 0.01;
  lampGlow.material.opacity = Math.min(1, lampF * 1.4); lampGlow.scale.setScalar(0.04 + lampF * 0.16);
  beamMat.uniforms.uO.value = lampF;
  $('#glare').style.opacity = Math.max(0, lampF - 0.55) * 0.75;
  $('.stage').classList.toggle('dark', darkF > 0.5);
}
// atividade tônica de fundo (pulsos ambientes)
let tonicV = 0, tonicS = 0;
function tonic(dt) {
  tonicV += dt * (vals.pns / 62) * 0.45; tonicS += dt * Math.max(0, (vals.sns - 38) / 50) * 0.9;
  const ambOk = !(state.skinOn && state.skinOpacity > 0.6) && vals.rhythm !== 'asystole' && vals.rhythm !== 'vf';
  if (!ambOk) { tonicV = Math.min(tonicV, 1); tonicS = Math.min(tonicS, 1); return; }
  if (tonicV > 1) { tonicV = 0; spawnFlow([['c', 'medulla'], ['n', 'vagoR', 0, 0.62]], 'para', 1.6, { ambient: true }); }
  if (tonicS > 1) { tonicS = 0; const s = Math.random() < 0.5 ? 'L' : 'R'; spawnFlow([['n', 'cadeiaSimpatica' + s, 0.3, 0.4], ['n', 'cardiacoSimp' + s, 0, 1]], 'simp', 0.9, { ambient: true }); }
}

// ======================= ECG =======================
const ecg = { cv: $('#ecg'), ctx: null, buf: null, head: 0, sr: 200, win: 4.2, beats: [], nextR: 0.5, tSig: 0, lastBeatFlag: 0 };
function ecgSize() {
  const r = ecg.cv.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1);
  ecg.cv.width = Math.max(10, r.width * dpr); ecg.cv.height = Math.max(10, r.height * dpr); ecg.ctx = ecg.cv.getContext('2d'); ecg.dpr = dpr;
  const n = Math.round(ecg.sr * ecg.win); if (!ecg.buf || ecg.buf.length !== n) { ecg.buf = new Float32Array(n).fill(NaN); ecg.head = 0; }
}
function ecgSample(t) {
  let v = 0;
  for (const b of ecg.beats) {
    const d = t - b.t; if (d < -0.35 || d > 0.7) continue;
    const tp = 0.4 * Math.sqrt(b.rr) - 0.1;
    const G = (c, w, a) => a * Math.exp(-((d - c) ** 2) / (2 * w * w));
    if (b.pvc) v += G(0.01, 0.035, 1.15) + G(0.09, 0.03, -0.35) + G(0.3, 0.06, -0.35);
    else v += G(-0.16, 0.022, 0.13) + G(-0.028, 0.008, -0.12) + G(0, 0.0095, 1.05) + G(0.026, 0.01, -0.24) + G(tp, 0.045, 0.3) + (vals.core < 33.5 ? G(0.05, 0.014, Math.min(0.45, (33.5 - vals.core) * 0.08)) : 0);
  }
  if (vals.rhythm === 'vf') v += 0.32 * Math.sin(2 * Math.PI * 5.3 * t + 1.4 * Math.sin(2 * Math.PI * 0.6 * t)) * (0.55 + 0.45 * Math.sin(2 * Math.PI * 0.27 * t));
  return v + (Math.random() - 0.5) * (0.012 + 0.09 * ((vals.tremor || 0) / 100));
}
function ecgAdvance(dt) {
  const n = Math.round(dt * ecg.sr);
  for (let i = 0; i < n; i++) {
    ecg.tSig += 1 / ecg.sr;
    const rh = vals.rhythm;
    if (rh === 'vf' || rh === 'asystole') { ecg.nextR = Math.max(ecg.nextR, ecg.tSig + 0.4); }
    else if (ecg.tSig >= ecg.nextR - 0.35 && !ecg.beats.find((b) => b.t === ecg.nextR)) {
      let rr = 60 / Math.max(35, vals.hrShow || 70); let pvc = false;
      if (rh === 'irregular') { rr *= 0.65 + Math.random() * 0.7; pvc = Math.random() < 0.3; }
      ecg.beats.push({ t: ecg.nextR, rr, pvc }); ecg.nextR += rr;
      if (ecg.beats.length > 4) ecg.beats.shift();
    }
    const last = ecg.beats.find((b) => Math.abs(ecg.tSig - b.t) < 0.5 / ecg.sr);
    if (last) beat();
    ecg.buf[ecg.head] = ecgSample(ecg.tSig); ecg.head = (ecg.head + 1) % ecg.buf.length;
    for (let g = 1; g <= 12; g++) ecg.buf[(ecg.head + g) % ecg.buf.length] = NaN;
  }
}
function ecgDraw() {
  const { ctx, cv } = ecg; if (!ctx) return; const W = cv.width, H = cv.height, dpr = ecg.dpr;
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(217,58,74,0.08)'; ctx.lineWidth = 1;
  const step = 10 * dpr;
  for (let x = 0; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(217,58,74,0.16)';
  for (let x = 0; x < W; x += step * 5) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  const n = ecg.buf.length; const mid = H * 0.62, amp = H * 0.48;
  ctx.strokeStyle = '#D93A4A'; ctx.lineWidth = 1.7 * dpr; ctx.lineJoin = 'round'; ctx.beginPath();
  let pen = false;
  for (let i = 0; i < n; i++) {
    const v = ecg.buf[i]; const x = (i / (n - 1)) * W;
    if (Number.isNaN(v)) { pen = false; continue; }
    const y = mid - v * amp; if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const hx = (ecg.head / (n - 1)) * W; const hv = ecg.buf[(ecg.head - 1 + n) % n];
  if (!Number.isNaN(hv)) { ctx.fillStyle = '#D93A4A'; ctx.beginPath(); ctx.arc(hx, mid - hv * amp, 2.6 * dpr, 0, Math.PI * 2); ctx.fill(); }
}
let beatPulse = 0;
function beat() { beatPulse = 1; const ic = $('#heartIcon'); ic.classList.remove('beat'); void ic.offsetWidth; ic.classList.add('beat'); }

// ======================= GRÁFICO =======================
const chart = { cv: $('#chart'), ctx: null, tip: $('#chartTip'), leg: $('#evLegend'), evKey: '', hover: -1, markers: [] };
function chartSize() { const r = chart.cv.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1); chart.cv.width = Math.max(10, r.width * dpr); chart.cv.height = Math.max(10, r.height * dpr); chart.ctx = chart.cv.getContext('2d'); chart.dpr = dpr; }
function updateEvLegend(items) {
  const key = items.map((it) => `${it.idx}:${it.label}`).join('|');
  if (key === chart.evKey) return;
  chart.evKey = key;
  if (!chart.leg) return;
  if (!items.length) { chart.leg.innerHTML = ''; chart.leg.classList.remove('show'); return; }
  chart.leg.innerHTML = '';
  for (const it of items) {
    const sp = document.createElement('span');
    if (it.isStim) sp.className = 'stim';
    sp.dataset.idx = String(it.idx);
    const b = document.createElement('b'); b.textContent = String(it.num);
    sp.appendChild(b);
    sp.appendChild(document.createTextNode(it.label));
    sp.addEventListener('mouseenter', () => { chart.hover = it.idx; });
    sp.addEventListener('mouseleave', () => { if (chart.hover === it.idx) chart.hover = -1; });
    chart.leg.appendChild(sp);
  }
  chart.leg.classList.add('show');
}
chart.cv.addEventListener('mousemove', (e) => {
  if (!chart.markers.length || !chart.dpr) return;
  const r = chart.cv.getBoundingClientRect();
  const mx = (e.clientX - r.left) * chart.dpr, my = (e.clientY - r.top) * chart.dpr;
  let best = -1, bestD = 18 * chart.dpr;
  for (const mk of chart.markers) {
    const dBadge = Math.hypot(mx - mk.bx, my - mk.by);
    const dLine = my >= mk.by ? Math.abs(mx - mk.x) : 1e9;
    const d = Math.min(dBadge, dLine < 8 * chart.dpr ? dLine + 4 * chart.dpr : 1e9);
    if (d < bestD) { bestD = d; best = mk.idx; }
  }
  chart.hover = best;
  if (chart.tip) {
    const mk = best >= 0 ? chart.markers.find((m) => m.idx === best) : null;
    if (mk) {
      const tSec = Math.max(0, mk.t);
      const tFmt = tSec >= 120 ? `${(tSec / 60).toFixed(1).replace('.', ',')} min` : `${tSec.toFixed(tSec % 1 ? 1 : 0).replace('.', ',')}s`;
      chart.tip.textContent = `${mk.num} · ${mk.label} (${tFmt})`;
      const hw = chart.tip.offsetWidth / 2 + 6;
      const tipX = Math.min(Math.max(mk.bx / chart.dpr, hw), Math.max(hw, r.width - hw));
      chart.tip.style.left = `${tipX}px`;
      chart.tip.style.top = `${mk.by / chart.dpr + 9}px`;
      chart.tip.classList.add('show');
    } else chart.tip.classList.remove('show');
  }
  if (chart.leg) chart.leg.querySelectorAll('span').forEach((s) => s.classList.toggle('hi', Number(s.dataset.idx) === best));
});
chart.cv.addEventListener('mouseleave', () => {
  chart.hover = -1;
  if (chart.tip) chart.tip.classList.remove('show');
  if (chart.leg) chart.leg.querySelectorAll('span.hi').forEach((s) => s.classList.remove('hi'));
});
function chartDraw() {
  const VT = sim.sc?.interactive ? Math.min(SIM_TOTAL, Math.max(60, Math.ceil(sim.t * 1.12 / 10) * 10)) : SIM_TOTAL;
  const TS = [5, 10, 15, 30, 60, 120, 300].find((k) => VT / k <= 9) || 600;
  const { ctx, cv, dpr } = chart; if (!ctx) return; const W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  const m = { l: 42 * dpr, r: 14 * dpr, t: 22 * dpr, b: 22 * dpr };
  const pw = Math.max(10, W - m.l - m.r), ph = Math.max(18 * dpr, H - m.t - m.b);
  const X = (t) => m.l + (t / VT) * pw;
  const Y = (v) => m.t + ph - (v / 100) * ph;
  const phCss = ph / dpr;
  const yTicks = phCss >= 70 ? [0, 25, 50, 75, 100] : phCss >= 36 ? [0, 50, 100] : [0, 100];
  ctx.font = `${10.5 * dpr}px Inter, system-ui, sans-serif`; ctx.textBaseline = 'middle';
  for (const v of yTicks) {
    ctx.strokeStyle = v === 0 ? '#D5DAE1' : '#EEF1F4'; ctx.lineWidth = dpr; ctx.beginPath(); ctx.moveTo(m.l, Y(v)); ctx.lineTo(W - m.r, Y(v)); ctx.stroke();
    ctx.fillStyle = '#98A2B0'; ctx.textAlign = 'right'; ctx.fillText(String(v), m.l - 7 * dpr, Y(v));
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let t = 0; t <= VT; t += TS) { ctx.fillStyle = '#98A2B0'; ctx.fillText(t >= 120 && TS >= 30 ? (t / 60) + ' min' : t + 's', X(t), m.t + ph + 6 * dpr); }
  const yTitle = phCss >= 92 ? 'Índice de atividade' : phCss >= 54 ? 'Atividade' : '';
  if (yTitle) {
    ctx.save();
    ctx.font = `${10 * dpr}px Inter, system-ui, sans-serif`;
    const lw = ctx.measureText(yTitle).width;
    const cy = Math.min(Math.max(m.t + ph / 2, lw / 2 + 4 * dpr), H - lw / 2 - 4 * dpr);
    ctx.translate(11 * dpr, cy); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#98A2B0'; ctx.fillText(yTitle, 0, 0);
    ctx.restore();
  }
  if (!sim.sc) { chart.markers = []; chart.hover = -1; if (chart.tip) chart.tip.classList.remove('show'); updateEvLegend([]); return; }
  ctx.fillStyle = 'rgba(152,162,176,0.07)'; ctx.fillRect(m.l, m.t, Math.max(0, X(STIM_AT) - m.l), ph);
  // eventos com marcadores numerados compactos (sem roubar altura do gráfico)
  const ev = sim.sc.events; const ts = sim.t - STIM_AT;
  const visible = [];
  ctx.font = `600 ${9.5 * dpr}px Inter, system-ui, sans-serif`;
  ev.forEach(([t, label], i) => {
    if (ts < t) return;
    const num = visible.length + 1;
    const x = X(STIM_AT + t);
    const isStim = i === 0;
    const bw = Math.max(15 * dpr, ctx.measureText(String(num)).width + 8 * dpr);
    visible.push({ idx: i, num, t, x, bx: Math.min(Math.max(x, m.l + bw / 2), W - m.r - bw / 2), by: 10 * dpr, bw, label, isStim });
  });
  const gap = 3 * dpr;
  for (let i = 1; i < visible.length; i++) {
    const p = visible[i - 1], c = visible[i];
    const minX = p.bx + (p.bw + c.bw) / 2 + gap;
    if (c.bx < minX) c.bx = minX;
  }
  if (visible.length) {
    const last = visible[visible.length - 1];
    const maxR = W - m.r - last.bw / 2;
    if (last.bx > maxR) {
      last.bx = maxR;
      for (let i = visible.length - 2; i >= 0; i--) {
        const c = visible[i], n = visible[i + 1];
        const maxX = n.bx - (c.bw + n.bw) / 2 - gap;
        if (c.bx > maxX) c.bx = Math.max(m.l + c.bw / 2, maxX);
      }
    }
  }
  chart.markers = visible;
  updateEvLegend(visible);
  const bh = 15 * dpr;
  for (const mk of visible) {
    const hi = chart.hover === mk.idx;
    ctx.strokeStyle = mk.isStim ? '#D93A4A' : hi ? '#1D2433' : 'rgba(80,90,105,0.45)';
    ctx.lineWidth = (mk.isStim ? 1.6 : hi ? 1.5 : 1) * dpr;
    ctx.setLineDash(mk.isStim || hi ? [] : [4 * dpr, 4 * dpr]);
    ctx.beginPath();
    ctx.moveTo(mk.bx, mk.by + bh / 2);
    if (Math.abs(mk.bx - mk.x) > 1 * dpr) ctx.lineTo(mk.x, m.t + 2 * dpr);
    ctx.lineTo(mk.x, m.t + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    const bx0 = mk.bx - mk.bw / 2, by0 = mk.by - bh / 2;
    ctx.fillStyle = mk.isStim ? '#D93A4A' : hi ? '#1D2433' : '#475467';
    roundRect(ctx, bx0, by0, mk.bw, bh, bh / 2); ctx.fill();
    if (hi) { ctx.strokeStyle = mk.isStim ? '#B42318' : '#101828'; ctx.lineWidth = 1.4 * dpr; ctx.stroke(); }
    ctx.fillStyle = '#FFFFFF'; ctx.font = `600 ${9.5 * dpr}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(mk.num), mk.bx, mk.by + 0.5 * dpr);
  }
  // séries
  const series = [[1, '#EA7317'], [2, '#1F9D63']];
  for (const [j, col] of series) {
    ctx.strokeStyle = col; ctx.lineWidth = 2.2 * dpr; ctx.lineJoin = 'round'; ctx.beginPath();
    sim.data.forEach((d, i) => { const x = X(d[0]), y = Y(d[j]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.stroke();
    const last = sim.data[sim.data.length - 1];
    if (last) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(last[0]), Y(last[j]), 3.4 * dpr, 0, Math.PI * 2); ctx.fill(); }
    // área suave
    if (sim.data.length > 1) {
      const g = ctx.createLinearGradient(0, m.t, 0, m.t + ph); g.addColorStop(0, col + '22'); g.addColorStop(1, col + '00');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(X(sim.data[0][0]), Y(0)); sim.data.forEach((d) => ctx.lineTo(X(d[0]), Y(d[j]))); ctx.lineTo(X(last[0]), Y(0)); ctx.closePath(); ctx.fill();
    }
  }
  // cursor de tempo
  if (sim.running) { ctx.strokeStyle = 'rgba(30,40,55,0.18)'; ctx.lineWidth = dpr; ctx.beginPath(); ctx.moveTo(X(sim.t), m.t); ctx.lineTo(X(sim.t), m.t + ph); ctx.stroke(); }
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

// ======================= PAINEL DIREITO =======================
const ICON_PAUSE = '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const ICON_PLAY = '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M7 5l12 7-12 7z" fill="currentColor"/></svg>';
function defaultText(kind, v) {
  if (kind === 'sns') return v < 42 ? 'Tônus simpático basal: organismo em repouso.' : v < 62 ? 'Ativação moderada: ajustes cardiovasculares e vasomotores.' : 'Ativação intensa: resposta de luta ou fuga.';
  return v > 55 ? 'Tônus vagal predominante: repouso e digestão; FC baixa.' : v > 35 ? 'Tônus vagal reduzido.' : 'Retirada vagal acentuada: freio cardíaco liberado.';
}
let lastUI = 0, trendState = 'Estável';
function updatePanels(now) {
  if (now - lastUI < 0.08) return; lastUI = now;
  const s = Math.round(vals.sns), p = Math.round(vals.pns), hr = Math.round(vals.hrShow);
  $('#snsVal').textContent = s + '%'; $('#pnsVal').textContent = p + '%';
  $('#snsBar').style.width = s + '%'; $('#pnsBar').style.width = p + '%';
  const sp = sim.sc ? shownPhase() : -1; const ph = sim.sc && sp >= 0 ? sim.sc.phases[sp] : null;
  $('#snsDesc').textContent = ph ? noDash(ph[3]) : defaultText('sns', s);
  $('#pnsDesc').textContent = ph ? noDash(ph[4]) : defaultText('pns', p);
  const diff = vals.sns - vals.pns; const pred = $('#predominance');
  if (vals.sns + vals.pns < 12 || vals.rhythm === 'asystole') { pred.textContent = 'Atividade autonômica ausente'; pred.className = 'pred eq'; }
  else if (Math.abs(vals.sns - BASELINE.sns) < 4 && Math.abs(vals.pns - BASELINE.pns) < 4) { pred.textContent = 'Atividade autonômica basal (repouso)'; pred.className = 'pred eq'; }
  else if (diff > 12) { pred.textContent = 'Predomínio simpático'; pred.className = 'pred simp'; }
  else if (diff < -12) { pred.textContent = 'Predomínio parassimpático'; pred.className = 'pred para'; }
  else { pred.textContent = 'Atividade relativa equilibrada'; pred.className = 'pred eq'; }
  $('#hrVal').textContent = vals.rhythm === 'vf' ? 'FV' : vals.rhythm === 'asystole' ? '0' : hr;
  $('#hrRhythm').textContent = { sinus: 'Ritmo sinusal', irregular: 'Arritmia', vf: 'Fibrilação ventricular', asystole: 'Assistolia' }[vals.rhythm] || 'Ritmo sinusal';
  $('#hrRhythm').className = 'rhythm ' + vals.rhythm;
  if ((sim.id === 'calor' || sim.id === 'frio') && sim.sc) updateSysCard();
  if (sim.id === 'luz' && sim.sc) updateEyeCard();
  // tendência (FC sem a oscilação respiratória)
  const base = vals.hr; if (!updatePanels.prev) updatePanels.prev = []; updatePanels.prev.push([now, base]); while (now - updatePanels.prev[0][0] > 2.5) updatePanels.prev.shift();
  const dlt = base - updatePanels.prev[0][1];
  const tr = dlt > 1.0 ? 'up' : dlt < -1.0 ? 'down' : 'flat';
  const tEl = $('#hrTrend'); tEl.className = 'trend ' + tr;
  tEl.innerHTML = tr === 'up' ? '▲ Aumentando' : tr === 'down' ? '▼ Diminuindo' : '● Estável';
  // fase atual
  if (sim.sc) {
    const ts = sim.t - STIM_AT; let idx = -1; sim.sc.phases.forEach((f, i) => { if (ts >= f[0]) idx = i; });
    if (idx !== sim.livePhase) { sim.livePhase = idx; renderDescription(); }
    const realNow = performance.now() / 1000;
    if (idx > sim.phase && (sim.phase < 0 || realNow - (sim.phaseAt || 0) >= PHASE_SECS)) { sim.phase++; sim.phaseAt = realNow; renderDescription(); }
    else if (idx < sim.phase) { sim.phase = idx; renderDescription(); }
    const pb = document.getElementById('phBar'); if (pb) pb.style.width = (sim.phase < sim.livePhase ? Math.min(100, (realNow - sim.phaseAt) / PHASE_SECS * 100) : 100) + '%';
    $('#simClock').textContent = `t = ${Math.max(0, sim.t).toFixed(1)} s`;
  }
}
const LVL = ['Normal', 'Atenção', 'Risco', 'Lesão', 'Falência'];
function at(list, ts) { let r = list[0][1]; for (const [t, v] of list) if (ts >= t) r = v; return r; }
function updateSysCard() {
  const sc = sim.sc; const ts = Math.max(0, sim.t - STIM_AT);
  $('#sysAmb').textContent = (sc.temp < 0 ? '−' + -sc.temp : sc.temp) + '\u00A0°C';
  $('#sysCore').textContent = vals.core.toFixed(1).replace('.', ',') + '\u00A0°C';
  $('#sysCore').className = 'v ' + (vals.core >= 40 || vals.core < 30 ? 'l3' : vals.core >= 38.5 || vals.core < 32 ? 'l2' : vals.core >= 37.5 || vals.core < 35 ? 'l1' : 'l0');
  const sw = vals.sweat; $('#sysSweatBar').style.width = Math.min(100, sw) + '%';
  const cold = sim.id === 'frio'; const tr = vals.tremor || 0;
  $('#sysTremor').textContent = tr < 4 ? (cold && sc.temp === -60 && ts > 16 ? 'Cessado (exaustão)' : 'Ausente') : tr < 30 ? 'Leve' : tr < 65 ? 'Moderado' : 'Vigoroso';
  $('#sysTremor').className = 'v ' + (tr >= 65 ? 'l2' : tr >= 30 ? 'l1' : 'l0');
  if (cold) { $('#sysSweat').textContent = sc.temp >= 25 ? 'Ausente' : 'Inibida'; $('#sysSweatBar').style.width = '0%'; } else
  $('#sysSweat').textContent = sw < 15 ? 'Baixa' : sw < 45 ? 'Moderada' : sw < 80 ? 'Alta' : sc.temp >= 60 && ts > 30 ? 'Intensa (insuficiente)' : 'Intensa';
  let st = sc.status[0]; for (const x of sc.status) if (ts >= x[0]) st = x; const sEl = $('#sysStatus'); sEl.textContent = st[1]; sEl.className = 'sys-status s' + st[2];
  const org = at(sc.organs, ts);
  for (const k of ['rins', 'gi', 'musc', 'snc', 'pele']) { if (!org[k]) continue; const [l, txt] = org[k]; const el = $('#org_' + k); el.textContent = txt; el.className = 'chipv l' + l; }
}
const PHASE_SECS = 12; // tempo mínimo de leitura de cada fase
function shownPhase() { return sim.viewPhase != null ? sim.viewPhase : sim.phase; }
function updateEyeCard() {
  const sc = sim.sc; const ts = sim.t - STIM_AT;
  $('#eyLight').textContent = ts >= 0 ? { baixa: 'Baixa', moderada: 'Moderada', alta: 'Alta' }[sc.level] : 'Escuro (base)';
  $('#eyPupil').textContent = pupilMM.toFixed(1).replace('.', ',') + '\u00A0mm';
  const st = pupilMM > 5.5 ? ['Midríase (dilatada)', 'simp'] : pupilMM < 3 ? ['Miose (contraída)', 'para'] : ['Intermediária', 'eq'];
  const e = $('#eyState'); e.textContent = st[0]; e.className = 'chipv ' + st[1];
  $('#eyMuscle').innerHTML = sc.level === 'baixa' && ts >= 0 ? 'Dilatador' : ts >= 0 ? 'Esfíncter' : '—';
  $('#eyReflex').textContent = sc.level === 'baixa' || ts < 0 ? 'Pouco ativo' : sc.level === 'alta' ? 'Máximo' : 'Ativo';
}
const noDash = (s) => (s == null ? s : String(s).replace(/\s—\s/g, ', ').replace(/—/g, ''));
function renderDescription() {
  const box = $('#descBody'); const sc = sim.sc;
  if (!sc) {
    box.innerHTML = `<p class="d-lead">Organismo em <b>repouso</b>: predomínio do tônus vagal sobre o coração, com atividade simpática basal.</p><p class="d-hint">Selecione uma sensação na barra superior para aplicar o estímulo e acompanhar o percurso do impulso nervoso, a resposta autonômica e a frequência cardíaca.</p>`;
    $('#descTitle').textContent = 'Estado atual'; return;
  }
  const live = sim.phase; const cur = shownPhase();
  const now = cur >= 0 ? sc.phases[cur] : null;
  $('#descTitle').textContent = now ? noDash(now[1]) : 'Linha de base';
  const reach = Math.max(sim.livePhase ?? -1, live);
  const steps = sc.phases.map((f, i) => `<li class="${i === cur ? 'cur' : i <= live ? 'done' : ''} ${i <= reach ? 'click' : ''}" data-ph="${i}" title="${i <= reach ? 'Clique para ler esta etapa' : 'Ainda não ocorreu'}"><span class="dot"></span><span class="ph-t">+${f[0].toFixed(1)}s</span><span class="ph-n">${noDash(f[1])}</span></li>`).join('');
  const viewing = sim.viewPhase != null;
  box.innerHTML = `
    <div class="d-meta"><span class="chip" style="--c:${STIM_COLOR[sim.id]}">${sc.nome}</span><span class="loc">${noDash(sc.local)}</span></div>
    ${viewing ? `<div class="d-view">Revendo a etapa ${cur + 1} · <a href="#" id="backLive">voltar ao momento atual</a></div>` : ''}
    <p class="d-lead">${now ? noDash(now[2]) : 'Registrando a atividade de repouso antes da aplicação do estímulo…'}</p>
    ${!viewing && sim.phase < (sim.livePhase ?? -1) ? '<div class="ph-bar"><div id="phBar"></div></div>' : ''}
    <ol class="phases">${steps}</ol>
    <details class="sci"><summary>Base fisiológica</summary><p>${noDash(sc.base)}</p>${sc.timeNote ? `<p class="note">${noDash(sc.timeNote)}</p>` : ''}<p class="note">A condução nervosa é exibida em câmera lenta para fins didáticos.</p></details>`;
  box.querySelectorAll('.phases li.click').forEach((li) => li.addEventListener('click', () => { const i = +li.dataset.ph; sim.viewPhase = i === sim.phase ? null : i; renderDescription(); updatePanels.force = true; }));
  const bl = document.getElementById('backLive'); if (bl) bl.addEventListener('click', (e) => { e.preventDefault(); sim.viewPhase = null; renderDescription(); });
}

// ======================= ABAS =======================
const TAB_ICONS = {
  choque: '<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12L13 2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  frio: '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M9.5 3.8L12 6l2.5-2.2M9.5 20.2L12 18l2.5 2.2M4.3 10.4l3.2-.9-.8-3.2M19.7 13.6l-3.2.9.8 3.2M4.3 13.6l3.2.9-.8 3.2M19.7 10.4l-3.2-.9.8-3.2"/></g>',
  corte: '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20L17.5 6.5a2.1 2.1 0 013 3L7 23"/><path d="M14 10l3 3"/><path d="M3 14c2.5-.5 4-2 5-4" stroke-dasharray="1.5 2.5"/></g>',
  luz: '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g>',
  comida: '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v7a2 2 0 0 0 4 0V2M8 2v20"/><path d="M17 22V2c-2.2 1.2-3.5 3.6-3.5 6.5V13H17"/></g>',
  calor: '<path d="M12 22c-4 0-6.5-2.7-6.5-6.3 0-3.6 2.6-5.6 3.6-8.7.5 1.6 1.4 2.6 2.4 3.2C12 7 12.5 4.3 14.2 2c.5 3.2 4.3 6.1 4.3 11.4 0 4.4-2.6 8.6-6.5 8.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
};
{
  const bar = $('#tabs');
  for (const id of ORDER) {
    const b = document.createElement('button'); b.className = 'tab'; b.dataset.id = id;
    b.innerHTML = `<svg viewBox="0 0 24 24" width="17" height="17">${TAB_ICONS[id]}</svg><span>${TAB_NAMES[id]}</span><i class="live-dot"></i>`;
    b.addEventListener('click', () => startScenario(id)); bar.appendChild(b);
  }
}
$('#btnScalpel').addEventListener('click', () => { cuts.active = !cuts.active; renderer.domElement.style.cursor = cuts.active ? SCALPEL_CURSOR : 'grab'; updateCutUI(); });
$('#btnClearCuts').addEventListener('click', () => startScenario('corte'));
$('#btnShock').addEventListener('click', () => { if (shock.busy > 0 || shock.dead) return; shock.active = !shock.active; renderer.domElement.style.cursor = shock.active ? TASER_CURSOR : 'grab'; updateShockUI(); });
$('#btnShockReset').addEventListener('click', () => startScenario('choque'));
$('#btnPause').addEventListener('click', () => {
  if (!sim.running) return; sim.paused = !sim.paused;
  $('#btnPause').innerHTML = sim.paused ? ICON_PLAY + 'Continuar' : ICON_PAUSE + 'Pausar';
  $('#simStatus').textContent = sim.paused ? 'Pausado' : 'Simulação em andamento';
});
$('#btnReplay').addEventListener('click', () => { if (sim.id && sim.sc) startScenario(sim.id, sim.temp ?? undefined); });
$('#btnPause').innerHTML = ICON_PAUSE + 'Pausar';

// ======================= LOOP =======================
function resize() {
  const r = viewport.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false); camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix();
  ecgSize(); chartSize();
}
new ResizeObserver(resize).observe(viewport);
new ResizeObserver(() => { ecgSize(); chartSize(); }).observe($('#chartWrap'));
new ResizeObserver(() => ecgSize()).observe(ecg.cv);
resize();
camera.position.set(0, HOME.target.y + 0.06, fitDist());

const clock = new THREE.Clock(); let elapsed = 0;
function frame() {
  const dt = Math.min(0.05, clock.getDelta()) * (window.__timeScale || 1); elapsed += dt;
  if (camAnim) {
    camAnim.t += dt / camAnim.dur; const u = Math.min(1, camAnim.t); const e = 1 - Math.pow(1 - u, 3);
    controls.target.lerpVectors(camAnim.fromT, camAnim.toT, e);
    // interpolação esférica em torno do alvo
    const a = camAnim.fromP.clone().sub(camAnim.fromT), b = camAnim.toP.clone().sub(camAnim.toT);
    const la = a.length(), lb = b.length(); const dir = a.normalize().lerp(b.normalize(), e);
    if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0);
    camera.position.copy(controls.target).add(dir.normalize().multiplyScalar(la + (lb - la) * e));
    if (u >= 1) camAnim = null;
  }
  controls.update();
  stepSim(dt);
  updatePhysio(dt, elapsed);
  tonic(dt);
  updateFlows(dt);
  updateLighting(dt); updateShock(dt); updateHemo(dt); updateFood(dt); updateBleeding(dt / (window.__timeScale || 1)); frameDt = dt; updateSteps(dt / (window.__timeScale || 1)); updateBodyEffects(elapsed);
  ecgAdvance(dt);
  beatPulse = Math.max(0, beatPulse - dt * 5);
  const hb = heart.userData.mesh; const s = 1 + 0.06 * Math.sin(Math.min(1, 1 - beatPulse) * Math.PI) * (beatPulse > 0 ? 1 : 0);
  const fv = vals.rhythm === 'vf' ? 1 + (Math.random() - 0.5) * 0.04 : 1;
  hb.scale.setScalar(s * fv);
  updatePanels(elapsed);
  ecgDraw(); chartDraw();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
renderDescription(); showSelected(null);
$('#loading').classList.add('hide');
frame();
{ const hh = (location.hash || '').slice(1); const ix = hh.indexOf('-'); const h0 = ix < 0 ? hh : hh.slice(0, ix); const t0 = ix < 0 ? undefined : hh.slice(ix + 1); if (VAR[h0]) { const k = h0 === 'luz' ? t0 : t0 === undefined ? undefined : +t0; startScenario(h0, VAR[h0].data[k] ? k : undefined); } else if (SCENARIOS[h0] || h0 === 'comida') startScenario(h0); }
window.__app = { cuts, hemo, shock, startScenario, sim, camera, controls, viewDir, focusRegion, state, applySkin, nervous };
if (window.__app) window.__app.testCut = (cm, y = 1.3) => { const pts = [], ns = []; for (let i = 0; i <= 6; i++) { pts.push(new THREE.Vector3(-0.05 + i * cm / 600, y, 0.13)); ns.push(new THREE.Vector3(0, 0, 1)); } makeCut(pts, ns, cm); };
if (window.__app) Object.assign(window.__app, { food, mouthScreen });
