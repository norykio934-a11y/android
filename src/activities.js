import * as THREE from 'three';
import { addGlowSprite } from './world.js';

const RANK_KEY = 'echoes_khartoum_rank_v20';

const RANKS = [
  { lvl: 1,  xp: 0,     title: 'ناجي حي النصر' },
  { lvl: 2,  xp: 250,   title: 'كشّاف شرق النيل' },
  { lvl: 3,  xp: 600,   title: 'مقاتل شارع النيل' },
  { lvl: 4,  xp: 1100,  title: 'سائق الكباري السريع' },
  { lvl: 5,  xp: 1750,  title: 'حارس جزيرة توتي' },
  { lvl: 6,  xp: 2550,  title: 'قائد مطار الخرطوم' },
  { lvl: 7,  xp: 3500,  title: 'صقر الخرطوم بحري' },
  { lvl: 8,  xp: 4700,  title: 'بطل أم درمان والمدن الثلاث' },
  { lvl: 9,  xp: 6200,  title: 'سيد شق الزمن الكوشي' },
  { lvl: 10, xp: 8000,  title: 'أسطورة الخرطوم الكبرى' }
];

export const RACE_DEFINITIONS = [
  {
    id: 'race_airport',
    title: 'سباق مدرج مطار الخرطوم السريع',
    desc: 'انطلق بأقصى سرعة عبر مدرج المطار وحي الرياض والساحة الخضراء (7 نقاط تفتيش).',
    timeLimit: 72,
    rewardCp: 380,
    start: { x: 24, z: 206 },
    points: [
      { x: 64, z: 206 }, { x: 118, z: 206 }, { x: 148, z: 236 },
      { x: 66, z: 242 }, { x: 0, z: 268 }, { x: -58, z: 212 }, { x: -12, z: 162 }
    ]
  },
  {
    id: 'race_manshiya',
    title: 'سباق كورنيش النيل وكبري المنشية',
    desc: 'سباق شوارع سريع من حي النصر عبر كبري المنشية حتى شارع النيل والسوق العربي (7 نقاط).',
    timeLimit: 78,
    rewardCp: 420,
    start: { x: 222, z: 10 },
    points: [
      { x: 175, z: 9 }, { x: 100, z: 9 }, { x: 30, z: 9 },
      { x: 0, z: -45 }, { x: 0, z: -115 }, { x: 0, z: -175 }, { x: 26, z: -165 }
    ]
  },
  {
    id: 'race_soba_bahri',
    title: 'رالي شرق النيل — سوبا إلى بحري',
    desc: 'سباق مسافات طويلة من صحراء سوبا شرق عبر حي النصر وسوق ستة حتى قلب الخرطوم بحري (8 نقاط).',
    timeLimit: 92,
    rewardCp: 480,
    start: { x: 356, z: 72 },
    points: [
      { x: 392, z: 32 }, { x: 325, z: 57 }, { x: 232, z: 56 },
      { x: 228, z: 10 }, { x: 228, z: -55 }, { x: 228, z: -125 },
      { x: 202, z: -195 }, { x: 202, z: -285 }
    ]
  },
  {
    id: 'race_sitteen_ring',
    title: 'سباق شارع الستين والمعمورة الدائري',
    desc: 'سباق سرعة فائق عبر شارع الستين، المعمورة، طريق سوبا، وشارع عبيد ختم (8 نقاط تفتيش).',
    timeLimit: 88,
    rewardCp: 520,
    start: { x: 184, z: 176 },
    points: [
      { x: 184, z: 236 }, { x: 184, z: 318 }, { x: 256, z: 294 },
      { x: 324, z: 294 }, { x: 324, z: 196 }, { x: 324, z: 96 },
      { x: 228, z: 56 },  { x: 228, z: 10 }
    ]
  },
  {
    id: 'race_grand_bridges',
    title: 'سباق الطواف الكبير — العمارات والكلاكلة والفتيحاب',
    desc: 'أضخم سباق في الخرطوم الكبرى عبر شارع عبيد ختم، العمارات، الكلاكلة اللفة، وكبري الإنقاذ (8 نقاط).',
    timeLimit: 96,
    rewardCp: 650,
    start: { x: 0, z: 268 },
    points: [
      { x: 0, z: 344 }, { x: 0, z: 406 }, { x: -86, z: 406 },
      { x: -120, z: 340 }, { x: -120, z: 247 }, { x: -183, z: 247 },
      { x: -254, z: 180 }, { x: -254, z: 60 }
    ]
  }
];

