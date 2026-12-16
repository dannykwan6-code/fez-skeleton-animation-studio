import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { adapterFor, type LoadedModel } from './adapters';
import {
  buildBoneTree,
  computeWeightStats,
  formatSeconds,
  perVertexWeights,
  weightColor,
  type BoneTreeNode,
} from './lib/analysis';
import './style.css';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const viewport = $('viewport');
const statusEl = $('status');
const errorBanner = $('errorBanner');

// ---------------------------------------------------------------- scene setup
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x14171c);
scene.fog = new THREE.Fog(0x14171c, 12, 30);

const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 100);
camera.position.set(2.6, 1.9, 3.4);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.1, 0);
controls.enableDamping = true;

scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x2a2118, 1.1));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(3, 5, 4);
scene.add(key);
const rim = new THREE.DirectionalLight(0x88bbff, 0.9);
rim.position.set(-4, 3, -3);
scene.add(rim);

const grid = new THREE.GridHelper(10, 20, 0x3a4356, 0x262d3a);
scene.add(grid);

const marker = new THREE.Mesh(
  new THREE.SphereGeometry(0.045, 20, 14),
  new THREE.MeshBasicMaterial({ color: 0xe8b64c, depthTest: false, transparent: true, opacity: 0.95 }),
);
marker.renderOrder = 999;
marker.visible = false;
scene.add(marker);

