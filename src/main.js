import './style.css';
import * as THREE from 'three';
import { AudioManager } from './audio.js';
import { PhysicsWorld } from './physics.js';
import {
  loadAllTextures,
  applyKhartoumEnvironment,
  addGlowSprite,
  buildKhartoumWorld,
  updateWorldAmbience
} from './world.js';
import { createWeaponsCatalog, buildWeaponRig } from './weapons.js';
import { MonsterManager } from './monsters.js';
import { CoopManager } from './multiplayer.js';
import { GamepadManager, ACTION_DEFS, getConnectedGamepadsList } from './gamepad.js';
import { WeatherSystem } from './weather.js';
import { VehicleManager } from './vehicles.js';
import { VoiceManager } from './voice.js';
import { PlayerAvatar } from './playerModel.js';
import { TimeShiftManager } from './timeshift.js';
import { ModelLibrary } from './modelLoader.js';
import { VolumetricSkyDome, CinematicPipeline } from './graphics.js';
import { CombatVFX } from './vfx.js';
import { drawFullCityMap, drawGtaMinimap, computeGpsRoute, mapCanvasPointToWorld } from './worldMap.js';
import { TrafficManager } from './traffic.js';
import { CarRadio } from './carRadio.js';
import { SplitScreenPlayer2 } from './splitscreen.js';
import { SudanesePerksManager } from './perks.js';
import { LeaderboardManager } from './leaderboard.js';
import { SafeHouseManager } from './safehouse.js';
import { CitizenManager } from './npcs.js';
import { MAIN_MISSIONS, SIDE_MISSIONS, HOUSE_UPGRADES } from './missions.js';
import { STORY_CASSETTES, buildEndingContent } from './story.js';
import { ActivitiesManager } from './activities.js';
import { KhartoumRealismManager } from './khartoumRealism.js';
import { InteriorsAndDistrictsManager } from './interiorsAndDistricts.js';
import { LivingCityManager } from './livingCity.js';
import { KhartoumCompleteExpansion } from './khartoumCompleteExpansion.js';
import { DowntownKhartoumManager } from './downtownKhartoum.js';
import { CityDensityAndNightManager } from './cityDensityAndNight.js';
import { MobilePerformanceEngine, detectHardwareTier } from './mobileOptimizer.js';
import { KhartoumActionOverhaul } from './gtaActionOverhaul.js';
import { CombatOverhaulManager } from './combatOverhaul.js';
import { BossOverhaulManager } from './bossOverhaul.js';
import { SafeHouseDefenseManager, BASE_DEFENSE_CATALOG } from './safehouseDefense.js';
import { HorrorAtmosphereManager } from './horrorAtmosphere.js';
import { StoryDramaManager } from './storyDrama.js';
import { PlayStationCheatManager } from './psCheats.js';

// ==================== PWA SERVICE WORKER & INSTALL ====================
let deferredInstallPrompt = null;
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const btn = document.getElementById('btn-install');
  if (btn) btn.textContent = 'تثبيت الأيقونة الآن';
});

document.getElementById('btn-install').addEventListener('click', async () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    try { await deferredInstallPrompt.userChoice; } catch (_) {}
    deferredInstallPrompt = null;
  } else {
    document.getElementById('install-modal').style.display = 'flex';
  }
});
document.getElementById('close-install-modal').addEventListener('click', () => {
  document.getElementById('install-modal').style.display = 'none';
});
document.getElementById('dismiss-rot-btn').addEventListener('click', () => {
  document.body.classList.add('hide-rot-bar');
});

// ==================== CAREER, PLAYER NAME & LEADERBOARD ====================
const STORAGE_KEY = 'echoes_khartoum_career_v7';
const NAME_KEY = 'echoes_khartoum_player_name';
const leaderboard = new LeaderboardManager();

const nameInput = document.getElementById('player-name-input');
try {
  const savedName = localStorage.getItem(NAME_KEY);
  if (savedName) nameInput.value = savedName;
} catch (_) {}
nameInput.addEventListener('input', () => {
  try { localStorage.setItem(NAME_KEY, nameInput.value.trim()); } catch (_) {}
});

function getPlayerName() {
  return (nameInput.value || '').trim() || 'ناجٍ سوداني';
}

function loadCareer() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { bestCp: 0, totalKills: 0, wins: 0, bestWave: 0, houseLevel: 1 };
  } catch (_) {
    return { bestCp: 0, totalKills: 0, wins: 0, bestWave: 0, houseLevel: 1 };
  }
}
function saveCareer(cp, kills, won, wave = 0, houseLvl = 1) {
  const c = loadCareer();
  c.bestCp = Math.max(c.bestCp, cp);
  c.totalKills += kills;
  if (won) c.wins += 1;
  c.bestWave = Math.max(c.bestWave || 0, wave);
  c.houseLevel = Math.max(c.houseLevel || 1, houseLvl);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(c)); } catch (_) {}
  updateCareerBanner(c);
}
function updateCareerBanner(c) {
  const el = document.getElementById('career-strip');
  if (el) el.textContent = `أعلى رصيد: ${c.bestCp} CP • الأصداء: ${c.totalKills} • انتصارات: ${c.wins} • مستوى المنزل: ${c.houseLevel || 1}`;
}
updateCareerBanner(loadCareer());

const CAMPAIGN_SAVE_KEY = 'echoes_khartoum_story_save_v11';
function loadStorySave() {
  try {
    const s = JSON.parse(localStorage.getItem(CAMPAIGN_SAVE_KEY));
    if (s && s.mission >= 2 && s.mission <= 15) return s;
  } catch (_) {}
  return null;
}
function saveStoryProgress() {
  if (gameMode !== 'story' || phase !== 'play') return;
  try {
    localStorage.setItem(CAMPAIGN_SAVE_KEY, JSON.stringify({
      mission: state.mission,
      cash: state.cash,
      dmgLevel: state.dmgLevel,
      dmgMult: state.dmgMult,
      goldSkin: state.goldSkin,
      houseLevel: safeHouse.houseLevel,
      hasShotgun: weapons.shotgun.owned,
      hasMp5: weapons.mp5.owned,
      hasPkm: weapons.pkm.owned,
      hasSniper: weapons.sniper.owned,
      hasJabana: perks.hasJabana,
      hasShai: perks.hasShai,
      notes: state.notes,
      drama: storyDrama.getSaveData()
    }));
  } catch (_) {}
}
function clearStorySave() {
  try { localStorage.removeItem(CAMPAIGN_SAVE_KEY); } catch (_) {}
}
const existingSave = loadStorySave();
if (existingSave) {
  const rBtn = document.getElementById('btn-resume');
  if (rBtn) {
    rBtn.style.display = 'block';
    rBtn.textContent = `متابعة القصة المحفوظة (المهمة ${existingSave.mission}/15 — ${MAIN_MISSIONS[existingSave.mission]?.title || ''})`;
  }
}

async function openLeaderboard() {
  document.getElementById('leaderboard-modal').style.display = 'flex';
  const listEl = document.getElementById('lb-list');
  const lblEl = document.getElementById('lb-mode-label');
  listEl.innerHTML = '<div style="text-align:center;color:#9ca3af;padding:18px;">جاري تحميل القائمة...</div>';
  const res = await leaderboard.fetchTopScores();
  lblEl.textContent = res.isGlobal ? 'لوحة أبطال الخرطوم العالمية (Firebase)' : 'لوحة أبطال الخرطوم (محلية — جاهزة للربط بـ Firebase)';
  listEl.innerHTML = '';
  res.scores.forEach((row, idx) => {
    const div = document.createElement('div');
    div.className = 'lb-row' + (idx === 0 ? ' top1' : '');
    div.innerHTML = `
      <span class="lb-rank">#${idx + 1}</span>
      <div><span class="lb-name">${row.name}</span><span class="lb-meta">${row.mode} • مرحلة ${row.wave}</span></div>
      <span class="lb-kills">${row.kills} قتيل</span>
      <span class="lb-score">${row.score} CP</span>
    `;
    listEl.appendChild(div);
  });
}
document.getElementById('btn-leaderboard').onclick = openLeaderboard;
document.getElementById('close-lb-modal').onclick = () => {
  document.getElementById('leaderboard-modal').style.display = 'none';
};

// ==================== PLAYSTATION / GAMEPAD CONTROLLER (V4 ENGINE) ====================
let padModalOpen = false;
let player2 = null;
let listeningKey = null;
let wizardQueue = [];
let captureCooldownUntil = 0;

function stopListening() {
  listeningKey = null;
  wizardQueue = [];
  const b = document.getElementById('pad-listen-banner');
  if (b) b.style.display = 'none';
  renderRemapGrid();
}
function openPadModal() {
  padModalOpen = true;
  mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false;
  document.exitPointerLock?.();
  syncPadSettingsUI();
  document.getElementById('gamepad-modal').style.display = 'flex';
}
function closePadModal() {
  stopListening();
  padModalOpen = false;
  document.getElementById('gamepad-modal').style.display = 'none';
  if (phase === 'play' && !shopOpen && !noteOpen && !missionModalOpen && !isTouch && !gamepad.connected) {
    canvas.requestPointerLock?.();
  }
}

document.getElementById('btn-pad-guide').addEventListener('click', openPadModal);
document.getElementById('pad-hud-badge').addEventListener('click', openPadModal);
document.getElementById('close-pad-modal').addEventListener('click', closePadModal);

const gamepad = new GamepadManager((connected, label) => {
  const menuSt = document.getElementById('pad-menu-status');
  const hudPill = document.getElementById('pad-hud-badge');
  if (connected) {
    menuSt.textContent = `متصل: ${label}`;
    menuSt.classList.add('connected');
    hudPill.style.display = 'inline-block';
    hudPill.textContent = label;
    showToast(`تم توصيل ${label}`, '#93c5fd');
  } else {
    menuSt.textContent = 'P1: وصّل ذراع سوني #1 أو كيبورد';
    menuSt.classList.remove('connected');
    hudPill.style.display = 'none';
  }
}, 0);

function startListeningFor(actionKey) {
  listeningKey = actionKey;
  captureCooldownUntil = performance.now() + 260;
  const def = ACTION_DEFS.find((d) => d.key === actionKey);
  const banner = document.getElementById('pad-listen-banner');
  const txt = document.getElementById('pad-listen-text');
  if (banner && txt && def) {
    banner.style.display = 'flex';
    const stepInfo = wizardQueue.length > 0 ? ` (متبقي ${wizardQueue.length})` : '';
    txt.textContent = `اضغط الزر المطلوب لوظيفة «${def.label}» في الذراع الآن${stepInfo}...`;
  }
  renderRemapGrid();
}