export const BOUNTY_DEFINITIONS = [
  { id: 'bounty_airport', title: 'عقد صيد: شبح مطار الخرطوم', desc: 'اقضِ على هدف عالي الخطورة يختبئ قرب طائرة الشحن في مطار الخرطوم.', rewardCp: 420, x: 96, z: 196, kind: 'impostor', escorts: 2, reqOmd: false },
  { id: 'bounty_soba',    title: 'عقد صيد: مدرّع صحراء سوبا', desc: 'هدف مدرّع ضخم يهدد محطة كهرباء سوبا شرق.', rewardCp: 460, x: 374, z: 48, kind: 'warden', escorts: 2, reqOmd: false },
  { id: 'bounty_bahri',   title: 'عقد صيد: عملاق كوبر (بحري)', desc: 'وحش شرس يسيطر على المنطقة الصناعية في الخرطوم بحري.', rewardCp: 480, x: 204, z: -228, kind: 'warden', escorts: 3, reqOmd: false },
  { id: 'bounty_stadium', title: 'عقد صيد: ظل إستاد أم درمان', desc: 'اقضِ على الزعيم المتمرد داخل إستاد أم درمان شمالاً (يتطلب فتح أم درمان).', rewardCp: 560, x: -308, z: -286, kind: 'warden', escorts: 3, reqOmd: true }
];

const TAXI_DESTINATIONS = [
  { name: 'مطار الخرطوم الدولي', x: 52, z: 206, reqOmd: false },
  { name: 'حي الرياض — عفراء مول', x: -72, z: 174, reqOmd: false },
  { name: 'الساحة الخضراء — الخرطوم 2', x: 0, z: 274, reqOmd: false },
  { name: 'مستشفى شرق النيل — الفيحاء', x: 164, z: 12, reqOmd: false },
  { name: 'سوق ستة الحاج يوسف', x: 228, z: -68, reqOmd: false },
  { name: 'الخرطوم بحري — كوبر', x: 202, z: -175, reqOmd: false },
  { name: 'شمبات وحلفاية الملوك', x: 202, z: -315, reqOmd: false },
  { name: 'محطة كهرباء سوبا شرق', x: 356, z: 42, reqOmd: false },
  { name: 'جامعة الخرطوم — كلية العلوم', x: 32, z: 58, reqOmd: false },
  { name: 'ساحة السوق العربي', x: 32, z: -84, reqOmd: false },
  { name: 'إستاد أم درمان (الثورة)', x: -292, z: -275, reqOmd: true },
  { name: 'معرض الخرطوم الدولي — بري', x: 96, z: 130, reqOmd: false },
  { name: 'شارع الستين التجاري', x: 184, z: 248, reqOmd: false },
  { name: 'حي المعمورة وأركويت', x: 272, z: 294, reqOmd: false },
  { name: 'حدائق كافوري والصافية (بحري)', x: 344, z: -276, reqOmd: false },
  { name: 'برج الإذاعة — حي المهندسين', x: -296, z: -48, reqOmd: true },
  { name: 'العمارات شارع 15 والصحافة', x: -120, z: 304, reqOmd: false },
  { name: 'صينية الكلاكلة اللفة', x: 0, z: 386, reqOmd: false },
  { name: 'حي الفتيحاب وأبوسعد', x: -254, z: 162, reqOmd: true },
  { name: 'إستاد المريخ (القلعة الحمراء)', x: -452, z: -242, reqOmd: true },
  { name: 'حلفاية الملوك — بحري', x: 202, z: -445, reqOmd: false }
];

const SPEED_TRAPS = [
  { id: 'st_airport',  name: 'رادار مدرج المطار',       x: 92,   z: 206, minKmh: 85, reward: 120 },
  { id: 'st_africa',   name: 'رادار شارع أفريقيا',      x: 0,    z: 158, minKmh: 78, reward: 100 },
  { id: 'st_manshiya', name: 'رادار كبري المنشية',      x: 100,  z: 9,   minKmh: 80, reward: 110 },
  { id: 'st_bahri',    name: 'رادار شارع المعونة بحري', x: 202,  z: -245,minKmh: 82, reward: 115 },
  { id: 'st_soba',     name: 'رادار طريق سوبا شرق',     x: 342,  z: 57,  minKmh: 80, reward: 110 },
  { id: 'st_shambat',  name: 'رادار كبري شمبات',        x: -50,  z: -339,minKmh: 88, reward: 140 },
  { id: 'st_sitteen',  name: 'رادار شارع الستين',       x: 184,  z: 242, minKmh: 86, reward: 135 },
  { id: 'st_obeid',    name: 'رادار شارع عبيد ختم',     x: 68,   z: 247, minKmh: 84, reward: 125 }
];