function resize() {
  const w = viewport.clientWidth || 1;
  const h = viewport.clientHeight || 1;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(viewport);
resize();

// ---------------------------------------------------------------- state
interface StudioState {
  sourceName: string | null;
  boneNames: string[];
  clipNames: string[];
  selectedBone: string | null;
  weightsVisible: boolean;
  skeletonVisible: boolean;
  playing: boolean;
  currentClip: string | null;
  currentTime: number;
  error: string | null;
}

let modelRoot: THREE.Group | null = null;
let skeletonHelper: THREE.SkeletonHelper | null = null;
let bones: THREE.Bone[] = [];
let boneIndexOf = new Map<THREE.Bone, number>();
let skinnedMeshes: THREE.SkinnedMesh[] = [];
let bindPose = new Map<THREE.Bone, { q: THREE.Quaternion; p: THREE.Vector3 }>();
let selectedBone: THREE.Bone | null = null;
let mixer: THREE.AnimationMixer | null = null;
let clips: THREE.AnimationClip[] = [];
let currentAction: THREE.AnimationAction | null = null;
let currentClip: THREE.AnimationClip | null = null;
let playing = false;
let scrubbing = false;
let lastError: string | null = null;
const originalMaterials = new Map<THREE.SkinnedMesh, THREE.Material | THREE.Material[]>();

function getState(): StudioState {
  return {
    sourceName: modelRoot?.name || null,
    boneNames: bones.map((b) => b.name),
    clipNames: clips.map((c) => c.name),
    selectedBone: selectedBone?.name ?? null,
    weightsVisible: $<HTMLInputElement>('toggleWeights').checked,
    skeletonVisible: skeletonHelper?.visible ?? false,
    playing,
    currentClip: currentClip?.name ?? null,
    currentTime: currentAction?.time ?? 0,
    error: lastError,
  };
}
(window as unknown as { __studio: { getState: () => StudioState } }).__studio = { getState };

function setStatus(text: string) {
  statusEl.textContent = text;
}
function showError(text: string | null) {
  lastError = text;
  errorBanner.hidden = !text;
  errorBanner.textContent = text ?? '';
}

function dl(el: HTMLElement, rows: Array<[string, string]>) {
  el.innerHTML = rows
    .map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`)
    .join('');
}
function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}

// ---------------------------------------------------------------- loading
async function loadFromBuffer(fileName: string, data: ArrayBuffer, note?: string) {
  showError(null);
  const adapter = adapterFor(fileName);
  if (!adapter) {
    showError(`不支援的檔案格式：「${fileName}」。請使用 .glb / .gltf。`);
    setStatus('載入失敗：不支援的格式');
    return;
  }
  setStatus(`載入中：${fileName}（${adapter.label}）…`);
  try {
    const loaded = await adapter.load(data, fileName);
    if (note) loaded.warnings.push(note);
    setupModel(loaded);
    setStatus(
      `已載入 ${fileName}：${bones.length} 條骨、${clips.length} 個 animation clip。` +
        '喺左邊樹狀圖揀骨，或者撳 ▶ 播放動畫。',
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    showError(`載入失敗：${message}`);
    setStatus('載入失敗，詳情見上方錯誤訊息。');
  }
}

async function loadSample() {
  const url = `${import.meta.env.BASE_URL}models/test-rig-procedural.glb`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`測試模型 fetch 失敗：HTTP ${res.status}`);
  await loadFromBuffer(
    'test-rig-procedural.glb',
    await res.arrayBuffer(),
    '程序生成測試模型同測試動畫，唔係原版 FEZ 模型／動畫。',
  );
}

function disposeModel() {
  if (modelRoot) {
    scene.remove(modelRoot);
    modelRoot.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => m?.dispose());
      }
    });
  }
  if (skeletonHelper) {
    scene.remove(skeletonHelper);
    skeletonHelper.geometry.dispose();
  }
  modelRoot = null;
  skeletonHelper = null;
  bones = [];
  boneIndexOf = new Map();
  skinnedMeshes = [];
  bindPose = new Map();
  selectedBone = null;
  mixer = null;
  clips = [];
  currentAction = null;
  currentClip = null;
  playing = false;
  originalMaterials.clear();
  marker.visible = false;
}

function setupModel(loaded: LoadedModel) {
  disposeModel();
  modelRoot = loaded.scene;
  modelRoot.name = loaded.sourceName;
  scene.add(modelRoot);

  // Collect bones: primary skeleton order first (that is the skin index
  // space), then any extra bones not referenced by a skin.
  const seen = new Set<THREE.Bone>();
  modelRoot.traverse((obj) => {
    const mesh = obj as THREE.SkinnedMesh;
    if (mesh.isSkinnedMesh) {
      skinnedMeshes.push(mesh);
      for (const bone of mesh.skeleton.bones) {
        if (!seen.has(bone)) {
          seen.add(bone);
          bones.push(bone);
        }
      }
    }
  });
  modelRoot.traverse((obj) => {
    const bone = obj as THREE.Bone;
    if (bone.isBone && !seen.has(bone)) {
      seen.add(bone);
      bones.push(bone);
    }
  });
  bones.forEach((bone, i) => {
    boneIndexOf.set(bone, i);
    bindPose.set(bone, { q: bone.quaternion.clone(), p: bone.position.clone() });
  });

  if (bones.length > 0) {
    skeletonHelper = new THREE.SkeletonHelper(modelRoot);
    const mat = skeletonHelper.material as THREE.LineBasicMaterial;
    mat.depthTest = false;
    mat.transparent = true;
    mat.opacity = 0.9;
    skeletonHelper.renderOrder = 998;
    skeletonHelper.visible = $<HTMLInputElement>('toggleSkeleton').checked;
    scene.add(skeletonHelper);
  }

  clips = loaded.animations;
  mixer = new THREE.AnimationMixer(modelRoot);

  updateModelInfo(loaded);
  buildBoneTreeUi();
  buildClipListUi();
  selectBone(bones[0] ?? null);
  if (clips.length > 0) selectClip(clips[0], false);
  frameModel();
  updateTimelineUi();
}

function updateModelInfo(loaded: LoadedModel) {
  let meshCount = 0;
  let vertexCount = 0;
  let triangleCount = 0;
  modelRoot?.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      meshCount++;
      const pos = mesh.geometry.getAttribute('position');
      vertexCount += pos?.count ?? 0;
      triangleCount += mesh.geometry.index
        ? mesh.geometry.index.count / 3
        : (pos?.count ?? 0) / 3;
    }
  });
  const box = new THREE.Box3().setFromObject(modelRoot!);
  const size = box.getSize(new THREE.Vector3());
  dl($('modelInfo'), [
    ['檔案', loaded.sourceName],
    ['Mesh', `${meshCount}（SkinnedMesh ${skinnedMeshes.length}）`],
    ['頂點 / 三角面', `${vertexCount.toLocaleString()} / ${Math.round(triangleCount).toLocaleString()}`],
    ['骨骼', String(bones.length)],
    ['Animation Clips', String(clips.length)],
    ['尺寸 (XYZ)', `${size.x.toFixed(2)} × ${size.y.toFixed(2)} × ${size.z.toFixed(2)}`],
    ...loaded.warnings.map((w): [string, string] => ['注意', w]),
  ]);
}

function frameModel() {
  if (!modelRoot) return;
  const box = new THREE.Box3().setFromObject(modelRoot);
  if (box.isEmpty()) return;
  const centre = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const radius = Math.max(size.x, size.y, size.z) * 0.5 || 1;
  const dist = radius / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.35;
  controls.target.copy(centre);
  camera.position.set(centre.x + dist * 0.55, centre.y + dist * 0.35, centre.z + dist * 0.85);
  camera.near = Math.max(dist / 100, 0.01);
  camera.far = dist * 50;
  camera.updateProjectionMatrix();
  controls.update();
}

// ---------------------------------------------------------------- bone tree
function buildBoneTreeUi() {
  const container = $('boneTree');
  if (bones.length === 0) {
    container.innerHTML = '<p class="muted">呢個模型冇骨骼（冇 Skin / Bone）。</p>';
    return;
  }
  const flat = bones.map((bone, index) => {
    const parent = bone.parent as THREE.Bone | null;
    return {
      name: bone.name || `(unnamed ${index})`,
      index,
      parentIndex: parent?.isBone ? (boneIndexOf.get(parent) ?? null) : null,
    };
  });
  const renderNodes = (nodes: BoneTreeNode[]): string =>
    '<ul>' +
    nodes
      .map(
        (n) =>
          `<li data-name="${escapeHtml(n.name.toLowerCase())}">` +
          `<button type="button" data-bone-index="${n.index}">` +
          `<span class="idx">#${n.index}</span>${escapeHtml(n.name)}</button>` +
          (n.children.length ? renderNodes(n.children) : '') +
          '</li>',
      )
      .join('') +
    '</ul>';
  container.innerHTML = renderNodes(buildBoneTree(flat));
  container.querySelectorAll<HTMLButtonElement>('button[data-bone-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bone = bones[Number(btn.dataset.boneIndex)];
      if (bone) selectBone(bone);
    });
  });
}