function renderRemapGrid() {
  const grid = document.getElementById('pad-remap-grid');
  if (!grid) return;
  grid.innerHTML = '';
  for (const def of ACTION_DEFS) {
    const isL = listeningKey === def.key;
    const row = document.createElement('div');
    row.className = 'remap-row' + (isL ? ' listening' : '');
    const curLbl = gamepad.getBindingLabel(def.key);
    row.innerHTML = `<div class="remap-info"><span class="remap-lbl">${def.label}</span><span class="remap-sub">GTA V: ${def.gtaHint} • الحالي: ${curLbl}</span></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'remap-btn';
    btn.textContent = isL ? 'اضغط الزر...' : 'تعيين';
    btn.onclick = () => { wizardQueue = []; startListeningFor(def.key); };
    row.appendChild(btn);
    grid.appendChild(row);
  }
}

function syncPadSettingsUI() {
  const p = gamepad.prefs;
  document.getElementById('pad-prof-auto').classList.toggle('sel', p.profileMode === 'auto');
  document.getElementById('pad-prof-ps3').classList.toggle('sel', p.profileMode === 'ps3_raw');
  document.getElementById('pad-prof-std').classList.toggle('sel', p.profileMode === 'standard');
  document.getElementById('pad-prof-ds4').classList.toggle('sel', p.profileMode === 'ds4_raw');
  document.getElementById('pad-prof-usb').classList.toggle('sel', p.profileMode === 'usb_generic');
  document.getElementById('pad-trig-ps4').classList.toggle('sel', p.triggerMode === 'ps4');
  document.getElementById('pad-trig-ps3').classList.toggle('sel', p.triggerMode === 'ps3');
  document.getElementById('pad-ax-auto').classList.toggle('sel', p.axisMode === 'auto');
  document.getElementById('pad-ax-23').classList.toggle('sel', p.axisMode === '2_3');
  document.getElementById('pad-ax-25').classList.toggle('sel', p.axisMode === '2_5');
  document.getElementById('pad-ax-34').classList.toggle('sel', p.axisMode === '3_4');

  const assistBtn = document.getElementById('pad-assist-btn');
  assistBtn.classList.toggle('sel', p.aimAssist);
  assistBtn.textContent = p.aimAssist ? 'Lock-On مفعّل' : 'تصويب يدوي';
  const invBtn = document.getElementById('pad-invert-btn');
  invBtn.classList.toggle('sel', p.invertY);
  invBtn.textContent = p.invertY ? 'معكوس Y' : 'عادي Y';
  document.getElementById('pad-sens-slider').value = String(p.sensitivity);
  document.getElementById('pad-sens-val').textContent = p.sensitivity.toFixed(1);
  if (player2) player2.gamepad.reloadPrefs();
  renderRemapGrid();
}

document.getElementById('pad-prof-auto').onclick = () => { gamepad.savePrefs({ profileMode: 'auto' }); syncPadSettingsUI(); };
document.getElementById('pad-prof-ps3').onclick  = () => { gamepad.savePrefs({ profileMode: 'ps3_raw' }); syncPadSettingsUI(); };
document.getElementById('pad-prof-std').onclick  = () => { gamepad.savePrefs({ profileMode: 'standard' }); syncPadSettingsUI(); };
document.getElementById('pad-prof-ds4').onclick  = () => { gamepad.savePrefs({ profileMode: 'ds4_raw' }); syncPadSettingsUI(); };
document.getElementById('pad-prof-usb').onclick  = () => { gamepad.savePrefs({ profileMode: 'usb_generic' }); syncPadSettingsUI(); };
document.getElementById('pad-trig-ps4').onclick  = () => { gamepad.savePrefs({ triggerMode: 'ps4' }); syncPadSettingsUI(); };
document.getElementById('pad-trig-ps3').onclick  = () => { gamepad.savePrefs({ triggerMode: 'ps3' }); syncPadSettingsUI(); };
document.getElementById('pad-ax-auto').onclick   = () => { gamepad.savePrefs({ axisMode: 'auto' }); syncPadSettingsUI(); };
document.getElementById('pad-ax-23').onclick     = () => { gamepad.savePrefs({ axisMode: '2_3' }); syncPadSettingsUI(); };
document.getElementById('pad-ax-25').onclick     = () => { gamepad.savePrefs({ axisMode: '2_5' }); syncPadSettingsUI(); };
document.getElementById('pad-ax-34').onclick     = () => { gamepad.savePrefs({ axisMode: '3_4' }); syncPadSettingsUI(); };
document.getElementById('pad-assist-btn').onclick = () => { gamepad.savePrefs({ aimAssist: !gamepad.prefs.aimAssist }); syncPadSettingsUI(); };
document.getElementById('pad-invert-btn').onclick = () => { gamepad.savePrefs({ invertY: !gamepad.prefs.invertY }); syncPadSettingsUI(); };
document.getElementById('pad-sens-slider').addEventListener('input', (e) => {
  gamepad.savePrefs({ sensitivity: parseFloat(e.target.value) || 1.0 });
  syncPadSettingsUI();
});
document.getElementById('pad-recenter-btn').onclick = () => {
  const ok = gamepad.recenter();
  state.pitch = 0;
  showToast(ok ? 'تم تصفير ومعايرة العصا بنجاح' : 'وصّل الذراع واضغط أي زر أولاً', ok ? '#4ade80' : '#facc15');
  syncPadSettingsUI();
};
document.getElementById('pad-reset-binds').onclick = () => {
  stopListening();
  gamepad.resetCustomBindings();
  showToast('تم إرجاع أزرار GTA V الافتراضية', '#93c5fd');
  syncPadSettingsUI();
};
document.getElementById('pad-wizard-btn').onclick = () => {
  wizardQueue = ACTION_DEFS.filter((d) => d.wizard).map((d) => d.key);
  const first = wizardQueue.shift();
  if (first) startListeningFor(first);
};
document.getElementById('pad-cancel-listen').onclick = stopListening;
syncPadSettingsUI();

// ==================== RENDERER, SCENE & LIGHTING ====================
const canvas = document.getElementById('game-canvas');
const _hasCoarsePtr = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
const _isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '')
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isTouch = _isMobileUA || (_hasCoarsePtr && (('ontouchstart' in window) || (navigator.maxTouchPoints > 0)));
if (isTouch) document.body.classList.add('is-mobile');

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    precision: 'highp',
    stencil: false
  });
} catch (_) {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  } catch (err) {
    const bs = document.getElementById('boot-status');
    if (bs) bs.textContent = 'متصفحك لا يدعم WebGL حالياً — يرجى تفعيل تسريع الرسوميات أو التحديث لأحدث نسخة من Chrome.';
    throw err;
  }
}
const hwInfo = detectHardwareTier(renderer, isTouch);
const isLightGpu = hwInfo.isLightGpu;
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, hwInfo.isMobile ? 1.35 : (hwInfo.isLightGpu ? 1.0 : 1.35)));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.20;
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = hwInfo.isLightGpu ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

const hwBadgeEl = document.getElementById('hw-tier-badge');
if (hwBadgeEl) {
  const tierName = hwInfo.tier === 'mobile'
    ? 'هاتف محمول • محرك جودة الـ PC (HD + ظلال + MSAA)'
    : (hwInfo.tier === 'laptop_igpu' ? 'لابتوب بكرت مدمج • وضع التبريد الذكي V48 (45 FPS + تبريد القوائم)' : 'كمبيوتر ببطاقة رسومية مخصصة • وضع HD الكامل');
  hwBadgeEl.textContent = `⚡ ${tierName}`;
}

const NIGHT_BG = new THREE.Color(0x040712);
const NIGHT_FOG = new THREE.Color(0x060a16);
const DAWN_BG = new THREE.Color(0x523420);
const DAWN_FOG = new THREE.Color(0x8a5634);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6c96c2);
scene.fog = new THREE.FogExp2(0x95b2cc, 0.0055);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.28, hwInfo.isMobile ? 360 : 460);
camera.rotation.order = 'YXZ';
scene.add(camera);

applyKhartoumEnvironment(renderer, scene);

const hemiLight = new THREE.HemisphereLight(0x8cb4e0, 0x3b2e20, 2.0);
scene.add(hemiLight);
const riftDir = new THREE.DirectionalLight(0xfff1d4, 2.4);
riftDir.position.set(60, 88, -110);
scene.add(riftDir);

const flashlight = new THREE.SpotLight(0xfff2d8, 0, 56, Math.PI / 4.0, 0.55, 1.35);
flashlight.position.set(0.2, -0.14, -0.2);
flashlight.castShadow = false;
flashlight.shadow.mapSize.set(1024, 1024);
flashlight.shadow.camera.near = 0.5;
flashlight.shadow.camera.far = 52;
flashlight.shadow.bias = -0.0006;
const fTgt = new THREE.Object3D();
fTgt.position.set(0, -0.05, -16);
camera.add(flashlight, fTgt);
flashlight.target = fTgt;

const fxLight = new THREE.PointLight(0xffb84d, 0, 24, 1.4);
scene.add(fxLight);

// ==================== CORE REALISM SYSTEMS ====================
const audio = new AudioManager(isTouch);
const textures = loadAllTextures(isLightGpu);
const physics = new PhysicsWorld(scene, textures.glowRed);
const worldRefs = buildKhartoumWorld(scene, physics, textures, isLightGpu);
const realism = new KhartoumRealismManager(scene, physics, textures, isLightGpu);
const interiors = new InteriorsAndDistrictsManager(scene, physics, textures, isLightGpu);
const completeExp = new KhartoumCompleteExpansion(scene, physics, textures, isLightGpu);
const downtown = new DowntownKhartoumManager(scene, physics, textures, isLightGpu);
interiors.interiors.push(...completeExp.interiors, ...downtown.interiors);
const safeHouse = new SafeHouseManager(scene, physics, textures, audio);
const citizens = new CitizenManager(scene, physics, audio);
const perks = new SudanesePerksManager(scene, physics, textures);
const playerAvatar = new PlayerAvatar(scene, textures);
const modelLib = new ModelLibrary();
const skyDome = new VolumetricSkyDome(scene, isLightGpu);
const gfx = new CinematicPipeline(renderer, scene, camera, riftDir, hwInfo);
const vfx = new CombatVFX(scene, textures);
const gtaAction = new KhartoumActionOverhaul(scene, physics, textures, audio, isTouch);
const combatOverhaul = new CombatOverhaulManager(scene, camera, physics, vfx, audio, textures, isTouch);
const bossOverhaul = new BossOverhaulManager(scene, physics, textures, audio, vfx, isTouch);
const safeHouseDefense = new SafeHouseDefenseManager(scene, safeHouse, physics, textures, audio, isTouch);

// Restore saved Safe House level
safeHouse.setHouseLevel(loadCareer().houseLevel || 1);

const timeShift = new TimeShiftManager(scene, audio, (active) => {
  document.body.classList.toggle('timeshift-on', active);
  document.getElementById('ts-hud-btn').classList.toggle('ts-active', active);
  if (active) {
    showToast('بُعد كوش الذهبي نشط — تباطؤ الزمن وظهور الآثار المخفية', '#e5c37e');
    gamepad.rumble(180, 0.4, 0.6);
  }
});

// Deferred to full Draco/Mixamo loadAllConfiguredAssets below

const weather = new WeatherSystem(scene, hemiLight, riftDir, audio, (mode) => {
  const wb = document.getElementById('weather-badge');
  if (!wb) return;
  if (mode === 'haboob') { wb.textContent = 'عاصفة هبوب'; showToast('عاصفة هبوب كثيفة تضرب الخرطوم', '#fdba74'); }
  else if (mode === 'storm') { wb.textContent = 'عاصفة رعدية'; showToast('بروق ورعود فوق المقرن', '#93c5fd'); }
  else if (mode === 'apocalypse') { wb.textContent = 'عاصفة الصدع'; }
  else { wb.textContent = 'سماء صافية'; }
  if (typeof syncWeatherBtns === 'function') syncWeatherBtns(mode);
}, isTouch);

const voice = new VoiceManager(audio, (st) => {
  const btn = document.getElementById('mic-hud-btn');
  if (st === 'active') {
    btn.classList.add('on-pill');
    btn.textContent = 'الصوت: نشط';
    showToast('الدردشة الصوتية المكانية مفعّلة', '#86efac');
  } else if (st === 'muted') {
    btn.classList.remove('on-pill');
    btn.textContent = 'الصوت';
  } else if (st === 'remote_connected') {
    showToast('تم ربط الصوت المكاني واللاسلكي مع شريكك', '#86efac');
  } else if (st === 'denied') {
    showToast('لم يتم السماح بالمايكروفون في المتصفح', '#fca5a5');
  }
});

const vehicles = new VehicleManager(scene, physics, textures, audio, isTouch);
const traffic = new TrafficManager(scene, textures, audio, isTouch);
const carRadio = new CarRadio(audio);

const TUNING_KEY = 'echoes_khartoum_tuning_v38';
function loadTuning() {
  try { return JSON.parse(localStorage.getItem(TUNING_KEY)) || {}; }
  catch (_) { return {}; }
}
function saveTuning() {
  try { localStorage.setItem(TUNING_KEY, JSON.stringify(vehicles.exportAllTunings())); } catch (_) {}
}
vehicles.importAllTunings(loadTuning());
const monsters = new MonsterManager(scene, physics, textures, audio);
const weapons = createWeaponsCatalog();
const wpnOrder = ['akm', 'deagle', 'mp5', 'shotgun', 'pkm', 'sniper', 'rpg'];
let currentWpn = weapons.akm;
function playWeaponSfx(wpnId, volume = 0.92, pitchVar = 0.035, suppressed = false) {
  if (audio.playWeaponShot) audio.playWeaponShot(wpnId, volume, pitchVar, suppressed);
  else audio.play(wpnId === 'shotgun' || wpnId === 'sniper' ? wpnId : 'akm', { volume, pitchVar });
}
const { rig: weaponRig, meshes: wpnMeshes, applyGoldSkin, applyAttachments, getLaserEmitter, applyCustomWeaponModel, triggerEquip, triggerShotAnim, triggerLandingDip, triggerInspect, triggerMelee, updateRig } = buildWeaponRig(camera, textures);

const GUNSMITH_KEY = 'echoes_khartoum_gunsmith_v44';
function loadGunsmith() {
  try {
    const raw = JSON.parse(localStorage.getItem(GUNSMITH_KEY)) || {};
    return { suppressor: !!raw.suppressor, laser: !!raw.laser, grip: !!raw.grip, extMag: !!raw.extMag };
  } catch (_) {
    return { suppressor: false, laser: false, grip: false, extMag: false };
  }
}
function saveGunsmith(att) {
  try { localStorage.setItem(GUNSMITH_KEY, JSON.stringify(att)); } catch (_) {}
}
function syncWeaponAttachments(att) {
  applyAttachments(att);
  for (const k of wpnOrder) {
    const w = weapons[k];
    if (!w) continue;
    const baseM = w.baseMagSize || w.magSize;
    w.magSize = att.extMag ? Math.max(baseM + 1, Math.round(baseM * 1.5)) : baseM;
    if (w.mag > w.magSize) w.mag = w.magSize;
  }
}

// ==================== MISSION OBJECTS, FUEL CANISTERS & CASSETTES ====================
const pickups = [
  worldRefs.beacon,
  worldRefs.omdBeacon,
  worldRefs.mugranTerminal,
  worldRefs.airportRadar,
  worldRefs.sobaConsole,
  worldRefs.bahriCore,
  worldRefs.sahaBeacon,
  worldRefs.stadiumBeacon
];

function spawnPickup(type, pos, { idx = 0, visibleInit = true, customLabel = '' } = {}) {
  const g = new THREE.Group();
  g.position.copy(pos);
  let label = customLabel;

  if (type === 'fuel') {
    // Realistic Red Diesel Jerrycan for Mission 1!
    const can = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.52, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.35 })
    );
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8), new THREE.MeshStandardMaterial({ color: 0x18181b }));
    cap.position.set(0.1, 0.3, 0);
    g.add(can, cap);
    addGlowSprite(g, textures.glowGold, 2.4, 0, 0.1, 0);
    label = label || 'التقاط جالون وقود للمولّد';
  } else if (type === 'intel') {
    // Mission 3 Encrypted Kushite Research Case & Tuti Bridge Key
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.54, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.4, metalness: 0.5, roughness: 0.2 })
    );
    g.add(core);
    addGlowSprite(g, textures.glowCyan, 3.4, 0, 0, 0);
    label = label || 'التقاط ملفات كوش ومفتاح كبري توتي';
  } else if (type === 'uni_decoder') {
    const dev = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.24, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.72, roughness: 0.28 })
    );
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.08), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    led.position.set(0, 0.14, 0);
    g.add(dev, led);
    addGlowSprite(g, textures.glowCyan, 3.2, 0, 0.12, 0);
    label = label || 'التقاط جهاز فك تشفير الصدع (مختبر الجامعة)';
  } else if (type === 'east_hosp_crate') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.4), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 }));
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.08), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    g.add(box, mark);
    addGlowSprite(g, textures.glowGreen, 2.8, 0, 0.15, 0);
    label = 'التقاط صندوق إمدادات مستشفى شرق النيل (سوق ستة)';
  } else if (type === 'omd_supply') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.42), new THREE.MeshStandardMaterial({ color: 0x785a3a, roughness: 0.7 }));
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.44), new THREE.MeshBasicMaterial({ color: 0xe5c37e }));
    g.add(box, band);
    addGlowSprite(g, textures.glowGold, 2.8, 0, 0.15, 0);
    label = 'التقاط حقيبة إمدادات أم درمان';
  } else if (type === 'med_crate') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.38), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 }));
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.08), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    g.add(box, mark);
    addGlowSprite(g, textures.glowGreen, 2.6, 0, 0.1, 0);
    label = 'التقاط صندوق الأدوية الطارئة (توصيل للدكتور طارق)';
  } else if (type === 'airport_blackbox' || type === 'riyadh_relief' || type === 'shambat_fuel' || type === 'sitteen_supply' || type === 'pharmacy_vaccine') {
    const cHex = type === 'airport_blackbox' ? 0xf97316 : (type === 'riyadh_relief' ? 0x22c55e : 0xeab308);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.44), new THREE.MeshStandardMaterial({ color: cHex, roughness: 0.42, metalness: 0.35 }));
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.46), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    g.add(box, band);
    addGlowSprite(g, type === 'riyadh_relief' ? textures.glowGreen : textures.glowGold, 3.0, 0, 0.16, 0);
    label = label || 'التقاط شحنة المهمة الجانبية';
  } else if (type === 'note') {
    const tape = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.08, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xc89a49, emissive: 0x855c18, emissiveIntensity: 0.7, roughness: 0.35 })
    );
    g.add(tape);
    addGlowSprite(g, textures.glowGold, 2.2, 0, 0.1, 0);
    label = `تشغيل تسجيل صوتي رقم ${idx + 1}`;
  } else if (type === 'ammo') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.32), new THREE.MeshStandardMaterial({ color: 0x4d5d2b, roughness: 0.7, metalness: 0.25 }));
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.06, 0.33), new THREE.MeshBasicMaterial({ color: 0xd4a853 }));
    g.add(box, stripe);
    label = 'صندوق ذخيرة';
  } else if (type === 'med') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.38), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 }));
    const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.07), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.22), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    g.add(box, cross1, cross2);
    label = 'حقيبة إسعاف';
  }

  g.visible = visibleInit;
  scene.add(g);
  const entry = { type, mesh: g, pos: pos.clone(), label, collected: !visibleInit, idx };
  pickups.push(entry);
  return entry;
}

let medDeliveryCrate = null;
let omdSupplyCrate = null;
let eastHospCrate = null;
let airportBlackboxCrate = null;
let riyadhReliefCrate = null;
let shambatFuelCrate = null;
let sitteenSupplyCrate = null;
let pharmacyVaccineCrate = null;
let uniDecoderItem = null;

function initWorldEntities() {
  // Mission 1: 2 Fuel Canisters around your Al-Nasr Block 26 home (Souq 6 Haj Yousif & Bashair Station Al-Huda!)
  spawnPickup('fuel', new THREE.Vector3(228.0, 0.5, -76.0), { idx: 0, visibleInit: true, customLabel: 'جالون وقود (1/2) — سوق ستة الحاج يوسف' });
  spawnPickup('fuel', new THREE.Vector3(210.0, 0.5, 86.0),  { idx: 1, visibleInit: true, customLabel: 'جالون وقود (2/2) — محطة بشائر (الجريف شرق)' });

  // Mission 2: Rift Frequency Decoder in University of Khartoum Science Campus!
  uniDecoderItem = spawnPickup('uni_decoder', new THREE.Vector3(44.0, 0.72, 61.0), { idx: 0, visibleInit: false });

  // Mission 4: Kushite Intel & Gate Keys under Museum Obelisk
  spawnPickup('intel', new THREE.Vector3(36.0, 0.85, -163), { idx: 0, visibleInit: false });

  // Side Mission Crates
  medDeliveryCrate     = spawnPickup('med_crate', new THREE.Vector3(8.5, 0.45, -15), { idx: 0, visibleInit: false });
  omdSupplyCrate       = spawnPickup('omd_supply', new THREE.Vector3(8.5, 0.45, -10), { idx: 0, visibleInit: false });
  eastHospCrate        = spawnPickup('east_hosp_crate', new THREE.Vector3(228.0, 0.45, -60.0), { idx: 0, visibleInit: false });
  airportBlackboxCrate = spawnPickup('airport_blackbox', new THREE.Vector3(84.0, 0.55, 184.0), { idx: 0, visibleInit: false, customLabel: 'التقاط الصندوق الأسود — طائرة الشحن' });
  riyadhReliefCrate    = spawnPickup('riyadh_relief', new THREE.Vector3(-86.0, 0.55, 162.0), { idx: 0, visibleInit: false, customLabel: 'التقاط طرد الإغاثة — عفراء مول (الرياض)' });
  shambatFuelCrate     = spawnPickup('shambat_fuel', new THREE.Vector3(202.0, 0.55, -338.0), { idx: 0, visibleInit: false, customLabel: 'التقاط شحنة الوقود — شمبات (بحري)' });
  sitteenSupplyCrate   = spawnPickup('sitteen_supply', new THREE.Vector3(193.5, 0.55, 206.0), { idx: 0, visibleInit: false, customLabel: 'التقاط صندوق تموين شارع الستين' });
  pharmacyVaccineCrate = spawnPickup('pharmacy_vaccine', new THREE.Vector3(141.0, 0.58, 26.5), { idx: 0, visibleInit: false, customLabel: 'التقاط صندوق اللقاحات الطارئ (داخل صيدلية الفيحاء)' });

  // 6 Story Lore Cassettes across all 7 Districts!
  spawnPickup('note', new THREE.Vector3(-6.0, 0.65, -8),      { idx: 0 }); // Nile St
  spawnPickup('note', new THREE.Vector3(28.0, 0.65, 50.0),    { idx: 1 }); // University of Khartoum
  spawnPickup('note', new THREE.Vector3(24.0, 0.65, -88),     { idx: 2 }); // Souq Al-Arabi
  spawnPickup('note', new THREE.Vector3(22.0, 0.65, -168),    { idx: 3 }); // National Museum
  spawnPickup('note', new THREE.Vector3(-12.0, 0.65, -230),   { idx: 4 }); // Burj Al-Fateh Plaza
  spawnPickup('note', new THREE.Vector3(-254.0, 0.65, -142),  { idx: 5 }); // Old Omdurman
  spawnPickup('note', new THREE.Vector3(220.0, 0.65, -12.0),  { idx: 6 }); // Al-Nasr Block 26 Mosque
  spawnPickup('note', new THREE.Vector3(156.0, 0.65, -12.0),  { idx: 7 }); // East Nile Hospital
  spawnPickup('note', new THREE.Vector3(114.0, 0.65, 182.0),  { idx: 8 }); // Khartoum International Airport
  spawnPickup('note', new THREE.Vector3(-12.0, 0.65, 294.0),  { idx: 9 }); // Green Square
  spawnPickup('note', new THREE.Vector3(194.0, 0.65, -210.0), { idx: 10 }); // Khartoum North / Bahri
  spawnPickup('note', new THREE.Vector3(-292.0, 0.65, -280.0),{ idx: 11 }); // Omdurman Stadium

  // Extra supplies across Greater Khartoum expansion
  spawnPickup('ammo', new THREE.Vector3(64, 0.42, 198));
  spawnPickup('med',  new THREE.Vector3(-64, 0.42, 180));
  spawnPickup('ammo', new THREE.Vector3(14, 0.42, 278));
  spawnPickup('ammo', new THREE.Vector3(356, 0.42, 32));
  spawnPickup('med',  new THREE.Vector3(202, 0.42, -172));
  spawnPickup('ammo', new THREE.Vector3(202, 0.42, -320));
  spawnPickup('med',  new THREE.Vector3(-290, 0.42, -264));

  // East Nile Supplies (Al-Nasr, Souq 6, Al-Fayhaa, Um Dom)
  spawnPickup('ammo', new THREE.Vector3(238, 0.42, -16));
  spawnPickup('ammo', new THREE.Vector3(226, 0.42, -84));
  spawnPickup('ammo', new THREE.Vector3(174, 0.42, 18));
  spawnPickup('med',  new THREE.Vector3(158, 0.42, -10));
  spawnPickup('med',  new THREE.Vector3(220, 0.42, 92));

  // Supplies across all 7 Districts
  spawnPickup('ammo', new THREE.Vector3(-6, 0.42, -16));
  spawnPickup('ammo', new THREE.Vector3(26, 0.42, 74));
  spawnPickup('ammo', new THREE.Vector3(26, 0.42, -62));
  spawnPickup('ammo', new THREE.Vector3(26, 0.42, -154));
  spawnPickup('ammo', new THREE.Vector3(-18, 0.42, -214));
  spawnPickup('ammo', new THREE.Vector3(-130, 0.42, -138));
  spawnPickup('ammo', new THREE.Vector3(-252, 0.42, -132));
  spawnPickup('med',  new THREE.Vector3(44, 0.42, 46));
  spawnPickup('med',  new THREE.Vector3(32, 0.42, -108));
  spawnPickup('med',  new THREE.Vector3(42, 0.42, -182));
  spawnPickup('med',  new THREE.Vector3(-34, 0.42, -218));
  spawnPickup('med',  new THREE.Vector3(-130, 0.42, -162));
  spawnPickup('med',  new THREE.Vector3(-252, 0.42, -168));

  // Initial Outskirt Threats
  monsters.spawn('stalker', 228, -82);
  monsters.spawn('mimic', 242, -96);
  monsters.spawn('stalker', 220, 96);
  monsters.spawn('stalker', 34, -84);
  monsters.spawn('mimic', 46, -102);
  monsters.spawn('stalker', -3, -120);
}

// ==================== GAME & REAL MISSION STATE ====================
let phase = 'menu'; // 'menu' | 'play' | 'cutscene' | 'end'
let gameMode = 'story'; // 'story' | 'endless'
let shopOpen = false;
let noteOpen = false;
let missionModalOpen = false;
let mapModalOpen = false;
let garageModalOpen = false;
let splitScreen = false;
let shopFocusIdx = 0;
let shopCatalogActions = [];
let lastScoped = false;

const state = {
  // Spawn right outside your relocated Safe House Gate in Al-Nasr Block 26 (15°34'44.4"N 32°38'24.7"E)!
  pos: safeHouse.getSpawnPos(),
  velY: 0,
  onGround: true,
  eyeH: 1.72,
  crouch: false,
  yaw: Math.PI / 2,
  pitch: 0,
  thirdPerson: false,
  goldSkin: false,
  meleeCd: 0,
  attachments: loadGunsmith(),
  hp: 100,
  maxHp: 100,
  armor: 50,
  maxArmor: 100,
  cash: 150,
  dmgMult: 1.0,
  dmgLevel: 1,
  nades: 2,
  meds: 2,
  fuelCans: 0,
  notes: 0,
  kills: 0,
  mission: 1,             // Main Story Missions 1..5
  activeSide: null,       // { id, timer, progress, hasCrate }
  sleeping: false,
  sleepAnimTimer: 0,
  endlessWave: 1,
  endlessSpawnLeft: 0,
  endlessTimer: 0,
  siegeStarted: false,
  sahaSiegeStarted: false,
  beaconCharge: 0,
  waveTimer: 0,
  impostorSpawned: false,
  bossActive: false,
  bossEnraged: false,
  wardenDefeated: false,
  raceTimer: 0,
  downed: false,
  respawnTimer: 0,
  cutsceneTimer: 0,
  reloading: false,
  reloadTimer: 0,
  reloadDuration: 1.22,
  customWaypoint: null,
  camRoll: 0,
  fireCd: 0,
  dashCd: 0,
  dashVel: new THREE.Vector3(),
  ads: false,
  flashOn: false,         // Starts OFF in daytime afternoon! Auto-suggested at night.
  bob: 0,
  recoil: 0,
  swayX: 0,
  swayY: 0,
  shake: 0,
  driveCamOffset: 0,
  wasNight: false
};

const keys = {};
let mouseDown = false;
let mouseAds = false;
let touchAds = false;
let touchFiring = false;
const joy = { x: 0, y: 0 };
syncWeaponAttachments(state.attachments);
safeHouseDefense.syncWeaponWall(weapons, state.goldSkin);
const driveTouch = { left: false, right: false, gas: false, brake: false, nitro: false, drift: false };

// ==================== ONLINE CO-OP (MISSIONS, SLEEP, GATE, VEHICLES & VOICE!) ====================
let lastVehNet = 0;
let lastTimeNet = 0;
let lastMonNet = 0;

function sendFullCoopState() {
  if (!coop.connected || !coop.isHost) return;
  const fuelTaken = pickups.filter((p) => p.type === 'fuel' && p.collected).map((p) => p.idx);
  const vehs = vehicles.vehicles.map((v) => [
    v.id,
    Number(v.mesh.position.x.toFixed(2)),
    Number(v.mesh.position.z.toFixed(2)),
    Number(v.mesh.rotation.y.toFixed(3))
  ]);
  coop.sendFullState({
    mission: state.mission,
    fuelCans: state.fuelCans,
    fuelTaken,
    genFueled: safeHouse.generatorFueled,
    gateOpen: safeHouse.gateOpen,
    wardenDefeated: state.wardenDefeated,
    siegeStarted: state.siegeStarted,
    sahaSiegeStarted: state.sahaSiegeStarted,
    beaconCharge: Math.round(state.beaconCharge),
    raceTimer: Math.round(state.raceTimer),
    timeHours: Number(weather.timeHours.toFixed(2)),
    weatherMode: weather.mode,
    salem: citizens.rescueTarget ? {
      a: citizens.rescueTarget.active,
      f: citizens.rescueTarget.following,
      r: citizens.rescueTarget.rescued
    } : null,
    salma: citizens.salmaTarget ? {
      a: citizens.salmaTarget.active,
      f: citizens.salmaTarget.following,
      r: citizens.salmaTarget.rescued
    } : null,
    activeSide: state.activeSide ? { ...state.activeSide } : null,
    houseLevel: safeHouse.houseLevel,
    vehs
  });
  coop.sendMonstersSnapshot(monsters.serializeSnapshot());
}

function broadcastStoryEvent(ev) {
  if (coop.connected) coop.sendEvent(ev);
}

const coop = new CoopManager(scene, textures, {
  onShot: (wpnId) => playWeaponSfx(wpnId, 0.45),
  onVehicleSync: (id, x, z, ry, spd, steer) => vehicles.applyRemoteTransform(id, x, z, ry, spd, steer),
  onStateRequested: () => {
    if (coop.isHost) sendFullCoopState();
  },
  onMonstersSync: (list) => {
    if (coop.isHost) return;
    monsters.isRemoteControlled = true;
    monsters.applyRemoteSnapshot(list, (kind, hp, maxHp) => {
      const bw = document.getElementById('boss-wrap');
      if (!kind) {
        if (state.mission !== 8 && state.mission !== 10 && state.mission !== 13 && state.mission !== 15) bw.style.display = 'none';
        else if (state.wardenDefeated && (state.mission === 8 || state.mission === 10 || state.mission === 13)) bw.style.display = 'none';
        return;
      }
      bw.style.display = 'block';
      document.getElementById('boss-name').textContent = kind === 'boss' ? 'ملِك الصدع الكوشي — المواجهة الأخيرة' : 'حارس أم درمان المقلّد';
      document.getElementById('boss-fill').style.width = `${Math.max(0, (hp / maxHp) * 100)}%`;
    });
  },
  onMonsterDamage: (msg) => {
    // Host authoritatively applies damage dealt by Guest!
    if (!coop.isHost) return;
    const m = monsters.findById(msg.id);
    if (!m || m.dead) return;
    const hitPt = m.mesh.position.clone().add(new THREE.Vector3(0, 1.3 * m.scale, 0));
    const fromPos = new THREE.Vector3(msg.fx || 0, 0, msg.fz || 0);
    const res = monsters.damage(m, msg.dmg || 25, !!msg.head, hitPt, fromPos, msg.knock || 0);
    handleMonsterDamageUI(m, res.killed, !!msg.head, res.enragedNow, false);
    if (res.killed) {
      broadcastStoryEvent({ type: 'shared_cp', amount: m.cashReward, msg: 'شريكك قضى على هدف!' });
    }
    coop.sendMonstersSnapshot(monsters.serializeSnapshot());
  },
  onFullState: (st) => {
    if (coop.isHost || !st) return;
    monsters.isRemoteControlled = true;
    monsters.clearAll();
    safeHouse.setGateOpen(!!st.gateOpen, false);
    safeHouse.setGeneratorFueled(!!st.genFueled);
    state.fuelCans = st.fuelCans || 0;
    if (Array.isArray(st.fuelTaken)) {
      for (const idx of st.fuelTaken) {
        const fp = pickups.find((p) => p.type === 'fuel' && p.idx === idx);
        if (fp) { fp.collected = true; fp.mesh.visible = false; }
      }
    }
    if (typeof st.timeHours === 'number') weather.setTime(st.timeHours);
    if (st.weatherMode) weather.setMode(st.weatherMode, false);
    if (st.mission && st.mission > state.mission) {
      advanceToMission(st.mission, false, true);
    } else {
      unlockDistrictsForMission(st.mission || state.mission);
      updateMissionHUD();
    }
    state.wardenDefeated = !!st.wardenDefeated;
    if (st.siegeStarted && !state.siegeStarted) {
      state.siegeStarted = true;
      state.beaconCharge = st.beaconCharge || 0;
      document.getElementById('charge-wrap').style.display = 'block';
      updateChargeBarUI();
    }
    if (st.salem && citizens.rescueTarget) {
      citizens.rescueTarget.active = !!st.salem.a;
      citizens.rescueTarget.following = !!st.salem.f;
      citizens.rescueTarget.remoteEscort = !!st.salem.f;
      citizens.rescueTarget.rescued = !!st.salem.r;
      citizens.rescueTarget.rig.root.visible = !!((st.salem.a && !st.salem.f) || st.salem.r);
      if (st.salem.r) citizens.rescueTarget.rig.root.position.copy(safeHouse.getRescueRestPos(0));
    }
    if (st.salma && citizens.salmaTarget) {
      citizens.salmaTarget.active = !!st.salma.a;
      citizens.salmaTarget.following = !!st.salma.f;
      citizens.salmaTarget.remoteEscort = !!st.salma.f;
      citizens.salmaTarget.rescued = !!st.salma.r;
      citizens.salmaTarget.rig.root.visible = !!((st.salma.a && !st.salma.f) || st.salma.r);
      if (st.salma.r) citizens.salmaTarget.rig.root.position.copy(safeHouse.getRescueRestPos(1));
    }
    if (st.sahaSiegeStarted && !state.sahaSiegeStarted && state.mission === 12) {
      state.sahaSiegeStarted = true;
      state.beaconCharge = st.beaconCharge || 0;
      document.getElementById('charge-wrap').style.display = 'block';
      updateChargeBarUI();
    }
    if (st.houseLevel && st.houseLevel > safeHouse.houseLevel) {
      safeHouse.setHouseLevel(st.houseLevel);
      if (st.houseLevel >= 4) state.maxArmor = 150;
    }
    if (st.mission === 14 && st.raceTimer > 0) {
      state.raceTimer = st.raceTimer;
      document.getElementById('race-pill').style.display = 'block';
    }
    if (st.activeSide) {
      state.activeSide = { ...st.activeSide };
      const crateMap = [
        [medDeliveryCrate, 'side_med_delivery'],
        [omdSupplyCrate, 'side_omd_supply'],
        [eastHospCrate, 'side_east_hosp'],
        [airportBlackboxCrate, 'side_airport_blackbox'],
        [riyadhReliefCrate, 'side_riyadh_saha'],
        [shambatFuelCrate, 'side_shambat_express'],
        [sitteenSupplyCrate, 'side_sitteen_express'],
        [pharmacyVaccineCrate, 'side_indoor_pharmacy']
      ];
      for (const [cr, cid] of crateMap) {
        if (!cr) continue;
        const show = st.activeSide.id === cid && !st.activeSide.hasCrate;
        cr.collected = !show; cr.mesh.visible = show;
      }
    } else {
      state.activeSide = null;
    }
    updateSideMissionPill();
    if (Array.isArray(st.vehs)) {
      for (const [vid, vx, vz, vry] of st.vehs) {
        vehicles.applyRemoteTransform(vid, vx, vz, vry, 0, 0);
      }
    }
    updateMissionHUD();
    updateHUD();
  },
  onGameEvent: (ev) => {
    if (!ev || !ev.type) return;
    const actor = ev.by || coop.friendStats.name || 'شريكك';
    if (ev.type === 'gen_fueled') {
      safeHouse.setGeneratorFueled(true);
      audio.play('mission_complete', { volume: 0.85 });
      if (gameMode === 'story' && state.mission === 1) advanceToMission(2, false, false, actor);
    } else if (ev.type === 'uni_decoder') {
      if (uniDecoderItem) { uniDecoderItem.collected = true; uniDecoderItem.mesh.visible = false; }
      audio.play('mission_complete', { volume: 0.85 });
      if (gameMode === 'story' && state.mission === 2) advanceToMission(3, false, false, actor);
    } else if (ev.type === 'salem_follow') {
      if (citizens.rescueTarget) {
        citizens.rescueTarget.following = true;
        citizens.rescueTarget.remoteEscort = true;
        citizens.rescueTarget.rig.root.visible = false;
      }
      updateMissionHUD();
      showToast(`رافق ${actor} المهندس سالم نحو المنزل الآمن!`, '#86efac');
    } else if (ev.type === 'salem_saved') {
      if (citizens.rescueTarget) {
        citizens.rescueTarget.rescued = true;
        citizens.rescueTarget.following = false;
        citizens.rescueTarget.remoteEscort = false;
        citizens.rescueTarget.active = false;
        citizens.rescueTarget.rig.root.visible = true;
        citizens.rescueTarget.rig.root.position.copy(safeHouse.getRescueRestPos(0));
      }
      audio.play('mission_complete', { volume: 0.9 });
      if (gameMode === 'story' && state.mission === 3) advanceToMission(4, false, false, actor);
    } else if (ev.type === 'intel') {
      const intel = pickups.find((p) => p.type === 'intel');
      if (intel) { intel.collected = true; intel.mesh.visible = false; }
      audio.play('mission_complete', { volume: 0.85 });
      if (gameMode === 'story' && state.mission === 4) advanceToMission(5, false, false, actor);
    } else if (ev.type === 'salma_follow') {
      if (citizens.salmaTarget) {
        citizens.salmaTarget.following = true;
        citizens.salmaTarget.remoteEscort = true;
        citizens.salmaTarget.rig.root.visible = false;
      }
      updateMissionHUD();
      showToast(`رافق ${actor} د. سلمى نحو المنزل الآمن!`, '#86efac');
    } else if (ev.type === 'salma_saved') {
      if (citizens.salmaTarget) {
        citizens.salmaTarget.rescued = true;
        citizens.salmaTarget.following = false;
        citizens.salmaTarget.remoteEscort = false;
        citizens.salmaTarget.active = false;
        citizens.salmaTarget.rig.root.visible = true;
        citizens.salmaTarget.rig.root.position.copy(safeHouse.getRescueRestPos(1));
      }
      audio.play('mission_complete', { volume: 0.9 });
      if (gameMode === 'story' && state.mission === 5) advanceToMission(6, false, false, actor);
    } else if (ev.type === 'warden_dead') {
      state.wardenDefeated = true;
      document.getElementById('boss-wrap').style.display = 'none';
      updateMissionHUD();
      showToast('سقط حارس أم درمان — فعّلا المنارة الغربية!', '#86efac');
    } else if (ev.type === 'omd_beacon') {
      worldRefs.omdBeacon.collected = true;
      worldRefs.omdSkyBeam.visible = true;
      audio.play('mission_complete', { volume: 0.9 });
      if (gameMode === 'story' && state.mission === 8) advanceToMission(9, false, false, actor);
    } else if (ev.type === 'airport_radar') {
      worldRefs.airportRadar.collected = true;
      audio.play('mission_complete', { volume: 0.9 });
      if (gameMode === 'story' && state.mission === 9) advanceToMission(10, false, false, actor);
    } else if (ev.type === 'soba_console') {
      worldRefs.sobaConsole.collected = true;
      audio.play('mission_complete', { volume: 0.9 });
      if (gameMode === 'story' && state.mission === 10) advanceToMission(11, false, false, actor);
    } else if (ev.type === 'bahri_core') {
      worldRefs.bahriCore.collected = true;
      audio.play('mission_complete', { volume: 0.9 });
      if (gameMode === 'story' && state.mission === 11) advanceToMission(12, false, false, actor);
    } else if (ev.type === 'stadium_beacon') {
      worldRefs.stadiumBeacon.collected = true;
      worldRefs.stadiumSkyBeam.visible = true;
      audio.play('mission_complete', { volume: 0.9 });
      if (gameMode === 'story' && state.mission === 13) advanceToMission(14, false, false, actor);
    } else if (ev.type === 'mugran_terminal') {
      worldRefs.mugranTerminal.collected = true;
      audio.play('mission_complete', { volume: 0.9 });
      if (gameMode === 'story' && state.mission === 14) advanceToMission(15, false, false, actor);
    } else if (ev.type === 'mission_sync') {
      if (gameMode === 'story' && ev.to > state.mission) {
        audio.play('mission_complete', { volume: 0.9 });
        advanceToMission(ev.to, false, false, actor);
      }
    } else if (ev.type === 'side_start') {
      if (!state.activeSide) {
        startSideMission(ev.sideId, false);
        showToast(`بدأ ${actor} مهمة جانبية للغرفة!`, '#7dd3fc');
      }
    } else if (ev.type === 'side_crate') {
      if (state.activeSide && state.activeSide.id === ev.sideId && !state.activeSide.hasCrate) {
        state.activeSide.hasCrate = true;
        if (ev.sideId === 'side_med_delivery' && medDeliveryCrate) { medDeliveryCrate.collected = true; medDeliveryCrate.mesh.visible = false; }
        if (ev.sideId === 'side_omd_supply' && omdSupplyCrate) { omdSupplyCrate.collected = true; omdSupplyCrate.mesh.visible = false; }
        if (ev.sideId === 'side_east_hosp' && eastHospCrate) { eastHospCrate.collected = true; eastHospCrate.mesh.visible = false; }
        if (ev.sideId === 'side_airport_blackbox' && airportBlackboxCrate) { airportBlackboxCrate.collected = true; airportBlackboxCrate.mesh.visible = false; }
        if (ev.sideId === 'side_riyadh_saha' && riyadhReliefCrate) { riyadhReliefCrate.collected = true; riyadhReliefCrate.mesh.visible = false; }
        if (ev.sideId === 'side_shambat_express' && shambatFuelCrate) { shambatFuelCrate.collected = true; shambatFuelCrate.mesh.visible = false; }
        if (ev.sideId === 'side_sitteen_express' && sitteenSupplyCrate) { sitteenSupplyCrate.collected = true; sitteenSupplyCrate.mesh.visible = false; }
        if (ev.sideId === 'side_indoor_pharmacy' && pharmacyVaccineCrate) { pharmacyVaccineCrate.collected = true; pharmacyVaccineCrate.mesh.visible = false; }
        audio.play('cash', { volume: 0.75 });
        showToast(`التقط ${actor} شحنة المهمة الجانبية!`, '#86efac');
        updateSideMissionPill();
      }
    } else if (ev.type === 'side_progress') {
      if (state.activeSide && state.activeSide.id === ev.sideId) {
        state.activeSide.kills = Math.max(state.activeSide.kills || 0, ev.kills || 0);
        updateSideMissionPill();
      }
    } else if (ev.type === 'side_complete') {
      if (state.activeSide) {
        completeSideMission(ev.rewardCp, `${ev.title} (بواسطة ${actor})`, false);
      }
    } else if (ev.type === 'side_fail') {
      if (state.activeSide) {
        state.activeSide = null;
        for (const cr of [medDeliveryCrate, omdSupplyCrate, eastHospCrate, airportBlackboxCrate, riyadhReliefCrate, shambatFuelCrate, sitteenSupplyCrate, pharmacyVaccineCrate]) {
          if (cr) { cr.collected = true; cr.mesh.visible = false; }
        }
        updateSideMissionPill();
        showToast('انتهى وقت المهمة الجانبية للغرفة', '#fca5a5');
      }
    } else if (ev.type === 'house_upgrade') {
      if (ev.level && ev.level > safeHouse.houseLevel) {
        safeHouse.setHouseLevel(ev.level);
        if (ev.level >= 4) state.maxArmor = 150;
        audio.play('mission_complete', { volume: 0.8 });
        showToast(`رقّى ${actor} المنزل الآمن للمستوى ${ev.level}!`, '#4ade80');
      }
    } else if (ev.type.startsWith('act_')) {
      activities.handleRemoteActivityEvent(ev);
    } else if (ev.type === 'shared_cp') {
      addCash(ev.amount || 50, ev.msg || 'مكافأة الفريق');
    } else if (ev.type === 'hit_guest' && !coop.isHost) {
      if (!ev.toSid || ev.toSid === coop.sid) {
        applyLocalPlayerDamage(ev.dmg || 14, !!ev.isBoss);
      }
    }
  },
  onFuelSync: (idx, byName = '') => {
    const fItem = pickups.find((p) => p.type === 'fuel' && p.idx === idx);
    if (fItem && !fItem.collected) {
      fItem.collected = true;
      fItem.mesh.visible = false;
      state.fuelCans = Math.min(2, state.fuelCans + 1);
      audio.play('cash', { volume: 0.75 });
      addCash(75, `التقط ${byName || coop.friendStats.name} جالون وقود (${state.fuelCans}/2)`);
      updateMissionHUD();
    }
  },
  onGateSync: (open) => {
    safeHouse.setGateOpen(open, true);
  },
  onTimeSync: (hours) => {
    if (!coop.isHost) weather.setTime(hours);
  },
  onSleepSync: (friendReady, wakeMorning) => {
    if (wakeMorning) {
      executeMorningWakeup(false);
    } else if (friendReady) {
      if (state.sleeping) executeMorningWakeup(true);
      else showSub('المنزل الآمن — النوم الجماعي', 'شريكك مستعد للنوم في المنزل (1/2) — توجه إلى السرير الثاني لتقديم الوقت للصباح.', 5500);
    }
  },
  onStatus: (status, code, reason = '') => {
    const msg = document.getElementById('coop-msg');
    const tag = document.getElementById('room-tag');
    if (status === 'connecting') {
      msg.style.color = '#fde047';
      msg.textContent = `جاري الاتصال بخادم الغرف (${code})...`;
    } else if (status === 'handshaking') {
      msg.style.color = '#7dd3fc';
      msg.textContent = `جاري ربط الاتصال المباشر مع الغرفة ${code} (انتظر ثوانٍ)...`;
    } else if (status === 'hosting') {
      msg.style.color = '#86efac';
      msg.textContent = `تم فتح الغرفة ${code} — في انتظار شريكك`;
      tag.style.display = 'inline';
      tag.textContent = `غرفة ${code} • بانتظار شريكك`;
      showSub('اللعب الجماعي أونلاين', `أرسل الكود (${code}) لصديقك — ستلعبان نفس القصة ونفس الوحوش في نفس الوقت!`, 7000);
    } else if (status === 'connected') {
      msg.style.color = '#86efac';
      msg.textContent = `تم الاتصال بالغرفة ${code} بنجاح!`;
      tag.style.display = 'inline';
      tag.textContent = `غرفة ${code} • متصل`;
      showSub('انضم شريكك!', 'تزامن كامل نشط: نفس القصة، نفس الوحوش، ونفس المركبات بدون أي تأخير!', 6200);
      coop.lastSend = -1;
      coop.sendTransform(
        0, state.pos, state.yaw, state.flashOn, state.hp, state.maxHp,
        state.kills, state.cash, state.downed, !!vehicles.activeVehicle, state.crouch, getPlayerName(),
        vehicles.activeVehicle ? vehicles.activeVehicle.id : -1, !!vehicles.gunnerVehicle
      );
      if (coop.isHost) {
        monsters.isRemoteControlled = false;
        sendFullCoopState();
      } else {
        monsters.isRemoteControlled = true;
        monsters.clearAll();
      }
    } else if (status === 'disconnected') {
      monsters.isRemoteControlled = false;
      tag.textContent = `غرفة ${code} • منفصل`;
      showSub('تنبيه الشبكة', 'انفصل شريكك عن الغرفة — يمكنك إكمال اللعب وحدك.', 3500);
    } else if (status === 'error') {
      msg.style.color = '#fca5a5';
      msg.textContent = reason || 'تعذر الاتصال بالغرفة — تأكد من الكود وحاول مجدداً.';
    }
  },
  onChapterSync: (ch, charge, siegeStarted, byName = '') => {
    if (gameMode !== 'story') return;
    if (ch > state.mission) advanceToMission(ch, false, false, byName || coop.friendStats.name);
    if (ch === 6 && siegeStarted && !state.siegeStarted) startTutiSiege(false);
    if (ch === 12 && siegeStarted && !state.sahaSiegeStarted) startSahaSiege(false);
    if ((ch === 6 || ch === 12) && siegeStarted) {
      state.beaconCharge = Math.max(state.beaconCharge, charge || 0);
      updateChargeBarUI();
    }
  },
  onBossDmg: (dmg) => {
    const boss = monsters.getBoss();
    if (!boss || !coop.isHost) return;
    const res = monsters.damage(boss, dmg, false, boss.mesh.position.clone().add(new THREE.Vector3(0, 2.2, 0)), state.pos, 0);
    coop.sendBossHp(Math.max(0, boss.hp), boss.maxHp);
    handleMonsterDamageUI(boss, res.killed, false, res.enragedNow);
  },
  onBossHp: (hp, maxHp) => {
    const boss = monsters.getBoss();
    if (boss) boss.hp = hp;
    document.getElementById('boss-fill').style.width = `${Math.max(0, (hp / maxHp) * 100)}%`;
  },
  onVictory: () => {
    if (phase === 'play' && gameMode === 'story') startDawnCutscene(false);
  }
});
coop.attachVoice(voice);

// ==================== AAA OPEN-WORLD ACTIVITIES ENGINE (RACES, AIRDROPS, BOUNTIES, TAXI, RANKS!) ====================
const livingCity = new LivingCityManager(scene, physics, textures, monsters, audio, isTouch, {
  addCash: (amt, reason) => addCash(amt, reason),
  addXp: (amt) => activities.addXp(amt),
  showToast: (txt, col) => showToast(txt, col),
  showSub: (sp, tx, dur, radio) => showSub(sp, tx, dur, radio),
  isAuthHost: () => (!coop.connected || coop.isHost),
  onMonstersChanged: () => { if (coop.connected && coop.isHost) coop.sendMonstersSnapshot(monsters.serializeSnapshot()); }
});

const cityDensity = new CityDensityAndNightManager(scene, physics, textures, monsters, audio, vehicles, isTouch, {
  addCash: (amt, reason) => addCash(amt, reason),
  addXp: (amt) => activities.addXp(amt),
  showToast: (txt, col) => showToast(txt, col),
  showSub: (sp, tx, dur, radio) => showSub(sp, tx, dur, radio),
  isAuthHost: () => (!coop.connected || coop.isHost),
  onMonstersChanged: () => { if (coop.connected && coop.isHost) coop.sendMonstersSnapshot(monsters.serializeSnapshot()); },
  onTimeBoost: () => { timeShift.energy = 100; updateHUD(); },
  onSupplyDrop: () => {
    weapons.akm.reserve += 60; weapons.mp5.reserve += 80; weapons.shotgun.reserve += 16; weapons.pkm.reserve += 75; weapons.sniper.reserve += 10;
    state.nades += 2; state.meds += 1;
    updateHUD();
  }
});

const horrorAtmo = new HorrorAtmosphereManager(scene, physics, textures, monsters, audio, isTouch, {
  addCash: (amt, reason) => addCash(amt, reason),
  addXp: (amt) => activities.addXp(amt),
  showToast: (txt, col) => showToast(txt, col),
  showSub: (sp, tx, dur, radio) => showSub(sp, tx, dur, radio),
  flashScreen: (rgba) => flashScreen(rgba),
  isAuthHost: () => (!coop.connected || coop.isHost),
  onMonstersChanged: () => { if (coop.connected && coop.isHost) coop.sendMonstersSnapshot(monsters.serializeSnapshot()); },
  onTimeBoost: () => { timeShift.energy = 100; updateHUD(); },
  onSupplyDrop: () => {
    weapons.akm.reserve += 60; weapons.mp5.reserve += 80; weapons.shotgun.reserve += 16; weapons.pkm.reserve += 75; weapons.sniper.reserve += 10;
    state.nades += 2; state.meds += 1;
    updateHUD();
  }
});

const storyDrama = new StoryDramaManager(scene, physics, textures, safeHouse, audio, carRadio, isTouch, {
  addCash: (amt, reason) => addCash(amt, reason),
  addXp: (amt) => activities.addXp(amt),
  showToast: (txt, col) => showToast(txt, col),
  showSub: (sp, tx, dur, radio) => showSub(sp, tx, dur, radio),
  onModalToggle: (opened) => {
    if (opened) {
      mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
      document.exitPointerLock?.();
    } else if (!isTouch && !gamepad.connected && phase === 'play' && !gtaPauseOpen) {
      canvas.requestPointerLock?.();
    }
  },
  onCampHeal: () => {
    state.hp = state.maxHp;
    state.meds = Math.min(9, state.meds + 1);
    audio.play('perk_drink', { volume: 0.8 });
    showToast('د. سلمى: تم علاجك 100% + حقيبة إسعاف مجانية!', '#86efac');
    updateHUD();
  },
  onCampAmmo: () => {
    state.armor = state.maxArmor;
    weapons.akm.reserve += 60; weapons.mp5.reserve += 60; weapons.shotgun.reserve += 12; weapons.pkm.reserve += 50; weapons.sniper.reserve += 8;
    state.nades = Math.min(6, state.nades + 1);
    audio.play('reload', { volume: 0.85 });
    showToast('المهندس سالم: تم ترميم درعك 100% وتعبئة الذخيرة مجاناً!', '#7dd3fc');
    updateHUD();
  },
  onCampJabana: () => {
    state.hp = Math.min(state.maxHp, state.hp + 35);
    timeShift.energy = Math.min(100, timeShift.energy + 45);
    audio.play('perk_drink', { volume: 0.78 });
    showToast('العم محجوب: فنجان جبنة الحوش أعاد نشاطك وطاقة الزمن!', '#fde047');
    updateHUD();
  },
  onDecisionEffect: (decId, opt) => {
    if (decId === 'radar_signal') {
      if (opt.key === 'civilians') {
        addCash(250, 'قرار مصيري: إنقاذ المدنيين وإنذار الأحياء');
        state.maxHp += 30; state.hp = state.maxHp;
      } else {
        state.dmgMult += 0.30;
        showToast('تم تركيز الموجة: +30% ضرر دائم لجميع الأسلحة!', '#fca5a5');
      }
    } else if (decId === 'soba_power') {
      if (opt.key === 'homes') {
        state.hp = state.maxHp; state.armor = state.maxArmor;
        showToast('أنرت مستشفى شرق النيل ومنزلك الآمن — انخفضت القطوعات الليلية!', '#86efac');
      } else {
        timeShift.energy = 100;
        addCash(400, 'قرار مصيري: توجيه طاقة سوبا لبوابة كوش');
      }
    } else if (decId === 'mugran_fate') {
      if (opt.key === 'sacrifice') {
        state.armor = state.maxArmor;
        weapons.akm.reserve += 120; weapons.pkm.reserve += 120; weapons.sniper.reserve += 15;
      } else if (opt.key === 'kush_secret') {
        timeShift.energy = 100;
      }
    }
    saveStoryProgress();
    updateHUD();
  }
});

const activities = new ActivitiesManager(scene, textures, physics, monsters, audio, {
  addCash: (amt, reason) => addCash(amt, reason),
  showToast: (txt, col) => showToast(txt, col),
  showSub: (sp, tx, dur, radio) => showSub(sp, tx, dur, radio),
  onBroadcast: (ev) => broadcastStoryEvent(ev),
  getBonusMult: () => (safeHouse.houseLevel >= 4 ? 1.25 : 1.0),
  getPlayerName: () => getPlayerName(),
  isAuthHost: () => (!coop.connected || coop.isHost),
  onMonstersChanged: () => { if (coop.connected && coop.isHost) coop.sendMonstersSnapshot(monsters.serializeSnapshot()); },
  onAirdropSupplies: () => {
    weapons.akm.reserve += 60;
    weapons.mp5.reserve += 80;
    weapons.shotgun.reserve += 16;
    weapons.pkm.reserve += 75;
    weapons.sniper.reserve += 10;
    state.nades += 2;
    state.meds += 1;
    updateHUD();
  }
});

// ==================== LOCAL PC 2-PLAYER SPLIT-SCREEN MANAGER ====================
const psCheats = new PlayStationCheatManager(gamepad, audio, {
  showToast: (txt, col) => showToast(txt, col),
  onExecute: (id, activeState, extra = {}) => {
    const focus = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
    if (id === 'full_vital') {
      state.hp = state.maxHp;
      state.armor = state.maxArmor;
      state.meds = Math.max(state.meds, 5);
      addCash(2500, 'شفرة اليد: صحة ودرع + 2500 CP');
      flashScreen('rgba(34, 197, 94, 0.42)');
      updateHUD();
    } else if (id === 'full_arsenal') {
      if (activeState) {
        for (const k of wpnOrder) {
          weapons[k].owned = true;
          weapons[k].mag = weapons[k].magSize;
          weapons[k].reserve = Math.max(weapons[k].reserve, weapons[k].magSize * 12);
        }
        state.nades = 9;
        state.goldSkin = true;
        state.attachments = { suppressor: true, laser: true, grip: true, extMag: true };
        syncWeaponAttachments(state.attachments);
        saveGunsmith(state.attachments);
        for (const k of wpnOrder) { weapons[k].mag = weapons[k].magSize; }
        applyGoldSkin();
        playerAvatar.setGoldSkin(true, textures.gunKushGold);
        safeHouseDefense.syncWeaponWall(weapons, true);
        updateHUD();
      }
    } else if (id === 'inf_timeshift') {
      if (activeState) {
        timeShift.energy = 100;
        document.getElementById('ts-bar').style.width = '100%';
      }
    } else if (id === 'spawn_gt' || id === 'spawn_cruiser' || id === 'spawn_box_raksha') {
      const kind = id === 'spawn_gt' ? 'gt' : (id === 'spawn_cruiser' ? 'cruiser' : (extra.kind || 'hilux'));
      const summoned = vehicles.summonVehicleInFront(kind, focus, state.yaw, true);
      if (summoned) {
        const label = kind === 'gt' ? 'سيارة GT تيربو خارقة' : (kind === 'cruiser' ? 'لاندكروزر V8 مدرّع' : (kind === 'raksha' ? 'ركشة تيربو صاروخية' : 'بوكس هايلوكس مصفّح'));
        return `🎮 تم إنزال ${label} أمامك مباشرة!`;
      }
    } else if (id === 'cycle_weather') {
      const wIdx = extra.weatherIdx || 0;
      if (wIdx === 0) {
        weather.setMode('clear', true); weather.setTime(14.5);
        return '🎮 شفرة الطقس: نهار الخرطوم الصافي (14:30)';
      } else if (wIdx === 1) {
        weather.setMode('haboob', true);
        return '🎮 شفرة الطقس: عاصفة هبوب كثيفة!';
      } else if (wIdx === 2) {
        weather.setMode('storm', true); weather.setTime(21.5);
        return '🎮 شفرة الطقس: عاصفة رعدية وبرق فوق المقرن!';
      } else {
        weather.setTime(0.0); state.flashOn = true;
        horrorAtmo.triggerBlackout(focus, 24, cityDensity);
        return '🎮 شفرة 00:00: منتصف الليل وانقطاع كهرباء شامل!';
      }
    } else if (id === 'clear_city_open') {
      livingCity.clearPursuit(false);
      for (const m of monsters.monsters) {
        if (!m.dead && m.kind !== 'boss' && m.kind !== 'warden') {
          if (Math.hypot(m.mesh.position.x - focus.x, m.mesh.position.z - focus.z) < 65) {
            m.dead = true; m.mesh.visible = false;
          }
        }
      }
      physics.setMugranUnlocked(true);
      physics.setBridgeUnlocked(true);
      physics.setOmdurmanUnlocked(true);
      if (worldRefs.mugranGate) worldRefs.mugranGate.visible = false;
      if (worldRefs.makNimrGate) worldRefs.makNimrGate.visible = false;
      if (worldRefs.bridgeGate) worldRefs.bridgeGate.visible = false;
      if (worldRefs.omdGate) worldRefs.omdGate.visible = false;
      if (worldRefs.shambatGate) worldRefs.shambatGate.visible = false;
      completeExp.setGatesUnlocked(true, true);
      return '🎮 تم تصفير المطاردة وإبعاد الوحوش وفتح كامل الـ 35 حياً والـ 8 كباري!';
    }
    return null;
  }
});

player2 = new SplitScreenPlayer2({
  scene,
  physics,
  textures,
  audio,
  vehicles,
  monsters,
  safeHouse,
  citizens,
  perks,
  vfx,
  p1Weapons: weapons,
  getSharedState: () => state,
  callbacks: {
    showToast,
    addSharedCash: (amt) => addCash(amt),
    onMonsterDamaged: (m, killed, isHead, enragedNow, wasRoadkill) => handleMonsterDamageUI(m, killed, isHead, enragedNow, wasRoadkill),
    onP2Pickup: (p) => collectPickup(p),
    onP2Npc: (act) => {
      if (act.type === 'npc_rescue') {
        act.ref.following = true; audio.play('radio_beep', { volume: 0.65 }); updateMissionHUD();
        showSub('المهندس سالم', 'سأتبعكم نحو المنزل الآمن بحي النصر!', 5200, true);
      } else if (act.type === 'npc_salma') {
        act.ref.following = true; audio.play('radio_beep', { volume: 0.65 }); updateMissionHUD();
        showSub('د. سلمى', 'سأتبعكم نحو المنزل الآمن بحي النصر!', 5200, true);
      } else if (act.type === 'npc_talk') {
        showSub(act.ref.name, act.ref.dialogue, 5000);
      }
    },
    onP2House: (h) => {
      if (h.type === 'house_gate') {
        const isOpen = safeHouse.toggleGate();
        showToast(isOpen ? 'فتح اللاعب 2 بوابة الحوش' : 'أغلق اللاعب 2 بوابة الحوش', '#e5c37e');
      } else if (h.type === 'house_bed') {
        executeMorningWakeup(false);
        player2.state.hp = player2.state.maxHp;
        player2.state.armor = Math.min(player2.state.maxArmor, player2.state.armor + 50);
        player2.updateHUD();
      } else if (h.type === 'house_gen') {
        if (!safeHouse.generatorFueled && state.fuelCans >= 2) {
          safeHouse.setGeneratorFueled(true);
          audio.play('mission_complete', { volume: 0.95 });
          addCash(MAIN_MISSIONS[1].rewardCp, 'شغّل اللاعب 2 مولّد المنزل الآمن!');
          if (gameMode === 'story' && state.mission === 1) advanceToMission(2, true);
        }
      }
    }
  }
});

// Load bundled Kushite Relic .GLB + any dropped-in Draco/Mixamo .GLB & .HDR assets!
modelLib.loadAllConfiguredAssets({
  renderer,
  scene,
  timeShift,
  glowGoldTex: textures.glowGold,
  vehicles,
  weapons: { applyCustomWeaponModel },
  playerAvatar,
  monsters,
  coop
});

// Initialize default quality preset (Crisp HD 'high' on both PC & Mobile — Ultra shadows stay intact!)
setQuality('high');

// ==================== SAFE HOUSE SLEEP (SOLO & CO-OP!) ====================
function beginSleepAttempt() {
  if (state.sleeping) return;
  state.sleeping = true;
  mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
  document.exitPointerLock?.();

  const overlay = document.getElementById('sleep-overlay');
  const title = document.getElementById('sleep-title');
  const sub = document.getElementById('sleep-sub');
  const cancelBtn = document.getElementById('cancel-sleep-btn');
  overlay.style.display = 'flex';

  if (coop.connected) {
    if (coop.friendStats.sleeping) {
      executeMorningWakeup(true);
    } else {
      title.textContent = 'في انتظار شريكك للنوم في المنزل (1/2)';
      sub.textContent = 'أخبر صديقك بالتوجه إلى السرير الثاني داخل الغرفة لتقديم الزمن إلى الساعة 07:00 صباحاً.';
      cancelBtn.style.display = 'inline-block';
      coop.sendSleep(true, false);
    }
  } else {
    title.textContent = 'جاري الراحة في المنزل الآمن...';
    sub.textContent = 'استعادة الصحة، حفظ التقدم، وتقديم الزمن إلى 07:00 صباحاً.';
    cancelBtn.style.display = 'none';
    audio.play('sleep_chime', { volume: 0.85 });
    state.sleepAnimTimer = 2.0;
  }
}

function cancelSleep() {
  state.sleeping = false;
  state.sleepAnimTimer = 0;
  document.getElementById('sleep-overlay').style.display = 'none';
  if (coop.connected) coop.sendSleep(false, false);
  if (!isTouch && !gamepad.connected) canvas.requestPointerLock?.();
}
document.getElementById('cancel-sleep-btn').onclick = cancelSleep;

function executeMorningWakeup(broadcast = false) {
  state.sleeping = false;
  state.sleepAnimTimer = 0;
  coop.friendStats.sleeping = false;
  if (broadcast) coop.sendSleep(false, true);

  audio.play('sleep_chime', { volume: 0.9 });
  document.getElementById('sleep-overlay').style.display = 'none';

  // Advance Khartoum Clock to Crisp 07:00 Morning, Heal & Save!
  weather.setTime(7.0);
  if (weather.mode === 'haboob') weather.setMode('clear', false);
  state.hp = state.maxHp;
  if (safeHouse.houseLevel >= 2) state.armor = Math.min(state.maxArmor, state.armor + 50);
  state.flashOn = false;
  saveCareer(state.cash, state.kills, false, gameMode === 'endless' ? state.endlessWave : 0, safeHouse.houseLevel);

  showSub('صباح جديد — 07:00', 'استعدت صحتك بالكامل وحُفظ تقدمك في المنزل الآمن. الشوارع آمنة والمواطنون عادوا لشارع النيل.', 5200, true);
  updateHUD();
  if (!isTouch && !gamepad.connected) canvas.requestPointerLock?.();
}

// ==================== FULL CITY MAP & GTA-STYLE MISSION PASSED BANNER ====================
let bannerTimer = null;
function showMissionPassedBanner(title, rewardCp) {
  const el = document.getElementById('mission-banner');
  document.getElementById('mb-title').textContent = title;
  document.getElementById('mb-reward').textContent = rewardCp ? `المكافأة: +${rewardCp} CP • تم حفظ تقدم القصة` : 'تم حفظ تقدم القصة';
  el.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove('show'), 4200);
}

// ==================== GTA V REAL ROAD GPS ENGINE + 3D WORLD PATH RIBBON ====================
let activeGpsRoute = { points: [], distance: 0 };
let lastGpsCalcTime = -10;
const gpsLineGeo = new THREE.BufferGeometry();
const gpsLineMat = new THREE.LineBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.92 });
const gpsLine3D = new THREE.Line(gpsLineGeo, gpsLineMat);
gpsLine3D.visible = false;
gpsLine3D.frustumCulled = false;
scene.add(gpsLine3D);

function refreshGpsRoute(force = false) {
  const nowSec = clock ? clock.getElapsedTime() : 0;
  if (!force && nowSec - lastGpsCalcTime < 0.35) return activeGpsRoute;
  lastGpsCalcTime = nowSec;

  const focus = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  const target = state.customWaypoint || activities.getActiveWaypoint() || getActiveObjectivePosition();
  if (!target) {
    activeGpsRoute = { points: [], distance: 0 };
    gpsLine3D.visible = false;
    return activeGpsRoute;
  }

  activeGpsRoute = computeGpsRoute(focus, target, physics);
  if (activeGpsRoute.points && activeGpsRoute.points.length >= 2) {
    const arr = new Float32Array(activeGpsRoute.points.length * 3);
    for (let i = 0; i < activeGpsRoute.points.length; i++) {
      arr[i * 3] = activeGpsRoute.points[i].x;
      arr[i * 3 + 1] = 0.28;
      arr[i * 3 + 2] = activeGpsRoute.points[i].z;
    }
    gpsLineGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    gpsLineGeo.computeBoundingSphere();
    gpsLine3D.visible = (phase === 'play');
  } else {
    gpsLine3D.visible = false;
  }
  return activeGpsRoute;
}

// ==================== UNIFIED GTA V PAUSE MENU (PLAYSTATION START / TAB / ESC) ====================
const GTA_TABS = ['map', 'missions', 'shop', 'settings', 'cheats'];
let gtaPauseOpen = false;
let gtaActiveTab = 'map';
const gtaMapView = { zoom: 1.0, camX: 20, camZ: -8 };
const gtaMapCursor = { x: 242, z: 10, active: false };

function syncPauseModalFlags() {
  mapModalOpen = gtaPauseOpen && gtaActiveTab === 'map';
  missionModalOpen = gtaPauseOpen && gtaActiveTab === 'missions';
  shopOpen = gtaPauseOpen && gtaActiveTab === 'shop';
}

function redrawOpenMap() {
  const mapCanvas = document.getElementById('full-map-canvas');
  if (!mapCanvas) return;
  const focus = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  const route = refreshGpsRoute(true);
  drawFullCityMap(mapCanvas, {
    playerPos: focus,
    playerYaw: state.yaw,
    friendPos: coop.getFriendPos(),
    allFriends: coop.getAllFriendPositions(),
    vehicles: vehicles.vehicles,
    objectivePos: getActiveObjectivePosition(),
    customWaypoint: state.customWaypoint,
    physics,
    monsters: monsters.monsters,
    activities,
    interiors,
    worldEventPos: cityDensity.getActiveEventPos(),
    ghostBusPos: horrorAtmo.getGhostBusPos(),
    gpsRoute: route,
    view: gtaMapView,
    cursorWorld: gtaMapCursor.active ? gtaMapCursor : null
  });
  const infoEl = document.getElementById('gps-route-readout');
  if (infoEl) {
    if (state.customWaypoint && route.distance > 0) {
      infoEl.textContent = `🟣 مسار GPS نشط إلى «${physics.getDistrictName(state.customWaypoint.x, state.customWaypoint.z)}» — المسافة على الشوارع: ${route.distance}م`;
    } else if (route.distance > 0) {
      infoEl.textContent = `🔵 مسار المهمة النشطة جاهز على الشوارع (${route.distance}م) — اضغط أي مكان لتحديد وجهة خاصة`;
    } else {
      infoEl.textContent = 'اضغط على أي مكان في الخريطة (أو حرّك العصا اليسرى واضغط ✕) لحساب مسار GPS على الشوارع';
    }
  }
}

function switchGtaPauseTab(tabName) {
  if (!GTA_TABS.includes(tabName)) tabName = 'map';
  gtaActiveTab = tabName;
  syncPauseModalFlags();

  document.querySelectorAll('.gta-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-gtab') === tabName);
  });
  document.querySelectorAll('.gta-tab-pane').forEach((pane) => {
    pane.classList.toggle('active', pane.id === `gtab-${tabName}`);
  });

  if (tabName === 'map') {
    const focus = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
    if (!gtaMapCursor.active) { gtaMapCursor.x = focus.x; gtaMapCursor.z = focus.z; }
    redrawOpenMap();
  } else if (tabName === 'missions') {
    renderMissionModal();
  } else if (tabName === 'shop') {
    renderShop();
  } else if (tabName === 'cheats') {
    psCheats.renderCheatsTab();
  }
  document.getElementById('mis-cash').textContent = state.cash;
  document.getElementById('shop-cash').textContent = state.cash;
}

function openGtaPause(tabName = 'map') {
  if (phase !== 'play' || noteOpen || state.sleeping) return;
  gtaPauseOpen = true;
  document.getElementById('gta-pause-modal').style.display = 'flex';
  mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
  document.exitPointerLock?.();
  const focus = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  gtaMapCursor.x = focus.x;
  gtaMapCursor.z = focus.z;
  gtaMapCursor.active = !!gamepad.connected;
  switchGtaPauseTab(tabName);
}

function closeGtaPause() {
  if (!gtaPauseOpen) return;
  gtaPauseOpen = false;
  syncPauseModalFlags();
  document.getElementById('gta-pause-modal').style.display = 'none';
  if (!isTouch && !gamepad.connected) canvas.requestPointerLock?.();
}

function toggleGtaPause(tabName = 'map', force) {
  if (phase !== 'play' || noteOpen || state.sleeping) return;
  const wantOpen = (typeof force === 'boolean') ? force : (!gtaPauseOpen || gtaActiveTab !== tabName);
  if (wantOpen) openGtaPause(tabName);
  else closeGtaPause();
}

function toggleMapModal(force) { toggleGtaPause('map', force); }

document.getElementById('open-pause-btn').onclick = () => toggleGtaPause('map');
document.getElementById('close-pause-btn').onclick = () => closeGtaPause();
document.getElementById('open-map-btn').onclick = () => toggleGtaPause('map');
document.getElementById('close-map-modal').onclick = () => closeGtaPause();
document.getElementById('gta-pause-modal').addEventListener('click', (e) => {
  if (e.target && e.target.id === 'gta-pause-modal') closeGtaPause();
});
document.querySelectorAll('.gta-tab').forEach((btn) => {
  btn.onclick = () => { audio.playClick(); switchGtaPauseTab(btn.getAttribute('data-gtab')); };
});

const fullMapEl = document.getElementById('full-map-canvas');
let mapDragging = false;
let mapDragMoved = false;
let mapDragStartX = 0;
let mapDragStartY = 0;
let mapStartCamX = 0;
let mapStartCamZ = 0;

fullMapEl.addEventListener('mousedown', (e) => {
  mapDragging = true; mapDragMoved = false;
  mapDragStartX = e.clientX; mapDragStartY = e.clientY;
  mapStartCamX = gtaMapView.camX; mapStartCamZ = gtaMapView.camZ;
});
window.addEventListener('mousemove', (e) => {
  if (!mapDragging || !gtaPauseOpen || gtaActiveTab !== 'map') return;
  const dx = e.clientX - mapDragStartX;
  const dy = e.clientY - mapDragStartY;
  if (Math.hypot(dx, dy) > 5) mapDragMoved = true;
  if (mapDragMoved && gtaMapView.zoom > 1.01) {
    const rect = fullMapEl.getBoundingClientRect();
    const spanX = 1000 / gtaMapView.zoom;
    const spanZ = 1030 / gtaMapView.zoom;
    gtaMapView.camX = mapStartCamX - (dx / Math.max(1, rect.width)) * spanX;
    gtaMapView.camZ = mapStartCamZ - (dy / Math.max(1, rect.height)) * spanZ;
    redrawOpenMap();
  }
});
window.addEventListener('mouseup', () => { mapDragging = false; });

fullMapEl.addEventListener('wheel', (e) => {
  e.preventDefault();
  const delta = e.deltaY < 0 ? 0.3 : -0.3;
  gtaMapView.zoom = Math.max(1.0, Math.min(3.0, Number((gtaMapView.zoom + delta).toFixed(2))));
  redrawOpenMap();
}, { passive: false });

fullMapEl.addEventListener('click', (e) => {
  if (mapDragMoved) { mapDragMoved = false; return; }
  const pt = mapCanvasPointToWorld(e.currentTarget, e.clientX, e.clientY, gtaMapView);
  state.customWaypoint = new THREE.Vector3(pt.x, 1.0, pt.z);
  gtaMapCursor.x = pt.x; gtaMapCursor.z = pt.z; gtaMapCursor.active = true;
  audio.playClick();
  const rt = refreshGpsRoute(true);
  showToast(`تم تحديد مسار GPS (${rt.distance}م) إلى ${physics.getDistrictName(pt.x, pt.z)}`, '#f0abfc');
  redrawOpenMap();
});

document.getElementById('btn-map-zoom-in').onclick = () => {
  gtaMapView.zoom = Math.min(3.0, Number((gtaMapView.zoom + 0.4).toFixed(2)));
  redrawOpenMap();
};
document.getElementById('btn-map-zoom-out').onclick = () => {
  gtaMapView.zoom = Math.max(1.0, Number((gtaMapView.zoom - 0.4).toFixed(2)));
  redrawOpenMap();
};
document.getElementById('btn-map-center').onclick = () => {
  const focus = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  gtaMapView.camX = focus.x; gtaMapView.camZ = focus.z;
  gtaMapView.zoom = Math.max(1.6, gtaMapView.zoom);
  gtaMapCursor.x = focus.x; gtaMapCursor.z = focus.z;
  redrawOpenMap();
};
document.getElementById('btn-clear-pin').onclick = () => {
  state.customWaypoint = null;
  audio.playClick();
  refreshGpsRoute(true);
  redrawOpenMap();
  showToast('تم مسح مسار GPS المخصص', '#cbd5e1');
};
const FAST_TRAVEL_HUBS = {
  home:    { name: 'منزلك الآمن — حي النصر م26', pos: () => safeHouse.getSpawnPos(), yaw: Math.PI / 2, reqOmd: false },
  nile:    { name: 'شارع النيل — وسط الخرطوم',   pos: () => new THREE.Vector3(0, 1.72, -18), yaw: Math.PI, reqOmd: false },
  downtown:{ name: 'وسط الخرطوم — القصر ومول الواحة', pos: () => new THREE.Vector3(34, 1.72, -32), yaw: 0, reqOmd: false },
  airport: { name: 'مطار الخرطوم الدولي',         pos: () => new THREE.Vector3(34, 1.72, 206), yaw: -Math.PI / 2, reqOmd: false },
  saha:    { name: 'الساحة الخضراء — الخرطوم 2',  pos: () => new THREE.Vector3(0, 1.72, 260), yaw: Math.PI, reqOmd: false },
  soba:    { name: 'محطة سوبا شرق ومضمار الصحراء',pos: () => new THREE.Vector3(336, 1.72, 57), yaw: -Math.PI / 2, reqOmd: false },
  bahri:       { name: 'الخرطوم بحري — كوبر',            pos: () => new THREE.Vector3(202, 1.72, -146), yaw: Math.PI, reqOmd: false },
  sitteen:     { name: 'شارع الستين والمعمورة',           pos: () => new THREE.Vector3(184, 1.72, 232), yaw: 0, reqOmd: false },
  safia:       { name: 'الصافية وكافوري — بحري',         pos: () => new THREE.Vector3(322, 1.72, -268), yaw: Math.PI, reqOmd: false },
  omd:         { name: 'أم درمان الكبرى — الإستاد',       pos: () => new THREE.Vector3(-254, 1.72, -264), yaw: Math.PI / 2, reqOmd: true },
  amarat:      { name: 'العمارات شارع 15 والصحافة',       pos: () => new THREE.Vector3(-120, 1.72, 292), yaw: 0, reqOmd: false },
  kalakla:     { name: 'الكلاكلة اللفة وجنوب الخرطوم',    pos: () => new THREE.Vector3(0, 1.72, 372), yaw: 0, reqOmd: false },
  mohandeseen: { name: 'المهندسين والفتيحاب وبرج الإذاعة',pos: () => new THREE.Vector3(-254, 1.72, -72), yaw: 0, reqOmd: true },
  merrikh:     { name: 'أمبدة وإستاد المريخ (القلعة الحمراء)', pos: () => new THREE.Vector3(-436, 1.72, -236), yaw: Math.PI / 2, reqOmd: true },
  halfaya:     { name: 'حلفاية الملوك وكبري الحلفايا',    pos: () => new THREE.Vector3(202, 1.72, -436), yaw: Math.PI / 2, reqOmd: false }
};
function fastTravelTo(hubKey) {
  const hub = FAST_TRAVEL_HUBS[hubKey];
  if (!hub) return;
  if (hub.reqOmd && !physics.omdurmanUnlocked) {
    showToast('أم درمان مغلقة حالياً — أكمل المهمة 6 لفتح الكباري!', '#facc15');
    return;
  }
  if (vehicles.activeVehicle) exitActiveVehicle();
  if (vehicles.gunnerVehicle) exitTruckBed();
  state.pos.copy(hub.pos());
  state.yaw = hub.yaw;
  state.pitch = 0;
  toggleMapModal(false);
  audio.play('sleep_chime', { volume: 0.55 });
  showToast(`تم الانتقال السريع إلى «${hub.name}»`, '#86efac');
}
document.getElementById('btn-fast-travel-home').onclick = () => fastTravelTo('home');
document.querySelectorAll('.ft-hub-btn').forEach((btn) => {
  btn.onclick = () => fastTravelTo(btn.getAttribute('data-hub'));
});
const taxiBtn = document.getElementById('btn-start-taxi');
if (taxiBtn) {
  taxiBtn.onclick = () => {
    const p = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
    activities.startTaxiFare(p);
  };
}

// ==================== FULL 10-MISSION STORY CAMPAIGN + 4 SIDE MISSIONS ====================
function getActiveObjectivePosition() {
  if (gameMode === 'endless') {
    const alive = monsters.monsters.find((m) => !m.dead);
    return alive ? alive.mesh.position : null;
  }
  if (state.mission === 1) {
    if (state.fuelCans < 2) {
      const nextFuel = pickups.find((p) => p.type === 'fuel' && !p.collected);
      return nextFuel ? nextFuel.pos : null;
    }
    return safeHouse.getGeneratorPos();
  }
  if (state.mission === 2) {
    return uniDecoderItem ? uniDecoderItem.pos : new THREE.Vector3(44, 0.8, 61);
  }
  if (state.mission === 3) {
    if (citizens.rescueTarget && citizens.rescueTarget.following) return safeHouse.getCourtyardPos();
    return citizens.rescueTarget ? citizens.rescueTarget.rig.root.position : new THREE.Vector3(34, 0, -176);
  }
  if (state.mission === 4) {
    const intel = pickups.find((p) => p.type === 'intel' && !p.collected);
    return intel ? intel.pos : new THREE.Vector3(36, 0.85, -163);
  }
  if (state.mission === 5) {
    if (citizens.salmaTarget && citizens.salmaTarget.following) return safeHouse.getCourtyardPos();
    return citizens.salmaTarget ? citizens.salmaTarget.rig.root.position : new THREE.Vector3(-28, 0, -234);
  }
  if (state.mission === 6) return worldRefs.beacon.pos;
  if (state.mission === 7) return new THREE.Vector3(-238, 1.0, -150);
  if (state.mission === 8) {
    const w = monsters.getWarden();
    return w ? w.mesh.position : worldRefs.omdBeacon.pos;
  }
  if (state.mission === 9) return worldRefs.airportRadar.pos;
  if (state.mission === 10) {
    const w = monsters.getWarden();
    return w ? w.mesh.position : worldRefs.sobaConsole.pos;
  }
  if (state.mission === 11) return worldRefs.bahriCore.pos;
  if (state.mission === 12) return worldRefs.sahaBeacon.pos;
  if (state.mission === 13) {
    const w = monsters.getWarden();
    return w ? w.mesh.position : worldRefs.stadiumBeacon.pos;
  }
  if (state.mission === 14) return worldRefs.mugranTerminal.pos;
  if (state.mission === 15) {
    const b = monsters.getBoss();
    return b ? b.mesh.position : worldRefs.mugranTerminal.pos;
  }
  return null;
}

function updateMissionHUD() {
  if (gameMode === 'endless') return;
  const m = MAIN_MISSIONS[state.mission];
  if (!m) return;
  document.getElementById('chapter-badge').textContent = `${m.code} • ${m.act}`;

  if (state.mission === 1) {
    document.getElementById('obj-text').textContent = state.fuelCans < 2
      ? `أحضر جالوني الوقود من سوق ستة الحاج يوسف ومحطة بشائر (${state.fuelCans}/2)`
      : 'عُد إلى حوش منزلك الآمن وشغّل مولّد الكهرباء';
  } else if (state.mission === 3) {
    document.getElementById('obj-text').textContent = (citizens.rescueTarget && citizens.rescueTarget.following)
      ? 'المهندس سالم معك — أوصله داخل بوابة منزلك الآمن بحي النصر (مربع 26)'
      : 'توجه إلى ساحة المتحف القومي شمال شرق وأنقذ المهندس سالم وسط الهبوب';
  } else if (state.mission === 5) {
    document.getElementById('obj-text').textContent = (citizens.salmaTarget && citizens.salmaTarget.following)
      ? 'د. سلمى معك — أوصلها سريعاً إلى منزلك الآمن بحي النصر (مربع 26)'
      : 'اقتحم ساحة برج الفاتح شمالاً وأنقذ د. سلمى من أمام مدخل البرج';
  } else if (state.mission === 8) {
    document.getElementById('obj-text').textContent = state.wardenDefeated
      ? 'سقط حارس أم درمان — اضغط لتفعيل منارة أم درمان القديمة!'
      : 'اقضِ على «حارس أم درمان المقلّد» داخل الساحة ثم فعّل المنارة الغربية';
  } else if (state.mission === 10) {
    document.getElementById('obj-text').textContent = state.wardenDefeated
      ? 'سقط عملاق سوبا — اضغط لتشغيل توربينات محطة كهرباء سوبا شرق!'
      : 'اقضِ على «عملاق سوبا» في محطة كهرباء سوبا شرق ثم شغّل التوربينات';
  } else if (state.mission === 13) {
    document.getElementById('obj-text').textContent = state.wardenDefeated
      ? 'سقط عملاق الإستاد — فعّل الرنّان الشمالي في قلب إستاد أم درمان!'
      : 'اقضِ على «عملاق الإستاد» داخل إستاد أم درمان ثم فعّل الرنّان الشمالي';
  } else {
    document.getElementById('obj-text').textContent = m.desc;
  }
}

function unlockDistrictsForMission(mNum) {
  if (mNum >= 5) {
    physics.setMugranUnlocked(true);
    if (worldRefs.mugranGate) worldRefs.mugranGate.visible = false;
    if (worldRefs.makNimrGate) worldRefs.makNimrGate.visible = false;
    completeExp.setGatesUnlocked(true, physics.omdurmanUnlocked);
  }
  if (mNum >= 6) {
    physics.setBridgeUnlocked(true);
    if (worldRefs.bridgeGate) worldRefs.bridgeGate.visible = false;
    worldRefs.beacon.orb.material.color.setHex(0x4ade80);
    worldRefs.beacon.orbGlow.material.map = textures.glowGreen;
    worldRefs.beacon.orbGlow.material.needsUpdate = true;
  }
  if (mNum >= 7) {
    physics.setOmdurmanUnlocked(true);
    if (worldRefs.omdGate) worldRefs.omdGate.visible = false;
    if (worldRefs.shambatGate) worldRefs.shambatGate.visible = false;
    completeExp.setGatesUnlocked(true, true);
    worldRefs.skyBeam.visible = true;
    worldRefs.beacon.collected = true;
    worldRefs.omdBeacon.orb.material.color.setHex(0x4ade80);
    worldRefs.omdBeacon.orbGlow.material.map = textures.glowGreen;
    worldRefs.omdBeacon.orbGlow.material.needsUpdate = true;
  }
  if (mNum >= 9) {
    worldRefs.omdSkyBeam.visible = true;
    worldRefs.omdBeacon.collected = true;
  }
  if (mNum >= 10) worldRefs.airportRadar.collected = true;
  if (mNum >= 11) worldRefs.sobaConsole.collected = true;
  if (mNum >= 12) {
    worldRefs.bahriCore.collected = true;
    worldRefs.sahaBeacon.orb.material.color.setHex(0x4ade80);
    worldRefs.sahaBeacon.orbGlow.material.map = textures.glowGreen;
    worldRefs.sahaBeacon.orbGlow.material.needsUpdate = true;
  }
  if (mNum >= 13) {
    worldRefs.sahaSkyBeam.visible = true;
    worldRefs.sahaBeacon.collected = true;
    worldRefs.stadiumBeacon.orb.material.color.setHex(0x4ade80);
    worldRefs.stadiumBeacon.orbGlow.material.map = textures.glowGreen;
    worldRefs.stadiumBeacon.orbGlow.material.needsUpdate = true;
  }
  if (mNum >= 14) {
    worldRefs.stadiumSkyBeam.visible = true;
    worldRefs.stadiumBeacon.collected = true;
  }
}

function advanceToMission(newMission, broadcast = true, silentResume = false, completedBy = '') {
  if (gameMode !== 'story' || (newMission <= state.mission && !silentResume)) return;
  const prevMission = state.mission;
  state.mission = newMission;
  const m = MAIN_MISSIONS[newMission];
  if (!m) return;

  unlockDistrictsForMission(newMission);
  if (!silentResume && prevMission < newMission) {
    const prevM = MAIN_MISSIONS[prevMission];
    if (prevM) {
      showMissionPassedBanner(prevM.title, prevM.rewardCp);
      // When a teammate completes the mission, credit CP reward & progress to everyone in the room!
      if (!broadcast && completedBy) {
        addCash(prevM.rewardCp, `أنجز ${completedBy}: ${prevM.title}`);
      }
      activities.addXp(250);
    }
  }

  weather.setMode(m.weather, !silentResume);
  updateMissionHUD();
  updateHUD();
  saveStoryProgress();

  // Hide earlier mission items when skipping ahead on Resume
  if (newMission >= 2) {
    safeHouse.setGeneratorFueled(true);
    for (const p of pickups) if (p.type === 'fuel') { p.collected = true; p.mesh.visible = false; }
  }
  if (newMission >= 3 && uniDecoderItem) { uniDecoderItem.collected = true; uniDecoderItem.mesh.visible = false; }
  if (newMission >= 4) storyDrama.markSurvivorRescued('salem');
  if (newMission >= 5) {
    for (const p of pickups) if (p.type === 'intel') { p.collected = true; p.mesh.visible = false; }
  }
  if (newMission >= 6) storyDrama.markSurvivorRescued('salma');
  if (!silentResume && gameMode === 'story') {
    if (newMission === 7 && !storyDrama.decisions.radar_signal) {
      setTimeout(() => { if (phase === 'play') storyDrama.openDecisionModal('radar_signal'); }, 2200);
    } else if (newMission === 11 && !storyDrama.decisions.soba_power) {
      setTimeout(() => { if (phase === 'play') storyDrama.openDecisionModal('soba_power'); }, 2200);
    } else if (newMission === 15 && !storyDrama.decisions.mugran_fate) {
      setTimeout(() => { if (phase === 'play') storyDrama.openDecisionModal('mugran_fate'); }, 1800);
    }
  }

  const isAuthHost = !coop.connected || coop.isHost;
  // Spawn Mission-Specific Objectives & Encounters (ONLY Authoritative Host spawns monsters!)
  if (newMission === 2) {
    if (uniDecoderItem) { uniDecoderItem.collected = false; uniDecoderItem.mesh.visible = true; }
    if (isAuthHost) { monsters.spawn('stalker', 28, 52); monsters.spawn('stalker', 38, 70); monsters.spawn('mimic', 46, 56); }
  } else if (newMission === 3) {
    citizens.activateRescueSurvivor(34, -176);
    if (isAuthHost) { monsters.spawn('stalker', 26, -166); monsters.spawn('mimic', 38, -170); monsters.spawn('stalker', 28, -182); }
  } else if (newMission === 4) {
    const intel = pickups.find((p) => p.type === 'intel');
    if (intel) { intel.collected = false; intel.mesh.visible = true; }
    if (isAuthHost) { monsters.spawn('mimic', 32, -158); monsters.spawn('stalker', 40, -170); }
  } else if (newMission === 5) {
    weather.setTime(19.5);
    citizens.activateSalmaRescue(-28, -234);
    if (isAuthHost) { monsters.spawn('stalker', -16, -216); monsters.spawn('mimic', -34, -222); monsters.spawn('stalker', -20, -236); }
  } else if (newMission === 6) {
    weather.setTime(21.5);
    audio.play('thunder', { volume: 0.9 });
    gamepad.rumble(280, 0.6, 0.8);
    if (isAuthHost) { monsters.spawn('stalker', -34, -150); monsters.spawn('mimic', -64, -148); monsters.spawn('stalker', -90, -152); monsters.spawn('stalker', -126, -146); }
  } else if (newMission === 7) {
    document.getElementById('charge-wrap').style.display = 'none';
    if (isAuthHost) { monsters.spawn('stalker', -182, -150); monsters.spawn('mimic', -208, -148); }
  } else if (newMission === 8) {
    state.wardenDefeated = false;
    document.getElementById('boss-wrap').style.display = 'block';
    document.getElementById('boss-name').textContent = 'حارس أم درمان المقلّد';
    document.getElementById('boss-fill').style.width = '100%';
    audio.play('boss_roar', { volume: 0.9 });
    if (isAuthHost) { monsters.spawn('warden', -256, -150); monsters.spawn('stalker', -246, -138); monsters.spawn('mimic', -246, -162); }
  } else if (newMission === 9) {
    document.getElementById('boss-wrap').style.display = 'none';
    worldRefs.airportRadar.collected = false;
    worldRefs.airportRadar.orb.material.color.setHex(0x4ade80);
    worldRefs.airportRadar.orbGlow.material.map = textures.glowGreen;
    worldRefs.airportRadar.orbGlow.material.needsUpdate = true;
    if (isAuthHost) { monsters.spawn('stalker', 98, 190); monsters.spawn('mimic', 118, 184); monsters.spawn('stalker', 124, 162); }
  } else if (newMission === 10) {
    state.wardenDefeated = false;
    worldRefs.sobaConsole.collected = false;
    document.getElementById('boss-wrap').style.display = 'block';
    document.getElementById('boss-name').textContent = 'عملاق سوبا المقلّد';
    document.getElementById('boss-fill').style.width = '100%';
    audio.play('boss_roar', { volume: 0.9 });
    if (isAuthHost) { monsters.spawn('warden', 368, 34); monsters.spawn('stalker', 354, 42); monsters.spawn('mimic', 384, 38); }
  } else if (newMission === 11) {
    document.getElementById('boss-wrap').style.display = 'none';
    worldRefs.bahriCore.collected = false;
    if (isAuthHost) { monsters.spawn('mimic', 194, -182); monsters.spawn('stalker', 214, -194); monsters.spawn('impostor', 202, -206); }
  } else if (newMission === 12) {
    state.sahaSiegeStarted = false;
    state.beaconCharge = 0;
    worldRefs.sahaBeacon.collected = false;
    if (isAuthHost) { monsters.spawn('stalker', -16, 272); monsters.spawn('mimic', 18, 274); }
  } else if (newMission === 13) {
    document.getElementById('charge-wrap').style.display = 'none';
    state.wardenDefeated = false;
    worldRefs.stadiumBeacon.collected = false;
    document.getElementById('boss-wrap').style.display = 'block';
    document.getElementById('boss-name').textContent = 'عملاق إستاد أم درمان';
    document.getElementById('boss-fill').style.width = '100%';
    audio.play('boss_roar', { volume: 0.95 });
    if (isAuthHost) { monsters.spawn('warden', -308, -280); monsters.spawn('mimic', -296, -296); monsters.spawn('impostor', -320, -296); }
  } else if (newMission === 14) {
    document.getElementById('boss-wrap').style.display = 'none';
    state.raceTimer = 120.0;
    document.getElementById('race-pill').style.display = 'block';
    audio.play('siren', { volume: 0.85 });
    worldRefs.mugranTerminal.collected = false;
    worldRefs.mugranTerminal.orb.material.color.setHex(0x4ade80);
    worldRefs.mugranTerminal.orbGlow.material.map = textures.glowGreen;
    worldRefs.mugranTerminal.orbGlow.material.needsUpdate = true;
    if (isAuthHost) { monsters.spawn('stalker', -185, -150); monsters.spawn('mimic', -65, -150); }
  } else if (newMission === 15) {
    state.raceTimer = 0;
    document.getElementById('race-pill').style.display = 'none';
    state.bossActive = true;
    document.getElementById('boss-wrap').style.display = 'block';
    document.getElementById('boss-name').textContent = 'ملِك الصدع الكوشي — المواجهة الأخيرة';
    document.getElementById('boss-fill').style.width = '100%';
    audio.play('boss_roar', { volume: 1.0 });
    gamepad.rumble(450, 0.85, 1.0);
    state.shake = 0.12;
    if (isAuthHost) { monsters.spawn('boss', -28, -238); monsters.spawn('stalker', -12, -230); monsters.spawn('mimic', -42, -230); }
  }
  if (coop.connected && coop.isHost) coop.sendMonstersSnapshot(monsters.serializeSnapshot());

  showSub(m.speaker, m.brief, 7200, true);
  if (broadcast && coop.connected) {
    const byName = getPlayerName();
    coop.sendChapter(newMission, state.beaconCharge, state.siegeStarted, byName);
    broadcastStoryEvent({ type: 'mission_sync', to: newMission, by: byName });
  }
}

// 4 Repeatable Side Missions Logic
function startSideMission(sideId, broadcast = true) {
  if (state.activeSide) {
    if (broadcast) showToast('لديكم مهمة جانبية نشطة بالفعل', '#facc15');
    return;
  }
  if ((sideId === 'side_omd_supply' || sideId === 'side_shambat_express' || sideId === 'side_clear_mohandeseen') && !physics.omdurmanUnlocked) {
    if (broadcast) showToast('تتطلب فتح كبري أم درمان وشمبات (المهمة 7) أولاً', '#facc15');
    return;
  }
  const isAuthHost = !coop.connected || coop.isHost;

  if (sideId === 'side_med_delivery') {
    state.activeSide = { id: sideId, timer: 75.0, hasCrate: false };
    if (medDeliveryCrate) { medDeliveryCrate.collected = false; medDeliveryCrate.mesh.visible = true; }
    showSub('مهمة جانبية — د. طارق', 'التقط صندوق الأدوية من أمام بقالة النيل وأوصله للدكتور طارق عند الصيدلية خلال 75 ثانية.', 5500, true);
  } else if (sideId === 'side_clear_souq') {
    state.activeSide = { id: sideId, timer: 0, kills: 0, goal: 5 };
    if (isAuthHost) {
      monsters.spawn('stalker', 26, -70); monsters.spawn('stalker', 36, -86);
      monsters.spawn('mimic', 44, -98);   monsters.spawn('stalker', 30, -108);
      monsters.spawn('stalker', 42, -74);
    }
    showSub('مهمة جانبية — السوق العربي', 'اقضوا على 5 من الأصداء داخل ساحة السوق العربي.', 5200);
  } else if (sideId === 'side_clear_uni') {
    state.activeSide = { id: sideId, timer: 0, kills: 0, goal: 6 };
    if (isAuthHost) {
      monsters.spawn('stalker', 24, 46); monsters.spawn('stalker', 42, 48);
      monsters.spawn('mimic', 36, 68);   monsters.spawn('stalker', 24, 76);
      monsters.spawn('mimic', 46, 76);   monsters.spawn('stalker', 32, 54);
    }
    showSub('مهمة جانبية — جامعة الخرطوم', 'اقضوا على 6 من الأصداء التي تهاجم ساحة كلية العلوم بجامعة الخرطوم جنوباً.', 5500, true);
  } else if (sideId === 'side_omd_supply') {
    state.activeSide = { id: sideId, timer: 110.0, hasCrate: false };
    if (omdSupplyCrate) { omdSupplyCrate.collected = false; omdSupplyCrate.mesh.visible = true; }
    showSub('مهمة جانبية — إمدادات أم درمان', 'التقط حقيبة الإمدادات من أمام بقالة النيل وأوصلها للشيخ إبراهيم في أم درمان القديمة.', 5800, true);
  } else if (sideId === 'side_east_hosp') {
    state.activeSide = { id: sideId, timer: 80.0, hasCrate: false };
    if (eastHospCrate) { eastHospCrate.collected = false; eastHospCrate.mesh.visible = true; }
    showSub('مهمة جانبية — مستشفى شرق النيل', 'التقط صندوق الإمدادات من سوق ستة الحاج يوسف وأوصله للدكتورة نوال في مستشفى شرق النيل خلال 80 ثانية!', 5800, true);
  } else if (sideId === 'side_clear_umdom') {
    state.activeSide = { id: sideId, timer: 0, kills: 0, goal: 6 };
    if (isAuthHost) {
      monsters.spawn('stalker', 214, 72); monsters.spawn('stalker', 236, 78);
      monsters.spawn('mimic', 206, 96);   monsters.spawn('stalker', 238, 104);
      monsters.spawn('mimic', 222, 112);  monsters.spawn('stalker', 196, 86);
    }
    showSub('مهمة جانبية — أم دوم وحي الهدى', 'اقضوا على 6 من الأصداء حول محطة بشائر وطريق أم دوم جنوب حي النصر.', 5500, true);
  } else if (sideId === 'side_airport_blackbox') {
    state.activeSide = { id: sideId, timer: 95.0, hasCrate: false };
    if (airportBlackboxCrate) { airportBlackboxCrate.collected = false; airportBlackboxCrate.mesh.visible = true; }
    showSub('مهمة جانبية — مطار الخرطوم', 'التقط الصندوق الأسود جوار طائرة الشحن بالمطار وأوصله لجامعة الخرطوم خلال 95 ثانية!', 5600, true);
  } else if (sideId === 'side_clear_airport') {
    state.activeSide = { id: sideId, timer: 0, kills: 0, goal: 8 };
    if (isAuthHost) {
      [[44,202],[68,214],[92,204],[114,218],[132,196],[82,232],[56,226],[106,192]].forEach(([mx,mz], i) => {
        monsters.spawn(i % 3 === 0 ? 'mimic' : 'stalker', mx, mz);
      });
    }
    showSub('مهمة جانبية — مدرج المطار', 'اقضوا على 8 من الأصداء المتجمّعة على مدرج مطار الخرطوم الدولي!', 5500, true);
  } else if (sideId === 'side_riyadh_saha') {
    state.activeSide = { id: sideId, timer: 80.0, hasCrate: false };
    if (riyadhReliefCrate) { riyadhReliefCrate.collected = false; riyadhReliefCrate.mesh.visible = true; }
    showSub('مهمة جانبية — الرياض والساحة الخضراء', 'التقط طرد الإغاثة أمام عفراء مول بحي الرياض وأوصله لمنصة الساحة الخضراء خلال 80 ثانية!', 5600, true);
  } else if (sideId === 'side_clear_bahri') {
    state.activeSide = { id: sideId, timer: 0, kills: 0, goal: 8 };
    if (isAuthHost) {
      [[188,-154],[214,-166],[196,-196],[220,-212],[184,-232],[216,-244],[202,-176],[198,-260]].forEach(([mx,mz], i) => {
        monsters.spawn(i % 3 === 0 ? 'mimic' : 'stalker', mx, mz);
      });
    }
    showSub('مهمة جانبية — الخرطوم بحري', 'اقضوا على 8 من الأصداء في المنطقة الصناعية ببحري كوبر!', 5500, true);
  } else if (sideId === 'side_clear_soba') {
    state.activeSide = { id: sideId, timer: 0, kills: 0, goal: 7 };
    if (isAuthHost) {
      [[346,24],[376,34],[360,58],[392,52],[344,78],[384,84],[368,18]].forEach(([mx,mz], i) => {
        monsters.spawn(i % 3 === 0 ? 'mimic' : 'stalker', mx, mz);
      });
    }
    showSub('مهمة جانبية — محطة سوبا شرق', 'اقضوا على 7 من الأصداء حول محطة كهرباء سوبا شرق ومضمار الصحراء!', 5500, true);
  } else if (sideId === 'side_shambat_express') {
    state.activeSide = { id: sideId, timer: 100.0, hasCrate: false };
    if (shambatFuelCrate) { shambatFuelCrate.collected = false; shambatFuelCrate.mesh.visible = true; }
    showSub('مهمة جانبية — قافلة كبري شمبات', 'التقط شحنة الوقود من شمبات ببحري وأوصلها لبوابة إستاد أم درمان خلال 100 ثانية!', 5800, true);
  } else if (sideId === 'side_sitteen_express') {
    state.activeSide = { id: sideId, timer: 75.0, hasCrate: false };
    if (sitteenSupplyCrate) { sitteenSupplyCrate.collected = false; sitteenSupplyCrate.mesh.visible = true; }
    showSub('مهمة جانبية — شارع الستين والمعمورة', 'التقط صندوق التموين من أمام ورشة شارع الستين وأوصله لمسجد المعمورة خلال 75 ثانية!', 5500, true);
  } else if (sideId === 'side_clear_safia') {
    state.activeSide = { id: sideId, timer: 0, kills: 0, goal: 8 };
    if (isAuthHost) {
      [[312,-282],[374,-282],[312,-332],[374,-332],[334,-266],[354,-346],[296,-308],[392,-308]].forEach(([mx,mz], i) => {
        monsters.spawn(i % 3 === 0 ? 'mimic' : 'stalker', mx, mz);
      });
    }
    showSub('مهمة جانبية — الصافية وكافوري', 'اقضوا على 8 من الأصداء المتسللة لحدائق كافوري وحي الصافية!', 5500, true);
  } else if (sideId === 'side_clear_mohandeseen') {
    state.activeSide = { id: sideId, timer: 0, kills: 0, goal: 8 };
    if (isAuthHost) {
      [[-282,-48],[-310,-28],[-310,-68],[-348,-24],[-348,-72],[-276,-14],[-322,-84],[-296,-48]].forEach(([mx,mz], i) => {
        monsters.spawn(i % 3 === 0 ? 'mimic' : 'stalker', mx, mz);
      });
    }
    showSub('مهمة جانبية — برج الإذاعة بالمهندسين', 'اقضوا على 8 من الأصداء المهاجمة لبرج الإذاعة والتلفزيون بحي المهندسين!', 5600, true);
  } else if (sideId === 'side_indoor_lab') {
    state.activeSide = { id: sideId, timer: 0, kills: 0, goal: 6 };
    if (isAuthHost) {
      [[34,71],[28,68],[40,68],[30,62],[38,62],[34,56]].forEach(([mx,mz], i) => {
        monsters.spawn(i % 2 === 0 ? 'mimic' : 'stalker', mx, mz);
      });
    }
    showSub('مهمة داخلية — مختبر جامعة الخرطوم', 'ادخل مختبر الفيزياء المفتوح بجامعة الخرطوم ودافع عن المدخل ضد 6 من الأصداء!', 5800, true);
  } else if (sideId === 'side_indoor_pharmacy') {
    state.activeSide = { id: sideId, timer: 85.0, hasCrate: false };
    if (pharmacyVaccineCrate) { pharmacyVaccineCrate.collected = false; pharmacyVaccineCrate.mesh.visible = true; }
    showSub('مهمة داخلية — صيدلية الفيحاء', 'ادخل داخل صيدلية وعيادة الفيحاء لالتقاط صندوق اللقاحات وأوصله سريعاً لمستشفى شرق النيل!', 5800, true);
  } else if (sideId === 'side_indoor_workshop') {
    state.activeSide = { id: sideId, timer: 0, kills: 0, goal: 7 };
    if (isAuthHost) {
      [[190,206],[190,198],[190,214],[182,202],[182,212],[186,192],[186,220]].forEach(([mx,mz], i) => {
        monsters.spawn(i === 0 ? 'impostor' : (i % 2 === 0 ? 'mimic' : 'stalker'), mx, mz);
      });
    }
    showSub('مهمة داخلية — كمين ورشة شارع الستين', 'توجه إلى ورشة وتصفيح شارع الستين وتصدَّ لكمين 7 من الأصداء أمام بوابة الورشة!', 5800, true);
  }
  if (coop.connected && coop.isHost) coop.sendMonstersSnapshot(monsters.serializeSnapshot());
  if (broadcast) broadcastStoryEvent({ type: 'side_start', sideId, by: getPlayerName() });
  updateSideMissionPill();
  if (missionModalOpen) toggleMissionModal(false);
}

function updateSideMissionPill() {
  const pill = document.getElementById('side-mission-pill');
  if (!state.activeSide) { pill.style.display = 'none'; return; }
  pill.style.display = 'block';
  if (state.activeSide.id === 'side_med_delivery') {
    const step = state.activeSide.hasCrate ? 'أوصل الصندوق للدكتور طارق' : 'التقط الصندوق من بقالة النيل';
    pill.textContent = `مهمة جانبية: ${step} (${Math.ceil(state.activeSide.timer)}ث)`;
  } else if (state.activeSide.id === 'side_omd_supply') {
    const step = state.activeSide.hasCrate ? 'أوصل الحقيبة للشيخ إبراهيم بأم درمان' : 'التقط الحقيبة من بقالة النيل';
    pill.textContent = `مهمة جانبية: ${step} (${Math.ceil(state.activeSide.timer)}ث)`;
  } else if (state.activeSide.id === 'side_clear_souq') {
    pill.textContent = `تطهير السوق العربي: ${state.activeSide.kills}/${state.activeSide.goal}`;
  } else if (state.activeSide.id === 'side_clear_uni') {
    pill.textContent = `تأمين جامعة الخرطوم: ${state.activeSide.kills}/${state.activeSide.goal}`;
  } else if (state.activeSide.id === 'side_east_hosp') {
    const step = state.activeSide.hasCrate ? 'أوصل الإمدادات للدكتورة نوال (مستشفى شرق النيل)' : 'التقط الإمدادات من سوق ستة الحاج يوسف';
    pill.textContent = `مهمة جانبية: ${step} (${Math.ceil(state.activeSide.timer)}ث)`;
  } else if (state.activeSide.id === 'side_clear_umdom') {
    pill.textContent = `دورية أم دوم والهدى: ${state.activeSide.kills}/${state.activeSide.goal}`;
  } else if (state.activeSide.id === 'side_airport_blackbox') {
    const step = state.activeSide.hasCrate ? 'أوصل الصندوق لجامعة الخرطوم' : 'التقط الصندوق الأسود من طائرة المطار';
    pill.textContent = `مهمة جانبية: ${step} (${Math.ceil(state.activeSide.timer)}ث)`;
  } else if (state.activeSide.id === 'side_clear_airport') {
    pill.textContent = `تطهير مدرج المطار: ${state.activeSide.kills}/${state.activeSide.goal}`;
  } else if (state.activeSide.id === 'side_riyadh_saha') {
    const step = state.activeSide.hasCrate ? 'أوصل الطرد لمنصة الساحة الخضراء' : 'التقط الطرد من عفراء مول (الرياض)';
    pill.textContent = `مهمة جانبية: ${step} (${Math.ceil(state.activeSide.timer)}ث)`;
  } else if (state.activeSide.id === 'side_clear_bahri') {
    pill.textContent = `تطهير بحري كوبر: ${state.activeSide.kills}/${state.activeSide.goal}`;
  } else if (state.activeSide.id === 'side_clear_soba') {
    pill.textContent = `حماية محطة سوبا: ${state.activeSide.kills}/${state.activeSide.goal}`;
  } else if (state.activeSide.id === 'side_shambat_express') {
    const step = state.activeSide.hasCrate ? 'أوصل الشحنة لبوابة إستاد أم درمان' : 'التقط شحنة الوقود من شمبات (بحري)';
    pill.textContent = `مهمة جانبية: ${step} (${Math.ceil(state.activeSide.timer)}ث)`;
  } else if (state.activeSide.id === 'side_sitteen_express') {
    const step = state.activeSide.hasCrate ? 'أوصل التموين إلى مسجد المعمورة' : 'التقط التموين من ورشة شارع الستين';
    pill.textContent = `مهمة جانبية: ${step} (${Math.ceil(state.activeSide.timer)}ث)`;
  } else if (state.activeSide.id === 'side_clear_safia') {
    pill.textContent = `تطهير الصافية وكافوري: ${state.activeSide.kills}/${state.activeSide.goal}`;
  } else if (state.activeSide.id === 'side_clear_mohandeseen') {
    pill.textContent = `تأمين برج الإذاعة بالمهندسين: ${state.activeSide.kills}/${state.activeSide.goal}`;
  } else if (state.activeSide.id === 'side_indoor_lab') {
    pill.textContent = `الدفاع عن مختبر الجامعة: ${state.activeSide.kills}/${state.activeSide.goal}`;
  } else if (state.activeSide.id === 'side_indoor_pharmacy') {
    const step = state.activeSide.hasCrate ? 'أوصل اللقاحات لمستشفى شرق النيل' : 'ادخل صيدلية الفيحاء والتقط اللقاحات';
    pill.textContent = `مهمة داخلية: ${step} (${Math.ceil(state.activeSide.timer)}ث)`;
  } else if (state.activeSide.id === 'side_indoor_workshop') {
    pill.textContent = `كمين ورشة شارع الستين: ${state.activeSide.kills}/${state.activeSide.goal}`;
  }
}

function completeSideMission(rewardCp, title, broadcast = true) {
  state.activeSide = null;
  updateSideMissionPill();
  audio.play('mission_complete', { volume: 0.9 });
  const mult = safeHouse.houseLevel >= 4 ? 1.25 : 1.0;
  addCash(Math.round(rewardCp * mult), `اكتملت المهمة: ${title}`);
  activities.addXp(180);
  saveStoryProgress();
  if (broadcast) {
    broadcastStoryEvent({ type: 'side_complete', rewardCp, title, by: getPlayerName() });
  }
}

function renderMissionModal() {
  document.getElementById('mis-cash').textContent = state.cash;
  const mainCard = document.getElementById('main-mission-card');
  const m = MAIN_MISSIONS[state.mission];
  mainCard.innerHTML = m
    ? `<div style="font-weight:900;color:#e5c37e;margin-bottom:3px;">${m.code} — ${m.title}</div><div>${m.desc}</div><div style="font-size:0.72rem;color:#86efac;margin-top:4px;">المكافأة: +${m.rewardCp} CP</div>`
    : 'وضع البقاء اللانهائي نشط.';

  const actGrid = document.getElementById('activities-grid');
  if (actGrid) {
    actGrid.innerHTML = '';
    const addActCard = (title, desc, btnTxt, onClick, isOwned = false) => {
      const div = document.createElement('div');
      div.className = 's-item' + (isOwned ? ' owned' : '');
      div.innerHTML = `<div><div class="s-name">${title}</div><div class="s-desc">${desc}</div></div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 's-buy' + (isOwned ? ' equip' : '');
      btn.textContent = btnTxt;
      btn.onclick = () => { onClick(); toggleMissionModal(false); };
      div.appendChild(btn);
      actGrid.appendChild(div);
    };
    addActCard(
      '🚕 تاكسي الخرطوم السريع',
      'أوصل راكباً سريعاً لأحد معالم الخرطوم الكبرى (المطار، بحري، سوبا، الساحة الخضراء) واربح بقشيش سرعة!',
      'بدء توصيلة (+250 CP)',
      () => activities.startTaxiFare(vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos)
    );
    addActCard(
      activities.airdrop.active ? `📦 إنزال جوي نشط: ${activities.airdrop.name}` : '📦 استدعاء إنزال جوي للإمدادات',
      'صندوق إمدادات ذهبي به كاش + ذخيرة كاملة + قنابل محروس بالأصداء (متزامن لكل الغرفة)!',
      activities.airdrop.active ? 'تثبيت GPS عليه' : 'إنزال صندوق الآن',
      () => {
        if (!activities.airdrop.active) activities.spawnAirdrop(-1, true);
        state.customWaypoint = activities.airdrop.pos.clone();
        showToast(`تم تثبيت علامة GPS على الإنزال الجوي في ${activities.airdrop.name}`, '#facc15');
      },
      activities.airdrop.active
    );
    activities.raceDefinitions.forEach((r) => {
      addActCard(`🏁 ${r.title}`, r.desc, `بدء (+${r.rewardCp} CP)`, () => activities.startRace(r.id));
    });
    activities.bountyDefinitions.forEach((b) => {
      addActCard(`🎯 ${b.title}`, b.desc, `قبول (+${b.rewardCp} CP)`, () => activities.startBounty(b.id, true));
    });
  }

  const dramaCard = document.getElementById('story-drama-card');
  if (dramaCard) {
    const sigCount = horrorAtmo.kushSigils.filter((s) => s.collected).length;
    const decLabels = [
      ['radar_signal', '1. تردد الإرسال', storyDrama.decisions.radar_signal === 'civilians' ? 'إنقاذ المدنيين' : (storyDrama.decisions.radar_signal === 'weaponize' ? 'إضعاف الصدع' : 'لم يُحسم')],
      ['soba_power',   '2. كهرباء سوبا',  storyDrama.decisions.soba_power === 'homes' ? 'إنارة الأحياء والمستشفى' : (storyDrama.decisions.soba_power === 'rift' ? 'بوابة كوش' : 'لم يُحسم')],
      ['mugran_fate',  '3. مصير المقرن',  storyDrama.decisions.mugran_fate === 'dawn' ? 'الفجر الحقيقي' : (storyDrama.decisions.mugran_fate === 'sacrifice' ? 'التضحية' : (storyDrama.decisions.mugran_fate === 'kush_secret' ? 'السر الكوشي' : 'لم يُحسم'))]
    ];
    const nextPending = decLabels.find(([id]) => !storyDrama.decisions[id]);
    dramaCard.innerHTML = `
      <div class="am-title">${storyDrama.getEndingSummaryText(sigCount)}</div>
      <div class="am-desc">📻 إذاعة «صوت المقرن 104 FM»: سمعت <b>${storyDrama.radio104Stage}/6</b> بثوث • الأختام الكوشية المخفية [T]: <b>${sigCount}/5</b> • سكان الحوش: <b>${1 + (storyDrama.salemInCamp ? 1 : 0) + (storyDrama.salmaInCamp ? 1 : 0)}/3</b></div>
      <div class="am-desc" style="margin-top:4px;color:#fde68a;">${decLabels.map((d) => `${d[1]}: <b>${d[2]}</b>`).join(' &nbsp;|&nbsp; ')}</div>
      <div class="drama-row">
        <button class="hud-btn alt" id="btn-play-104" type="button">📻 استماع لبث 104 FM التالي</button>
        ${nextPending ? `<button class="hud-btn" id="btn-open-next-dec" type="button">⚖️ حسم ${nextPending[1]} الآن</button>` : '<span style="color:#4ade80;font-size:0.75rem;font-weight:800;">✓ تم حسم جميع القرارات المصيرية</span>'}
      </div>
    `;
    const b104 = document.getElementById('btn-play-104');
    if (b104) b104.onclick = () => {
      closeGtaPause();
      if (!storyDrama.playNext104Episode(false)) showToast('استمعت لجميع بثوث إذاعة 104 FM الستة!', '#7dd3fc');
    };
    const bDec = document.getElementById('btn-open-next-dec');
    if (bDec && nextPending) bDec.onclick = () => {
      closeGtaPause();
      storyDrama.openDecisionModal(nextPending[0]);
    };
  }

  const sideGrid = document.getElementById('side-missions-grid');
  sideGrid.innerHTML = '';
  SIDE_MISSIONS.forEach((sm) => {
    const isAct = state.activeSide && state.activeSide.id === sm.id;
    const div = document.createElement('div');
    div.className = 's-item' + (isAct ? ' owned' : '');
    div.innerHTML = `<div><div class="s-name">${sm.title}</div><div class="s-desc">${sm.desc}</div></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 's-buy' + (isAct ? ' equip' : '');
    btn.textContent = isAct ? 'نشطة حالياً' : `قبول (+${sm.rewardCp} CP)`;
    btn.disabled = !!state.activeSide;
    btn.onclick = () => startSideMission(sm.id);
    div.appendChild(btn);
    sideGrid.appendChild(div);
  });

  const houseGrid = document.getElementById('house-upgrades-grid');
  houseGrid.innerHTML = '';
  HOUSE_UPGRADES.forEach((up) => {
    const owned = safeHouse.houseLevel >= up.level;
    const div = document.createElement('div');
    div.className = 's-item' + (owned ? ' owned' : '');
    div.innerHTML = `<div><div class="s-name">${up.title}</div><div class="s-desc">${up.desc}</div></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 's-buy' + (owned ? ' equip' : '');
    btn.textContent = owned ? 'مُثبّت في المنزل' : `تطوير (${up.cost} CP)`;
    btn.disabled = owned || state.cash < up.cost || safeHouse.houseLevel < up.level - 1;
    btn.onclick = () => {
      if (state.cash >= up.cost && safeHouse.houseLevel < up.level) {
        state.cash -= up.cost;
        safeHouse.setHouseLevel(up.level);
        if (up.level >= 4) { state.maxArmor = 150; state.armor = 150; }
        saveCareer(state.cash, state.kills, false, 0, safeHouse.houseLevel);
        broadcastStoryEvent({ type: 'house_upgrade', level: up.level, by: getPlayerName() });
        audio.play('mission_complete', { volume: 0.85 });
        showToast(`تم ترقية المنزل الآمن إلى المستوى ${up.level}`, '#4ade80');
        updateHUD();
        renderMissionModal();
      }
    };
    div.appendChild(btn);
    houseGrid.appendChild(div);
  });

  const defGrid = document.getElementById('base-defense-grid');
  if (defGrid) {
    defGrid.innerHTML = '';
    BASE_DEFENSE_CATALOG.forEach((def) => {
      const owned = !!safeHouseDefense.upgrades[def.id];
      const div = document.createElement('div');
      div.className = 's-item' + (owned ? ' owned' : '');
      div.innerHTML = `<div><div class="s-name">${def.title}</div><div class="s-desc">${def.desc}</div></div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 's-buy' + (owned ? ' equip' : '');
      btn.textContent = owned ? 'مُفعّل في القاعدة ✓' : `تثبيت (${def.cost} CP)`;
      btn.disabled = owned || state.cash < def.cost;
      btn.onclick = () => {
        if (!owned && state.cash >= def.cost) {
          state.cash -= def.cost;
          safeHouseDefense.unlockUpgrade(def.id);
          audio.play('mission_complete', { volume: 0.85 });
          showToast(`تم تثبيت: ${def.title}`, '#38bdf8');
          updateHUD();
          renderMissionModal();
        }
      };
      div.appendChild(btn);
      defGrid.appendChild(div);
    });
  }
}

function toggleMissionModal(force) { toggleGtaPause('missions', force); }

// ==================== ENDLESS MODE & TUTI SIEGE ====================
function startEndlessWave(waveNum) {
  state.endlessWave = waveNum;
  state.endlessSpawnLeft = 4 + waveNum * 2;
  state.endlessTimer = 1.5;
  audio.play('wave_horn', { volume: 0.9 });
  gamepad.rumble(260, 0.5, 0.8);
  const modes = ['clear', 'haboob', 'storm', 'apocalypse'];
  weather.setMode(modes[Math.floor((waveNum - 1) / 2) % modes.length], true);
  document.getElementById('chapter-badge').textContent = `موجة المقرن #${waveNum}`;
  document.getElementById('obj-text').textContent = `اصمد واقضِ على وحوش الموجة #${waveNum} — منزلك الآمن مفتوح للراحة والتجهيز`;
  showSub(`الموجة #${waveNum}`, `استعد! وحوش جديدة تندفع في شوارع الخرطوم وتوتي.`, 4600);
  if (waveNum > 1) addCash(waveNum * 75, `نجوت من الموجة #${waveNum - 1}`);
  if (waveNum % 5 === 0) {
    document.getElementById('boss-wrap').style.display = 'block';
    document.getElementById('boss-fill').style.width = '100%';
    monsters.spawn('boss', -2, -65);
  }
}

function updateEndlessMode(dt) {
  if (gameMode !== 'endless') return;
  const alive = monsters.monsters.filter((m) => !m.dead).length;
  if (state.endlessSpawnLeft > 0) {
    state.endlessTimer -= dt;
    if (state.endlessTimer <= 0 && alive < 9) {
      state.endlessTimer = Math.max(1.2, 3.2 - state.endlessWave * 0.15);
      state.endlessSpawnLeft--;
      const spot = physics.resolveHorizontal(-4 + (Math.random() - 0.5) * 20, -35 - Math.random() * 90, 0.6);
      const roll = Math.random();
      monsters.spawn(roll < 0.22 && state.endlessWave >= 2 ? 'impostor' : (roll < 0.55 ? 'mimic' : 'stalker'), spot.x, spot.z);
    }
  } else if (alive === 0) {
    document.getElementById('boss-wrap').style.display = 'none';
    startEndlessWave(state.endlessWave + 1);
  }
}

function updateChargeBarUI() {
  const pct = Math.min(100, Math.floor(state.beaconCharge));
  const pctEl = document.getElementById('charge-pct');
  const fillEl = document.getElementById('charge-fill');
  if (pctEl) pctEl.textContent = `${pct}%`;
  if (fillEl) fillEl.style.width = `${pct}%`;
}

function startTutiSiege(broadcast = true) {
  if (gameMode !== 'story' || state.siegeStarted || state.mission !== 6) return;
  state.siegeStarted = true;
  state.beaconCharge = 0;
  state.waveTimer = 2.0;
  worldRefs.beacon.collected = true;
  worldRefs.beacon.orb.material.color.setHex(0x38bdf8);
  worldRefs.beacon.orbGlow.material.map = textures.glowCyan;
  worldRefs.beacon.orbGlow.material.needsUpdate = true;
  document.getElementById('charge-wrap').style.display = 'block';
  updateChargeBarUI();
  audio.play('siren', { volume: 0.72 });
  gamepad.rumble(250, 0.5, 0.75);
  const isCoop = coop.isOnline && coop.connected;
  showSub('حصار محطة جزيرة توتي', isCoop ? 'المحطة تشحن (0% إلى 100%) — احذر الصدى المقلّد لشكل وصوت شريكك!' : 'المحطة تشحن (0% إلى 100%) — دافع عن البرج لمدة 35 ثانية!', 6500, true);
  if (!coop.connected || coop.isHost) {
    monsters.spawn('stalker', -120, -144);
    monsters.spawn('stalker', -120, -156);
    if (isCoop && !state.impostorSpawned) { state.impostorSpawned = true; monsters.spawn('impostor', -116, -150); }
    else monsters.spawn('mimic', -116, -150);
    if (coop.connected) coop.sendMonstersSnapshot(monsters.serializeSnapshot());
  }
  if (broadcast) coop.sendChapter(6, 0, true);
}

function startSahaSiege(broadcast = true) {
  if (gameMode !== 'story' || state.sahaSiegeStarted || state.mission !== 12) return;
  state.sahaSiegeStarted = true;
  state.beaconCharge = 0;
  state.waveTimer = 2.0;
  worldRefs.sahaBeacon.collected = true;
  worldRefs.sahaBeacon.orb.material.color.setHex(0x38bdf8);
  worldRefs.sahaBeacon.orbGlow.material.map = textures.glowCyan;
  worldRefs.sahaBeacon.orbGlow.material.needsUpdate = true;
  document.getElementById('charge-wrap').style.display = 'block';
  const lbl = document.querySelector('#charge-wrap .charge-lbl');
  if (lbl) lbl.innerHTML = 'شحن منارة إجلاء الساحة الخضراء — <b id="charge-pct">0%</b>';
  updateChargeBarUI();
  audio.play('siren', { volume: 0.78 });
  gamepad.rumble(260, 0.55, 0.8);
  showSub('حصار الساحة الخضراء', 'منارة الإجلاء تشحن (0% إلى 100%) — دافع عن الساحة حتى اكتمال الإجلاء!', 6500, true);
  if (!coop.connected || coop.isHost) {
    monsters.spawn('stalker', -22, 268);
    monsters.spawn('mimic', 22, 268);
    monsters.spawn('impostor', 0, 256);
    if (coop.connected) coop.sendMonstersSnapshot(monsters.serializeSnapshot());
  }
  if (broadcast) coop.sendChapter(12, 0, true);
}

let lastChargeNet = 0;
function updateChapter4Siege(dt, elapsed) {
  const isTuti = (gameMode === 'story' && state.mission === 6 && state.siegeStarted);
  const isSaha = (gameMode === 'story' && state.mission === 12 && state.sahaSiegeStarted);
  if (!isTuti && !isSaha) return;

  const beaconPos = isTuti ? worldRefs.beacon.pos : worldRefs.sahaBeacon.pos;
  const focusPos = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  let distToBeacon = Math.hypot(focusPos.x - beaconPos.x, focusPos.z - beaconPos.z);
  if (coop.connected) {
    for (const fp of coop.getAllFriendPositions()) {
      const df = Math.hypot(fp.pos.x - beaconPos.x, fp.pos.z - beaconPos.z);
      if (df < distToBeacon) distToBeacon = df;
    }
  }
  const chargeRate = distToBeacon < 36 ? (100 / 35) : (100 / 48);

  if (!coop.connected || coop.isHost) {
    state.beaconCharge = Math.min(100, state.beaconCharge + chargeRate * dt);
    updateChargeBarUI();
    if (coop.connected && elapsed - lastChargeNet > 0.35) {
      lastChargeNet = elapsed;
      coop.sendChapter(isTuti ? 6 : 12, state.beaconCharge, true);
    }
    state.waveTimer -= dt;
    if (state.waveTimer <= 0 && monsters.monsters.length < 8) {
      state.waveTimer = 8.5;
      if (isTuti) {
        const sz = -150 + (Math.random() > 0.5 ? 1 : -1) * (8 + Math.random() * 10);
        monsters.spawn(Math.random() < 0.45 ? 'mimic' : 'stalker', -114, sz);
      } else {
        const ang = Math.random() * Math.PI * 2;
        monsters.spawn(Math.random() < 0.5 ? 'mimic' : 'stalker', Math.cos(ang) * 26, 284 + Math.sin(ang) * 26);
      }
    }
    if (state.beaconCharge >= 100) {
      audio.play('mission_complete', { volume: 0.9 });
      if (isTuti) {
        addCash(MAIN_MISSIONS[6].rewardCp, 'اكتمل شحن محطة توتي');
        advanceToMission(7, true);
      } else {
        addCash(MAIN_MISSIONS[12].rewardCp, 'اكتمل إجلاء الساحة الخضراء!');
        advanceToMission(13, true);
      }
    }
  }
}

function startDawnCutscene(broadcast = true) {
  if (phase === 'cutscene' || phase === 'end') return;
  if (vehicles.activeVehicle) exitActiveVehicle();
  if (vehicles.gunnerVehicle) exitTruckBed();
  if (timeShift.active) timeShift.toggle();
  phase = 'cutscene';
  state.cutsceneTimer = 0;
  mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
  shopOpen = false; noteOpen = false; missionModalOpen = false;
  document.exitPointerLock?.();

  weather.setMode('clear', false);
  audio.setHaboobVolume(0);
  if (audio.setRainVolume) audio.setRainVolume(0, false);
  document.body.classList.add('cutscene');
  document.getElementById('boss-wrap').style.display = 'none';
  document.getElementById('charge-wrap').style.display = 'none';
  document.getElementById('crosshair-wrap').style.display = 'none';
  document.getElementById('scope-overlay').style.display = 'none';
  document.getElementById('touch-controls').style.display = 'none';
  document.getElementById('interact-prompt').style.display = 'none';
  closeGtaPause();
  document.getElementById('garage-modal').style.display = 'none';
  document.getElementById('bed-hud').style.display = 'none';
  document.getElementById('race-pill').style.display = 'none';
  const apC = document.getElementById('activity-pill'); if (apC) apC.style.display = 'none';
  const ppC = document.getElementById('pursuit-pill'); if (ppC) ppC.style.display = 'none';
  const epC = document.getElementById('event-pill'); if (epC) epC.style.display = 'none';
  const hpC = document.getElementById('horror-pill'); if (hpC) hpC.style.display = 'none';
  audio.setHorrorStatic?.(0);
  weaponRig.visible = false;
  playerAvatar.root.visible = false;

  audio.play('mission_complete', { volume: 1.0 });
  gamepad.rumble(500, 0.5, 0.8);
  showSub('فجر الخرطوم — 05:30', 'انغلق الصدع فوق برج الفاتح، وعادت مياه النيل للجريان تحت شمس الصباح.', 5600, true);
  if (broadcast) coop.sendVictory();
}

// ==================== CAMERA PERSPECTIVE & VEHICLES ====================
function syncVehicleHudButtons() {
  const v = vehicles.activeVehicle;
  const inCockpit = !!(v && vehicles.cockpitMode);
  document.body.classList.toggle('cockpit-mode', inCockpit);
  const wantNear = inCockpit ? 0.14 : 0.28;
  if (Math.abs(camera.near - wantNear) > 0.01) { camera.near = wantNear; camera.updateProjectionMatrix(); }

  const cBtn = document.getElementById('btn-car-cockpit');
  if (cBtn) {
    cBtn.classList.toggle('cockpit-on', vehicles.cockpitMode);
    cBtn.textContent = vehicles.cockpitMode ? 'منظور خارجي [P]' : 'منظور داخلي [P]';
  }
  const dBtn = document.getElementById('btn-car-doors');
  const cbDoors = document.getElementById('cb-doors');
  const open = !!(v && (v.doorOpenL || v.doorOpenR));
  const hasDoors = !!(v && (v.doorPivotL || v.doorPivotR));
  if (dBtn) {
    dBtn.classList.toggle('doors-on', open);
    dBtn.style.display = hasDoors ? 'inline-block' : 'none';
    dBtn.textContent = open ? 'إغلاق الأبواب [O]' : 'فتح الأبواب [O]';
  }
  if (cbDoors) {
    cbDoors.style.display = hasDoors ? 'inline-block' : 'none';
    cbDoors.textContent = open ? 'إغلاق الباب [O]' : 'فتح الباب [O]';
  }
}

function toggleVehicleDoorsAction() {
  const target = vehicles.activeVehicle || vehicles.findNearest(state.pos, 5.2);
  if (!target) return;
  if (!target.doorPivotL && !target.doorPivotR) {
    showToast('الركشة مفتوحة الجوانب بدون أبواب', '#cbd5e1');
    return;
  }
  const opened = vehicles.toggleDoors(target);
  syncVehicleHudButtons();
  showToast(opened ? `تم فتح أبواب ${target.name}` : `تم إغلاق أبواب ${target.name}`, '#fde047');
}

function toggleCameraPerspective() {
  if (vehicles.activeVehicle) {
    const inside = vehicles.toggleCockpitView();
    state.driveCamOffset = 0;
    syncVehicleHudButtons();
    showToast(inside ? 'منظور القيادة الداخلي (خلف الدركسون)' : 'منظور القيادة الخارجي', '#7dd3fc');
    return;
  }
  state.thirdPerson = !state.thirdPerson;
  audio.playClick();
  const btn = document.getElementById('cam-hud-btn');
  btn.textContent = state.thirdPerson ? 'منظور 3rd' : '1st / 3rd';
  btn.classList.toggle('on-pill', state.thirdPerson);
  showToast(state.thirdPerson ? 'منظور الشخص الثالث' : 'منظور الشخص الأول', '#93c5fd');
}

// ==================== V38 UNIVERSAL PER-VEHICLE GARAGE TUNING WORKSHOP ====================
let garageTargetVehicle = null;

function resolveGarageTargetVehicle() {
  if (vehicles.activeVehicle) return vehicles.activeVehicle;
  const near = vehicles.findNearest(state.pos, 18.0);
  if (near) return near;
  return vehicles.lastDrivenVehicle || vehicles.vehicles[0];
}

function getVehicleKindArabic(kind) {
  if (kind === 'gt') return 'سيارة سباق GT';
  if (kind === 'cruiser') return 'لاندكروزر V8';
  if (kind === 'raksha') return 'ركشة سودانية';
  return 'بوكس هايلوكس 4x4';
}

function renderGarageModal() {
  if (!garageTargetVehicle) garageTargetVehicle = resolveGarageTargetVehicle();
  const v = garageTargetVehicle;
  if (!v) return;

  document.getElementById('gar-cash').textContent = state.cash;
  const t = vehicles.getVehicleTuning(v);
  const kindLbl = getVehicleKindArabic(v.kind);

  const titleEl = document.getElementById('gar-title');
  const subEl = document.getElementById('gar-sub');
  const pTitleEl = document.getElementById('gar-paint-title');
  if (titleEl) titleEl.textContent = `ورشة التعديل — ${v.name}`;
  if (subEl) subEl.textContent = `الفئة: ${kindLbl} • كل التعديلات والألوان تُطبّق على هذه المركبة فقط (لن تتغيّر أي مركبة أخرى في الخرطوم!)`;
  if (pTitleEl) pTitleEl.textContent = `طلاء ${v.name}`;

  document.querySelectorAll('#garage-paints .q-btn').forEach((btn) => {
    const hex = parseInt(btn.dataset.hex, 16);
    btn.classList.toggle('sel', t.colorHex === hex);
  });

  const grid = document.getElementById('garage-upgrades-grid');
  grid.innerHTML = '';
  const items = [
    {
      name: 'ترقية المحرك والتيربو (+25% سرعة)',
      desc: `يزيد السرعة القصوى والتسارع لـ «${v.name}» فقط مع صوت تيربو رياضي.`,
      cost: 220,
      owned: !!t.turbo,
      action: () => {
        if (!t.turbo && state.cash >= 220) {
          state.cash -= 220;
          vehicles.applyTuningToVehicle(v, { turbo: true });
          saveTuning();
          audio.play('mission_complete', { volume: 0.85 });
          showToast(`تم تركيب تيربو المحرك على ${v.name} بنجاح!`, '#86efac');
          updateHUD(); renderGarageModal();
        }
      }
    },
    {
      name: 'صدام فولاذي مصفّح للدهس (+60% ضرر)',
      desc: `يركّب صداماً فولاذياً أمام «${v.name}» فقط، يرفع ضرر الدهس +60% ويقلل الضرر عليك إلى 20%.`,
      cost: 260,
      owned: !!t.armorRam,
      action: () => {
        if (!t.armorRam && state.cash >= 260) {
          state.cash -= 260;
          vehicles.applyTuningToVehicle(v, { armorRam: true });
          saveTuning();
          audio.play('mission_complete', { volume: 0.85 });
          showToast(`تم تركيب الصدام المصفّح على ${v.name}!`, '#86efac');
          updateHUD(); renderGarageModal();
        }
      }
    }
  ];
  items.forEach((it) => {
    const card = document.createElement('div');
    card.className = 's-item' + (it.owned ? ' owned' : '');
    card.innerHTML = `<div><div class="s-name">${it.name}</div><div class="s-desc">${it.desc}</div></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 's-buy' + (it.owned ? ' equip' : '');
    btn.textContent = it.owned ? 'مُثبّت في هذه المركبة' : `تركيب (${it.cost} CP)`;
    btn.disabled = it.owned || state.cash < it.cost;
    btn.onclick = it.action;
    card.appendChild(btn);
    grid.appendChild(card);
  });
}

function toggleGarageModal(force, explicitVehicle = null) {
  if (phase !== 'play' || noteOpen || state.sleeping) return;
  garageModalOpen = (typeof force === 'boolean') ? force : !garageModalOpen;
  document.getElementById('garage-modal').style.display = garageModalOpen ? 'flex' : 'none';
  if (garageModalOpen) {
    garageTargetVehicle = explicitVehicle || resolveGarageTargetVehicle();
    shopOpen = false; missionModalOpen = false; mapModalOpen = false;
    document.getElementById('shop-modal').style.display = 'none';
    document.getElementById('mission-modal').style.display = 'none';
    document.getElementById('map-modal').style.display = 'none';
    mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
    driveTouch.left = driveTouch.right = driveTouch.gas = driveTouch.brake = false;
    document.exitPointerLock?.();
    renderGarageModal();
  } else if (!isTouch && !gamepad.connected) {
    canvas.requestPointerLock?.();
  }
}

document.getElementById('close-garage-modal').onclick = () => toggleGarageModal(false);
document.querySelectorAll('#garage-paints .q-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const v = garageTargetVehicle || resolveGarageTargetVehicle();
    if (!v) return;
    const hex = parseInt(btn.dataset.hex, 16);
    vehicles.applyTuningToVehicle(v, { colorHex: hex });
    if (gtaAction.wantedLevel > 0) gtaAction.clearWanted('تم تغيير طلاء المركبة وتضليل الدوريات (Pay \'n\' Spray)!', 0, null);
    saveTuning();
    audio.playClick();
    showToast(`تم تغيير طلاء ${v.name} إلى: ${btn.textContent}`, '#e5c37e');
    renderGarageModal();
  });
});

// ==================== CO-OP & SOLO PICKUP TRUCK BED GUNNER ====================
function enterTruckBed(v) {
  if (!v || v.kind !== 'hilux') return;
  if (vehicles.activeVehicle) exitActiveVehicle();
  if (vehicles.gunnerVehicle) exitTruckBed();
  vehicles.gunnerVehicle = v;
  state.crouch = false;
  weaponRig.visible = !state.thirdPerson;
  document.getElementById('veh-hud').style.display = 'none';
  document.getElementById('bed-hud').style.display = 'block';
  document.getElementById('crosshair-wrap').style.display = 'block';
  if (isTouch) {
    document.getElementById('drive-touch').style.display = 'none';
    document.getElementById('touch-controls').style.display = 'block';
  }
  carRadio.start();
  audio.playClick();
  showToast('ركبت في صندوق البوكس الخلفي — صوّب وأطلق النار بحرية!', '#86efac');
}

function exitTruckBed() {
  if (!vehicles.gunnerVehicle) return;
  const v = vehicles.gunnerVehicle;
  vehicles.gunnerVehicle = null;
  carRadio.stop();
  document.getElementById('bed-hud').style.display = 'none';
  const sideAng = v.mesh.rotation.y + Math.PI / 2;
  const tx = v.mesh.position.x + Math.sin(sideAng) * (v.radius + 1.15);
  const tz = v.mesh.position.z + Math.cos(sideAng) * (v.radius + 1.15);
  const safe = physics.resolveHorizontal(tx, tz, 0.55);
  state.pos.set(safe.x, 1.72, safe.z);
  showToast('نزلت من صندوق البوكس', '#93c5fd');
}

function switchDriverAndBed() {
  if (vehicles.activeVehicle && vehicles.activeVehicle.kind === 'hilux') {
    const v = vehicles.activeVehicle;
    enterTruckBed(v);
  } else if (vehicles.gunnerVehicle) {
    const v = vehicles.gunnerVehicle;
    if (coop.connected && coop.friendVehId === v.id) {
      showToast('شريكك يقود البوكس حالياً — غطّه بالسلاح من الصندوق!', '#facc15');
      return;
    }
    exitTruckBed();
    enterVehicle(v);
  }
}

function cycleCarRadioWithHand() {
  const st = carRadio.nextStation();
  document.getElementById('veh-radio-lbl').textContent = st.name;
  vehicles.setRadioStationLabel(st.name, true);
  showToast(st.name, '#7dd3fc');
}
document.getElementById('btn-car-cockpit').onclick = () => toggleCameraPerspective();
document.getElementById('btn-car-doors').onclick = () => toggleVehicleDoorsAction();
document.getElementById('btn-car-radio').onclick = cycleCarRadioWithHand;
document.getElementById('btn-car-workshop').onclick = () => toggleGarageModal(true, vehicles.activeVehicle);
document.getElementById('cb-exit-cockpit').onclick = () => toggleCameraPerspective();
document.getElementById('cb-doors').onclick = () => toggleVehicleDoorsAction();
document.getElementById('cb-radio').onclick = cycleCarRadioWithHand;
document.getElementById('cb-horn').onclick = () => vehicles.honk();
document.getElementById('cb-workshop').onclick = () => toggleGarageModal(true, vehicles.activeVehicle);
document.getElementById('btn-to-bed').onclick = switchDriverAndBed;
document.getElementById('btn-bed-to-driver').onclick = switchDriverAndBed;
document.getElementById('btn-bed-exit').onclick = exitTruckBed;

function enterVehicle(v) {
  if (!v || vehicles.activeVehicle) return;
  vehicles.enter(v);
  state.ads = false; mouseAds = false; touchAds = false; touchFiring = false; mouseDown = false;
  state.reloading = false;
  lastScoped = false;
  state.driveCamOffset = 0;
  weaponRig.visible = false;
  playerAvatar.root.visible = false;
  flashlight.intensity = 0;
  document.getElementById('crosshair-wrap').style.display = 'none';
  document.getElementById('scope-overlay').style.display = 'none';
  document.getElementById('veh-hud').style.display = 'block';
  document.getElementById('veh-name').textContent = v.name;
  if (isTouch) {
    document.getElementById('touch-controls').style.display = 'none';
    document.getElementById('drive-touch').style.display = 'block';
  }
  document.getElementById('btn-to-bed').style.display = v.kind === 'hilux' ? 'inline-block' : 'none';
  carRadio.start();
  const stName = carRadio.getStationName();
  document.getElementById('veh-radio-lbl').textContent = stName;
  vehicles.setRadioStationLabel(stName, false);
  syncVehicleHudButtons();
  showToast(`ركبت ${v.name} — [P] منظور داخلي • [O] الأبواب • [J] راديو`, '#e5c37e');
}

function exitActiveVehicle() {
  if (!vehicles.activeVehicle) return;
  driveTouch.left = driveTouch.right = driveTouch.gas = driveTouch.brake = false;
  const v = vehicles.exit(state.pos);
  state.yaw = v.mesh.rotation.y + Math.PI;
  state.pitch = 0;
  weaponRig.visible = !state.thirdPerson;
  document.body.classList.remove('cockpit-mode');
  if (camera.near !== 0.28) { camera.near = 0.28; camera.updateProjectionMatrix(); }
  document.getElementById('veh-hud').style.display = 'none';
  document.getElementById('crosshair-wrap').style.display = 'block';
  carRadio.stop();
  if (isTouch) {
    document.getElementById('drive-touch').style.display = 'none';
    document.getElementById('touch-controls').style.display = 'block';
  }
}

// ==================== UI HELPERS ====================
let lastBridgeWarn = 0;
let _lastLocName = '';
let _lastSafeTag = null;
let _lastDistTxt = '';
function updateWaypointAndLocation() {
  const focusPos = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  const locName = physics.getDistrictName(focusPos.x, focusPos.z);
  if (locName !== _lastLocName) {
    _lastLocName = locName;
    document.getElementById('loc-badge').textContent = locName;
  }
  const nowMs = performance.now();
  if (!physics.mugranUnlocked && focusPos.z < -191 && focusPos.x > -12 && focusPos.x < 12) {
    if (nowMs - lastBridgeWarn > 4200) {
      lastBridgeWarn = nowMs;
      showToast('بوابة ساحة المقرن مغلقة — أكمل المهمة 4 (مفاتيح المسلّة) لفتحها', '#facc15');
    }
  } else if (!physics.bridgeUnlocked && focusPos.x < -8.2 && focusPos.z < -140 && focusPos.z > -160) {
    if (nowMs - lastBridgeWarn > 4200) {
      lastBridgeWarn = nowMs;
      showToast('بوابة كبري توتي مغلقة — أنقذ د. سلمى في المهمة 5 لفتح الكبري', '#facc15');
    }
  } else if (!physics.omdurmanUnlocked && focusPos.x < -154 && focusPos.z < -140 && focusPos.z > -160) {
    if (nowMs - lastBridgeWarn > 4200) {
      lastBridgeWarn = nowMs;
      showToast('بوابة كبري أم درمان مغلقة — أكمل شحن محطة توتي (المهمة 6) أولاً', '#facc15');
    }
  }
  // Mission 7 Arrival Trigger: Crossing Omdurman Bridge into Old Omdurman Plaza!
  if (gameMode === 'story' && state.mission === 7 && focusPos.x < -226) {
    audio.play('mission_complete', { volume: 0.9 });
    addCash(MAIN_MISSIONS[7].rewardCp, 'وصلت إلى أم درمان القديمة!');
    advanceToMission(8, true);
  }
  const inHome = safeHouse.isInsideSafeZone(focusPos.x, focusPos.z);
  if (inHome !== _lastSafeTag) {
    _lastSafeTag = inHome;
    document.getElementById('safezone-tag').style.display = inHome ? 'inline-block' : 'none';
  }

  if (state.customWaypoint && Math.hypot(state.customWaypoint.x - focusPos.x, state.customWaypoint.z - focusPos.z) < 9.5) {
    state.customWaypoint = null;
    refreshGpsRoute(true);
    audio.play('cash', { volume: 0.55 });
    showToast('وصلت إلى وجهتك المحددة على GPS!', '#f0abfc');
  }
  const actWp = activities.getActiveWaypoint();
  const wp = state.customWaypoint || actWp || getActiveObjectivePosition();
  if (wp && worldRefs.waypointBeam) {
    const showBeam = !!state.customWaypoint || !!actWp || (gameMode === 'story' && state.mission <= 14 && !state.siegeStarted && !state.sahaSiegeStarted);
    worldRefs.waypointBeam.visible = showBeam;
    if (showBeam) {
      worldRefs.waypointBeam.position.set(wp.x, 21, wp.z);
      worldRefs.waypointBeam.material.color.setHex(actWp ? 0xf472b6 : (state.customWaypoint ? 0xf59e0b : (state.mission === 4 ? 0x4ade80 : 0x38bdf8)));
    }
    const gpsR = refreshGpsRoute(false);
    const distM = (gpsR && gpsR.distance > 0) ? gpsR.distance : Math.round(Math.hypot(wp.x - focusPos.x, wp.z - focusPos.z));
    const distTxt = state.customWaypoint ? `GPS: ${distM}م` : `الهدف: ${distM}م`;
    if (distTxt !== _lastDistTxt) {
      _lastDistTxt = distTxt;
      document.getElementById('dist-badge').textContent = distTxt;
    }
  }
}

function updatePerkBadgesUI() {
  const el = document.getElementById('perk-pills');
  if (!el) return;
  let htmlStr = '';
  if (perks.hasJabana) htmlStr += '<span class="perk-tag">قهوة جبنة</span>';
  if (perks.hasShai) htmlStr += '<span class="perk-tag shai">شاي مقنّن</span>';
  if (state.goldSkin) htmlStr += '<span class="perk-tag">سكن كوش</span>';
  el.innerHTML = htmlStr;
}

function updateHUD() {
  document.getElementById('cash-val').textContent = state.cash;
  document.getElementById('mis-cash').textContent = state.cash;
  document.getElementById('c-notes').textContent = `${state.notes}/12`;
  document.getElementById('c-kills').textContent = state.kills;
  document.getElementById('c-nades').textContent = state.nades;
  document.getElementById('c-meds').textContent = state.meds;
  document.getElementById('hp-bar').style.width = `${(state.hp / state.maxHp) * 100}%`;
  document.getElementById('arm-bar').style.width = `${(state.armor / state.maxArmor) * 100}%`;
  document.getElementById('ts-bar').style.width = `${timeShift.energy}%`;
  document.getElementById('ammo-txt').textContent = `${currentWpn.mag} / ${currentWpn.reserve}`;
  if (!state.reloading) document.getElementById('wpn-name').textContent = currentWpn.name;
  updatePerkBadgesUI();
}

let toastTimer = null;
function showToast(txt, col = '#e5c37e') {
  const el = document.getElementById('combat-toast');
  el.textContent = txt;
  el.style.color = col;
  el.style.opacity = '1';
  el.style.transform = 'translate(-50%, -8px)';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translate(-50%, 0)'; }, 1150);
}

function flashScreen(rgba) {
  const el = document.getElementById('fx-overlay');
  el.style.background = `radial-gradient(circle, transparent 40%, ${rgba} 100%)`;
  el.style.opacity = '1';
  setTimeout(() => { el.style.opacity = '0'; }, 165);
}

function showHitmarker(crit) {
  const hm = document.getElementById('hitmarker');
  hm.classList.toggle('crit', !!crit);
  hm.classList.add('show');
  setTimeout(() => hm.classList.remove('show'), 110);
}

let subTimer = null;
function showSub(speaker, text, dur = 5200, speakRadio = false) {
  const box = document.getElementById('subtitle-box');
  document.getElementById('sub-sp').textContent = speaker;
  document.getElementById('sub-tx').textContent = text;
  box.style.opacity = '1';
  clearTimeout(subTimer);
  subTimer = setTimeout(() => { box.style.opacity = '0'; }, dur);
  if (speakRadio) {
    audio.play('radio_beep', { volume: 0.45 });
    voice.speakArabicRadio(text);
  }
}

function addCash(amount, reason = '') {
  state.cash += amount;
  updateHUD();
  if (reason) showToast(`${reason}  +${amount} CP`, '#e5c37e');
}

// ==================== WEAPONS & COMBAT ====================
const raycaster = new THREE.Raycaster();

function selectWeapon(id) {
  if (vehicles.activeVehicle || !weapons[id] || !weapons[id].owned) return;
  currentWpn = weapons[id];
  state.reloading = false;
  for (const k of wpnOrder) wpnMeshes[k].visible = (k === id);
  triggerEquip();
  audio.playClick();
  updateHUD();
}

function cycleWeapon() {
  const owned = wpnOrder.filter((k) => weapons[k].owned);
  if (owned.length <= 1) return;
  selectWeapon(owned[(owned.indexOf(currentWpn.id) + 1) % owned.length]);
  showToast(currentWpn.name, '#e5c37e');
}

function startReload() {
  if (vehicles.activeVehicle || state.reloading || currentWpn.mag === currentWpn.magSize || currentWpn.reserve <= 0) return;
  state.reloading = true;
  state.reloadDuration = perks.hasJabana ? 0.62 : 1.22;
  state.reloadTimer = state.reloadDuration;
  state.ads = false;
  audio.play('reload', { volume: 0.85, rate: perks.hasJabana ? 1.45 : 1.0 });
  document.getElementById('wpn-name').textContent = 'جاري التعمير...';
}

function useMedkit() {
  if (state.meds <= 0 || state.hp >= state.maxHp) return;
  state.meds--;
  state.hp = Math.min(state.maxHp, state.hp + (perks.hasShai ? 90 : 55));
  audio.play('cash', { volume: 0.7 });
  flashScreen('rgba(34, 197, 94, 0.45)');
  showToast('تم استخدام حقيبة الإسعاف', '#86efac');
  updateHUD();
}

function triggerJump() {
  if (vehicles.activeVehicle || !state.onGround) return;
  state.velY = psCheats.flags.superJumpRun ? 13.8 : (psCheats.flags.moonGravity ? 9.5 : 6.5);
  state.onGround = false;
  state.crouch = false;
  audio.playFootstep(true, false);
}

function triggerDash() {
  if (vehicles.activeVehicle || state.dashCd > 0) return;
  state.dashCd = perks.hasJabana ? 0.85 : 1.2;
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  dir.y = 0;
  dir.normalize();
  state.dashVel.copy(dir).multiplyScalar(18.5);
  audio.play('dash', { volume: 0.75 });
  gamepad.rumble(70, 0.25, 0.3);
}

function throwGrenade() {
  if (phase !== 'play' || shopOpen || noteOpen || missionModalOpen || state.downed || vehicles.activeVehicle || (!psCheats.flags.infAmmo && state.nades <= 0)) return;
  if (!psCheats.flags.infAmmo) state.nades--;
  updateHUD();
  audio.play('dash', { volume: 0.65 });
  if (!safeHouse.isInsideSafeZone(state.pos.x, state.pos.z)) gtaAction.addHeat(18, 'انفجار قنبلة في شوارع الخرطوم!');

  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const origin = state.pos.clone().addScaledVector(dir, 0.65);

  physics.spawnGrenade(origin, dir, (blastPos) => {
    audio.play('explosion', { volume: 1.0, pitchVar: 0.05 });
    citizens.triggerGunfirePanic(blastPos);
    gamepad.rumble(320, 0.75, 1.0);
    state.shake = 0.11;
    fxLight.color.setHex(0xff5a00);
    fxLight.position.copy(blastPos).add(new THREE.Vector3(0, 1.2, 0));
    fxLight.intensity = 65;
    setTimeout(() => { fxLight.intensity = 0; }, 170);
    physics.spawnBurst(blastPos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xff6b00, 22, 11);

    for (const m of monsters.monsters) {
      if (m.dead) continue;
      const d = m.mesh.position.distanceTo(blastPos);
      if (d < 9.5) {
        const dmgVal = 215 * (1 - d / 11);
        if (coop.connected && !coop.isHost) {
          coop.sendMonsterDamage(m.id, dmgVal, false, 1.4, blastPos.x, blastPos.z);
        } else {
          const res = monsters.damage(m, dmgVal, false, m.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0)), blastPos, 1.4);
          handleMonsterDamageUI(m, res.killed, false, res.enragedNow);
        }
      }
    }
  });
}

function syncBossHealth(boss, dmgDealt) {
  if (!coop.connected) return;
  if (coop.isHost) coop.sendBossHp(Math.max(0, boss.hp), boss.maxHp);
  else coop.sendBossDamage(dmgDealt);
}

function handleMonsterDamageUI(monster, killed, isHead, enragedNow = false, wasRoadkill = false) {
  if (monster.kind === 'warden') {
    document.getElementById('boss-fill').style.width = `${Math.max(0, (monster.hp / monster.maxHp) * 100)}%`;
  }
  if (monster.kind === 'boss') {
    document.getElementById('boss-fill').style.width = `${Math.max(0, (monster.hp / monster.maxHp) * 100)}%`;
    if (enragedNow && !state.bossEnraged) {
      state.bossEnraged = true;
      weather.setMode('apocalypse', true);
      weather.triggerLightning(state.pos);
      audio.play('boss_roar', { volume: 1.0 });
      gamepad.rumble(420, 0.8, 1.0);
      state.shake = 0.1;
      showSub('تحذير المقرن', 'اشتدت عاصفة الصدع وتضاعفت سرعة ملِك الصدع الكوشي!', 5500, true);
      monsters.spawn('mimic', -128, -138);
      monsters.spawn('mimic', -128, -162);
    }
  }
  if (!killed) return;

  state.kills++;
  const bonus = isHead ? 40 : (wasRoadkill ? 30 : 0);
  audio.play('cash', { volume: 0.72 });
  const msg = wasRoadkill ? 'قضاء بالمركبة' : (monster.kind === 'impostor' ? 'تدمير الصدى المقلّد' : (isHead ? 'إصابة رأس قاتلة' : 'تم القضاء على الهدف'));
  addCash(monster.cashReward + bonus, msg);

  activities.addXp(monster.kind === 'boss' ? 400 : (monster.kind === 'warden' ? 180 : 35));
  activities.onMonsterKilled(monster);
  gtaAction.onKill(isHead, addCash, state, timeShift);

  // Side Missions: All 6 Clear-Zone Side Missions shared progress!
  const clearSideMeta = {
    side_clear_souq:    [240, 'تطهير زقاق السوق العربي'],
    side_clear_uni:     [300, 'تأمين حرم جامعة الخرطوم'],
    side_clear_umdom:   [320, 'دورية أم دوم وحي الهدى'],
    side_clear_airport: [420, 'تطهير مدرج مطار الخرطوم'],
    side_clear_bahri:       [440, 'تطهير المنطقة الصناعية — بحري'],
    side_clear_soba:        [400, 'حماية محطة كهرباء سوبا شرق'],
    side_clear_safia:       [460, 'تطهير حدائق كافوري والصافية'],
    side_clear_mohandeseen: [480, 'تأمين برج الإذاعة — حي المهندسين'],
    side_indoor_lab:        [480, 'الدفاع عن مختبر جامعة الخرطوم'],
    side_indoor_workshop:   [520, 'كمين ورشة شارع الستين']
  };
  if (state.activeSide && clearSideMeta[state.activeSide.id]) {
    state.activeSide.kills++;
    updateSideMissionPill();
    broadcastStoryEvent({ type: 'side_progress', sideId: state.activeSide.id, kills: state.activeSide.kills });
    if (state.activeSide.kills >= state.activeSide.goal) {
      const [rw, ttl] = clearSideMeta[state.activeSide.id];
      completeSideMission(rw, ttl);
    }
  }

  // Mini-Boss Defeated (Missions 8, 10, 13) -> Unlock Console/Beacon!
  if (monster.kind === 'warden' && (state.mission === 8 || state.mission === 10 || state.mission === 13)) {
    state.wardenDefeated = true;
    broadcastStoryEvent({ type: 'warden_dead' });
    document.getElementById('boss-wrap').style.display = 'none';
    audio.play('mission_complete', { volume: 0.9 });
    updateMissionHUD();
    if (state.mission === 8) showSub('الشيخ إبراهيم — أم درمان', 'أحسنت! سقط حارس أم درمان — توجه الآن لتفعيل منارة أم درمان القديمة!', 6200, true);
    else if (state.mission === 10) showSub('المهندس سالم — سوبا', 'سقط عملاق سوبا! توجه الآن للوحة التحكم لتشغيل التوربينات الرئيسية!', 6200, true);
    else if (state.mission === 13) showSub('الشيخ إبراهيم — الإستاد', 'سقط عملاق الإستاد! فعّل الرنّان الشمالي في وسط الملعب الآن!', 6200, true);
  }

  if (monster.kind !== 'boss' && Math.random() < 0.5) {
    spawnPickup(Math.random() < 0.72 ? 'ammo' : 'med', new THREE.Vector3(monster.mesh.position.x, 0.42, monster.mesh.position.z));
  }
  if (monster.kind === 'boss' || monster.kind === 'warden') {
    bossOverhaul.clearForBoss(monster);
    if (monster.isArenaBoss) {
      document.getElementById('boss-wrap').style.display = 'none';
      audio.play('mission_complete', { volume: 1.0 });
      addCash(monster.kind === 'boss' ? 650 : 350, monster.kind === 'boss' ? 'انتصار أسطوري على ملِك الصدع!' : 'انتصار على الحارس العملاق!');
      spawnPickup('ammo', new THREE.Vector3(monster.mesh.position.x + 1.5, 0.42, monster.mesh.position.z));
      spawnPickup('med', new THREE.Vector3(monster.mesh.position.x - 1.5, 0.42, monster.mesh.position.z));
      return;
    }
  }
  if (monster.kind === 'boss') {
    document.getElementById('boss-wrap').style.display = 'none';
    if (gameMode === 'story' && state.mission >= 15) startDawnCutscene(true);
    else showToast('تم إسقاط زعيم الموجة (+500 CP)', '#86efac');
  }
}

function detonateRpgBlast(blastPt) {
  audio.play('explosion', { volume: 1.0, pitchVar: 0.06 });
  physics.spawnBurst(blastPt, 0xff5a00, 22, 12.5);
  physics.spawnBurst(blastPt, 0xfef08a, 12, 9.0);
  vfx.spawnSurfaceImpact(blastPt, new THREE.Vector3(0, 1, 0), true);
  fxLight.color.setHex(0xff6b1a);
  fxLight.position.copy(blastPt).add(new THREE.Vector3(0, 1.1, 0));
  fxLight.intensity = 78;
  setTimeout(() => { fxLight.intensity = 0; }, 165);
  state.shake = Math.max(state.shake, 0.11);
  gamepad.rumble(260, 0.85, 1.0);
  if (!safeHouse.isInsideSafeZone(blastPt.x, blastPt.z)) {
    gtaAction.addHeat(24, 'إطلاق قذيفة RPG-7 في شوارع الخرطوم!');
  }

  let anyHit = bossOverhaul.damageCrystalsInRadius(blastPt, 9.5, weapons.rpg.dmg * 0.85,
    (rem) => showToast(rem > 0 ? `تحطمت بلورة صدع! تبقّى ${rem}` : 'تحطّمت جميع البلورات!', '#fde047'),
    () => { state.shake = 0.09; showToast('⚡ انكسر درع الزعيم — ضرر مضاعف 2x الآن!', '#38bdf8'); }
  );
  for (const m of monsters.monsters) {
    if (m.dead) continue;
    const d = m.mesh.position.distanceTo(blastPt);
    if (d < 9.5) {
      anyHit = true;
      const bMod = bossOverhaul.getDamageModifier(m, false);
      const bDmg = weapons.rpg.dmg * state.dmgMult * (1 - d / 11.2) * bMod.mult;
      const hitPt = m.mesh.position.clone().add(new THREE.Vector3(0, 1.25 * m.scale, 0));
      combatOverhaul.spawnDamageNumber(hitPt, bDmg, { isHeavy: true });
      if (coop.connected && !coop.isHost) {
        coop.sendMonsterDamage(m.id, bDmg, false, 2.6, blastPt.x, blastPt.z);
      } else {
        const res = monsters.damage(m, bDmg, false, hitPt, blastPt, 2.6);
        handleMonsterDamageUI(m, res.killed, false, res.enragedNow);
      }
    }
  }
  if (anyHit) showHitmarker(true);
}

function performMeleeStrike() {
  if (phase !== 'play' || shopOpen || noteOpen || missionModalOpen || state.downed || vehicles.activeVehicle || state.meleeCd > 0) return;
  state.reloading = false;
  state.ads = false;
  state.meleeCd = 0.52;
  triggerMelee();
  if (audio.playMeleeSlash) audio.playMeleeSlash();
  else audio.play('dash', { volume: 0.65, rate: 1.65 });
  state.shake = Math.max(state.shake, 0.025);
  gamepad.rumble(85, 0.45, 0.55);

  const fwd = new THREE.Vector3();
  camera.getWorldDirection(fwd);
  fwd.y = 0;
  fwd.normalize();

  let hitCount = 0;
  for (const m of monsters.monsters) {
    if (m.dead) continue;
    const toM = m.mesh.position.clone().sub(state.pos);
    toM.y = 0;
    const dist = toM.length();
    if (dist > 3.35 * Math.max(1, m.scale * 0.7)) continue;
    const dot = fwd.dot(toM.normalize());
    if (dot < 0.25) continue;

    hitCount++;
    const mMod = bossOverhaul.getDamageModifier(m, false);
    const dmg = 95 * state.dmgMult * mMod.mult;
    const hitPt = m.mesh.position.clone().add(new THREE.Vector3(0, 1.2 * m.scale, 0));
    combatOverhaul.spawnDamageNumber(hitPt, dmg, { isMelee: true });
    physics.spawnBurst(hitPt, 0x4ade80, 7, 5.8);
    if (coop.connected && !coop.isHost) {
      coop.sendMonsterDamage(m.id, dmg, false, 2.2, state.pos.x, state.pos.z);
    } else {
      const res = monsters.damage(m, dmg, false, hitPt, state.pos, 2.2);
      if (res.killed) addCash(35, 'إنهاء تكتيكي بالسكين 🔪');
      handleMonsterDamageUI(m, res.killed, false, res.enragedNow);
    }
  }
  if (hitCount > 0) {
    audio.play('headshot', { volume: 0.82, rate: 0.85 });
    showHitmarker(true);
  }
}

function fireWeapon() {
  if (phase !== 'play' || shopOpen || noteOpen || missionModalOpen || state.downed || vehicles.activeVehicle || state.fireCd > 0) return;
  // Tactical Reload Cancel: if player still has bullets in magazine and pulls trigger, cancel reload instantly!
  if (state.reloading) {
    if (currentWpn.mag > 0) { state.reloading = false; updateHUD(); }
    else return;
  }
  if (currentWpn.mag <= 0) { audio.playClick(); startReload(); return; }

  const att = state.attachments || {};
  const isSuppressed = !!(att.suppressor && !currentWpn.isRocket);
  const recoilMult = att.grip ? 0.62 : 1.0;

  if (!psCheats.flags.infAmmo) currentWpn.mag--;
  state.fireCd = currentWpn.rate * (state.goldSkin ? 0.85 : 1.0);
  state.recoil = currentWpn.recoilAmt * recoilMult;
  triggerShotAnim(currentWpn.recoilAmt * recoilMult);
  playerAvatar.triggerRecoil();
  state.shake = 0.017 * currentWpn.recoilAmt * recoilMult;
  playWeaponSfx(currentWpn.id, 0.92, 0.035, isSuppressed);
  if (!isSuppressed) citizens.triggerGunfirePanic(state.pos);
  gamepad.rumble(currentWpn.id === 'akm' ? 65 : 150, 0.35, currentWpn.id === 'akm' ? 0.4 : 0.85);
  updateHUD();

  const ejectPos = new THREE.Vector3(0.32, -0.17, -0.34).applyMatrix4(camera.matrixWorld);
  const rightVec = new THREE.Vector3(1, 0.25, -0.1).applyQuaternion(camera.quaternion);
  physics.spawnShell(ejectPos, rightVec);

  const mFlash = wpnMeshes[currentWpn.id].userData.flash;
  mFlash.visible = !state.thirdPerson;
  const muzzlePos = new THREE.Vector3();
  if (state.thirdPerson) muzzlePos.copy(state.pos).add(new THREE.Vector3(0, -0.15, 0));
  else mFlash.getWorldPosition(muzzlePos);

  fxLight.color.setHex(currentWpn.id === 'sniper' ? 0x38bdf8 : 0xffb84d);
  fxLight.position.copy(muzzlePos);
  fxLight.intensity = 32;
  setTimeout(() => { mFlash.visible = false; fxLight.intensity = 0; }, 48);

  // Volumetric Gunsmoke Puff from Barrel!
  const smokeDir = new THREE.Vector3();
  camera.getWorldDirection(smokeDir);
  vfx.spawnMuzzleSmoke(muzzlePos, smokeDir, currentWpn.id === 'shotgun' ? 3 : 1);

  const ch = document.getElementById('crosshair-wrap');
  ch.classList.add('spread');
  setTimeout(() => ch.classList.remove('spread'), 85);

  // Real 3D Flying RPG-7 Rocket Projectile!
  if (currentWpn.isRocket) {
    const rDir = new THREE.Vector3();
    camera.getWorldDirection(rDir);
    const launchPos = muzzlePos.clone().addScaledVector(rDir, 0.35);
    combatOverhaul.spawnRpgRocket(launchPos, rDir, (blastPt) => detonateRpgBlast(blastPt));
    coop.sendShot('rpg');
    if (currentWpn.mag === 0 && currentWpn.reserve > 0) startReload();
    return;
  }

  let spreadScale = state.ads ? 0.24 : 1.0;
  if (att.laser && !state.ads) spreadScale *= 0.65;
  if (isSuppressed) spreadScale *= 0.85;
  let anyHit = false;
  let anyCrit = false;

  for (let p = 0; p < currentWpn.pellets; p++) {
    const sx = (Math.random() - 0.5) * currentWpn.spread * spreadScale;
    const sy = (Math.random() - 0.5) * currentWpn.spread * spreadScale;
    raycaster.setFromCamera(new THREE.Vector2(sx, sy), camera);

    let crystalHitHandled = false;
    if (bossOverhaul.crystalHitboxes.length > 0) {
      const cHits = raycaster.intersectObjects(bossOverhaul.crystalHitboxes, false);
      if (cHits.length > 0 && cHits[0].distance < 98) {
        const ch = cHits[0];
        const cEntry = ch.object.userData?.crystalEntry;
        if (cEntry && !cEntry.dead) {
          const cDmg = currentWpn.dmg * state.dmgMult * 1.15;
          combatOverhaul.spawnDamageNumber(ch.point, cDmg, { isHeavy: true });
          bossOverhaul.damageCrystal(cEntry, cDmg, ch.point,
            (rem) => showToast(rem > 0 ? `تحطمت بلورة صدع! تبقّى ${rem}` : 'تحطّمت جميع البلورات!', '#fde047'),
            () => { state.shake = 0.09; showToast('⚡ انكسر درع الزعيم — ضرر مضاعف 2x الآن!', '#38bdf8'); }
          );
          physics.spawnTracer(muzzlePos, ch.point, 0x38bdf8);
          anyHit = true;
          anyCrit = true;
          hitHandled = true;
          crystalHitHandled = true;
        }
      }
    }
    if (crystalHitHandled) continue;

    const rawHits = raycaster.intersectObjects(monsters.hitboxes, false);
    // In 3rd-Person, ignore hits behind the player's avatar (between chase camera and player)!
    const minHitDist = (state.thirdPerson && !(state.ads && currentWpn.id === 'sniper')) ? 2.1 : 0.1;
    const hits = rawHits.filter((h) => h.distance >= minHitDist && h.distance < 98);
    let hitHandled = false;

    if (hits.length > 0) {
      const hitList = currentWpn.pierce ? hits.slice(0, 3) : [hits[0]];
      const seen = new Set();
      for (const h of hitList) {
        const m = h.object.userData.monster;
        if (!m || m.dead || seen.has(m)) continue;
        seen.add(m);
        hitHandled = true;
        anyHit = true;
        const isHead = !!h.object.userData.isHead;
        const isWeakpoint = !!h.object.userData.isWeakpoint;
        const bMod = bossOverhaul.getDamageModifier(m, isWeakpoint);
        if (isHead || isWeakpoint || bMod.staggered) anyCrit = true;

        const baseCrit = isHead ? currentWpn.headMult : 1.0;
        const dmg = currentWpn.dmg * state.dmgMult * baseCrit * bMod.mult;
        combatOverhaul.spawnDamageNumber(h.point, dmg, { isHead: isHead || isWeakpoint || bMod.staggered, isHeavy: currentWpn.id === 'sniper' || currentWpn.id === 'deagle' || bMod.staggered });
        const knock = currentWpn.id === 'shotgun' ? 0.85 : (currentWpn.id === 'deagle' ? 0.45 : 0);
        if (coop.connected && !coop.isHost) {
          physics.spawnBurst(h.point, isHead ? 0xff2e2e : 0xffa62b, isHead ? 7 : 4, 5.5);
          coop.sendMonsterDamage(m.id, dmg, isHead, knock, state.pos.x, state.pos.z);
        } else {
          const res = monsters.damage(m, dmg, isHead, h.point, state.pos, knock);
          handleMonsterDamageUI(m, res.killed, isHead, res.enragedNow);
        }
        physics.spawnTracer(muzzlePos, h.point, isHead ? 0xff4444 : (currentWpn.id === 'sniper' ? 0x38bdf8 : 0xffcf6e));
      }
    }

    if (!hitHandled && (isTouch || gamepad.connected) && p === 0) {
      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      let bestDot = 0.976;
      let bestM = null;
      for (const m of monsters.monsters) {
        if (m.dead) continue;
        const mp = m.mesh.position.clone().add(new THREE.Vector3(0, 1.35 * m.scale, 0));
        const toM = mp.clone().sub(camera.position);
        if (toM.length() > 56) continue;
        const dot = camDir.dot(toM.normalize());
        if (dot > bestDot) { bestDot = dot; bestM = m; }
      }
      if (bestM) {
        anyHit = true;
        const pt = bestM.mesh.position.clone().add(new THREE.Vector3(0, 1.35 * bestM.scale, 0));
        const dmg = currentWpn.dmg * state.dmgMult;
        combatOverhaul.spawnDamageNumber(pt, dmg, { isHead: false, isHeavy: currentWpn.id === 'sniper' || currentWpn.id === 'deagle' });
        const knock = currentWpn.id === 'shotgun' ? 0.7 : (currentWpn.id === 'deagle' ? 0.4 : 0);
        if (coop.connected && !coop.isHost) {
          physics.spawnBurst(pt, 0xffa62b, 4, 5.5);
          coop.sendMonsterDamage(bestM.id, dmg, false, knock, state.pos.x, state.pos.z);
        } else {
          const res = monsters.damage(bestM, dmg, false, pt, state.pos, knock);
          if (bestM.kind === 'boss') syncBossHealth(bestM, dmg);
          handleMonsterDamageUI(bestM, res.killed, false, res.enragedNow);
        }
        physics.spawnTracer(muzzlePos, pt, 0xffcf6e);
        hitHandled = true;
      }
    }

    if (!hitHandled && p < 3) {
      let endPt = camera.position.clone().add(raycaster.ray.direction.clone().multiplyScalar(72));
      if (p === 0 && worldRefs.worldHitMeshes && worldRefs.worldHitMeshes.length > 0) {
        const wHits = raycaster.intersectObjects(worldRefs.worldHitMeshes, false);
        if (wHits.length > 0 && wHits[0].distance < 78) {
          endPt = wHits[0].point.clone();
          const nrm = wHits[0].face
            ? wHits[0].face.normal.clone().transformDirection(wHits[0].object.matrixWorld).normalize()
            : new THREE.Vector3(0, 1, 0);
          vfx.spawnSurfaceImpact(endPt, nrm, Math.abs(nrm.y) > 0.7);
          physics.spawnBurst(endPt, 0xd8c8a8, 3, 4.2);
        }
      }
      physics.spawnTracer(muzzlePos, endPt, currentWpn.id === 'sniper' ? 0x38bdf8 : 0xffcf6e);
    }
  }

  if (psCheats.flags.explosiveAmmo) {
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    let blastPt = null;
    const mH = raycaster.intersectObjects(monsters.hitboxes, false).filter((h) => h.distance >= 0.4 && h.distance < 95);
    if (mH.length > 0) blastPt = mH[0].point.clone();
    else if (worldRefs.worldHitMeshes && worldRefs.worldHitMeshes.length > 0) {
      const wH = raycaster.intersectObjects(worldRefs.worldHitMeshes, false);
      if (wH.length > 0 && wH[0].distance < 85) blastPt = wH[0].point.clone();
    }
    if (!blastPt) blastPt = camera.position.clone().add(raycaster.ray.direction.clone().multiplyScalar(32));
    audio.play('explosion', { volume: 0.72, pitchVar: 0.08 });
    physics.spawnBurst(blastPt, 0xff5a00, 14, 9.5);
    fxLight.color.setHex(0xff5a00);
    fxLight.position.copy(blastPt).add(new THREE.Vector3(0, 0.8, 0));
    fxLight.intensity = 52;
    setTimeout(() => { fxLight.intensity = 0; }, 110);
    state.shake = Math.max(state.shake, 0.055);
    for (const m of monsters.monsters) {
      if (m.dead) continue;
      const d = m.mesh.position.distanceTo(blastPt);
      if (d < 6.8) {
        const bDmg = 135 * (1 - d / 8.0);
        if (coop.connected && !coop.isHost) {
          coop.sendMonsterDamage(m.id, bDmg, false, 1.2, blastPt.x, blastPt.z);
        } else {
          const res = monsters.damage(m, bDmg, false, m.mesh.position.clone().add(new THREE.Vector3(0, 1.1, 0)), blastPt, 1.2);
          handleMonsterDamageUI(m, res.killed, false, res.enragedNow);
        }
      }
    }
  }

  if (anyHit) {
    audio.play(anyCrit ? 'headshot' : 'hit', { volume: anyCrit ? 0.9 : 0.65 });
    showHitmarker(anyCrit);
    addCash(5);
  }
  coop.sendShot(currentWpn.id);
  if (currentWpn.mag === 0 && currentWpn.reserve > 0) startReload();
}

// ==================== ARMORY SHOP (CLEAN AAA LABELS) ====================
function renderShop() {
  safeHouseDefense.syncWeaponWall(weapons, state.goldSkin);
  document.getElementById('shop-cash').textContent = state.cash;
  const grid = document.getElementById('shop-grid');
  const catalog = [
    {
      name: 'النسر الفضي .50 (Desert Eagle)', desc: 'مسدس ثقيل مطلي بالكروم بضرر رأس خارق (3.2x) وإطلاق حاد',
      cost: weapons.deagle.cost, owned: weapons.deagle.owned, active: currentWpn.id === 'deagle',
      action: () => {
        if (weapons.deagle.owned) { selectWeapon('deagle'); renderShop(); return; }
        if (state.cash >= weapons.deagle.cost) {
          state.cash -= weapons.deagle.cost; weapons.deagle.owned = true;
          selectWeapon('deagle'); audio.play('cash'); renderShop();
        }
      }
    },
    {
      name: 'رشاش MP5 التكتيكي', desc: 'إطلاق فائق السرعة ومخزن 40 طلقة ممتاز للقتال القريب والسريع',
      cost: weapons.mp5.cost, owned: weapons.mp5.owned, active: currentWpn.id === 'mp5',
      action: () => {
        if (weapons.mp5.owned) { selectWeapon('mp5'); renderShop(); return; }
        if (state.cash >= weapons.mp5.cost) {
          state.cash -= weapons.mp5.cost; weapons.mp5.owned = true;
          selectWeapon('mp5'); audio.play('cash'); renderShop();
        }
      }
    },
    {
      name: 'رشاش PKM الثقيل (75 طلقة)', desc: 'نيران كاسحة تخترق الأهداف بمخزن 75 طلقة للحصار والزعماء',
      cost: weapons.pkm.cost, owned: weapons.pkm.owned, active: currentWpn.id === 'pkm',
      action: () => {
        if (weapons.pkm.owned) { selectWeapon('pkm'); renderShop(); return; }
        if (state.cash >= weapons.pkm.cost) {
          state.cash -= weapons.pkm.cost; weapons.pkm.owned = true;
          selectWeapon('pkm'); audio.play('cash'); renderShop();
        }
      }
    },
    {
      name: 'شوتقن المقرن (M870)', desc: '6 شظايا قريبة المدى بضرر مرتفع ودفع قوي للخصم',
      cost: weapons.shotgun.cost, owned: weapons.shotgun.owned, active: currentWpn.id === 'shotgun',
      action: () => {
        if (weapons.shotgun.owned) { selectWeapon('shotgun'); renderShop(); return; }
        if (state.cash >= weapons.shotgun.cost) {
          state.cash -= weapons.shotgun.cost; weapons.shotgun.owned = true;
          selectWeapon('shotgun'); audio.play('cash'); renderShop();
        }
      }
    },
    {
      name: 'قناصة كوش (منظار 2.5x)', desc: 'اختراق الأهداف مع ضرر رأس مضاعف للزعيم',
      cost: weapons.sniper.cost, owned: weapons.sniper.owned, active: currentWpn.id === 'sniper',
      action: () => {
        if (weapons.sniper.owned) { selectWeapon('sniper'); renderShop(); return; }
        if (state.cash >= weapons.sniper.cost) {
          state.cash -= weapons.sniper.cost; weapons.sniper.owned = true;
          selectWeapon('sniper'); audio.play('cash'); renderShop();
        }
      }
    },
    {
      name: 'قاذف صواريخ RPG-7 💥', desc: 'صواريخ حقيقية تطير بذيل دخان وتفجّر موجات الوحوش والزعماء',
      cost: weapons.rpg.cost, owned: weapons.rpg.owned, active: currentWpn.id === 'rpg',
      action: () => {
        if (weapons.rpg.owned) { selectWeapon('rpg'); renderShop(); return; }
        if (state.cash >= weapons.rpg.cost) {
          state.cash -= weapons.rpg.cost; weapons.rpg.owned = true;
          selectWeapon('rpg'); audio.play('cash'); renderShop();
        }
      }
    },
    {
      name: '🔧 كاتم صوت تكتيكي (3D)', desc: 'يظهر على السلاح • صوت مكتوم، دقة أعلى (-15% تشتت) ولا يثير الذعر',
      cost: 160, owned: !!state.attachments.suppressor, isUpgrade: true,
      action: () => {
        if (!state.attachments.suppressor && state.cash >= 160) {
          state.cash -= 160; state.attachments.suppressor = true;
          syncWeaponAttachments(state.attachments); saveGunsmith(state.attachments);
          audio.play('reload'); showToast('تم تركيب الكاتم التكتيكي على أسلحتك!', '#86efac'); renderShop();
        }
      }
    },
    {
      name: '🔧 ليزر تصويب حيّ (3D)', desc: 'شعاع ليزر أحمر حيّ على الأهداف + تقليص التشتت بدون منظار بنسبة 35%',
      cost: 190, owned: !!state.attachments.laser, isUpgrade: true,
      action: () => {
        if (!state.attachments.laser && state.cash >= 190) {
          state.cash -= 190; state.attachments.laser = true;
          syncWeaponAttachments(state.attachments); saveGunsmith(state.attachments);
          audio.play('radio_beep'); showToast('تم تركيب وحدة الليزر التكتيكي!', '#f87171'); renderShop();
        }
      }
    },
    {
      name: '🔧 مقبض أمامي ثابت (3D)', desc: 'يقلّص الارتداد واهتزاز الكاميرا بنسبة 38% لثبات كامل أثناء الرش',
      cost: 210, owned: !!state.attachments.grip, isUpgrade: true,
      action: () => {
        if (!state.attachments.grip && state.cash >= 210) {
          state.cash -= 210; state.attachments.grip = true;
          syncWeaponAttachments(state.attachments); saveGunsmith(state.attachments);
          audio.play('reload'); showToast('تم تركيب المقبض الأمامي المضاد للارتداد!', '#93c5fd'); renderShop();
        }
      }
    },
    {
      name: '🔧 مخزن ذخيرة موسّع (+50%)', desc: 'يُطيل مخزن كل سلاح بنسبة 50% (AKM 45 • MP5 60 • PKM 112 • RPG 2)',
      cost: 240, owned: !!state.attachments.extMag, isUpgrade: true,
      action: () => {
        if (!state.attachments.extMag && state.cash >= 240) {
          state.cash -= 240; state.attachments.extMag = true;
          syncWeaponAttachments(state.attachments); saveGunsmith(state.attachments);
          for (const k of wpnOrder) weapons[k].mag = weapons[k].magSize;
          audio.play('reload'); showToast('تم تركيب المخازن الموسّعة (+50%)!', '#fde047'); renderShop();
        }
      }
    },
    {
      name: 'طلاء كوش الذهبي', desc: 'طلاء ذهبي منقوش لجميع الأسلحة مع زيادة +15% في سرعة الإطلاق',
      cost: 350, owned: state.goldSkin, isUpgrade: true,
      action: () => {
        if (!state.goldSkin && state.cash >= 350) {
          state.cash -= 350; state.goldSkin = true;
          applyGoldSkin(); playerAvatar.setGoldSkin(true, textures.gunKushGold);
          audio.play('perk_drink'); showToast('تم تجهيز طلاء كوش الذهبي', '#e5c37e'); renderShop();
        }
      }
    },
    {
      name: `تطوير الضرر (المستوى ${state.dmgLevel})`, desc: 'يرفع قوة الطلقات لجميع الأسلحة بنسبة +25%',
      cost: 180 * state.dmgLevel, owned: state.dmgLevel >= 4, isUpgrade: true,
      action: () => {
        const c = 180 * state.dmgLevel;
        if (state.dmgLevel < 4 && state.cash >= c) {
          state.cash -= c; state.dmgLevel++; state.dmgMult += 0.25;
          audio.play('cash'); renderShop();
        }
      }
    },
    {
      name: 'درع تكتيكي (+50)', desc: 'يمتص 65% من أضرار الهجمات قبل الصحة',
      cost: 90, owned: state.armor >= state.maxArmor, isUpgrade: true,
      action: () => {
        if (state.cash >= 90 && state.armor < state.maxArmor) {
          state.cash -= 90; state.armor = Math.min(state.maxArmor, state.armor + 50);
          audio.play('cash'); renderShop();
        }
      }
    },
    {
      name: 'حزمة إمدادات كاملة', desc: 'تعبئة احتياطي الذخيرة + 2 قنبلة شظايا + حقيبة إسعاف',
      cost: 120, owned: false,
      action: () => {
        if (state.cash >= 120) {
          state.cash -= 120;
          weapons.akm.reserve += 90; weapons.deagle.reserve += 28; weapons.mp5.reserve += 120; weapons.shotgun.reserve += 24; weapons.pkm.reserve += 150; weapons.sniper.reserve += 15; weapons.rpg.reserve += 4;
          state.nades += 2; state.meds += 1;
          audio.play('reload'); renderShop();
        }
      }
    }
  ];

  grid.innerHTML = '';
  shopCatalogActions = [];
  catalog.forEach((it, idx) => {
    const card = document.createElement('div');
    card.className = 's-item' + (it.owned ? ' owned' : '') + (gamepad.connected && idx === shopFocusIdx ? ' pad-focus' : '');
    const done = it.owned && it.isUpgrade;
    const label = it.active ? 'مُجهّز حالياً' : (it.owned ? (done ? 'مكتمل' : 'تجهيز السلاح') : `شراء (${it.cost} CP)`);
    const disabled = it.active || done || (!it.owned && state.cash < it.cost);
    card.innerHTML = `<div><div class="s-name">${it.name}</div><div class="s-desc">${it.desc}</div></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 's-buy' + (it.owned ? ' equip' : '');
    btn.textContent = label;
    btn.disabled = disabled;
    const runBuy = () => { if (!disabled) { it.action(); updateHUD(); } };
    btn.addEventListener('click', runBuy);
    shopCatalogActions.push(runBuy);
    card.appendChild(btn);
    grid.appendChild(card);
  });
}

function toggleShop(force) { toggleGtaPause('shop', force); }

function closeLoreNote() {
  noteOpen = false;
  document.getElementById('note-modal').style.display = 'none';
  if (!isTouch && !gamepad.connected) canvas.requestPointerLock?.();
}
document.getElementById('close-note-btn').onclick = closeLoreNote;

// ==================== UNIFIED CONTEXT INTERACTION (SAFE HOUSE, NPCs, PICKUPS, PERKS, VEHICLES) ====================
let activeAction = null;
let lastPromptText = '';

function checkInteractables() {
  if (vehicles.activeVehicle) {
    activeAction = null;
    if (lastPromptText !== '') {
      lastPromptText = '';
      document.getElementById('interact-prompt').style.display = 'none';
      document.getElementById('t-interact').style.display = 'none';
    }
    return;
  }

  activeAction = null;

  // 1. Check Pickups & Auto-collect Supplies
  let bestPickup = null;
  let bestDist = 4.2;
  for (let i = 0; i < pickups.length; i++) {
    const p = pickups[i];
    if (p.collected || (p.mesh && !p.mesh.visible)) continue;
    if (p.type === 'beacon' && (gameMode === 'endless' || state.mission !== 6)) continue;
    if (p.type === 'omd_beacon' && (gameMode === 'endless' || state.mission !== 8)) continue;
    if (p.type === 'airport_radar' && (gameMode === 'endless' || state.mission !== 9)) continue;
    if (p.type === 'soba_console' && (gameMode === 'endless' || state.mission !== 10)) continue;
    if (p.type === 'bahri_core' && (gameMode === 'endless' || state.mission !== 11)) continue;
    if (p.type === 'saha_beacon' && (gameMode === 'endless' || state.mission !== 12)) continue;
    if (p.type === 'stadium_beacon' && (gameMode === 'endless' || state.mission !== 13)) continue;
    if (p.type === 'mugran_terminal' && (gameMode === 'endless' || state.mission !== 14)) continue;
    const d = Math.hypot(state.pos.x - p.pos.x, state.pos.z - p.pos.z);
    if ((p.type === 'ammo' || p.type === 'med') && d < 2.2) {
      collectPickup(p);
      continue;
    }
    if (d < bestDist) { bestDist = d; bestPickup = p; }
  }

  if (bestPickup) {
    activeAction = { kind: 'pickup', ref: bestPickup, label: bestPickup.label };
  } else {
    // 2. Check Safe House Interactive Stations (Beds, Gate, Generator, Mission Desk, Wardrobe)
    const houseAct = safeHouse.findNearbyAction(state.pos);
    if (houseAct) {
      let lbl = houseAct.label;
      if (houseAct.type === 'house_gate') lbl = safeHouse.gateOpen ? 'إغلاق بوابة الحوش الحديدية' : 'فتح بوابة الحوش الحديدية';
      else if (houseAct.type === 'house_gen') lbl = safeHouse.generatorFueled ? 'مولّد المنزل يعمل بكفاءة' : `تزويد المولّد بالوقود (${state.fuelCans}/2 جالون)`;
      activeAction = { kind: 'house', ref: houseAct, label: lbl };
    }
    // 2b. Check Living Safe House Survivors (Uncle Mahgoub, Eng. Salem, Dr. Salma)
    if (!activeAction) {
      const campAct = storyDrama.findNearbyCampResident(state.pos);
      if (campAct) activeAction = { kind: 'camp_resident', ref: campAct.resident, label: campAct.label };
    }
    // 3. Check Street NPCs & Rescue Target Salem
    if (!activeAction) {
      const npcAct = citizens.findNearbyInteractable(state.pos, 4.0);
      if (npcAct) activeAction = { kind: 'npc', ref: npcAct, label: npcAct.label };
    }
    // 4. Check Walk-In Open Interiors Service Counters (Supermarket, Pharmacy, Workshop, Lab, Cafe!)
    if (!activeAction) {
      const intAct = interiors.findNearbyAction(state.pos);
      if (intAct) activeAction = { kind: 'interior', ref: intAct, label: intAct.label };
    }
    // 4b. Check Open-World Activities (Airdrop Crate & Race Start Arches!)
    if (!activeAction) {
      const actHit = activities.findNearbyAction(state.pos);
      if (actHit) activeAction = { kind: 'activity', ref: actHit, label: actHit.label };
    }
    // 5. Check Sudanese Perk Kiosks
    if (!activeAction) {
      const perkAct = perks.findNearby(state.pos, 4.2);
      if (perkAct) activeAction = { kind: 'perk', ref: perkAct, label: perkAct.label };
    }
    // 5. Check Drivable Vehicles (Hilux / Raksha)
    if (!activeAction) {
      const veh = vehicles.findNearest(state.pos, 4.6);
      if (veh) {
        const p2DrivingIt = splitScreen && player2.activeVehicle === veh;
        const peerDriver = coop.connected ? coop.getDriverForVehicle(veh.id) : null;
        const friendDrivingIt = (p2DrivingIt || !!peerDriver) && veh.kind === 'hilux';
        const driverName = peerDriver ? peerDriver.stats.name : (p2DrivingIt ? 'اللاعب 2' : coop.friendStats.name);
        activeAction = {
          kind: friendDrivingIt ? 'vehicle_bed' : 'vehicle',
          ref: veh,
          label: friendDrivingIt ? `الركوب في صندوق البوكس مع ${driverName} (قناص خلفي)` : `قيادة ${veh.name}`
        };
      }
    }
  }

  const keyHint = isTouch ? '' : (gamepad.connected ? '[△] ' : '[E] ');
  const txt = activeAction ? `${keyHint}${activeAction.label}` : '';
  if (txt !== lastPromptText) {
    lastPromptText = txt;
    const pr = document.getElementById('interact-prompt');
    const ti = document.getElementById('t-interact');
    if (txt) { pr.textContent = txt; pr.style.display = 'block'; ti.style.display = 'flex'; }
    else { pr.style.display = 'none'; ti.style.display = 'none'; }
  }
}

function handleContextInteract() {
  if (vehicles.activeVehicle) { exitActiveVehicle(); return; }
  if (vehicles.gunnerVehicle) { exitTruckBed(); return; }
  if (!activeAction) return;

  if (activeAction.kind === 'pickup') {
    collectPickup(activeAction.ref);
  } else if (activeAction.kind === 'interior') {
    const it = activeAction.ref;
    if (it.kind === 'workshop') {
      state.hp = state.maxHp;
      audio.play('perk_drink', { volume: 0.8 });
      toggleGarageModal(true);
      showToast('مرحباً بك في ورشة شارع الستين — تم فحص وتجهيز مركباتك!', '#f59e0b');
    } else if (it.kind === 'supermarket') {
      if (state.cash < 110) { showToast('تحتاج 110 CP لشراء مؤن السوبرماركت', '#fca5a5'); return; }
      state.cash -= 110;
      state.hp = state.maxHp;
      state.armor = Math.min(state.maxArmor, state.armor + 50);
      state.meds += 2;
      audio.play('cash', { volume: 0.9 });
      showToast('تم شراء مؤن سوبرماركت البركة (صحة 100% + 2 إسعاف + درع)!', '#4ade80');
      activities.addXp(45);
      updateHUD();
    } else if (it.kind === 'pharmacy') {
      if (state.cash < 100) { showToast('تحتاج 100 CP للعلاج الطبي الكامل', '#fca5a5'); return; }
      state.cash -= 100;
      state.hp = state.maxHp;
      state.meds += 3;
      audio.play('perk_drink', { volume: 0.9 });
      showToast('تم العلاج الكامل في صيدلية الفيحاء (+3 حقائب إسعاف)!', '#86efac');
      activities.addXp(45);
      updateHUD();
    } else if (it.kind === 'lab') {
      if (state.cash < 100) { showToast('تحتاج 100 CP لشحن شق الزمن والذخيرة', '#fca5a5'); return; }
      state.cash -= 100;
      timeShift.energy = 100;
      weapons.akm.reserve += 60; weapons.mp5.reserve += 80; weapons.shotgun.reserve += 16; weapons.pkm.reserve += 75; weapons.sniper.reserve += 10;
      audio.play('reload', { volume: 0.9 });
      showToast('تم شحن طاقة شق الزمن 100% وتعبئة الذخيرة في مختبر الجامعة!', '#38bdf8');
      activities.addXp(55);
      updateHUD();
    } else if (it.kind === 'cafe') {
      if (state.cash < 90) { showToast('تحتاج 90 CP لجلسة القهوة والشاي', '#fca5a5'); return; }
      state.cash -= 90;
      state.hp = state.maxHp;
      state.armor = state.maxArmor;
      timeShift.energy = 100;
      audio.play('perk_drink', { volume: 0.95 });
      showSub('كافيه ومقهى النيل — بري', 'صحة وعافية! كوب جبنة سودانية وشاي مقنّن جدد طاقتك ودرعك بالكامل!', 4500);
      activities.addXp(65);
      updateHUD();
    }
  } else if (activeAction.kind === 'activity') {
    const a = activeAction.ref;
    if (a.type === 'act_airdrop') activities.collectAirdrop(true);
    else if (a.type === 'act_race') activities.startRace(a.raceId);
  } else if (activeAction.kind === 'house') {
    const h = activeAction.ref;
    if (h.type === 'house_gate') {
      const isOpen = safeHouse.toggleGate();
      if (!isOpen) {
        const res = physics.resolveHorizontal(state.pos.x, state.pos.z, 0.52);
        state.pos.x = res.x; state.pos.z = res.z;
      }
      coop.sendGate(isOpen);
      showToast(isOpen ? 'تم فتح بوابة الحوش' : 'تم تأمين وإغلاق بوابة الحوش', '#e5c37e');
    } else if (h.type === 'house_bed') {
      beginSleepAttempt();
    } else if (h.type === 'house_desk') {
      toggleMissionModal(true);
    } else if (h.type === 'house_armory') {
      safeHouse.outfitIndex = (safeHouse.outfitIndex + 1) % 3;
      const outfitName = playerAvatar.setOutfit(safeHouse.outfitIndex);
      if (safeHouse.houseLevel >= 3) {
        weapons.akm.reserve = Math.max(weapons.akm.reserve, 150);
        weapons.mp5.reserve = Math.max(weapons.mp5.reserve, 200);
        weapons.shotgun.reserve = Math.max(weapons.shotgun.reserve, 36);
        weapons.pkm.reserve = Math.max(weapons.pkm.reserve, 225);
        weapons.sniper.reserve = Math.max(weapons.sniper.reserve, 25);
        audio.play('reload', { volume: 0.75 });
        showToast(`تم تغيير الزي إلى «${outfitName}» وتعبئة الذخيرة مجاناً`, '#86efac');
      } else {
        audio.playClick();
        showToast(`تم تغيير الزي إلى «${outfitName}» (اضغط P للشخص الثالث)`, '#93c5fd');
      }
      updateHUD();
    } else if (h.type === 'house_garage') {
      toggleGarageModal(true);
    } else if (h.type === 'house_supply') {
      if (!safeHouseDefense.upgrades.solarGrid) {
        showToast('قم بتركيب «ألواح الطاقة الشمسية ومحطة الإمداد» من قائمة المنزل أولاً!', '#fde047');
      } else {
        weapons.akm.reserve = Math.max(weapons.akm.reserve, 180);
        weapons.deagle.reserve = Math.max(weapons.deagle.reserve, 56);
        weapons.mp5.reserve = Math.max(weapons.mp5.reserve, 240);
        weapons.shotgun.reserve = Math.max(weapons.shotgun.reserve, 48);
        weapons.pkm.reserve = Math.max(weapons.pkm.reserve, 300);
        weapons.sniper.reserve = Math.max(weapons.sniper.reserve, 30);
        weapons.rpg.reserve = Math.max(weapons.rpg.reserve, 8);
        state.armor = Math.min(state.maxArmor, state.armor + 45);
        state.hp = Math.min(state.maxHp, state.hp + 40);
        audio.play('reload', { volume: 0.85 });
        showToast('تمت تعبئة كل الذخيرة +45 درع من محطة إمداد المنزل! ☀️', '#4ade80');
        updateHUD();
      }
    } else if (h.type === 'house_gen') {
      if (safeHouse.generatorFueled) {
        showToast('المولّد يعمل بالفعل ويضيء الحوش', '#86efac');
      } else if (state.fuelCans >= 2) {
        safeHouse.setGeneratorFueled(true);
        audio.play('mission_complete', { volume: 0.95 });
        addCash(MAIN_MISSIONS[1].rewardCp, 'تم تشغيل مولّد المنزل الآمن');
        broadcastStoryEvent({ type: 'gen_fueled', by: getPlayerName() });
        if (gameMode === 'story' && state.mission === 1) advanceToMission(2, true);
      } else {
        audio.playClick();
        showToast(`تحتاج إلى جالوني وقود من السوق العربي (معك ${state.fuelCans}/2)`, '#facc15');
      }
    }
  } else if (activeAction.kind === 'camp_resident') {
    storyDrama.interactWithResident(activeAction.ref, weather.isNight(), weather.mode);
  } else if (activeAction.kind === 'npc') {
    const act = activeAction.ref;
    if (act.type === 'npc_rescue') {
      act.ref.following = true;
      act.ref.remoteEscort = false;
      broadcastStoryEvent({ type: 'salem_follow', by: getPlayerName() });
      audio.play('radio_beep', { volume: 0.65 });
      updateMissionHUD();
      showSub('المهندس سالم', 'شكراً لوصولك! سأتبعك الآن — أركبني في البوكس أو تحرك أمامي نحو منزلك الآمن في شارع النيل!', 5800, true);
    } else if (act.type === 'npc_salma') {
      act.ref.following = true;
      act.ref.remoteEscort = false;
      broadcastStoryEvent({ type: 'salma_follow', by: getPlayerName() });
      audio.play('radio_beep', { volume: 0.65 });
      updateMissionHUD();
      showSub('د. سلمى', 'أخيراً وصلت! سأتبعك الآن — انطلق بنا نحو منزلك الآمن بحي النصر (مربع 26)!', 5800, true);
    } else if (act.type === 'npc_talk') {
      const c = act.ref;
      if (c.id === 'tariq' && state.activeSide && state.activeSide.id === 'side_med_delivery' && state.activeSide.hasCrate) {
        completeSideMission(260, 'توصيل الأدوية للدكتور طارق');
        showSub('د. طارق', 'وصلت في الوقت المناسب! هذه مكافأتك بالكاش بوينت.', 4500);
      } else if (c.id === 'tariq' && !state.activeSide) {
        startSideMission('side_med_delivery');
      } else if (c.id === 'ibrahim' && state.activeSide && state.activeSide.id === 'side_omd_supply' && state.activeSide.hasCrate) {
        completeSideMission(400, 'إمدادات أم درمان العاجلة');
        showSub('الشيخ إبراهيم', 'بارك الله فيك! وصلت الإمدادات لأهالي أم درمان في وقتها.', 4800, true);
      } else if (c.id === 'nawal' && state.activeSide && state.activeSide.id === 'side_east_hosp' && state.activeSide.hasCrate) {
        completeSideMission(280, 'إمدادات مستشفى شرق النيل');
        showSub('د. نوال', 'شكراً لوصولك السريع! هذه الإمدادات ستنقذ الكثيرين في شرق النيل.', 4800, true);
      } else if (c.id === 'nawal' && !state.activeSide) {
        startSideMission('side_east_hosp');
      } else {
        showSub(c.name, c.dialogue, 5200);
      }
    }
  } else if (activeAction.kind === 'perk') {
    const pk = activeAction.ref;
    if (state.cash < pk.cost) { showToast(`تحتاج ${pk.cost} CP لشراء هذه التقوية`, '#fca5a5'); return; }
    state.cash -= pk.cost;
    audio.play('perk_drink', { volume: 0.95 });
    gamepad.rumble(140, 0.3, 0.5);
    if (pk.perkId === 'jabana') {
      perks.hasJabana = true;
      showSub('قهوة جبنة سودانية', 'زادت سرعتك +25% وسرعة التعمير +50% طوال الجلسة.', 4500);
    } else {
      perks.hasShai = true;
      state.maxHp = 200;
      state.hp = 200;
      showSub('شاي مقنّن بالنعناع', 'تضاعفت صحتك القصوى إلى 200 مع تجدد ذاتي مستمر.', 4500);
    }
    updateHUD();
  } else if (activeAction.kind === 'vehicle_bed') {
    enterTruckBed(activeAction.ref);
  } else if (activeAction.kind === 'vehicle') {
    enterVehicle(activeAction.ref);
  }
}

function collectPickup(p) {
  if (p.type === 'ammo') {
    p.collected = true; p.mesh.visible = false;
    weapons.akm.reserve += 36; weapons.mp5.reserve += 48; weapons.shotgun.reserve += 8; weapons.pkm.reserve += 50; weapons.sniper.reserve += 6;
    audio.play('reload', { volume: 0.7 });
    showToast('ذخيرة إضافية لجميع الأسلحة', '#e5c37e');
    updateHUD();
  } else if (p.type === 'med') {
    p.collected = true; p.mesh.visible = false;
    state.meds++;
    audio.play('cash', { volume: 0.7 });
    showToast('حقيبة إسعاف جديدة', '#86efac');
    updateHUD();
  } else if (p.type === 'fuel') {
    p.collected = true; p.mesh.visible = false;
    state.fuelCans++;
    coop.sendFuel(p.idx, getPlayerName());
    audio.play('cash', { volume: 0.85 });
    addCash(75, `جالون وقود (${state.fuelCans}/2)`);
    updateMissionHUD();
    if (state.fuelCans >= 2) {
      showSub('الراديو المحلي', 'جمعت جالوني الوقود! عُد الآن إلى حوش منزلك الآمن وشغّل المولّد قبل الغروب.', 5500, true);
    }
  } else if (p.type === 'med_crate') {
    p.collected = true; p.mesh.visible = false;
    if (state.activeSide && state.activeSide.id === 'side_med_delivery') {
      state.activeSide.hasCrate = true;
      broadcastStoryEvent({ type: 'side_crate', sideId: 'side_med_delivery', by: getPlayerName() });
      audio.play('cash', { volume: 0.75 });
      showToast('التقطت صندوق الأدوية — أسرع للدكتور طارق عند الصيدلية!', '#86efac');
      updateSideMissionPill();
    }
  } else if (p.type === 'uni_decoder') {
    p.collected = true; p.mesh.visible = false;
    audio.play('mission_complete', { volume: 0.95 });
    addCash(MAIN_MISSIONS[2].rewardCp, 'تم استرجاع جهاز فك تشفير الصدع');
    broadcastStoryEvent({ type: 'uni_decoder', by: getPlayerName() });
    if (gameMode === 'story' && state.mission === 2) advanceToMission(3, true);
  } else if (p.type === 'east_hosp_crate') {
    p.collected = true; p.mesh.visible = false;
    if (state.activeSide && state.activeSide.id === 'side_east_hosp') {
      state.activeSide.hasCrate = true;
      broadcastStoryEvent({ type: 'side_crate', sideId: 'side_east_hosp', by: getPlayerName() });
      audio.play('cash', { volume: 0.75 });
      showToast('التقطت صندوق الإمدادات — أسرع إلى د. نوال في مستشفى شرق النيل!', '#86efac');
      updateSideMissionPill();
    }
  } else if (p.type === 'omd_supply') {
    p.collected = true; p.mesh.visible = false;
    if (state.activeSide && state.activeSide.id === 'side_omd_supply') {
      state.activeSide.hasCrate = true;
      broadcastStoryEvent({ type: 'side_crate', sideId: 'side_omd_supply', by: getPlayerName() });
      audio.play('cash', { volume: 0.75 });
      showToast('التقطت حقيبة الإمدادات — انطلق إلى الشيخ إبراهيم بأم درمان!', '#e5c37e');
      updateSideMissionPill();
    }
  } else if (p.type === 'intel') {
    p.collected = true; p.mesh.visible = false;
    audio.play('mission_complete', { volume: 0.95 });
    addCash(MAIN_MISSIONS[4].rewardCp, 'تم استرجاع ملفات كوش ومفاتيح البوابات');
    broadcastStoryEvent({ type: 'intel', by: getPlayerName() });
    if (gameMode === 'story' && state.mission === 4) advanceToMission(5, true);
  } else if (p.type === 'note') {
    p.collected = true; p.mesh.visible = false;
    state.notes++;
    addCash(75, 'تسجيل صوتي');
    const lore = STORY_CASSETTES[p.idx];
    if (lore) {
      document.getElementById('note-tag').textContent = lore.tag;
      document.getElementById('note-title').textContent = lore.title;
      document.getElementById('note-body').textContent = lore.body;
      document.getElementById('note-modal').style.display = 'flex';
      noteOpen = true;
      mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
      document.exitPointerLock?.();
    }
  } else if (p.type === 'beacon') {
    if (gameMode === 'story' && state.mission === 6 && !state.siegeStarted) {
      startTutiSiege(true);
    }
  } else if (p.type === 'omd_beacon') {
    if (gameMode === 'story' && state.mission === 8) {
      if (!state.wardenDefeated && monsters.getWarden()) {
        showToast('اقضِ على حارس أم درمان المقلّد أولاً لتفعيل المنارة!', '#facc15');
      } else {
        p.collected = true;
        worldRefs.omdSkyBeam.visible = true;
        audio.play('mission_complete', { volume: 1.0 });
        addCash(MAIN_MISSIONS[8].rewardCp, 'أضاءت منارة أم درمان القديمة!');
        broadcastStoryEvent({ type: 'omd_beacon', by: getPlayerName() });
        advanceToMission(9, true);
      }
    }
  } else if (p.type === 'airport_blackbox') {
    p.collected = true; p.mesh.visible = false;
    if (state.activeSide && state.activeSide.id === 'side_airport_blackbox') {
      state.activeSide.hasCrate = true;
      broadcastStoryEvent({ type: 'side_crate', sideId: 'side_airport_blackbox', by: getPlayerName() });
      audio.play('cash', { volume: 0.78 });
      showToast('التقطت الصندوق الأسود — أسرع إلى ساحة جامعة الخرطوم!', '#38bdf8');
      updateSideMissionPill();
    }
  } else if (p.type === 'riyadh_relief') {
    p.collected = true; p.mesh.visible = false;
    if (state.activeSide && state.activeSide.id === 'side_riyadh_saha') {
      state.activeSide.hasCrate = true;
      broadcastStoryEvent({ type: 'side_crate', sideId: 'side_riyadh_saha', by: getPlayerName() });
      audio.play('cash', { volume: 0.78 });
      showToast('التقطت طرد الإغاثة — أسرع إلى منصة الساحة الخضراء!', '#86efac');
      updateSideMissionPill();
    }
  } else if (p.type === 'shambat_fuel') {
    p.collected = true; p.mesh.visible = false;
    if (state.activeSide && state.activeSide.id === 'side_shambat_express') {
      state.activeSide.hasCrate = true;
      broadcastStoryEvent({ type: 'side_crate', sideId: 'side_shambat_express', by: getPlayerName() });
      audio.play('cash', { volume: 0.78 });
      showToast('التقطت شحنة الوقود — اعبر كبري شمبات إلى إستاد أم درمان!', '#facc15');
      updateSideMissionPill();
    }
  } else if (p.type === 'sitteen_supply') {
    p.collected = true; p.mesh.visible = false;
    if (state.activeSide && state.activeSide.id === 'side_sitteen_express') {
      state.activeSide.hasCrate = true;
      broadcastStoryEvent({ type: 'side_crate', sideId: 'side_sitteen_express', by: getPlayerName() });
      audio.play('cash', { volume: 0.78 });
      showToast('التقطت صندوق التموين — أسرع إلى مسجد المعمورة!', '#38bdf8');
      updateSideMissionPill();
    }
  } else if (p.type === 'pharmacy_vaccine') {
    p.collected = true; p.mesh.visible = false;
    if (state.activeSide && state.activeSide.id === 'side_indoor_pharmacy') {
      state.activeSide.hasCrate = true;
      broadcastStoryEvent({ type: 'side_crate', sideId: 'side_indoor_pharmacy', by: getPlayerName() });
      audio.play('cash', { volume: 0.8 });
      showToast('التقطت صندوق اللقاحات من الصيدلية — أسرع لمستشفى شرق النيل!', '#4ade80');
      updateSideMissionPill();
    }
  } else if (p.type === 'airport_radar') {
    if (gameMode === 'story' && state.mission === 9) {
      p.collected = true;
      audio.play('mission_complete', { volume: 1.0 });
      addCash(MAIN_MISSIONS[9].rewardCp, 'تم تفعيل رادار مطار الخرطوم الدولي!');
      broadcastStoryEvent({ type: 'airport_radar', by: getPlayerName() });
      advanceToMission(10, true);
    }
  } else if (p.type === 'soba_console') {
    if (gameMode === 'story' && state.mission === 10) {
      if (!state.wardenDefeated && monsters.getWarden()) {
        showToast('اقضِ على عملاق سوبا أولاً لتشغيل التوربينات!', '#facc15');
      } else {
        p.collected = true;
        audio.play('mission_complete', { volume: 1.0 });
        addCash(MAIN_MISSIONS[10].rewardCp, 'تعمل محطة كهرباء سوبا شرق بكامل طاقتها!');
        broadcastStoryEvent({ type: 'soba_console', by: getPlayerName() });
        advanceToMission(11, true);
      }
    }
  } else if (p.type === 'bahri_core') {
    if (gameMode === 'story' && state.mission === 11) {
      p.collected = true;
      audio.play('mission_complete', { volume: 1.0 });
      addCash(MAIN_MISSIONS[11].rewardCp, 'استرجعت نواة الاستقرار من الخرطوم بحري!');
      broadcastStoryEvent({ type: 'bahri_core', by: getPlayerName() });
      advanceToMission(12, true);
    }
  } else if (p.type === 'saha_beacon') {
    if (gameMode === 'story' && state.mission === 12 && !state.sahaSiegeStarted) {
      startSahaSiege(true);
    }
  } else if (p.type === 'stadium_beacon') {
    if (gameMode === 'story' && state.mission === 13) {
      if (!state.wardenDefeated && monsters.getWarden()) {
        showToast('اقضِ على عملاق الإستاد أولاً لتفعيل الرنّان الشمالي!', '#facc15');
      } else {
        p.collected = true;
        worldRefs.stadiumSkyBeam.visible = true;
        audio.play('mission_complete', { volume: 1.0 });
        addCash(MAIN_MISSIONS[13].rewardCp, 'انطلق الشعاع الشمالي من إستاد أم درمان!');
        broadcastStoryEvent({ type: 'stadium_beacon', by: getPlayerName() });
        advanceToMission(14, true);
      }
    }
  } else if (p.type === 'mugran_terminal') {
    if (gameMode === 'story' && state.mission === 14) {
      p.collected = true;
      audio.play('mission_complete', { volume: 1.0 });
      addCash(MAIN_MISSIONS[14].rewardCp, 'انطلقت نبضة المقرن النهائية!');
      broadcastStoryEvent({ type: 'mugran_terminal', by: getPlayerName() });
      advanceToMission(15, true);
    }
  }
}

// ==================== DRIVING & ON-FOOT UPDATE ====================
function updateDriving(dt, elapsed, pad) {
  let throttle = (keys['KeyW'] || keys['ArrowUp'] || driveTouch.gas) ? 1 : 0;
  let brake    = (keys['KeyS'] || keys['ArrowDown'] || driveTouch.brake) ? 1 : 0;
  let steer    = 0;
  if (keys['KeyA'] || keys['ArrowLeft'] || driveTouch.left) steer -= 1;
  if (keys['KeyD'] || keys['ArrowRight'] || driveTouch.right) steer += 1;
  let handbrake = !!(keys['Space'] || driveTouch.drift);
  let nitro = !!(keys['ShiftLeft'] || keys['ShiftRight'] || driveTouch.nitro);

  if (pad) {
    if (pad.fire) throttle = 1;
    if (pad.ads) brake = 1;
    if (Math.abs(pad.moveX) > 0.05) steer = pad.moveX;
    if (pad.handbrakeHeld) handbrake = true;
    if (pad.dash) nitro = true;
    if (pad.crouch) vehicles.honk();
    if (pad.camToggle) toggleCameraPerspective();
    if (pad.dpadRight) toggleVehicleDoorsAction();
    if (pad.dpadLeft) cycleCarRadioWithHand();
    if (pad.dpadUp && document.getElementById('btn-car-workshop')?.style.display !== 'none') toggleGarageModal(true, vehicles.activeVehicle);
    if (pad.timeshift) timeShift.toggle();
    if (pad.lookX !== 0) state.driveCamOffset -= pad.lookX * 1.9 * dt;
    else state.driveCamOffset = THREE.MathUtils.lerp(state.driveCamOffset, 0, dt * 3.5);
    if (pad.interact) { exitActiveVehicle(); return; }
  } else {
    state.driveCamOffset = THREE.MathUtils.lerp(state.driveCamOffset, 0, dt * 3.5);
  }

  const vehState = vehicles.update(
    dt,
    { throttle, brake, steer, handbrake, nitro, camYawOffset: state.driveCamOffset },
    camera,
    monsters,
    (m, ramDmg, vehPos) => {
      gamepad.rumble(220, 0.75, 0.95);
      showHitmarker(true);
      if (coop.connected && !coop.isHost) {
        coop.sendMonsterDamage(m.id, ramDmg, false, 3.2, vehPos.x, vehPos.z);
      } else {
        const res = monsters.damage(m, ramDmg, false, m.mesh.position.clone().add(new THREE.Vector3(0, 1.1, 0)), vehPos, 3.2);
        handleMonsterDamageUI(m, res.killed, false, res.enragedNow, true);
      }
    },
    (impactSpd) => {
      gamepad.rumble(180, 0.5, Math.min(1, impactSpd / 18));
      state.shake = 0.06;
      gtaAction.onVehicleCrash(impactSpd);
    },
    { isNight: weather.isNight(), weatherMode: weather.mode, wetness: weather.wetness, onStuntLand: (airTime) => {
      gamepad.rumble(240, 0.65, 0.9);
      state.shake = 0.045;
      gtaAction.onStuntLanding(airTime, addCash, (xp) => activities.addXp(xp));
    } }
  );

  if (vehState) {
    state.pos.set(vehState.pos.x, 1.72, vehState.pos.z);
    state.yaw = vehState.rotY + Math.PI;
    document.getElementById('veh-kmh').textContent = String(vehState.kmh);
    const nFill = document.getElementById('veh-nitro-fill');
    if (nFill) nFill.style.width = `${vehState.nitro}%`;
    const wantDriveFov = vehState.nitroActive ? 86 : (72 + Math.min(9, vehState.kmh * 0.075));
    if (Math.abs(camera.fov - wantDriveFov) > 0.15) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, wantDriveFov, Math.min(1, dt * 8));
      camera.updateProjectionMatrix();
    }
    state._lastVehState = vehState;
    if (vehState.kmh > 18 || handbrake) {
      const rearX = vehState.pos.x - Math.sin(vehState.rotY) * 2.1;
      const rearZ = vehState.pos.z - Math.cos(vehState.rotY) * 2.1;
      vfx.spawnTireDust(new THREE.Vector3(rearX, 0.2, rearZ), Math.min(1, vehState.kmh / 70), weather.wetness > 0.3);
    }

    // Drive-In Workshop Proximity Detection (Safe House Repair Bay + City Workshops!)
    let nearWorkshop = false;
    const garAction = safeHouse.interactables?.find((a) => a.type === 'house_garage');
    if (garAction && Math.hypot(vehState.pos.x - garAction.pos.x, vehState.pos.z - garAction.pos.z) < 11.5) nearWorkshop = true;
    if (!nearWorkshop && interiors?.interiors) {
      for (let wi = 0; wi < interiors.interiors.length; wi++) {
        const it = interiors.interiors[wi];
        if (it.kind === 'workshop' && Math.hypot(vehState.pos.x - it.cx, vehState.pos.z - it.cz) < 14.5) { nearWorkshop = true; break; }
      }
    }
    const wBtn1 = document.getElementById('btn-car-workshop');
    const wBtn2 = document.getElementById('cb-workshop');
    if (wBtn1) wBtn1.style.display = nearWorkshop ? 'inline-block' : 'none';
    if (wBtn2) wBtn2.style.display = nearWorkshop ? 'inline-block' : 'none';

    // Safe House Garage Auto-Repair when parked in courtyard at Level >= 2!
    if (safeHouse.houseLevel >= 2 && safeHouse.isInsideSafeZone(vehState.pos.x, vehState.pos.z) && state.hp < state.maxHp) {
      state.hp = Math.min(state.maxHp, state.hp + 12 * dt);
      document.getElementById('hp-bar').style.width = `${(state.hp / state.maxHp) * 100}%`;
    }

    // Auto-board Rescue Target Salem when pulling up beside him in Mission 2!
    if (citizens.rescueTarget && citizens.rescueTarget.active && !citizens.rescueTarget.following && !citizens.rescueTarget.rescued) {
      const ds = Math.hypot(vehState.pos.x - citizens.rescueTarget.rig.root.position.x, vehState.pos.z - citizens.rescueTarget.rig.root.position.z);
      if (ds < 6.5) {
        citizens.rescueTarget.following = true;
        citizens.rescueTarget.remoteEscort = false;
        broadcastStoryEvent({ type: 'salem_follow', by: getPlayerName() });
        audio.play('radio_beep', { volume: 0.65 });
        updateMissionHUD();
        showSub('المهندس سالم', 'ركبت معك في المركبة — انطلق سريعاً نحو بوابة منزلك الآمن في شارع النيل!', 5800, true);
      }
    }
    // Auto-board Dr. Salma when pulling up to Burj Al-Fateh Lobby in Mission 5!
    if (citizens.salmaTarget && citizens.salmaTarget.active && !citizens.salmaTarget.following && !citizens.salmaTarget.rescued) {
      const dsm = Math.hypot(vehState.pos.x - citizens.salmaTarget.rig.root.position.x, vehState.pos.z - citizens.salmaTarget.rig.root.position.z);
      if (dsm < 6.8) {
        citizens.salmaTarget.following = true;
        citizens.salmaTarget.remoteEscort = false;
        broadcastStoryEvent({ type: 'salma_follow', by: getPlayerName() });
        audio.play('radio_beep', { volume: 0.65 });
        updateMissionHUD();
        showSub('د. سلمى', 'ركبت معك في المركبة — انطلق بنا إلى حوش منزلك الآمن في شارع النيل!', 5800, true);
      }
    }
    // Auto-deliver Sheikh Ibrahim Omdurman supplies while driving!
    if (state.activeSide && state.activeSide.id === 'side_omd_supply' && state.activeSide.hasCrate) {
      if (Math.hypot(vehState.pos.x - (-248), vehState.pos.z - (-162)) < 7.0) {
        completeSideMission(400, 'إمدادات أم درمان العاجلة');
        showSub('الشيخ إبراهيم', 'وصلت الإمدادات إلى أم درمان — جزاك الله خيراً.', 4500, true);
      }
    }
    if (state.activeSide && state.activeSide.id === 'side_east_hosp' && state.activeSide.hasCrate) {
      if (Math.hypot(vehState.pos.x - 164.0, vehState.pos.z - (-12.5)) < 7.5) {
        completeSideMission(280, 'إمدادات مستشفى شرق النيل');
        showSub('د. نوال', 'وصلت الإمدادات إلى مستشفى شرق النيل في وقتها — شكراً لك!', 4500, true);
      }
    }
    // Auto-deliver Dr. Tariq medical crate when pulling up to Pharmacy!
    if (state.activeSide && state.activeSide.id === 'side_med_delivery' && state.activeSide.hasCrate) {
      const dtariq = Math.hypot(vehState.pos.x - 9.8, vehState.pos.z - (-130));
      if (dtariq < 6.5) {
        completeSideMission(260, 'توصيل الأدوية للدكتور طارق');
        showSub('د. طارق', 'وصلت الإمدادات الطبية في الوقت المناسب — تم تحويل مكافأتك.', 4500);
      }
    }

    // Auto-collect mission items when driving close
    for (const p of pickups) {
      if (p.collected || (p.mesh && !p.mesh.visible)) continue;
      const d = Math.hypot(vehState.pos.x - p.pos.x, vehState.pos.z - p.pos.z);
      const isTerm = (p.type === 'beacon' || p.type === 'omd_beacon' || p.type === 'mugran_terminal' || p.type === 'airport_radar' || p.type === 'soba_console' || p.type === 'bahri_core' || p.type === 'saha_beacon' || p.type === 'stadium_beacon');
      const triggerR = isTerm ? 6.0 : 4.0;
      if (d < triggerR && p.type !== 'note') {
        if (p.type === 'beacon') {
          if (gameMode === 'story' && state.mission === 6 && !state.siegeStarted) startTutiSiege(true);
        } else if (p.type === 'saha_beacon') {
          if (gameMode === 'story' && state.mission === 12 && !state.sahaSiegeStarted) startSahaSiege(true);
        } else {
          collectPickup(p);
        }
      }
    }

    if (coop.connected && elapsed - lastVehNet > 0.07) {
      lastVehNet = elapsed;
      coop.sendVehicle(vehState.id, vehState.pos.x, vehState.pos.z, vehState.rotY, vehState.speed, vehState.steer);
    }
    coop.sendTransform(elapsed, state.pos, state.yaw, true, state.hp, state.maxHp, state.kills, state.cash, false, true, false, getPlayerName(), vehState.id, false);
  }
}

