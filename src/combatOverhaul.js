import * as THREE from 'three';

// ==================== V44 AAA GUNPLAY & TACTICAL COMBAT OVERHAUL ====================
// 1. Pooled Floating 3D->2D Damage Numbers (zero GC, 60 FPS on mobile!)
// 2. Real 3D Flying RPG-7 Rocket Projectiles with Smoke Trail & Shockwave Blast
// 3. Live 3D Tactical Laser Sight Beam + Dot on Aimed Surface/Monster
// 4. Directional Red Damage Indicator Arc pointing accurately to attacking monster

export class CombatOverhaulManager {
  constructor(scene, camera, physics, vfx, audio, tex, isMobile = false) {
    this.scene = scene;
    this.camera = camera;
    this.physics = physics;
    this.vfx = vfx;
    this.audio = audio;
    this.tex = tex;
    this.isMobile = !!isMobile;

    this.root = new THREE.Group();
    this.root.name = 'CombatOverhaulRoot';
    this.scene.add(this.root);

    // --- 1. Pooled Floating Damage Numbers (14 recycled DOM spans) ---
    this.dmgPool = [];
    this.dmgLayer = document.getElementById('dmg-numbers-layer');
    if (this.dmgLayer) {
      for (let i = 0; i < 14; i++) {
        const el = document.createElement('div');
        el.className = 'dmg-num';
        el.style.display = 'none';
        this.dmgLayer.appendChild(el);
        this.dmgPool.push({
          el,
          active: false,
          worldPos: new THREE.Vector3(),
          vy: 1.4,
          life: 0,
          maxLife: 0.78
        });
      }
    }
    this._projVec = new THREE.Vector3();

    // --- 2. Live 3D Tactical Laser Beam + Impact Dot ---
    const laserPosArr = new Float32Array(6);
    this.laserGeo = new THREE.BufferGeometry();
    this.laserGeo.setAttribute('position', new THREE.BufferAttribute(laserPosArr, 3));
    this.laserMat = new THREE.LineBasicMaterial({
      color: 0xff2244,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.laserLine = new THREE.Line(this.laserGeo, this.laserMat);
    this.laserLine.frustumCulled = false;
    this.laserLine.visible = false;
    this.root.add(this.laserLine);

    this.laserDot = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex.glowRed,
      color: 0xff2244,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    this.laserDot.scale.set(0.18, 0.18, 1);
    this.laserDot.visible = false;
    this.root.add(this.laserDot);

    this._laserRay = new THREE.Raycaster();
    this._laserStart = new THREE.Vector3();
    this._laserDir = new THREE.Vector3();
    this._laserEnd = new THREE.Vector3();
    this._laserTick = 0;

    // --- 3. Real 3D Flying RPG-7 Rockets ---
    this.rockets = [];
    this._rocketBodyGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.56, 8);
    this._rocketBodyGeo.rotateX(Math.PI / 2);
    this._rocketTipGeo = new THREE.ConeGeometry(0.095, 0.28, 8);
    this._rocketTipGeo.rotateX(-Math.PI / 2);
    this._rocketMat = new THREE.MeshStandardMaterial({ color: 0x3b4d2b, roughness: 0.55, metalness: 0.35 });
    this._rocketFlameMat = new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
    this._rocketRay = new THREE.Raycaster();

    // --- 4. Directional Damage Arc State ---
    this.dmgArcTimer = 0;
    this.dmgArcAngleDeg = 0;
    this.dmgArcEl = document.getElementById('dmg-dir-arc');
  }

  spawnDamageNumber(worldPos, amount, { isHead = false, isHeavy = false, isMelee = false } = {}) {
    if (!this.dmgPool.length || !worldPos) return;
    let slot = this.dmgPool.find((d) => !d.active);
    if (!slot) {
      slot = this.dmgPool.reduce((a, b) => (a.life < b.life ? a : b));
    }
    slot.active = true;
    slot.worldPos.copy(worldPos);
    slot.worldPos.x += (Math.random() - 0.5) * 0.38;
    slot.worldPos.y += 0.25 + Math.random() * 0.22;
    slot.worldPos.z += (Math.random() - 0.5) * 0.38;
    slot.vy = isHead ? 1.85 : 1.35;
    slot.life = isHead ? 0.92 : 0.72;
    slot.maxLife = slot.life;

    const val = Math.max(1, Math.round(amount));
    slot.el.textContent = isHead ? `${val} 💥` : (isMelee ? `${val} 🔪` : String(val));
    slot.el.className = 'dmg-num' + (isHead ? ' crit' : (isHeavy ? ' heavy' : (isMelee ? ' melee' : '')));
    slot.el.style.display = 'block';
    slot.el.style.opacity = '1';
  }

  showDirectionalDamage(playerPos, playerYaw, attackerPos) {
    if (!this.dmgArcEl || !attackerPos) return;
    const dx = attackerPos.x - playerPos.x;
    const dz = attackerPos.z - playerPos.z;
    const fwdX = -Math.sin(playerYaw);
    const fwdZ = -Math.cos(playerYaw);
    const rightX = Math.cos(playerYaw);
    const rightZ = -Math.sin(playerYaw);
    const forwardDot = dx * fwdX + dz * fwdZ;
    const rightDot = dx * rightX + dz * rightZ;
    const relRad = Math.atan2(rightDot, forwardDot);
    this.dmgArcAngleDeg = (relRad * 180) / Math.PI;
    this.dmgArcTimer = 0.78;
    this.dmgArcEl.style.transform = `translate(-50%, -50%) rotate(${this.dmgArcAngleDeg.toFixed(1)}deg)`;
    this.dmgArcEl.style.opacity = '1';
  }

  spawnRpgRocket(startPos, dir, onExplode) {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(this._rocketBodyGeo, this._rocketMat);
    const tip = new THREE.Mesh(this._rocketTipGeo, this._rocketMat);
    tip.position.z = -0.38;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 6), this._rocketFlameMat);
    flame.rotation.x = Math.PI / 2;
    flame.position.z = 0.46;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.tex.glowGold,
      color: 0xff8822,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    glow.position.z = 0.36;
    glow.scale.set(0.85, 0.85, 1);
    grp.add(body, tip, flame, glow);

