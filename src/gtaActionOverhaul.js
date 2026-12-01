import * as THREE from 'three';

// ==================== V43 KHARTOUM GTA ACTION OVERHAUL ====================
// 1. Nitro Exhaust Flames + Tire Drift Smoke + Persistent Skid Marks + Drift Combo Cashout
// 2. 6 Iconic Khartoum Stunt Ramps with 3D Launch Physics & Air-Time Rewards
// 3. GTA 5-Star Wanted System + Flashing Red/Blue Patrol Chasers (Clear via Escape, Safe House or Garage Respray!)
// 4. Tactical Killstreak Combos (Double / Triple / Rampage / Legend of Khartoum)

export class KhartoumActionOverhaul {
  constructor(scene, physics, tex, audio, isMobile = false) {
    this.scene = scene;
    this.physics = physics;
    this.tex = tex;
    this.audio = audio;
    this.isMobile = !!isMobile;

    this.root = new THREE.Group();
    this.root.name = 'KhartoumActionOverhaulRoot';
    this.scene.add(this.root);

    // --- 1. Nitro Twin Exhaust Flames (reused meshes, zero GC!) ---
    this.flameGroup = new THREE.Group();
    this.flameGroup.visible = false;
    const outerFlameGeo = new THREE.ConeGeometry(0.16, 1.15, 7);
    outerFlameGeo.rotateX(-Math.PI / 2);
    const innerFlameGeo = new THREE.ConeGeometry(0.085, 0.72, 6);
    innerFlameGeo.rotateX(-Math.PI / 2);

    const outerMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.flameL = new THREE.Group();
    this.flameL.add(new THREE.Mesh(outerFlameGeo, outerMat), new THREE.Mesh(innerFlameGeo, innerMat));
    this.flameR = this.flameL.clone();
    this.flameGroup.add(this.flameL, this.flameR);
    this.root.add(this.flameGroup);

    // --- 2. Pooled Tire Drift Smoke & Persistent Asphalt Skid Marks ---
    this.smokePool = [];
    this.maxSmoke = isMobile ? 16 : 26;
    this.skidPool = [];
    this.maxSkids = isMobile ? 36 : 58;
    this._skidGeo = new THREE.PlaneGeometry(0.32, 0.92);
    this._skidGeo.rotateX(-Math.PI / 2);
    this._skidMat = new THREE.MeshBasicMaterial({
      color: 0x0b0d12,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3
    });
    this._driftEmitAcc = 0;

    // Drift Combo State
    this.driftScore = 0;
    this.driftTime = 0;
    this.driftGrace = 0;
    this._lastDriftUi = 0;

    // --- 3. 6 Iconic Khartoum Stunt Ramps ---
    this.ramps = [];
    this.rampCooldown = 0;
    this._buildStuntRamps();

    // --- 4. GTA 5-Star Wanted & Patrol Chase System ---
    this.wantedLevel = 0; // 0..5
    this.heatPoints = 0;
    this.cooldownTimer = 0;
    this.sirenTimer = 0;
    this.patrols = [];
    this._buildPatrolPool();

    // --- 5. Combat Killstreak State ---
    this.streakCount = 0;
    this.streakTimer = 0;
    this._bannerTimer = 0;
  }

