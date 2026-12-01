import * as THREE from 'three';
import { createWeaponsCatalog, buildWeaponRig } from './weapons.js';
import { PlayerAvatar } from './playerModel.js';
import { GamepadManager } from './gamepad.js';

function makeP2TagSprite() {
  const c = document.createElement('canvas');
  c.width = 220;
  c.height = 56;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(8, 12, 18, 0.86)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
  ctx.lineWidth = 3;
  if (ctx.roundRect) {
    ctx.beginPath(); ctx.roundRect(8, 6, 204, 44, 10); ctx.fill(); ctx.stroke();
  } else {
    ctx.fillRect(8, 6, 204, 44); ctx.strokeRect(8, 6, 204, 44);
  }
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 22px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('اللاعب 2 (P2)', 110, 28);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(1.5, 0.38, 1);
  sp.position.set(0, 2.32, 0);
  sp.renderOrder = 20;
  return sp;
}

export class SplitScreenPlayer2 {
  constructor(deps) {
    this.deps = deps; // { scene, physics, textures, audio, vehicles, monsters, safeHouse, citizens, perks, vfx, getSharedState, callbacks }
    const { scene, textures } = deps;

    this.active = false;
    this.camera = new THREE.PerspectiveCamera(72, (window.innerWidth * 0.5) / window.innerHeight, 0.08, 480);
    this.camera.rotation.order = 'YXZ';
    // Only added to scene during enable() so P2's SpotLight does not compile into solo/mobile shaders!

    // P2 Tactical Flashlight
    this.flashlight = new THREE.SpotLight(0xfff2d8, 0, 52, Math.PI / 4.0, 0.55, 1.35);
    this.flashlight.position.set(0.2, -0.14, -0.2);
    this.fTgt = new THREE.Object3D();
    this.fTgt.position.set(0, -0.05, -16);
    this.camera.add(this.flashlight, this.fTgt);
    this.flashlight.target = this.fTgt;

    // P2 Weapons & Gloved FP Rig
    this.weapons = createWeaponsCatalog();
    this.wpnOrder = ['akm', 'shotgun', 'sniper'];
    this.currentWpn = this.weapons.akm;
    const rigObj = buildWeaponRig(this.camera, textures);
    this.weaponRig = rigObj.rig;
    this.wpnMeshes = rigObj.meshes;
    this.applyGoldSkin = rigObj.applyGoldSkin;
    this.triggerEquip = rigObj.triggerEquip;
    this.triggerShotAnim = rigObj.triggerShotAnim;
    this.triggerLandingDip = rigObj.triggerLandingDip;
    this.updateRig = rigObj.updateRig;
    this.weaponRig.visible = false;

    // P2 3D Avatar visible in P1's viewport (and in P2's 3rd-person mode)
    this.avatar = new PlayerAvatar(scene, textures);
    this.avatar.setOutfit(1); // Desert Sand tactical outfit to visually distinguish P2 from P1!
    this.avatar.root.add(makeP2TagSprite());
    this.avatar.root.visible = false;

    // P2 Dedicated PlayStation Controller (Slot 1 = Pad #2, with smart fallback to Pad #1 if P1 uses Keyboard)
    this.gamepad = new GamepadManager((connected, label) => {
      const badge = document.getElementById('p2-pad-status');
      if (badge) {
        badge.textContent = connected ? `P2: ${label}` : 'P2: وصّل ذراع سوني #2';
        badge.classList.toggle('connected', connected);
      }
      if (this.active && connected) {
        this.deps.callbacks.showToast?.(`اللاعب 2 متصل: ${label}`, '#7dd3fc');
      }
    }, 1);
    this.gamepad.allowSinglePadFallback = true;

    this.raycaster = new THREE.Raycaster();
    this.activeVehicle = null;
    this.gunnerVehicle = null;
    this.activeAction = null;
    this.lastPromptText = '';
    this.goldApplied = false;

    this.state = {
      pos: new THREE.Vector3(238, 1.72, 7.5),
      velY: 0,
      onGround: true,
      eyeH: 1.72,
      crouch: false,
      yaw: Math.PI / 2,
      pitch: 0,
      camRoll: 0,
      thirdPerson: false,
      hp: 100,
      maxHp: 100,
      armor: 50,
      maxArmor: 100,
      nades: 2,
      meds: 2,
      reloading: false,
      reloadTimer: 0,
      reloadDuration: 1.22,
      fireCd: 0,
      dashCd: 0,
      dashVel: new THREE.Vector3(),
      ads: false,
      flashOn: false,
      bob: 0,
      recoil: 0,
      shake: 0,
      downed: false,
      respawnTimer: 0,
      sleeping: false,
      driveCamOffset: 0
    };
  }