function applyLocalPlayerDamage(dmg, isBoss) {
  if (state.downed || psCheats.flags.godMode) return;
  const finalDmg = vehicles.activeVehicle ? dmg * (vehicles.activeVehicle.tuning?.armorRam ? 0.2 : 0.4) : (vehicles.gunnerVehicle ? dmg * 0.6 : dmg);
  audio.play(vehicles.activeVehicle ? 'crash' : 'hurt', { volume: 0.88 });
  if (isBoss) audio.play('boss_roar', { volume: 0.85 });
  gamepad.rumble(isBoss ? 280 : 140, 0.7, 0.95);
  state.shake = isBoss ? 0.095 : 0.06;
  flashScreen('rgba(220, 38, 38, 0.72)');
  gfx.pulseDamage(isBoss ? 1.0 : 0.7);
  let rem = finalDmg;
  if (state.armor > 0) {
    const abs = Math.min(state.armor, rem * 0.65);
    state.armor -= abs;
    rem -= abs;
  }
  state.hp = Math.max(0, state.hp - rem);
  updateHUD();

  if (state.hp <= 0) {
    if (vehicles.activeVehicle) exitActiveVehicle();
    if (vehicles.gunnerVehicle) exitTruckBed();
    const partnerAlive = (coop.connected && coop.isAnyPeerAlive()) || (splitScreen && !player2.state.downed);
    if (partnerAlive) {
      state.downed = true;
      state.respawnTimer = 5.0;
      showSub('إسعاف الفريق', 'سقطت في المعركة — ستعود للقتال بجانب شريكك خلال 5 ثوانٍ.', 4800);
    } else {
      triggerEnd(false);
    }
  }
}