const AIRDROP_SPOTS = [
  { name: 'مدرج مطار الخرطوم', x: 74, z: 222, reqOmd: false },
  { name: 'الساحة الخضراء',    x: 24, z: 278, reqOmd: false },
  { name: 'حي الرياض',         x: -66, z: 196, reqOmd: false },
  { name: 'صحراء سوبا شرق',    x: 378, z: 86, reqOmd: false },
  { name: 'الخرطوم بحري',      x: 202, z: -248, reqOmd: false },
  { name: 'شمبات (بحري شمال)', x: 202, z: -332, reqOmd: false },
  { name: 'السوق العربي',      x: 32, z: -88, reqOmd: false },
  { name: 'إستاد أم درمان',     x: -304, z: -276, reqOmd: true },
  { name: 'معرض الخرطوم (بري)',  x: 102,  z: 136,  reqOmd: false },
  { name: 'حي المعمورة وأركويت', x: 266,  z: 314,  reqOmd: false },
  { name: 'حدائق كافوري (بحري)', x: 356,  z: -286, reqOmd: false }
];

export class ActivitiesManager {
  constructor(scene, textures, physics, monsters, audio, callbacks) {
    this.scene = scene;
    this.textures = textures;
    this.physics = physics;
    this.monsters = monsters;
    this.audio = audio;
    this.cb = callbacks;

    this.raceDefinitions = RACE_DEFINITIONS;
    this.bountyDefinitions = BOUNTY_DEFINITIONS;

    const saved = this._loadRank();
    this.xp = saved.xp || 0;
    this.racesWon = saved.racesWon || 0;
    this.airdropsLooted = saved.airdropsLooted || 0;
    this.taxisDone = saved.taxisDone || 0;
    this.bountiesDone = saved.bountiesDone || 0;

    this.activeRace = null;
    this.activeTaxi = null;
    this.activeBounty = null;

    this.airdrop = { active: false, pos: new THREE.Vector3(), name: '', mesh: null, flare: null, nextSpawnTimer: 48 };
    this._buildAirdropMesh();
    this.ringMesh = this._buildCheckpointRing();

    this.speedTrapCds = {};
    this._buildWorldActivityProps();

    this.driftScore = 0;
    this.driftHold = 0;
    this.driftGrace = 0;
    this._lastPillText = '';
    this.updateRankHUD();
  }

  _loadRank() {
    try { return JSON.parse(localStorage.getItem(RANK_KEY)) || {}; }
    catch (_) { return {}; }
  }

  _saveRank() {
    try {
      localStorage.setItem(RANK_KEY, JSON.stringify({
        xp: this.xp,
        racesWon: this.racesWon,
        airdropsLooted: this.airdropsLooted,
        taxisDone: this.taxisDone,
        bountiesDone: this.bountiesDone
      }));
    } catch (_) {}
  }