function selectBone(bone: THREE.Bone | null) {
  selectedBone = bone;
  document.querySelectorAll('#boneTree button').forEach((btn) => {
    const el = btn as HTMLButtonElement;
    el.classList.toggle(
      'selected',
      bone !== null && Number(el.dataset.boneIndex) === boneIndexOf.get(bone),
    );
  });
  marker.visible = bone !== null;
  syncRotationSliders();
  updateSelectedInfo();
  updateWeightStats();
  applyWeightVisualization();
}

function updateSelectedInfo() {
  const el = $('selectedInfo');
  if (!selectedBone) {
    dl(el, [['狀態', '未選擇']]);
    return;
  }
  const bone = selectedBone;
  const parent = bone.parent;
  const world = new THREE.Vector3();
  bone.getWorldPosition(world);
  const deg = (r: number) => `${THREE.MathUtils.radToDeg(r).toFixed(1)}°`;
  dl(el, [
    ['名稱', bone.name || '(unnamed)'],
    ['索引', `#${boneIndexOf.get(bone) ?? '?'}`],
    ['父骨骼', (parent as THREE.Bone | null)?.isBone ? parent!.name : parent ? `${parent.name || parent.type}（非骨骼）` : '（root）'],
    ['子骨骼', bone.children.filter((c) => (c as THREE.Bone).isBone).map((c) => c.name).join(', ') || '（無）'],
    ['本地位置', bone.position.toArray().map((v) => v.toFixed(3)).join(', ')],
    ['世界位置', world.toArray().map((v) => v.toFixed(3)).join(', ')],
    ['本地旋轉', `X ${deg(bone.rotation.x)} · Y ${deg(bone.rotation.y)} · Z ${deg(bone.rotation.z)}`],
  ]);
}

