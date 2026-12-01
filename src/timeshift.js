import * as THREE from 'three';

export class TimeShiftManager {
  constructor(scene, audio, onStateChange) {
    this.scene = scene;
    this.audio = audio;
    this.onStateChange = onStateChange;

    this.active = false;
    this.energy = 100;       // 0..100 (drains over 6.5s when active, recharges in 14s)
    this.durationSec = 6.5;
    this.rechargeSec = 14.0;
    this.blend = 0;          // 0..1 smooth golden dimension tint

    // Hidden Kushite Golden Dimension Relics (ONLY visible & collectible while in Time-Shift!)
    this.secretRelics = [];
  }

  registerSecretRelic(mesh, pos, id) {
    mesh.visible = false;
    this.secretRelics.push({ id, mesh, pos: pos.clone(), collected: false });
  }

  toggle() {
    if (this.active) {
      this.active = false;
      this.onStateChange?.(false);
      return false;
    }
    if (this.energy < 28) return false;
    this.active = true;
    this.audio.play('timeshift', { volume: 0.95 });
    this.onStateChange?.(true);
    return true;
  }

  getMonsterTimeScale() {
    return this.active ? 0.38 : 1.0; // Monsters slow to 38% speed in Kushite Golden Dimension!
  }

  getPlayerSpeedBoost() {
    return this.active ? 1.24 : 1.0; // Player feels hyper-fast in Time-Shift!
  }

  update(dt, elapsed, playerPos, onCollectRelic) {
    if (this.active) {
      this.energy = Math.max(0, this.energy - (100 / this.durationSec) * dt);
      if (this.energy <= 0) {
        this.active = false;
        this.onStateChange?.(false);
      }
    } else {
      this.energy = Math.min(100, this.energy + (100 / this.rechargeSec) * dt);
    }

    this.blend = THREE.MathUtils.lerp(this.blend, this.active ? 1.0 : 0.0, dt * 6.5);

    // Reveal & animate Secret Kushite Relics only inside the Golden Dimension!
    for (let i = 0; i < this.secretRelics.length; i++) {
      const r = this.secretRelics[i];
      if (r.collected) { r.mesh.visible = false; continue; }
      r.mesh.visible = this.active;
      if (this.active) {
        r.mesh.rotation.y = elapsed * 2.2;
        r.mesh.position.y = r.pos.y + Math.sin(elapsed * 3.5 + i) * 0.16;
        const d = Math.hypot(playerPos.x - r.pos.x, playerPos.z - r.pos.z);
        if (d < 2.8) {
          r.collected = true;
          r.mesh.visible = false;
          if (onCollectRelic) onCollectRelic(r);
        }
      }
    }
  }
}
