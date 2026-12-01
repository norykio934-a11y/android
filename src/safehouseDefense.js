import * as THREE from 'three';

// ==================== V46 SAFE HOUSE TACTICAL DEFENSE BASE OVERHAUL ====================
// Transforms Al-Nasr Block 26 Safe House into an upgradable fortified command compound:
// 1. 2 Automated Roof Sentry Turrets (360-deg scanning, twin barrels, tracers, muzzle flash, damage numbers)
// 2. Electric Perimeter Fence & Gate Laser Grid (shocks, slows & pushes back monsters near walls/gate)
// 3. 2 Recruitable Armed Compound Guards (Captain Osman & Sergeant Tariq patrolling & shooting monsters!)
// 4. Live 3D Weapon Display Wall inside Safe House Bedroom (auto-displays all 7 owned weapons + gold skin!)
// 5. Roof Solar Array (+45 CP passive income every 25s) + Courtyard Tactical Supply Crate
// 6. Playable 3-Wave "Safe House Siege" Defense Mode with Gate Integrity HUD & Big Rewards!

const BASE_DEF_KEY = 'echoes_khartoum_base_def_v46';

export const BASE_DEFENSE_CATALOG = [
  {
    id: 'turret1',
    cost: 220,
    title: '🔫 برج رشاش آلي #1 (شمال البوابة)',
    desc: 'رشاش ذكي فوق السور يرصد الوحوش حتى 44م ويطلق عليها تلقائياً برصاص متتبع.'
  },
  {
    id: 'turret2',
    cost: 340,
    title: '🔫 برج رشاش آلي #2 (جنوب البوابة)',
    desc: 'برج رشاش ثانٍ مضاعف لتغطية كاملة لشارع 105 وحماية البوابة من الحصار.'
  },
  {
    id: 'electricFence',
    cost: 280,
    title: '⚡ السياج الكهربائي وشبكة الليزر',
    desc: 'أسلاك كهربائية عالية الجهد فوق أسوار الحوش تصعق الوحوش المقتربة وتدفعها للخلف.'
  },
  {
    id: 'guard1',
    cost: 260,
    title: '🪖 تجنيد الحارس المسلح «النقيب عثمان»',
    desc: 'حارس سوداني مدرّع يحرس بوابة الحوش ويطلق النار على الأعداء ويدافع عنك.'
  },
  {
    id: 'guard2',
    cost: 380,
    title: '🪖 تجنيد القناص «الرقيب طارق»',
    desc: 'مقاتل ثانٍ محترف ببندقية قنص يساند الحوش في معارك حصار المنزل والزعماء.'
  },
  {
    id: 'solarGrid',
    cost: 300,
    title: '☀️ ألواح الطاقة الشمسية ومحطة الإمداد',
    desc: 'ألواح شمسية فوق السطح تدرّ +45 CP تلقائياً كل 25 ثانية + تعبئة ذخيرة سريعة بالحوش.'
  }
];

export class SafeHouseDefenseManager {
  constructor(scene, safeHouse, physics, tex, audio, isMobile = false) {
    this.scene = scene;
    this.safeHouse = safeHouse;
    this.physics = physics;
    this.tex = tex;
    this.audio = audio;
    this.isMobile = !!isMobile;

    this.ox = safeHouse.ox;
    this.oz = safeHouse.oz;

    this.root = new THREE.Group();
    this.root.name = 'SafeHouseDefenseRoot';
    this.scene.add(this.root);

    this.upgrades = this._loadUpgrades();

    // Dynamic components
    this.turrets = [];
    this.guards = [];
    this.fenceGroup = null;
    this.fenceWireMat = null;
    this.solarGroup = null;
    this.weaponWallSlots = {};
    this.weaponWallMetalMats = [];

    // Passive solar income timer & electric shock cooldown
    this.solarTimer = 25.0;
    this.shockTick = 0;

    // 3-Wave Safe House Siege State
    this.siege = {
      active: false,
      wave: 0,
      maxWaves: 3,
      remainingToSpawn: 0,
      spawnCd: 0,
      baseHp: 100,
      maxBaseHp: 100,
      gateHitCd: 0,
      siegeMonsters: []
    };

    this._buildTurrets();
    this._buildElectricFence();
    this._buildGuards();
    this._buildSolarAndSupplyCrate();
    this._buildWeaponDisplayWall();
    this.syncVisuals();
  }