// ---------------------------------------------------------------- skin weights
function applyWeightVisualization() {
  const enabled = $<HTMLInputElement>('toggleWeights').checked;
  $('weightLegend').hidden = !enabled;
  for (const mesh of skinnedMeshes) {
    if (!originalMaterials.has(mesh)) originalMaterials.set(mesh, mesh.material);
    if (!enabled || !selectedBone) {
      mesh.material = originalMaterials.get(mesh)!;
      continue;
    }
    const skinIndex = mesh.geometry.getAttribute('skinIndex');
    const skinWeight = mesh.geometry.getAttribute('skinWeight');
    if (!skinIndex || !skinWeight) continue;
    const boneInSkeleton = mesh.skeleton.bones.indexOf(selectedBone);
    const weights =
      boneInSkeleton >= 0
        ? perVertexWeights(skinIndex.array, skinWeight.array, boneInSkeleton)
        : new Float32Array(skinIndex.count);
    const colors = new Float32Array(skinIndex.count * 3);
    for (let v = 0; v < skinIndex.count; v++) {
      const [r, g, b] = weightColor(weights[v]);
      colors.set([r, g, b], v * 3);
    }
    mesh.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    mesh.material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  }
}

function updateWeightStats() {
  const el = $('weightStats');
  if (!selectedBone) {
    dl(el, [['狀態', '選擇骨骼後顯示']]);
    return;
  }
  let vertices = 0;
  let influenced = 0;
  let max = 0;
  let weightedSum = 0;
  for (const mesh of skinnedMeshes) {
    const boneInSkeleton = mesh.skeleton.bones.indexOf(selectedBone);
    if (boneInSkeleton < 0) continue;
    const skinIndex = mesh.geometry.getAttribute('skinIndex');
    const skinWeight = mesh.geometry.getAttribute('skinWeight');
    if (!skinIndex || !skinWeight) continue;
    const s = computeWeightStats(skinIndex.array, skinWeight.array, boneInSkeleton);
    vertices += s.vertexCount;
    influenced += s.influencedCount;
    max = Math.max(max, s.maxWeight);
    weightedSum += s.meanInfluencedWeight * s.influencedCount;
  }
  dl(el, [
    ['骨骼', selectedBone.name],
    ['受影響頂點', `${influenced.toLocaleString()} / ${vertices.toLocaleString()}`],
    ['最大權重', max.toFixed(3)],
    ['受影響頂點平均權重', influenced ? (weightedSum / influenced).toFixed(3) : '0.000'],
  ]);
}

// ---------------------------------------------------------------- pose editing
const rotAxes = [
  { input: $<HTMLInputElement>('rotX'), label: $('rotXVal'), axis: 'x' as const },
  { input: $<HTMLInputElement>('rotY'), label: $('rotYVal'), axis: 'y' as const },
  { input: $<HTMLInputElement>('rotZ'), label: $('rotZVal'), axis: 'z' as const },
];

function syncRotationSliders() {
  for (const { input, label, axis } of rotAxes) {
    const deg = selectedBone ? THREE.MathUtils.radToDeg(selectedBone.rotation[axis]) : 0;
    input.value = String(Math.round(THREE.MathUtils.clamp(deg, -180, 180)));
    label.textContent = `${Math.round(deg)}°`;
    input.disabled = !selectedBone;
  }
}

for (const { input, label, axis } of rotAxes) {
  input.addEventListener('input', () => {
    if (!selectedBone) return;
    pauseAnimation(); // hold the pose so the deformation stays visible
    selectedBone.rotation[axis] = THREE.MathUtils.degToRad(Number(input.value));
    label.textContent = `${input.value}°`;
    updateSelectedInfo();
  });
}

function resetBoneRotation() {
  if (!selectedBone) return;
  const bind = bindPose.get(selectedBone);
  if (bind) selectedBone.quaternion.copy(bind.q);
  syncRotationSliders();
  updateSelectedInfo();
}

