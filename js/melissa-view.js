// Trang Melissa: xem model 3D (FBX), chọn hành động, tư thế, chỉnh khớp bằng tay
import * as THREE from "three";
import { FBXLoader } from "../assets/vendor/three/jsm/loaders/FBXLoader.js";
import { OrbitControls } from "../assets/vendor/three/jsm/controls/OrbitControls.js";

const MODEL = "assets/melissa/melissa.fbx";
const EMISSIVE = 0.32;

// Các đoạn hành động cắt từ clip gốc (guitar và tia sét hiện/ẩn theo animation)
const SEGMENTS = [
  { clip: "city_idle", from: 0, to: 2.03, label: "Đứng nghỉ" },
  { clip: "city_action", from: 0, to: 14, label: "Hành động đầy đủ" },
  { clip: "city_action", from: 0, to: 3, label: "Mở màn: xoay người" },
  { clip: "city_action", from: 3, to: 11.3, label: "Chơi đàn guitar" },
  { clip: "city_action", from: 11.3, to: 14, label: "Vung tia sét kết thúc" },
  { clip: "city_special_idle_01", from: 0, to: 5.33, label: "Đứng nghỉ đặc biệt (đầy đủ)" },
  { clip: "city_special_idle_01", from: 0, to: 0.8, label: "Rút tia sét" },
  { clip: "city_special_idle_01", from: 0.8, to: 4.8, label: "Đứng chơi đàn" },
  { clip: "city_special_idle_01", from: 4.8, to: 5.33, label: "Thu đàn, cầm tia sét" }
];

const POSES = [
  { id: "bind", label: "Tư thế gốc (T)", bind: true },
  { clip: "city_idle", t: 0, label: "Đứng cầm tia sét" },
  { clip: "city_idle", t: 1.0, label: "Đứng thư giãn" },
  { clip: "city_action", t: 0.2, label: "Xoay lưng" },
  { clip: "city_action", t: 1.5, label: "Hất tay" },
  { clip: "city_action", t: 3.2, label: "Giơ đàn lên cao" },
  { clip: "city_action", t: 4.0, label: "Nghiêng đàn" },
  { clip: "city_action", t: 5.0, label: "Chơi đàn" },
  { clip: "city_action", t: 6.0, label: "Gảy đàn" },
  { clip: "city_action", t: 7.0, label: "Đá chân chơi đàn" },
  { clip: "city_action", t: 8.0, label: "Đàn trước ngực" },
  { clip: "city_action", t: 9.0, label: "Vung đàn" },
  { clip: "city_action", t: 10.0, label: "Giơ tay lên" },
  { clip: "city_action", t: 12.0, label: "Giơ tia sét cao" },
  { clip: "city_action", t: 13.8, label: "Cầm tia sét" },
  { clip: "city_special_idle_01", t: 0.2, label: "Rút tia sét" },
  { clip: "city_special_idle_01", t: 2.0, label: "Dạng chân chơi đàn" },
  { clip: "city_special_idle_01", t: 3.2, label: "Chơi đàn 2" },
  { clip: "city_special_idle_01", t: 4.4, label: "Chơi đàn 3" },
  { clip: "city_special_idle_01", t: 5.1, label: "Thu đàn, cầm tia sét" }
];

// Biểu cảm: model không có morph, nên điều khiển các xương mắt/miệng
// m = tỉ lệ xương miệng (x,y,z), pz = dịch miệng, eR/eL = độ nhắm mắt phải/trái (0..0.03), h = nghiêng đầu (độ)
const EXPRS = [
  { id: "n", label: "Bình thường", m: [1, 1, 1], pz: 0, eR: 0, eL: 0, h: [0, 0, 0] },
  { id: "smile", label: "Cười nhẹ", m: [1.12, 1, 1], pz: 0.012, eR: 0, eL: 0, h: [0, 0, 0] },
  { id: "laugh", label: "Cười tươi", m: [1.2, 0.6, 1.3], pz: 0, eR: 0.012, eL: 0.012, h: [0, 0, 0] },
  { id: "laugh2", label: "Cười lớn", m: [1.3, 0.7, 1], pz: 0, eR: 0.02, eL: 0.02, h: [0, 0, 0] },
  { id: "happy", label: "Cười híp mắt", m: [1.2, 1, 1], pz: 0, eR: 0.03, eL: 0.03, h: [0, 0, 0] },
  { id: "wink", label: "Nháy mắt", m: [1.12, 1, 1], pz: 0.012, eR: 0.03, eL: 0, h: [0, 0, 0] },
  { id: "close", label: "Nhắm mắt", m: [1, 1, 1], pz: 0, eR: 0.03, eL: 0.03, h: [0, 0, 0] },
  { id: "sleepy", label: "Buồn ngủ", m: [0.7, 1, 1], pz: 0, eR: 0.018, eL: 0.018, h: [0, 0, 0] },
  { id: "wow", label: "Ngạc nhiên", m: [0.9, 0.05, 1], pz: 0, eR: -0.012, eL: -0.012, h: [0, 0, 0] },
  { id: "sad", label: "Buồn", m: [1, 1.8, 1], pz: 0, eR: 0.012, eL: 0.012, h: [0, 0, 0] },
  { id: "smirk", label: "Nhếch mép", m: [1, 1, 1.4], pz: 0.01, eR: 0.008, eL: 0, h: [0, 0, 0] }
];
const FACE = ["Bone_Eye_L_01", "Bone_Eye_L_02", "Bone_Eye_R_01", "Bone_Eye_R_02", "Bone_Mouth_01"];

// Hành động tạo bằng code (không có trong file gốc): mỗi hành động lấy một tư thế nền từ clip rồi
// "chỉ hướng" các xương tay/chân/cột sống. Hệ toạ độ nhân vật: +x = bên trái của cô ấy, +y = lên, +z = phía trước.
const PROCS = [
  { id: "sitguitar", pt: 0, label: "Ngồi đàn guitar (khoanh chân, chống gối)", base: { clip: "city_special_idle_01", t: 3.2 }, guitar: true, fn: "sitGuitar", sit: true },
  { id: "sitsway", pt: 0, label: "Ngồi xếp bằng đung đưa", base: { clip: "city_idle", t: 1 }, fn: "sitSway", sit: true },
  { id: "wave", pt: 0.22, label: "Vẫy tay chào", base: { clip: "city_idle", t: 1 }, fn: "wave" },
  { id: "bow", pt: 1.6, label: "Cúi chào", base: { clip: "city_idle", t: 1 }, fn: "bow" },
  { id: "nod", pt: 0.4, label: "Gật đầu", base: { clip: "city_idle", t: 1 }, fn: "nod" },
  { id: "hips", pt: 0, label: "Chống hông", base: { clip: "city_idle", t: 1 }, fn: "hips" },
  { id: "cross", pt: 0, label: "Khoanh tay", base: { clip: "city_idle", t: 1 }, fn: "cross" },
  { id: "chin", pt: 0, label: "Tay chống cằm suy nghĩ", base: { clip: "city_idle", t: 1 }, fn: "chin" },
  { id: "point", pt: 0, label: "Chỉ tay phía trước", base: { clip: "city_idle", t: 1 }, fn: "point" },
  { id: "clap", pt: 0.17, label: "Vỗ tay", base: { clip: "city_idle", t: 1 }, fn: "clap" },
  { id: "cheer", pt: 0, label: "Reo hò giơ tay", base: { clip: "city_idle", t: 1 }, fn: "cheer" }
];

const JOINTS = [
  ["Bip001_Head", "Đầu"],
  ["Bip001_Neck", "Cổ"],
  ["Bip001_Spine2", "Ngực"],
  ["Bip001_Spine1", "Eo"],
  ["Bip001_Pelvis", "Hông"],
  ["Bip001_L_Clavicle", "Vai trái"],
  ["Bip001_R_Clavicle", "Vai phải"],
  ["Bip001_L_UpperArm", "Cánh tay trái"],
  ["Bip001_R_UpperArm", "Cánh tay phải"],
  ["Bip001_L_Forearm", "Khuỷu trái"],
  ["Bip001_R_Forearm", "Khuỷu phải"],
  ["Bip001_L_Hand", "Bàn tay trái"],
  ["Bip001_R_Hand", "Bàn tay phải"],
  ["Bip001_L_Thigh", "Đùi trái"],
  ["Bip001_R_Thigh", "Đùi phải"],
  ["Bip001_L_Calf", "Cẳng chân trái"],
  ["Bip001_R_Calf", "Cẳng chân phải"],
  ["Bip001_L_Foot", "Bàn chân trái"],
  ["Bip001_R_Foot", "Bàn chân phải"]
];