  enable(spawnPos) {
    this.active = true;
    if (!this.camera.parent) this.deps.scene.add(this.camera);
    this.gamepad.reloadPrefs();
    this.state.pos.copy(spawnPos);
    this.state.yaw = Math.PI / 2;
    this.state.pitch = 0;
    this.state.hp = 100;
    this.state.maxHp = 100;
    this.state.armor = 50;
    this.state.downed = false;
    this.state.sleeping = false;
    this.activeVehicle = null;
    this.gunnerVehicle = null;
    this.weaponRig.visible = true;
    this.avatar.root.visible = true;

    document.body.classList.add('split-mode');
    document.getElementById('split-divider').style.display = 'block';
    document.getElementById('p2-layer').style.display = 'block';
    this.updateHUD();
  }

  disable() {
    this.active = false;
    if (this.camera.parent) this.deps.scene.remove(this.camera);
    this.activeVehicle = null;
    this.gunnerVehicle = null;
    this.weaponRig.visible = false;
    this.avatar.root.visible = false;
    this.flashlight.intensity = 0;
    document.body.classList.remove('split-mode');
    document.getElementById('split-divider').style.display = 'none';
    document.getElementById('p2-layer').style.display = 'none';
  }

  syncSharedUnlocks(p1Weapons, p1State, perks) {
    for (const k of this.wpnOrder) {
      if (p1Weapons[k].owned && !this.weapons[k].owned) {
        this.weapons[k].owned = true;
      }
    }
    if (p1State.goldSkin && !this.goldApplied) {
      this.goldApplied = true;
      this.applyGoldSkin();
      this.avatar.setGoldSkin(true, this.deps.textures.gunKushGold);
    }
    if (perks.hasShai && this.state.maxHp < 200) {
      this.state.maxHp = 200;
      this.state.hp = Math.min(200, this.state.hp + 100);
    }
  }

  getFocusPos() {
    if (this.activeVehicle) return this.activeVehicle.mesh.position;
    return this.state.pos;
  }

  updateHUD() {
    if (!this.active) return;
    const hpEl = document.getElementById('p2-hp-bar');
    const armEl = document.getElementById('p2-arm-bar');
    const ammoEl = document.getElementById('p2-ammo-txt');
    const wpnEl = document.getElementById('p2-wpn-name');
    if (hpEl) hpEl.style.width = `${(this.state.hp / this.state.maxHp) * 100}%`;
    if (armEl) armEl.style.width = `${(this.state.armor / this.state.maxArmor) * 100}%`;
    if (ammoEl) ammoEl.textContent = `${this.currentWpn.mag} / ${this.currentWpn.reserve}`;
    if (wpnEl && !this.state.reloading) wpnEl.textContent = this.currentWpn.name;
  }

  flashDamage() {
    const el = document.getElementById('p2-fx');
    if (!el) return;
    el.style.opacity = '1';
    setTimeout(() => { el.style.opacity = '0'; }, 165);
  }

  showHitmarker(crit) {
    const hm = document.getElementById('p2-hitmarker');
    if (!hm) return;
    hm.classList.toggle('crit', !!crit);
    hm.classList.add('show');
    setTimeout(() => hm.classList.remove('show'), 110);
  }

  selectWeapon(id) {
    if (!this.weapons[id] || !this.weapons[id].owned) return;
    this.currentWpn = this.weapons[id];
    this.state.reloading = false;
    for (const k of this.wpnOrder) this.wpnMeshes[k].visible = (k === id);
    this.triggerEquip();
    this.deps.audio.playClick();
    this.updateHUD();
  }

  cycleWeapon() {
    const owned = this.wpnOrder.filter((k) => this.weapons[k].owned);
    if (owned.length <= 1) return;
    this.selectWeapon(owned[(owned.indexOf(this.currentWpn.id) + 1) % owned.length]);
  }