function updatePlayer(dt, elapsed, pad) {
  if (perks.hasShai && !state.downed && state.hp > 0 && state.hp < state.maxHp) {
    state.hp = Math.min(state.maxHp, state.hp + 3.5 * dt);
    document.getElementById('hp-bar').style.width = `${(state.hp / state.maxHp) * 100}%`;
  }

  if (vehicles.activeVehicle) {
    weaponRig.visible = false;
    playerAvatar.root.visible = false;
    updateDriving(dt, elapsed, pad);
    return;
  }

  if (state.downed) {
    state.respawnTimer -= dt;
    if (state.respawnTimer <= 0) {
      state.downed = false;
      state.hp = Math.round(state.maxHp * 0.75);
      state.armor = 30;
      const fPos = coop.getFriendPos();
      if (fPos) {
        const res = physics.resolveHorizontal(fPos.x + 1.4, fPos.z + 1.4, 0.55);
        state.pos.set(res.x, 1.72, res.z);
      }
      flashScreen('rgba(34, 197, 94, 0.55)');
      showToast('عدت إلى المعركة بجانب شريكك', '#86efac');
      updateHUD();
    }
    coop.sendTransform(elapsed, state.pos, state.yaw, false, 0, state.maxHp, state.kills, state.cash, true, false, false, getPlayerName());
    return;
  }

  let fwd = 0;
  let str = 0;
  if (keys['KeyW'] || keys['ArrowUp']) fwd += 1;
  if (keys['KeyS'] || keys['ArrowDown']) fwd -= 1;
  if (keys['KeyA'] || keys['ArrowLeft']) str -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) str += 1;
  if (Math.abs(joy.y) > 0.06) fwd -= joy.y;
  if (Math.abs(joy.x) > 0.06) str += joy.x;

  let padFire = false;
  let padAds = false;
  let padSprint = false;
  if (pad) {
    if (Math.abs(pad.moveY) > 0.05) fwd -= pad.moveY;
    if (Math.abs(pad.moveX) > 0.05) str += pad.moveX;
    const lookSens = state.ads ? 1.55 : 2.85;
    if (pad.lookX !== 0) state.yaw -= pad.lookX * lookSens * dt;
    if (pad.lookY !== 0) state.pitch = Math.max(-1.18, Math.min(1.18, state.pitch - pad.lookY * lookSens * 0.72 * dt));
    padFire = pad.fire;
    padAds = pad.ads;
    padSprint = pad.sprint;

    if (padAds && gamepad.prefs.aimAssist && Math.abs(pad.lookX) < 0.35 && Math.abs(pad.lookY) < 0.35) {
      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      let bestDot = 0.84;
      let targetPos = null;
      for (let i = 0; i < monsters.monsters.length; i++) {
        const m = monsters.monsters[i];
        if (m.dead) continue;
        const tp = new THREE.Vector3(m.mesh.position.x, 1.38 * m.scale, m.mesh.position.z);
        const diff = tp.clone().sub(camera.position);
        const dist = diff.length();
        if (dist > 46 || dist < 1.2) continue;
        const dot = camDir.dot(diff.normalize());
        if (dot > bestDot) { bestDot = dot; targetPos = tp; }
      }
      if (targetPos) {
        const dx = targetPos.x - state.pos.x;
        const dy = targetPos.y - state.pos.y;
        const dz = targetPos.z - state.pos.z;
        const desiredYaw = Math.atan2(-dx, -dz);
        const horiz = Math.hypot(dx, dz);
        const desiredPitch = Math.max(-1.1, Math.min(1.1, Math.atan2(dy, horiz)));
        let yawDiff = desiredYaw - state.yaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        state.yaw += yawDiff * Math.min(1, dt * 11.5);
        state.pitch = THREE.MathUtils.lerp(state.pitch, desiredPitch, Math.min(1, dt * 11.5));
      }
    }

    if (pad.jump) triggerJump();
    if (pad.reload) startReload();
    if (pad.interact) {
      handleContextInteract();
      if (vehicles.activeVehicle) { weaponRig.visible = false; playerAvatar.root.visible = false; return; }
    }
    if (pad.swapWeapon) cycleWeapon();
    if (pad.dash) triggerDash();
    if (pad.crouch) state.crouch = !state.crouch;
    if (pad.centerCam) { state.pitch = 0; gamepad.recenter(); showToast('تم تصفير مستوى النظر للأمام', '#93c5fd'); }
    if (pad.grenade) throwGrenade();
    if (pad.flashlight) { state.flashOn = !state.flashOn; audio.playClick(); }
    if (pad.heal) useMedkit();
    if (pad.timeshift) timeShift.toggle();
    if (pad.camToggle) toggleCameraPerspective();
  }

  state.ads = mouseAds || touchAds || padAds;

  const mag = Math.hypot(fwd, str);
  const moving = mag > 0.08;
  const sprinting = !state.ads && !state.crouch && (keys['ShiftLeft'] || keys['ShiftRight'] || padSprint || (isTouch && joy.y < -0.78)) && moving;
  const speedMult = (perks.hasJabana ? 1.25 : 1.0) * timeShift.getPlayerSpeedBoost() * (psCheats.flags.superJumpRun ? 1.75 : 1.0);
  const spd = (state.ads ? 3.4 : (state.crouch ? 2.8 : (sprinting ? 8.3 : 5.5))) * speedMult;

  if (vehicles.gunnerVehicle) {
    const bedPos = vehicles.getBedWorldPosition(vehicles.gunnerVehicle);
    state.pos.copy(bedPos);
    state.onGround = true;
    state.velY = 0;
  } else if (moving) {
    fwd /= mag; str /= mag;
    const sY = Math.sin(state.yaw);
    const cY = Math.cos(state.yaw);
    const nx = state.pos.x + (-sY * fwd + cY * str) * spd * dt;
    const nz = state.pos.z + (-cY * fwd - sY * str) * spd * dt;
    const resolved = physics.resolveHorizontal(nx, nz, 0.52);
    state.pos.x = resolved.x;
    state.pos.z = resolved.z;

    if (state.onGround) {
      state.bob += dt * (sprinting ? 13.2 : (state.crouch ? 6.5 : 9.4));
      audio.playFootstep(sprinting, state.crouch);
    }
  }

  if (state.dashVel.lengthSq() > 0.2) {
    const resolved = physics.resolveHorizontal(state.pos.x + state.dashVel.x * dt, state.pos.z + state.dashVel.z * dt, 0.52);
    state.pos.x = resolved.x;
    state.pos.z = resolved.z;
    state.dashVel.multiplyScalar(Math.pow(0.04, dt));
  }

  if (!vehicles.gunnerVehicle) {
    const baseEye = state.crouch ? 1.12 : 1.72;
    state.eyeH = THREE.MathUtils.lerp(state.eyeH, baseEye, dt * 11);
    const grav = psCheats.flags.moonGravity ? 5.2 : 17.5;
    state.velY -= grav * dt;
    state.pos.y += state.velY * dt;
    if (state.pos.y <= state.eyeH) {
      if (!state.onGround && state.velY < -3.0) {
        triggerLandingDip(Math.min(0.1, Math.abs(state.velY) * 0.01));
      }
      state.pos.y = state.eyeH;
      state.velY = 0;
      state.onGround = true;
    }
  }

  if (state.fireCd > 0) state.fireCd -= dt;
  if (state.dashCd > 0) state.dashCd -= dt;
  if (state.meleeCd > 0) state.meleeCd -= dt;

  const targetFov = state.ads ? currentWpn.adsFov : (timeShift.active ? 80 : (sprinting ? 77 : 72));
  if (Math.abs(camera.fov - targetFov) > 0.15) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 14);
    camera.updateProjectionMatrix();
  }
  const scoped = state.ads && currentWpn.id === 'sniper';
  if (scoped !== lastScoped) {
    lastScoped = scoped;
    document.getElementById('scope-overlay').style.display = scoped ? 'block' : 'none';
    document.getElementById('crosshair-wrap').style.display = scoped ? 'none' : 'block';
  }
  weaponRig.visible = !vehicles.activeVehicle && !scoped && !state.thirdPerson;

  state.swayX = THREE.MathUtils.lerp(state.swayX, 0, dt * 8);
  state.swayY = THREE.MathUtils.lerp(state.swayY, 0, dt * 8);

  if (state.reloading) {
    state.reloadTimer -= dt;
    if (state.reloadTimer <= 0) {
      const take = Math.min(currentWpn.magSize - currentWpn.mag, currentWpn.reserve);
      currentWpn.mag += take;
      currentWpn.reserve -= take;
      state.reloading = false;
      updateHUD();
    }
  } else {
    state.recoil = THREE.MathUtils.lerp(state.recoil, 0, dt * 14);
  }

  const relProg = state.reloading ? (1 - Math.max(0, state.reloadTimer) / Math.max(0.1, state.reloadDuration)) : 0;
  updateRig(dt, elapsed, {
    wpnId: currentWpn.id,
    ads: state.ads,
    moving,
    sprinting,
    strafeInput: str,
    reloading: state.reloading,
    reloadProgress: relProg,
    swayX: state.swayX,
    swayY: state.swayY,
    bob: state.bob,
    magCount: currentWpn.mag
  });

  // Subtle AAA Camera Bank/Roll on Strafing for Fluid Weighted Motion
  state.camRoll = THREE.MathUtils.lerp(state.camRoll, -str * (state.ads ? 0.005 : 0.022), dt * 9);

  if ((mouseDown || touchFiring || padFire) && (currentWpn.auto || state.fireCd <= 0)) fireWeapon();

  state.shake = Math.max(0, state.shake - dt * 0.26);
  const shX = (Math.random() - 0.5) * state.shake;
  const shY = (Math.random() - 0.5) * state.shake;

  if (state.thirdPerson && !scoped) {
    const camBack = state.ads ? 1.85 : 3.1;
    const camRight = 0.62;
    const sY = Math.sin(state.yaw);
    const cY = Math.cos(state.yaw);
    const rawCamX = state.pos.x + sY * camBack + cY * camRight;
    const rawCamZ = state.pos.z + cY * camBack - sY * camRight;
    const safeCam = physics.resolveHorizontal(rawCamX, rawCamZ, 0.45);
    camera.position.set(safeCam.x + shX, state.pos.y + 0.42 - Math.sin(state.pitch) * 1.1 + shY, safeCam.z);
    camera.rotation.set(state.pitch + state.recoil * 0.018, state.yaw, 0, 'YXZ');
  } else {
    camera.position.set(
      state.pos.x + shX,
      state.pos.y + (moving && state.onGround ? Math.sin(state.bob) * 0.045 : 0) + shY,
      state.pos.z
    );
    camera.rotation.set(state.pitch + state.recoil * 0.022, state.yaw, state.camRoll, 'YXZ');
  }

  playerAvatar.update(dt, {
    visible: (state.thirdPerson && !scoped) || splitScreen,
    pos: state.pos,
    yaw: state.yaw,
    pitch: state.pitch,
    moving,
    sprinting,
    crouch: state.crouch,
    ads: state.ads,
    onGround: state.onGround,
    elapsed
  });

  flashlight.intensity = state.flashOn ? 68 : 0;
  coop.sendTransform(elapsed, state.pos, state.yaw, state.flashOn, state.hp, state.maxHp, state.kills, state.cash, state.downed, !!vehicles.gunnerVehicle, state.crouch, getPlayerName(), vehicles.gunnerVehicle ? vehicles.gunnerVehicle.id : -1, !!vehicles.gunnerVehicle);
}