  _buildStuntRamps() {
    const rampSpecs = [
      { name: 'قفزة شارع 105 — حي النصر',     x: 228,  z: 36,   rotY: Math.PI },
      { name: 'قفزة شارع النيل الكبرى',       x: 0,    z: -24,  rotY: Math.PI },
      { name: 'قفزة مدخل كبري المنشية',       x: 132,  z: 10,   rotY: -Math.PI / 2 },
      { name: 'قفزة الساحة الخضراء',          x: 0,    z: 242,  rotY: Math.PI },
      { name: 'قفزة ساحة برج الفاتح — المقرن', x: -10,  z: -195, rotY: 0 },
      { name: 'قفزة شارع أم درمان الرئيسي',   x: -248, z: -115, rotY: Math.PI }
    ];

    // Wedge prism shape (length 6.8m, height 1.55m, width 4.6m)
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(6.8, 0);
    shape.lineTo(6.8, 1.55);
    shape.closePath();
    const wedgeGeo = new THREE.ExtrudeGeometry(shape, { depth: 4.6, bevelEnabled: false });
    wedgeGeo.translate(-3.4, 0, -2.3);
    wedgeGeo.rotateY(-Math.PI / 2); // Slopes UP along +Z local forward!

    const rampMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.55,
      metalness: 0.35
    });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const railMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const stripGeo = new THREE.BoxGeometry(0.24, 0.14, 6.9);
    const arrowGeo = new THREE.ConeGeometry(0.42, 0.95, 4);

    for (const sp of rampSpecs) {
      const grp = new THREE.Group();
      grp.position.set(sp.x, 0.03, sp.z);
      grp.rotation.y = sp.rotY;

      const wedge = new THREE.Mesh(wedgeGeo, rampMat);
      wedge.receiveShadow = true;
      grp.add(wedge);

      const railL = new THREE.Mesh(stripGeo, railMat);
      railL.position.set(-2.22, 0.85, 0.0);
      railL.rotation.x = -0.224;
      const railR = railL.clone();
      railR.position.x = 2.22;
      grp.add(railL, railR);

      const topBar = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.14, 0.28), stripeMat);
      topBar.position.set(0, 1.56, 3.32);
      grp.add(topBar);

      const beacon = new THREE.Mesh(arrowGeo, stripeMat);
      beacon.position.set(0, 3.3, 2.8);
      beacon.rotation.x = Math.PI;
      grp.add(beacon);

      this.root.add(grp);
      this.ramps.push({
        ...sp,
        group: grp,
        beacon,
        fwdX: Math.sin(sp.rotY),
        fwdZ: Math.cos(sp.rotY)
      });
    }
  }

  _buildPatrolPool() {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.65 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.32, metalness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0a1628, roughness: 0.1, metalness: 0.85 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.9 });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff2233 });
    const blueMat = new THREE.MeshBasicMaterial({ color: 0x2299ff });

    const bodyGeo = new THREE.BoxGeometry(1.96, 0.78, 4.55);
    const doorStripeGeo = new THREE.BoxGeometry(2.00, 0.44, 1.65);
    const cabGeo = new THREE.BoxGeometry(1.74, 0.64, 2.25);
    const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 10);
    wheelGeo.rotateZ(Math.PI / 2);

    for (let i = 0; i < 2; i++) {
      const g = new THREE.Group();
      g.visible = false;

      const hull = new THREE.Mesh(bodyGeo, bodyMat);
      hull.position.y = 0.76;
      g.add(hull);

      const doors = new THREE.Mesh(doorStripeGeo, whiteMat);
      doors.position.set(0, 0.78, -0.05);
      g.add(doors);

      const cab = new THREE.Mesh(cabGeo, glassMat);
      cab.position.set(0, 1.42, -0.12);
      g.add(cab);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.08, 2.18), whiteMat);
      roof.position.set(0, 1.76, -0.12);
      g.add(roof);

      // Flashing Red & Blue Patrol Lightbar (zero dynamic PointLights -> 60 FPS!)
      const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.24), bodyMat);
      barBase.position.set(0, 1.84, 0.15);
      g.add(barBase);

      const redBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.26), redMat);
      redBox.position.set(-0.32, 1.88, 0.15);
      const blueBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.26), blueMat);
      blueBox.position.set(0.32, 1.88, 0.15);
      g.add(redBox, blueBox);

      const redGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.tex.glowRed,
        color: 0xff2233,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      redGlow.position.set(-0.36, 1.98, 0.15);
      redGlow.scale.set(2.4, 2.4, 1);

      const blueGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.tex.glowCyan,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      blueGlow.position.set(0.36, 1.98, 0.15);
      blueGlow.scale.set(2.4, 2.4, 1);
      g.add(redGlow, blueGlow);

      for (const [wx, wz] of [[-0.96, 1.38], [0.96, 1.38], [-0.96, -1.38], [0.96, -1.38]]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(wx, 0.38, wz);
        g.add(w);
      }

      this.root.add(g);
      this.patrols.push({
        mesh: g,
        redGlow,
        blueGlow,
        active: false,
        speed: 0,
        ramCd: 0
      });
    }
  }

  _showActionBanner(title, sub, color = '#facc15', dur = 2.6) {
    const el = document.getElementById('action-banner');
    if (!el) return;
    const tEl = document.getElementById('action-banner-title');
    const sEl = document.getElementById('action-banner-sub');
    if (tEl) { tEl.textContent = title; tEl.style.color = color; }
    if (sEl) sEl.textContent = sub || '';
    el.classList.add('show');
    this._bannerTimer = dur;
  }

  _syncWantedUI() {
    const wrap = document.getElementById('wanted-stars');
    if (!wrap) return;
    if (this.wantedLevel <= 0) {
      wrap.style.display = 'none';
      wrap.classList.remove('cooling');
      return;
    }
    wrap.style.display = 'flex';
    wrap.classList.toggle('cooling', this.cooldownTimer > 7.5);
    const stars = wrap.children;
    for (let i = 0; i < stars.length; i++) {
      stars[i].classList.toggle('lit', i < this.wantedLevel);
    }
  }

  addHeat(points, reason = '') {
    this.heatPoints = Math.min(100, this.heatPoints + points);
    this.cooldownTimer = 0;
    const nextStars = Math.min(5, Math.max(this.wantedLevel, Math.ceil(this.heatPoints / 19)));
    if (nextStars > this.wantedLevel) {
      this.wantedLevel = nextStars;
      this.audio.play('siren', { volume: 0.45 });
      if (reason) {
        this._showActionBanner(`★ مستوى المطاردة ${this.wantedLevel}`, reason, '#f87171', 2.4);
      }
    }
    this._syncWantedUI();
  }

  clearWanted(reason = '', bonusCp = 0, addCashFn = null) {
    if (this.wantedLevel <= 0 && this.heatPoints <= 0) return;
    this.wantedLevel = 0;
    this.heatPoints = 0;
    this.cooldownTimer = 0;
    for (const p of this.patrols) {
      p.active = false;
      p.mesh.visible = false;
    }
    this._syncWantedUI();
    if (reason) {
      this._showActionBanner('تم إلغاء المطاردة ✓', reason, '#4ade80', 2.6);
    }
    if (bonusCp > 0 && addCashFn) addCashFn(bonusCp, 'هروب ناجح من الدوريات');
  }

  onKill(isHead, addCashFn, stateObj, timeShiftObj) {
    this.streakCount++;
    this.streakTimer = 7.0;
    if (this.streakCount === 2) {
      this._showActionBanner('قتل مزدوج! DOUBLE KILL', '+60 CP مكافأة قتالية', '#fde047', 2.2);
      if (addCashFn) addCashFn(60, 'قتل مزدوج');
    } else if (this.streakCount === 3) {
      this._showActionBanner('قتل ثلاثي! TRIPLE KILL', '+120 CP • سرعة شحن الزمن', '#fb923c', 2.5);
      if (addCashFn) addCashFn(120, 'قتل ثلاثي');
      if (timeShiftObj) timeShiftObj.energy = Math.min(100, timeShiftObj.energy + 25);
    } else if (this.streakCount === 4) {
      this._showActionBanner('سيطرة نارية! RAMPAGE', '+200 CP • +25 درع تكتيكي', '#f43f5e', 2.8);
      if (addCashFn) addCashFn(200, 'سلسلة قتل رباعية');
      if (stateObj) stateObj.armor = Math.min(stateObj.maxArmor, stateObj.armor + 25);
    } else if (this.streakCount >= 5) {
      this._showActionBanner(`أسطورة الخرطوم! (${this.streakCount}x)`, '+350 CP • درع وطاقة زمن كاملة', '#38bdf8', 3.0);
      if (addCashFn) addCashFn(350, `سلسلة أسطورية ${this.streakCount}x`);
      if (stateObj) stateObj.armor = Math.min(stateObj.maxArmor, stateObj.armor + 40);
      if (timeShiftObj) timeShiftObj.energy = 100;
    }
  }

  onVehicleCrash(impactSpd) {
    if (this.driftScore >= 40 && impactSpd > 8) {
      this.driftScore = 0;
      this.driftTime = 0;
      const dPill = document.getElementById('drift-combo-pill');
      if (dPill) dPill.style.display = 'none';
    }
    if (impactSpd > 14) {
      this.addHeat(14, 'قيادة متهورة في شوارع الخرطوم!');
    }
  }

  onStuntLanding(airTime, addCashFn, addXpFn) {
    if (airTime < 0.45) return;
    const reward = Math.min(360, Math.round(110 + airTime * 155));
    this.audio.play('mission_complete', { volume: 0.72 });
    this._showActionBanner('قفزة استعراضية خارقة! 🔥', `طيران ${airTime.toFixed(1)} ثانية • +${reward} CP`, '#38bdf8', 2.8);
    if (addCashFn) addCashFn(reward, 'قفزة استعراضية');
    if (addXpFn) addXpFn(65);
  }

  _spawnSkidMark(x, z, rotY) {
    if (this.skidPool.length >= this.maxSkids) {
      const old = this.skidPool.shift();
      this.root.remove(old);
    }
    const m = new THREE.Mesh(this._skidGeo, this._skidMat);
    m.position.set(x, 0.048, z);
    m.rotation.y = rotY;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    this.root.add(m);
    this.skidPool.push(m);
  }

  _spawnDriftSmoke(x, z, speedFactor) {
    if (this.smokePool.length >= this.maxSmoke) {
      const old = this.smokePool.shift();
      this.root.remove(old.sprite);
      old.mat.dispose();
    }
    const mat = new THREE.SpriteMaterial({
      map: this.tex.smokePuff,
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.46,
      depthWrite: false
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x + (Math.random() - 0.5) * 0.3, 0.24, z + (Math.random() - 0.5) * 0.3);
    sp.scale.setScalar(0.55 + speedFactor * 0.45);
    this.root.add(sp);
    this.smokePool.push({
      sprite: sp,
      mat,
      life: 0.65,
      maxLife: 0.65,
      vy: 0.85 + Math.random() * 0.5
    });
  }

  update(dt, elapsed, { focusPos, activeVehicle, vehState, inSafeHouse, addCashFn, addXpFn, onPatrolNudge }) {
    if (this.rampCooldown > 0) this.rampCooldown -= dt;

    // 1. Action Banner Fade
    if (this._bannerTimer > 0) {
      this._bannerTimer -= dt;
      if (this._bannerTimer <= 0) {
        const el = document.getElementById('action-banner');
        if (el) el.classList.remove('show');
      }
    }

    // 2. Killstreak Timer
    if (this.streakTimer > 0) {
      this.streakTimer -= dt;
      if (this.streakTimer <= 0) this.streakCount = 0;
    }

    // 3. Animate Stunt Ramp Beacons & Check Launch!
    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      r.beacon.position.y = 3.25 + Math.sin(elapsed * 4.2 + i) * 0.35;
      r.beacon.rotation.y = elapsed * 2.1;

      if (activeVehicle && vehState && !vehState.isAirborne && this.rampCooldown <= 0 && Math.abs(vehState.speed) > 10.5) {
        const dx = vehState.pos.x - r.x;
        const dz = vehState.pos.z - r.z;
        if (dx * dx + dz * dz < 16.5) {
          const vehFwdX = Math.sin(vehState.rotY);
          const vehFwdZ = Math.cos(vehState.rotY);
          const align = vehFwdX * r.fwdX + vehFwdZ * r.fwdZ;
          if (Math.abs(align) > 0.58) {
            this.rampCooldown = 1.6;
            const launchVy = THREE.MathUtils.clamp(Math.abs(vehState.speed) * 0.46, 8.2, 15.8);
            activeVehicle.vy = launchVy;
            activeVehicle.isAirborne = true;
            activeVehicle.airTime = 0;
            activeVehicle.mesh.position.y = 0.85;
            this.audio.play('dash', { volume: 0.9, rate: 0.82 });
            this.physics.spawnBurst(new THREE.Vector3(vehState.pos.x, 0.7, vehState.pos.z), 0x38bdf8, 10, 8);
            this._showActionBanner(r.name, 'انطلاقة جوية!', '#fde047', 1.6);
          }
        }
      }
    }

    // 4. Nitro Exhaust Flames + Tire Drift Smoke/Skids + Drift Combo Payout
    const dPill = document.getElementById('drift-combo-pill');
    if (activeVehicle && vehState) {
      const fwdX = Math.sin(vehState.rotY);
      const fwdZ = Math.cos(vehState.rotY);
      const rightX = Math.cos(vehState.rotY);
      const rightZ = -Math.sin(vehState.rotY);

      if (vehState.nitroActive) {
        this.flameGroup.visible = true;
        const backDist = activeVehicle.kind === 'raksha' ? 1.45 : 2.52;
        const spreadX = activeVehicle.kind === 'raksha' ? 0.22 : 0.48;
        const flick = 0.82 + Math.sin(elapsed * 58) * 0.28 + Math.random() * 0.22;
        this.flameGroup.position.set(vehState.pos.x - fwdX * backDist, vehState.pos.y + 0.38, vehState.pos.z - fwdZ * backDist);
        this.flameGroup.rotation.y = vehState.rotY;
        this.flameL.position.set(-spreadX, 0, 0);
        this.flameR.position.set(spreadX, 0, 0);
        this.flameL.scale.set(1, 1, flick * 1.25);
        this.flameR.scale.set(1, 1, flick * 1.25);
      } else {
        this.flameGroup.visible = false;
      }

      // Drift Smoke + Asphalt Skid Marks + Live Drift Combo Points
      if (vehState.driftAmt > 0.24 && !vehState.isAirborne && vehState.kmh > 22) {
        this.driftTime += dt;
        this.driftScore += vehState.driftAmt * vehState.kmh * dt * 1.25;
        this.driftGrace = 0.95;

        this._driftEmitAcc += dt;
        if (this._driftEmitAcc >= (this.isMobile ? 0.08 : 0.055)) {
          this._driftEmitAcc = 0;
          const rearDist = activeVehicle.kind === 'raksha' ? 0.9 : 1.5;
          const track = activeVehicle.kind === 'raksha' ? 0.62 : 0.94;
          const rx = vehState.pos.x - fwdX * rearDist;
          const rz = vehState.pos.z - fwdZ * rearDist;
          this._spawnSkidMark(rx - rightX * track, rz - rightZ * track, vehState.rotY);
          this._spawnSkidMark(rx + rightX * track, rz + rightZ * track, vehState.rotY);
          this._spawnDriftSmoke(rx - rightX * track, rz - rightZ * track, vehState.driftAmt);
          this._spawnDriftSmoke(rx + rightX * track, rz + rightZ * track, vehState.driftAmt);
        }

        if (dPill && elapsed - this._lastDriftUi > 0.08) {
          this._lastDriftUi = elapsed;
          const estCp = Math.max(15, Math.round(this.driftScore * 0.45));
          dPill.textContent = `🔥 تفحيط متواصل • +${estCp} CP`;
          dPill.style.display = 'block';
        }
      } else if (this.driftGrace > 0) {
        this.driftGrace -= dt;
        if (this.driftGrace <= 0) {
          if (this.driftScore >= 42) {
            const reward = Math.min(350, Math.max(20, Math.round(this.driftScore * 0.48)));
            this.audio.play('cash', { volume: 0.68 });
            if (addCashFn) addCashFn(reward, 'مكافأة التفحيط');
            if (addXpFn) addXpFn(Math.min(70, Math.round(reward * 0.3)));
          }
          this.driftScore = 0;
          this.driftTime = 0;
          if (dPill) dPill.style.display = 'none';
        }
      }
    } else {
      this.flameGroup.visible = false;
      if (dPill && dPill.style.display !== 'none') dPill.style.display = 'none';
      this.driftScore = 0;
      this.driftGrace = 0;
    }

    // Update Drift Smoke Sprites
    for (let i = this.smokePool.length - 1; i >= 0; i--) {
      const s = this.smokePool[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.root.remove(s.sprite);
        s.mat.dispose();
        this.smokePool.splice(i, 1);
        continue;
      }
      s.sprite.position.y += s.vy * dt;
      s.sprite.scale.addScalar(dt * 1.45);
      s.mat.opacity = 0.44 * (s.life / s.maxLife);
    }

    // 5. GTA 5-Star Wanted & Patrol Chase Update
    if (this.wantedLevel > 0 && focusPos) {
      if (inSafeHouse) {
        this.clearWanted('اختفيت داخل منزلك الآمن — انسحبت الدوريات!', 0, null);
        return;
      }

      const wantCount = this.wantedLevel >= 3 ? 2 : 1;
      const flashA = Math.sin(elapsed * 16) > 0;
      let nearestPatrolDist = 999;

      for (let i = 0; i < this.patrols.length; i++) {
        const p = this.patrols[i];
        if (i >= wantCount) {
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
        if (!p.active) {
          const ang = Math.random() * Math.PI * 2;
          const sx = focusPos.x + Math.cos(ang) * 44;
          const sz = focusPos.z + Math.sin(ang) * 44;
          const safe = this.physics.resolveHorizontal(sx, sz, 1.8);
          p.mesh.position.set(safe.x, 0, safe.z);
          p.active = true;
          p.mesh.visible = true;
          p.speed = 11;
        }

        // Flash Red / Blue Lightbar
        p.redGlow.visible = flashA;
        p.blueGlow.visible = !flashA;

        const dx = focusPos.x - p.mesh.position.x;
        const dz = focusPos.z - p.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        nearestPatrolDist = Math.min(nearestPatrolDist, dist);

        // Respawn closer if player outsped patrol by > 135m
        if (dist > 135 && this.cooldownTimer < 12) {
          const ang = Math.atan2(dz, dx) + (Math.random() - 0.5) * 1.2;
          const safe = this.physics.resolveHorizontal(focusPos.x - Math.cos(ang) * 52, focusPos.z - Math.sin(ang) * 52, 1.8);
          p.mesh.position.set(safe.x, 0, safe.z);
          continue;
        }

        const targetAngle = Math.atan2(dx, dz);
        let diff = targetAngle - p.mesh.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.mesh.rotation.y += THREE.MathUtils.clamp(diff, -2.5 * dt, 2.5 * dt);

        const chaseSpd = Math.min(26, 13.5 + this.wantedLevel * 2.2);
        p.speed = THREE.MathUtils.lerp(p.speed, dist > 7.5 ? chaseSpd : 5.5, dt * 3.0);
        const nx = p.mesh.position.x + Math.sin(p.mesh.rotation.y) * p.speed * dt;
        const nz = p.mesh.position.z + Math.cos(p.mesh.rotation.y) * p.speed * dt;
        const resolved = this.physics.resolveHorizontal(nx, nz, 1.65);
        p.mesh.position.x = resolved.x;
        p.mesh.position.z = resolved.z;

        if (p.ramCd > 0) p.ramCd -= dt;
        if (dist < 4.2 && p.ramCd <= 0) {
          p.ramCd = 2.4;
          this.audio.play('crash', { volume: 0.7 });
          if (onPatrolNudge) onPatrolNudge(this.wantedLevel);
        }
      }

      // Siren pulse every 6.5s when patrol is close
      this.sirenTimer -= dt;
      if (this.sirenTimer <= 0 && nearestPatrolDist < 65) {
        this.sirenTimer = 6.5;
        this.audio.play('siren', { volume: Math.max(0.18, 0.55 * (1 - nearestPatrolDist / 75)) });
      }

      // Cool down wanted level if outrunning patrols (> 42m away)
      if (nearestPatrolDist > 42) {
        this.cooldownTimer += dt;
        if (this.cooldownTimer > 18.0) {
          this.clearWanted('هربت ببراعة من دوريات الخرطوم!', 120 + this.wantedLevel * 35, addCashFn);
        } else {
          this._syncWantedUI();
        }
      } else {
        this.cooldownTimer = Math.max(0, this.cooldownTimer - dt * 1.5);
        this._syncWantedUI();
      }
    }
  }
}