  startReload() {
    if (this.activeVehicle || this.state.reloading || this.currentWpn.mag === this.currentWpn.magSize || this.currentWpn.reserve <= 0) return;
    this.state.reloading = true;
    this.state.reloadDuration = this.deps.perks.hasJabana ? 0.62 : 1.22;
    this.state.reloadTimer = this.state.reloadDuration;
    this.state.ads = false;
    this.deps.audio.play('reload', { volume: 0.72, rate: this.deps.perks.hasJabana ? 1.45 : 1.0 });
    const wpnEl = document.getElementById('p2-wpn-name');
    if (wpnEl) wpnEl.textContent = 'جاري التعمير...';
  }

  enterVehicle(v) {
    if (!v || this.activeVehicle || this.deps.vehicles.activeVehicle === v) return;
    if (this.gunnerVehicle) this.exitTruckBed();
    this.activeVehicle = v;
    this.state.ads = false;
    this.state.driveCamOffset = 0;
    this.weaponRig.visible = false;
    this.avatar.root.visible = false;
    document.getElementById('p2-crosshair').style.display = 'none';
    document.getElementById('p2-scope').style.display = 'none';
    document.getElementById('p2-veh-hud').style.display = 'block';
    document.getElementById('p2-veh-name').textContent = v.name;
    this.deps.audio.play('horn', { volume: 0.4, rate: v.kind === 'raksha' ? 1.35 : 1.0 });
  }

  exitVehicle() {
    if (!this.activeVehicle) return;
    const v = this.activeVehicle;
    this.activeVehicle = null;
    const sideAng = v.mesh.rotation.y + Math.PI / 2;
    const safe = this.deps.physics.resolveHorizontal(
      v.mesh.position.x + Math.sin(sideAng) * (v.radius + 1.1),
      v.mesh.position.z + Math.cos(sideAng) * (v.radius + 1.1),
      0.55
    );
    this.state.pos.set(safe.x, 1.72, safe.z);
    this.state.yaw = v.mesh.rotation.y + Math.PI;
    this.state.pitch = 0;
    document.getElementById('p2-veh-hud').style.display = 'none';
    document.getElementById('p2-crosshair').style.display = 'block';
  }

  enterTruckBed(v) {
    if (!v || v.kind !== 'hilux') return;
    if (this.activeVehicle) this.exitVehicle();
    this.gunnerVehicle = v;
    this.state.crouch = false;
    document.getElementById('p2-veh-hud').style.display = 'none';
    document.getElementById('p2-crosshair').style.display = 'block';
    this.deps.audio.playClick();
    this.deps.callbacks.showToast?.('اللاعب 2 ركب في صندوق البوكس الخلفي!', '#7dd3fc');
  }

  exitTruckBed() {
    if (!this.gunnerVehicle) return;
    const v = this.gunnerVehicle;
    this.gunnerVehicle = null;
    const sideAng = v.mesh.rotation.y - Math.PI / 2;
    const safe = this.deps.physics.resolveHorizontal(
      v.mesh.position.x + Math.sin(sideAng) * (v.radius + 1.15),
      v.mesh.position.z + Math.cos(sideAng) * (v.radius + 1.15),
      0.55
    );
    this.state.pos.set(safe.x, 1.72, safe.z);
  }