// ==================== RADAR MINIMAP ====================
const mapC = document.getElementById('minimap');
const mapCtx = mapC.getContext('2d');
let lastMap = 0;

function drawMinimap(elapsed) {
  if (elapsed - lastMap < (isTouch ? 0.16 : 0.08)) return;
  lastMap = elapsed;
  const focus = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  drawGtaMinimap(mapC, {
    playerPos: focus,
    playerYaw: state.yaw,
    physics,
    safeHousePos: safeHouse.getCourtyardPos(),
    vehicles: vehicles.vehicles.filter((v) => v !== vehicles.activeVehicle),
    monsters: monsters.monsters,
    objectivePos: activities.getActiveWaypoint() || getActiveObjectivePosition(),
    customWaypoint: state.customWaypoint,
    airdropPos: (activities.airdrop && activities.airdrop.active) ? activities.airdrop.pos : null,
    allFriends: coop.connected ? coop.getAllFriendPositions() : [],
    interiors,
    worldEventPos: cityDensity.getActiveEventPos(),
    ghostBusPos: horrorAtmo.getGhostBusPos(),
    mimicDots: horrorAtmo.getDisguisedMimicDots(),
    gpsRoute: activeGpsRoute,
    timeShiftActive: timeShift.active
  });
}

// ==================== QUALITY, START & END ====================
function setQuality(mode) {
  ['q-fast', 'pq-fast'].forEach((id) => document.getElementById(id)?.classList.toggle('sel', mode === 'fast'));
  ['q-high', 'pq-high'].forEach((id) => document.getElementById(id)?.classList.toggle('sel', mode === 'high'));
  ['q-ultra', 'pq-ultra'].forEach((id) => document.getElementById(id)?.classList.toggle('sel', mode === 'ultra'));
  gfx.setQuality(mode, flashlight);
}