  _loadUpgrades() {
    try {
      const d = JSON.parse(localStorage.getItem(BASE_DEF_KEY)) || {};
      return {
        turret1: !!d.turret1,
        turret2: !!d.turret2,
        electricFence: !!d.electricFence,
        guard1: !!d.guard1,
        guard2: !!d.guard2,
        solarGrid: !!d.solarGrid
      };
    } catch (_) {
      return { turret1: false, turret2: false, electricFence: false, guard1: false, guard2: false, solarGrid: false };
    }
  }

  saveUpgrades() {
    try { localStorage.setItem(BASE_DEF_KEY, JSON.stringify(this.upgrades)); } catch (_) {}
  }

  unlockUpgrade(id) {
    if (!(id in this.upgrades)) return false;
    this.upgrades[id] = true;
    this.saveUpgrades();
    this.syncVisuals();
    return true;
  }

  unlockAll() {
    for (const k of Object.keys(this.upgrades)) this.upgrades[k] = true;
    this.saveUpgrades();
    this.syncVisuals();
  }

  _buildTurrets() {
    const ox = this.ox;
    const oz = this.oz;
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.34 });
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, roughness: 0.2 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.5 });

    const spots = [
      { id: 'turret1', x: 12.2 + ox, y: 3.12, z: 4.5 + oz },
      { id: 'turret2', x: 12.2 + ox, y: 3.12, z: 15.5 + oz }
    ];

    for (const sp of spots) {
      const g = new THREE.Group();
      g.position.set(sp.x, sp.y, sp.z);
      g.visible = false;

      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.52, 8), baseMat);
      pedestal.position.y = 0.26;
      g.add(pedestal);

      const headPivot = new THREE.Group();
      headPivot.position.y = 0.68;
      g.add(headPivot);

      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.78), baseMat);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.09, 0.52), accentMat);
      stripe.position.y = 0.14;
      headPivot.add(pod, stripe);

      const sensorMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const sensor = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), sensorMat);
      sensor.position.set(0, 0.1, 0.40);
      headPivot.add(sensor);

      // Twin Rotating Gun Barrels (+Z forward)
      const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 1.05, 8), barrelMat);
      barrelL.rotation.x = Math.PI / 2;
      barrelL.position.set(-0.16, -0.02, 0.78);
      const barrelR = barrelL.clone();
      barrelR.position.x = 0.16;
      headPivot.add(barrelL, barrelR);

      const flash = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.tex.glowGold,
        color: 0xffd166,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      flash.position.set(0, -0.02, 1.42);
      flash.scale.set(0.95, 0.95, 1);
      flash.visible = false;
      headPivot.add(flash);

      this.root.add(g);
      this.turrets.push({
        id: sp.id,
        group: g,
        headPivot,
        sensorMat,
        flash,
        flashTimer: 0,
        fireCd: 0,
        scanAngle: -Math.PI / 2,
        muzzleWorld: new THREE.Vector3()
      });
    }
  }

  _buildElectricFence() {
    const ox = this.ox;
    const oz = this.oz;
    const g = new THREE.Group();
    g.visible = false;

    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.35 });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
    this.fenceWireMat = wireMat;

    // Vertical insulator posts atop North, South & West compound walls
    const postGeo = new THREE.CylinderGeometry(0.04, 0.05, 1.1, 6);
    const addWireSpan = (x1, z1, x2, z2, yBase = 3.15) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const midX = (x1 + x2) * 0.5;
      const midZ = (z1 + z2) * 0.5;
      const ang = Math.atan2(x2 - x1, z2 - z1);

      const posts = Math.max(2, Math.round(len / 4.2));
      for (let i = 0; i <= posts; i++) {
        const t = i / posts;
        const p = new THREE.Mesh(postGeo, postMat);
        p.position.set(x1 + (x2 - x1) * t, yBase + 0.52, z1 + (z2 - z1) * t);
        g.add(p);
      }
      for (const hOff of [0.35, 0.68, 1.0]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, len), wireMat);
        w.position.set(midX, yBase + hOff, midZ);
        w.rotation.y = ang;
        g.add(w);
      }
    };

    addWireSpan(12.2 + ox, -1.8 + oz, 38.0 + ox, -1.8 + oz);
    addWireSpan(12.2 + ox, 21.8 + oz, 38.0 + ox, 21.8 + oz);
    addWireSpan(12.2 + ox, -1.8 + oz, 12.2 + ox, 5.6 + oz);
    addWireSpan(12.2 + ox, 14.4 + oz, 12.2 + ox, 21.8 + oz);

    // Subtle Gate Arch Laser Energy Strip (visual warning at top of gate)
    const archLaser = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 8.6), wireMat);
    archLaser.position.set(12.2 + ox, 3.46, 10.0 + oz);
    g.add(archLaser);

    this.fenceGroup = g;
    this.root.add(g);
  }

  _buildGuards() {
    const ox = this.ox;
    const oz = this.oz;
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x6f4324, roughness: 0.78 });
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3f4e3c, roughness: 0.85 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: 0x1e3a28, roughness: 0.55, metalness: 0.3 });
    const gunMat = new THREE.MeshStandardMaterial({ color: 0x181b22, metalness: 0.85, roughness: 0.28 });
    const badgeMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });

    const configs = [
      { id: 'guard1', name: 'النقيب عثمان', homeX: 14.5 + ox, homeZ: 6.4 + oz, dmg: 26, rate: 0.36, range: 42 },
      { id: 'guard2', name: 'الرقيب طارق',  homeX: 14.8 + ox, homeZ: 13.6 + oz, dmg: 54, rate: 0.85, range: 54 }
    ];

    for (const cfg of configs) {
      const g = new THREE.Group();
      g.position.set(cfg.homeX, 0.12, cfg.homeZ);
      g.visible = false;

      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.085, 0.82, 8), pantsMat);
      legL.position.set(-0.14, 0.42, 0);
      const legR = legL.clone();
      legR.position.x = 0.14;

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.64, 0.28), vestMat);
      torso.position.y = 1.12;
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.30), badgeMat);
      badge.position.set(0.12, 1.28, 0);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), skinMat);
      head.position.y = 1.62;
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.58), helmetMat);
      helmet.position.y = 1.66;

      const armPivot = new THREE.Group();
      armPivot.position.set(0.24, 1.28, 0.08);
      const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.78), gunMat);
      rifle.position.set(-0.08, -0.04, 0.36);
      const flash = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.tex.glowGold,
        color: 0xffcf6e,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      flash.position.set(-0.08, -0.04, 0.82);
      flash.scale.set(0.55, 0.55, 1);
      flash.visible = false;
      armPivot.add(rifle, flash);

      g.add(legL, legR, torso, badge, head, helmet, armPivot);
      this.root.add(g);

      this.guards.push({
        ...cfg,
        group: g,
        legL,
        legR,
        armPivot,
        flash,
        flashTimer: 0,
        fireCd: 0,
        patrolPhase: Math.random() * Math.PI * 2,
        muzzleWorld: new THREE.Vector3()
      });
    }
  }

  _buildSolarAndSupplyCrate() {
    const ox = this.ox;
    const oz = this.oz;
    const g = new THREE.Group();
    g.visible = false;

    const frameMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0x0f2d5c,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.35,
      metalness: 0.75,
      roughness: 0.16
    });

    // 4 Tilted Roof Solar Panels atop the Safe House Roof (y = 4.55)
    for (let i = 0; i < 4; i++) {
      const pGrp = new THREE.Group();
      pGrp.position.set(30.5 + ox + (i % 2) * 3.4, 4.78, 5.5 + oz + Math.floor(i / 2) * 8.5);
      pGrp.rotation.z = 0.28;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 3.6), frameMat);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.09, 3.45), panelMat);
      glass.position.y = 0.01;
      pGrp.add(frame, glass);
      g.add(pGrp);
    }

    // Courtyard Illuminated Tactical Supply Crate
    const crate = new THREE.Group();
    crate.position.set(22.2 + ox, 0.42, 4.2 + oz);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.72), new THREE.MeshStandardMaterial({ color: 0x2f4428, roughness: 0.72 }));
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.10, 0.76), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
    lid.position.y = 0.34;
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.78), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
    led.position.y = 0.24;
    crate.add(box, lid, led);
    g.add(crate);

    this.solarGroup = g;
    this.root.add(g);
  }

  _buildWeaponDisplayWall() {
    const ox = this.ox;
    const oz = this.oz;
    const wallGrp = new THREE.Group();
    // Mounted on the interior East wall of the Safe House bedroom facing West (-X)
    wallGrp.position.set(37.52 + ox, 2.05, 10.0 + oz);
    wallGrp.rotation.y = -Math.PI / 2;

    const boardMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.82, metalness: 0.25 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xd4a853, metalness: 0.72, roughness: 0.3 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const board = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.95, 0.08), boardMat);
    const trimTop = new THREE.Mesh(new THREE.BoxGeometry(4.48, 0.07, 0.12), frameMat);
    trimTop.position.y = 0.99;
    const trimBot = trimTop.clone();
    trimBot.position.y = -0.99;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.03, 0.11), ledMat);
    strip.position.y = 0.91;
    wallGrp.add(board, trimTop, trimBot, strip);

    const metalMat = new THREE.MeshStandardMaterial({ map: this.tex.gunMetal, metalness: 0.88, roughness: 0.24 });
    const woodMat = new THREE.MeshStandardMaterial({ map: this.tex.gunWood, roughness: 0.6 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.95, roughness: 0.12 });
    const oliveMat = new THREE.MeshStandardMaterial({ color: 0x354a2b, roughness: 0.65 });
    this.weaponWallMetalMats.push(metalMat, chromeMat);

    const slotSpecs = [
      { id: 'akm',     x: -1.45, y: 0.45, len: 0.92, h: 0.14, mat: metalMat, accent: woodMat },
      { id: 'deagle',  x: -0.25, y: 0.45, len: 0.38, h: 0.16, mat: chromeMat, accent: boardMat },
      { id: 'mp5',     x:  0.85, y: 0.45, len: 0.68, h: 0.15, mat: metalMat, accent: boardMat },
      { id: 'shotgun', x: -1.45, y: -0.05, len: 1.02, h: 0.12, mat: metalMat, accent: woodMat },
      { id: 'pkm',     x:  0.05, y: -0.05, len: 1.12, h: 0.22, mat: metalMat, accent: oliveMat },
      { id: 'sniper',  x: -0.95, y: -0.58, len: 1.28, h: 0.14, mat: metalMat, accent: ledMat },
      { id: 'rpg',     x:  1.05, y: -0.58, len: 1.20, h: 0.18, mat: oliveMat, accent: woodMat }
    ];

    for (const sp of slotSpecs) {
      const wg = new THREE.Group();
      wg.position.set(sp.x, sp.y, 0.10);
      const body = new THREE.Mesh(new THREE.BoxGeometry(sp.len * 0.56, sp.h, 0.06), sp.mat);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, sp.len * 0.52, 8), sp.mat);
      barrel.rotation.z = Math.PI / 2;
      barrel.position.set(sp.len * 0.36, sp.h * 0.15, 0);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(sp.len * 0.3, sp.h * 0.85, 0.055), sp.accent);
      stock.position.set(-sp.len * 0.36, -sp.h * 0.12, 0);
      wg.add(body, barrel, stock);
      wg.visible = sp.id === 'akm';
      wallGrp.add(wg);
      this.weaponWallSlots[sp.id] = wg;
    }

    this.root.add(wallGrp);
  }

  syncWeaponWall(weaponsObj, goldSkin = false) {
    if (!weaponsObj) return;
    for (const [k, meshGrp] of Object.entries(this.weaponWallSlots)) {
      meshGrp.visible = !!(weaponsObj[k] && weaponsObj[k].owned);
    }
    if (goldSkin) {
      for (const m of this.weaponWallMetalMats) {
        m.map = this.tex.gunKushGold;
        m.color.setHex(0xffdf80);
        m.needsUpdate = true;
      }
    }
  }

  syncVisuals() {
    for (const t of this.turrets) t.group.visible = !!this.upgrades[t.id];
    if (this.fenceGroup) this.fenceGroup.visible = !!this.upgrades.electricFence;
    for (const gd of this.guards) gd.group.visible = !!this.upgrades[gd.id];
    if (this.solarGroup) this.solarGroup.visible = !!this.upgrades.solarGrid;
  }

  startSiege({ onSub, onToast, weather }) {
    if (this.siege.active) {
      if (onToast) onToast('معركة حصار المنزل جارية بالفعل!', '#fde047');
      return false;
    }
    this.siege.active = true;
    this.siege.wave = 1;
    this.siege.baseHp = 100;
    this.siege.remainingToSpawn = 6;
    this.siege.spawnCd = 1.2;
    this.siege.siegeMonsters = [];

    if (weather && !weather.isNight()) weather.setTime(21.5);
    this.audio.play('wave_horn', { volume: 0.95 });
    this._syncSiegeHUD(0);
    if (onSub) onSub('🚨 حصار المنزل الآمن — الموجة 1/3', 'موجات الأصداء تزحف على منزلك في حي النصر مربع 26! دافع مع أبراج الرشاشات والحراس!', 5500);
    return true;
  }

  _syncSiegeHUD(aliveCount) {
    const pill = document.getElementById('base-siege-pill');
    if (!pill) return;
    if (!this.siege.active) {
      pill.style.display = 'none';
      return;
    }
    pill.style.display = 'block';
    const remTotal = aliveCount + this.siege.remainingToSpawn;
    const hpPct = Math.max(0, Math.round(this.siege.baseHp));
    pill.innerHTML = `🛡 حصار المنزل • الموجة <b>${this.siege.wave}/${this.siege.maxWaves}</b> • متبقٍ <b>${remTotal}</b> • سلامة البوابة <b>${hpPct}%</b>`;
  }

  update(dt, elapsed, { monsters, playerPos, addCashFn, onDamageMonster, onSub, onToast, combatOverhaul }) {
    const ox = this.ox;
    const oz = this.oz;
    const gatePosX = 12.2 + ox;
    const gatePosZ = 10.0 + oz;

    // 1. Solar Panel Passive Income (+45 CP every 25s!)
    if (this.upgrades.solarGrid) {
      this.solarTimer -= dt;
      if (this.solarTimer <= 0) {
        this.solarTimer = 25.0;
        if (addCashFn) addCashFn(45, '☀️ عائد الطاقة الشمسية للمنزل');
      }
    }

    // 2. Pulse Electric Fence Wires & Shock Nearby Monsters!
    if (this.upgrades.electricFence && this.fenceWireMat) {
      this.fenceWireMat.opacity = 0.62 + Math.sin(elapsed * 12) * 0.28;
      this.shockTick += dt;
      if (this.shockTick >= 0.45) {
        this.shockTick = 0;
        const b = this.safeHouse.bounds;
        for (const m of monsters.monsters) {
          if (m.dead) continue;
          const mx = m.mesh.position.x;
          const mz = m.mesh.position.z;
          const nearPerimeter = (mx >= b.minX - 2.6 && mx <= b.maxX + 2.2 && mz >= b.minZ - 2.6 && mz <= b.maxZ + 2.6);
          if (nearPerimeter) {
            const dmg = 14;
            const hitPt = m.mesh.position.clone().add(new THREE.Vector3(0, 1.2 * m.scale, 0));
            this.physics.spawnBurst(hitPt, 0x38bdf8, 8, 6.2);
            if (combatOverhaul) combatOverhaul.spawnDamageNumber(hitPt, dmg, { isHeavy: true });
            if (onDamageMonster) onDamageMonster(m, dmg, hitPt, new THREE.Vector3(b.minX + 4, 0, gatePosZ), 1.4);
          }
        }
      }
    }

    // 3. Automated Roof Sentry Turrets AI (Scan -> Lock -> Burst Fire!)
    for (const t of this.turrets) {
      if (!t.group.visible) continue;
      if (t.flashTimer > 0) {
        t.flashTimer -= dt;
        if (t.flashTimer <= 0) t.flash.visible = false;
      }
      if (t.fireCd > 0) t.fireCd -= dt;

      let bestM = null;
      let bestDist = 44.0;
      for (const m of monsters.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.mesh.position.x - t.group.position.x, m.mesh.position.z - t.group.position.z);
        if (d < bestDist) { bestDist = d; bestM = m; }
      }

      if (bestM) {
        t.sensorMat.color.setHex(0xff2a3c);
        const dx = bestM.mesh.position.x - t.group.position.x;
        const dz = bestM.mesh.position.z - t.group.position.z;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - t.headPivot.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        t.headPivot.rotation.y += THREE.MathUtils.clamp(diff, -5.5 * dt, 5.5 * dt);

        if (Math.abs(diff) < 0.24 && t.fireCd <= 0) {
          t.fireCd = 0.20;
          t.flash.visible = true;
          t.flashTimer = 0.05;
          t.flash.getWorldPosition(t.muzzleWorld);
          const hitPt = bestM.mesh.position.clone().add(new THREE.Vector3(0, 1.3 * bestM.scale, 0));
          this.physics.spawnTracer(t.muzzleWorld, hitPt, 0x38bdf8);
          this.audio.playSpatial('akm', playerPos ? playerPos.distanceTo(t.group.position) : 10, 48, 0.55);
          const dmg = 22;
          if (combatOverhaul) combatOverhaul.spawnDamageNumber(hitPt, dmg, {});
          if (onDamageMonster) onDamageMonster(bestM, dmg, hitPt, t.group.position, 0.35);
        }
      } else {
        t.sensorMat.color.setHex(0x38bdf8);
        t.scanAngle = -Math.PI / 2 + Math.sin(elapsed * 0.9) * 0.95;
        t.headPivot.rotation.y = THREE.MathUtils.lerp(t.headPivot.rotation.y, t.scanAngle, dt * 3);
      }
    }

    // 4. Armed Compound Guards AI (Patrol Courtyard & Shoot Approaching Monsters!)
    for (const gd of this.guards) {
      if (!gd.group.visible) continue;
      if (gd.flashTimer > 0) {
        gd.flashTimer -= dt;
        if (gd.flashTimer <= 0) gd.flash.visible = false;
      }
      if (gd.fireCd > 0) gd.fireCd -= dt;

      let bestM = null;
      let bestDist = gd.range;
      for (const m of monsters.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.mesh.position.x - gd.group.position.x, m.mesh.position.z - gd.group.position.z);
        if (d < bestDist) { bestDist = d; bestM = m; }
      }

      if (bestM) {
        const dx = bestM.mesh.position.x - gd.group.position.x;
        const dz = bestM.mesh.position.z - gd.group.position.z;
        gd.group.rotation.y = Math.atan2(dx, dz);
        gd.legL.rotation.x = THREE.MathUtils.lerp(gd.legL.rotation.x, 0, dt * 8);
        gd.legR.rotation.x = THREE.MathUtils.lerp(gd.legR.rotation.x, 0, dt * 8);

        if (gd.fireCd <= 0) {
          gd.fireCd = gd.rate;
          gd.flash.visible = true;
          gd.flashTimer = 0.055;
          gd.flash.getWorldPosition(gd.muzzleWorld);
          const hitPt = bestM.mesh.position.clone().add(new THREE.Vector3(0, 1.35 * bestM.scale, 0));
          this.physics.spawnTracer(gd.muzzleWorld, hitPt, 0xffcf6e);
          this.audio.playSpatial(gd.id === 'guard2' ? 'sniper' : 'akm', playerPos ? playerPos.distanceTo(gd.group.position) : 10, 46, 0.52);
          if (combatOverhaul) combatOverhaul.spawnDamageNumber(hitPt, gd.dmg, { isHeavy: gd.id === 'guard2' });
          if (onDamageMonster) onDamageMonster(bestM, gd.dmg, hitPt, gd.group.position, 0.45);
        }
      } else {
        // Calm Courtyard Patrol Sway
        gd.patrolPhase += dt * 0.9;
        const targetZ = gd.homeZ + Math.sin(gd.patrolPhase) * 1.8;
        const dz = targetZ - gd.group.position.z;
        gd.group.position.z += dz * Math.min(1, dt * 2.5);
        gd.group.rotation.y = -Math.PI / 2;
        const sw = Math.sin(elapsed * 4.5) * 0.25;
        gd.legL.rotation.x = sw;
        gd.legR.rotation.x = -sw;
      }
    }

    // 5. 3-Wave Safe House Siege Loop
    if (this.siege.active) {
      if (this.siege.gateHitCd > 0) this.siege.gateHitCd -= dt;

      // Spawn next siege monster on Share'a 105 outside the West gate
      if (this.siege.remainingToSpawn > 0) {
        this.siege.spawnCd -= dt;
        if (this.siege.spawnCd <= 0) {
          this.siege.spawnCd = this.siege.wave >= 3 ? 1.5 : 2.1;
          this.siege.remainingToSpawn--;
          const isFinalWarden = this.siege.wave === 3 && this.siege.remainingToSpawn === 0;
          const kind = isFinalWarden
            ? 'warden'
            : (this.siege.wave >= 2 && Math.random() < 0.45 ? 'mimic' : (this.siege.wave === 3 && Math.random() < 0.3 ? 'impostor' : 'stalker'));
          const sx = gatePosX - 24 - Math.random() * 14;
          const sz = gatePosZ + (Math.random() - 0.5) * 26;
          const safe = this.physics.resolveHorizontal(sx, sz, 0.9);
          const m = monsters.spawn(kind, safe.x, safe.z);
          m.isBaseSieger = true;
          this.siege.siegeMonsters.push(m);
          if (isFinalWarden && onSub) {
            onSub('⚠ قائد الحصار!', 'ظهر حارس عملاق يقود الموجة الأخيرة أمام بوابة منزلك — دمّره لحسم المعركة!', 4800);
          }
        }
      }

      // Check siege monsters attacking the West Gate!
      let aliveSiegers = 0;
      for (const m of this.siege.siegeMonsters) {
        if (m.dead) continue;
        aliveSiegers++;
        const dGate = Math.hypot(m.mesh.position.x - (gatePosX - 1.4), m.mesh.position.z - gatePosZ);
        if (dGate < 4.4 && this.siege.gateHitCd <= 0) {
          this.siege.gateHitCd = 1.4;
          this.siege.baseHp = Math.max(0, this.siege.baseHp - (m.kind === 'warden' ? 9 : 4));
          this.audio.play('gate_metal', { volume: 0.65, rate: 0.85 });
          this.physics.spawnBurst(new THREE.Vector3(gatePosX - 0.4, 1.4, gatePosZ), 0xffaa33, 8, 6);
        }
      }

      this._syncSiegeHUD(aliveSiegers);

      if (this.siege.baseHp <= 0) {
        this.siege.active = false;
        this._syncSiegeHUD(0);
        if (onToast) onToast('تضررت البوابة وتوقّف الحصار — طوّر أبراج الرشاشات وحاول مجدداً!', '#fca5a5');
        return;
      }

      if (this.siege.remainingToSpawn <= 0 && aliveSiegers === 0) {
        if (this.siege.wave < this.siege.maxWaves) {
          this.siege.wave++;
          this.siege.remainingToSpawn = 5 + this.siege.wave * 2;
          this.siege.spawnCd = 3.2;
          this.siege.baseHp = Math.min(100, this.siege.baseHp + 20);
          this.audio.play('wave_horn', { volume: 0.9 });
          if (addCashFn) addCashFn(220, `صدّ الموجة ${this.siege.wave - 1} من حصار المنزل`);
          if (onSub) onSub(`🚨 الموجة ${this.siege.wave}/3 قادمة!`, 'تمت تقوية البوابة +20% — استعد للموجة التالية أمام بوابة حي النصر!', 4200);
        } else {
          this.siege.active = false;
          this._syncSiegeHUD(0);
          this.audio.play('mission_complete', { volume: 1.0 });
          if (addCashFn) addCashFn(750, '🏆 انتصار كامل في حصار المنزل الآمن!');
          if (onSub) onSub('🏆 تم تأمين حي النصر مربع 26', 'نجحت قاعدتك الدفاعية في صدّ الحصار الكامل بنجاح (+750 CP)!', 5500);
        }
      }
    }
  }
}