function resetPose() {
  if (currentAction) currentAction.stop();
  playing = false;
  for (const bone of bones) {
    const bind = bindPose.get(bone);
    if (bind) {
      bone.quaternion.copy(bind.q);
      bone.position.copy(bind.p);
    }
  }
  syncRotationSliders();
  updateSelectedInfo();
  updateTimelineUi();
}

// ---------------------------------------------------------------- animation
function buildClipListUi() {
  const container = $('clipList');
  if (clips.length === 0) {
    container.innerHTML = '<p class="muted">呢個模型冇 Animation Clip。</p>';
    return;
  }
  container.innerHTML = '';
  clips.forEach((clip) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.clip = clip.name;
    btn.innerHTML =
      `${escapeHtml(clip.name)}<span class="dur">${formatSeconds(clip.duration)} · ` +
      `${clip.tracks.length} tracks</span>`;
    btn.addEventListener('click', () => selectClip(clip, true));
    container.appendChild(btn);
  });
}

function selectClip(clip: THREE.AnimationClip, autoplay: boolean) {
  if (!mixer) return;
  if (currentAction) currentAction.stop();
  currentClip = clip;
  currentAction = mixer.clipAction(clip);
  currentAction.enabled = true;
  applyLoopSetting();
  currentAction.time = 0;
  document.querySelectorAll('#clipList button').forEach((btn) => {
    (btn as HTMLButtonElement).classList.toggle(
      'active',
      (btn as HTMLButtonElement).dataset.clip === clip.name,
    );
  });
  if (autoplay) playAnimation();
  else {
    currentAction.play();
    currentAction.paused = true;
    playing = false;
    mixer.update(0);
  }
  updateTimelineUi();
}

function applyLoopSetting() {
  if (!currentAction) return;
  const loop = $<HTMLInputElement>('loopToggle').checked;
  currentAction.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
  currentAction.clampWhenFinished = !loop;
}

function playAnimation() {
  if (!currentClip && clips.length > 0) selectClip(clips[0], false);
  if (!currentAction) return;
  currentAction.paused = false;
  currentAction.play();
  playing = true;
}
function pauseAnimation() {
  if (currentAction) currentAction.paused = true;
  playing = false;
}
function stopAnimation() {
  resetPose(); // stop + back to bind pose, timeline to 0
}

function updateTimelineUi() {
  const duration = currentClip?.duration ?? 0;
  const time = currentAction?.time ?? 0;
  if (!scrubbing) {
    $<HTMLInputElement>('timelineRange').value = String(
      duration > 0 ? Math.round((time / duration) * 1000) : 0,
    );
  }
  $('timeLabel').textContent = `${formatSeconds(time)} / ${formatSeconds(duration)}`;
}

// ---------------------------------------------------------------- UI wiring
$('fileInput').addEventListener('change', async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) await loadFromBuffer(file.name, await file.arrayBuffer());
});
$('sampleBtn').addEventListener('click', () => {
  loadSample().catch((err) => showError(String(err)));
});
$('frameBtn').addEventListener('click', frameModel);
$('toggleSkeleton').addEventListener('change', (e) => {
  if (skeletonHelper) skeletonHelper.visible = (e.target as HTMLInputElement).checked;
});
$('toggleWeights').addEventListener('change', applyWeightVisualization);
$('resetPoseBtn').addEventListener('click', resetPose);
$('resetBoneBtn').addEventListener('click', resetBoneRotation);
$('playBtn').addEventListener('click', playAnimation);
$('pauseBtn').addEventListener('click', pauseAnimation);
$('stopBtn').addEventListener('click', stopAnimation);
$('loopToggle').addEventListener('change', applyLoopSetting);
$('speedRange').addEventListener('input', (e) => {
  const speed = Number((e.target as HTMLInputElement).value);
  $('speedVal').textContent = `${speed.toFixed(2)}×`;
  if (mixer) mixer.timeScale = speed;
});

