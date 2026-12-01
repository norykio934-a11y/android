const KIND_TO_CODE = { stalker: 0, mimic: 1, impostor: 2, warden: 3, boss: 4 };
const CODE_TO_KIND = ['stalker', 'mimic', 'impostor', 'warden', 'boss'];
import * as THREE from 'three';
import { addGlowSprite } from './world.js';

const WHISPERS = [
  '«يا زول… ما تقدر تهرب من شارع النيل…»',
  '«الزمن وقف في الخرطوم… انضم لينا في الظل…»',
  '«أوعى تلتفت وراك…»',
  '«السوق العربي كلو محاصر…»'
];

const IMPOSTOR_WHISPERS = [
  '«يا صاحبي أنا هنا جنب الكبري… تعال ساعدني!»',
  '«ده أنا! ما تضربني… قرب بس…»',
  '«نسخت صوت صاحبك… حتعرف تفرّق بينا؟»'
];

export class MonsterManager {
  constructor(scene, physics, tex, audio) {
    this.scene = scene;
    this.physics = physics;
    this.tex = tex;
    this.audio = audio;
    this.monsters = [];
    this.hitboxes = [];
    this.nextId = 1;
    this.isRemoteControlled = false;
    this.customAssets = {};

    this.stalkerMat = new THREE.MeshStandardMaterial({
      map: tex.monsterAlbedo,
      normalMap: tex.monsterNormal,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.52,
      metalness: 0.15
    });
    this.mimicMat = new THREE.MeshStandardMaterial({
      map: tex.monsterAlbedo,
      normalMap: tex.monsterNormal,
      normalScale: new THREE.Vector2(1.2, 1.2),
      color: 0x7cb8e8,
      emissive: 0x082238,
      emissiveIntensity: 0.75,
      roughness: 0.42,
      metalness: 0.35
    });
    this.impostorJacketMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      emissive: 0x160a02,
      emissiveIntensity: 0.45,
      roughness: 0.65
    });
    this.impostorFaceMat = new THREE.MeshStandardMaterial({
      color: 0x141010,
      roughness: 0.85
    });
    this.bossMat = new THREE.MeshStandardMaterial({
      map: tex.bossAlbedo,
      normalMap: tex.monsterNormal,
      normalScale: new THREE.Vector2(1.6, 1.6),
      emissiveMap: tex.bossEmissive,
      emissive: new THREE.Color(0xff6b00),
      emissiveIntensity: 1.45,
      roughness: 0.48,
      metalness: 0.42
    });
    this.boneMat = new THREE.MeshStandardMaterial({ color: 0xcbc0ac, roughness: 0.6 });
    this.clawMat = new THREE.MeshStandardMaterial({ color: 0x16161c, metalness: 0.85, roughness: 0.25 });
    this.hitboxMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  }

  registerCustomModel(slot, url, modelLib) {
    this.customAssets[slot] = { url, modelLib };
  }

  _rebuildHitboxes() {
    this.hitboxes = [];
    for (let i = 0; i < this.monsters.length; i++) {
      const m = this.monsters[i];
      if (!m.dead) {
        if (m.coreHit) this.hitboxes.push(m.coreHit);
        this.hitboxes.push(m.headHit, m.bodyHit);
      }
    }
  }

  getBoss() {
    return this.monsters.find((m) => m.kind === 'boss' && !m.dead) || null;
  }

  clearAll() {
    for (const m of this.monsters) {
      this.scene.remove(m.mesh);
    }
    this.monsters = [];
    this.hitboxes = [];
  }

  findById(id) {
    return this.monsters.find((m) => m.id === id) || null;
  }

  serializeSnapshot() {
    const out = [];
    for (let i = 0; i < this.monsters.length; i++) {
      const m = this.monsters[i];
      out.push([
        m.id,
        KIND_TO_CODE[m.kind] ?? 0,
        Number(m.mesh.position.x.toFixed(2)),
        Number(m.mesh.position.z.toFixed(2)),
        Number(m.mesh.rotation.y.toFixed(2)),
        Math.max(0, Math.round(m.hp)),
        Math.round(m.maxHp),
        m.atkAnim > 0.05 ? 1 : 0,
        m.dead ? 1 : 0
      ]);
    }
    return out;
  }

  applyRemoteSnapshot(list, onBossOrWardenHp = null) {
    if (!Array.isArray(list)) return;
    const seenIds = new Set();
    let anyBoss = null;
    let anyWarden = null;

    for (let i = 0; i < list.length; i++) {
      const row = list[i];
      if (!Array.isArray(row) || row.length < 9) continue;
      const [id, kCode, x, z, ry, hp, maxHp, atkFlag, deadFlag] = row;
      seenIds.add(id);

      let m = this.findById(id);
      if (!m) {
        if (deadFlag) continue; // Don't spawn already-dead monsters
        const kind = CODE_TO_KIND[kCode] || 'stalker';
        m = this.spawn(kind, x, z, id);
        m.mesh.rotation.y = ry;
      }

      const prevHp = m.hp;
      m.hp = hp;
      m.maxHp = maxHp || m.maxHp;
      if (hp < prevHp) m.flinch = 0.14;

      if (!m.netTarget) {
        m.netTarget = { x, z, ry };
      } else {
        m.netMoving = Math.hypot(x - m.netTarget.x, z - m.netTarget.z) > 0.04;
        m.netTarget.x = x;
        m.netTarget.z = z;
        m.netTarget.ry = ry;
      }
      if (atkFlag && m.atkAnim <= 0) m.atkAnim = 0.3;

      if (m.hpBar && m.hp < m.maxHp && !deadFlag) {
        m.hpBg.visible = m.hpBar.visible = true;
        m.hpBar.scale.x = Math.max(0.01, m.hp / m.maxHp);
      }

      if (deadFlag && !m.dead) {
        m.dead = true;
        m.deathTimer = 0.72;
        if (m.hpBg) m.hpBg.visible = m.hpBar.visible = false;
        this._rebuildHitboxes();
        this.physics.spawnBurst(m.mesh.position.clone().add(new THREE.Vector3(0, 1.3 * m.scale, 0)), 0xff6b00, m.kind === 'boss' ? 24 : 10, 7.2);
      }

      if (m.kind === 'boss' && !m.dead) anyBoss = m;
      if (m.kind === 'warden' && !m.dead) anyWarden = m;
    }

    // Remove stale remote monsters no longer on Host
    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];
      if (!seenIds.has(m.id) && !m.dead) {
        this.scene.remove(m.mesh);
        this.monsters.splice(i, 1);
        this._rebuildHitboxes();
      }
    }

    if (onBossOrWardenHp) {
      if (anyBoss) onBossOrWardenHp('boss', anyBoss.hp, anyBoss.maxHp);
      else if (anyWarden) onBossOrWardenHp('warden', anyWarden.hp, anyWarden.maxHp);
      else onBossOrWardenHp(null, 0, 1);
    }
  }

  updateRemote(dt, elapsed, camera) {
    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];
      if (m.dead) {
        m.deathTimer -= dt;
        m.bodyPivot.position.y = THREE.MathUtils.lerp(m.bodyPivot.position.y, 0.25 * m.scale, dt * 9);
        m.legL.rotation.x = THREE.MathUtils.lerp(m.legL.rotation.x, 1.1, dt * 10);
        m.legR.rotation.x = THREE.MathUtils.lerp(m.legR.rotation.x, -0.8, dt * 10);
        m.armL.rotation.x = THREE.MathUtils.lerp(m.armL.rotation.x, -2.1, dt * 9);
        m.armR.rotation.x = THREE.MathUtils.lerp(m.armR.rotation.x, -1.8, dt * 9);
        m.mesh.rotation.x = THREE.MathUtils.lerp(m.mesh.rotation.x, -Math.PI / 2, dt * 7.5);
        m.mesh.position.y = Math.max(-0.22, m.mesh.position.y - 0.35 * dt);
        if (m.deathTimer <= 0) {
          this.scene.remove(m.mesh);
          this.monsters.splice(i, 1);
        }
        continue;
      }

      if (m.mixer) m.mixer.update(dt);
      if (m.mesh.userData.core) m.mesh.userData.core.rotation.y = elapsed * 3.5;
      if (m.hpBg && m.hpBg.visible) {
        m.hpBg.lookAt(camera.position);
        m.hpBar.lookAt(camera.position);
      }

      if (m.netTarget) {
        const k = Math.min(1, dt * 14);
        const dx = m.netTarget.x - m.mesh.position.x;
        const dz = m.netTarget.z - m.mesh.position.z;
        if (Math.hypot(dx, dz) > 16) {
          m.mesh.position.x = m.netTarget.x;
          m.mesh.position.z = m.netTarget.z;
        } else {
          m.mesh.position.x += dx * k;
          m.mesh.position.z += dz * k;
        }
        let yd = m.netTarget.ry - m.mesh.rotation.y;
        while (yd > Math.PI) yd -= Math.PI * 2;
        while (yd < -Math.PI) yd += Math.PI * 2;
        m.mesh.rotation.y += yd * k;

        if (m.netMoving || Math.hypot(dx, dz) > 0.08) {
          m.walkPhase += dt * m.speed * 2.2;
          const sw = Math.sin(m.walkPhase);
          m.legL.rotation.x = sw * 0.72;
          m.legR.rotation.x = -sw * 0.72;
          m.armL.rotation.x = -0.68 - sw * 0.42;
          m.armR.rotation.x = -0.68 + sw * 0.42;
          m.bodyPivot.position.y = (0.94 + Math.abs(sw) * 0.07) * m.scale;
        }
      }

      if (m.flinch > 0) {
        m.flinch -= dt;
        m.bodyPivot.rotation.x = -0.35;
      } else {
        m.bodyPivot.rotation.x = THREE.MathUtils.lerp(m.bodyPivot.rotation.x, 0, dt * 10);
      }
      if (m.atkAnim > 0) {
        m.atkAnim -= dt;
        const slash = Math.sin((m.atkAnim / 0.34) * Math.PI);
        m.armL.rotation.x = -2.25 * slash;
        m.armR.rotation.x = -2.25 * slash;
      }
    }
  }

  getWarden() {
    return this.monsters.find((m) => m.kind === 'warden' && !m.dead) || null;
  }

  spawn(kind, x, z, forcedId = null) {
    const isBoss = kind === 'boss';
    const isWarden = kind === 'warden';
    const isMimic = kind === 'mimic';
    const isImpostor = kind === 'impostor';
    const s = isBoss ? 1.78 : (isWarden ? 1.44 : (isMimic ? 1.08 : 1.02));
    const skin = (isBoss || isWarden) ? this.bossMat : (isImpostor ? this.impostorJacketMat : (isMimic ? this.mimicMat : this.stalkerMat));
    const eyeHex = isBoss ? 0xff2a2a : (isWarden ? 0x38bdf8 : (isImpostor ? 0xffd166 : (isMimic ? 0x38bdf8 : 0xffbe33)));
    const eyeGlow = isBoss ? this.tex.glowRed : ((isMimic || isWarden) ? this.tex.glowCyan : this.tex.glowGold);

    const root = new THREE.Group();
    root.position.set(x, 0, z);

    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.94 * s;
    root.add(bodyPivot);

    // Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34 * s, 0.24 * s, 0.84 * s, 10), skin);
    torso.scale.set(1.12, 1.0, 0.72);
    torso.position.y = 0.42 * s;
    torso.rotation.x = isImpostor ? 0.08 : 0.22;
    torso.castShadow = true;
    bodyPivot.add(torso);

    if (isImpostor) {
      // Disguised as Co-op Teammate's tactical vest + eerie glitching golden wireframe aura
      const vest = new THREE.Mesh(new THREE.BoxGeometry(0.54 * s, 0.48 * s, 0.36 * s), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 }));
      vest.position.y = 0.46 * s;
      bodyPivot.add(vest);
      const glitchAura = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.75 * s, 1),
        new THREE.MeshBasicMaterial({ color: 0xffaa33, wireframe: true, transparent: true, opacity: 0.28 })
      );
      glitchAura.position.y = 0.55 * s;
      bodyPivot.add(glitchAura);
      root.userData.core = glitchAura;
    } else {
      // Exposed bone ribs & dorsal spikes for Stalker / Mimic / Boss
      for (let r = 0; r < 3; r++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry((0.26 - r * 0.025) * s, 0.024 * s, 5, 10, Math.PI), this.boneMat);
        rib.position.set(0, (0.52 - r * 0.12) * s, 0.1 * s);
        rib.rotation.x = Math.PI / 2 + 0.2;
        bodyPivot.add(rib);
      }
      for (let sp = 0; sp < 4; sp++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055 * s, 0.26 * s, 5), this.boneMat);
        spike.position.set(0, (0.18 + sp * 0.18) * s, -0.24 * s);
        spike.rotation.x = -1.25;
        bodyPivot.add(spike);
      }
    }

    let haloRing = null;
    let shieldMesh = null;
    let coreHit = null;
    if (isBoss || isWarden) {
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry((isBoss ? 0.28 : 0.20) * s, 0),
        new THREE.MeshBasicMaterial({ color: isBoss ? 0xff7b00 : 0x38bdf8 })
      );
      core.position.set(0, 0.46 * s, 0.26 * s);
      bodyPivot.add(core);
      addGlowSprite(bodyPivot, isBoss ? this.tex.glowGold : this.tex.glowCyan, isBoss ? 3.2 : 2.1, 0, 0.46 * s, 0.30 * s);
      root.userData.core = core;

      const pauldronMat = new THREE.MeshStandardMaterial({
        color: isBoss ? 0x2a090d : 0x0b1f33,
        emissive: isBoss ? 0x991b1b : 0x0284c7,
        emissiveIntensity: 0.75,
        metalness: 0.75,
        roughness: 0.28
      });
      [-1, 1].forEach((side) => {
        const pld = new THREE.Mesh(new THREE.ConeGeometry(0.26 * s, 0.42 * s, 6), pauldronMat);
        pld.position.set(side * 0.48 * s, 0.86 * s, 0.04 * s);
        pld.rotation.z = -side * 0.55;
        bodyPivot.add(pld);
      });

      haloRing = new THREE.Mesh(
        new THREE.TorusGeometry((isBoss ? 0.92 : 0.68) * s, 0.045 * s, 6, 20),
        new THREE.MeshBasicMaterial({ color: isBoss ? 0xf59e0b : 0x38bdf8 })
      );
      haloRing.position.set(0, 1.05 * s, -0.34 * s);
      bodyPivot.add(haloRing);

      if (isBoss) {
        shieldMesh = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1.55 * s, 1),
          new THREE.MeshBasicMaterial({
            color: 0xfacc15,
            wireframe: true,
            transparent: true,
            opacity: 0.46
          })
        );
        shieldMesh.position.set(0, 1.35 * s, 0);
        shieldMesh.visible = false;
        root.add(shieldMesh);
      }

      coreHit = new THREE.Mesh(new THREE.BoxGeometry(0.54 * s, 0.54 * s, 0.56 * s), this.hitboxMat);
      coreHit.position.set(0, 1.38 * s, 0.34 * s);
      root.add(coreHit);
    }

    // Head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.92 * s, 0.16 * s);
    bodyPivot.add(headGroup);

    const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24 * s, 1), isImpostor ? this.impostorFaceMat : skin);
    skull.scale.set(0.92, 1.15, 1.04);
    headGroup.add(skull);

    if (!isImpostor) {
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.24 * s, 0.11 * s, 0.22 * s), skin);
      jaw.position.set(0, -0.19 * s, 0.08 * s);
      jaw.rotation.x = 0.3;
      headGroup.add(jaw);
      for (let f = -1; f <= 1; f += 2) {
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.022 * s, 0.09 * s, 4), this.boneMat);
        fang.position.set(f * 0.065 * s, -0.12 * s, 0.18 * s);
        fang.rotation.x = Math.PI;
        headGroup.add(fang);
      }
    }

    const eyeMat = new THREE.MeshBasicMaterial({ color: eyeHex });
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.042 * s, 8, 8), eyeMat);
    eL.position.set(-0.085 * s, 0.04 * s, 0.22 * s);
    const eR = eL.clone(); eR.position.x = 0.085 * s;
    headGroup.add(eL, eR);
    addGlowSprite(headGroup, eyeGlow, isBoss ? 2.6 : 1.15, 0, 0.04 * s, 0.25 * s);

    if (isBoss || isWarden || isMimic) {
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.068 * s, (isBoss ? 0.56 : 0.28) * s, 6), this.boneMat);
        horn.position.set(side * 0.2 * s, 0.24 * s, -0.02 * s);
        horn.rotation.z = -side * 0.5;
        horn.rotation.x = 0.24;
        headGroup.add(horn);
      });
    }

    // Articulated Arms + Claws
    const buildArm = (side) => {
      const sh = new THREE.Group();
      sh.position.set(side * 0.44 * s, 0.76 * s, 0.08 * s);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.085 * s, 0.54 * s, 8), skin);
      upper.position.y = -0.25 * s;
      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * s, 0.065 * s, 0.54 * s, 8), isImpostor ? this.impostorFaceMat : skin);
      fore.position.set(0, -0.66 * s, 0.18 * s);
      fore.rotation.x = -0.62;
      sh.add(upper, fore);
      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.025 * s, 0.28 * s, 5), this.clawMat);
        claw.position.set(c * 0.042 * s, -0.92 * s, 0.36 * s);
        claw.rotation.x = 0.92;
        sh.add(claw);
      }
      bodyPivot.add(sh);
      return sh;
    };
    const armL = buildArm(-1);
    const armR = buildArm(1);

    // Articulated Legs
    const buildLeg = (side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.2 * s, 0.94 * s, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * s, 0.1 * s, 0.52 * s, 8), skin);
      thigh.position.y = -0.25 * s;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.095 * s, 0.075 * s, 0.52 * s, 8), skin);
      shin.position.set(0, -0.68 * s, -0.05 * s);
      hip.add(thigh, shin);
      root.add(hip);
      return hip;
    };
    const legL = buildLeg(-1);
    const legR = buildLeg(1);

    // 2-Box Precision Hitboxes
    const bodyHit = new THREE.Mesh(new THREE.BoxGeometry(0.98 * s, 1.56 * s, 0.8 * s), this.hitboxMat);
    bodyHit.position.set(0, 0.88 * s, 0);
    const headHit = new THREE.Mesh(new THREE.BoxGeometry(0.64 * s, 0.64 * s, 0.64 * s), this.hitboxMat);
    headHit.position.set(0, 1.88 * s, 0.14 * s);
    root.add(bodyHit, headHit);

    let hpBg = null;
    let hpBar = null;
    if (!isBoss) {
      hpBg = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.09), new THREE.MeshBasicMaterial({ color: 0x18181b, side: THREE.DoubleSide }));
      hpBg.position.y = 2.4 * s;
      hpBar = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.06), new THREE.MeshBasicMaterial({ color: isImpostor ? 0xf59e0b : 0xef4444, side: THREE.DoubleSide }));
      hpBar.position.set(0, 2.4 * s, 0.01);
      hpBg.visible = hpBar.visible = false;
      root.add(hpBg, hpBar);
    }

    this.scene.add(root);

    const maxHp = isBoss ? 1550 : (isWarden ? 680 : (isImpostor ? 175 : (isMimic ? 125 : 90)));
    const mId = forcedId !== null ? forcedId : this.nextId++;
    const monster = {
      id: mId, kind, mesh: root, netTarget: null, netMoving: false, bodyPivot, headGroup, armL, armR, legL, legR,
      hpBg, hpBar, bodyHit, headHit, coreHit, haloRing, shieldMesh, specialLock: false, isArenaBoss: false, scale: s,
      hp: maxHp, maxHp,
      speed: isBoss ? 4.85 : (isWarden ? 5.55 : (isImpostor ? 5.85 : (isMimic ? 5.6 : 5.0))),
      dmg: isBoss ? 25 : (isWarden ? 21 : (isImpostor ? 18 : (isMimic ? 15 : 12))),
      cashReward: isBoss ? 500 : (isWarden ? 320 : (isImpostor ? 140 : (isMimic ? 90 : 60))),
      walkPhase: Math.random() * 6,
      atkCd: 0, atkAnim: 0, blinkCd: 3.6, growlCd: 3 + Math.random() * 5,
      flinch: 0, enraged: false, dead: false, deathTimer: 0
    };
    bodyHit.userData = { monster, isHead: false, isWeakpoint: false };
    headHit.userData = { monster, isHead: true, isWeakpoint: false };
    if (coreHit) coreHit.userData = { monster, isHead: false, isWeakpoint: true };

    // Attach optional Mixamo/GLB skeletal monster model if dropped into public/models/
    const customSlot = isBoss ? this.customAssets.boss : this.customAssets.monster;
    if (customSlot) {
      customSlot.modelLib.loadGLTF(customSlot.url).then(({ scene: gScene, animations }) => {
        if (monster.dead) return;
        const fitted = customSlot.modelLib.fitModelToSize(gScene, 2.05 * s, true, 0);
        bodyPivot.visible = false;
        legL.visible = false;
        legR.visible = false;
        root.add(fitted);
        if (animations && animations.length > 0) {
          monster.mixer = new THREE.AnimationMixer(fitted);
          monster.mixer.clipAction(animations[0]).play();
        }
      }).catch(() => {});
    }

    this.monsters.push(monster);
    this._rebuildHitboxes();
    return monster;
  }

  damage(monster, amount, isHead, hitPt, knockbackFrom, knockStrength = 0) {
    if (monster.dead) return { killed: false, enragedNow: false };
    monster.hp -= amount;
    monster.flinch = 0.15;
    this.physics.spawnBurst(hitPt, isHead ? 0xff2e2e : 0xffa62b, isHead ? 9 : 5, 6.0);

    if (knockStrength > 0 && monster.kind !== 'boss') {
      const push = monster.mesh.position.clone().sub(knockbackFrom).setY(0).normalize().multiplyScalar(knockStrength);
      const next = this.physics.resolveHorizontal(monster.mesh.position.x + push.x, monster.mesh.position.z + push.z, 0.55);
      monster.mesh.position.x = next.x;
      monster.mesh.position.z = next.z;
    }

    let enragedNow = false;
    if (monster.kind === 'boss' && !monster.enraged && monster.hp <= monster.maxHp * 0.5 && monster.hp > 0) {
      monster.enraged = true;
      monster.speed = 6.1;
      enragedNow = true;
    }

    if (monster.hpBar) {
      monster.hpBg.visible = monster.hpBar.visible = true;
      monster.hpBar.scale.x = Math.max(0.01, monster.hp / monster.maxHp);
    }

    if (monster.hp <= 0) {
      monster.dead = true;
      monster.deathTimer = 0.72;
      if (monster.hpBg) monster.hpBg.visible = monster.hpBar.visible = false;
      this._rebuildHitboxes();
      this.physics.spawnBurst(
        monster.mesh.position.clone().add(new THREE.Vector3(0, 1.3 * monster.scale, 0)),
        0xff6b00,
        monster.kind === 'boss' ? 28 : 12,
        7.8
      );
      return { killed: true, enragedNow: false };
    }
    return { killed: false, enragedNow };
  }

  update(dt, elapsed, playerPos, camera, onPlayerHit, onWhisper, timeScale = 1.0, onStolenVoice = null, safeHouse = null) {
    const mdt = dt * timeScale;
    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];

      if (m.dead) {
        m.deathTimer -= mdt;
        // Multi-stage realistic collapse: knees buckle first, then torso slams to asphalt!
        m.bodyPivot.position.y = THREE.MathUtils.lerp(m.bodyPivot.position.y, 0.25 * m.scale, mdt * 9);
        m.legL.rotation.x = THREE.MathUtils.lerp(m.legL.rotation.x, 1.1, mdt * 10);
        m.legR.rotation.x = THREE.MathUtils.lerp(m.legR.rotation.x, -0.8, mdt * 10);
        m.armL.rotation.x = THREE.MathUtils.lerp(m.armL.rotation.x, -2.1, mdt * 9);
        m.armR.rotation.x = THREE.MathUtils.lerp(m.armR.rotation.x, -1.8, mdt * 9);
        m.mesh.rotation.x = THREE.MathUtils.lerp(m.mesh.rotation.x, -Math.PI / 2, mdt * 7.5);
        m.mesh.position.y = Math.max(-0.22, m.mesh.position.y - 0.35 * mdt);
        if (m.deathTimer <= 0) {
          this.scene.remove(m.mesh);
          this.monsters.splice(i, 1);
        }
        continue;
      }

      if (m.mixer) m.mixer.update(mdt);
      const pos = m.mesh.position;

      // Support single player OR multi-player array [ { pos, idx }, ... ] — chase closest target!
      let targetPos = playerPos;
      let targetIdx = 0;
      let dist = Infinity;
      if (Array.isArray(playerPos)) {
        for (let t = 0; t < playerPos.length; t++) {
          const cand = playerPos[t];
          if (!cand || !cand.pos) continue;
          const d = Math.hypot(cand.pos.x - pos.x, cand.pos.z - pos.z);
          if (d < dist) { dist = d; targetPos = cand.pos; targetIdx = cand.idx ?? t; }
        }
      } else {
        dist = Math.hypot(targetPos.x - pos.x, targetPos.z - pos.z);
      }
      if (!targetPos || !Number.isFinite(dist)) continue;

      if (m.mesh.userData.core) {
        m.mesh.userData.core.rotation.y = elapsed * 3.5;
      }
      if (m.hpBg && m.hpBg.visible) {
        m.hpBg.lookAt(camera.position);
        m.hpBar.lookAt(camera.position);
      }

      if (m.flinch > 0) {
        m.flinch -= mdt;
        m.bodyPivot.rotation.x = -0.35;
      } else {
        m.bodyPivot.rotation.x = THREE.MathUtils.lerp(m.bodyPivot.rotation.x, 0, mdt * 10);
      }

      m.headGroup.rotation.z = Math.sin(elapsed * (m.kind === 'mimic' || m.kind === 'impostor' ? 16 : 7.5) + m.walkPhase) * 0.14;

      if (m.specialLock) continue;
      const aggro = (m.kind === 'boss' || m.kind === 'warden' || m.kind === 'impostor') ? 175 : 48;
      if (dist < aggro) {
        m.growlCd -= mdt;
        if (m.growlCd <= 0 && dist < 26) {
          m.growlCd = 5.5 + Math.random() * 5;
          this.audio.playSpatial(m.kind === 'boss' ? 'boss_roar' : 'growl', dist, 36, 0.9);
        }

        if ((m.kind === 'mimic' || m.kind === 'impostor') && dist < 24 && dist > 8) {
          m.blinkCd -= mdt;
          if (m.blinkCd <= 0) {
            m.blinkCd = 4.6;
            const tx = pos.x + (Math.random() > 0.5 ? 5.2 : -5.2);
            const tz = pos.z + (targetPos.z > pos.z ? 5.2 : -5.2);
            const res = this.physics.resolveHorizontal(tx, tz, 0.55);
            pos.x = res.x;
            pos.z = res.z;
            this.physics.spawnBurst(pos.clone().add(new THREE.Vector3(0, 1.4, 0)), m.kind === 'impostor' ? 0xffb833 : 0x38bdf8, 8);
            if (dist < 22) {
              const playedRealVoice = onStolenVoice ? onStolenVoice(dist) : false;
              if (onWhisper) {
                const pool = m.kind === 'impostor' ? IMPOSTOR_WHISPERS : WHISPERS;
                onWhisper(
                  playedRealVoice ? 'الصدى — نداء بصوت مسروق' : (m.kind === 'impostor' ? 'الصدى المقلّد' : 'الصدى الخاطف'),
                  pool[Math.floor(Math.random() * pool.length)]
                );
              }
            }
          }
        }

        // Normal monsters respect your Safe House sanctuary; Base Siegers charge up to the West Gate!
        if (safeHouse && safeHouse.isInsideSafeZone(targetPos.x, targetPos.z)) {
          if (m.isBaseSieger) {
            const gx = safeHouse.bounds.minX - 1.35;
            const gz = 10.0 + (safeHouse.oz || 0);
            const gdx = gx - pos.x;
            const gdz = gz - pos.z;
            const gdist = Math.hypot(gdx, gdz);
            if (gdist > 2.2) {
              const stepX = (gdx / gdist) * m.speed * mdt;
              const stepZ = (gdz / gdist) * m.speed * mdt;
              const resolved = this.physics.resolveHorizontal(Math.min(gx, pos.x + stepX), pos.z + stepZ, 0.55);
              pos.x = resolved.x;
              pos.z = resolved.z;
              m.mesh.lookAt(gx + 2.0, 0, gz);
              m.walkPhase += mdt * m.speed * 2.35;
              const sw = Math.sin(m.walkPhase);
              m.legL.rotation.x = sw * 0.74;
              m.legR.rotation.x = -sw * 0.74;
              m.armL.rotation.x = -0.68 - sw * 0.45;
              m.armR.rotation.x = -0.68 + sw * 0.45;
              m.bodyPivot.position.y = (0.94 + Math.abs(sw) * 0.08) * m.scale;
            } else {
              m.atkAnim = 0.34;
              m.mesh.lookAt(gx + 3.0, 0, gz);
            }
          } else if (pos.x > safeHouse.bounds.minX - 1.8 && pos.x < safeHouse.bounds.maxX + 1.5 && pos.z > safeHouse.bounds.minZ - 2 && pos.z < safeHouse.bounds.maxZ + 2) {
            pos.x -= 3.5 * mdt;
          }
          continue;
        }
        const stopDist = m.kind === 'boss' ? 2.9 : 1.9;
        if (dist > stopDist) {
          const dx = targetPos.x - pos.x;
          const dz = targetPos.z - pos.z;
          const stepX = (dx / dist) * m.speed * mdt;
          const stepZ = (dz / dist) * m.speed * mdt;
          let targetX = pos.x + stepX;
          let targetZ = pos.z + stepZ;
          if (safeHouse && safeHouse.isInsideSafeZone(targetX, targetZ)) targetX = safeHouse.bounds.minX - 1.2;
          const resolved = this.physics.resolveHorizontal(targetX, targetZ, 0.55);
          pos.x = resolved.x;
          pos.z = resolved.z;
          m.mesh.lookAt(targetPos.x, 0, targetPos.z);

          m.walkPhase += mdt * m.speed * 2.35;
          const sw = Math.sin(m.walkPhase);
          m.legL.rotation.x = sw * 0.74;
          m.legR.rotation.x = -sw * 0.74;
          m.armL.rotation.x = -0.68 - sw * 0.45;
          m.armR.rotation.x = -0.68 + sw * 0.45;
          m.bodyPivot.position.y = (0.94 + Math.abs(sw) * 0.08) * m.scale;
        } else {
          m.atkCd -= mdt;
          if (m.atkCd <= 0) {
            m.atkCd = m.kind === 'boss' ? (m.enraged ? 0.82 : 1.05) : 0.92;
            m.atkAnim = 0.34;
            onPlayerHit(m.dmg, m.kind === 'boss', targetIdx, pos);
          }
        }
      }

      if (m.atkAnim > 0) {
        m.atkAnim -= mdt;
        const slash = Math.sin((m.atkAnim / 0.34) * Math.PI);
        m.armL.rotation.x = -2.25 * slash;
        m.armR.rotation.x = -2.25 * slash;
      }
    }
  }
}