  getRankInfo() {
    let cur = RANKS[0];
    let next = RANKS[1];
    for (let i = 0; i < RANKS.length; i++) {
      if (this.xp >= RANKS[i].xp) {
        cur = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    const pct = next ? Math.min(100, Math.round(((this.xp - cur.xp) / (next.xp - cur.xp)) * 100)) : 100;
    return { lvl: cur.lvl, title: cur.title, xp: this.xp, nextXp: next ? next.xp : cur.xp, pct };
  }

  addXp(amount) {
    if (!amount || amount <= 0) return;
    const prevLvl = this.getRankInfo().lvl;
    this.xp += Math.round(amount);
    this._saveRank();
    const after = this.getRankInfo();
    if (after.lvl > prevLvl) {
      this.audio.play('mission_complete', { volume: 0.9 });
      this.cb.addCash?.(150 * after.lvl, `ترقية رتبة! المستوى ${after.lvl}: ${after.title}`);
      this.cb.showSub?.(`ترقية رتبة جديدة — المستوى ${after.lvl}`, `أصبحت الآن «${after.title}» (+${150 * after.lvl} CP مكافأة ترقية)!`, 5400, false);
    }
    this.updateRankHUD();
  }

  updateRankHUD() {
    const info = this.getRankInfo();
    const el = document.getElementById('rank-badge');
    if (el) el.textContent = `رتبة ${info.lvl} • ${info.title}`;
  }

  _buildCheckpointRing() {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.28, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9 })
    );
    ring.position.y = 3.2;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 1.35, 36, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = 18;
    g.add(ring, beam);
    g.visible = false;
    this.scene.add(g);
    return { group: g, ring, beam };
  }

  _buildAirdropMesh() {
    const g = new THREE.Group();
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 1.35, 1.75),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.45, metalness: 0.35 })
    );
    crate.position.y = 0.68;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.26, 1.82), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    stripe.position.y = 0.72;
    const flare = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 1.4, 46, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    flare.position.y = 23;
    const glow = addGlowSprite(g, this.textures.glowGold, 8.5, 0, 2.2, 0);
    g.add(crate, stripe, flare);
    g.visible = false;
    this.scene.add(g);
    this.airdrop.mesh = g;
    this.airdrop.flare = flare;
    this.airdrop.glow = glow;
  }

  _buildWorldActivityProps() {
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
    const purpleMat = new THREE.MeshBasicMaterial({ color: 0xc084fc });
    const cyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    for (const r of RACE_DEFINITIONS) {
      const arch = new THREE.Group();
      arch.position.set(r.start.x, 0, r.start.z);
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.5, 0.5), postMat); p1.position.set(-4.8, 2.75, 0);
      const p2 = p1.clone(); p2.position.x = 4.8;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.65, 0.6), purpleMat); bar.position.y = 5.4;
      arch.add(p1, p2, bar);
      addGlowSprite(arch, this.textures.glowCyan, 6.5, 0, 5.6, 0);
      this.scene.add(arch);
    }

    for (const st of SPEED_TRAPS) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 4.2, 6), postMat);
      p.position.set(st.x + 5.8, 2.1, st.z);
      const camHead = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.7), cyanMat);
      camHead.position.set(st.x + 5.8, 4.35, st.z);
      this.scene.add(p, camHead);
    }
  }

  startRace(raceId) {
    const def = RACE_DEFINITIONS.find((r) => r.id === raceId);
    if (!def) return false;
    this.cancelNonAirdropActivities();
    this.activeRace = { def, idx: 0, timer: def.timeLimit };
    this._positionRing(def.points[0].x, def.points[0].z, 0xfacc15, 0xc084fc);
    this.audio.play('wave_horn', { volume: 0.75 });
    this.cb.showSub?.(`🏁 ${def.title}`, `انطلق بالمركبة عبر جميع نقاط التفتيش (${def.points.length}) خلال ${def.timeLimit} ثانية!`, 5200, false);
    this._setActivityPill(`🏁 السباق: 1/${def.points.length} • ${def.timeLimit}ث`);
    return true;
  }

  startTaxiFare(playerPos) {
    const valid = TAXI_DESTINATIONS.filter((d) => {
      if (d.reqOmd && !this.physics.omdurmanUnlocked) return false;
      return Math.hypot(d.x - playerPos.x, d.z - playerPos.z) > 95;
    });
    const pool = valid.length > 0 ? valid : TAXI_DESTINATIONS.filter((d) => !d.reqOmd);
    const dest = pool[Math.floor(Math.random() * pool.length)];
    const dist = Math.hypot(dest.x - playerPos.x, dest.z - playerPos.z);
    const timeLimit = Math.max(42, Math.min(115, Math.round(dist / 6.2) + 22));

    this.cancelNonAirdropActivities();
    this.activeTaxi = { dest, timer: timeLimit, startDist: dist };
    this._positionRing(dest.x, dest.z, 0x4ade80, 0x22c55e);
    this.audio.play('radio_beep', { volume: 0.75 });
    this.cb.showSub?.('🚕 توصيلة تاكسي سريعة', `الراكب متجه إلى «${dest.name}» — أوصله خلال ${timeLimit} ثانية لمكافأة سريعة!`, 5200, false);
    this._setActivityPill(`🚕 تاكسي إلى ${dest.name} (${timeLimit}ث)`);
    return true;
  }

  startBounty(bountyId, broadcast = true) {
    const def = BOUNTY_DEFINITIONS.find((b) => b.id === bountyId);
    if (!def) return false;
    if (def.reqOmd && !this.physics.omdurmanUnlocked) {
      this.cb.showToast?.('هذا العقد يتطلب فتح أم درمان (المهمة 7) أولاً', '#facc15');
      return false;
    }
    this.cancelNonAirdropActivities();
    let targetId = -1;
    if (this.cb.isAuthHost?.()) {
      const m = this.monsters.spawn(def.kind, def.x, def.z);
      targetId = m.id;
      for (let i = 0; i < def.escorts; i++) {
        this.monsters.spawn(i % 2 === 0 ? 'mimic' : 'stalker', def.x + (i - 1) * 8, def.z + 6);
      }
      this.cb.onMonstersChanged?.();
    }
    this.activeBounty = { def, monsterId: targetId };
    this.audio.play('boss_roar', { volume: 0.75 });
    this.cb.showSub?.(`🎯 ${def.title}`, `${def.desc} (المكافأة: +${def.rewardCp} CP)`, 5500, false);
    this._setActivityPill(`🎯 مطلوب: ${def.title}`);
    if (broadcast) this.cb.onBroadcast?.({ type: 'act_bounty_start', bountyId, by: this.cb.getPlayerName?.() });
    return true;
  }

  onMonsterKilled(monster) {
    if (!this.activeBounty) return;
    const def = this.activeBounty.def;
    const hitTarget = (this.activeBounty.monsterId > 0 && monster.id === this.activeBounty.monsterId)
      || (monster.kind === def.kind && Math.hypot(monster.mesh.position.x - def.x, monster.mesh.position.z - def.z) < 75);
    if (hitTarget) {
      const mult = this.cb.getBonusMult?.() || 1.0;
      const prize = Math.round(def.rewardCp * mult);
      this.activeBounty = null;
      this.bountiesDone++;
      this._setActivityPill('');
      this.audio.play('mission_complete', { volume: 0.95 });
      this.cb.addCash?.(prize, `أنجزت ${def.title}`);
      this.addXp(240);
      this.cb.onBroadcast?.({ type: 'act_bounty_done', rewardCp: def.rewardCp, title: def.title, by: this.cb.getPlayerName?.() });
    }
  }

  spawnAirdrop(forcedSpotIdx = -1, broadcast = true) {
    const pool = AIRDROP_SPOTS.filter((s) => !s.reqOmd || this.physics.omdurmanUnlocked);
    const idx = forcedSpotIdx >= 0 && forcedSpotIdx < AIRDROP_SPOTS.length
      ? forcedSpotIdx
      : AIRDROP_SPOTS.indexOf(pool[Math.floor(Math.random() * pool.length)]);
    const spot = AIRDROP_SPOTS[Math.max(0, idx)];

    this.airdrop.active = true;
    this.airdrop.pos.set(spot.x, 0, spot.z);
    this.airdrop.name = spot.name;
    this.airdrop.mesh.position.set(spot.x, 0, spot.z);
    this.airdrop.mesh.visible = true;

    if (this.cb.isAuthHost?.()) {
      this.monsters.spawn('stalker', spot.x + 5, spot.z + 4);
      this.monsters.spawn('mimic', spot.x - 5, spot.z - 4);
      this.cb.onMonstersChanged?.();
    }
    this.audio.play('radio_beep', { volume: 0.72 });
    this.cb.showToast?.(`📦 إنزال جوي للإمدادات في «${spot.name}» — راجع الخريطة!`, '#facc15');
    if (broadcast) this.cb.onBroadcast?.({ type: 'act_airdrop_spawn', spotIdx: idx });
  }

  collectAirdrop(broadcast = true, actorName = '') {
    if (!this.airdrop.active) return false;
    this.airdrop.active = false;
    this.airdrop.mesh.visible = false;
    this.airdrop.nextSpawnTimer = 85;
    this.airdropsLooted++;

    const mult = this.cb.getBonusMult?.() || 1.0;
    const prize = Math.round(240 * mult);
    this.audio.play('mission_complete', { volume: 0.9 });
    this.cb.addCash?.(prize, actorName ? `فتح ${actorName} صندوق الإنزال الجوي!` : 'فتحت صندوق الإنزال الجوي (+ذخيرة وقنابل)');
    this.cb.onAirdropSupplies?.();
    this.addXp(160);
    if (broadcast) this.cb.onBroadcast?.({ type: 'act_airdrop_loot', by: this.cb.getPlayerName?.() });
    return true;
  }

  handleRemoteActivityEvent(ev) {
    if (!ev || !ev.type) return;
    if (ev.type === 'act_airdrop_spawn') {
      this.spawnAirdrop(ev.spotIdx ?? 0, false);
    } else if (ev.type === 'act_airdrop_loot') {
      this.collectAirdrop(false, ev.by || 'شريكك');
    } else if (ev.type === 'act_bounty_start') {
      if (!this.activeBounty) this.startBounty(ev.bountyId, false);
    } else if (ev.type === 'act_bounty_done') {
      if (this.activeBounty) {
        this.activeBounty = null;
        this._setActivityPill('');
        this.audio.play('mission_complete', { volume: 0.9 });
        this.cb.addCash?.(ev.rewardCp || 420, `أنجز ${ev.by || 'شريكك'}: ${ev.title}`);
        this.addXp(200);
      }
    }
  }

  cancelNonAirdropActivities() {
    this.activeRace = null;
    this.activeTaxi = null;
    this.activeBounty = null;
    this.ringMesh.group.visible = false;
    this._setActivityPill('');
  }

  _positionRing(x, z, ringHex, beamHex) {
    this.ringMesh.group.position.set(x, 0, z);
    this.ringMesh.ring.material.color.setHex(ringHex);
    this.ringMesh.beam.material.color.setHex(beamHex);
    this.ringMesh.group.visible = true;
  }

  _setActivityPill(txt) {
    if (txt === this._lastPillText) return;
    this._lastPillText = txt;
    const el = document.getElementById('activity-pill');
    if (!el) return;
    if (txt) { el.style.display = 'block'; el.textContent = txt; }
    else { el.style.display = 'none'; }
  }

  getActiveWaypoint() {
    if (this.activeRace) {
      const pt = this.activeRace.def.points[this.activeRace.idx];
      return pt ? new THREE.Vector3(pt.x, 1.5, pt.z) : null;
    }
    if (this.activeTaxi) return new THREE.Vector3(this.activeTaxi.dest.x, 1.5, this.activeTaxi.dest.z);
    if (this.activeBounty) {
      const bm = this.activeBounty.monsterId > 0 ? this.monsters.findById(this.activeBounty.monsterId) : null;
      if (bm && !bm.dead) return bm.mesh.position;
      return new THREE.Vector3(this.activeBounty.def.x, 1.5, this.activeBounty.def.z);
    }
    return null;
  }

  findNearbyAction(pos) {
    if (this.airdrop.active && Math.hypot(pos.x - this.airdrop.pos.x, pos.z - this.airdrop.pos.z) < 4.5) {
      return { type: 'act_airdrop', label: `فتح صندوق الإنزال الجوي (${this.airdrop.name})` };
    }
    if (!this.activeRace) {
      for (const r of RACE_DEFINITIONS) {
        if (Math.hypot(pos.x - r.start.x, pos.z - r.start.z) < 6.0) {
          return { type: 'act_race', raceId: r.id, label: `بدء ${r.title}` };
        }
      }
    }
    return null;
  }

  update(dt, elapsed, focusPos, activeVehicle, handbrake = false) {
    if (this.ringMesh.group.visible) this.ringMesh.ring.rotation.y = elapsed * 2.1;
    if (this.airdrop.active) {
      this.airdrop.flare.rotation.y = elapsed * 1.6;
      if (Math.hypot(focusPos.x - this.airdrop.pos.x, focusPos.z - this.airdrop.pos.z) < 4.5 && activeVehicle) {
        this.collectAirdrop(true);
      }
    } else if (this.cb.isAuthHost?.()) {
      this.airdrop.nextSpawnTimer -= dt;
      if (this.airdrop.nextSpawnTimer <= 0) this.spawnAirdrop(-1, true);
    }

    if (this.activeRace) {
      this.activeRace.timer -= dt;
      const pt = this.activeRace.def.points[this.activeRace.idx];
      const rem = Math.max(0, Math.ceil(this.activeRace.timer));
      this._setActivityPill(`🏁 ${this.activeRace.def.title}: ${this.activeRace.idx + 1}/${this.activeRace.def.points.length} • ${rem}ث`);
      if (pt && Math.hypot(focusPos.x - pt.x, focusPos.z - pt.z) < 7.5) {
        this.activeRace.idx++;
        this.audio.play('cash', { volume: 0.78 });
        if (this.activeRace.idx >= this.activeRace.def.points.length) {
          const timeBonus = Math.round(Math.max(0, this.activeRace.timer) * 6);
          const mult = this.cb.getBonusMult?.() || 1.0;
          const total = Math.round((this.activeRace.def.rewardCp + timeBonus) * mult);
          const rTitle = this.activeRace.def.title;
          this.racesWon++;
          this.activeRace = null;
          this.ringMesh.group.visible = false;
          this._setActivityPill('');
          this.audio.play('mission_complete', { volume: 0.95 });
          this.cb.addCash?.(total, `🏆 فزت في ${rTitle} (+${timeBonus} مكافأة سرعة)`);
          this.addXp(220);
        } else {
          const nextPt = this.activeRace.def.points[this.activeRace.idx];
          this._positionRing(nextPt.x, nextPt.z, 0xfacc15, 0xc084fc);
        }
      } else if (this.activeRace.timer <= 0) {
        this.activeRace = null;
        this.ringMesh.group.visible = false;
        this._setActivityPill('');
        this.cb.showToast?.('انتهى وقت السباق — حاول بسيارة أسرع (GT أو تيربو)!', '#fca5a5');
      }
    }

    if (this.activeTaxi) {
      this.activeTaxi.timer -= dt;
      const d = this.activeTaxi.dest;
      const rem = Math.max(0, Math.ceil(this.activeTaxi.timer));
      this._setActivityPill(`🚕 تاكسي: ${d.name} • ${rem}ث`);
      if (Math.hypot(focusPos.x - d.x, focusPos.z - d.z) < 7.8) {
        const tip = Math.round(Math.max(0, this.activeTaxi.timer) * 4);
        const mult = this.cb.getBonusMult?.() || 1.0;
        const pay = Math.round((210 + tip) * mult);
        this.taxisDone++;
        this.activeTaxi = null;
        this.ringMesh.group.visible = false;
        this._setActivityPill('');
        this.audio.play('mission_complete', { volume: 0.85 });
        this.cb.addCash?.(pay, `🚕 وصل الراكب إلى ${d.name} (+${tip} بقشيش سرعة)`);
        this.addXp(130);
      } else if (this.activeTaxi.timer <= 0) {
        this.activeTaxi = null;
        this.ringMesh.group.visible = false;
        this._setActivityPill('');
        this.cb.showToast?.('تأخرت عن موعد الراكب! يمكنك بدء توصيلة جديدة.', '#fca5a5');
      }
    }

    if (activeVehicle) {
      const kmh = Math.round(Math.abs(activeVehicle.speed) * 4.2);
      for (const st of SPEED_TRAPS) {
        if (this.speedTrapCds[st.id] > 0) { this.speedTrapCds[st.id] -= dt; continue; }
        if (Math.hypot(focusPos.x - st.x, focusPos.z - st.z) < 9.5 && kmh >= st.minKmh) {
          this.speedTrapCds[st.id] = 35;
          const mult = this.cb.getBonusMult?.() || 1.0;
          const prize = Math.round(st.reward * mult);
          this.audio.play('cash', { volume: 0.88 });
          this.cb.addCash?.(prize, `⚡ ${st.name}: ${kmh} KM/H!`);
          this.addXp(70);
        }
      }

      const drifting = handbrake && kmh > 36 && Math.abs(activeVehicle.steerVisual || 0) > 0.14;
      if (drifting) {
        this.driftHold += dt;
        this.driftGrace = 0.75;
        this.driftScore += Math.round(kmh * dt * 1.8);
      } else if (this.driftGrace > 0) {
        this.driftGrace -= dt;
        if (this.driftGrace <= 0) {
          if (this.driftScore >= 90) {
            const mult = this.cb.getBonusMult?.() || 1.0;
            const bonus = Math.min(180, Math.round((this.driftScore * 0.35) * mult));
            this.audio.play('cash', { volume: 0.7 });
            this.cb.addCash?.(bonus, `🔥 دريفت أسطوري (${this.driftScore} نقطة)`);
            this.addXp(Math.min(80, Math.round(this.driftScore * 0.2)));
          }
          this.driftScore = 0;
          this.driftHold = 0;
        }
      }
    }
  }
}