['q-fast', 'pq-fast'].forEach((id) => { const el = document.getElementById(id); if (el) el.onclick = () => setQuality('fast'); });
['q-high', 'pq-high'].forEach((id) => { const el = document.getElementById(id); if (el) el.onclick = () => setQuality('high'); });
['q-ultra', 'pq-ultra'].forEach((id) => { const el = document.getElementById(id); if (el) el.onclick = () => setQuality('ultra'); });

function startGame(mode = 'story', enableSplit = false) {
  gameMode = mode;
  splitScreen = !!enableSplit;
  gamepad.yieldSinglePadToP2 = splitScreen;
  if (splitScreen) {
    player2.enable(safeHouse.getGuestSpawnPos());
    const padCount = getConnectedGamepadsList().length;
    showSub(
      'الشاشة المقسومة — لاعبان على نفس الجهاز',
      padCount >= 2
        ? 'تم تفعيل ذراعي السوني: الذراع #1 للاعب اليسار (P1) والذراع #2 للاعب اليمين (P2)!'
        : 'تم تفعيل الشاشة المقسومة: اللاعب 1 (يسار) بالكيبورد والماوس أو ذراع #1، واللاعب 2 (يمين) بذراع السوني!',
      6800
    );
  } else {
    player2.disable();
  }
  audio.stopMenuHorrorMusic();
  audio.init();
  document.getElementById('start-screen').style.display = 'none';
  const mmEl = document.getElementById('modes-modal'); if (mmEl) mmEl.style.display = 'none';
  const moEl = document.getElementById('menu-options-modal'); if (moEl) moEl.style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  document.getElementById('crosshair-wrap').style.display = 'block';
  if (isTouch) document.getElementById('touch-controls').style.display = 'block';
  else if (!gamepad.connected) canvas.requestPointerLock?.();

  phase = 'play';
  weaponRig.visible = !state.thirdPerson;
  storyDrama.resetForMode(gameMode, state.mission);

  if (gameMode === 'freeroam') {
    weather.setTime(15.2);
    physics.setMugranUnlocked(true);
    physics.setBridgeUnlocked(true);
    physics.setOmdurmanUnlocked(true);
    if (worldRefs.mugranGate) worldRefs.mugranGate.visible = false;
    if (worldRefs.makNimrGate) worldRefs.makNimrGate.visible = false;
    if (worldRefs.bridgeGate) worldRefs.bridgeGate.visible = false;
    if (worldRefs.omdGate) worldRefs.omdGate.visible = false;
    if (worldRefs.shambatGate) worldRefs.shambatGate.visible = false;
    completeExp.setGatesUnlocked(true, true);
    safeHouse.setGeneratorFueled(true);
    for (const p of pickups) {
      if (p.type === 'fuel' || p.type === 'intel') { p.collected = true; p.mesh.visible = false; }
    }
    state.cash = Math.max(state.cash, 2500);
    document.getElementById('chapter-badge').textContent = 'تجوال حر • كامل الخرطوم';
    document.getElementById('obj-text').textContent = 'جميع الـ 35 حياً والـ 8 كباري والمباني المفتوحة متاحة لك الآن — افتح قائمة Start للخريطة والسباقات والمهمات!';
    showSub(
      'الخرطوم الكبرى الكاملة — تجوال حر',
      'كل الكباري والأحياء مفتوحة الآن: حي النصر، العمارات، الكلاكلة، الفتيحاب، المريخ والهلال، الحلفايا، بحري، وتوتي! افتح الخريطة [Start/Tab] وحدد أي مسار GPS.',
      7000,
      false
    );
  } else if (gameMode === 'endless') {
    weather.setTime(22.0);
    physics.setMugranUnlocked(true);
    physics.setBridgeUnlocked(true);
    physics.setOmdurmanUnlocked(true);
    if (worldRefs.mugranGate) worldRefs.mugranGate.visible = false;
    if (worldRefs.makNimrGate) worldRefs.makNimrGate.visible = false;
    if (worldRefs.bridgeGate) worldRefs.bridgeGate.visible = false;
    if (worldRefs.omdGate) worldRefs.omdGate.visible = false;
    if (worldRefs.shambatGate) worldRefs.shambatGate.visible = false;
    completeExp.setGatesUnlocked(true, true);
    safeHouse.setGeneratorFueled(true);
    for (const p of pickups) {
      if (p.type === 'fuel' || p.type === 'intel') { p.collected = true; p.mesh.visible = false; }
    }
    state.cash = 250;
    startEndlessWave(1);
  } else {
    weather.setTime(15.5); // Start at Golden Khartoum Afternoon (15:30)!
    updateMissionHUD();
    const m1 = MAIN_MISSIONS[1];
    showSub(m1.speaker, m1.brief, 7200, true);
  }
  updateHUD();
}