const SCENES = [
  { id: "night", label: "Đêm sao", css: "radial-gradient(ellipse at 50% 30%, #3a2a6a 0%, #151431 55%, #07060f 100%)" },
  { id: "ink", label: "Thủy mặc", css: "radial-gradient(ellipse at 50% 35%, #f3f4f2 0%, #cfd4d3 60%, #98a2a4 100%)" },
  { id: "dusk", label: "Hoàng hôn", css: "linear-gradient(180deg, #2b1f4a 0%, #a24b6b 55%, #f2a56e 100%)" },
  { id: "light", label: "Sáng", css: "radial-gradient(ellipse at 50% 30%, #ffffff 0%, #e6ecf5 70%, #cdd6e4 100%)" }
];

const $ = (sel, el) => el.querySelector(sel);
const deg = (v) => (v * 180) / Math.PI;
const rad = (v) => (v * Math.PI) / 180;

export function mount(page) {
  page.innerHTML = `
  <div class="ml">
    <div class="ml-stage">
      <canvas class="ml-canvas"></canvas>
      <div class="ml-load"><div class="ml-load__t">Đang tải model Melissa…</div><div class="ml-load__bar"><span></span></div></div>
      <div class="ml-hint">Kéo chuột để xoay · cuộn để phóng to · chuột phải để dời</div>
      <button class="ml-fab" type="button" aria-label="Mở bảng điều khiển">☰</button>
    </div>
    <aside class="ml-side">
      <h2 class="ml-title">Melissa</h2>
      <div class="ml-tabs" role="tablist">
        <button data-tab="act" class="is-on">Hành động</button>
        <button data-tab="pose">Tư thế</button>
        <button data-tab="expr">Biểu cảm</button>
        <button data-tab="joint">Chỉnh khớp</button>
        <button data-tab="scene">Cảnh</button>
      </div>
      <section class="ml-tab" data-pane="act">
        <div class="ml-list" id="mlClips"></div>
        <div class="ml-row"><button id="mlPlay" type="button" class="ml-btn">Tạm dừng</button><span id="mlTime" class="ml-mono">0.00s</span></div>
        <label class="ml-lab">Thời điểm<input id="mlScrub" type="range" min="0" max="1" step="0.001" value="0"></label>
        <label class="ml-lab">Tốc độ <b id="mlSpeedV">1.0×</b><input id="mlSpeed" type="range" min="0.2" max="2" step="0.05" value="1"></label>
      </section>
      <section class="ml-tab" data-pane="pose" hidden>
        <p class="ml-note">Chọn một tư thế cố định, sau đó có thể chỉnh thêm từng khớp.</p>
        <div class="ml-poses" id="mlPoses"></div>
      </section>
      <section class="ml-tab" data-pane="expr" hidden>
        <p class="ml-note">Chọn biểu cảm cho khuôn mặt, kết hợp được với mọi hành động.</p>
        <div class="ml-chips" id="mlExprs"></div>
        <label class="ml-lab">Cường độ <b id="mlExIV">100%</b><input id="mlExI" type="range" min="0" max="150" step="5" value="100"></label>
        <label class="ml-check"><input id="mlBlink" type="checkbox" checked> Tự động chớp mắt</label>
      </section>
      <section class="ml-tab" data-pane="joint" hidden>
        <label class="ml-check"><input id="mlDrag" type="checkbox"> Kéo trực tiếp trên model (bấm vào bộ phận rồi kéo)</label>
        <div class="ml-chips" id="mlJoints"></div>
        <div class="ml-sel">Đang chọn: <b id="mlSelName">—</b></div>
        <label class="ml-lab">Xoay trục X <b id="mlXv">0°</b><input id="mlX" type="range" min="-180" max="180" step="1" value="0"></label>
        <label class="ml-lab">Xoay trục Y <b id="mlYv">0°</b><input id="mlY" type="range" min="-180" max="180" step="1" value="0"></label>
        <label class="ml-lab">Xoay trục Z <b id="mlZv">0°</b><input id="mlZ" type="range" min="-180" max="180" step="1" value="0"></label>
        <div class="ml-row"><button id="mlResetJ" type="button" class="ml-btn">Đặt lại khớp này</button><button id="mlResetAll" type="button" class="ml-btn">Đặt lại tất cả</button></div>
      </section>
      <section class="ml-tab" data-pane="scene" hidden>
        <div class="ml-chips" id="mlScenes"></div>
        <label class="ml-lab">Xoay model <b id="mlRotV">0°</b><input id="mlRot" type="range" min="-180" max="180" step="1" value="0"></label>
        <label class="ml-lab">Kích thước <b id="mlScaleV">100%</b><input id="mlScale" type="range" min="50" max="150" step="1" value="100"></label>
        <label class="ml-lab">Da trắng mịn <b id="mlSkinV">65%</b><input id="mlSkin" type="range" min="0" max="100" step="1" value="65"></label>
        <label class="ml-lab">Độ sáng <b id="mlLightV">100%</b><input id="mlLight" type="range" min="40" max="180" step="1" value="100"></label>
        <label class="ml-check"><input id="mlShadow" type="checkbox"> Đổ bóng xuống sàn</label>
        <label class="ml-check"><input id="mlSpin" type="checkbox"> Tự xoay quanh model</label>
        <label class="ml-check"><input id="mlHold" type="checkbox" checked> Giữ nhân vật đứng tại chỗ</label>
        <label class="ml-check"><input id="mlBolt" type="checkbox" checked> Tia sét trên tay (theo animation)</label>
        <label class="ml-check"><input id="mlBoltForce" type="checkbox"> Luôn cầm tia sét (kể cả lúc animation cất đi)</label>
        <label class="ml-lab">Cỡ tia sét <b id="mlBsV">100%</b><input id="mlBs" type="range" min="50" max="250" step="5" value="100"></label>
        <label class="ml-check"><input id="mlGuitar" type="checkbox" checked> Cây đàn guitar (theo animation)</label>
        <label class="ml-check"><input id="mlPet" type="checkbox" checked> Búp bê Wawa đi kèm</label>
        <div class="ml-row"><button id="mlShot" type="button" class="ml-btn">Chụp ảnh</button><button id="mlCam" type="button" class="ml-btn">Đặt lại góc nhìn</button></div>
      </section>
    </aside>
  </div>`;

  const root = $(".ml", page);
  page.__ml = null;
  const stage = $(".ml-stage", root);
  const canvas = $(".ml-canvas", root);
  const loadEl = $(".ml-load", root);
  const loadBar = $(".ml-load__bar span", root);

  // ---- Renderer, cảnh, đèn ----
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 5000);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a9a, 1.5);
  const key = new THREE.DirectionalLight(0xfff4e6, 2.6);
  const rim = new THREE.DirectionalLight(0xb8ccff, 1.6);
  const fill = new THREE.DirectionalLight(0xffe0ee, 0.9);
  scene.add(hemi, key, rim, fill);

  const holder = new THREE.Group();
  scene.add(holder);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = Math.PI - 0.25;

  // sàn bóng mờ
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.4 }));
  floor.receiveShadow = true;
  floor.visible = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  key.castShadow = false;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // ---- Trạng thái ----
  const S = {
    model: null,
    mixer: null,
    actions: {},
    clips: {},
    bind: [],
    bones: {},
    off: new Map(),
    mode: "clip",
    clip: "city_idle",
    playing: true,
    speed: 1,
    hold: true,
    selected: null,
    size: 1,
    height: 1,
    footY: 0,
    run: false,
    spin: false,
    skinU: { value: 0.65 },
    ex: { id: "n", cur: [1, 1, 1, 0, 0, 0, 0, 0, 0], k: 1, blink: true, bt: -1, next: 2.5 },
    shadow: false,
    boltForce: false,
    boltSize: 1,
    drag: false
  };

  const marker = new THREE.Mesh(
    new THREE.SphereGeometry(1, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.85, depthTest: false })
  );
  marker.renderOrder = 999;
  marker.visible = false;
  scene.add(marker);

  function resize() {
    const w = stage.clientWidth || 600;
    const h = stage.clientHeight || 600;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function frameModel(reset) {
    const hgt = S.height;
    const narrow = camera.aspect < 0.8;
    const dist = (hgt * 0.62) / Math.tan((camera.fov * Math.PI) / 360) * (narrow ? 1.5 : 1.12);
    if (reset) {
      camera.position.set(dist * 0.18, S.footY + hgt * 0.55, dist);
      controls.target.set(0, S.footY + hgt * 0.5, 0);
    }
    controls.minDistance = hgt * 0.5;
    controls.maxDistance = hgt * 6;
    controls.update();
    key.position.set(hgt * 1.5, hgt * 2.2, hgt * 2);
    rim.position.set(-hgt * 1.8, hgt * 1.4, -hgt * 1.6);
    fill.position.set(-hgt * 1.5, hgt * 0.6, hgt * 1.5);
    floor.scale.setScalar(hgt * 4);
    const sc = key.shadow.camera;
    sc.left = sc.bottom = -hgt * 1.1;
    sc.right = sc.top = hgt * 1.1;
    sc.near = 0.1;
    sc.far = hgt * 6;
    sc.updateProjectionMatrix();
    floor.position.y = S.footY + hgt * 0.002;
    marker.scale.setScalar(hgt * 0.022);
  }

  // ---- Nạp model ----
  const manager = new THREE.LoadingManager();
  // Chỉ dùng bản màu (_d) và pháp tuyến (_n); các ảnh mặt nạ khác không dùng đến nên trả về ảnh 1×1
  const BLANK = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
  manager.setURLModifier((url) => (/\.png$/i.test(url) && !/_(d|n)\.png$/i.test(url) ? BLANK : url));
  let fbxPct = 0;
  let texDone = 0;
  let texTotal = 0;
  const paintLoad = () => {
    loadBar.style.width = `${Math.min(99, fbxPct * 60 + (texTotal ? (texDone / texTotal) * 40 : 0))}%`;
  };
  let texReady = false;
  let modelReady = false;
  const finish = () => {
    if (!texReady || !modelReady || S.finished) return;
    S.finished = true;
    loadBar.style.width = "100%";
    loadEl.classList.add("is-done");
    window.setTimeout(() => (loadEl.hidden = true), 700);
    window.setTimeout(makeThumbs, 120);
  };
  manager.onLoad = () => { texReady = true; finish(); };
  manager.onStart = (url, a, b) => { texTotal = b; paintLoad(); };
  manager.onProgress = (url, a, b) => { texDone = a; texTotal = b; paintLoad(); };

  const loader = new FBXLoader(manager);
  loader.load(
    MODEL,
    (obj) => onLoaded(obj),
    (ev) => { if (ev.total) { fbxPct = ev.loaded / ev.total; paintLoad(); } },
    (err) => {
      console.error(err);
      $(".ml-load__t", root).textContent = "Không tải được model. Hãy tải lại trang.";
    }
  );

  function onLoaded(obj) {
    S.model = obj;
    page.__ml = S;
    S.camera = camera; S.controls = controls; S.holder = holder; S.THREE = THREE; S.renderNow = () => renderer.render(scene, camera);
    S.dbg = { step: (dt) => step(dt), hold: () => holdInPlace(), minY: (k, st) => meshMinY(k, st) };
    holder.add(obj);
    obj.traverse((n) => {
      if (n.isBone) S.bones[n.name] = n.name in S.bones ? S.bones[n.name] : n;
      if (n.isMesh || n.isSkinnedMesh) {
        n.frustumCulled = false;
        n.castShadow = true;
        const mats = Array.isArray(n.material) ? n.material : [n.material];
        mats.forEach((m) => {
          m.shininess = 30;
          m.specular = new THREE.Color(0x404048);
          if (m.map) {
            m.map.anisotropy = 8;
            // tự phát sáng nhẹ theo màu texture để màu rực và không bị sỉn
            m.emissiveMap = m.map;
            m.emissive = new THREE.Color(0xffffff);
            m.emissiveIntensity = /hair/i.test(n.name) ? 0.8 : EMISSIVE;
            if (/hair/i.test(n.name)) m.color.setScalar(1.25);
          }
          if (/hair|wawa|waitao/i.test(n.name)) {
            m.alphaTest = 0.4;
            m.transparent = false;
          }
          if (/^body|_body$|body/i.test(n.name) && m.map && !/FX00/i.test(n.name)) patchSkin(m);
          if (/FX00/i.test(n.name)) {
            m.side = THREE.DoubleSide;
            n.userData.guitar = true;
          }
          if (/weapon/i.test(n.name)) {
            // tia sét không kèm texture trong file: dùng vật liệu vàng phát sáng
            const bolt = new THREE.MeshBasicMaterial({ color: 0xffd426, side: THREE.DoubleSide, toneMapped: false });
            if (Array.isArray(n.material)) n.material = n.material.map(() => bolt);
            else n.material = bolt;
            n.userData.bolt = true;
          }
          if (/wawa/i.test(n.name)) n.userData.pet = true;
          m.side = m.side === THREE.DoubleSide ? m.side : THREE.FrontSide;
          m.needsUpdate = true;
        });
      }
    });
    // FBXLoader để bindMatrix là ma trận đơn vị trong khi node mesh bị xoay -90° (áo khoác, tóc, váy…),
    // nên khi có animation các mesh này méo thành dải. Gắn lại bindMatrix = ma trận thế giới của mesh.
    obj.updateMatrixWorld(true);
    obj.traverse((m) => {
      if (m.isSkinnedMesh) m.bind(m.skeleton, m.matrixWorld.clone());
    });
    Object.values(S.bones).forEach((b) => S.bind.push([b, b.position.clone(), b.quaternion.clone(), b.scale.clone()]));

    S.bindMap = new Map(S.bind.map((e) => [e[0], e]));
    // tư thế nền (chữ T) trong hệ thế giới lúc nạp: dùng để xoay xương theo "cung ngắn nhất từ tư thế nền",
    // giúp da/áo ở vai không bị xoắn như khi xoay từ một tư thế đang đứng
    obj.updateMatrixWorld(true);
    S.bindW = new Map();
    Object.values(S.bones).forEach((b) => S.bindW.set(b, { p: b.getWorldPosition(new THREE.Vector3()), q: b.getWorldQuaternion(new THREE.Quaternion()) }));
    S.mixer = new THREE.AnimationMixer(obj);
    obj.animations.forEach((c) => {
      fixTeleports(c);
      c.tracks = c.tracks.filter((t) => !t.name.endsWith(".scale") || /Guitar|Weapon/i.test(t.name));
      S.clips[c.name] = c;
      S.actions[c.name] = S.mixer.clipAction(c);
    });
    S.clip = S.clips.city_idle ? "city_idle" : Object.keys(S.clips)[0];
    playClip(S.clip, 0, true, SEGMENTS[0]);
    calibrateBolt();
    syncVisibility();

    // đo chiều cao theo xương đầu và bàn chân
    obj.updateMatrixWorld(true);
    S.mixer.update(0);
    obj.updateMatrixWorld(true);
    const head = new THREE.Vector3();
    const foot = new THREE.Vector3();
    (S.bones.Bip001_Head || obj).getWorldPosition(head);
    const fl = new THREE.Vector3();
    const fr = new THREE.Vector3();
    (S.bones.Bip001_L_Foot || obj).getWorldPosition(fl);
    (S.bones.Bip001_R_Foot || obj).getWorldPosition(fr);
    foot.copy(fl).add(fr).multiplyScalar(0.5);
    let up = "y";
    const dy = Math.abs(head.y - foot.y);
    const dz = Math.abs(head.z - foot.z);
    if (dz > dy) {
      up = "z";
      obj.rotation.x = -Math.PI / 2;
    }
    obj.updateMatrixWorld(true);
    (S.bones.Bip001_Head || obj).getWorldPosition(head);
    (S.bones.Bip001_L_Foot || obj).getWorldPosition(fl);
    (S.bones.Bip001_R_Foot || obj).getWorldPosition(fr);
    const footY = Math.min(fl.y, fr.y);
    S.height = (head.y - footY) * 1.18;
    obj.position.y -= footY;
    // đế giày dày nằm dưới xương bàn chân: nâng model để đế giày chạm sàn y = 0
    obj.updateMatrixWorld(true);
    const soleY = meshMinY(["body"], 5);
    if (isFinite(soleY)) obj.position.y -= soleY;
    S.footY = 0;
    S.up = up;
    resize();
    frameModel(true);
    buildUi();
    S.run = true;
    modelReady = true;
    finish();
  }

  // Làm da sáng, trắng, mịn: nhận diện pixel màu da trong texture (không đụng quần áo, môi, mắt)
  function patchSkin(m) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSkin = S.skinU;
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
uniform float uSkin;
float pdSkinMask(vec3 c){
  float mx = max(c.r, max(c.g, c.b));
  float mn = min(c.r, min(c.g, c.b));
  float sat = (mx - mn) / (mx + 1e-4);
  float order = step(c.g, c.r) * step(c.b, c.g);
  float s1 = smoothstep(0.06, 0.12, sat) * (1.0 - smoothstep(0.50, 0.68, sat));
  float s2 = smoothstep(0.30, 0.45, mx);
  return order * s1 * s2;
}
vec3 pdSkinFix(vec3 c, float k){
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.0 - 0.3 * k);
  c = c * (1.0 + 0.45 * k) + vec3(0.04, 0.036, 0.034) * k;
  return min(c, vec3(1.0));
}`)
        .replace("#include <map_fragment>", `#include <map_fragment>
