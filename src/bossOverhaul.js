import * as THREE from 'three';

// ==================== V45 AAA BOSS BATTLES OVERHAUL ====================
// Deep multi-phase boss combat for Rift King ('boss') & Giant Wardens ('warden'):
// 1. 3 Distinct Boss Phases (Phase 1 Stalk/Volley -> Phase 2 Shield & 3 Shootable Rift Crystals -> Phase 3 Crimson Berserk)
// 2. Telegraphed Ground Slam Shockwave (expanding red/cyan warning ring -> jump or dash to dodge!)
// 3. Tracking Plasma Orbs Volley (3-orb / 5-orb spreads that explode on player/wall impact)
// 4. High-Speed Bull Rush Charge with glowing ground lane telegraph + Staggered Weakpoint Window!
// 5. AAA Boss HUD with Phase Badge, 33%/66% Threshold Notches, Delayed Trail Bar & Attack Alert Pill

export class BossOverhaulManager {
  constructor(scene, physics, tex, audio, vfx, isMobile = false) {
    this.scene = scene;
    this.physics = physics;
    this.tex = tex;
    this.audio = audio;
    this.vfx = vfx;
    this.isMobile = !!isMobile;

    this.root = new THREE.Group();
    this.root.name = 'BossOverhaulRoot';
    this.scene.add(this.root);

    // Active boss combat pools
    this.projectiles = [];
    this.telegraphs = [];
    this.shockwaves = [];
    this.crystals = []; // { mesh, hitbox, tetherLine, boss, hp, maxHp, pos, angleOffset, dead }
    this.crystalHitboxes = [];

    // Shared geometries & materials (zero per-attack allocations!)
    this._orbGeo = new THREE.SphereGeometry(0.32, 10, 8);
    this._orbMatCrimson = new THREE.MeshBasicMaterial({ color: 0xff2a3c });
    this._orbMatCyan = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    this._ringGeo = new THREE.RingGeometry(0.84, 1.0, 28);
    this._ringGeo.rotateX(-Math.PI / 2);
    this._discGeo = new THREE.CircleGeometry(1.0, 28);
    this._discGeo.rotateX(-Math.PI / 2);
    this._laneGeo = new THREE.PlaneGeometry(3.4, 1.0);
    this._laneGeo.rotateX(-Math.PI / 2);

    this._crystalGeo = new THREE.OctahedronGeometry(0.82, 0);
    this._crystalRingGeo = new THREE.TorusGeometry(1.18, 0.06, 6, 18);
    this._crystalHitGeo = new THREE.BoxGeometry(1.9, 2.4, 1.9);
    this._crystalHitMat = new THREE.MeshBasicMaterial({ visible: false });

    // Boss HUD Delayed Yellow Damage Trail State
    this._trailPct = 100;
    this._lastBossId = -1;
    this._alertTimer = 0;
  }

  _rebuildCrystalHitboxes() {
    this.crystalHitboxes = this.crystals.filter((c) => !c.dead).map((c) => c.hitbox);
  }

  clearForBoss(boss) {
    for (let i = this.crystals.length - 1; i >= 0; i--) {
      const c = this.crystals[i];
      if (!boss || c.boss === boss) {
        this.root.remove(c.group);
        if (c.tetherLine) {
          this.root.remove(c.tetherLine);
          c.tetherLine.geometry.dispose();
        }
        this.crystals.splice(i, 1);
      }
    }
    this._rebuildCrystalHitboxes();
    if (!boss) {
      for (const p of this.projectiles) this.root.remove(p.mesh);
      this.projectiles.length = 0;
      for (const t of this.telegraphs) this.root.remove(t.group);
      this.telegraphs.length = 0;
      for (const sw of this.shockwaves) this.root.remove(sw.mesh);
      this.shockwaves.length = 0;
      this.setAttackAlert('');
    }
  }

  setAttackAlert(text, tone = 'danger', dur = 1.6) {
    const el = document.getElementById('boss-alert-pill');
    if (!el) return;
    if (!text) {
      el.style.display = 'none';
      this._alertTimer = 0;
      return;
    }
    el.textContent = text;
    el.className = 'boss-alert-pill ' + tone;
    el.style.display = 'inline-block';
    this._alertTimer = dur;
  }

