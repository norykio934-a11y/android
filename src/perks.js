import * as THREE from 'three';
import { addGlowSprite } from './world.js';

export class SudanesePerksManager {
  constructor(scene, physics, tex) {
    this.scene = scene;
    this.kiosks = [];
    this.hasJabana = false;   // Speed +25% & Reload +50% faster!
    this.hasShai = false;     // Max HP 200 + Passive HP Regeneration!

    this._buildKiosk('jabana', 'قهوة جبنة — حي النصر مربع 26 (سرعة + تعمير)', 160, 238.5, 28.0, tex.signJabana, tex.glowGold, 0xd97706, physics);
    this._buildKiosk('jabana', 'قهوة جبنة — شارع النيل (سرعة + تعمير)', 160, 8.6, -22, tex.signJabana, tex.glowGold, 0xd97706, physics);
    this._buildKiosk('shai',   'شاي مقنّن بالنعناع (صحة 200 + تجدد)', 200, 16.2, -162, tex.signShai, tex.glowGreen, 0x16a34a, physics);
    this._buildKiosk('shai',   'شاي مقنّن — جزيرة توتي (صحة 200)', 200, -138, -172, tex.signShai, tex.glowGreen, 0x16a34a, physics);
    this._buildKiosk('jabana', 'قهوة جبنة — مطار الخرطوم (سرعة + تعمير)', 160, 42, 238, tex.signJabana, tex.glowGold, 0xd97706, physics);
    this._buildKiosk('shai',   'شاي مقنّن — الساحة الخضراء (صحة 200)', 200, -28, 274, tex.signShai, tex.glowGreen, 0x16a34a, physics);
    this._buildKiosk('jabana', 'قهوة جبنة — الخرطوم بحري (سرعة + تعمير)', 160, 184, -175, tex.signJabana, tex.glowGold, 0xd97706, physics);
    this._buildKiosk('shai',   'شاي مقنّن — سوبا شرق (صحة 200)', 200, 344, 34, tex.signShai, tex.glowGreen, 0x16a34a, physics);
  }

  _buildKiosk(perkId, label, cost, x, z, signTex, glowTex, accentHex, physics) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.72, metalness: 0.25 });
    const trimMat = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.45, roughness: 0.35 });

    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.25, 1.5), bodyMat);
    counter.position.y = 0.62;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.22, 1.8), trimMat);
    canopy.position.y = 2.65;
    [[-1.1, -0.65], [1.1, -0.65], [-1.1, 0.65], [1.1, 0.65]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), bodyMat);
      p.position.set(px, 1.35, pz);
      g.add(p);
    });

    // Traditional Jabana / Tea Pot Silhouette on counter!
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), trimMat);
    pot.position.set(0, 1.48, 0);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.32, 8), trimMat);
    neck.position.set(0, 1.76, 0);

    // Crisp Arabic Signboard on Front & Back
    const signF = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.8), new THREE.MeshBasicMaterial({ map: signTex }));
    signF.position.set(0, 2.2, 0.82);
    const signB = signF.clone();
    signB.rotation.y = Math.PI;
    signB.position.z = -0.82;

    g.add(counter, canopy, pot, neck, signF, signB);
    addGlowSprite(g, glowTex, 3.6, 0, 2.2, 0);
    this.scene.add(g);
    physics.addBox(x, z, 2.5, 1.6);

    this.kiosks.push({
      type: 'perk',
      perkId,
      cost,
      label: `${label} — ${cost} CP`,
      pos: new THREE.Vector3(x, 1.2, z),
      mesh: g
    });
  }

  findNearby(pos, maxDist = 4.2) {
    for (const k of this.kiosks) {
      if (k.perkId === 'jabana' && this.hasJabana) continue;
      if (k.perkId === 'shai' && this.hasShai) continue;
      const d = Math.hypot(pos.x - k.pos.x, pos.z - k.pos.z);
      if (d < maxDist) return k;
    }
    return null;
  }
}