float pdSkin = pdSkinMask(diffuseColor.rgb) * uSkin;
diffuseColor.rgb = pdSkinFix(diffuseColor.rgb, pdSkin);`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
totalEmissiveRadiance = pdSkinFix(totalEmissiveRadiance, pdSkin);`)
        .replace("mapN.xy *= normalScale;", "mapN.xy *= normalScale * (1.0 - 0.7 * pdSkin);");
    };
    m.needsUpdate = true;
  }

  // Clip gốc có một đoạn (~1.97–2.93s trong city_action, lúc lấy đàn) là "cảnh cắt": cả gốc xương bị dịch xuống
  // ~3 đơn vị và nhân vật nằm ngang giữa không trung rồi mới trả về. Ta bỏ đoạn đó và nối thẳng hai đầu bằng
  // nội suy trên toàn bộ xương (xoay người mượt từ trước ra sau).
  function fixTeleports(clip) {
    const root = clip.tracks.find((t) => t.name === "Bip001.position");
    if (!root) return;
    const v = root.values;
    const n = root.times.length;
    const dist = (i, j) => Math.hypot(v[i * 3] - v[j * 3], v[i * 3 + 1] - v[j * 3 + 1], v[i * 3 + 2] - v[j * 3 + 2]);
    let range = null;
    for (let i = 1; i < n && !range; i++) {
      if (dist(i, i - 1) <= 1) continue;
      for (let k = i + 1; k < n && root.times[k] - root.times[i] < 4; k++) {
        if (dist(k, i - 1) < 1) { range = [root.times[i - 1], root.times[k]]; break; }
      }
    }
    if (!range) return;
    const [t0, t1] = range;
    const q = new THREE.Quaternion();
    const qa = new THREE.Quaternion();
    const qb = new THREE.Quaternion();
    clip.tracks.forEach((t) => {
      const sz = t.getValueSize();
      const ip = t.createInterpolant();
      const v0 = Array.from(ip.evaluate(t0));
      const v1 = Array.from(ip.evaluate(t1));
      for (let k = 0; k < t.times.length; k++) {
        const tt = t.times[k];
        if (tt <= t0 || tt >= t1) continue;
        const u = (tt - t0) / (t1 - t0);
        if (sz === 4) {
          qa.fromArray(v0);
          qb.fromArray(v1);
          q.copy(qa).slerp(qb, u).toArray(t.values, k * 4);
        } else {
          for (let c = 0; c < sz; c++) t.values[k * sz + c] = v0[c] + (v1[c] - v0[c]) * u;
        }
      }
    });
  }

  function computeRest(obj) {
    obj.updateMatrixWorld(true);
    const rest = new Map();
    obj.traverse((m) => {
      if (!m.isSkinnedMesh) return;
      m.skeleton.bones.forEach((b, i) => {
        const o = b.parent && b.parent.name === b.name ? b.parent : b;
        if (!rest.has(o)) rest.set(o, m.matrixWorld.clone().multiply(m.skeleton.boneInverses[i].clone().invert()));
      });
    });
    const mw = new THREE.Matrix4();
    const pw = new THREE.Matrix4();
    const lp = new THREE.Matrix4();
    const walk = (n) => {
      if (n.isBone && rest.has(n)) {
        n.parent.updateMatrixWorld(true);
        pw.copy(n.parent.matrixWorld).invert();
        lp.multiplyMatrices(pw, rest.get(n));
        lp.decompose(n.position, n.quaternion, n.scale);
        n.updateMatrixWorld(true);
      }
      n.children.forEach(walk);
    };
    walk(obj);
    obj.updateMatrixWorld(true);
  }

  // ---- Hành động / tư thế ----
  // ---- Pha trộn mượt giữa hai tư thế (khi đổi hành động hoặc lặp lại) ----
  const _xp = new THREE.Vector3();
  const _xq = new THREE.Quaternion();
  const NOBLEND = /Eye|Mouth|Guitar|Weapon/;
  function captureXf(dur) {
    if (!S.ready) return;
    S.xf = { t: 0, dur, snap: S.bind.filter(([b]) => !NOBLEND.test(b.name)).map(([b]) => [b, b.position.clone(), b.quaternion.clone(), b.scale.clone()]) };
  }
  function applyXf(dt) {
    const x = S.xf;
    if (!x) return;
    x.t += dt;
    const u = Math.min(1, x.t / x.dur);
    if (u >= 1) { S.xf = null; return; }
    const k = u * u * (3 - 2 * u);
    x.snap.forEach(([b, p, q, sc]) => {
      _xp.copy(b.position);
      b.position.lerpVectors(p, _xp, k);
      _xq.copy(b.quaternion);
      b.quaternion.copy(q).slerp(_xq, k);
      _xp.copy(b.scale);
      b.scale.lerpVectors(sc, _xp, k);
    });
  }

  function playClip(name, t, keepPlaying, seg) {
    captureXf(0.35);
    if (S.sit) { S.sit = false; frameModel(true); }
    Object.values(S.actions).forEach((a) => a.stop());
    const a = S.actions[name];
    if (!a) return;
    S.mode = "clip";
    S.clip = name;
    S.seg = seg || null;
    S.from = seg ? seg.from : 0;
    S.to = seg ? seg.to : S.clips[name].duration;
    a.reset();
    a.setLoop(THREE.LoopRepeat, Infinity);
    a.play();
    a.time = t || 0;
    a.paused = false;
    S.playing = keepPlaying !== false ? S.playing : false;
    S.mixer.update(0);
  }

  function playProc(p, keepPlaying) {
    captureXf(0.4);
    Object.values(S.actions).forEach((a) => a.stop());
    const a = S.actions[p.base.clip];
    a.reset();
    a.play();
    a.time = p.base.t;
    a.paused = true;
    S.mixer.update(0);
    S.procBase = S.bind.map(([b]) => [b, b.position.clone(), b.quaternion.clone(), b.scale.clone()]);
    if (!!p.sit !== !!S.sit) { S.sit = !!p.sit; frameModel(true); if (S.sit) { const d = S.height * 0.2; camera.position.y -= d; controls.target.y -= d; } }
    S.mode = "proc";
    S.proc = p;
    S.procT = p.pt || 0;
    S.seg = null;
    S.clip = p.base.clip;
    S.playing = keepPlaying;
  }

  function pickPose(p) {
    if (p.proc) {
      playProc(p.proc, false);
      refreshAct();
      return;
    }
    if (p.bind) {
      if (S.sit) { S.sit = false; frameModel(true); }
      S.mode = "bind";
      Object.values(S.actions).forEach((a) => a.stop());
      S.playing = false;
    } else {
      playClip(p.clip, p.t, false);
      S.playing = false;
    }
    refreshAct();
  }

  function applyBase(dt) {
    if (S.mode === "bind") {
      S.bind.forEach(([b, p, q, s]) => { b.position.copy(p); b.quaternion.copy(q); b.scale.copy(s); });
    } else if (S.mode === "proc") {
      if (S.playing) S.procT += dt * S.speed;
      const key = S.proc.id + ":" + S.procT.toFixed(3);
      if (!S.procCache || S.procCache.key !== key) {
        // tính tư thế một lần rồi lưu lại, các khung hình sau chỉ chép lại (không tính lại mỗi khung)
        S.procBase.forEach(([b, p, q, s]) => { b.position.copy(p); b.quaternion.copy(q); b.scale.copy(s); });
        S.model.updateMatrixWorld(true);
        runProc(S.proc, S.procT);
        procFinish();
        S.procCache = { key, snap: S.bind.map(([b]) => [b, b.position.clone(), b.quaternion.clone(), b.scale.clone()]) };
      } else {
        S.procCache.snap.forEach(([b, p, q, s]) => { b.position.copy(p); b.quaternion.copy(q); b.scale.copy(s); });
      }
    } else {
      const a = S.actions[S.clip];
      if (a) {
        a.paused = !S.playing;
        a.timeScale = S.speed;
        if (S.playing && !S.xf && a.time + dt * S.speed >= S.to - 1e-3) captureXf(0.3);
        S.mixer.update(S.playing ? dt : 0);
        if (S.playing && S.to - S.from < S.clips[S.clip].duration - 0.01 && (a.time >= S.to || a.time < S.from)) {
          const len = S.to - S.from;
          a.time = S.from + ((((a.time - S.from) % len) + len) % len);
          S.mixer.update(0);
        }
      }
    }
  }

  function restoreFace() {
    FACE.forEach((n) => {
      const e = S.bindMap.get(S.bones[n]);
      if (e) { e[0].position.copy(e[1]); e[0].quaternion.copy(e[2]); e[0].scale.copy(e[3]); }
    });
  }

  const _he = new THREE.Euler();
  const _hq = new THREE.Quaternion();
  function applyExpr(dt) {
    const x = S.ex;
    const tg = EXPRS.find((e) => e.id === x.id) || EXPRS[0];
    const k = 1 - Math.exp(-dt * 10);
    const T = [tg.m[0], tg.m[1], tg.m[2], tg.pz, tg.eR, tg.eL, tg.h[0], tg.h[1], tg.h[2]];
    if (dt === 0) x.cur = T.slice();
    else x.cur = x.cur.map((v, i) => v + (T[i] - v) * k);
    // chớp mắt tự động
    let blink = 0;
    if (x.blink && dt > 0) {
      x.next -= dt;
      if (x.next <= 0 && x.bt < 0) { x.bt = 0; x.next = 2.2 + Math.random() * 3.5; }
      if (x.bt >= 0) {
        x.bt += dt;
        if (x.bt >= 0.2) x.bt = -1;
        else blink = Math.sin((Math.PI * x.bt) / 0.2);
      }
    }
    const c = x.cur;
    const I = S.ex.k;
    const ml = S.bones.Bone_Mouth_01;
    if (ml) {
      ml.scale.set(ml.scale.x * (1 + (c[0] - 1) * I), ml.scale.y * (1 + (c[1] - 1) * I), ml.scale.z * (1 + (c[2] - 1) * I));
      ml.position.z += c[3] * I;
    }
    const er = Math.min(0.03, Math.max(c[4] * I, blink * 0.03));
    const el = Math.min(0.03, Math.max(c[5] * I, blink * 0.03));
    if (S.bones.Bone_Eye_R_01) S.bones.Bone_Eye_R_01.position.y += er;
    if (S.bones.Bone_Eye_L_01) S.bones.Bone_Eye_L_01.position.y += el;
    if ((c[6] || c[7] || c[8]) && S.bones.Bip001_Head) {
      _he.set(rad(c[6] * I), rad(c[7] * I), rad(c[8] * I), "XYZ");
      S.bones.Bip001_Head.quaternion.multiply(_hq.setFromEuler(_he));
    }
  }

  // xương xoắn (twist) của tay phải đi theo xương chính, nếu không tay áo bị vặn/kéo giãn
  function syncTwist() {
    [["L", "Bip001_LUpArmTwist", "Bip001_L_UpperArm"], ["R", "Bip001_RUpArmTwist", "Bip001_R_UpperArm"],
     ["L", "Bip001_L_ForeTwist", "Bip001_L_Forearm"], ["R", "Bip001_R_ForeTwist", "Bip001_R_Forearm"]].forEach(([, tw, mn]) => {
      if (S.bones[tw] && S.bones[mn]) S.bones[tw].quaternion.copy(S.bones[mn].quaternion);
    });
  }

  // dây vải ở tay áo: cho rủ thẳng xuống theo trọng lực khi tay đổi tư thế
  function hangCloth() {
    ["L", "R"].forEach((sd) => aim(`Bone_Cloth_${sd}_03`, `Bone_Cloth_${sd}_04`, V(0, -1, 0.05)));
  }

  // váy: khi ngồi thì xoè ra quanh hông thay vì rủ thẳng xuống xuyên sàn và chân
  const _out = new THREE.Vector3();
  function spreadSkirt() {
    const pel = S.bones.Bip001_Pelvis;
    const SK = /^(Bone_Skirt|Bone19[0-9])/;
    const _ax = new THREE.Vector3();
    const walk = (b, depth, root) => {
      b.updateWorldMatrix(true, true);
      // hướng xoè ra theo vị trí của tấm váy (trước/sau/trái/phải), trong hệ nhân vật
      const nm = (root || b).name;
      const dirs = { RF: [-0.7, 0, 0.7], LF: [0.7, 0, 0.7], F: [0, 0, 1], B: [0, 0, -1], L: [1, 0, 0], R: [-1, 0, 0] };
      const key = /_RF_/.test(nm) ? "RF" : /_LF_/.test(nm) ? "LF" : /_F_/.test(nm) ? "F" : /_B_/.test(nm) ? "B" : /_L_|^Bone19/.test(nm) ? "L" : "R";
      _out.set(...dirs[key]).normalize().applyQuaternion(holder.quaternion);
      const ang = (key === "F" ? [0.05, 0.12, 0.2, 0.28] : [0.05, 0.25, 0.45, 0.6])[Math.min(depth, 3)];
      _d.set(_out.x * Math.cos(ang), -Math.sin(ang), _out.z * Math.cos(ang));
      // trục chuỗi xương váy là trục x cục bộ: xoay để trục này chỉ theo hướng mong muốn
      _ax.set(1, 0, 0).applyQuaternion(b.getWorldQuaternion(_qb));
      _qa.setFromUnitVectors(_ax, _d);
      b.getWorldQuaternion(_qb).premultiply(_qa);
      b.parent.getWorldQuaternion(_qc);
      b.quaternion.copy(_qc.invert().multiply(_qb));
      b.updateWorldMatrix(false, true);
      b.children.filter((c) => c.isBone && SK.test(c.name)).forEach((c) => walk(c, depth + 1, root || b));
    };
    pel.children.filter((c) => c.isBone && SK.test(c.name)).forEach((c) => walk(c, 0, null));
  }

  function groundSit() {
    S.model.updateMatrixWorld(true);
      const dy = -meshMinY(["body"], 6);
      if (isFinite(dy)) {
        moveWorld("Bip001", V(0, dy, 0));
        // đàn đi theo thân người
        const gb = S.bones.Bone_Guitar_01;
        if (gb && S.proc.guitar) {
          gb.parent.updateWorldMatrix(true, false);
          gb.getWorldPosition(_a).y += dy;
          gb.position.copy(gb.parent.worldToLocal(_a));
          gb.updateWorldMatrix(false, true);
        }
      }
  }

  function procFinish() {
    syncTwist();
    hangCloth();
    if (S.proc.sit) {
      spreadSkirt();
      groundSit();
    }
  }

  function step(dt) {
    restoreFace();
    applyBase(dt);
    applyXf(dt);
    applyOffsets();
    if (S.mode === "proc" || S.off.size) syncTwist();
    applyExpr(dt);
    S.model.updateMatrixWorld(true);
    attachBolt();
  }

  const q1 = new THREE.Quaternion();
  const e1 = new THREE.Euler();
  function applyOffsets() {
    S.off.forEach((q, name) => {
      const b = S.bones[name];
      if (b) b.quaternion.multiply(q);
    });
  }

  // ---- Tia sét: gắn chặt vào bàn tay phải, chỉ hiện khi animation đang cầm ----
  const _m1 = new THREE.Matrix4();
  const _m2 = new THREE.Matrix4();
  function calibrateBolt() {
    const prop = S.bones.Bip001_Prop1;
    const hand = S.bones.Bip001_R_Hand;
    S.boltRel = null;
    if (!prop || !hand || !S.actions.city_idle) return;
    Object.values(S.actions).forEach((a) => a.stop());
    const a = S.actions.city_idle;
    a.reset().play();
    a.time = 0;
    a.paused = true;
    S.mixer.update(0);
    S.model.updateMatrixWorld(true);
    S.boltRel = _m1.copy(hand.matrixWorld).invert().multiply(prop.matrixWorld).clone();
    // trạng thái cục bộ của các xương Dummy khi đang cầm (dùng lại cho clip không có track Dummy)
    S.dummy = [];
    prop.traverse((n) => { if (n !== prop && n.isBone) S.dummy.push([n, n.position.clone(), n.quaternion.clone(), n.scale.clone()]); });
    S.dummyTracks = {};
    for (const [name, c] of Object.entries(S.clips)) {
      S.dummyTracks[name] = c.tracks.some((t) => /^Dummy\d+\./.test(t.name) && !t.name.startsWith("Dummy025."));
    }
  }

  function attachBolt() {
    const prop = S.bones.Bip001_Prop1;
    const ws = S.bones.Bone_Weapon_01 ? S.bones.Bone_Weapon_01.scale.x : 1;
    S.boltAnim = S.mode === "proc" ? !!(S.proc && S.proc.bolt) : S.mode === "clip" && ws > 0.3;
    if (!prop || !S.boltRel) return;
    if (S.dummy && !(S.mode === "clip" && S.dummyTracks[S.clip])) {
      S.dummy.forEach(([n, p, q, sc]) => { n.position.copy(p); n.quaternion.copy(q); n.scale.copy(sc); });
    }
    const hand = S.bones.Bip001_R_Hand;
    hand.updateWorldMatrix(true, false);
    _m2.copy(hand.matrixWorld).multiply(S.boltRel);
    prop.parent.updateWorldMatrix(true, false);
    _m1.copy(prop.parent.matrixWorld).invert().multiply(_m2);
    _m1.decompose(prop.position, prop.quaternion, prop.scale);
    prop.scale.multiplyScalar(S.boltSize);
    prop.updateWorldMatrix(false, true);
    const show = $("#mlBolt", root).checked && (S.boltForce || S.boltAnim);
    S.model.traverse((n) => { if (n.userData.bolt) n.visible = show; });
  }

  function holdInPlace() {
    if (!S.hold || !S.model) return;
    S.model.updateMatrixWorld(true);
    const pel = S.bones.Bip001_Pelvis || S.bones.Bip001;
    if (!pel) return;
    const v = new THREE.Vector3();
    pel.getWorldPosition(v);
    S.model.position.x -= v.x;
    S.model.position.z -= v.z;
  }


  // ---- Hành động tạo bằng code ----
  const _a = new THREE.Vector3();
  const _b = new THREE.Vector3();
  const _d = new THREE.Vector3();
  const _qa = new THREE.Quaternion();
  const _qb = new THREE.Quaternion();
  const _qc = new THREE.Quaternion();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  function aim(name, child, dir) {
    const b = S.bones[name];
    const c = S.bones[child];
    if (!b || !c) return;
    b.updateWorldMatrix(true, true);
    b.getWorldPosition(_a);
    c.getWorldPosition(_b);
    _b.sub(_a).normalize();
    _d.copy(dir).normalize().applyQuaternion(holder.quaternion);
    _qa.setFromUnitVectors(_b, _d);
    b.getWorldQuaternion(_qb).premultiply(_qa);
    b.parent.getWorldQuaternion(_qc);
    b.quaternion.copy(_qc.invert().multiply(_qb));
    b.updateWorldMatrix(false, true);
  }
  // như aim() nhưng tính từ tư thế nền (T) thay vì tư thế hiện tại
  const _hq0 = new THREE.Quaternion();
  function aimB(name, child, dir) {
    const b = S.bones[name];
    const c = S.bones[child];
    const bw = b && S.bindW.get(b);
    const cw = c && S.bindW.get(c);
    if (!bw || !cw) return aim(name, child, dir);
    _hq0.copy(holder.quaternion);
    _a.copy(cw.p).sub(bw.p).normalize().applyQuaternion(_hq0);
    _d.copy(dir).normalize().applyQuaternion(_hq0);
    _qa.setFromUnitVectors(_a, _d);
    _qb.copy(_hq0).multiply(bw.q).premultiply(_qa);
    b.parent.updateWorldMatrix(true, false);
    b.parent.getWorldQuaternion(_qc);
    b.quaternion.copy(_qc.invert().multiply(_qb));
    b.updateWorldMatrix(false, true);
  }
  function twist(name, child, ang) {
    const b = S.bones[name];
    const c = S.bones[child];
    if (!b || !c) return;
    b.updateWorldMatrix(true, true);
    b.getWorldPosition(_a);
    c.getWorldPosition(_b);
    _b.sub(_a).normalize();
    _qa.setFromAxisAngle(_b, ang);
    b.getWorldQuaternion(_qb).premultiply(_qa);
    b.parent.getWorldQuaternion(_qc);
    b.quaternion.copy(_qc.invert().multiply(_qb));
    b.updateWorldMatrix(false, true);
  }
  const _vv = new THREE.Vector3();
  function meshMinY(keys, step) {
    let mn = Infinity;
    S.model.traverse((m) => {
      if (!m.isSkinnedMesh || !keys.some((k) => m.name.endsWith(k) || m.name.includes(k))) return;
      const pos = m.geometry.attributes.position;
      m.skeleton.update();
      for (let i = 0; i < pos.count; i += step) {
        m.getVertexPosition(i, _vv);
        _vv.applyMatrix4(m.matrixWorld);
        if (_vv.y < mn) mn = _vv.y;
      }
    });
    return mn;
  }
  // xoay xương quanh trục X thế giới của nhân vật (dương = cúi ra trước)
  function pitch(name, ang) {
    const b = S.bones[name];
    b.updateWorldMatrix(true, false);
    _d.set(1, 0, 0).applyQuaternion(holder.quaternion);
    _qa.setFromAxisAngle(_d, ang);
    b.getWorldQuaternion(_qb).premultiply(_qa);
    b.parent.getWorldQuaternion(_qc);
    b.quaternion.copy(_qc.invert().multiply(_qb));
    b.updateWorldMatrix(false, true);
  }
  function moveWorld(name, dv) {
    const b = S.bones[name];
    b.updateWorldMatrix(true, false);
    b.getWorldPosition(_a).add(_d.copy(dv).applyQuaternion(holder.quaternion));
    b.position.copy(b.parent.worldToLocal(_a));
    b.updateWorldMatrix(false, true);
  }
  const mir = (side, v) => V(v[0] * (side === "L" ? 1 : -1), v[1], v[2]);
  // hướng xương đòn (hệ nhân vật) theo hướng tay, chọn bằng cách đo độ giãn của lưới áo ở vai:
  // tay thả: đòn hơi hạ ra sau; tay giơ cao: đòn hạ xuống để vai/áo không bị kéo giãn
  function clavDir(u) {
    const k = Math.min(1, Math.max(0, u.y / 0.4));
    return [0.6 + (0.1 - 0.6) * k, -0.2 + (-0.8 + 0.2) * k, -0.6 + (-0.4 + 0.6) * k];
  }
  function arm(side, u, f, h, tw) {
    const P = `Bip001_${side}_`;
    // nâng/đẩy xương đòn theo hướng tay để vai và áo không bị kéo giãn khi giơ tay cao
    const ud = V(u[0], u[1], u[2]).normalize();
    aimB(P + "Clavicle", P + "UpperArm", mir(side, clavDir(ud)));
    aimB(P + "UpperArm", P + "Forearm", mir(side, u));
    aimB(P + "Forearm", P + "Hand", mir(side, f));
    if (h) aim(P + "Hand", P + "Finger2", mir(side, h));
    if (tw) twist(P + "Forearm", P + "Hand", tw * (side === "L" ? 1 : -1));
  }
  function leg(side, t, c, f) {
    const P = `Bip001_${side}_`;
    aim(P + "Thigh", P + "Calf", mir(side, t));
    aim(P + "Calf", P + "Foot", mir(side, c));
    if (f && S.bones[P + "Toe0"]) aim(P + "Foot", P + "Toe0", mir(side, f));
  }
  // thân: lean = nghiêng ra trước, side = nghiêng sang trái (+) / phải (-)
  function torso(lean, side, headTilt) {
    if (!lean && !side) {
      if (headTilt) aim("Bip001_Neck", "Bip001_Head", V(headTilt, 1, 0));
      return;
    }
    const k = [0.25, 0.4, 0.2];
    aim("Bip001_Spine", "Bip001_Spine1", V(side * k[0], 1, lean * k[0]));
    aim("Bip001_Spine1", "Bip001_Spine2", V(side * k[1], 1, lean * k[1]));
    aim("Bip001_Spine2", "Bip001_Neck", V(side * k[2], 1, lean * k[2]));
    aim("Bip001_Neck", "Bip001_Head", V(-side * 0.1 + (headTilt || 0), 1, lean * 0.2));
  }
  function sitDown(h) {
    // hạ xương hông xuống sát sàn: độ cao hông = h × chiều cao nhân vật
    const H = S.height / 1.18;
    const pel = S.bones.Bip001_Pelvis;
    pel.updateWorldMatrix(true, false);
    pel.getWorldPosition(_b);
    const root = S.bones.Bip001;
    moveWorld("Bip001", V(0, h * H - _b.y, -0.02 * H));
    S.sitGround = true;
  }
  const ARMS_REST = () => {
    arm("L", [0.14, -1, 0.05], [0.1, -1, 0.15]);
    arm("R", [0.14, -1, 0.05], [0.1, -1, 0.15]);
  };
  const PROC_FN = {
    wave(t) {
      torso(0, 0, 0.04);
      arm("L", [0.14, -1, 0.05], [0.1, -1, 0.15]);
      arm("R", [0.8, 0.22, 0.35], [0.2 + 0.5 * Math.sin(t * 7), 1, 0.2], null, 0.4);
    },
    bow(t) {
      const a = 0.5 - 0.5 * Math.cos((t * Math.PI * 2) / 3.2);
      torso(1.6 * a, 0, 0);
      moveWorld("Bip001", V(0, 0, -0.1 * (S.height / 1.18) * a));
      arm("L", [0.12, -1, 0.3], [-0.1, -0.5, 1]);
      arm("R", [0.12, -1, 0.3], [-0.1, -0.5, 1]);
    },
    nod(t) {
      torso(0, 0, 0);
      aim("Bip001_Neck", "Bip001_Head", V(0, 1, 0.1 + 0.35 * Math.sin(t * 4)));
      arm("L", [0.12, -1, 0.15], [-0.15, -0.6, 1]);
      arm("R", [0.12, -1, 0.15], [-0.15, -0.6, 1]);
    },
    hips() {
      torso(0, 0, 0);
      arm("L", [0.5, -0.85, -0.2], [-0.5, -0.7, 0.4]);
      arm("R", [0.5, -0.85, -0.2], [-0.5, -0.7, 0.4]);
    },
    cross() {
      torso(0, 0, 0);
      arm("L", [0.25, -1, 0.3], [-1, 0.12, 0.35]);
      arm("R", [0.25, -1, 0.3], [-1, 0.0, 0.55]);
    },
    chin() {
      torso(0.05, 0, 0.1);
      arm("L", [0.15, -1, 0.25], [-1, 0.1, 0.5]);
      arm("R", [0.2, -0.9, 0.35], [-0.35, 1, 0.35]);
    },
    point(t) {
      torso(0.02, 0, 0);
      arm("L", [0.5, -0.85, -0.2], [-0.5, -0.7, 0.4]);
      arm("R", [0.55, 0.12, 0.8 + 0.05 * Math.sin(t * 5)], [0.5, 0.12, 0.85]);
    },
    clap(t) {
      const s = 0.5 + 0.5 * Math.sin(t * 9);
      torso(0.04, 0, 0);
      arm("L", [0.35, -0.75, 0.5], [-0.25 - 0.55 * s, 0.4, 0.9]);
      arm("R", [0.35, -0.75, 0.5], [-0.25 - 0.55 * s, 0.4, 0.9]);
    },
    cheer(t) {
      const j = Math.abs(Math.sin(t * 5));
      torso(-0.05, 0, 0);
      arm("L", [0.75, 0.5, 0.3], [0.45 + 0.1 * Math.sin(t * 10), 1, 0.15]);
      arm("R", [0.75, 0.5, 0.3], [0.45 + 0.1 * Math.sin(t * 10 + 1), 1, 0.15]);
      moveWorld("Bip001", V(0, 0.045 * (S.height / 1.18) * j, 0));
    },
    sitSway(t) {
      const sw = Math.sin(t * 1.5);
      sitDown(0.06);
      torso(0.12, 0.16 * sw, -0.12 * sw);
      arm("L", [0.4, -0.8, 0.3], [-0.1, -0.6, 0.85]);
      arm("R", [0.4, -0.8, 0.3], [-0.1, -0.6, 0.85]);
      leg("L", [0.85, -0.02, 0.5], [-0.9, -0.04, 0.35], [0, 0, 1]);
      leg("R", [0.85, 0.05, 0.5], [-0.9, 0.0, 0.3], [0, 0, 1]);
    },
    sitGuitar(t) {
      // giữ phần thân trên của tư thế chơi đàn, chỉ thay phần chân
      const sp = S.bones.Bip001_Spine2;
      sp.updateWorldMatrix(true, false);
      const before = sp.matrixWorld.clone();
      const sw = Math.sin(t * 2.2);
      sitDown(0.06);
      // chân trái khoanh (gấp phẳng), chân phải chống gối
      pitch("Bip001_Spine", 0.18);
      pitch("Bip001_Spine1", 0.08);
      leg("L", [0.85, -0.02, 0.5], [-0.9, -0.04, 0.35], [0, 0, 1]);
      leg("R", [0.7, 0.5, 0.5], [-0.25, -0.75, 0.55], [0, -0.3, 1]);
      sp.updateWorldMatrix(true, false);
      const gb = S.bones.Bone_Guitar_01;
      if (gb) {
        gb.updateWorldMatrix(true, false);
        _m1.copy(sp.matrixWorld).multiply(_m2.copy(before).invert()).multiply(gb.matrixWorld);
        gb.parent.updateWorldMatrix(true, false);
        _m2.copy(gb.parent.matrixWorld).invert().multiply(_m1).decompose(gb.position, gb.quaternion, gb.scale);
        gb.updateWorldMatrix(false, true);
      }
    }
  };
  const footMinY = () => {
    S.model.updateMatrixWorld(true);
    return Math.min(S.bones.Bip001_L_Foot.getWorldPosition(_a).y, S.bones.Bip001_R_Foot.getWorldPosition(_b).y);
  };
  function runProc(p, t) {
    if (p.sit) {
      PROC_FN[p.fn](t);
      return;
    }
    // tư thế đứng: hông ngang, hai chân thẳng song song, chân chạm sàn
    const fy0 = footMinY();
    aim("Bip001_Pelvis", "Bip001_Spine", V(0, 1, 0));
    PROC_FN[p.fn](t); // xương đùi nằm dưới xương sống trong rig này nên phải đặt chân sau cùng
    leg("L", [0.07, -1, 0], [0.0, -1, 0.03], [0.1, 0, 1]);
    leg("R", [0.07, -1, 0], [0.0, -1, 0.03], [0.1, 0, 1]);
    moveWorld("Bip001", V(0, fy0 - footMinY(), 0));
  }

  function syncVisibility() {
    if (!S.model) return;
    const bolt = $("#mlBolt", root).checked;
    const guitar = $("#mlGuitar", root).checked;
    const pet = $("#mlPet", root).checked;
    S.model.traverse((n) => {
      if (n.userData.pet) n.visible = pet;
      if (n.userData.bolt) n.visible = bolt;
      if (n.userData.guitar) n.visible = guitar;
    });
  }

  // ---- Giao diện ----
  function buildUi() {
    const clips = $("#mlClips", root);
    SEGMENTS.forEach((seg, i) => {
      if (!S.clips[seg.clip]) return;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ml-item";
      b.dataset.seg = String(i);
      b.textContent = `${seg.label} (${(Math.min(seg.to, S.clips[seg.clip].duration) - seg.from).toFixed(1)}s)`;
      b.addEventListener("click", () => { playClip(seg.clip, seg.from, true, seg); S.playing = true; refreshAct(); });
      clips.appendChild(b);
    });

    $("#mlPlay", root).addEventListener("click", () => {
      if (S.mode === "proc") return;
      if (S.mode === "bind") playClip(S.clip, 0, true);
      S.playing = !S.playing;
      refreshAct();
    });
    $("#mlScrub", root).addEventListener("input", (e) => {
      if (S.mode === "proc") return;
      if (S.mode === "bind") playClip(S.clip, 0, true);
      S.playing = false;
      const a = S.actions[S.clip];
      a.time = S.from + parseFloat(e.target.value) * (S.to - S.from);
      refreshAct();
    });
    $("#mlSpeed", root).addEventListener("input", (e) => {
      S.speed = parseFloat(e.target.value);
      $("#mlSpeedV", root).textContent = `${S.speed.toFixed(1)}×`;
    });

    const jl = $("#mlJoints", root);
    JOINTS.forEach(([id, label]) => {
      if (!S.bones[id]) return;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ml-chip";
      b.dataset.joint = id;
      b.textContent = label;
      b.addEventListener("click", () => selectJoint(id));
      jl.appendChild(b);
    });
    ["X", "Y", "Z"].forEach((ax) => {
      $(`#ml${ax}`, root).addEventListener("input", () => {
        if (!S.selected) return;
        const v = (n) => rad(parseFloat($(`#ml${n}`, root).value));
        e1.set(v("X"), v("Y"), v("Z"), "XYZ");
        S.off.set(S.selected, new THREE.Quaternion().setFromEuler(e1));
        readSliders();
      });
    });
    $("#mlResetJ", root).addEventListener("click", () => {
      if (S.selected) S.off.delete(S.selected);
      readSliders();
    });
    $("#mlResetAll", root).addEventListener("click", () => { S.off.clear(); readSliders(); });
    $("#mlDrag", root).addEventListener("change", (e) => { S.drag = e.target.checked; canvas.style.cursor = S.drag ? "crosshair" : ""; });

    const sc = $("#mlScenes", root);
    SCENES.forEach((s, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ml-chip" + (i === 0 ? " is-on" : "");
      b.textContent = s.label;
      b.addEventListener("click", () => {
        stage.style.background = s.css;
        $$(".ml-chip", sc).forEach((c) => c.classList.toggle("is-on", c === b));
        floor.material.opacity = s.id === "light" || s.id === "ink" ? 0.28 : 0.45;
      });
      sc.appendChild(b);
    });
    stage.style.background = SCENES[0].css;

    $("#mlRot", root).addEventListener("input", (e) => {
      holder.rotation.y = rad(parseFloat(e.target.value));
      $("#mlRotV", root).textContent = `${e.target.value}°`;
    });
    $("#mlScale", root).addEventListener("input", (e) => {
      holder.scale.setScalar(parseFloat(e.target.value) / 100);
      $("#mlScaleV", root).textContent = `${e.target.value}%`;
    });
    $("#mlLight", root).addEventListener("input", (e) => {
      const k = parseFloat(e.target.value) / 100;
      hemi.intensity = 1.5 * k;
      key.intensity = 2.6 * k;
      rim.intensity = 1.6 * k;
      fill.intensity = 0.9 * k;
      $("#mlLightV", root).textContent = `${e.target.value}%`;
    });
    $("#mlSpin", root).addEventListener("change", (e) => { controls.autoRotate = e.target.checked; controls.autoRotateSpeed = 2.2; });
    $("#mlShadow", root).addEventListener("change", (e) => { S.shadow = e.target.checked; floor.visible = S.shadow; key.castShadow = S.shadow; });
    $("#mlHold", root).addEventListener("change", (e) => { S.hold = e.target.checked; });
    $("#mlBoltForce", root).addEventListener("change", (e) => { S.boltForce = e.target.checked; });
    $("#mlBs", root).addEventListener("input", (e) => {
      S.boltSize = parseFloat(e.target.value) / 100;
      $("#mlBsV", root).textContent = `${e.target.value}%`;
    });
    const el = $("#mlExprs", root);
    EXPRS.forEach((e) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ml-chip" + (e.id === "n" ? " is-on" : "");
      b.textContent = e.label;
      b.addEventListener("click", () => { S.ex.id = e.id; $$(".ml-chip", el).forEach((c) => c.classList.toggle("is-on", c === b)); });
      el.appendChild(b);
    });
    $("#mlExI", root).addEventListener("input", (e) => { S.ex.k = parseFloat(e.target.value) / 100; $("#mlExIV", root).textContent = `${e.target.value}%`; });
    $("#mlBlink", root).addEventListener("change", (e) => { S.ex.blink = e.target.checked; });
    $("#mlSkin", root).addEventListener("input", (e) => { S.skinU.value = parseFloat(e.target.value) / 100; $("#mlSkinV", root).textContent = `${e.target.value}%`; });
    $("#mlBolt", root).addEventListener("change", syncVisibility);
    $("#mlGuitar", root).addEventListener("change", syncVisibility);
    $("#mlPet", root).addEventListener("change", syncVisibility);
    $("#mlCam", root).addEventListener("click", () => frameModel(true));
    $("#mlShot", root).addEventListener("click", () => {
      render();
      const a = document.createElement("a");
      a.download = "melissa.png";
      a.href = canvas.toDataURL("image/png");
      a.click();
    });
    refreshAct();
  }

  const $$ = (sel, el) => Array.from(el.querySelectorAll(sel));

  function refreshAct() {
    $$(".ml-item", root).forEach((b) => b.classList.toggle("is-on", b.dataset.proc ? S.mode === "proc" && S.proc.id === b.dataset.proc : S.mode === "clip" && S.seg === SEGMENTS[+b.dataset.seg]));
    $("#mlPlay", root).textContent = S.playing ? "Tạm dừng" : "Phát";
  }

  function selectJoint(id) {
    S.selected = id;
    $$(".ml-chip[data-joint]", root).forEach((c) => c.classList.toggle("is-on", c.dataset.joint === id));
    const j = JOINTS.find((x) => x[0] === id);
    $("#mlSelName", root).textContent = j ? j[1] : id;
    readSliders();
  }

  function readSliders() {
    const q = S.selected && S.off.get(S.selected);
    if (q) e1.setFromQuaternion(q, "XYZ");
    else e1.set(0, 0, 0);
    [["X", e1.x], ["Y", e1.y], ["Z", e1.z]].forEach(([ax, v]) => {
      const d = Math.round(deg(v));
      $(`#ml${ax}`, root).value = d;
      $(`#ml${ax}v`, root).textContent = `${d}°`;
    });
  }

  // tab
  $$(".ml-tabs button", root).forEach((b) => {
    b.addEventListener("click", () => {
      $$(".ml-tabs button", root).forEach((x) => x.classList.toggle("is-on", x === b));
      $$(".ml-tab", root).forEach((p) => (p.hidden = p.dataset.pane !== b.dataset.tab));
    });
  });
  $(".ml-fab", root).addEventListener("click", () => root.classList.toggle("is-sheet"));

  // ảnh thu nhỏ cho các tư thế
  function makeThumbs() {
    const box = $("#mlPoses", root);
    const tw = 150;
    const th = 200;
    const old = { pos: camera.position.clone(), tgt: controls.target.clone() };
    const keep = { mode: S.mode, clip: S.clip, seg: S.seg, t: S.actions[S.clip] ? S.actions[S.clip].time : 0, playing: S.playing };
    const offKeep = new Map(S.off);
    S.off.clear();
    marker.visible = false;
    floor.visible = false;
    const petsHidden = [];
    S.model.traverse((n) => { if (n.userData.pet && n.visible) { n.visible = false; petsHidden.push(n); } });
    POSES.concat(PROCS.map((pr) => ({ proc: pr, label: pr.label }))).forEach((p) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "ml-pose";
      const c = document.createElement("canvas");
      c.width = tw * 1.5;
      c.height = th * 1.5;
      cell.appendChild(c);
      const lab = document.createElement("span");
      lab.textContent = p.label;
      cell.appendChild(lab);
      cell.addEventListener("click", () => { pickPose(p); $$(".ml-pose", root).forEach((x) => x.classList.toggle("is-on", x === cell)); });
      box.appendChild(cell);
      cell._p = p;
    });
    // vẽ ảnh: dùng đúng đường render chính, cắt vùng giữa tỉ lệ 3:4
    try {
      const hgt = S.height;
      const dist = (hgt * 0.62) / Math.tan((camera.fov * Math.PI) / 360) * 1.08;
      camera.position.set(0, hgt * 0.5, dist);
      camera.lookAt(0, hgt * 0.5, 0);
      camera.updateMatrixWorld(true);
      holder.rotation.y = 0;
      $$(".ml-pose", root).forEach((cell) => {
        const p = cell._p;
        if (p.bind) {
          S.mode = "bind";
        } else if (p.proc) {
          playProc(p.proc, false);
        } else {
          S.mode = "clip";
          S.clip = p.clip;
          Object.values(S.actions).forEach((a) => a.stop());
          const a = S.actions[p.clip];
          a.reset().play();
          a.time = p.t;
          a.paused = true;
        }
        step(0);
        holdInPlace();
        S.model.updateMatrixWorld(true);
        renderer.render(scene, camera);
        const W = canvas.width;
        const H = canvas.height;
        const sw = Math.min(W, H * 0.75);
        const dst = cell.firstChild;
        const ctx2 = dst.getContext("2d");
        ctx2.clearRect(0, 0, dst.width, dst.height);
        ctx2.drawImage(canvas, (W - sw) / 2, 0, sw, H, 0, 0, dst.width, dst.height);
      });
    } finally {
      camera.position.copy(old.pos);
      controls.target.copy(old.tgt);
      holder.rotation.y = rad(parseFloat($("#mlRot", root).value));
      floor.visible = S.shadow;
      petsHidden.forEach((n) => (n.visible = true));
      resize();
      S.off = offKeep;
      Object.values(S.actions).forEach((a) => a.stop());
      if (keep.mode === "bind") {
        S.mode = "bind";
      } else if (keep.mode === "proc") {
        playProc(S.proc, keep.playing);
      } else {
        playClip(keep.clip, keep.t, true, keep.seg);
        S.playing = keep.playing;
      }
      S.xf = null;
      S.procCache = null;
      S.ready = true;
      controls.update();
    }
  }

  // ---- Kéo trực tiếp trên model để xoay khớp ----
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let dragging = null;

  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (!S.drag || !S.model || e.button !== 0) return;
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const meshes = [];
      S.model.traverse((n) => { if ((n.isSkinnedMesh || n.isMesh) && n.visible && !n.userData.bolt) meshes.push(n); });
      const hit = ray.intersectObjects(meshes, false)[0];
      if (!hit) return;
      let best = null;
      let bd = Infinity;
      const v = new THREE.Vector3();
      JOINTS.forEach(([id]) => {
        const b = S.bones[id];
        if (!b) return;
        b.getWorldPosition(v);
        const d = v.distanceToSquared(hit.point);
        if (d < bd) { bd = d; best = id; }
      });
      if (!best) return;
      controls.enabled = false;
      selectJoint(best);
      dragging = { x: e.clientX, y: e.clientY, id: e.pointerId };
      canvas.setPointerCapture(e.pointerId);
    },
    true
  );
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging || !S.selected) return;
    const dx = e.clientX - dragging.x;
    const dy = e.clientY - dragging.y;
    dragging.x = e.clientX;
    dragging.y = e.clientY;
    const b = S.bones[S.selected];
    if (!b) return;
    const camQ = camera.quaternion;
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camQ);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camQ);
    const dw = new THREE.Quaternion()
      .setFromAxisAngle(up, dx * 0.012)
      .multiply(new THREE.Quaternion().setFromAxisAngle(right, dy * 0.012));
    const bw = new THREE.Quaternion();
    b.getWorldQuaternion(bw);
    const local = bw.clone().invert().multiply(dw).multiply(bw);
    const cur = S.off.get(S.selected) || new THREE.Quaternion();
    S.off.set(S.selected, cur.clone().multiply(local).normalize());
    readSliders();
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = null;
    controls.enabled = true;
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  // ---- Vòng lặp ----
  const clock = new THREE.Clock();
  let raf = 0;
  const v3 = new THREE.Vector3();
  function render() {
    renderer.render(scene, camera);
  }
  function loop() {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (S.run) {
      step(dt);
      holdInPlace();
      if (S.selected && S.bones[S.selected]) {
        S.bones[S.selected].getWorldPosition(v3);
        marker.position.copy(v3);
        marker.visible = !$(".ml-tab[data-pane=joint]", root).hidden;
      } else marker.visible = false;
      const a = S.actions[S.clip];
      if (S.mode === "clip" && a && S.playing) {
        const d = S.clips[S.clip].duration;
        const tt = a.time % d;
        $("#mlScrub", root).value = Math.min(1, Math.max(0, (tt - S.from) / (S.to - S.from)));
        $("#mlTime", root).textContent = `${tt.toFixed(2)}s`;
      }
    }
    controls.update();
    render();
  }

  new ResizeObserver(() => { resize(); if (S.run) frameModel(false); }).observe(stage);
  resize();

  return {
    resume() {
      if (!raf) {
        clock.getDelta();
        loop();
      }
      resize();
    },
    pause() {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}