  fireWeapon() {
    if (this.state.downed || this.activeVehicle || this.state.reloading || this.state.fireCd > 0) return;
    if (this.currentWpn.mag <= 0) { this.deps.audio.playClick(); this.startReload(); return; }

    const shared = this.deps.getSharedState();
    this.currentWpn.mag--;
    this.state.fireCd = this.currentWpn.rate * (shared.goldSkin ? 0.85 : 1.0);
    this.state.recoil = this.currentWpn.recoilAmt;
    this.state.shake = 0.016 * this.currentWpn.recoilAmt;
    this.triggerShotAnim(this.currentWpn.recoilAmt);
    this.avatar.triggerRecoil();
    this.deps.audio.play(this.currentWpn.id, { volume: 0.8, pitchVar: 0.04 });
    this.gamepad.rumble(this.currentWpn.id === 'akm' ? 60 : 140, 0.35, 0.65);
    this.updateHUD();

    const mFlash = this.wpnMeshes[this.currentWpn.id].userData.flash;
    mFlash.visible = !this.state.thirdPerson;
    const muzzlePos = new THREE.Vector3();
    if (this.state.thirdPerson) muzzlePos.copy(this.state.pos).add(new THREE.Vector3(0, -0.15, 0));
    else mFlash.getWorldPosition(muzzlePos);
    setTimeout(() => { mFlash.visible = false; }, 48);

    const spreadScale = this.state.ads ? 0.26 : 1.0;
    let anyHit = false;
    let anyCrit = false;
    const { monsters, physics } = this.deps;

    for (let p = 0; p < this.currentWpn.pellets; p++) {
      const sx = (Math.random() - 0.5) * this.currentWpn.spread * spreadScale;
      const sy = (Math.random() - 0.5) * this.currentWpn.spread * spreadScale;
      this.raycaster.setFromCamera(new THREE.Vector2(sx, sy), this.camera);
      const minD = (this.state.thirdPerson && !(this.state.ads && this.currentWpn.id === 'sniper')) ? 2.1 : 0.1;
      const hits = this.raycaster.intersectObjects(monsters.hitboxes, false).filter((h) => h.distance >= minD && h.distance < 98);

      let hitHandled = false;
      if (hits.length > 0) {
        const hitList = this.currentWpn.pierce ? hits.slice(0, 3) : [hits[0]];
        const seen = new Set();
        for (const h of hitList) {
          const m = h.object.userData.monster;
          if (!m || m.dead || seen.has(m)) continue;
          seen.add(m);
          hitHandled = true;
          anyHit = true;
          const isHead = h.object.userData.isHead;
          if (isHead) anyCrit = true;
          const dmg = this.currentWpn.dmg * shared.dmgMult * (isHead ? this.currentWpn.headMult : 1.0);
          const knock = this.currentWpn.id === 'shotgun' ? 0.85 : 0;
          const res = monsters.damage(m, dmg, isHead, h.point, this.state.pos, knock);
          this.deps.callbacks.onMonsterDamaged?.(m, res.killed, isHead, res.enragedNow, false);
          physics.spawnTracer(muzzlePos, h.point, isHead ? 0xff4444 : 0x7dd3fc);
        }
      }
      if (!hitHandled && p < 2) {
        const endPt = this.camera.position.clone().add(this.raycaster.ray.direction.clone().multiplyScalar(68));
        physics.spawnTracer(muzzlePos, endPt, 0x7dd3fc);
      }
    }

    if (anyHit) {
      this.deps.audio.play(anyCrit ? 'headshot' : 'hit', { volume: anyCrit ? 0.85 : 0.6 });
      this.showHitmarker(anyCrit);
      this.deps.callbacks.addSharedCash?.(5);
    }
    if (this.currentWpn.mag === 0 && this.currentWpn.reserve > 0) this.startReload();
  }