    const nDir = dir.clone().normalize();
    grp.position.copy(startPos);
    grp.lookAt(startPos.clone().add(nDir));
    this.root.add(grp);

    this.rockets.push({
      mesh: grp,
      dir: nDir,
      speed: 44,
      life: 2.8,
      smokeAcc: 0,
      onExplode
    });
  }

  update(dt, elapsed, { laserEnabled, laserOriginObj, showLaser, monsters, worldHitMeshes }) {
    const W = window.innerWidth;
    const H = window.innerHeight;
    for (let i = 0; i < this.dmgPool.length; i++) {
      const d = this.dmgPool[i];
      if (!d.active) continue;
      d.life -= dt;
      if (d.life <= 0) {
        d.active = false;
        d.el.style.display = 'none';
        continue;
      }
      d.worldPos.y += d.vy * dt;
      d.vy *= Math.pow(0.35, dt);
      this._projVec.copy(d.worldPos).project(this.camera);
      if (this._projVec.z > 1) {
        d.el.style.opacity = '0';
        continue;
      }
      const sx = (this._projVec.x * 0.5 + 0.5) * W;
      const sy = (-this._projVec.y * 0.5 + 0.5) * H;
      const alpha = Math.min(1, (d.life / d.maxLife) * 1.45);
      d.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${(0.88 + alpha * 0.24).toFixed(2)})`;
      d.el.style.opacity = alpha.toFixed(2);
    }

    if (this.dmgArcTimer > 0 && this.dmgArcEl) {
      this.dmgArcTimer -= dt;
      this.dmgArcEl.style.opacity = Math.max(0, this.dmgArcTimer / 0.78).toFixed(2);
    }

    if (laserEnabled && showLaser && laserOriginObj) {
      laserOriginObj.getWorldPosition(this._laserStart);
      this.camera.getWorldDirection(this._laserDir);

      this._laserTick += dt;
      if (this._laserTick >= (this.isMobile ? 0.05 : 0.016)) {
        this._laserTick = 0;
        this._laserRay.set(this.camera.position, this._laserDir);
        let bestDist = 52;
        if (monsters?.hitboxes?.length) {
          const mHits = this._laserRay.intersectObjects(monsters.hitboxes, false);
          if (mHits.length > 0 && mHits[0].distance < bestDist) bestDist = mHits[0].distance;
        }
        if (worldHitMeshes?.length) {
          const wHits = this._laserRay.intersectObjects(worldHitMeshes, false);
          if (wHits.length > 0 && wHits[0].distance < bestDist) bestDist = wHits[0].distance;
        }
        this._laserEnd.copy(this.camera.position).addScaledVector(this._laserDir, bestDist);
        this.laserDot.visible = bestDist < 51.5;
        this.laserDot.position.copy(this._laserEnd).addScaledVector(this._laserDir, -0.06);
      }

      const posAttr = this.laserGeo.attributes.position;
      posAttr.setXYZ(0, this._laserStart.x, this._laserStart.y, this._laserStart.z);
      posAttr.setXYZ(1, this._laserEnd.x, this._laserEnd.y, this._laserEnd.z);
      posAttr.needsUpdate = true;
      this.laserLine.visible = true;
    } else {
      this.laserLine.visible = false;
      this.laserDot.visible = false;
    }

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.life -= dt;
      const stepDist = r.speed * dt;
      const curPos = r.mesh.position;

      let hitPos = null;
      this._rocketRay.set(curPos, r.dir);
      this._rocketRay.far = stepDist + 0.65;

      if (monsters?.hitboxes?.length) {
        const mh = this._rocketRay.intersectObjects(monsters.hitboxes, false);
        if (mh.length > 0) hitPos = mh[0].point.clone();
      }
      if (!hitPos && worldHitMeshes?.length) {
        const wh = this._rocketRay.intersectObjects(worldHitMeshes, false);
        if (wh.length > 0) hitPos = wh[0].point.clone();
      }

      const nextPos = curPos.clone().addScaledVector(r.dir, stepDist);
      if (!hitPos && (nextPos.y <= 0.15 || this.physics.isBlockedPoint(nextPos.x, nextPos.z, 0.35))) {
        hitPos = nextPos.clone();
      }

      if (hitPos || r.life <= 0) {
        const blastAt = hitPos || curPos.clone();
        this.root.remove(r.mesh);
        this.rockets.splice(i, 1);
        if (r.onExplode) r.onExplode(blastAt);
        continue;
      }

      curPos.copy(nextPos);
      r.smokeAcc += dt;
      if (r.smokeAcc >= 0.032) {
        r.smokeAcc = 0;
        this.vfx.spawnMuzzleSmoke(curPos, r.dir.clone().negate(), 1);
      }
    }
  }
}