function triggerEnd(win) {
  if (vehicles.activeVehicle) exitActiveVehicle();
  if (vehicles.gunnerVehicle) exitTruckBed();
  if (timeShift.active) timeShift.toggle();
  phase = 'end';
  mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
  audio.setHaboobVolume(0);
  if (audio.setRainVolume) audio.setRainVolume(0, false);
  document.body.classList.remove('cutscene');
  document.body.classList.remove('cockpit-mode');
  if (splitScreen) player2.disable();
  document.exitPointerLock?.();

  const modeLabel = gameMode === 'endless' ? 'موجات لانهائية' : (coop.isOnline ? 'أونلاين Co-op' : 'الحملة الواقعية');
  const waveOrCh = gameMode === 'endless' ? state.endlessWave : state.mission;

  if (win && gameMode === 'story') clearStorySave();
  else saveStoryProgress();
  saveCareer(state.cash, state.kills, win, gameMode === 'endless' ? state.endlessWave : 0, safeHouse.houseLevel);
  if (!psCheats.usedAny) leaderboard.submitScore({ name: getPlayerName(), mode: modeLabel, score: state.cash, kills: state.kills, wave: waveOrCh });

  document.getElementById('hud').style.display = 'none';
  document.getElementById('veh-hud').style.display = 'none';
  document.getElementById('drive-touch').style.display = 'none';
  document.getElementById('touch-controls').style.display = 'none';
  document.getElementById('crosshair-wrap').style.display = 'none';
  document.getElementById('scope-overlay').style.display = 'none';
  document.getElementById('interact-prompt').style.display = 'none';
  closeGtaPause();
  document.getElementById('garage-modal').style.display = 'none';
  document.getElementById('bed-hud').style.display = 'none';
  document.getElementById('race-pill').style.display = 'none';
  const apE = document.getElementById('activity-pill'); if (apE) apE.style.display = 'none';
  const ppE = document.getElementById('pursuit-pill'); if (ppE) ppE.style.display = 'none';
  const epE = document.getElementById('event-pill'); if (epE) epE.style.display = 'none';
  const hpE = document.getElementById('horror-pill'); if (hpE) hpE.style.display = 'none';
  audio.setHorrorStatic?.(0);
  document.getElementById('note-modal').style.display = 'none';
  document.getElementById('end-screen').style.display = 'flex';

  if (gameMode === 'endless') {
    document.getElementById('end-badge').textContent = `وصلت إلى الموجة #${state.endlessWave} • رصيدك: ${state.cash} CP`;
    document.getElementById('end-title').textContent = 'انتهت جولة البقاء';
    document.getElementById('end-desc').textContent = `تم تسجيل اسمك (${getPlayerName()}) في لوحة أبطال الخرطوم. قضيت على ${state.kills} هدفاً.`;
  } else {
    const ending = buildEndingContent({
      win, isOnline: coop.isOnline, kills: state.kills, cash: state.cash,
      friendKills: coop.getTotalFriendKills(), cassettesFound: state.notes,
      decisions: storyDrama.decisions,
      radio104Stage: storyDrama.radio104Stage,
      sigilsCollected: horrorAtmo.kushSigils.filter((s) => s.collected).length
    });
    document.getElementById('end-badge').textContent = ending.badge;
    document.getElementById('end-title').textContent = ending.title;
    document.getElementById('end-desc').textContent = ending.desc;
  }
}

// ==================== BUTTON LISTENERS ====================
document.getElementById('btn-resume').onclick = () => {
  const sv = loadStorySave();
  startGame('story');
  if (sv) {
    state.cash = Math.max(state.cash, sv.cash || 150);
    state.dmgLevel = sv.dmgLevel || 1;
    state.dmgMult = sv.dmgMult || 1.0;
    state.notes = sv.notes || 0;
    if (sv.hasShotgun) weapons.shotgun.owned = true;
    if (sv.hasMp5) weapons.mp5.owned = true;
    if (sv.hasPkm) weapons.pkm.owned = true;
    if (sv.hasSniper) weapons.sniper.owned = true;
    if (sv.goldSkin) { state.goldSkin = true; applyGoldSkin(); playerAvatar.setGoldSkin(true, textures.gunKushGold); }
    if (sv.hasJabana) perks.hasJabana = true;
    if (sv.hasShai) { perks.hasShai = true; state.maxHp = 200; state.hp = 200; }
    if (sv.houseLevel) {
      safeHouse.setHouseLevel(sv.houseLevel);
      if (sv.houseLevel >= 4) state.maxArmor = 150;
    }
    if (sv.drama) storyDrama.loadSaveData(sv.drama);
    advanceToMission(sv.mission, false, true);
    showToast(`تم استئناف القصة من المهمة ${sv.mission}/15`, '#86efac');
  }
};
const modesModalEl = document.getElementById('modes-modal');
const menuOptModalEl = document.getElementById('menu-options-modal');
document.getElementById('btn-open-modes').onclick = () => { audio.playClick(); if (modesModalEl) modesModalEl.style.display = 'flex'; };
document.getElementById('close-modes-modal').onclick = () => { audio.playClick(); if (modesModalEl) modesModalEl.style.display = 'none'; };
if (modesModalEl) modesModalEl.addEventListener('click', (e) => { if (e.target === modesModalEl) modesModalEl.style.display = 'none'; });

document.getElementById('btn-open-options').onclick = () => { audio.playClick(); if (menuOptModalEl) menuOptModalEl.style.display = 'flex'; };
document.getElementById('close-options-modal').onclick = () => { audio.playClick(); if (menuOptModalEl) menuOptModalEl.style.display = 'none'; };
if (menuOptModalEl) menuOptModalEl.addEventListener('click', (e) => { if (e.target === menuOptModalEl) menuOptModalEl.style.display = 'none'; });

// V32 Start Screen Psychological Horror Music (Auto-starts on first touch/click/key or immediately!)
const menuMusicBtn = document.getElementById('menu-music-btn');
const syncMenuMusicUI = (playing) => {
  if (!menuMusicBtn) return;
  menuMusicBtn.classList.toggle('muted', !playing);
  const ico = document.getElementById('menu-music-ico');
  const lbl = document.getElementById('menu-music-lbl');
  if (ico) ico.textContent = playing ? '🔊' : '🔇';
  if (lbl) lbl.textContent = playing ? 'موسيقى الواجهة: تعمل' : 'موسيقى الواجهة: صامت';
};
const tryUnlockMenuMusic = async () => {
  if (phase !== 'menu' || audio.menuMusicMuted || audio.menuMusic) return;
  const ok = await audio.startMenuHorrorMusic();
  if (ok) syncMenuMusicUI(true);
};
if (menuMusicBtn) {
  menuMusicBtn.onclick = async (e) => {
    e.stopPropagation();
    const playing = await audio.toggleMenuHorrorMusic();
    syncMenuMusicUI(playing);
  };
}
['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
  window.addEventListener(evt, () => {
    if (phase === 'menu') tryUnlockMenuMusic();
  }, { passive: true });
});
tryUnlockMenuMusic();

document.getElementById('btn-freeroam').onclick = () => startGame('freeroam', false);
document.getElementById('btn-play').onclick = () => { clearStorySave(); startGame('story'); };
document.getElementById('btn-splitscreen').onclick = () => { clearStorySave(); startGame('story', true); };
document.getElementById('btn-endless').onclick = () => startGame('endless', false);
document.getElementById('btn-retry').onclick = () => location.reload();
document.getElementById('close-shop-btn').onclick = () => closeGtaPause();
document.getElementById('close-mission-modal').onclick = () => closeGtaPause();
document.getElementById('ts-hud-btn').onclick = () => timeShift.toggle();
document.getElementById('cam-hud-btn').onclick = toggleCameraPerspective;
document.getElementById('mic-hud-btn').onclick = () => voice.toggleMic(coop.peer, coop.remotePeerId);
document.getElementById('vo-hud-btn').onclick = (e) => {
  voice.voiceOverEnabled = !voice.voiceOverEnabled;
  e.currentTarget.classList.toggle('on-pill', voice.voiceOverEnabled);
  if (!voice.voiceOverEnabled) voice.stopRadioVoice();
  showToast(voice.voiceOverEnabled ? 'صوت الراديو العربي مفعّل' : 'تم كتم صوت الراديو', '#cbd5e1');
};

document.getElementById('btn-host').onclick = () => coop.host(() => startGame('story'));
document.getElementById('btn-join').onclick = () => {
  const code = document.getElementById('join-code').value.trim();
  if (code.length !== 4) { document.getElementById('coop-msg').textContent = 'أدخل كود الغرفة المكوّن من 4 أرقام.'; return; }
  coop.join(code, () => {
    // Spawn Guest facing Host right outside the Safe House so both see each other immediately!
    state.pos.copy(safeHouse.getGuestSpawnPos());
    state.yaw = -Math.PI / 2;
    state.pitch = 0;
    startGame('story');
    coop.lastSend = -1;
    coop.sendTransform(0, state.pos, state.yaw, state.flashOn, state.hp, state.maxHp, state.kills, state.cash, false, false, false, getPlayerName());
    coop.requestFullState();
  });
};

function toggleFullscreen() {
  try {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    const root = document.documentElement;
    if (!fsEl) {
      const req = root.requestFullscreen || root.webkitRequestFullscreen;
      if (req) {
        const res = req.call(root);
        if (res && typeof res.then === 'function') {
          res.then(() => { screen.orientation?.lock?.('landscape').catch(() => {}); }).catch(() => {});
        } else {
          screen.orientation?.lock?.('landscape').catch(() => {});
        }
      }
    } else {
      const ex = document.exitFullscreen || document.webkitExitFullscreen;
      if (ex) ex.call(document);
    }
  } catch (_) {}
}
function syncFullscreenBtnState() {
  const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
  document.getElementById('hud-fs-btn')?.classList.toggle('fs-active', isFs);
  document.getElementById('fs-btn')?.classList.toggle('on-pill', isFs);
}
document.addEventListener('fullscreenchange', syncFullscreenBtnState);
document.addEventListener('webkitfullscreenchange', syncFullscreenBtnState);
document.getElementById('fs-btn').onclick = toggleFullscreen;
document.getElementById('hud-fs-btn').onclick = toggleFullscreen;
document.getElementById('time-day-btn').onclick = () => {
  weather.setTime(14.0);
  if (coop.connected && coop.isHost) coop.sendTime(14.0);
  audio.playClick();
  showToast('تم ضبط الوقت إلى النهار (14:00)', '#fde047');
};
document.getElementById('time-sunset-btn').onclick = () => {
  weather.setTime(17.75);
  if (coop.connected && coop.isHost) coop.sendTime(17.75);
  audio.playClick();
  showToast('تم ضبط الوقت إلى الغروب الذهبي (17:45)', '#fb923c');
};
document.getElementById('time-night-btn').onclick = () => {
  weather.setTime(21.0);
  state.flashOn = true;
  if (coop.connected && coop.isHost) coop.sendTime(21.0);
  audio.playClick();
  showToast('تم ضبط الوقت إلى الليل المضيء (21:00) — استمتع بأضواء الخرطوم!', '#93c5fd');
};

function syncWeatherBtns(mode) {
  const map = { clear: 'w-clear-btn', haboob: 'w-haboob-btn', storm: 'w-storm-btn', apocalypse: 'w-apoc-btn' };
  Object.entries(map).forEach(([k, id]) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('sel', k === mode);
  });
}
const bindWeatherBtn = (id, mode, msg, col) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.onclick = () => {
    weather.setMode(mode, true);
    syncWeatherBtns(mode);
    audio.playClick();
    showToast(msg, col);
  };
};
bindWeatherBtn('w-clear-btn', 'clear', '☀️ سماء الخرطوم صافية الآن', '#fde047');
bindWeatherBtn('w-haboob-btn', 'haboob', '🌪 بدأت عاصفة هبوب رملية كثيفة!', '#fdba74');
bindWeatherBtn('w-storm-btn', 'storm', '🌧 مطر غزير وبرق يضيء شوارع الخرطوم!', '#7dd3fc');
bindWeatherBtn('w-apoc-btn', 'apocalypse', '⛈ عاصفة الصدع القرمزي العنيفة!', '#fca5a5');

const wBoltBtn = document.getElementById('w-bolt-btn');
if (wBoltBtn) {
  wBoltBtn.onclick = () => {
    const focus = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
    closeGtaPause();
    weather.triggerLightning(focus);
    state.shake = Math.max(state.shake, 0.04);
  };
}
const wAutoBtn = document.getElementById('w-auto-btn');
if (wAutoBtn) {
  wAutoBtn.onclick = () => {
    weather.setAutoWeather(!weather.autoWeather);
    wAutoBtn.classList.toggle('sel', weather.autoWeather);
    wAutoBtn.textContent = weather.autoWeather ? '🔄 طقس تلقائي: نشط ✓' : '🔄 طقس تلقائي: متوقف';
    audio.playClick();
    showToast(weather.autoWeather ? 'تم تفعيل تقلبات الطقس التلقائية في الخرطوم' : 'تم إيقاف تغيّر الطقس التلقائي', '#93c5fd');
  };
}

document.getElementById('btn-trigger-blackout').onclick = () => {
  weather.setTime(0.0);
  state.flashOn = true;
  if (coop.connected && coop.isHost) coop.sendTime(0.0);
  closeGtaPause();
  const focus = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  horrorAtmo.triggerBlackout(focus, 26, cityDensity);
};

// PC Keyboard & Mouse
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (phase !== 'play' || padModalOpen || state.sleeping) return;
  if (storyDrama.decisionOpen && storyDrama.activeDecision) {
    const opts = storyDrama.activeDecision.options;
    if (e.code === 'Digit1' && opts[0]) storyDrama.chooseDecisionOption(opts[0].key);
    else if (e.code === 'Digit2' && opts[1]) storyDrama.chooseDecisionOption(opts[1].key);
    else if (e.code === 'Digit3' && opts[2]) storyDrama.chooseDecisionOption(opts[2].key);
    return;
  }
  if (noteOpen) { if (e.code === 'KeyE' || e.code === 'Escape' || e.code === 'Space') closeLoreNote(); return; }
  if (e.code === 'Tab') { e.preventDefault(); toggleGtaPause('map'); return; }
  if (e.code === 'Escape') {
    if (gtaPauseOpen) closeGtaPause();
    else if (garageModalOpen) toggleGarageModal(false);
    else openGtaPause('map');
    return;
  }
  if (e.code === 'KeyM') { toggleGtaPause('missions'); return; }
  if (e.code === 'KeyB') { if (vehicles.activeVehicle && document.getElementById('btn-car-workshop')?.style.display !== 'none') { toggleGarageModal(true, vehicles.activeVehicle); return; } toggleGtaPause('shop'); return; }
  if (gtaPauseOpen) return;
  if (e.code === 'KeyT') { timeShift.toggle(); return; }
  if (e.code === 'KeyP') { toggleCameraPerspective(); return; }
  if (e.code === 'KeyO') { toggleVehicleDoorsAction(); return; }
  if (garageModalOpen) { if (e.code === 'Escape') toggleGarageModal(false); return; }
  if (e.code === 'KeyE') { handleContextInteract(); return; }
  if (e.code === 'KeyU' && (vehicles.activeVehicle || vehicles.gunnerVehicle)) { switchDriverAndBed(); return; }
  if (e.code === 'KeyJ' && (vehicles.activeVehicle || vehicles.gunnerVehicle)) {
    cycleCarRadioWithHand();
    return;
  }
  if (e.code === 'KeyH' && vehicles.activeVehicle) { vehicles.honk(); return; }
  if (vehicles.activeVehicle) return;

  if (e.code === 'KeyR') startReload();
  if (e.code === 'KeyQ') useMedkit();
  if (e.code === 'KeyG') throwGrenade();
  if (e.code === 'KeyF') { state.flashOn = !state.flashOn; audio.playClick(); }
  if (e.code === 'KeyC') { state.crouch = !state.crouch; }
  if (e.code === 'KeyV') triggerDash();
  if (e.code === 'Space') { e.preventDefault(); triggerJump(); }
  if (e.code === 'KeyX') performMeleeStrike();
  if (e.code === 'KeyI') triggerInspect();
  if (e.code === 'Digit1') selectWeapon('akm');
  if (e.code === 'Digit2') selectWeapon('deagle');
  if (e.code === 'Digit3') selectWeapon('mp5');
  if (e.code === 'Digit4') selectWeapon('shotgun');
  if (e.code === 'Digit5') selectWeapon('pkm');
  if (e.code === 'Digit6') selectWeapon('sniper');
  if (e.code === 'Digit7') selectWeapon('rpg');
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => {
  if (phase !== 'play' || storyDrama.decisionOpen || gtaPauseOpen || shopOpen || noteOpen || missionModalOpen || mapModalOpen || garageModalOpen || padModalOpen || state.sleeping || isTouch) return;
  if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
  if (vehicles.activeVehicle) return;
  if (e.button === 0) { mouseDown = true; fireWeapon(); }
  if (e.button === 2) { mouseAds = true; state.ads = true; }
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouseDown = false;
  if (e.button === 2) { mouseAds = false; state.ads = touchAds; }
});
window.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === canvas && phase === 'play' && !storyDrama.decisionOpen && !gtaPauseOpen && !shopOpen && !noteOpen && !missionModalOpen && !mapModalOpen && !garageModalOpen && !padModalOpen && !state.sleeping) {
    if (vehicles.activeVehicle) {
      state.driveCamOffset = THREE.MathUtils.clamp(state.driveCamOffset - e.movementX * 0.0025, -1.2, 1.2);
      return;
    }
    const sens = state.ads ? 0.0011 : 0.0022;
    state.yaw -= e.movementX * sens;
    state.pitch = Math.max(-1.28, Math.min(1.28, state.pitch - e.movementY * sens));
    state.swayX = THREE.MathUtils.clamp(state.swayX - e.movementX * 0.0004, -0.04, 0.04);
    state.swayY = THREE.MathUtils.clamp(state.swayY + e.movementY * 0.0004, -0.03, 0.03);
  }
});