  throwGrenade() {
    if (this.state.downed || this.activeVehicle || this.state.nades <= 0) return;
    this.state.nades--;
    this.deps.audio.play('dash', { volume: 0.6 });
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const origin = this.state.pos.clone().addScaledVector(dir, 0.65);
    this.deps.physics.spawnGrenade(origin, dir, (blastPos) => {
      this.deps.audio.play('explosion', { volume: 0.95 });
      this.gamepad.rumble(280, 0.7, 0.95);
      this.deps.physics.spawnBurst(blastPos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xff6b00, 18, 10);
      for (const m of this.deps.monsters.monsters) {
        if (m.dead) continue;
        const d = m.mesh.position.distanceTo(blastPos);
        if (d < 9.5) {
          const res = this.deps.monsters.damage(m, 215 * (1 - d / 11), false, m.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0)), blastPos, 1.4);
          this.deps.callbacks.onMonsterDamaged?.(m, res.killed, false, res.enragedNow, false);
        }
      }
    });
  }

  takeDamage(dmg, isBoss) {
    if (this.state.downed) return;
    const { vehicles, audio, callbacks } = this.deps;
    const finalDmg = this.activeVehicle ? dmg * (vehicles.tuning.armorRam ? 0.2 : 0.4) : (this.gunnerVehicle ? dmg * 0.6 : dmg);
    audio.play(this.activeVehicle ? 'crash' : 'hurt', { volume: 0.8 });
    this.gamepad.rumble(isBoss ? 250 : 120, 0.65, 0.9);
    this.state.shake = 0.065;
    this.flashDamage();

    let rem = finalDmg;
    if (this.state.armor > 0) {
      const abs = Math.min(this.state.armor, rem * 0.65);
      this.state.armor -= abs;
      rem -= abs;
    }
    this.state.hp = Math.max(0, this.state.hp - rem);
    this.updateHUD();

    if (this.state.hp <= 0) {
      if (this.activeVehicle) this.exitVehicle();
      if (this.gunnerVehicle) this.exitTruckBed();
      this.state.downed = true;
      this.state.respawnTimer = 5.0;
      callbacks.showToast?.('سقط اللاعب 2 — سيعود للقتال خلال 5 ثوانٍ', '#fca5a5');
    }
  }

  checkInteractables(pickups) {
    if (this.activeVehicle || this.gunnerVehicle) {
      this.activeAction = null;
      if (this.lastPromptText) {
        this.lastPromptText = '';
        document.getElementById('p2-prompt').style.display = 'none';
      }
      return;
    }

    this.activeAction = null;
    const pos = this.state.pos;
    let bestP = null, bestD = 4.2;
    for (const p of pickups) {
      if (p.collected || (p.mesh && !p.mesh.visible)) continue;
      const d = Math.hypot(pos.x - p.pos.x, pos.z - p.pos.z);
      if ((p.type === 'ammo' || p.type === 'med') && d < 2.2) {
        p.collected = true; p.mesh.visible = false;
        if (p.type === 'ammo') { this.weapons.akm.reserve += 36; this.weapons.shotgun.reserve += 8; this.weapons.sniper.reserve += 6; }
        else this.state.meds++;
        this.deps.audio.play('cash', { volume: 0.65 });
        this.updateHUD();
        continue;
      }
      if (d < bestD) { bestD = d; bestP = p; }
    }

    if (bestP) {
      this.activeAction = { kind: 'pickup', ref: bestP, label: bestP.label };
    } else {
      const hAct = this.deps.safeHouse.findNearbyAction(pos);
      if (hAct) this.activeAction = { kind: 'house', ref: hAct, label: hAct.label };
    }
    if (!this.activeAction) {
      const npcAct = this.deps.citizens.findNearbyInteractable(pos, 4.0);
      if (npcAct) this.activeAction = { kind: 'npc', ref: npcAct, label: npcAct.label };
    }
    if (!this.activeAction) {
      const veh = this.deps.vehicles.findNearest(pos, 4.6);
      if (veh) {
        const p1Driving = this.deps.vehicles.activeVehicle === veh;
        if (p1Driving && veh.kind === 'hilux') {
          this.activeAction = { kind: 'vehicle_bed', ref: veh, label: 'الركوب في صندوق البوكس (قناص خلفي)' };
        } else if (!p1Driving) {
          this.activeAction = { kind: 'vehicle', ref: veh, label: `قيادة ${veh.name}` };
        }
      }
    }

    const txt = this.activeAction ? `[△] ${this.activeAction.label}` : '';
    if (txt !== this.lastPromptText) {
      this.lastPromptText = txt;
      const el = document.getElementById('p2-prompt');
      if (el) {
        if (txt) { el.textContent = txt; el.style.display = 'block'; }
        else el.style.display = 'none';
      }
    }
  }

  handleInteract() {
    if (this.activeVehicle) { this.exitVehicle(); return; }
    if (this.gunnerVehicle) { this.exitTruckBed(); return; }
    if (!this.activeAction) return;

    const act = this.activeAction;
    if (act.kind === 'vehicle') this.enterVehicle(act.ref);
    else if (act.kind === 'vehicle_bed') this.enterTruckBed(act.ref);
    else if (act.kind === 'pickup') this.deps.callbacks.onP2Pickup?.(act.ref);
    else if (act.kind === 'npc') this.deps.callbacks.onP2Npc?.(act.ref);
    else if (act.kind === 'house') this.deps.callbacks.onP2House?.(act.ref);
  }

  update(dt, elapsed, p1Pos, pickups, isNight) {
    if (!this.active) return;

    const shared = this.deps.getSharedState();
    this.syncSharedUnlocks(this.deps.p1Weapons, shared, this.deps.perks);

    if (this.deps.perks.hasShai && !this.state.downed && this.state.hp > 0 && this.state.hp < this.state.maxHp) {
      this.state.hp = Math.min(this.state.maxHp, this.state.hp + 3.5 * dt);
      this.updateHUD();
    }

    // Downed respawn beside P1!
    if (this.state.downed) {
      this.state.respawnTimer -= dt;
      if (this.state.respawnTimer <= 0) {
        this.state.downed = false;
        this.state.hp = Math.round(this.state.maxHp * 0.75);
        this.state.armor = 30;
        const safe = this.deps.physics.resolveHorizontal(p1Pos.x + 1.5, p1Pos.z + 1.5, 0.55);
        this.state.pos.set(safe.x, 1.72, safe.z);
        this.updateHUD();
      }
      return;
    }

    const pad = this.gamepad.poll();

    // === P2 DRIVING ===
    if (this.activeVehicle) {
      this.avatar.root.visible = false;
      this.weaponRig.visible = false;
      let throttle = 0, brake = 0, steer = 0, handbrake = false;
      if (pad) {
        if (pad.fire) throttle = 1;
        if (pad.ads) brake = 1;
        if (Math.abs(pad.moveX) > 0.05) steer = pad.moveX;
        if (pad.handbrakeHeld) handbrake = true;
        if (pad.crouch) this.deps.audio.play('horn', { volume: 0.65 });
        if (pad.lookX !== 0) this.state.driveCamOffset -= pad.lookX * 1.9 * dt;
        else this.state.driveCamOffset = THREE.MathUtils.lerp(this.state.driveCamOffset, 0, dt * 3.5);
        if (pad.interact) { this.exitVehicle(); return; }
        if (pad.centerCam && this.activeVehicle.kind === 'hilux') { this.enterTruckBed(this.activeVehicle); return; }
      }
      const vs = this.deps.vehicles.updateDriverVehicle(
        this.activeVehicle, dt,
        { throttle, brake, steer, handbrake, camYawOffset: this.state.driveCamOffset },
        this.camera, this.deps.monsters,
        (m, ramDmg, vPos) => {
          this.gamepad.rumble(200, 0.7, 0.9);
          this.showHitmarker(true);
          const res = this.deps.monsters.damage(m, ramDmg, false, m.mesh.position.clone().add(new THREE.Vector3(0, 1.1, 0)), vPos, 3.2);
          this.deps.callbacks.onMonsterDamaged?.(m, res.killed, false, res.enragedNow, true);
        },
        (spd) => this.gamepad.rumble(150, 0.45, Math.min(1, spd / 18))
      );
      if (vs) {
        this.state.pos.set(vs.pos.x, 1.72, vs.pos.z);
        this.state.yaw = vs.rotY + Math.PI;
        const kmhEl = document.getElementById('p2-veh-kmh');
        if (kmhEl) kmhEl.textContent = String(vs.kmh);
      }
      return;
    }

    // === P2 ON FOOT OR TRUCK-BED GUNNER ===
    let fwd = 0, str = 0, padFire = false, padAds = false, padSprint = false;
    if (pad) {
      if (Math.abs(pad.moveY) > 0.05) fwd -= pad.moveY;
      if (Math.abs(pad.moveX) > 0.05) str += pad.moveX;
      const lookSens = this.state.ads ? 1.55 : 2.85;
      if (pad.lookX !== 0) this.state.yaw -= pad.lookX * lookSens * dt;
      if (pad.lookY !== 0) this.state.pitch = Math.max(-1.18, Math.min(1.18, this.state.pitch - pad.lookY * lookSens * 0.72 * dt));
      padFire = pad.fire;
      padAds = pad.ads;
      padSprint = pad.sprint;

      // GTA V Lock-On Assist for P2!
      if (padAds && this.gamepad.prefs.aimAssist && Math.abs(pad.lookX) < 0.35 && Math.abs(pad.lookY) < 0.35) {
        const camDir = new THREE.Vector3();
        this.camera.getWorldDirection(camDir);
        let bestDot = 0.84, targetPos = null;
        for (const m of this.deps.monsters.monsters) {
          if (m.dead) continue;
          const tp = new THREE.Vector3(m.mesh.position.x, 1.38 * m.scale, m.mesh.position.z);
          const diff = tp.clone().sub(this.camera.position);
          const dist = diff.length();
          if (dist > 46 || dist < 1.2) continue;
          const dot = camDir.dot(diff.normalize());
          if (dot > bestDot) { bestDot = dot; targetPos = tp; }
        }
        if (targetPos) {
          const dx = targetPos.x - this.state.pos.x;
          const dy = targetPos.y - this.state.pos.y;
          const dz = targetPos.z - this.state.pos.z;
          const desiredYaw = Math.atan2(-dx, -dz);
          const desiredPitch = Math.max(-1.1, Math.min(1.1, Math.atan2(dy, Math.hypot(dx, dz))));
          let yd = desiredYaw - this.state.yaw;
          while (yd > Math.PI) yd -= Math.PI * 2;
          while (yd < -Math.PI) yd += Math.PI * 2;
          this.state.yaw += yd * Math.min(1, dt * 11.5);
          this.state.pitch = THREE.MathUtils.lerp(this.state.pitch, desiredPitch, Math.min(1, dt * 11.5));
        }
      }

      if (pad.jump && !this.gunnerVehicle && this.state.onGround) { this.state.velY = 6.5; this.state.onGround = false; this.state.crouch = false; }
      if (pad.reload) this.startReload();
      if (pad.interact) { this.handleInteract(); if (this.activeVehicle) { this.weaponRig.visible = false; this.avatar.root.visible = false; return; } }
      if (pad.swapWeapon) this.cycleWeapon();
      if (pad.dash && !this.gunnerVehicle && this.state.dashCd <= 0) {
        this.state.dashCd = 1.2;
        const d = new THREE.Vector3(); this.camera.getWorldDirection(d); d.y = 0; d.normalize();
        this.state.dashVel.copy(d).multiplyScalar(18);
        this.deps.audio.play('dash', { volume: 0.65 });
      }
      if (pad.crouch && !this.gunnerVehicle) this.state.crouch = !this.state.crouch;
      if (pad.centerCam) { this.state.pitch = 0; this.gamepad.recenter(); }
      if (pad.grenade) this.throwGrenade();
      if (pad.flashlight) { this.state.flashOn = !this.state.flashOn; this.deps.audio.playClick(); }
      if (pad.heal && this.state.meds > 0 && this.state.hp < this.state.maxHp) {
        this.state.meds--; this.state.hp = Math.min(this.state.maxHp, this.state.hp + 55);
        this.deps.audio.play('cash', { volume: 0.65 }); this.updateHUD();
      }
      if (pad.camToggle) this.state.thirdPerson = !this.state.thirdPerson;
    }

    this.state.ads = padAds;
    const mag = Math.hypot(fwd, str);
    const moving = !this.gunnerVehicle && mag > 0.08;
    const sprinting = !this.state.ads && !this.state.crouch && padSprint && moving;
    const spd = (this.state.ads ? 3.4 : (this.state.crouch ? 2.8 : (sprinting ? 8.3 : 5.5))) * (this.deps.perks.hasJabana ? 1.25 : 1.0);

    if (this.gunnerVehicle) {
      this.state.pos.copy(this.deps.vehicles.getBedWorldPosition(this.gunnerVehicle));
      this.state.onGround = true;
      this.state.velY = 0;
    } else if (moving) {
      fwd /= mag; str /= mag;
      const sY = Math.sin(this.state.yaw), cY = Math.cos(this.state.yaw);
      const res = this.deps.physics.resolveHorizontal(
        this.state.pos.x + (-sY * fwd + cY * str) * spd * dt,
        this.state.pos.z + (-cY * fwd - sY * str) * spd * dt,
        0.52
      );
      this.state.pos.x = res.x; this.state.pos.z = res.z;
      if (this.state.onGround) this.state.bob += dt * (sprinting ? 13.2 : 9.4);
    }

    if (!this.gunnerVehicle && this.state.dashVel.lengthSq() > 0.2) {
      const res = this.deps.physics.resolveHorizontal(this.state.pos.x + this.state.dashVel.x * dt, this.state.pos.z + this.state.dashVel.z * dt, 0.52);
      this.state.pos.x = res.x; this.state.pos.z = res.z;
      this.state.dashVel.multiplyScalar(Math.pow(0.04, dt));
    }

    if (!this.gunnerVehicle) {
      const baseEye = this.state.crouch ? 1.12 : 1.72;
      this.state.eyeH = THREE.MathUtils.lerp(this.state.eyeH, baseEye, dt * 11);
      this.state.velY -= 17.5 * dt;
      this.state.pos.y += this.state.velY * dt;
      if (this.state.pos.y <= this.state.eyeH) {
        if (!this.state.onGround && this.state.velY < -3.0) this.triggerLandingDip(0.06);
        this.state.pos.y = this.state.eyeH; this.state.velY = 0; this.state.onGround = true;
      }
    }

    if (this.state.fireCd > 0) this.state.fireCd -= dt;
    if (this.state.dashCd > 0) this.state.dashCd -= dt;

    const targetFov = this.state.ads ? this.currentWpn.adsFov : (sprinting ? 77 : 72);
    if (Math.abs(this.camera.fov - targetFov) > 0.15) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, dt * 14);
      this.camera.updateProjectionMatrix();
    }

    const scoped = this.state.ads && this.currentWpn.id === 'sniper';
    document.getElementById('p2-scope').style.display = scoped ? 'block' : 'none';
    document.getElementById('p2-crosshair').style.display = scoped ? 'none' : 'block';

    if (this.state.reloading) {
      this.state.reloadTimer -= dt;
      if (this.state.reloadTimer <= 0) {
        const take = Math.min(this.currentWpn.magSize - this.currentWpn.mag, this.currentWpn.reserve);
        this.currentWpn.mag += take;
        this.currentWpn.reserve -= take;
        this.state.reloading = false;
        this.updateHUD();
      }
    } else {
      this.state.recoil = THREE.MathUtils.lerp(this.state.recoil, 0, dt * 14);
    }

    const relProg = this.state.reloading ? (1 - Math.max(0, this.state.reloadTimer) / Math.max(0.1, this.state.reloadDuration)) : 0;
    this.updateRig(dt, elapsed, {
      wpnId: this.currentWpn.id,
      ads: this.state.ads,
      moving,
      sprinting,
      strafeInput: str,
      reloading: this.state.reloading,
      reloadProgress: relProg,
      swayX: 0,
      swayY: 0,
      bob: this.state.bob
    });

    if (padFire && (this.currentWpn.auto || this.state.fireCd <= 0)) this.fireWeapon();

    this.state.shake = Math.max(0, this.state.shake - dt * 0.26);
    const shX = (Math.random() - 0.5) * this.state.shake;
    const shY = (Math.random() - 0.5) * this.state.shake;
    this.state.camRoll = THREE.MathUtils.lerp(this.state.camRoll, -str * 0.02, dt * 9);

    if (this.state.thirdPerson && !scoped) {
      const camBack = this.state.ads ? 1.85 : 3.0;
      const sY = Math.sin(this.state.yaw), cY = Math.cos(this.state.yaw);
      const safeCam = this.deps.physics.resolveHorizontal(this.state.pos.x + sY * camBack + cY * 0.6, this.state.pos.z + cY * camBack - sY * 0.6, 0.45);
      this.camera.position.set(safeCam.x + shX, this.state.pos.y + 0.42 - Math.sin(this.state.pitch) * 1.1 + shY, safeCam.z);
    } else {
      this.camera.position.set(
        this.state.pos.x + shX,
        this.state.pos.y + (moving && this.state.onGround ? Math.sin(this.state.bob) * 0.04 : 0) + shY,
        this.state.pos.z
      );
    }
    this.camera.rotation.set(this.state.pitch + this.state.recoil * 0.02, this.state.yaw, this.state.camRoll, 'YXZ');

    // Always animate P2's 3D body so P1 sees P2 walking/shooting/riding in truck bed!
    this.avatar.update(dt, {
      visible: true,
      pos: this.state.pos,
      yaw: this.state.yaw,
      pitch: this.state.pitch,
      moving,
      sprinting,
      crouch: this.state.crouch,
      ads: this.state.ads,
      onGround: this.state.onGround,
      elapsed
    });

    this.flashlight.intensity = (this.state.flashOn || isNight) && !this.activeVehicle ? 60 : 0;
    this.checkInteractables(pickups);
  }
}