  _ensureBossState(m) {
    if (m.bossAI) return m.bossAI;
    const isKing = m.kind === 'boss';
    m.bossAI = {
      phase: 1,
      shieldActive: false,
      shieldTriggered: false,
      staggerTimer: 0,
      actionState: 'chase', // 'chase' | 'windup_slam' | 'windup_charge' | 'charging' | 'recover'
      actionTimer: 0,
      abilityCd: isKing ? 3.2 : 4.2,
      chargeDir: new THREE.Vector3(),
      slamTarget: new THREE.Vector3(),
      slamRadius: isKing ? 8.2 : 6.4,
      enragePhase3Triggered: false
    };
    return m.bossAI;
  }

  getDamageModifier(monster, isWeakpoint = false) {
    if (!monster || (monster.kind !== 'boss' && monster.kind !== 'warden')) return { mult: 1.0, shielded: false, staggered: false };
    const ai = this._ensureBossState(monster);
    if (ai.shieldActive) {
      return { mult: 0.18, shielded: true, staggered: false };
    }
    if (ai.staggerTimer > 0) {
      return { mult: isWeakpoint ? 2.6 : 2.0, shielded: false, staggered: true };
    }
    if (isWeakpoint) {
      return { mult: 2.35, shielded: false, staggered: false };
    }
    return { mult: 1.0, shielded: false, staggered: false };
  }