// Mobile Multi-Touch
const jZ = document.getElementById('joy-zone');
const jK = document.getElementById('joy-knob');
const lZ = document.getElementById('look-zone');
let jId = null, lId = null, lx = 0, ly = 0;

function setJoy(t) {
  const r = jZ.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  let dx = t.clientX - cx;
  let dy = t.clientY - cy;
  const maxR = r.width * 0.4;
  const d = Math.hypot(dx, dy);
  if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  jK.style.transform = `translate(${dx}px, ${dy}px)`;
  joy.x = dx / maxR;
  joy.y = dy / maxR;
}
jZ.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; jId = t.identifier; setJoy(t); }, { passive: true });
jZ.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === jId) setJoy(t); }, { passive: true });
const clrJoy = (e) => { for (const t of e.changedTouches) if (t.identifier === jId) { jId = null; joy.x = joy.y = 0; jK.style.transform = 'translate(0,0)'; } };
jZ.addEventListener('touchend', clrJoy);
jZ.addEventListener('touchcancel', clrJoy);

lZ.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; lId = t.identifier; lx = t.clientX; ly = t.clientY; }, { passive: true });
lZ.addEventListener('touchmove', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === lId && phase === 'play' && !shopOpen && !noteOpen && !missionModalOpen && !padModalOpen) {
      const sens = state.ads ? 0.0026 : 0.0052;
      state.yaw -= (t.clientX - lx) * sens;
      state.pitch = Math.max(-1.28, Math.min(1.28, state.pitch - (t.clientY - ly) * (sens * 0.85)));
      lx = t.clientX; ly = t.clientY;
    }
  }
}, { passive: true });
lZ.addEventListener('touchend', (e) => { for (const t of e.changedTouches) if (t.identifier === lId) lId = null; });

const fireBtn = document.getElementById('t-fire');
fireBtn.addEventListener('touchstart', (e) => { e.preventDefault(); touchFiring = true; fireWeapon(); });
fireBtn.addEventListener('touchend', () => { touchFiring = false; });
fireBtn.addEventListener('touchcancel', () => { touchFiring = false; });
document.getElementById('t-ads').onclick = (e) => { touchAds = !touchAds; state.ads = touchAds; e.currentTarget.classList.toggle('on', touchAds); };
document.getElementById('t-reload').onclick = startReload;
document.getElementById('t-heal').onclick = useMedkit;
document.getElementById('t-jump').onclick = triggerJump;
document.getElementById('t-dash').onclick = triggerDash;
document.getElementById('t-nade').onclick = throwGrenade;

function summonArenaBoss(kind) {
  if (phase !== 'play') return;
  toggleGtaPause(false);
  if (vehicles.activeVehicle) exitActiveVehicle();
  const dist = kind === 'boss' ? 30 : 24;
  const fwdX = -Math.sin(state.yaw);
  const fwdZ = -Math.cos(state.yaw);
  const rawX = state.pos.x + fwdX * dist;
  const rawZ = state.pos.z + fwdZ * dist;
  const safe = physics.resolveHorizontal(rawX, rawZ, 1.5);
  const spawned = monsters.spawn(kind, safe.x, safe.z);
  spawned.isArenaBoss = true;

  document.getElementById('boss-wrap').style.display = 'block';
  document.getElementById('boss-name').textContent = kind === 'boss' ? 'ملِك الصدع الكوشي — حلبة التحدي' : 'الحارس العملاق — حلبة التحدي';
  document.getElementById('boss-fill').style.width = '100%';
  weather.triggerLightning(spawned.mesh.position);
  audio.play('boss_roar', { volume: 1.0 });
  state.shake = 0.085;
  showSub(
    kind === 'boss' ? '👑 ملِك الصدع الكوشي' : '🛡 الحارس العملاق',
    kind === 'boss'
      ? 'استعد لـ 3 مراحل قتالية! استهدف نواة الصدر المضيئة، واقفز فوق موجات الصدمة، ودمّر بلورات الدرع عند 66%!'
      : 'انتبه لقذائف الطاقة وموجات الصدمة الأرضية — استهدف نواة صدره المضيئة لضرر مضاعف!',
    5600
  );
}
const btnSummonWarden = document.getElementById('btn-summon-warden');
if (btnSummonWarden) btnSummonWarden.onclick = () => summonArenaBoss('warden');
const btnSummonBoss = document.getElementById('btn-summon-boss');
if (btnSummonBoss) btnSummonBoss.onclick = () => summonArenaBoss('boss');

const btnStartBaseSiege = document.getElementById('btn-start-base-siege');
if (btnStartBaseSiege) {
  btnStartBaseSiege.onclick = () => {
    if (phase !== 'play') return;
    toggleGtaPause(false);
    if (vehicles.activeVehicle) exitActiveVehicle();
    const homePos = safeHouse.getCourtyardPos();
    if (Math.hypot(state.pos.x - homePos.x, state.pos.z - homePos.z) > 35) {
      state.pos.set(homePos.x - 1.5, 1.72, homePos.z);
      state.yaw = Math.PI / 2;
    }
    safeHouseDefense.startSiege({
      onSub: (sp, tx, dur) => showSub(sp, tx, dur, true),
      onToast: (t, c) => showToast(t, c),
      weather
    });
  };
}
const btnTpSafeHouse = document.getElementById('btn-tp-safehouse');
if (btnTpSafeHouse) {
  btnTpSafeHouse.onclick = () => {
    if (phase !== 'play') return;
    toggleGtaPause(false);
    if (vehicles.activeVehicle) exitActiveVehicle();
    const homePos = safeHouse.getCourtyardPos();
    state.pos.set(homePos.x, 1.72, homePos.z);
    state.yaw = Math.PI / 2;
    audio.play('dash', { volume: 0.65 });
    showToast('تم الانتقال إلى حوش منزلك الآمن بحي النصر مربع 26', '#4ade80');
  };
}


document.getElementById('t-swap').onclick = cycleWeapon;
document.getElementById('t-melee').onclick = performMeleeStrike;
document.getElementById('wpn-name').onclick = () => { if (!vehicles.activeVehicle) triggerInspect(); };
document.getElementById('t-ts').onclick = () => timeShift.toggle();
document.getElementById('t-cam').onclick = toggleCameraPerspective;
document.getElementById('t-interact').onclick = handleContextInteract;

function bindHoldBtn(id, prop) {
  const el = document.getElementById(id);
  el.addEventListener('touchstart', (e) => { e.preventDefault(); driveTouch[prop] = true; }, { passive: false });
  el.addEventListener('touchend', (e) => { e.preventDefault(); driveTouch[prop] = false; }, { passive: false });
  el.addEventListener('touchcancel', () => { driveTouch[prop] = false; });
  el.addEventListener('mousedown', () => { driveTouch[prop] = true; });
  el.addEventListener('mouseup', () => { driveTouch[prop] = false; });
  el.addEventListener('mouseleave', () => { driveTouch[prop] = false; });
}
bindHoldBtn('dt-left', 'left');
bindHoldBtn('dt-right', 'right');
bindHoldBtn('dt-gas', 'gas');
bindHoldBtn('dt-brake', 'brake');
bindHoldBtn('dt-nitro', 'nitro');
bindHoldBtn('dt-drift', 'drift');
document.getElementById('dt-exit').onclick = exitActiveVehicle;
document.getElementById('dt-horn').onclick = () => vehicles.honk();

// ==================== MAIN 60 FPS ANIMATION LOOP ====================
initWorldEntities();
const mobPerf = new MobilePerformanceEngine(scene, hwInfo, { safeHouse, vehicles, skyDome, weaponRig, playerAvatar, monsters, coop, weather });
mobPerf.bakeScene({ traffic, citizens, livingCity, cityDensity, downtown, interiors, completeExp, horrorAtmo, storyDrama, pickups, worldRefs, gtaAction, combatOverhaul, bossOverhaul, safeHouseDefense });
const clock = new THREE.Clock();
const MENU_FOCUS_POS = new THREE.Vector3(-12, 0, -210);
let fpsF = 0;
let fpsT = performance.now();
let lastHudUiTick = 0;
let lastInteractTick = 0;
let bootHidden = false;
let lastCompassDeg = -1;
let lastTsPct = -1;
let lastRaceSec = -1;
let lastSideSec = -1;

const FPS_CAP_KEY = 'echoes_khartoum_fpscap_v48';
let targetFpsCap = (() => {
  try {
    const saved = Number(localStorage.getItem(FPS_CAP_KEY));
    if (saved === 30 || saved === 45 || saved === 60) return saved;
  } catch (_) {}
  return hwInfo.isLightGpu ? 45 : 60;
})();
let _lastFrameMs = 0;

function setFpsCap(cap, announce = true) {
  targetFpsCap = cap;
  try { localStorage.setItem(FPS_CAP_KEY, String(cap)); } catch (_) {}
  [30, 45, 60].forEach((v) => {
    const b = document.getElementById(`fps-cap-${v}`);
    if (b) b.classList.toggle('sel', v === cap);
  });
  if (announce) {
    audio.playClick();
    showToast(cap === 30 ? '❄️ تم تحديد السقف على 30 FPS (أبرد وأهدأ وضع للمروحة)' : (cap === 45 ? '⚡ تم تحديد السقف على 45 FPS (سلاسة + حرارة منخفضة)' : '🔥 تم فتح السقف على 60 FPS'), '#bae6fd');
  }
}
[30, 45, 60].forEach((v) => {
  const b = document.getElementById(`fps-cap-${v}`);
  if (b) b.onclick = () => setFpsCap(v, true);
});
setFpsCap(targetFpsCap, false);

const btnEcoCool = document.getElementById('btn-eco-cool');
if (btnEcoCool) {
  btnEcoCool.onclick = () => {
    setQuality('fast');
    setFpsCap(30, false);
    audio.playClick();
    showToast('❄️ تم تفعيل وضع التبريد الصامت (30 FPS + إيقاف الظلال الثقيلة)!', '#38bdf8');
  };
}

function animate(nowMs = performance.now()) {
  requestAnimationFrame(animate);

  // V48 Thermal Sleep: Pause all GPU/CPU work when browser tab is hidden!
  if (document.hidden) {
    clock.getDelta();
    return;
  }

  // V48 Smart Frame Pacer:
  // - Full-screen Pause / Shop / Map / Garage modals -> 6 FPS (drops GPU usage to ~3% while keeping UI & gamepad instant!)
  // - Title Menu -> 24 FPS (keeps atmospheric camera smooth without spinning up laptop fans!)
  // - Active Gameplay -> Respects user's 30 / 45 / 60 FPS cap!
  const modalBlocking3D = (phase === 'play') && (gtaPauseOpen || shopOpen || noteOpen || missionModalOpen || mapModalOpen || garageModalOpen || padModalOpen || storyDrama.decisionOpen);
  const effCap = modalBlocking3D ? 6 : (phase === 'menu' ? 24 : targetFpsCap);
  const minInterval = effCap < 58 ? (1000 / effCap) - 1.2 : 0;
  if (minInterval > 0 && (nowMs - _lastFrameMs) < minInterval) {
    return;
  }
  _lastFrameMs = nowMs;

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  // Gamepad polling & remapper
  let pad = null;
  if (padModalOpen) {
    const dbg = gamepad.getDebugInfo();
    const dbgEl = document.getElementById('pad-debug-line');
    if (dbgEl) {
      dbgEl.textContent = dbg
        ? `${dbg.name} • النمط: ${dbg.profileLabel} | الأزرار المضغوطة: [${dbg.pressedBtns.join(', ')}] | محور النظر: [${dbg.rightAxes.join(', ')}]`
        : 'لم يتم رصد ذراع بعد — وصّل الذراع واضغط أي زر';
    }
    if (listeningKey) {
      if (performance.now() >= captureCooldownUntil) {
        const cap = gamepad.captureNextInput();
        if (cap) {
          gamepad.setCustomBinding(listeningKey, cap);
          audio.playClick();
          gamepad.rumble(80, 0.3, 0.4);
          if (wizardQueue.length > 0) startListeningFor(wizardQueue.shift());
          else { stopListening(); showToast('تم حفظ وتوظيف أزرار الذراع بنجاح', '#86efac'); }
          syncPadSettingsUI();
        }
      }
    } else {
      pad = gamepad.poll();
      if (pad && pad.back) closePadModal();
    }
  } else {
    pad = gamepad.poll();
  }

  if (!padModalOpen && pad) {
    if (phase === 'menu' && pad.confirm) startGame('story');
    else if (phase === 'end' && pad.confirm) location.reload();
    else if (phase === 'play') {
      if (storyDrama.decisionOpen) storyDrama.handleGamepadInDecision(pad);
      else if (state.sleeping && pad.back) cancelSleep();
      else if (noteOpen && (pad.confirm || pad.back)) closeLoreNote();
      else if (garageModalOpen && pad.back) toggleGarageModal(false);
      else if (pad.startMenu) {
        if (gtaPauseOpen) closeGtaPause();
        else openGtaPause('map');
      } else if (gtaPauseOpen) {
        if (pad.back) {
          closeGtaPause();
        } else if (pad.r1Tab) {
          const idx = (GTA_TABS.indexOf(gtaActiveTab) + 1) % GTA_TABS.length;
          audio.playClick();
          switchGtaPauseTab(GTA_TABS[idx]);
        } else if (pad.l1Tab) {
          const idx = (GTA_TABS.indexOf(gtaActiveTab) + GTA_TABS.length - 1) % GTA_TABS.length;
          audio.playClick();
          switchGtaPauseTab(GTA_TABS[idx]);
        } else if (gtaActiveTab === 'map') {
          let dirty = false;
          if (Math.abs(pad.moveX) > 0.12 || Math.abs(pad.moveY) > 0.12) {
            const curSpd = (360 / gtaMapView.zoom) * dt;
            gtaMapCursor.active = true;
            gtaMapCursor.x = Math.max(-530, Math.min(450, gtaMapCursor.x + pad.moveX * curSpd));
            gtaMapCursor.z = Math.max(-520, Math.min(490, gtaMapCursor.z + pad.moveY * curSpd));
            if (gtaMapView.zoom > 1.05) {
              gtaMapView.camX = THREE.MathUtils.lerp(gtaMapView.camX, gtaMapCursor.x, dt * 6);
              gtaMapView.camZ = THREE.MathUtils.lerp(gtaMapView.camZ, gtaMapCursor.z, dt * 6);
            }
            dirty = true;
          }
          if (pad.r2Held) { gtaMapView.zoom = Math.min(3.0, gtaMapView.zoom + 1.4 * dt); dirty = true; }
          if (pad.l2Held) { gtaMapView.zoom = Math.max(1.0, gtaMapView.zoom - 1.4 * dt); dirty = true; }
          if (pad.confirm) {
            state.customWaypoint = new THREE.Vector3(gtaMapCursor.x, 1.0, gtaMapCursor.z);
            audio.playClick();
            const rt = refreshGpsRoute(true);
            showToast(`تم تحديد مسار GPS (${rt.distance}م) إلى ${physics.getDistrictName(gtaMapCursor.x, gtaMapCursor.z)}`, '#f0abfc');
            dirty = true;
          } else if (pad.jump) {
            state.customWaypoint = null;
            audio.playClick();
            refreshGpsRoute(true);
            showToast('تم مسح مسار GPS المخصص', '#cbd5e1');
            dirty = true;
          } else if (pad.interact) {
            fastTravelTo('home');
          }
          if (dirty) redrawOpenMap();
        } else if (gtaActiveTab === 'shop') {
          if (pad.dpadRight || pad.dpadDown) { const n = Math.max(1, shopCatalogActions.length); shopFocusIdx = (shopFocusIdx + 1) % n; renderShop(); }
          else if (pad.dpadLeft || pad.dpadUp) { const n = Math.max(1, shopCatalogActions.length); shopFocusIdx = (shopFocusIdx + n - 1) % n; renderShop(); }
          else if (pad.confirm && shopCatalogActions[shopFocusIdx]) shopCatalogActions[shopFocusIdx]();
        } else if (gtaActiveTab === 'cheats') {
          psCheats.handleMenuGamepad(pad);
        }
      }
    }
  }

  // FPS & Live 24h Clock display
  fpsF++;
  const now = performance.now();
  if (now - fpsT >= 500) {
    const fps = Math.round((fpsF * 1000) / (now - fpsT));
    const el = document.getElementById('fps-badge');
    el.textContent = `${fps} FPS`;
    el.style.color = fps >= 48 ? '#4ade80' : (fps >= 30 ? '#facc15' : '#ef4444');
    if (phase === 'play') gfx.adaptMobileResolution(fps);
    fpsF = 0;
    fpsT = now;
    if (phase === 'play') {
      document.getElementById('hud-clock').textContent = weather.getFormattedClock();
      if (coop.connected) {
        const pCount = coop.getPeerCount();
        const fp = coop.getFriendPos();
        const lp = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
        const fd = fp ? Math.round(Math.hypot(fp.x - lp.x, fp.z - lp.z)) : 0;
        const tagEl = document.getElementById('room-tag');
        if (tagEl) {
          tagEl.style.display = 'inline';
          tagEl.textContent = pCount > 1
            ? `غرفة ${coop.roomCode} • ${pCount + 1} لاعبين متصلين`
            : `غرفة ${coop.roomCode} • ${coop.friendStats.name} (${fd}م)`;
        }
      }
    }
  }

  const isNightNow = weather.isNight();
  const focusNow = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  skyDome.update(elapsed, phase === 'menu' ? camera.position : focusNow, weather);
  updateWorldAmbience(worldRefs, elapsed, isNightNow, weather, scene);
  realism.update(elapsed, phase === 'menu' ? MENU_FOCUS_POS : focusNow, isNightNow);
  interiors.update(elapsed, phase === 'menu' ? MENU_FOCUS_POS : focusNow);
  completeExp.update(elapsed, phase === 'menu' ? MENU_FOCUS_POS : focusNow);
  downtown.update(elapsed, phase === 'menu' ? MENU_FOCUS_POS : focusNow, isNightNow);
  if (phase === 'menu') cityDensity.update(dt, elapsed, MENU_FOCUS_POS, weather, isNightNow, false);
  mobPerf.update(elapsed, phase === 'menu' ? MENU_FOCUS_POS : focusNow, { flashlight, headlight: vehicles.headlight, fxLight, worldRefs, isNight: isNightNow, blackoutActive: horrorAtmo.blackout.active });
  vfx.update(dt);
  if (phase === 'play') {
    const activeV = vehicles.activeVehicle;
    const inHomeNow = safeHouse.isInsideSafeZone(focusNow.x, focusNow.z);
    gtaAction.update(dt, elapsed, {
      focusPos: focusNow,
      activeVehicle: activeV,
      vehState: activeV ? state._lastVehState : null,
      inSafeHouse: inHomeNow,
      addCashFn: addCash,
      addXpFn: (xp) => activities.addXp(xp),
      onPatrolNudge: (stars) => {
        if (!psCheats.flags.godMode) {
          applyLocalPlayerDamage(activeV ? (4 + stars * 1.5) : (8 + stars * 2), false);
        }
        state.shake = 0.045;
      }
    });
    combatOverhaul.update(dt, elapsed, {
      laserEnabled: !!(state.attachments && state.attachments.laser),
      laserOriginObj: getLaserEmitter(currentWpn.id),
      showLaser: !activeV && !state.thirdPerson && !state.reloading && weaponRig.visible,
      monsters,
      worldHitMeshes: worldRefs.worldHitMeshes
    });
    bossOverhaul.update(dt, elapsed, {
      monsters,
      playerPos: focusNow,
      playerOnGround: state.onGround,
      inVehicle: !!activeV,
      safeHouse,
      weather,
      onPlayerDamaged: (dmg, isHeavy, attackerPos) => {
        if (attackerPos) combatOverhaul.showDirectionalDamage(state.pos, state.yaw, attackerPos);
        applyLocalPlayerDamage(dmg, isHeavy);
      },
      onBossPhaseChange: (boss, phaseNum) => {
        if (phaseNum === 3) {
          state.shake = 0.11;
          gamepad.rumble(420, 0.85, 1.0);
          showSub('🔥 المرحلة النهائية 3/3', 'انفجر غضب ملِك الصدع! احذر الاندفاع الوحشي السريع وقذائف الصدع الخماسية!', 5400, true);
        }
      },
      onSub: (sp, tx, dur) => showSub(sp, tx, dur, true)
    });
    safeHouseDefense.update(dt, elapsed, {
      monsters,
      playerPos: focusNow,
      addCashFn: addCash,
      combatOverhaul,
      onDamageMonster: (m, dmg, hitPt, fromPos, knock) => {
        const res = monsters.damage(m, dmg, false, hitPt, fromPos, knock);
        handleMonsterDamageUI(m, res.killed, false, res.enragedNow);
      },
      onSub: (sp, tx, dur) => showSub(sp, tx, dur, true),
      onToast: (t, c) => showToast(t, c)
    });
  }
  gfx.updateShadowsAndGrade(dt, elapsed, phase === 'menu' ? MENU_FOCUS_POS : focusNow, weather, timeShift.blend);
  safeHouse.update(dt);
  if (phase === 'play' && coop.connected) {
    const fFocus = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
    coop.update(dt, fFocus);
    // Keep sending position heartbeat even while modals are open!
    if (storyDrama.decisionOpen || gtaPauseOpen || shopOpen || noteOpen || missionModalOpen || mapModalOpen || garageModalOpen || padModalOpen || state.sleeping) {
      const activeV = vehicles.activeVehicle || vehicles.gunnerVehicle;
      coop.sendTransform(elapsed, state.pos, state.yaw, state.flashOn, state.hp, state.maxHp, state.kills, state.cash, state.downed, !!activeV, state.crouch, getPlayerName(), activeV ? activeV.id : -1, !!vehicles.gunnerVehicle);
    }
  }

  for (let i = 0; i < pickups.length; i++) {
    const p = pickups[i];
    if (!p.collected && p.mesh && p.mesh.visible) {
      p.mesh.rotation.y = elapsed * 2.0;
      p.mesh.position.y = p.pos.y + Math.sin(elapsed * 3.0 + p.pos.z) * 0.08;
    }
  }

  physics.update(dt);

  // Solo sleep countdown transition
  if (phase === 'play' && state.sleeping && !coop.connected) {
    state.sleepAnimTimer -= dt;
    if (state.sleepAnimTimer <= 0) executeMorningWakeup(false);
  }

  if (phase === 'play' && !storyDrama.decisionOpen && !gtaPauseOpen && !shopOpen && !noteOpen && !missionModalOpen && !mapModalOpen && !garageModalOpen && !padModalOpen && !state.sleeping) {
    // 1. Always update remote vehicles FIRST (even if local player drives another car!)
    vehicles.updateRemoteVehicles(dt);

    const focusPos = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
    weather.update(dt, elapsed, focusPos, true, { sheltered: !!(vehicles.cockpitMode || safeHouse.isInsideSafeZone(focusPos.x, focusPos.z)) });

    // Nightfall Alert Transition (Citizens shelter + flashlight auto-on!)
    if (isNightNow && !state.wasNight) {
      state.wasNight = true;
      state.flashOn = true;
      audio.play('siren', { volume: 0.55 });
      showSub('إنذار الغروب — 19:00', 'حلّ الليل فوق الخرطوم! اختبأ المواطنون وبدأت الأصداء تنتشر في الشوارع. يمكنك النوم في منزلك الآمن لتقديم الوقت للصباح.', 6500, true);
    } else if (!isNightNow && state.wasNight) {
      state.wasNight = false;
    }

    // Host periodically syncs 24h Day/Night clock to Co-op partner
    if (coop.connected && coop.isHost && elapsed - lastTimeNet > 3.0) {
      lastTimeNet = elapsed;
      coop.sendTime(weather.timeHours);
    }

    // Side Mission Timed Delivery Countdowns + Auto-Deliveries for Expansion Side Missions!
    const timedSides = ['side_med_delivery', 'side_omd_supply', 'side_east_hosp', 'side_airport_blackbox', 'side_riyadh_saha', 'side_shambat_express', 'side_sitteen_express', 'side_indoor_pharmacy'];
    if (state.activeSide && timedSides.includes(state.activeSide.id)) {
      state.activeSide.timer -= dt;
      const sSec = Math.ceil(state.activeSide.timer);
      if (sSec !== lastSideSec) {
        lastSideSec = sSec;
        updateSideMissionPill();
      }
      if (state.activeSide.hasCrate) {
        if (state.activeSide.id === 'side_airport_blackbox' && Math.hypot(focusPos.x - 36, focusPos.z - 61) < 9.5) {
          completeSideMission(380, 'الصندوق الأسود — مطار الخرطوم');
          showSub('مختبر جامعة الخرطوم', 'تم استلام الصندوق الأسود بنجاح! بيانات الرادار ستساعدنا في إغلاق الصدع.', 4800, true);
        } else if (state.activeSide.id === 'side_riyadh_saha' && Math.hypot(focusPos.x - 0, focusPos.z - 284) < 10.5) {
          completeSideMission(360, 'إمدادات الرياض والساحة الخضراء');
          showSub('قافلة الساحة الخضراء', 'وصلت الإغاثة لأهالي الخرطوم 2 في وقتها — شكراً لك!', 4800, true);
        } else if (state.activeSide.id === 'side_shambat_express' && Math.hypot(focusPos.x - (-292), focusPos.z - (-284)) < 12.0) {
          completeSideMission(500, 'قافلة كبري شمبات إلى الإستاد');
          showSub('إستاد أم درمان', 'وصلت شحنة الوقود عبر كبري شمبات — المولدات جاهزة!', 4800, true);
        } else if (state.activeSide.id === 'side_sitteen_express' && Math.hypot(focusPos.x - 272, focusPos.z - 272) < 12.0) {
          completeSideMission(380, 'توصيل شارع الستين إلى المعمورة');
          showSub('مسجد المعمورة', 'وصل التموين في وقته من شارع الستين — بارك الله فيك!', 4800, true);
        } else if (state.activeSide.id === 'side_indoor_pharmacy' && Math.hypot(focusPos.x - 164.0, focusPos.z - (-12.5)) < 9.5) {
          completeSideMission(420, 'إنقاذ لقاحات صيدلية الفيحاء');
          showSub('د. نوال — مستشفى شرق النيل', 'وصلت اللقاحات الطارئة من صيدلية الفيحاء في الوقت المناسب!', 4800, true);
        }
      }
      if (state.activeSide && state.activeSide.timer <= 0 && (!coop.connected || coop.isHost)) {
        state.activeSide = null;
        for (const cr of [medDeliveryCrate, omdSupplyCrate, eastHospCrate, airportBlackboxCrate, riyadhReliefCrate, shambatFuelCrate, sitteenSupplyCrate, pharmacyVaccineCrate]) {
          if (cr) { cr.collected = true; cr.mesh.visible = false; }
        }
        updateSideMissionPill();
        broadcastStoryEvent({ type: 'side_fail' });
        showToast('انتهى وقت مهمة التوصيل — يمكنكم إعادتها من لوحة المهمات', '#fca5a5');
      }
    }

    // Live PlayStation Controller Cheat Code Listener (Works on foot & while driving!)
    if (pad) psCheats.feedGamepad(pad);
    if (psCheats.flags.infTimeShift) timeShift.energy = 100;

    // Time-Shift Dimension & Hidden GLB Relics
    timeShift.update(dt, elapsed, focusPos, () => {
      audio.play('perk_drink', { volume: 0.95 });
      addCash(250, 'عثرت على أثر كوشي مخفي');
    });
    const tsPct = Math.round(timeShift.energy);
    if (tsPct !== lastTsPct) {
      lastTsPct = tsPct;
      document.getElementById('ts-bar').style.width = `${tsPct}%`;
    }

    const friendPos = coop.getFriendPos();
    if (friendPos) voice.updateSpatial(focusPos, state.yaw, friendPos);

    updatePlayer(dt, elapsed, pad);
    if (elapsed - lastInteractTick > 0.08) { lastInteractTick = elapsed; checkInteractables(); }

    // Update Living Street Citizens + Mission 2 Rescue Escort (Salem)!
    // Open-World Activities Tick (Races, Taxi, Airdrops, Speed Traps & Drift Combo!)
    activities.update(dt, elapsed, focusPos, vehicles.activeVehicle, !!(keys['Space'] || (pad && pad.handbrakeHeld)));
    livingCity.update(dt, elapsed, focusPos, isNightNow, vehicles.activeVehicle, safeHouse);
    cityDensity.update(dt, elapsed, focusPos, weather, isNightNow, gameMode !== 'endless');
    horrorAtmo.update(dt, elapsed, focusPos, { isNight: isNightNow, weather, worldRefs, cityDensity, hemiLight, flashlight, headlight: vehicles.headlight, timeShiftActive: timeShift.active, allowHorror: true });
    storyDrama.update(dt, elapsed, focusPos, { isNight: isNightNow, weatherMode: weather.mode, activeVehicle: vehicles.activeVehicle, horrorAtmo });

    // Mission 14 Grand Return Race Countdown (120s across bridges to Al-Mugran!)
    if (gameMode === 'story' && state.mission === 14 && state.raceTimer > 0) {
      state.raceTimer -= dt;
      const rSec = Math.max(0, Math.ceil(state.raceTimer));
      if (rSec !== lastRaceSec) {
        lastRaceSec = rSec;
        const rp = document.getElementById('race-pill');
        if (rp) rp.textContent = `سباق العودة إلى برج الفاتح: ${rSec} ثانية`;
      }
      if (state.raceTimer <= 0) {
        state.raceTimer = 120.0;
        showSub('تحذير الصدع', 'تأخرت عن النبضة! أعدنا ضبط موجة التزامن — انطلق بأقصى سرعة نحو ساحة برج الفاتح!', 5200, true);
      }
    }

    traffic.update(dt, focusPos, vehicles.vehicles, isNightNow, hwInfo.tier);
    if (splitScreen) {
      player2.update(dt, elapsed, focusPos, pickups, isNightNow);
    }

    citizens.update(
      dt, elapsed, focusPos, isNightNow, !!vehicles.activeVehicle, safeHouse,
      () => {
        audio.play('mission_complete', { volume: 0.95 });
        addCash(MAIN_MISSIONS[3].rewardCp, 'تم إنقاذ المهندس سالم وإيصاله للمنزل الآمن');
        storyDrama.markSurvivorRescued('salem');
        broadcastStoryEvent({ type: 'salem_saved', by: getPlayerName() });
        if (gameMode === 'story' && state.mission === 3) advanceToMission(4, true);
      },
      () => {
        audio.play('mission_complete', { volume: 0.95 });
        addCash(MAIN_MISSIONS[5].rewardCp, 'تم إنقاذ د. سلمى وإيصالها للمنزل الآمن');
        storyDrama.markSurvivorRescued('salma');
        broadcastStoryEvent({ type: 'salma_saved', by: getPlayerName() });
        if (gameMode === 'story' && state.mission === 5) advanceToMission(6, true);
      }
    );

    if (gameMode === 'story') updateChapter4Siege(dt, elapsed);
    else if (gameMode === 'endless') updateEndlessMode(dt);
    updateWaypointAndLocation();

    // Authoritative Monster Sync: Guest smoothly renders Host's monsters; Host/Solo/Split-Screen runs AI!
    if (coop.connected && !coop.isHost) {
      monsters.updateRemote(dt, elapsed, camera);
    } else {
      const targetList = [{ pos: focusPos, idx: 0 }];
      const peerTargetMap = new Map();
      if (splitScreen && !player2.state.downed) {
        targetList.push({ pos: player2.getFocusPos(), idx: 1 });
      } else if (coop.connected) {
        let pIdx = 2;
        for (const fp of coop.getAllFriendPositions()) {
          if (!fp.downed) {
            targetList.push({ pos: fp.pos, idx: pIdx });
            peerTargetMap.set(pIdx, fp.sid);
            pIdx++;
          }
        }
      }

      monsters.update(
        dt, elapsed, targetList, camera,
        (dmg, isBoss, targetIdx, attackerPos) => {
          if (targetIdx === 1 && splitScreen) {
            player2.takeDamage(dmg, isBoss);
            return;
          }
          if (targetIdx >= 2 && coop.connected && coop.isHost) {
            const toSid = peerTargetMap.get(targetIdx) || '';
            broadcastStoryEvent({ type: 'hit_guest', dmg, isBoss, toSid });
            return;
          }
          if (attackerPos) combatOverhaul.showDirectionalDamage(state.pos, state.yaw, attackerPos);
          applyLocalPlayerDamage(dmg, isBoss);
        },
        (speaker, whisper) => showSub(speaker, whisper, 3200),
        timeShift.getMonsterTimeScale(),
        (dist) => voice.playStolenVoiceEcho(dist),
        safeHouse
      );

      // Host broadcasts authoritative monster snapshot to Guests every 120ms (smooth & mobile-friendly!)
      if (coop.connected && coop.isHost && elapsed - lastMonNet > 0.12) {
        lastMonNet = elapsed;
        coop.sendMonstersSnapshot(monsters.serializeSnapshot());
      }
    }
    drawMinimap(elapsed);
    // Live AAA Tactical Compass Bearing (throttled to avoid mobile DOM layout thrashing!)
    if (elapsed - lastHudUiTick > (isTouch ? 0.15 : 0.08)) {
      lastHudUiTick = elapsed;
      const deg = (((Math.round((-state.yaw * 180) / Math.PI) % 360) + 360) % 360);
      if (deg !== lastCompassDeg) {
        lastCompassDeg = deg;
        const dirs = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];
        const dIdx = Math.round(deg / 45) % 8;
        const cDirEl = document.getElementById('compass-dir');
        const cScEl = document.getElementById('compass-scale');
        if (cDirEl && cScEl) {
          cDirEl.textContent = `${dirs[dIdx]} • ${String(deg).padStart(3, '0')}°`;
          cScEl.innerHTML = `${dirs[(dIdx + 6) % 8]} • ${dirs[(dIdx + 7) % 8]} • <b>${dirs[dIdx]}</b> • ${dirs[(dIdx + 1) % 8]} • ${dirs[(dIdx + 2) % 8]}`;
        }
      }
    }
  } else if (phase === 'cutscene') {
    state.cutsceneTimer += dt;
    const p = Math.min(1, state.cutsceneTimer / 5.5);
    scene.background.lerpColors(NIGHT_BG, DAWN_BG, p);
    scene.fog.color.lerpColors(NIGHT_FOG, DAWN_FOG, p);
    scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, 0.0085, dt * 1.5);
    hemiLight.intensity = THREE.MathUtils.lerp(1.05, 2.3, p);
    riftDir.intensity = THREE.MathUtils.lerp(1.35, 2.9, p);
    if (worldRefs.riftGroup) {
      const s = Math.max(0.001, 1 - p * 1.15);
      worldRefs.riftGroup.scale.set(s, s, s);
    }
    const clk = document.getElementById('hud-clock');
    if (p < 0.35) clk.textContent = '00:01';
    else if (p < 0.7) clk.textContent = '04:15';
    else clk.textContent = '05:30 الفجر';

    camera.position.set(
      THREE.MathUtils.lerp(state.pos.x, -95, p * 0.65),
      THREE.MathUtils.lerp(state.pos.y, 20, p),
      THREE.MathUtils.lerp(state.pos.z, -140, p * 0.65)
    );
    camera.lookAt(-32, 38, -256);
    if (p >= 1) triggerEnd(true);
  } else if (phase === 'menu') {
    if (player2) player2.gamepad.poll();
    if (Math.abs(weather.timeHours - 0.15) > 0.3) weather.setTime(0.15);
    weaponRig.visible = false;
    playerAvatar.root.visible = false;
    flashlight.intensity = 0;
    // Haunting Midnight Horror Camera slowly stalking down dark foggy Nile Street toward Burj Al-Fateh & the Blood Rift!
    const sway = Math.sin(elapsed * 0.22) * 3.8;
    const driftZ = -172 + Math.sin(elapsed * 0.11) * 14;
    camera.position.set(-2.5 + sway, 5.4 + Math.sin(elapsed * 0.45) * 0.35, driftZ);
    camera.lookAt(-24, 24, -252);
    // Subtle eerie crimson lightning flicker across the midnight sky
    const flicker = Math.sin(elapsed * 1.9) * Math.sin(elapsed * 7.3) * Math.sin(elapsed * 13.7);
    if (flicker > 0.88) {
      riftDir.color.setHex(0xdc2626);
      riftDir.intensity = 3.2;
    }
  }

  if (splitScreen && phase === 'play') {
    const p1Scoped = state.ads && currentWpn.id === 'sniper';
    const p2Scoped = player2.state.ads && player2.currentWpn.id === 'sniper';
    gfx.renderSplitScreen(
      camera,
      player2.camera,
      () => {
        // Viewport 1 (Player 1 Left Half)
        weaponRig.visible = !vehicles.activeVehicle && !p1Scoped && !state.thirdPerson;
        playerAvatar.root.visible = !vehicles.activeVehicle && state.thirdPerson && !p1Scoped;
        player2.weaponRig.visible = false;
        player2.avatar.root.visible = !player2.activeVehicle;
      },
      () => {
        // Viewport 2 (Player 2 Right Half)
        weaponRig.visible = false;
        playerAvatar.root.visible = !vehicles.activeVehicle;
        player2.weaponRig.visible = !player2.activeVehicle && !p2Scoped && !player2.state.thirdPerson;
        player2.avatar.root.visible = !player2.activeVehicle && player2.state.thirdPerson && !p2Scoped;
      }
    );
  } else {
    if (vehicles.activeVehicle || phase !== 'play') {
      weaponRig.visible = false;
      if (vehicles.activeVehicle) playerAvatar.root.visible = false;
    }
    if (!modalBlocking3D) gfx.render();
  }
  if (!bootHidden) {
    bootHidden = true;
    const bl = document.getElementById('boot-loader');
    if (bl) {
      bl.classList.add('done');
      setTimeout(() => { bl.style.display = 'none'; }, 420);
    }
  }
}
animate();

function handleViewportResize() {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  gfx.resize(w, h);
}
window.addEventListener('resize', handleViewportResize);
window.addEventListener('orientationchange', () => {
  setTimeout(handleViewportResize, 120);
  setTimeout(handleViewportResize, 360);
});
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', handleViewportResize);
}

// WebGL Context Loss & Auto-Recovery (prevents black screens when switching apps on phones!)
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  showToast('تم إيقاف الرسوميات مؤقتاً — جاري الاستعادة...', '#facc15');
}, false);
canvas.addEventListener('webglcontextrestored', () => {
  handleViewportResize();
  showToast('تمت استعادة الرسوميات بنجاح', '#86efac');
}, false);

// Background Tab / App-Switch Clean Audio Pause & Stuck-Key Reset
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    for (const k of Object.keys(keys)) keys[k] = false;
    driveTouch.left = driveTouch.right = driveTouch.gas = driveTouch.brake = false;
    mouseDown = false; mouseAds = false; touchFiring = false; touchAds = false;
    if (audio.ctx && audio.ctx.state === 'running') audio.ctx.suspend().catch(() => {});
  } else {
    clock.getDelta();
    if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
    setTimeout(handleViewportResize, 120);
  }
});
