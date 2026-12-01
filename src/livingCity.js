import * as THREE from 'three';
import { makeArabicSignTexture, createContactShadowTexture } from './khartoumRealism.js';

// ==================== V23 PHASE 3: LIVING KHARTOUM STREET LIFE ENGINE ====================
// 1. Organized White Dashed Road Lane Markings across ALL Greater Khartoum Arterials (1 Draw Call!)
// 2. 3 Living Sudanese Bus Stations (مواقف المواصلات: جاكسون، كوبر بحري، حي النصر 105)
// 3. Extra Daytime Sudanese Sidewalk Pedestrians across New Districts (Shelter automatically at Night!)
// 4. Nighttime Curfew Checkpoints & Dynamic 3-Star Pursuit/Chase System (الحواجز الليلية والمطاردات!)

function addGlow(parent, tex, scale, x, y, z) {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sp.scale.set(scale, scale, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
  return sp;
}

export class LivingCityManager {
  constructor(scene, physics, textures, monsters, audio, isMobile, callbacks) {
    this.scene = scene;
    this.physics = physics;
    this.tex = textures;
    this.monsters = monsters;
    this.audio = audio;
    this.isMobile = isMobile;
    this.cb = callbacks; // { addCash, addXp, showToast, showSub, isAuthHost, onMonstersChanged }

    this.peds = [];
    this.checkpoints = [];
    this.busStationGroups = [];

    // Dynamic Night Pursuit / Chase State (0..3 Stars)
    this.pursuitLevel = 0;
    this.pursuitTimer = 0;
    this.pursuitSpawnCd = 0;
    this._lastPursuitTxt = '';
    this._lastLodTick = 0;

    this.mats = {
      lineWhite: new THREE.MeshBasicMaterial({ color: 0xf1f5f9 }),
      steel:     new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.75 }),
      roofBlue:  new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.52, metalness: 0.35 }),
      sandbag:   new THREE.MeshStandardMaterial({ color: 0xb09872, roughness: 0.92 }),
      barrier:   new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 }),
      busWhite:  new THREE.MeshStandardMaterial({ color: 0xe8ecf2, roughness: 0.32, metalness: 0.45 }),
      busStripe: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 }),
      glass:     new THREE.MeshStandardMaterial({ color: 0x0f1c2e, roughness: 0.1, metalness: 0.9 }),
      tire:      new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.92 }),
      amberGlow: new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
      redGlow:   new THREE.MeshBasicMaterial({ color: 0xef4444 }),
      shadow:    new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.65, depthWrite: false })
    };

    this._buildOrganizedRoadMarkings();
    this._buildThreeSudaneseBusStations();
    this._buildExtraSidewalkPedestrians();
    this._buildNightCurfewCheckpoints();
  }

  // ==================== 1. ORGANIZED CITY ROAD LANE MARKINGS (1 INSTANCED DRAW CALL!) ====================
  _buildOrganizedRoadMarkings() {
    const dashes = [];
    const addLineZ = (x, z0, z1, step = 12) => {
      for (let z = z0; z <= z1; z += step) dashes.push([x, z, 0]);
    };
    const addLineX = (z, x0, x1, step = 12) => {
      for (let x = x0; x <= x1; x += step) dashes.push([x, z, Math.PI / 2]);
    };

    // Major North-South & East-West Greater Khartoum Arterials
    addLineZ(0,    -196, 230, 12);   // Nile Street & Africa Street
    addLineZ(228,  -104, 118, 12);   // Share'a 105 (Souq 6 -> Al-Nasr -> Um Dom)
    addLineZ(184,   154, 366, 12);   // Share'a Al-Sitteen
    addLineZ(324,    68, 286, 12);   // Soba – Mamoura Southern Ring
    addLineZ(202,  -384,-118, 12);   // Bahri Maouna Ave -> Shambat
    addLineZ(-58,   130, 232, 12);   // Riyadh Mashtal Ave
    addLineZ(-254, -372,-192, 12);   // Omdurman North Ave
    addLineZ(-254, -108,  22, 12);   // Mohandeseen Ave

    addLineX(9,      16, 218, 12);   // Al-Manshiya Bridge & Al-Fayhaa Blvd
    addLineX(57,    240, 332, 12);   // Soba Link Road East
    addLineX(135,    16, 168, 12);   // Burri Fairground Road
    addLineX(247,  -118, 168, 12);   // Obeid Khatim Blvd
    addLineX(294,   194, 320, 12);   // Al-Mamoura Main Road
    addLineX(-308,  214, 408, 12);   // Al-Safia & Kafouri Road
    addLineX(-219,   14, 194, 12);   // Mak Nimr Bridge
    addLineX(-339, -234, 194, 14);   // Shambat Bridge

    const geo = new THREE.PlaneGeometry(0.42, 4.8);
    const inst = new THREE.InstancedMesh(geo, this.mats.lineWhite, dashes.length);
    const d = new THREE.Object3D();
    for (let i = 0; i < dashes.length; i++) {
      const [x, z, ry] = dashes[i];
      d.position.set(x, 0.045, z);
      d.rotation.set(-Math.PI / 2, 0, ry);
      d.updateMatrix();
      inst.setMatrixAt(i, d.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    this.scene.add(inst);
  }

  // ==================== 2. THREE LIVING SUDANESE BUS STATIONS (مواقف المواصلات الحية) ====================
  _buildParkedBus(parent, lx, lz, ry, isAmjad = false) {
    const g = new THREE.Group();
    g.position.set(lx, 0, lz);
    g.rotation.y = ry;
    const w = isAmjad ? 1.55 : 2.0;
    const h = isAmjad ? 1.3 : 1.45;
    const l = isAmjad ? 3.5 : 4.9;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), this.mats.busWhite);
    body.position.y = h * 0.5 + 0.34;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.2, l + 0.04), this.mats.busStripe);
    stripe.position.y = 0.85;
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.85, 0.55), this.mats.glass);
    wind.position.set(0, h * 0.68 + 0.3, l * 0.5 + 0.02);
    const shad = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.0, l + 1.0), this.mats.shadow);
    shad.rotation.x = -Math.PI / 2; shad.position.y = 0.04;
    g.add(body, stripe, wind, shad);
    parent.add(g);
  }

  _buildThreeSudaneseBusStations() {
    // Carefully positioned strictly on wide plazas/sidewalks (ZERO road blockage!)
    const stations = [
      { x: 24,  z: -56,  rotY: 0,            title: 'موقف جاكسون • السوق العربي', sub: 'حافلات: شرق النيل • بحري • أم درمان • الرياض', bg: '#0c3b6e' },
      { x: 178, z: -158, rotY: Math.PI / 2,  title: 'موقف كوبر • الخرطوم بحري',   sub: 'حافلات: شمبات • الصافية • كافوري • المقرن',   bg: '#0b4a2b' },
      { x: 211, z: 22,   rotY: Math.PI / 2,  title: 'موقف حي النصر • شارع 105',    sub: 'حافلات: سوق ستة • المنشية • سوبا • أم دوم',   bg: '#7c2d12' }
    ];

    stations.forEach((st) => {
      const grp = new THREE.Group();
      grp.position.set(st.x, 0, st.z);
      grp.rotation.y = st.rotY;

      // Shaded Passenger Canopy Shelter
      const roof = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.24, 3.6), this.mats.roofBlue);
      roof.position.set(0, 3.35, -1.6);
      [-4.6, 0, 4.6].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.3, 6), this.mats.steel);
        post.position.set(px, 1.65, -2.8);
        grp.add(post);
      });
      const bench = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.48, 0.65), this.mats.steel);
      bench.position.set(0, 0.45, -2.4);

      const sTex = makeArabicSignTexture(st.title, st.sub, { bg: st.bg, border: '#fde047', w: 512, h: 130 });
      const board = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.7), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide }));
      board.position.set(0, 4.2, -0.1);

      // Parked HiAce Minibus & Amjad Van waiting neatly in the bay!
      this._buildParkedBus(grp, -3.2, 2.2, Math.PI / 2, false);
      this._buildParkedBus(grp,  3.2, 2.2, Math.PI / 2, true);

      grp.add(roof, bench, board);
      this.scene.add(grp);
      this.busStationGroups.push({ cx: st.x, cz: st.z, group: grp, radius: 220 });
      this.physics.addBox(st.x, st.z, 10.6, 4.2);
    });
  }

  // ==================== 3. EXTRA DAYTIME SUDANESE SIDEWALK PEDESTRIANS ====================
  _buildExtraSidewalkPedestrians() {
    const routes = [
      // Safe sidewalk patrols strictly off all asphalt road corridors
      { x1: 215, z1: -26, x2: 215, z2: 12,  col: 0xf4f1ea }, // Al-Nasr West Sidewalk
      { x1: 240, z1: -26, x2: 240, z2: 24,  col: 0x2563eb }, // Al-Nasr East Sidewalk
      { x1: 28,  z1: 122, x2: 72,  z2: 122, col: 0x059669 }, // Burri Sidewalk
      { x1: -44, z1: 148, x2: -44, z2: 204, col: 0xf5f5f4 }, // Al-Riyadh Sidewalk
      { x1: -26, z1: 274, x2: 26,  z2: 274, col: 0xd97706 }, // Green Square Park
      { x1: -24, z1: 298, x2: 24,  z2: 298, col: 0x7c3aed }, // Green Square Arch Walk
      { x1: 196, z1: 174, x2: 196, z2: 226, col: 0xf4f1ea }, // Share'a Al-Sitteen East Sidewalk
      { x1: 244, z1: 278, x2: 298, z2: 278, col: 0x0ea5e9 }, // Al-Mamoura Sidewalk
      { x1: 326, z1: -294,x2: 364, z2: -294,col: 0x10b981 }, // Kafouri Park
      { x1: 186, z1: -148,x2: 186, z2: -206,col: 0xf5f5f4 }  // Bahri Sidewalk
    ];

    const skinMat = new THREE.MeshLambertMaterial({ color: 0x784824 });
    routes.forEach((rt, idx) => {
      const root = new THREE.Group();
      const bodyMat = new THREE.MeshLambertMaterial({ color: rt.col });
      const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.32, 7), bodyMat);
      robe.position.y = 0.72;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), skinMat);
      head.position.y = 1.54;
      const emma = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 8), new THREE.MeshLambertMaterial({ color: idx % 2 === 0 ? 0xffffff : 0xd97706 }));
      emma.position.y = 1.66;
      const shad = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), this.mats.shadow);
      shad.rotation.x = -Math.PI / 2; shad.position.y = 0.04;
      root.add(robe, head, emma, shad);
      root.position.set(rt.x1, 0, rt.z1);
      this.scene.add(root);

      this.peds.push({
        root,
        x1: rt.x1, z1: rt.z1, x2: rt.x2, z2: rt.z2,
        to2: true,
        speed: 1.45 + (idx % 4) * 0.22,
        phase: idx * 1.3
      });
    });
  }

  // ==================== 4. NIGHTTIME CURFEW CHECKPOINTS & DYNAMIC PURSUIT SYSTEM ====================
  _buildNightCurfewCheckpoints() {
    // Placed with a wide 10m central drive-through slalom gap so vehicles NEVER snag!
    const spots = [
      { id: 'cp_manshiya', name: 'حاجز كبري المنشية الليلي', x: 144, z: 9,    rotY: Math.PI / 2 },
      { id: 'cp_africa',   name: 'حاجز شارع أفريقيا الليلي', x: 0,   z: 124,  rotY: 0 },
      { id: 'cp_bahri',    name: 'حاجز كوبر — بحري الليلي',   x: 202, z: -162, rotY: 0 }
    ];

    spots.forEach((sp) => {
      const grp = new THREE.Group();
      grp.position.set(sp.x, 0, sp.z);
      grp.rotation.y = sp.rotY;

      // Flank Sandbag Bunkers + Red/White Warning Cones leaving a full 10.5m open road center!
      [-6.8, 6.8].forEach((ox) => {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 1.2), this.mats.sandbag);
        bag.position.set(ox, 0.52, 0);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 0.35), this.mats.barrier);
        bar.position.set(ox, 1.2, 0);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), this.mats.amberGlow);
        beacon.position.set(ox, 1.65, 0);
        grp.add(bag, bar, beacon);
      });
      const glowL = addGlow(grp, this.tex.glowRed, 5.5, -6.8, 1.75, 0);
      const glowR = addGlow(grp, this.tex.glowGold, 5.5, 6.8, 1.75, 0);

      grp.visible = false;
      this.scene.add(grp);
      this.checkpoints.push({ ...sp, group: grp, glowL, glowR, cd: 0 });
    });
  }

  raisePursuit(levelDelta = 1, reason = '') {
    const prev = this.pursuitLevel;
    this.pursuitLevel = Math.min(3, Math.max(this.pursuitLevel + levelDelta, 1));
    this.pursuitTimer = 26 + this.pursuitLevel * 8;
    if (this.pursuitLevel > prev) {
      this.audio.play('siren', { volume: 0.72 });
      const stars = '★'.repeat(this.pursuitLevel);
      this.cb.showToast?.(`🚨 مطاردة ليلية ${stars} — ${reason || 'الأصداء تطاردك في الشوارع!'}`, '#f87171');
    }
    this._syncPursuitPill();
  }

  clearPursuit(rewarded = false) {
    if (this.pursuitLevel <= 0) return;
    const lvl = this.pursuitLevel;
    this.pursuitLevel = 0;
    this.pursuitTimer = 0;
    this._syncPursuitPill();
    if (rewarded) {
      const prize = 140 * lvl;
      this.audio.play('mission_complete', { volume: 0.8 });
      this.cb.addCash?.(prize, `هروب ناجح من مطاردة الليل (${lvl}★)`);
      this.cb.addXp?.(95 * lvl);
    }
  }

  _syncPursuitPill() {
    const el = document.getElementById('pursuit-pill');
    if (!el) return;
    if (this.pursuitLevel <= 0) {
      if (this._lastPursuitTxt !== '') {
        this._lastPursuitTxt = '';
        el.style.display = 'none';
      }
      return;
    }
    const stars = '★'.repeat(this.pursuitLevel) + '☆'.repeat(3 - this.pursuitLevel);
    const txt = `🚨 مطاردة ليلية ${stars} • ${Math.max(1, Math.ceil(this.pursuitTimer))}ث`;
    if (txt !== this._lastPursuitTxt) {
      this._lastPursuitTxt = txt;
      el.style.display = 'block';
      el.textContent = txt;
    }
  }

  update(dt, elapsed, focusPos, isNight, activeVehicle, safeHouse) {
    // 1. Update Extra Sidewalk Pedestrians (Daytime Only, Distance Culled!)
    for (let i = 0; i < this.peds.length; i++) {
      const p = this.peds[i];
      const dSq = (focusPos.x - p.root.position.x) ** 2 + (focusPos.z - p.root.position.z) ** 2;
      const vis = !isNight && dSq < (this.isMobile ? 160 * 160 : 260 * 260);
      p.root.visible = vis;
      if (!vis) continue;

      const tx = p.to2 ? p.x2 : p.x1;
      const tz = p.to2 ? p.z2 : p.z1;
      const dx = tx - p.root.position.x;
      const dz = tz - p.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.0) {
        p.to2 = !p.to2;
      } else {
        p.root.position.x += (dx / dist) * p.speed * dt;
        p.root.position.z += (dz / dist) * p.speed * dt;
        p.root.rotation.y = Math.atan2(dx, dz);
        p.phase += dt * 7.5;
        p.root.position.y = Math.abs(Math.sin(p.phase)) * 0.06;
      }
    }

    // 2. LOD Cull Bus Stations
    if (elapsed - this._lastLodTick > 0.3) {
      this._lastLodTick = elapsed;
      const mult = this.isMobile ? 0.9 : 1.5;
      for (let i = 0; i < this.busStationGroups.length; i++) {
        const b = this.busStationGroups[i];
        const r = b.radius * mult;
        b.group.visible = ((focusPos.x - b.cx) ** 2 + (focusPos.z - b.cz) ** 2) <= r * r;
      }
    }

    // 3. Night Curfew Checkpoints & Pursuit Chases
    const blink = Math.sin(elapsed * 9) > 0;
    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      cp.group.visible = isNight;
      if (cp.cd > 0) cp.cd -= dt;
      if (!isNight) continue;

      cp.glowL.visible = blink;
      cp.glowR.visible = !blink;

      if (cp.cd <= 0 && Math.hypot(focusPos.x - cp.x, focusPos.z - cp.z) < 8.0) {
        const kmh = activeVehicle ? Math.round(Math.abs(activeVehicle.speed) * 4.2) : 0;
        if (kmh >= 38 || !activeVehicle) {
          cp.cd = 40;
          this.raisePursuit(1, `اخترقت ${cp.name}!`);
        }
      }
    }

    // 4. Active Pursuit Hunter Spawning & Escape Logic
    if (this.pursuitLevel > 0) {
      // Entering Safe House clears Pursuit with Escape Reward!
      if (safeHouse && safeHouse.isInsideSafeZone(focusPos.x, focusPos.z)) {
        this.clearPursuit(true);
        return;
      }
      if (!isNight) {
        this.clearPursuit(false);
        return;
      }
      this.pursuitTimer -= dt;
      this.pursuitSpawnCd -= dt;
      if (this.pursuitSpawnCd <= 0 && this.cb.isAuthHost?.() && this.monsters.monsters.length < 11) {
        this.pursuitSpawnCd = Math.max(5.5, 10 - this.pursuitLevel * 1.5);
        const ang = Math.random() * Math.PI * 2;
        const rawX = focusPos.x + Math.cos(ang) * 26;
        const rawZ = focusPos.z + Math.sin(ang) * 26;
        const safePt = this.physics.resolveHorizontal(rawX, rawZ, 0.7);
        const kind = this.pursuitLevel >= 3 ? 'impostor' : (this.pursuitLevel === 2 ? 'mimic' : 'stalker');
        this.monsters.spawn(kind, safePt.x, safePt.z);
        this.cb.onMonstersChanged?.();
      }
      if (this.pursuitTimer <= 0) {
        this.clearPursuit(true);
      } else {
        this._syncPursuitPill();
      }
    }
  }
}
