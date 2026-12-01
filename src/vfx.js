import * as THREE from 'three';

export class CombatVFX {
  constructor(scene, tex) {
    this.scene = scene;
    this.smokeTex = tex.smokePuff;
    this.holeTex = tex.bulletHole;

    this.puffs = [];
    this.decals = [];
    this.maxDecals = 42;
    this.decalGeo = new THREE.PlaneGeometry(0.24, 0.24);
    this.decalMat = new THREE.MeshBasicMaterial({
      map: this.holeTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
  }

  // Soft rising volumetric gunsmoke after firing AKM / Shotgun / Sniper
  spawnMuzzleSmoke(worldPos, forwardDir, count = 2) {
    for (let i = 0; i < count; i++) {
      if (this.puffs.length >= 30) {
        const old = this.puffs.shift();
        this.scene.remove(old.sprite);
        old.mat.dispose();
      }
      const mat = new THREE.SpriteMaterial({
        map: this.smokeTex,
        color: 0xd8d5ce,
        transparent: true,
        opacity: 0.42,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      sp.position.copy(worldPos).addScaledVector(forwardDir, 0.2 + i * 0.14);
      sp.scale.setScalar(0.22 + i * 0.08);
      this.scene.add(sp);

      this.puffs.push({
        sprite: sp,
        mat,
        vel: new THREE.Vector3(
          forwardDir.x * (0.9 + Math.random() * 0.8) + (Math.random() - 0.5) * 0.4,
          0.65 + Math.random() * 0.55,
          forwardDir.z * (0.9 + Math.random() * 0.8) + (Math.random() - 0.5) * 0.4
        ),
        grow: 1.55,
        life: 0.72 + Math.random() * 0.3,
        maxLife: 0.85
      });
    }
  }

  // Persistent Scorched Bullet-Hole Decal + Concrete/Sand Dust Puff on Buildings & Asphalt!
  spawnSurfaceImpact(point, normal, isGround = false) {
    if (this.decals.length >= this.maxDecals) {
      const oldest = this.decals.shift();
      this.scene.remove(oldest);
    }
    const decal = new THREE.Mesh(this.decalGeo, this.decalMat);
    decal.position.copy(point).addScaledVector(normal, 0.015);
    const lookTarget = point.clone().add(normal);
    decal.lookAt(lookTarget);
    decal.rotateZ(Math.random() * Math.PI * 2);
    this.scene.add(decal);
    this.decals.push(decal);

    // Spawn dust puff at bullet impact site
    if (this.puffs.length < 30) {
      const mat = new THREE.SpriteMaterial({
        map: this.smokeTex,
        color: isGround ? 0xbaa88c : 0xcbc6bc,
        transparent: true,
        opacity: 0.52,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      sp.position.copy(point).addScaledVector(normal, 0.12);
      sp.scale.setScalar(0.32);
      this.scene.add(sp);
      this.puffs.push({
        sprite: sp,
        mat,
        vel: normal.clone().multiplyScalar(1.2).add(new THREE.Vector3(0, 0.75, 0)),
        grow: 2.1,
        life: 0.65,
        maxLife: 0.65
      });
    }
  }

  // Khartoum Road / Sand Tire Dust Clouds kicked up behind Hilux & Raksha!
  spawnTireDust(worldPos, intensity = 0.6, wet = false) {
    if (this.puffs.length >= 30 || Math.random() > 0.45) return;
    const mat = new THREE.SpriteMaterial({
      map: this.smokeTex,
      color: wet ? 0xcbe3f5 : 0xc2a378,
      transparent: true,
      opacity: Math.min(0.45, 0.22 + intensity * 0.25),
      depthWrite: false
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(worldPos.x + (Math.random() - 0.5) * 1.1, 0.28, worldPos.z + (Math.random() - 0.5) * 1.1);
    sp.scale.setScalar(0.65);
    this.scene.add(sp);
    this.puffs.push({
      sprite: sp,
      mat,
      vel: new THREE.Vector3((Math.random() - 0.5) * 1.2, 0.85 + Math.random() * 0.5, (Math.random() - 0.5) * 1.2),
      grow: 2.4,
      life: 0.85,
      maxLife: 0.85
    });
  }

  update(dt) {
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.sprite);
        p.mat.dispose();
        this.puffs.splice(i, 1);
        continue;
      }
      p.sprite.position.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(Math.pow(0.25, dt));
      const nextScale = p.sprite.scale.x + p.grow * dt;
      p.sprite.scale.setScalar(nextScale);
      p.mat.opacity = Math.max(0, (p.life / p.maxLife) * 0.45);
    }
  }
}