  _spawnShieldCrystals(boss, onSub) {
    this.clearForBoss(boss);
    const ai = this._ensureBossState(boss);
    ai.shieldActive = true;
    ai.shieldTriggered = true;
    ai.phase = 2;
    if (boss.shieldMesh) boss.shieldMesh.visible = true;

    const bPos = boss.mesh.position;
    const count = 3;
    const radius = 13.5;

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const rawX = bPos.x + Math.cos(ang) * radius;
      const rawZ = bPos.z + Math.sin(ang) * radius;
      const safe = this.physics.resolveHorizontal(rawX, rawZ, 1.4);

      const grp = new THREE.Group();
      grp.position.set(safe.x, 2.2, safe.z);

      const cMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xff4500,
        emissiveIntensity: 1.45,
        roughness: 0.18,
        metalness: 0.72
      });
      const crystal = new THREE.Mesh(this._crystalGeo, cMat);
      const ring = new THREE.Mesh(this._crystalRingGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.tex.glowGold,
        color: 0xffaa22,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      glow.scale.set(3.2, 3.2, 1);

      const hitbox = new THREE.Mesh(this._crystalHitGeo, this._crystalHitMat);
      grp.add(crystal, ring, glow, hitbox);
      this.root.add(grp);

      // Visible Energy Tether Beam linking Crystal -> Boss Chest!
      const tPos = new Float32Array(6);
      const tGeo = new THREE.BufferGeometry();
      tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
      const tLine = new THREE.Line(tGeo, new THREE.LineBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending
      }));
      tLine.frustumCulled = false;
      this.root.add(tLine);

      const entry = {
        group: grp,
        crystal,
        ring,
        hitbox,
        tetherLine: tLine,
        boss,
        hp: 120,
        maxHp: 120,
        dead: false,
        phase: i * 2.1
      };
      hitbox.userData = { isBossCrystal: true, crystalEntry: entry };
      this.crystals.push(entry);
    }

    this._rebuildCrystalHitboxes();
    this.audio.play('boss_roar', { volume: 1.0, rate: 0.88 });
    this.setAttackAlert('🛡 درع الصدع نشط! دمّر البلورات الـ 3 لكسر الدرع!', 'shield', 4.5);
    if (onSub) onSub('تحذير قتالي — المرحلة 2', 'فعّل ملِك الصدع درع الطاقة الذهبي! أطلق النار على البلورات الثلاث المتوهجة حول الساحة لكسر درعه!', 5200);
  }

  damageCrystal(crystalEntry, dmg, hitPt, onCrystalBroken, onShieldBroken) {
    if (!crystalEntry || crystalEntry.dead) return { hit: false, broken: false, shieldBroken: false };
    crystalEntry.hp -= dmg;
    const p = hitPt || crystalEntry.group.position;
    this.physics.spawnBurst(p, 0x38bdf8, 8, 6.5);
    this.audio.play('hit', { volume: 0.78, rate: 1.35 });

    // Flash crystal scale on hit
    crystalEntry.crystal.scale.setScalar(1.24);

    if (crystalEntry.hp <= 0) {
      crystalEntry.dead = true;
      this.root.remove(crystalEntry.group);
      if (crystalEntry.tetherLine) {
        this.root.remove(crystalEntry.tetherLine);
        crystalEntry.tetherLine.geometry.dispose();
      }
      this._rebuildCrystalHitboxes();
      this.physics.spawnBurst(p, 0xfacc15, 22, 10.5);
      this.audio.play('explosion', { volume: 0.82, rate: 1.25 });

      const boss = crystalEntry.boss;
      const rem = this.crystals.filter((c) => !c.dead && c.boss === boss).length;
      if (onCrystalBroken) onCrystalBroken(rem);

      if (rem === 0 && boss && !boss.dead) {
        const ai = this._ensureBossState(boss);
        ai.shieldActive = false;
        ai.staggerTimer = 4.2;
        ai.actionState = 'recover';
        ai.actionTimer = 4.2;
        if (boss.shieldMesh) boss.shieldMesh.visible = false;
        this.audio.play('boss_roar', { volume: 0.95, rate: 0.72 });
        this.setAttackAlert('⚡ تحطم الدرع! الزعيم مكشوف — ضرر مضاعف 2x الآن!', 'stagger', 4.2);
        if (onShieldBroken) onShieldBroken(boss);
        return { hit: true, broken: true, shieldBroken: true };
      }
      this.setAttackAlert(`💎 تدمرت بلورة! تبقّت ${rem} بلورات لكسر الدرع`, 'shield', 2.4);
      return { hit: true, broken: true, shieldBroken: false };
    }
    return { hit: true, broken: false, shieldBroken: false };
  }

  damageCrystalsInRadius(centerPos, radius, dmg, onCrystalBroken, onShieldBroken) {
    let any = false;
    for (let i = 0; i < this.crystals.length; i++) {
      const c = this.crystals[i];
      if (c.dead) continue;
      if (c.group.position.distanceTo(centerPos) <= radius) {
        any = true;
        this.damageCrystal(c, dmg, c.group.position, onCrystalBroken, onShieldBroken);
      }
    }
    return any;
  }

  _spawnPlasmaVolley(boss, targetPos, orbCount, isCrimson) {
    const start = boss.mesh.position.clone().add(new THREE.Vector3(0, 2.2 * boss.scale, 0));
    const toTgt = targetPos.clone().add(new THREE.Vector3(0, -0.25, 0)).sub(start);
    const baseYaw = Math.atan2(toTgt.x, toTgt.z);
    const horizDist = Math.max(1, Math.hypot(toTgt.x, toTgt.z));
    const pitch = Math.atan2(toTgt.y, horizDist);

    const spreadStep = orbCount >= 5 ? 0.16 : 0.19;
    const half = (orbCount - 1) * 0.5;
    this.audio.play('dash', { volume: 0.85, rate: isCrimson ? 0.65 : 0.95 });

    for (let i = 0; i < orbCount; i++) {
      const ang = baseYaw + (i - half) * spreadStep;
      const dir = new THREE.Vector3(
        Math.sin(ang) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(ang) * Math.cos(pitch)
      ).normalize();

      const grp = new THREE.Group();
      const core = new THREE.Mesh(this._orbGeo, isCrimson ? this._orbMatCrimson : this._orbMatCyan);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: isCrimson ? this.tex.glowRed : this.tex.glowCyan,
        color: isCrimson ? 0xff3344 : 0x38bdf8,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      glow.scale.set(1.65, 1.65, 1);
      grp.add(core, glow);
      grp.position.copy(start);
      this.root.add(grp);

      this.projectiles.push({
        mesh: grp,
        dir,
        speed: isCrimson ? 21.5 : 18.5,
        dmg: isCrimson ? 18 : 14,
        isCrimson,
        life: 3.4,
        owner: boss
      });
    }
  }

  _spawnGroundTelegraph(x, z, maxRadius, duration, hexColor) {
    const grp = new THREE.Group();
    grp.position.set(x, 0.08, z);

    const outerMat = new THREE.MeshBasicMaterial({
      color: hexColor,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const outerRing = new THREE.Mesh(this._ringGeo, outerMat);
    outerRing.scale.setScalar(maxRadius);

    const fillMat = new THREE.MeshBasicMaterial({
      color: hexColor,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const innerDisc = new THREE.Mesh(this._discGeo, fillMat);
    innerDisc.scale.setScalar(0.2);

    grp.add(outerRing, innerDisc);
    this.root.add(grp);
    const tObj = { group: grp, innerDisc, outerMat, fillMat, maxRadius, elapsed: 0, duration };
    this.telegraphs.push(tObj);
    return tObj;
  }

  _spawnChargeLaneTelegraph(startPos, dir, length, duration) {
    const grp = new THREE.Group();
    const midX = startPos.x + dir.x * (length * 0.5);
    const midZ = startPos.z + dir.z * (length * 0.5);
    grp.position.set(midX, 0.09, midZ);
    grp.rotation.y = Math.atan2(dir.x, dir.z);

    const mat = new THREE.MeshBasicMaterial({
      color: 0xff2233,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const lane = new THREE.Mesh(this._laneGeo, mat);
    lane.scale.set(1, 1, length);
    grp.add(lane);
    this.root.add(grp);
    const tObj = { group: grp, fillMat: mat, isLane: true, elapsed: 0, duration };
    this.telegraphs.push(tObj);
    return tObj;
  }

  _spawnShockwaveRing(x, z, maxRadius, hexColor) {
    const mat = new THREE.MeshBasicMaterial({
      color: hexColor,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(this._ringGeo, mat);
    mesh.position.set(x, 0.16, z);
    mesh.scale.setScalar(1.2);
    this.root.add(mesh);
    this.shockwaves.push({ mesh, mat, radius: 1.2, maxRadius, life: 0.48, maxLife: 0.48 });
  }

  syncBossHUD(boss, dt) {
    const wrap = document.getElementById('boss-wrap');
    if (!wrap) return;
    if (!boss || boss.dead) {
      if (this._lastBossId !== -1) {
        this._lastBossId = -1;
        this.setAttackAlert('');
      }
      return;
    }

    const ai = this._ensureBossState(boss);
    const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
    if (this._lastBossId !== boss.id) {
      this._lastBossId = boss.id;
      this._trailPct = pct;
    } else {
      this._trailPct = THREE.MathUtils.lerp(this._trailPct, pct, Math.min(1, dt * 2.8));
    }

    const fill = document.getElementById('boss-fill');
    const trail = document.getElementById('boss-trail');
    const phaseEl = document.getElementById('boss-phase-badge');
    if (fill) {
      fill.style.width = `${pct.toFixed(1)}%`;
      fill.classList.toggle('shielded', ai.shieldActive);
      fill.classList.toggle('staggered', ai.staggerTimer > 0);
    }
    if (trail) trail.style.width = `${Math.max(pct, this._trailPct).toFixed(1)}%`;

    if (phaseEl) {
      if (ai.shieldActive) {
        const rem = this.crystals.filter((c) => !c.dead && c.boss === boss).length;
        phaseEl.textContent = `🛡 الدرع نشط • بلورات متبقية: ${rem}/3`;
        phaseEl.className = 'boss-phase-badge shield';
      } else if (ai.staggerTimer > 0) {
        phaseEl.textContent = `⚡ مكشوف! ضرر مضاعف 2x (${ai.staggerTimer.toFixed(1)}ث)`;
        phaseEl.className = 'boss-phase-badge stagger';
      } else if (boss.kind === 'boss') {
        const pLabel = ai.phase === 3 ? '🔥 المرحلة 3/3 • طور الغضب القرمزي' : (ai.phase === 2 ? '⚔️ المرحلة 2/3 • الصدع المتصاعد' : 'المرحلة 1/3');
        phaseEl.textContent = pLabel;
        phaseEl.className = 'boss-phase-badge' + (ai.phase === 3 ? ' p3' : '');
      } else {
        phaseEl.textContent = boss.hp <= boss.maxHp * 0.5 ? '🔥 حارس غاضب — المرحلة 2/2' : 'حارس عملاق — المرحلة 1/2';
        phaseEl.className = 'boss-phase-badge' + (boss.hp <= boss.maxHp * 0.5 ? ' p3' : '');
      }
    }
  }

  update(dt, elapsed, { monsters, playerPos, playerOnGround, inVehicle, safeHouse, weather, onPlayerDamaged, onBossPhaseChange, onSub }) {
    // 1. Fade attack alert pill
    if (this._alertTimer > 0) {
      this._alertTimer -= dt;
      if (this._alertTimer <= 0) this.setAttackAlert('');
    }

    // 2. Update Ground Telegraphs & Shockwave Rings
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const t = this.telegraphs[i];
      t.elapsed += dt;
      const p = Math.min(1, t.elapsed / t.duration);
      if (t.isLane) {
        t.fillMat.opacity = 0.28 + Math.sin(elapsed * 26) * 0.22;
      } else if (t.innerDisc) {
        t.innerDisc.scale.setScalar(Math.max(0.2, p * t.maxRadius));
        t.fillMat.opacity = 0.22 + p * 0.35;
      }
      if (t.elapsed >= t.duration) {
        this.root.remove(t.group);
        this.telegraphs.splice(i, 1);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.root.remove(sw.mesh);
        sw.mat.dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const p = 1 - sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(1.2 + p * sw.maxRadius);
      sw.mat.opacity = (1 - p) * 0.9;
    }

    // 3. Animate Rift Shield Crystals & Tethers
    for (let i = this.crystals.length - 1; i >= 0; i--) {
      const c = this.crystals[i];
      if (c.dead || !c.boss || c.boss.dead) {
        if (!c.dead) {
          c.dead = true;
          this.root.remove(c.group);
          if (c.tetherLine) {
            this.root.remove(c.tetherLine);
            c.tetherLine.geometry.dispose();
          }
          this._rebuildCrystalHitboxes();
        }
        this.crystals.splice(i, 1);
        continue;
      }
      c.group.position.y = 2.25 + Math.sin(elapsed * 3.2 + c.phase) * 0.35;
      c.crystal.rotation.y = elapsed * 2.4 + c.phase;
      c.crystal.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 10));
      c.ring.rotation.x = elapsed * 1.8;
      c.ring.rotation.y = -elapsed * 1.4;

      const bp = c.boss.mesh.position;
      const cp = c.group.position;
      const posAttr = c.tetherLine.geometry.attributes.position;
      posAttr.setXYZ(0, cp.x, cp.y, cp.z);
      posAttr.setXYZ(1, bp.x, bp.y + 1.9 * c.boss.scale, bp.z);
      posAttr.needsUpdate = true;
    }

    // 4. Update Flying Plasma Orbs
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.mesh.position.addScaledVector(pr.dir, pr.speed * dt);
      const pos = pr.mesh.position;

      const hitPlayer = playerPos && pos.distanceTo(playerPos) < (inVehicle ? 2.4 : 1.35);
      const hitGroundOrWall = pos.y <= 0.15 || this.physics.isBlockedPoint(pos.x, pos.z, 0.35);
      if (hitPlayer || hitGroundOrWall || pr.life <= 0) {
        this.physics.spawnBurst(pos, pr.isCrimson ? 0xff2a3c : 0x38bdf8, hitPlayer ? 12 : 6, 7.5);
        if (hitPlayer && onPlayerDamaged) {
          onPlayerDamaged(pr.dmg, pr.isCrimson, pr.owner ? pr.owner.mesh.position : pos);
        }
        this.root.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // 5. Run Multi-Phase Boss AI for Active 'boss' & 'warden' Enemies
    let activeHudBoss = null;
    for (let i = 0; i < monsters.monsters.length; i++) {
      const m = monsters.monsters[i];
      if (m.dead || (m.kind !== 'boss' && m.kind !== 'warden')) continue;
      if (!activeHudBoss || m.kind === 'boss') activeHudBoss = m;

      const ai = this._ensureBossState(m);
      const isKing = m.kind === 'boss';
      const hpRatio = m.hp / m.maxHp;

      // Animate Boss Crown Halo & Shield Sphere
      if (m.haloRing) {
        m.haloRing.rotation.z = elapsed * (ai.phase === 3 ? 2.8 : 1.2);
        m.haloRing.rotation.x = Math.sin(elapsed * 1.4) * 0.25;
      }
      if (m.shieldMesh && m.shieldMesh.visible) {
        m.shieldMesh.rotation.y = elapsed * 1.4;
        m.shieldMesh.rotation.x = elapsed * 0.7;
      }

      // Trigger Phase 2 Rift Shield at 66% HP (Rift King only!)
      if (isKing && !ai.shieldTriggered && hpRatio <= 0.66 && hpRatio > 0.05) {
        this._spawnShieldCrystals(m, onSub);
      }

      // Trigger Phase 3 Crimson Berserk at 33% HP (Rift King only!)
      if (isKing && !ai.enragePhase3Triggered && hpRatio <= 0.33 && hpRatio > 0) {
        ai.enragePhase3Triggered = true;
        ai.phase = 3;
        m.enraged = true;
        m.speed = 6.45;
        if (weather) {
          weather.setMode('apocalypse', true);
          weather.triggerLightning(m.mesh.position);
        }
        this.audio.play('boss_roar', { volume: 1.0, rate: 0.82 });
        this.setAttackAlert('🔥 المرحلة النهائية 3/3 — طور الغضب القرمزي!', 'danger', 3.6);
        if (onBossPhaseChange) onBossPhaseChange(m, 3);
      }

      // Skip special attacks if player is inside Safe House sanctuary
      const playerSafe = safeHouse && playerPos && safeHouse.isInsideSafeZone(playerPos.x, playerPos.z);
      const dist = playerPos ? Math.hypot(playerPos.x - m.mesh.position.x, playerPos.z - m.mesh.position.z) : 999;

      // Handle Staggered Recovery State (kneels down & exposes glowing chest core!)
      if (ai.staggerTimer > 0) {
        ai.staggerTimer -= dt;
        m.specialLock = true;
        m.bodyPivot.rotation.x = THREE.MathUtils.lerp(m.bodyPivot.rotation.x, 0.48, dt * 8);
        m.bodyPivot.position.y = THREE.MathUtils.lerp(m.bodyPivot.position.y, 0.62 * m.scale, dt * 8);
        if (ai.staggerTimer <= 0) {
          m.specialLock = false;
          ai.actionState = 'chase';
          ai.abilityCd = 2.6;
        }
        continue;
      }

      // Handle Active Boss Special Abilities
      if (ai.actionState === 'windup_slam') {
        m.specialLock = true;
        ai.actionTimer -= dt;
        // Raise both giant arms skyward before slamming!
        m.armL.rotation.x = THREE.MathUtils.lerp(m.armL.rotation.x, -2.75, dt * 7);
        m.armR.rotation.x = THREE.MathUtils.lerp(m.armR.rotation.x, -2.75, dt * 7);
        if (ai.actionTimer <= 0) {
          // DETONATE SEISMIC SHOCKWAVE!
          const bx = m.mesh.position.x;
          const bz = m.mesh.position.z;
          const rad = ai.slamRadius;
          this._spawnShockwaveRing(bx, bz, rad, isKing ? 0xff2a3c : 0x38bdf8);
          this.physics.spawnBurst(new THREE.Vector3(bx, 0.4, bz), isKing ? 0xff4500 : 0x38bdf8, 22, 10.5);
          this.audio.play('explosion', { volume: 0.92, rate: 0.72 });

          if (playerPos && !playerSafe) {
            const pDist = Math.hypot(playerPos.x - bx, playerPos.z - bz);
            // Jumping cleanly over the ground shockwave avoids damage!
            if (pDist < rad && (playerOnGround || inVehicle)) {
              if (onPlayerDamaged) onPlayerDamaged(isKing ? 28 : 20, true, m.mesh.position);
            }
          }
          m.specialLock = false;
          ai.actionState = 'chase';
          ai.abilityCd = ai.phase === 3 ? 3.2 : 4.8;
        }
        continue;
      }

      if (ai.actionState === 'windup_charge') {
        m.specialLock = true;
        ai.actionTimer -= dt;
        m.bodyPivot.rotation.x = THREE.MathUtils.lerp(m.bodyPivot.rotation.x, 0.35, dt * 9);
        m.mesh.lookAt(m.mesh.position.x + ai.chargeDir.x * 10, 0, m.mesh.position.z + ai.chargeDir.z * 10);
        if (ai.actionTimer <= 0) {
          ai.actionState = 'charging';
          ai.actionTimer = 0.95;
          this.audio.play('boss_roar', { volume: 0.9, rate: 1.08 });
        }
        continue;
      }

      if (ai.actionState === 'charging') {
        m.specialLock = true;
        ai.actionTimer -= dt;
        const chargeSpd = isKing ? 21.5 : 17.5;
        const nx = m.mesh.position.x + ai.chargeDir.x * chargeSpd * dt;
        const nz = m.mesh.position.z + ai.chargeDir.z * chargeSpd * dt;
        const res = this.physics.resolveHorizontal(nx, nz, 0.95);
        const hitWall = Math.hypot(res.x - nx, res.z - nz) > 0.14;
        m.mesh.position.x = res.x;
        m.mesh.position.z = res.z;

        if (playerPos && !playerSafe && Math.hypot(playerPos.x - res.x, playerPos.z - res.z) < 2.65) {
          if (onPlayerDamaged) onPlayerDamaged(isKing ? 30 : 22, true, m.mesh.position);
          ai.actionTimer = 0;
        }
        if (hitWall || ai.actionTimer <= 0) {
          if (hitWall) {
            // Slammed into a Khartoum building -> Staggered for 2.2s!
            this.physics.spawnBurst(new THREE.Vector3(res.x, 1.5, res.z), 0xfacc15, 16, 8);
            this.audio.play('crash', { volume: 0.85 });
            ai.staggerTimer = 2.2;
            this.setAttackAlert('⚡ اصطدم الزعيم بالمبنى! استغل الفرصة — ضرر مضاعف!', 'stagger', 2.2);
          } else {
            m.specialLock = false;
            ai.actionState = 'chase';
            ai.abilityCd = ai.phase === 3 ? 2.8 : 4.2;
          }
        }
        continue;
      }

      m.specialLock = false;
      if (playerSafe || dist > 68) continue;

      // Cooldown tick to trigger next Boss Special Attack!
      ai.abilityCd -= dt;
      if (ai.abilityCd <= 0) {
        if (dist < (isKing ? 9.5 : 7.5)) {
          // Close range -> Telegraphed Seismic Ground Slam!
          ai.actionState = 'windup_slam';
          ai.actionTimer = isKing ? (ai.phase === 3 ? 0.95 : 1.15) : 1.15;
          this._spawnGroundTelegraph(m.mesh.position.x, m.mesh.position.z, ai.slamRadius, ai.actionTimer, isKing ? 0xff2a3c : 0x38bdf8);
          this.audio.play('boss_roar', { volume: 0.78, rate: 0.92 });
          this.setAttackAlert('⚠ موجة صدمة أرضية — اقفز أو راوغ للخارج!', 'danger', ai.actionTimer + 0.2);
        } else if (dist >= 11 && dist < 34 && (ai.phase >= 2 || !isKing && hpRatio <= 0.55) && Math.random() < 0.48) {
          // Mid range in Phase 2/3 -> Telegraphed Bull Rush Charge!
          ai.chargeDir.set(playerPos.x - m.mesh.position.x, 0, playerPos.z - m.mesh.position.z).normalize();
          ai.actionState = 'windup_charge';
          ai.actionTimer = 0.85;
          this._spawnChargeLaneTelegraph(m.mesh.position, ai.chargeDir, 22, ai.actionTimer);
          this.setAttackAlert('⚠ اندفاع وحشي سريع — ابتعد عن المسار الأحمر!', 'danger', 1.4);
        } else {
          // Ranged -> Tracking Crimson / Cyan Plasma Volley!
          const count = isKing ? (ai.phase === 3 ? 5 : 3) : 2;
          this._spawnPlasmaVolley(m, playerPos, count, isKing);
          this.setAttackAlert(isKing ? '⚠ قذائف الصدع القرمزي!' : '⚠ قذائف طاقة الحارس!', 'danger', 1.2);
          ai.abilityCd = ai.phase === 3 ? 3.2 : (isKing ? 4.4 : 5.2);
        }
      }
    }

    this.syncBossHUD(activeHudBoss, dt);
  }
}
