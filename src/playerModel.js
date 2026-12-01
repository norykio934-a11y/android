import * as THREE from 'three';

export class PlayerAvatar {
  constructor(scene, tex) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.visible = false;

    this.jacketMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.15 });
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.56, metalness: 0.34 });
    this.pantsMat = new THREE.MeshStandardMaterial({ color: 0x262420, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x7b4a26, roughness: 0.75 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.8 });
    const trimMat = new THREE.MeshBasicMaterial({ color: 0xd4a853 });
    this.gunMat = new THREE.MeshStandardMaterial({ map: tex.gunMetal, metalness: 0.88, roughness: 0.24 });

    // Pelvis / Body Pivot
    this.bodyPivot = new THREE.Group();
    this.bodyPivot.position.y = 0.92;
    this.root.add(this.bodyPivot);

    // Upper Torso + Tactical Plate Carrier + Radio Pack + Pouches
    this.torsoGrp = new THREE.Group();
    this.bodyPivot.add(this.torsoGrp);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.66, 12), this.jacketMat);
    torso.position.y = 0.34; torso.castShadow = true;
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.33), vestMat);
    vest.position.y = 0.38; vest.castShadow = true;
    const pouchL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.08), gloveMat);
    pouchL.position.set(-0.12, 0.28, -0.19);
    const pouchR = pouchL.clone(); pouchR.position.x = 0.12;
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.18), vestMat);
    pack.position.set(0, 0.38, 0.23);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.4, 6), trimMat);
    ant.position.set(0.11, 0.73, 0.25);
    this.torsoGrp.add(torso, vest, pouchL, pouchR, pack, ant);

    // Head + Neck + Hair + Tactical Visor
    this.head = new THREE.Group();
    this.head.position.set(0, 0.78, 0);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 8), skinMat);
    neck.position.y = -0.02;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 14), skinMat);
    skull.position.y = 0.08;
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.182, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.92 })
    );
    hair.position.y = 0.1;
    const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.062, 0.1), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    goggles.position.set(0, 0.11, -0.14);
    this.head.add(neck, skull, hair, goggles);
    this.torsoGrp.add(this.head);

    // Multi-Joint Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Glove)
    const buildArm = (side, withRifle) => {
      const sh = new THREE.Group();
      sh.position.set(side * 0.3, 0.6, 0);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.066, 0.3, 8), this.jacketMat);
      upper.position.y = -0.15;
      const elbow = new THREE.Group();
      elbow.position.set(0, -0.29, 0);
      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.054, 0.28, 8), this.jacketMat);
      fore.position.y = -0.14;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.07), gloveMat);
      hand.position.y = -0.29;
      elbow.add(fore, hand);
      if (withRifle) {
        this.heldGun = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.092, 0.78), this.gunMat);
        this.heldGun.position.set(-0.04, -0.32, -0.26);
        this.heldGun.rotation.x = Math.PI / 2;
        elbow.add(this.heldGun);
      }
      sh.add(upper, elbow);
      this.torsoGrp.add(sh);
      return { sh, elbow };
    };
    this.armL = buildArm(-1, false);
    this.armR = buildArm(1, true);

    // Multi-Joint Articulated Legs (Hip -> Thigh -> Knee -> Shin -> Tactical Boot)
    const buildLeg = (xOff) => {
      const hip = new THREE.Group();
      hip.position.set(xOff, 0.92, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.088, 0.46, 9), this.pantsMat);
      thigh.position.y = -0.23; thigh.castShadow = true;
      const knee = new THREE.Group();
      knee.position.set(0, -0.45, 0);
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.44, 9), this.pantsMat);
      shin.position.y = -0.22; shin.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.26), vestMat);
      boot.position.set(0, -0.44, -0.05);
      knee.add(shin, boot);
      hip.add(thigh, knee);
      this.root.add(hip);
      return { hip, knee };
    };
    this.legL = buildLeg(-0.14);
    this.legR = buildLeg(0.14);

    scene.add(this.root);
    this.walkPhase = 0;
    this.recoilKick = 0;
    this.mixer = null;
    this.clips = {};
    this.activeAction = null;
  }

  triggerRecoil() {
    this.recoilKick = 0.24;
  }

  applyMixamoModel(glbScene, animations, modelLib) {
    const fitted = modelLib.fitModelToSize(glbScene, 1.78, true, Math.PI);
    this.bodyPivot.visible = false;
    this.legL.hip.visible = false;
    this.legR.hip.visible = false;
    this.root.add(fitted);

    if (animations && animations.length > 0) {
      this.mixer = new THREE.AnimationMixer(fitted);
      for (const clip of animations) {
        const n = (clip.name || '').toLowerCase();
        if (n.includes('run') || n.includes('sprint')) this.clips.run = this.mixer.clipAction(clip);
        else if (n.includes('walk')) this.clips.walk = this.mixer.clipAction(clip);
        else if (n.includes('idle')) this.clips.idle = this.mixer.clipAction(clip);
      }
      if (!this.clips.idle) this.clips.idle = this.mixer.clipAction(animations[0]);
      this.activeAction = this.clips.idle;
      this.activeAction.play();
    }
  }

  setOutfit(idx) {
    const palettes = [
      { name: 'الزي التكتيكي الكحلي', jacket: 0x1e293b, pants: 0x262420 },
      { name: 'زي الصحراء الرملي',    jacket: 0x7c6a52, pants: 0x3b352c },
      { name: 'زي الشارع الأسود',      jacket: 0x18181b, pants: 0x1f242e }
    ];
    const p = palettes[idx % palettes.length];
    this.jacketMat.color.setHex(p.jacket);
    this.pantsMat.color.setHex(p.pants);
    return p.name;
  }

  setGoldSkin(enabled, goldTex) {
    if (enabled && goldTex) {
      this.gunMat.map = goldTex;
      this.gunMat.color.setHex(0xffe082);
      this.gunMat.needsUpdate = true;
    }
  }

  update(dt, { visible, pos, yaw, pitch, moving, sprinting, crouch, ads, onGround = true, elapsed = 0 }) {
    this.root.visible = visible;
    if (!visible) return;

    this.root.position.set(pos.x, Math.max(0, pos.y - (crouch ? 1.12 : 1.72)), pos.z);
    this.root.rotation.y = yaw;

    if (this.mixer) {
      const want = moving ? (sprinting && this.clips.run ? this.clips.run : (this.clips.walk || this.clips.run || this.clips.idle)) : this.clips.idle;
      if (want && want !== this.activeAction) {
        want.reset().fadeIn(0.18).play();
        if (this.activeAction) this.activeAction.fadeOut(0.18);
        this.activeAction = want;
      }
      this.mixer.update(dt);
      return;
    }

    this.recoilKick = THREE.MathUtils.lerp(this.recoilKick, 0, dt * 14);
    const breath = Math.sin(elapsed * 2.4) * 0.014;

    // Realistic Multi-Joint Gait (Hip + Knee Bend + Pelvis Bounce + Torso Lean!)
    if (!onGround) {
      // Mid-air Athletic Jump Tuck Pose
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, 0.96, dt * 10);
      this.legL.hip.rotation.x = THREE.MathUtils.lerp(this.legL.hip.rotation.x, 0.65, dt * 10);
      this.legL.knee.rotation.x = THREE.MathUtils.lerp(this.legL.knee.rotation.x, -0.95, dt * 10);
      this.legR.hip.rotation.x = THREE.MathUtils.lerp(this.legR.hip.rotation.x, -0.35, dt * 10);
      this.legR.knee.rotation.x = THREE.MathUtils.lerp(this.legR.knee.rotation.x, -0.65, dt * 10);
    } else if (moving) {
      this.walkPhase += dt * (sprinting ? 14.5 : (crouch ? 7.2 : 10.2));
      const sw = Math.sin(this.walkPhase);
      const cw = Math.cos(this.walkPhase);
      const stride = sprinting ? 0.78 : (crouch ? 0.42 : 0.56);

      this.legL.hip.rotation.x = sw * stride;
      this.legR.hip.rotation.x = -sw * stride;
      // Realistic Knee Bending (bends backward as foot lifts!)
      this.legL.knee.rotation.x = -Math.max(0, cw) * (sprinting ? 1.15 : 0.75) - (crouch ? 0.55 : 0.08);
      this.legR.knee.rotation.x = -Math.max(0, -cw) * (sprinting ? 1.15 : 0.75) - (crouch ? 0.55 : 0.08);

      const baseY = crouch ? 0.66 : 0.92;
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, baseY + Math.abs(sw) * (sprinting ? 0.07 : 0.035), dt * 14);
      this.torsoGrp.rotation.x = THREE.MathUtils.lerp(this.torsoGrp.rotation.x, sprinting ? -0.22 : (crouch ? -0.18 : -0.06), dt * 10);
      this.torsoGrp.rotation.y = THREE.MathUtils.lerp(this.torsoGrp.rotation.y, sw * (sprinting ? 0.14 : 0.06), dt * 10);
    } else {
      const baseY = crouch ? 0.66 : 0.92;
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, baseY + breath, dt * 10);
      this.legL.hip.rotation.x = THREE.MathUtils.lerp(this.legL.hip.rotation.x, crouch ? 0.45 : 0.04, dt * 10);
      this.legR.hip.rotation.x = THREE.MathUtils.lerp(this.legR.hip.rotation.x, crouch ? 0.38 : -0.04, dt * 10);
      this.legL.knee.rotation.x = THREE.MathUtils.lerp(this.legL.knee.rotation.x, crouch ? -0.88 : -0.05, dt * 10);
      this.legR.knee.rotation.x = THREE.MathUtils.lerp(this.legR.knee.rotation.x, crouch ? -0.8 : -0.05, dt * 10);
      this.torsoGrp.rotation.x = THREE.MathUtils.lerp(this.torsoGrp.rotation.x, crouch ? -0.18 : 0, dt * 10);
      this.torsoGrp.rotation.y = THREE.MathUtils.lerp(this.torsoGrp.rotation.y, ads ? 0.18 : 0, dt * 10);
    }

    // Head & Aiming Arms + Firing Recoil Kick
    this.head.rotation.x = THREE.MathUtils.lerp(this.head.rotation.x, pitch * 0.6, dt * 14);
    this.armR.sh.rotation.x = THREE.MathUtils.lerp(this.armR.sh.rotation.x, 1.08 + pitch * 0.65 + this.recoilKick, dt * 16);
    this.armR.elbow.rotation.x = THREE.MathUtils.lerp(this.armR.elbow.rotation.x, 0.42 + (ads ? 0.18 : 0), dt * 14);
    this.armL.sh.rotation.x = THREE.MathUtils.lerp(this.armL.sh.rotation.x, 0.95 + pitch * 0.55 + this.recoilKick * 0.6, dt * 16);
    this.armL.sh.rotation.z = THREE.MathUtils.lerp(this.armL.sh.rotation.z, -0.35, dt * 12);
    this.armL.elbow.rotation.x = THREE.MathUtils.lerp(this.armL.elbow.rotation.x, 0.52, dt * 14);
  }
}
