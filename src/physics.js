import * as THREE from 'three';

export class PhysicsWorld {
  constructor(scene, glowRedTex) {
    this.scene = scene;
    this.glowRedTex = glowRedTex;
    this.colliders = [];
    this.gridCellSize = 24;
    this.colliderGrid = new Map();
    this.shells = [];
    this.particles = [];
    this.tracers = [];
    this.grenades = [];
    this.shockwaves = [];

    this.mugranUnlocked = false;    // Unlocks Mission 5 (Al-Mugran, Burj Al-Fateh & Mak Nimr Bridge)
    this.bridgeUnlocked = false;    // Unlocks Mission 6 (Tuti Suspension Bridge & Tuti Island)
    this.omdurmanUnlocked = false;  // Unlocks Mission 7 (Old Omdurman, Shambat Bridge & Omdurman North)
    this.safeGateClosed = false;

    // 20 Connected Greater Khartoum Districts + 5 Driveable Bridges (~3.5x larger map!)
    this.zones = {
      nile:            { minX: -12.0,  maxX: 12.0,   minZ: -206.0, maxZ: 96.0 },
      university:      { minX: 4.0,    maxX: 56.0,   minZ: 30.0,   maxZ: 92.0 },
      souq:            { minX: 4.0,    maxX: 52.5,   minZ: -122.0, maxZ: -50.0 },
      museum:          { minX: 4.0,    maxX: 48.0,   minZ: -196.0, maxZ: -142.0 },
      mugran:          { minX: -56.0,  maxX: 16.0,   minZ: -268.0, maxZ: -194.0 },
      downtown_qasr:   { minX: 4.0,    maxX: 56.0,   minZ: -54.0,  maxZ: 22.0 },
      downtown_gumh:   { minX: 24.0,   maxX: 44.0,   minZ: -146.0, maxZ: -116.0 },

      // South Khartoum Expansion (Open from Start)
      africa_st:       { minX: -14.0,  maxX: 14.0,   minZ: 84.0,   maxZ: 238.0 },
      airport:         { minX: 6.0,    maxX: 166.0,  minZ: 146.0,  maxZ: 256.0 },
      riyadh:          { minX: -126.0, maxX: -4.0,   minZ: 118.0,  maxZ: 238.0 },
      saha_khadra:     { minX: -78.0,  maxX: 78.0,   minZ: 226.0,  maxZ: 336.0 },

      // East Nile + Soba East Expansion (Open from Start)
      manshiya_road:   { minX: 4.0,    maxX: 68.0,   minZ: -1.0,   maxZ: 19.0 },
      manshiya_bridge: { minX: 58.0,   maxX: 142.0,  minZ: 1.0,    maxZ: 17.0 },
      fayhaa:          { minX: 132.0,  maxX: 198.0,  minZ: -26.0,  maxZ: 44.0 },
      alnasr:          { minX: 186.0,  maxX: 274.0,  minZ: -34.0,  maxZ: 56.0 },
      souq6:           { minX: 192.0,  maxX: 268.0,  minZ: -116.0, maxZ: -24.0 },
      umdom:           { minX: 182.0,  maxX: 266.0,  minZ: 46.0,   maxZ: 126.0 },
      soba_road:       { minX: 256.0,  maxX: 312.0,  minZ: 46.0,   maxZ: 68.0 },
      soba_east:       { minX: 300.0,  maxX: 436.0,  minZ: -48.0,  maxZ: 140.0 },

      // Khartoum North / Bahri & Shambat (Open from Start via Souq 6)
      bahri:           { minX: 128.0,  maxX: 276.0,  minZ: -266.0, maxZ: -104.0 },
      bahri_north:     { minX: 128.0,  maxX: 276.0,  minZ: -396.0, maxZ: -254.0 },
      mak_nimr_bridge: { minX: 6.0,    maxX: 140.0,  minZ: -228.0, maxZ: -210.0 },

      // Tuti Island & Greater Omdurman
      bridge:          { minX: -116.0, maxX: -4.0,   minZ: -158.0, maxZ: -142.0 },
      tuti:            { minX: -162.0, maxX: -102.0, minZ: -184.0, maxZ: -116.0 },
      omd_bridge:      { minX: -234.0, maxX: -152.0, minZ: -158.0, maxZ: -142.0 },
      omdurman:        { minX: -286.0, maxX: -222.0, minZ: -188.0, maxZ: -114.0 },
      shambat_bridge:  { minX: -242.0, maxX: 140.0,  minZ: -348.0, maxZ: -330.0 },
      omdurman_north:  { minX: -396.0, maxX: -222.0, minZ: -396.0, maxZ: -176.0 },

      // V22 Phase 2 Expansion: 7 Beloved Greater Khartoum Districts + Southern Ring Highway!
      burri:           { minX: 10.0,   maxX: 162.0,  minZ: 102.0,  maxZ: 158.0 },
      sitteen:         { minX: 152.0,  maxX: 216.0,  minZ: 146.0,  maxZ: 376.0 },
      obeid_khatim:    { minX: -136.0, maxX: 164.0,  minZ: 230.0,  maxZ: 264.0 },
      mamoura:         { minX: 204.0,  maxX: 348.0,  minZ: 230.0,  maxZ: 376.0 },
      soba_link:       { minX: 300.0,  maxX: 348.0,  minZ: 128.0,  maxZ: 244.0 },
      safia_kafouri:   { minX: 264.0,  maxX: 424.0,  minZ: -396.0, maxZ: -218.0 },
      mohandeseen:     { minX: -392.0, maxX: -222.0, minZ: -124.0, maxZ: 36.0 },

      // V27 Complete Khartoum GTA-Scale Expansion (8 More Districts & 3 New Bridges = 35 Districts + 8 Bridges!)
      amarat_sahafa:   { minX: -176.0, maxX: -66.0,  minZ: 248.0,  maxZ: 386.0 },
      kalakla:         { minX: -130.0, maxX: 112.0,  minZ: 326.0,  maxZ: 480.0 },
      inqaz_bridge:    { minX: -242.0, maxX: -124.0, minZ: 238.0,  maxZ: 256.0 },
      fitaihab:        { minX: -392.0, maxX: -222.0, minZ: 24.0,   maxZ: 276.0 },
      ombada_merrikh:  { minX: -520.0, maxX: -384.0, minZ: -380.0, maxZ: -176.0 },
      halfaya_bahri:   { minX: 128.0,  maxX: 290.0,  minZ: -510.0, maxZ: -384.0 },
      halfaya_bridge:  { minX: -242.0, maxX: 140.0,  minZ: -474.0, maxZ: -456.0 },
      karari_omdurman: { minX: -396.0, maxX: -222.0, minZ: -510.0, maxZ: -384.0 },
      bluenile_bridge: { minX: 8.0,    maxX: 140.0,  minZ: -269.0, maxZ: -253.0 }
    };

    this.safeGateBox = { minX: 245.75, maxX: 246.65, minZ: 5.6, maxZ: 14.4 };

    this.shellGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.034, 6);
    this.shellMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.92, roughness: 0.22 });
    this.sparkGeo = new THREE.BoxGeometry(0.075, 0.075, 0.075);
    this.nadeGeo = new THREE.SphereGeometry(0.11, 10, 10);
    this.nadeMat = new THREE.MeshStandardMaterial({ color: 0x263422, metalness: 0.5, roughness: 0.45 });
    this.shockGeo = new THREE.SphereGeometry(1, 16, 12);
    this.sparkMats = new Map();
    this.lineMats = new Map();
  }

  setMugranUnlocked(open) { this.mugranUnlocked = !!open; }
  setBridgeUnlocked(open) { this.bridgeUnlocked = !!open; }
  setOmdurmanUnlocked(open) { this.omdurmanUnlocked = !!open; }
  setSafeGateClosed(closed) { this.safeGateClosed = !!closed; }
  setSafeGateBox(box) { this.safeGateBox = box; }

  addBox(cx, cz, w, d) {
    const b = {
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5
    };
    this.colliders.push(b);
    const cs = this.gridCellSize;
    const gx0 = Math.floor(b.minX / cs);
    const gx1 = Math.floor(b.maxX / cs);
    const gz0 = Math.floor(b.minZ / cs);
    const gz1 = Math.floor(b.maxZ / cs);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const k = `${gx},${gz}`;
        let cell = this.colliderGrid.get(k);
        if (!cell) { cell = []; this.colliderGrid.set(k, cell); }
        cell.push(b);
      }
    }
  }

  hasBoxOverlap(cx, cz, w, d, margin = 1.6) {
    const minX = cx - w * 0.5 - margin;
    const maxX = cx + w * 0.5 + margin;
    const minZ = cz - d * 0.5 - margin;
    const maxZ = cz + d * 0.5 + margin;
    const cs = this.gridCellSize;
    const gx0 = Math.floor(minX / cs);
    const gx1 = Math.floor(maxX / cs);
    const gz0 = Math.floor(minZ / cs);
    const gz1 = Math.floor(maxZ / cs);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const cell = this.colliderGrid.get(`${gx},${gz}`);
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const b = cell[i];
          if (maxX > b.minX && minX < b.maxX && maxZ > b.minZ && minZ < b.maxZ) return true;
        }
      }
    }
    return false;
  }

  _getActiveZones() {
    const list = [
      this.zones.nile,
      this.zones.africa_st,
      this.zones.airport,
      this.zones.riyadh,
      this.zones.saha_khadra,
      this.zones.manshiya_road,
      this.zones.manshiya_bridge,
      this.zones.fayhaa,
      this.zones.alnasr,
      this.zones.souq6,
      this.zones.umdom,
      this.zones.soba_road,
      this.zones.soba_east,
      this.zones.bahri,
      this.zones.bahri_north,
      this.zones.university,
      this.zones.souq,
      this.zones.museum,
      this.zones.downtown_qasr,
      this.zones.downtown_gumh,
      this.zones.burri,
      this.zones.sitteen,
      this.zones.obeid_khatim,
      this.zones.mamoura,
      this.zones.soba_link,
      this.zones.safia_kafouri,
      this.zones.amarat_sahafa,
      this.zones.kalakla,
      this.zones.halfaya_bahri
    ];
    if (this.mugranUnlocked) list.push(this.zones.mugran, this.zones.mak_nimr_bridge, this.zones.bluenile_bridge);
    if (this.bridgeUnlocked) list.push(this.zones.bridge, this.zones.tuti);
    if (this.omdurmanUnlocked) list.push(
      this.zones.omd_bridge, this.zones.omdurman, this.zones.shambat_bridge,
      this.zones.omdurman_north, this.zones.mohandeseen, this.zones.inqaz_bridge,
      this.zones.fitaihab, this.zones.ombada_merrikh, this.zones.halfaya_bridge, this.zones.karari_omdurman
    );
    return list;
  }

  _pushOutOfBox(rx, rz, b, radius) {
    if (rx + radius < b.minX || rx - radius > b.maxX || rz + radius < b.minZ || rz - radius > b.maxZ) {
      return { x: rx, z: rz };
    }
    const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
    const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
    const dx = rx - closestX;
    const dz = rz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 1e-5) {
        const push = radius - dist;
        return { x: rx + (dx / dist) * push, z: rz + (dz / dist) * push };
      }
      const dl = Math.abs(rx - b.minX);
      const dr = Math.abs(b.maxX - rx);
      const dt = Math.abs(rz - b.minZ);
      const db = Math.abs(b.maxZ - rz);
      const m = Math.min(dl, dr, dt, db);
      if (m === dl) return { x: b.minX - radius, z: rz };
      if (m === dr) return { x: b.maxX + radius, z: rz };
      if (m === dt) return { x: rx, z: b.minZ - radius };
      return { x: rx, z: b.maxZ + radius };
    }
    return { x: rx, z: rz };
  }

  resolveHorizontal(x, z, radius = 0.52, ignoreObstacles = false) {
    let rx = x;
    let rz = z;

    const activeZones = this._getActiveZones();
    let insideAny = false;
    let bestX = rx;
    let bestZ = rz;
    let bestDistSq = Infinity;

    for (let i = 0; i < activeZones.length; i++) {
      const zn = activeZones[i];
      const cx = Math.max(zn.minX + radius, Math.min(zn.maxX - radius, rx));
      const cz = Math.max(zn.minZ + radius, Math.min(zn.maxZ - radius, rz));
      const dx = rx - cx;
      const dz = rz - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq <= 1e-6) {
        insideAny = true;
        break;
      }
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestX = cx;
        bestZ = cz;
      }
    }
    if (!insideAny) {
      rx = bestX;
      rz = bestZ;
    }

    if (!ignoreObstacles) {
      const cs = this.gridCellSize;
      for (let pass = 0; pass < 2; pass++) {
        const gx0 = Math.floor((rx - radius) / cs);
        const gx1 = Math.floor((rx + radius) / cs);
        const gz0 = Math.floor((rz - radius) / cs);
        const gz1 = Math.floor((rz + radius) / cs);
        for (let gx = gx0; gx <= gx1; gx++) {
          for (let gz = gz0; gz <= gz1; gz++) {
            const cell = this.colliderGrid.get(`${gx},${gz}`);
            if (!cell) continue;
            for (let i = 0; i < cell.length; i++) {
              const b = cell[i];
              if (rx + radius < b.minX || rx - radius > b.maxX || rz + radius < b.minZ || rz - radius > b.maxZ) continue;
              const out = this._pushOutOfBox(rx, rz, b, radius);
              rx = out.x;
              rz = out.z;
            }
          }
        }
        if (this.safeGateClosed) {
          const out = this._pushOutOfBox(rx, rz, this.safeGateBox, radius);
          rx = out.x;
          rz = out.z;
        }
      }
    }
    return { x: rx, z: rz };
  }

  getDistrictName(x, z) {
    if (x >= 245.8 && x <= 274 && z >= -2 && z <= 22) return 'المنزل الآمن • حي النصر مربع 26';
    if (x <= -386 && z <= -176) return 'أمبدة • إستاد المريخ (القلعة الحمراء) وسوق ليبيا';
    if (x <= -222 && z <= -388) return 'كرري والثورات • شمال أم درمان';
    if (x >= 128 && z <= -388) return 'حلفاية الملوك • شمال بحري';
    if (x >= -236 && x <= 134 && z <= -452 && z >= -478) return 'كبري الحلفايا الكبير • النيل الرئيسي';
    if (x >= 14 && x <= 134 && z <= -251 && z >= -271) return 'كبري النيل الأزرق الحديدي';
    if (x >= -238 && x <= -126 && z >= 236 && z <= 258) return 'كبري الإنقاذ (الفتيحاب) • النيل الأبيض';
    if (x <= -222 && z >= 28) return 'حي الفتيحاب وأبوسعد • جنوب أم درمان';
    if (z >= 334 && x >= -130 && x <= 112) return 'الكلاكلة اللفة وجنوب الخرطوم';
    if (x <= -72 && x >= -176 && z >= 256) return 'حي العمارات (شارع 15) والصحافة';
    if (x >= 274 && z <= -218) return 'الصافية وكافوري • الخرطوم بحري';
    if (x <= -222 && z >= -116) return 'حي المهندسين وبرج الإذاعة • أم درمان';
    if (x >= 210 && z >= 230) return 'حي المعمورة وأركويت • الخرطوم جنوب شرق';
    if (x >= 300 && z >= 134 && z < 236) return 'طريق المعمورة – سوبا الدائري';
    if (x >= 154 && x <= 216 && z >= 146) return 'شارع الستين والمنشية • الخرطوم';
    if (x >= 14 && x <= 160 && z >= 102 && z <= 152) return 'حي بري وشارع المعرض الدولي';
    if (x >= -136 && x <= 158 && z >= 232 && z <= 262) return 'شارع عبيد ختم • الخرطوم';
    if (x >= 300) return 'سوبا شرق • محطة الكهرباء ومضمار الصحراء';
    if (x >= 258 && z >= 46 && z <= 68) return 'طريق سوبا السريع • شرق النيل';
    if (x >= 128 && z <= -256) return 'شمبات وحلفاية الملوك • بحري';
    if (x >= 128 && z <= -108) return 'الخرطوم بحري • كوبر والمنطقة الصناعية';
    if (x >= 14 && x <= 134 && z >= -230 && z <= -208) return 'كبري المك نمر • النيل الأزرق';
    if (x >= -236 && x <= 134 && z >= -350 && z <= -328) return 'كبري شمبات • النيل الرئيسي';
    if (x <= -222 && z <= -184) return 'أم درمان الثورة • الإستاد وسوق ليبيا';
    if (z >= 228) return 'الساحة الخضراء • الخرطوم 2';
    if (x >= 14 && z >= 146) return 'مطار الخرطوم الدولي • المدرج والبرج';
    if (x <= -10 && z >= 118) return 'حي الرياض • عفراء مول وشارع المشتل';
    if (x >= -14 && x <= 14 && z >= 92) return 'شارع أفريقيا السريع • الخرطوم جنوب';
    if (x >= 186 && z <= -30) return 'سوق ستة الحاج يوسف • شرق النيل';
    if (x >= 182 && z >= 52) return 'أم دوم • حي الهدى • الجريف شرق';
    if (x >= 190) return 'حي النصر مربع 26 • شرق النيل';
    if (x >= 134) return 'شارع الفيحاء • مستشفى شرق النيل';
    if (x >= 60 && z >= -2 && z <= 20) return 'كبري المنشية • النيل الأزرق';
    if (x >= 12 && z >= -2 && z <= 20) return 'شارع المنشية الشرقي';
    if (x < -224) return 'أم درمان القديمة • السوق والبوابة';
    if (x < -160) return 'كبري أم درمان القديم';
    if (x < -108) return 'جزيرة توتي • محطة الإرسال';
    if (x < -12 && z > -162 && z < -138) return 'كبري توتي المعلّق';
    if (z < -196) return 'ساحة المقرن • برج الفاتح';
    if (x > 11 && z >= 28) return 'جامعة الخرطوم • كلية العلوم';
    if (x > 11 && z < -138) return 'ساحة المتحف القومي السوداني';
    if (x > 22 && z >= -142 && z <= -122) return 'شارع الجمهورية وبنك السودان • وسط الخرطوم';
    if (x > 20 && z >= -48 && z <= -2) return 'ساحة القصر ومول الواحة • وسط الخرطوم';
    if (x > 11 && z > -126 && z < -46) return 'السوق العربي والجامع الكبير • وسط الخرطوم';
    return 'شارع النيل • الخرطوم';
  }

  isBlockedPoint(x, z, r = 0.25) {
    const res = this.resolveHorizontal(x, z, r);
    return Math.hypot(res.x - x, res.z - z) > 0.025;
  }

  _getSparkMat(hex) {
    if (!this.sparkMats.has(hex)) this.sparkMats.set(hex, new THREE.MeshBasicMaterial({ color: hex }));
    return this.sparkMats.get(hex);
  }

  _getLineMat(hex) {
    if (!this.lineMats.has(hex)) this.lineMats.set(hex, new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.9 }));
    return this.lineMats.get(hex);
  }

  spawnShell(worldPos, rightVec) {
    if (this.shells.length >= 16) return;
    const m = new THREE.Mesh(this.shellGeo, this.shellMat);
    m.position.copy(worldPos);
    const vel = rightVec.clone().multiplyScalar(2.4 + Math.random() * 1.1);
    vel.y += 1.4 + Math.random() * 0.7;
    this.scene.add(m);
    this.shells.push({ mesh: m, vel, life: 1.4 });
  }

  spawnTracer(start, end, hex = 0xffcf6e) {
    if (this.tracers.length >= 18) return;
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const line = new THREE.Line(geo, this._getLineMat(hex));
    this.scene.add(line);
    this.tracers.push({ line, life: 0.065 });
  }

  spawnBurst(pos, hex, count = 8, speed = 6.5) {
    const mat = this._getSparkMat(hex);
    const addN = Math.min(count, 42 - this.particles.length);
    for (let i = 0; i < addN; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.copy(pos);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * speed,
        1.0 + Math.random() * (speed * 0.65),
        (Math.random() - 0.5) * speed
      );
      this.scene.add(m);
      this.particles.push({ mesh: m, vel, life: 0.35 + Math.random() * 0.25 });
    }
  }

  spawnGrenade(origin, dir, onExplode) {
    const m = new THREE.Mesh(this.nadeGeo, this.nadeMat);
    m.position.copy(origin);
    this.scene.add(m);
    const vel = dir.clone().multiplyScalar(17.5);
    vel.y += 4.6;
    this.grenades.push({ mesh: m, vel, fuse: 1.45, onExplode });
  }

  spawnShockwave(pos) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff7b29,
      transparent: true,
      opacity: 0.78,
      wireframe: false,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sphere = new THREE.Mesh(this.shockGeo, mat);
    sphere.position.copy(pos);
    sphere.scale.setScalar(0.5);
    this.scene.add(sphere);
    this.shockwaves.push({ mesh: sphere, mat, life: 0.38, maxLife: 0.38 });
  }

  update(dt) {
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.life -= dt;
      s.vel.y -= 14 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += 12 * dt;
      s.mesh.rotation.z += 9 * dt;
      if (s.mesh.position.y < 0.04) {
        s.mesh.position.y = 0.04;
        s.vel.y *= -0.35;
        s.vel.x *= 0.65;
        s.vel.z *= 0.65;
      }
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.shells.splice(i, 1);
      }
    }

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.line);
        t.line.geometry.dispose();
        this.tracers.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= 15 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.setScalar(Math.max(0.01, p.life * 2.2));
      if (p.mesh.position.y < 0.04) {
        p.mesh.position.y = 0.04;
        p.vel.y *= -0.3;
      }
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      g.vel.y -= 18 * dt;
      const nx = g.mesh.position.x + g.vel.x * dt;
      const nz = g.mesh.position.z + g.vel.z * dt;
      const resolved = this.resolveHorizontal(nx, nz, 0.2);
      if (Math.abs(resolved.x - nx) > 0.02) g.vel.x *= -0.5;
      if (Math.abs(resolved.z - nz) > 0.02) g.vel.z *= -0.5;
      g.mesh.position.x = resolved.x;
      g.mesh.position.z = resolved.z;
      g.mesh.position.y += g.vel.y * dt;
      if (g.mesh.position.y < 0.14) {
        g.mesh.position.y = 0.14;
        g.vel.y *= -0.45;
        g.vel.x *= 0.72;
        g.vel.z *= 0.72;
      }
      if (g.fuse <= 0) {
        const blastPos = g.mesh.position.clone();
        this.scene.remove(g.mesh);
        this.grenades.splice(i, 1);
        this.spawnShockwave(blastPos);
        if (g.onExplode) g.onExplode(blastPos);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const prog = 1 - sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(0.5 + prog * 8.5);
      sw.mat.opacity = Math.max(0, (1 - prog) * 0.75);
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        sw.mat.dispose();
        this.shockwaves.splice(i, 1);
      }
    }
  }
}