const timeline = $<HTMLInputElement>('timelineRange');
timeline.addEventListener('pointerdown', () => (scrubbing = true));
window.addEventListener('pointerup', () => (scrubbing = false));
timeline.addEventListener('input', () => {
  if (!currentAction || !currentClip || !mixer) return;
  pauseAnimation();
  currentAction.play();
  currentAction.paused = true;
  currentAction.time = (Number(timeline.value) / 1000) * currentClip.duration;
  mixer.update(0);
  syncRotationSliders();
  updateSelectedInfo();
  updateTimelineUi();
});

$('boneSearch').addEventListener('input', (e) => {
  const query = (e.target as HTMLInputElement).value.trim().toLowerCase();
  document.querySelectorAll<HTMLElement>('#boneTree li').forEach((li) => {
    const matches =
      !query ||
      (li.dataset.name ?? '').includes(query) ||
      li.querySelector(`li[data-name*="${CSS.escape(query)}"]`) !== null;
    li.style.display = matches ? '' : 'none';
  });
});

const wrap = $('viewportWrap');
wrap.addEventListener('dragover', (e) => {
  e.preventDefault();
  wrap.classList.add('dragging');
});
wrap.addEventListener('dragleave', () => wrap.classList.remove('dragging'));
wrap.addEventListener('drop', async (e) => {
  e.preventDefault();
  wrap.classList.remove('dragging');
  const file = e.dataTransfer?.files?.[0];
  if (file) await loadFromBuffer(file.name, await file.arrayBuffer());
});

// ---------------------------------------------------------------- render loop
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  if (mixer && playing) {
    mixer.update(delta);
    updateTimelineUi();
    if (selectedBone) {
      syncRotationSliders();
      updateSelectedInfo();
    }
  }
  if (selectedBone && marker.visible) {
    selectedBone.getWorldPosition(marker.position);
  }
  controls.update();
  renderer.render(scene, camera);
}
animate();

// ---------------------------------------------------------------- boot / demo / autotest
async function boot() {
  await loadSample();
  const params = new URLSearchParams(location.search);

  if (params.has('demo')) {
    // Deterministic pose for screenshots: wave clip mid-pose + weight view.
    const arm = bones.find((b) => b.name === 'UpperArm_L');
    if (arm) selectBone(arm);
    $<HTMLInputElement>('toggleWeights').checked = true;
    applyWeightVisualization();
    if (currentAction && currentClip && mixer) {
      currentAction.time = 1.0;
      mixer.update(0);
    }
    syncRotationSliders();
    updateSelectedInfo();
    updateTimelineUi();
  }

  if (params.has('autotest')) {
    const results: Record<string, unknown> = {};
    results.boneCount = bones.length;
    results.clipNames = clips.map((c) => c.name);
    results.skeletonHelper = skeletonHelper !== null;

    const arm = bones.find((b) => b.name === 'UpperArm_L');
    if (arm) {
      selectBone(arm);
      results.selectedBone = getState().selectedBone;
      $<HTMLInputElement>('toggleWeights').checked = true;
      applyWeightVisualization();
      results.weightStatsText = $('weightStats').textContent?.replace(/\s+/g, ' ').trim();

      const before = arm.quaternion.clone();
      const rotZ = $<HTMLInputElement>('rotZ');
      rotZ.value = '45';
      rotZ.dispatchEvent(new Event('input'));
      results.manualRotationChangedPose = !arm.quaternion.equals(before);
      results.manualRotationDeg = Math.round(THREE.MathUtils.radToDeg(arm.rotation.z));
    }

    resetPose();
    if (clips.length > 0 && mixer) {
      selectClip(clips[0], false);
      playAnimation();
      results.playingAfterPlay = getState().playing;
      mixer.update(0.5);
      results.timeAfterAdvance = Number((currentAction?.time ?? 0).toFixed(3));
      pauseAnimation();
      results.playingAfterPause = getState().playing;
      stopAnimation();
      results.timeAfterStop = currentAction?.time ?? 0;
    }
    results.error = lastError;
    const pre = $('autotestResults');
    pre.hidden = false;
    pre.textContent = `AUTOTEST ${JSON.stringify(results)}`;
    document.title += ' AUTOTEST DONE';
  }
}

boot().catch((err) => {
  showError(`啟動失敗：${err instanceof Error ? err.message : String(err)}`);
  setStatus('啟動失敗');
});
