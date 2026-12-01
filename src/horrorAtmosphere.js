import * as THREE from 'three';
import { createContactShadowTexture } from './khartoumRealism.js';

// ==================== V34: PSYCHOLOGICAL HORROR ATMOSPHERE ENGINE ====================
// 1. Cascading Blackout Waves (قطوعات الكهرباء المتسلسلة — streetlights snap off down the street!)
// 2. Silent-Hill Proximity Radio Static & Flashlight/Headlight Flicker near Monsters & Mimics
// 3. Disguised Mimic Lurkers («الصدى المقلّد» — waves like a Sudanese civilian, shows green on radar, transforms!)
// 4. Midnight Driverless Ghost HiAce Bus («الحافلة الشبحية» — eerie cyan interior glow & rare midnight cache!)
// 5. Nighttime Abandoned Hazard-Blinker Cars + Hidden Kushite Time-Shift Sigils!

function addGlow(parent, tex, scale, x, y, z) {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sp.scale.set(scale, scale, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
  return sp;
}

const MIMIC_CALLS = [
  'صوت مألوف في الظلام: «يا أخوي.. تعال هنا سريع، عربيتي وقفت!»',
  'صوت ينادي من الزقاق: «يا زول.. أقف لي لحظة، ما تخليني وحدي!»',
  'صوت خافت وسط الضباب: «ساعدني يا طيب.. الطريق مقفول قدامي!»',
  'همس قريب على التردد: «أنا هنا جنب العمود.. تعال شوف!»'
];

export class HorrorAtmosphereManager {
  constructor(scene, physics, textures, monsters, audio, isMobile, callbacks) {
    this.scene = scene;
    this.physics = physics;
    this.tex = textures;
    this.monsters = monsters;
    this.audio = audio;
    this.isMobile = isMobile;
    this.cb = callbacks; // { addCash, addXp, showToast, showSub, flashScreen, isAuthHost, onMonstersChanged, onSupplyDrop, onTimeBoost }

    // 1. Cascading Blackout Wave State
    this.blackout = {
      active: false,
      timer: 0,
      waveRadius: 0,
      origin: new THREE.Vector3(),
      cooldown: 65,
      savedEmissive: []
    };

    // 2. Proximity Radio Static & Flicker State
    this.staticIntensity = 0;
    this._lastStaticOverlayOp = -1;
    this._baseFlashIntensity = 68;

    // 3. Disguised Mimic Lurkers
    this.mimicDecoys = []; // { root, armR, x, z, area, calledOut, revealed, respawnTimer }
    this._buildMimicDecoys();

    // 4. Midnight Driverless Ghost HiAce Bus
    this.ghostBus = this._buildGhostBus();
    this.ghostBusState = {
      active: false,
      routeIdx: 0,
      pos: new THREE.Vector3(),
      dir: 1,
      speed: 8.6,
      interceptTime: 0,
      cooldown: 35,
      whisperCd: 0
    };

    // 5. Nighttime Abandoned Hazard-Blinker Cars (4 atmospheric shoulders — zero road blockage!)
    this.abandonedCars = [];
    this._buildAbandonedHazardCars();

    // 6. Hidden Kushite Sigils (ONLY visible & collectable inside Time-Shift [T]!)
    this.kushSigils = [];
    this._buildHiddenKushSigils();

    this._lastPillTxt = '';
  }

  // ==================== A. DISGUISED MIMIC LURKERS («الصدى المقلّد») ====================
  _buildMimicDecoys() {
    // 6 dark street/alley shoulders across Khartoum (2 active simultaneously at night!)
    const spots = [
      { x: 215.5, z: 30,   area: 'حي النصر مربع 26',   reqOmd: false },
      { x: -9.8,  z: -62,  area: 'شارع النيل — السوق', reqOmd: false },
      { x: 186.0, z: -182, area: 'الخرطوم بحري — كوبر',reqOmd: false },
      { x: -46.0, z: 192,  area: 'حي الرياض',          reqOmd: false },
      { x: 194.5, z: 264,  area: 'شارع الستين',        reqOmd: false },
      { x: -242.0,z: -162, area: 'أم درمان القديمة',   reqOmd: true  }
    ];

    const robeMat = new THREE.MeshLambertMaterial({ color: 0xede8dc });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0x764723 });
    const emmaMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const eyeMat  = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const shadMat = new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.62, depthWrite: false });

    spots.forEach((sp) => {
      const root = new THREE.Group();
      root.position.set(sp.x, 0, sp.z);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.28, 1.36, 7), robeMat); body.position.y = 0.74;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), skinMat); head.position.y = 1.56;
      const emma = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.15, 8), emmaMat); emma.position.y = 1.68;
      // Right arm raised waving to lure player closer!
      const armPivot = new THREE.Group();
      armPivot.position.set(-0.26, 1.24, 0);
      const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.56, 6), robeMat);
      armMesh.position.y = 0.24;
      armPivot.add(armMesh);
      // Faint red eyes that only glint when player is very close!
      const eL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 5, 5), eyeMat); eL.position.set(-0.055, 1.58, 0.14);
      const eR = eL.clone(); eR.position.x = 0.055;
      eL.visible = false; eR.visible = false;
      const shad = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), shadMat); shad.rotation.x = -Math.PI / 2; shad.position.y = 0.04;

      root.add(body, head, emma, armPivot, eL, eR, shad);
      root.visible = false;
      this.scene.add(root);

      this.mimicDecoys.push({
        ...sp,
        root,
        armPivot,
        eL,
        eR,
        active: false,
        calledOut: false,
        respawnTimer: 0
      });
    });
  }

  getDisguisedMimicDots() {
    const out = [];
    for (let i = 0; i < this.mimicDecoys.length; i++) {
      const d = this.mimicDecoys[i];
      if (d.active && d.root.visible) out.push({ x: d.x, z: d.z });
    }
    return out;
  }

  // ==================== B. MIDNIGHT DRIVERLESS GHOST HIACE BUS («الحافلة الشبحية») ====================
  _buildGhostBus() {
    const g = new THREE.Group();
    const hullMat = new THREE.MeshLambertMaterial({ color: 0x9fb4c7, transparent: true, opacity: 0.78 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });
    const glassMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.34, side: THREE.DoubleSide });
    const wheelMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });

    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.78, 5.1), hullMat); lower.position.y = 0.76;
    const roof  = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 4.7), hullMat); roof.position.y = 1.98;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.18, 5.14), stripeMat); stripe.position.y = 0.96;
    const windF = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 0.76), glassMat); windF.position.set(0, 1.52, 2.48); windF.rotation.x = -0.22;
    const winL  = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.68), glassMat); winL.position.set(0.98, 1.54, -0.1); winL.rotation.y = Math.PI / 2;
    const winR  = winL.clone(); winR.position.x = -0.98; winR.rotation.y = -Math.PI / 2;
    g.add(lower, roof, stripe, windF, winL, winR);

    // 4 wheels
    [[-0.98, 1.52], [0.98, 1.52], [-0.98, -1.52], [0.98, -1.52]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 10), wheelMat);
      w.rotation.z = Math.PI / 2; w.position.set(wx, 0.38, wz);
      g.add(w);
    });

    // Flickering Eerie Cyan Interior Glow & Pulsing Amber Hazard Blinkers!
    const cabinGlow = addGlow(g, this.tex.glowCyan, 6.2, 0, 1.48, 0);
    const hlL = addGlow(g, this.tex.glowCyan, 3.6, -0.74, 0.78, 2.65);
    const hlR = addGlow(g, this.tex.glowCyan, 3.6,  0.74, 0.78, 2.65);
    const haz1 = addGlow(g, this.tex.glowGold, 2.4, -0.82, 0.80, -2.62);
    const haz2 = addGlow(g, this.tex.glowGold, 2.4,  0.82, 0.80, -2.62);

    g.visible = false;
    this.scene.add(g);
    return { root: g, cabinGlow, hlL, hlR, haz1, haz2 };
  }

  getGhostBusPos() {
    return (this.ghostBusState.active && this.ghostBus.root.visible) ? this.ghostBusState.pos : null;
  }

  // ==================== C. NIGHTTIME ABANDONED HAZARD-BLINKER CARS ====================
  _buildAbandonedHazardCars() {
    // 4 eerie wrecked/abandoned roadside cars parked strictly on wide shoulders/plazas (zero traffic conflict!)
    const spots = [
      { x: 13.5,  z: -32,  ry: 0.25 },    // Nile Street East Shoulder
      { x: 215.0, z: -38,  ry: -0.2 },    // Al-Nasr / Souq 6 Shoulder
      { x: 14.5,  z: 148,  ry: 0.35 },    // Africa St / Burri Corner
      { x: 186.5, z: -215, ry: -0.3 }     // Bahri Industrial Shoulder
    ];
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x2c3340 });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x111318 });

    spots.forEach((sp) => {
      const g = new THREE.Group();
      g.position.set(sp.x, 0, sp.z);
      g.rotation.y = sp.ry;
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.72, 4.1), bodyMat); chassis.position.y = 0.56;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 1.9), darkMat); cab.position.set(0, 1.16, -0.15);
      // Left driver door flung wide open in panic!
      const openDoor = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 1.25), bodyMat);
      openDoor.position.set(1.28, 0.68, 0.22);
      openDoor.rotation.y = -0.95;
      g.add(chassis, cab, openDoor);

      const hFL = addGlow(g, this.tex.glowGold, 2.2, -0.78, 0.66, 2.12);
      const hFR = addGlow(g, this.tex.glowGold, 2.2,  0.78, 0.66, 2.12);
      const hRL = addGlow(g, this.tex.glowRed,  2.0, -0.78, 0.68, -2.12);
      const hRR = addGlow(g, this.tex.glowRed,  2.0,  0.78, 0.68, -2.12);

      g.visible = false;
      this.scene.add(g);
      this.abandonedCars.push({ root: g, blinkers: [hFL, hFR, hRL, hRR], x: sp.x, z: sp.z });
    });
  }

  // ==================== D. HIDDEN KUSHITE TIME-SHIFT SIGILS (VISIBLE ONLY IN [T] DIMENSION!) ====================
  _buildHiddenKushSigils() {
    const spots = [
      { x: 215,  z: -6,   name: 'ختم كوش — حي النصر مربع 26', lore: '«الأصداء لا تخاف الرصاص.. بل تخاف النور القديم.»' },
      { x: 26,   z: -164, name: 'ختم كوش — حديقة المتحف القومي', lore: '«تحت التقاء النيلين تنبض بوابة مروي المنسية.»' },
      { x: -16,  z: -232, name: 'ختم كوش — ساحة برج الفاتح', lore: '«عند تمام 00:00 يتطابق الصدى مع صوت من ناداك.»' },
      { x: 0,    z: 300,  name: 'ختم كوش — قوس الساحة الخضراء', lore: '«إذاعة المقرن لم تتوقف.. إنها تبث من البُعد الآخر.»' },
      { x: -260, z: -150, name: 'ختم كوش — أم درمان القديمة', lore: '«احفظ الذاكرة السودانية.. فهي المفتاح لإغلاق الصدع.»' }
    ];

    const ringMat = new THREE.MeshBasicMaterial({ color: 0xf5b942, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    spots.forEach((sp) => {
      const g = new THREE.Group();
      g.position.set(sp.x, 0.14, sp.z);
      const r1 = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.75, 24), ringMat); r1.rotation.x = -Math.PI / 2;
      const r2 = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.9, 6), ringMat); r2.rotation.x = -Math.PI / 2; r2.position.y = 0.04;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), coreMat); orb.position.y = 1.15;
      addGlow(g, this.tex.glowGold, 5.2, 0, 1.2, 0);
      g.add(r1, r2, orb);
      g.visible = false;
      this.scene.add(g);

      this.kushSigils.push({ ...sp, root: g, orb, collected: false });
    });
  }

  // ==================== E. TRIGGER CASCADING BLACKOUT WAVE! ====================
  triggerBlackout(originPos, duration = 22, cityDensity = null) {
    if (this.blackout.active) return;
    this.blackout.active = true;
    this.blackout.timer = duration;
    this.blackout.waveRadius = 1.0;
    this.blackout.origin.copy(originPos);
    this.blackout.cooldown = 115 + Math.random() * 45;

    if (cityDensity && Array.isArray(cityDensity.nightMaterials)) {
      this.blackout.savedEmissive = cityDensity.nightMaterials.map((m) => m.emissiveIntensity);
    }

    this.audio.playBreakerShutoff?.();
    this.cb.flashScreen?.('rgba(5, 8, 18, 0.55)');
    this.cb.showSub?.(
      'انقطاع كهربائي شامل — 00:00',
      'انطفأت محولات الكهرباء في الخرطوم بالتتابع! اعتمد على كشافك وأنوار مركبتك وانتبه لتشويش اللاسلكي!',
      5600,
      true
    );
    this._syncHorrorPill('⚡ انقطاع كهربائي شامل — الظلام يبتلع الشوارع!');
  }

  _endBlackout(cityDensity) {
    if (!this.blackout.active) return;
    this.blackout.active = false;
    this.blackout.timer = 0;
    if (cityDensity) {
      cityDensity._lastNightBlend = -1; // Forces clean smooth restoration of window emissives & streetlights!
    }
    this.audio.playPowerRestore?.();
    this.cb.showToast?.('عادت الكهرباء إلى أعمدة الشوارع في الخرطوم', '#fde047');
    this._syncHorrorPill('');
  }

  _syncHorrorPill(txt) {
    const el = document.getElementById('horror-pill');
    if (!el) return;
    if (txt === this._lastPillTxt) return;
    this._lastPillTxt = txt;
    if (!txt) {
      el.style.display = 'none';
    } else {
      el.style.display = 'block';
      el.textContent = txt;
    }
  }

  // ==================== F. MAIN FRAME UPDATE ====================
  update(dt, elapsed, focusPos, { isNight, weather, worldRefs, cityDensity, hemiLight, flashlight, headlight, timeShiftActive, allowHorror = true }) {
    if (!allowHorror) {
      this.audio.setHorrorStatic?.(0);
      this._setStaticVisual(0);
      this._syncHorrorPill('');
      return;
    }

    // 1. CASCADING BLACKOUT WAVE (Sweeps across streetlights & dims the city grid!)
    if (this.blackout.active) {
      this.blackout.timer -= dt;
      this.blackout.waveRadius += 105 * dt; // 105 m/s dramatic cascading power outage wave!

      if (worldRefs && worldRefs.allLamps) {
        const ox = this.blackout.origin.x;
        const oz = this.blackout.origin.z;
        const rSq = this.blackout.waveRadius * this.blackout.waveRadius;
        for (let i = 0; i < worldRefs.allLamps.length; i++) {
          const b = worldRefs.allLamps[i].bulb;
          if (!b || !b.visible) continue;
          const dSq = (b.position.x - ox) ** 2 + (b.position.z - oz) ** 2;
          if (dSq <= rSq) b.visible = false;
        }
      }
      if (cityDensity) {
        const dimFactor = Math.max(0.08, 1.0 - this.blackout.waveRadius / 180);
        for (let i = 0; i < cityDensity.nightMaterials.length; i++) {
          cityDensity.nightMaterials[i].emissiveIntensity = 0.06 * dimFactor;
        }
        if (this.blackout.waveRadius > 55) {
          for (let i = 0; i < cityDensity.nightOnlyMeshes.length; i++) {
            cityDensity.nightOnlyMeshes[i].visible = false;
          }
        }
      }
      if (hemiLight) hemiLight.intensity = Math.min(hemiLight.intensity, 0.34);

      if (this.blackout.timer <= 0 || !isNight) {
        this._endBlackout(cityDensity);
      }
    } else if (isNight) {
      this.blackout.cooldown -= dt;
      // Auto-trigger cascading blackout organically around midnight hours!
      const h = weather ? weather.timeHours : 22;
      const isDeepMidnight = (h >= 22.5 || h <= 3.5);
      if (this.blackout.cooldown <= 0 && isDeepMidnight) {
        this.triggerBlackout(focusPos, 20, cityDensity);
      }
    }

    // 2. DISGUISED MIMIC LURKERS («الصدى المقلّد»)
    let activeMimics = 0;
    for (let i = 0; i < this.mimicDecoys.length; i++) {
      if (this.mimicDecoys[i].active) activeMimics++;
    }
    for (let i = 0; i < this.mimicDecoys.length; i++) {
      const m = this.mimicDecoys[i];
      if (m.respawnTimer > 0) m.respawnTimer -= dt;

      if (!isNight || (m.reqOmd && !this.physics.omdurmanUnlocked)) {
        m.active = false;
        m.root.visible = false;
        continue;
      }

      const d = Math.hypot(focusPos.x - m.x, focusPos.z - m.z);
      // Activate up to 2 disguised Mimics nearby (between 42m and 190m away)
      if (!m.active && activeMimics < 2 && m.respawnTimer <= 0 && d > 42 && d < 190) {
        m.active = true;
        m.calledOut = false;
        activeMimics++;
      }

      if (!m.active) {
        m.root.visible = false;
        continue;
      }

      m.root.visible = d < (this.isMobile ? 140 : 220);
      if (m.root.visible) {
        // Face player & wave eerily
        m.root.rotation.y = Math.atan2(focusPos.x - m.x, focusPos.z - m.z);
        m.armPivot.rotation.z = 0.25 + Math.sin(elapsed * 4.5 + i) * 0.42;
        const eyesOn = d < 20;
        m.eL.visible = eyesOn;
        m.eR.visible = eyesOn;
      }

      // Lure callout when player approaches within 36m
      if (!m.calledOut && d < 36) {
        m.calledOut = true;
        this.audio.play('radio_beep', { volume: 0.45 });
        this.cb.showSub?.('نداء استغاثة غريب', MIMIC_CALLS[i % MIMIC_CALLS.length], 4500, true);
      }

      // Reveal & Transform into fast Impostor Monster when player gets within 12m!
      if (d < 12.0) {
        m.active = false;
        m.root.visible = false;
        m.respawnTimer = 95;
        this.audio.playMimicReveal?.();
        this.cb.flashScreen?.('rgba(220, 38, 38, 0.55)');
        this.cb.showToast?.('⚠ كان صدىً مقلّداً! لا تثق بأي صوت في الظلام!', '#f87171');

        // Snap off any streetlamp directly above the Mimic!
        if (worldRefs && worldRefs.allLamps) {
          for (let li = 0; li < worldRefs.allLamps.length; li++) {
            const lb = worldRefs.allLamps[li].bulb;
            if (lb && Math.hypot(lb.position.x - m.x, lb.position.z - m.z) < 28) lb.visible = false;
          }
        }
        if (this.cb.isAuthHost?.() && this.monsters.monsters.length < 13) {
          this.monsters.spawn('impostor', m.x, m.z);
          this.cb.onMonstersChanged?.();
        }
      }
    }

    // 3. SILENT-HILL PROXIMITY RADIO STATIC & LIGHT FLICKER (Monitors Monsters + Disguised Mimics!)
    let nearestThreat = 999;
    for (let i = 0; i < this.monsters.monsters.length; i++) {
      const m = this.monsters.monsters[i];
      if (m.dead) continue;
      const d = Math.hypot(focusPos.x - m.mesh.position.x, focusPos.z - m.mesh.position.z);
      if (d < nearestThreat) nearestThreat = d;
    }
    for (let i = 0; i < this.mimicDecoys.length; i++) {
      const mc = this.mimicDecoys[i];
      if (!mc.active) continue;
      const d = Math.hypot(focusPos.x - mc.x, focusPos.z - mc.z);
      if (d < nearestThreat) nearestThreat = d;
    }

    const staticRange = isNight ? 36 : 20;
    const rawLevel = nearestThreat < staticRange ? Math.pow(1 - nearestThreat / staticRange, 1.35) : 0;
    this.staticIntensity = THREE.MathUtils.lerp(this.staticIntensity, rawLevel, Math.min(1, dt * 6));
    this.audio.setHorrorStatic?.(this.staticIntensity);
    this._setStaticVisual(this.staticIntensity);

    // Subtle eerie electrical flicker on flashlight & car headlights when a threat is dangerously close (< 18m)!
    if (nearestThreat < 18 && isNight) {
      const flk = (Math.sin(elapsed * 37) * Math.sin(elapsed * 19.3)) > 0.62 ? 0.28 : 1.0;
      if (flashlight && flashlight.intensity > 1) flashlight.intensity *= flk;
      if (headlight && headlight.intensity > 1) headlight.intensity *= (flk < 1 ? 0.55 : 1.0);
    }

    // 4. MIDNIGHT DRIVERLESS GHOST HIACE BUS («الحافلة الشبحية»)
    const gb = this.ghostBusState;
    if (!isNight) {
      gb.active = false;
      this.ghostBus.root.visible = false;
    } else if (!gb.active) {
      gb.cooldown -= dt;
      if (gb.cooldown <= 0) {
        const routes = [
          { axis: 'x', lane: 9.0,   min: 18,   max: 220, name: 'كبري المنشية وشارع الفيحاء' },
          { axis: 'z', lane: 0.0,   min: -195, max: 75,  name: 'شارع النيل المظلم' },
          { axis: 'x', lane: 247.0, min: -110, max: 165, name: 'شارع عبيد ختم' }
        ];
        gb.routeIdx = Math.floor(Math.random() * routes.length);
        const r = routes[gb.routeIdx];
        gb.route = r;
        gb.active = true;
        gb.interceptTime = 0;
        gb.dir = Math.random() < 0.5 ? 1 : -1;
        const startVal = gb.dir > 0 ? r.min : r.max;
        if (r.axis === 'x') {
          gb.pos.set(startVal, 0, r.lane);
          this.ghostBus.root.rotation.y = gb.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          gb.pos.set(r.lane, 0, startVal);
          this.ghostBus.root.rotation.y = gb.dir > 0 ? 0 : Math.PI;
        }
        this.ghostBus.root.position.copy(gb.pos);
        this.ghostBus.root.visible = true;
        this.cb.showToast?.(`👻 رُصدت الحافلة الشبحية بدون سائق في ${r.name}! اعترضها لمكافأة نادرة!`, '#7dd3fc');
      }
    } else {
      const r = gb.route;
      if (r.axis === 'x') {
        gb.pos.x += gb.dir * gb.speed * dt;
        if ((gb.dir > 0 && gb.pos.x > r.max) || (gb.dir < 0 && gb.pos.x < r.min)) {
          gb.active = false; this.ghostBus.root.visible = false; gb.cooldown = 75;
        }
      } else {
        gb.pos.z += gb.dir * gb.speed * dt;
        if ((gb.dir > 0 && gb.pos.z > r.max) || (gb.dir < 0 && gb.pos.z < r.min)) {
          gb.active = false; this.ghostBus.root.visible = false; gb.cooldown = 75;
        }
      }

      if (gb.active) {
        this.ghostBus.root.position.copy(gb.pos);
        this.ghostBus.cabinGlow.scale.setScalar(5.5 + Math.sin(elapsed * 22) * 1.4);
        const hazOn = Math.sin(elapsed * 7.5) > 0;
        this.ghostBus.haz1.visible = hazOn;
        this.ghostBus.haz2.visible = hazOn;

        const dBus = Math.hypot(focusPos.x - gb.pos.x, focusPos.z - gb.pos.z);
        if (gb.whisperCd > 0) gb.whisperCd -= dt;
        if (dBus < 30 && gb.whisperCd <= 0) {
          gb.whisperCd = 8.5;
          this.audio.playGhostBusWhisper?.();
        }
        if (dBus < 10.5) {
          gb.interceptTime += dt;
          if (!this.blackout.active) this._syncHorrorPill(`👻 اعتراض الحافلة الشبحية... ${Math.min(100, Math.round((gb.interceptTime / 2.0) * 100))}%`);
          if (gb.interceptTime >= 2.0) {
            gb.active = false;
            this.ghostBus.root.visible = false;
            gb.cooldown = 95;
            if (!this.blackout.active) this._syncHorrorPill('');
            this.audio.play('mission_complete', { volume: 0.9 });
            this.cb.flashScreen?.('rgba(56, 189, 248, 0.42)');
            this.cb.addCash?.(450, 'اعترضت الحافلة الشبحية — كنز منتصف الليل!');
            this.cb.addXp?.(220);
            this.cb.onSupplyDrop?.();
            this.cb.onTimeBoost?.();
            if (Math.random() < 0.35 && this.cb.isAuthHost?.() && this.monsters.monsters.length < 11) {
              this.monsters.spawn('stalker', gb.pos.x + 5, gb.pos.z + 4);
              this.monsters.spawn('mimic', gb.pos.x - 5, gb.pos.z - 4);
              this.cb.onMonstersChanged?.();
              this.cb.showToast?.('اختفت الحافلة الشبحية وتركت كميناً من الأصداء!', '#f87171');
            }
          }
        } else if (gb.interceptTime > 0) {
          gb.interceptTime = Math.max(0, gb.interceptTime - dt * 0.6);
          if (gb.interceptTime === 0 && !this.blackout.active) this._syncHorrorPill('');
        }
      }
    }

    // 5. ABANDONED NIGHTTIME HAZARD-BLINKER CARS
    const hazBlink = Math.sin(elapsed * 6.5) > 0;
    const maxCarSq = (this.isMobile ? 140 : 240) ** 2;
    for (let i = 0; i < this.abandonedCars.length; i++) {
      const ac = this.abandonedCars[i];
      const vis = isNight && ((focusPos.x - ac.x) ** 2 + (focusPos.z - ac.z) ** 2 < maxCarSq);
      ac.root.visible = vis;
      if (vis) {
        for (let b = 0; b < ac.blinkers.length; b++) ac.blinkers[b].visible = hazBlink;
      }
    }

    // 6. HIDDEN KUSHITE TIME-SHIFT SIGILS (Materialize ONLY in Time-Shift [T]!)
    for (let i = 0; i < this.kushSigils.length; i++) {
      const sg = this.kushSigils[i];
      if (sg.collected) { sg.root.visible = false; continue; }
      sg.root.visible = !!timeShiftActive;
      if (timeShiftActive) {
        sg.orb.rotation.y = elapsed * 2.6;
        sg.orb.position.y = 1.15 + Math.sin(elapsed * 3.8 + i) * 0.22;
        if (Math.hypot(focusPos.x - sg.x, focusPos.z - sg.z) < 4.5) {
          sg.collected = true;
          sg.root.visible = false;
          this.audio.play('perk_drink', { volume: 0.9 });
          this.cb.addCash?.(300, `كشفت ${sg.name}`);
          this.cb.addXp?.(160);
          this.cb.showSub?.(sg.name, sg.lore, 5600, false);
        }
      }
    }
  }

  _setStaticVisual(lvl) {
    const el = document.getElementById('horror-static-overlay');
    if (!el) return;
    const op = lvl > 0.05 ? Number((lvl * 0.42).toFixed(2)) : 0;
    if (op !== this._lastStaticOverlayOp) {
      this._lastStaticOverlayOp = op;
      el.style.opacity = String(op);
    }
  }
}
