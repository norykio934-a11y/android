import * as THREE from 'three';
import { addGlowSprite } from './world.js';
import { createContactShadowTexture } from './khartoumRealism.js';

// Living Daytime Street AI Traffic across East Nile (Share'a 105), Al-Manshiya Bridge & Nile Street!
// Builds Sudanese HiAce Minibuses (حافلات), Amjad Vans (أمجد), Sedans & Rakshas that yield politely for the player!

export class TrafficManager {
  constructor(scene, tex, audio, isMobile = false) {
    this.scene = scene;
    this.tex = tex;
    this.audio = audio;
    this.isMobile = !!isMobile;
    this.cars = [];

    this._spawnCityRoutes();
  }

  _makeBodyGeo(pts2D, width, bevel = 0.09) {
    const sh = new THREE.Shape();
    sh.moveTo(pts2D[0][0], pts2D[0][1]);
    for (let i = 1; i < pts2D.length; i++) sh.lineTo(pts2D[i][0], pts2D[i][1]);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.1, width - bevel * 2),
      bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2
    });
    geo.translate(0, 0, -(width - bevel * 2) * 0.5);
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  _buildTrafficMesh(kind, colorHex) {
    if (!this._tGeos) {
      this._tGeos = {
        minibus: this._makeBodyGeo([[-2.48, 0.38], [2.46, 0.38], [2.52, 0.85], [2.25, 1.88], [-2.36, 1.88], [-2.50, 0.90]], 1.98, 0.10),
        amjad:   this._makeBodyGeo([[-1.78, 0.32], [1.76, 0.32], [1.82, 0.72], [1.58, 1.66], [-1.68, 1.66], [-1.80, 0.76]], 1.52, 0.08),
        sedan:   this._makeBodyGeo([[-2.18, 0.32], [2.18, 0.32], [2.22, 0.62], [2.04, 0.94], [1.05, 1.00], [0.55, 1.48], [-0.95, 1.48], [-1.52, 1.02], [-2.12, 0.96], [-2.20, 0.60]], 1.82, 0.09),
        pickup:  this._makeBodyGeo([[-2.38, 0.40], [2.36, 0.40], [2.40, 0.72], [2.18, 1.06], [1.22, 1.12], [0.76, 1.78], [-0.42, 1.78], [-0.52, 1.12], [-2.34, 1.10], [-2.40, 0.74]], 1.92, 0.09)
      };
    }

    if (!this._sharedMats) {
      this._sharedMats = {
        glass:   new THREE.MeshStandardMaterial({ color: 0x081524, roughness: 0.06, metalness: 0.96 }),
        dark:    new THREE.MeshStandardMaterial({ color: 0x16181f, roughness: 0.82 }),
        tireMat: new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.92 }),
        rimMat:  new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 }),
        hlMat:   new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
        tlMat:   new THREE.MeshBasicMaterial({ color: 0xef4444 }),
        shadMat: new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.68, depthWrite: false })
      };
    }
    const { glass, dark, tireMat, rimMat, hlMat, tlMat, shadMat } = this._sharedMats;
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.22, metalness: 0.62 });

    const wheels = [];
    const lights = [];

    if (!this._wGeoCache) this._wGeoCache = new Map();
    const getCyl = (rad, wid, seg) => {
      const k = `${rad.toFixed(2)}_${wid.toFixed(2)}_${seg}`;
      let cg = this._wGeoCache.get(k);
      if (!cg) { cg = new THREE.CylinderGeometry(rad, rad, wid, seg); this._wGeoCache.set(k, cg); }
      return cg;
    };
    const addWheels = (coords, r, w) => {
      const tGeo = getCyl(r, w, 10);
      const rmGeo = getCyl(r * 0.58, w + 0.02, 8);
      coords.forEach(([wx, wz]) => {
        const wg = new THREE.Group(); wg.position.set(wx, r, wz);
        const t = new THREE.Mesh(tGeo, tireMat); t.rotation.z = Math.PI / 2;
        const rm = new THREE.Mesh(rmGeo, rimMat); rm.rotation.z = Math.PI / 2;
        wg.add(t, rm); g.add(wg); wheels.push(wg);
      });
    };

    if (kind === 'minibus') {
      const body = new THREE.Mesh(this._tGeos.minibus, paint);
      body.castShadow = true; body.receiveShadow = true; g.add(body);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.22, 4.96), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 }));
      stripe.position.y = 0.88; g.add(stripe);
      const windF = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.72), glass);
      windF.position.set(0, 1.42, 2.40); windF.rotation.x = -0.26; g.add(windF);
      [-1.01, 1.01].forEach((sx) => {
        const sw = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.54), glass);
        sw.position.set(sx, 1.44, -0.15); sw.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(sw);
      });
      addWheels([[-0.98, 1.52], [0.98, 1.52], [-0.98, -1.52], [0.98, -1.52]], 0.38, 0.28);
      [-0.72, 0.72].forEach((lx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), hlMat); hl.position.set(lx, 0.76, 2.52);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.08), tlMat); tl.position.set(lx, 0.80, -2.50);
        g.add(hl, tl);
        lights.push(addGlowSprite(g, this.tex.glowGold, 2.3, lx, 0.78, 2.60));
        addGlowSprite(g, this.tex.glowRed, 1.35, lx, 0.80, -2.58);
      });
    } else if (kind === 'amjad') {
      const body = new THREE.Mesh(this._tGeos.amjad, paint);
      body.castShadow = true; g.add(body);
      const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.58), glass);
      wind.position.set(0, 1.24, 1.72); wind.rotation.x = -0.24; g.add(wind);
      [-0.77, 0.77].forEach((sx) => {
        const sw = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.46), glass);
        sw.position.set(sx, 1.24, -0.1); sw.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(sw);
      });
      addWheels([[-0.74, 1.14], [0.74, 1.14], [-0.74, -1.14], [0.74, -1.14]], 0.31, 0.22);
      [-0.52, 0.52].forEach((lx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.08), hlMat); hl.position.set(lx, 0.68, 1.82);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.08), tlMat); tl.position.set(lx, 0.68, -1.80);
        g.add(hl, tl);
        lights.push(addGlowSprite(g, this.tex.glowGold, 2.0, lx, 0.70, 1.88));
        addGlowSprite(g, this.tex.glowRed, 1.2, lx, 0.70, -1.86);
      });
    } else if (kind === 'pickup') {
      const body = new THREE.Mesh(this._tGeos.pickup, paint);
      body.castShadow = true; g.add(body);
      const wf = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.66), glass);
      wf.position.set(0, 1.46, 0.99); wf.rotation.x = -0.58; g.add(wf);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.1, 1.75), dark);
      bed.position.set(0, 1.12, -1.42); g.add(bed);
      addWheels([[-0.96, 1.48], [0.96, 1.48], [-0.96, -1.38], [0.96, -1.38]], 0.40, 0.30);
      [-0.72, 0.72].forEach((lx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), hlMat); hl.position.set(lx, 0.86, 2.38);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.20, 0.08), tlMat); tl.position.set(lx, 0.86, -2.39);
        g.add(hl, tl);
        lights.push(addGlowSprite(g, this.tex.glowGold, 2.6, lx, 0.86, 2.48));
        addGlowSprite(g, this.tex.glowRed, 1.5, lx, 0.86, -2.46);
      });
    } else {
      const body = new THREE.Mesh(this._tGeos.sedan, paint);
      body.castShadow = true; g.add(body);
      const wf = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.60), glass);
      wf.position.set(0, 1.24, 0.82); wf.rotation.x = -0.76; g.add(wf);
      const wr = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.56), glass);
      wr.position.set(0, 1.24, -1.24); wr.rotation.x = 0.72; wr.rotation.y = Math.PI; g.add(wr);
      [-0.92, 0.92].forEach((sx) => {
        const sw = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 0.40), glass);
        sw.position.set(sx, 1.24, -0.20); sw.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(sw);
      });
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.1), dark); grille.position.set(0, 0.64, 2.22); g.add(grille);
      addWheels([[-0.89, 1.32], [0.89, 1.32], [-0.89, -1.32], [0.89, -1.32]], 0.34, 0.25);
      [-0.64, 0.64].forEach((lx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), hlMat); hl.position.set(lx, 0.72, 2.21);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), tlMat); tl.position.set(lx, 0.74, -2.19);
        g.add(hl, tl);
        lights.push(addGlowSprite(g, this.tex.glowGold, 2.1, lx, 0.72, 2.26));
        addGlowSprite(g, this.tex.glowRed, 1.25, lx, 0.74, -2.24);
      });
    }

    const tsW = kind === 'minibus' ? 3.1 : (kind === 'amjad' ? 2.4 : 2.8);
    const tsL = kind === 'minibus' ? 6.2 : (kind === 'amjad' ? 4.6 : 5.4);
    const tShad = new THREE.Mesh(
      new THREE.PlaneGeometry(tsW, tsL),
      shadMat
    );
    tShad.rotation.x = -Math.PI / 2;
    tShad.position.y = 0.04;
    g.add(tShad);

    this.scene.add(g);
    return { mesh: g, wheels, lights };
  }

  _spawnCityRoutes() {
    const specs = [
      // East Nile: Share'a 105 (4 cars) & Al-Manshiya Bridge / Al-Fayhaa (4 cars)
      { kind: 'minibus', color: 0xe6e8ec, laneX: 232.2, axis: 'z', min: -96,  max: 112, dir: -1, speed: 9.4,  nightActive: true  },
      { kind: 'pickup',  color: 0xf1f5f9, laneX: 232.2, axis: 'z', min: -96,  max: 112, dir: -1, speed: 10.6, nightActive: true  },
      { kind: 'amjad',   color: 0xf4f4f6, laneX: 223.8, axis: 'z', min: -96,  max: 112, dir: 1,  speed: 10.2, nightActive: true  },
      { kind: 'sedan',   color: 0x1e3a5f, laneX: 223.8, axis: 'z', min: -96,  max: 112, dir: 1,  speed: 11.4, nightActive: false },
      { kind: 'sedan',   color: 0x3b4d66, laneZ: 12.6,  axis: 'x', min: 14,   max: 218, dir: 1,  speed: 11.4, nightActive: true  },
      { kind: 'pickup',  color: 0xd9d4c7, laneZ: 12.6,  axis: 'x', min: 14,   max: 218, dir: 1,  speed: 10.6, nightActive: true  },
      { kind: 'minibus', color: 0xdedbd2, laneZ: 5.4,   axis: 'x', min: 14,   max: 218, dir: -1, speed: 9.2,  nightActive: true  },
      { kind: 'amjad',   color: 0xffffff, laneZ: 5.4,   axis: 'x', min: 14,   max: 218, dir: -1, speed: 10.8, nightActive: false },

      // Central Khartoum: Nile Street (4 cars) + Qasr/Gumhuriya Blvd (1 car) + Africa Street (3 cars)
      { kind: 'amjad',   color: 0xeceef2, laneX: 3.4,   axis: 'z', min: -186, max: 82,  dir: -1, speed: 10.6, nightActive: true  },
      { kind: 'sedan',   color: 0x0f172a, laneX: 3.4,   axis: 'z', min: -186, max: 82,  dir: -1, speed: 11.8, nightActive: true  },
      { kind: 'sedan',   color: 0x7c2d12, laneX: -3.4,  axis: 'z', min: -186, max: 82,  dir: 1,  speed: 9.8,  nightActive: true  },
      { kind: 'pickup',  color: 0xe2e8f0, laneX: -3.4,  axis: 'z', min: -186, max: 82,  dir: 1,  speed: 10.8, nightActive: false },
      { kind: 'amjad',   color: 0xf8fafc, laneX: 36.2,  axis: 'z', min: -140, max: -34, dir: -1, speed: 8.6,  nightActive: true  },
      { kind: 'amjad',   color: 0xf1f5f9, laneX: 4.5,   axis: 'z', min: 92,   max: 230, dir: 1,  speed: 11.4, nightActive: true  },
      { kind: 'sedan',   color: 0x1e3a5f, laneX: -4.5,  axis: 'z', min: 92,   max: 230, dir: -1, speed: 12.2, nightActive: true  },
      { kind: 'pickup',  color: 0xb45309, laneX: 4.5,   axis: 'z', min: 92,   max: 230, dir: 1,  speed: 10.5, nightActive: false },

      // Khartoum South & East: Burri, Riyadh, Obeid Khatim, Share'a Al-Sitteen, Mamoura, Soba, Amarat & Kalakla
      { kind: 'sedan',   color: 0xb45309, laneZ: 56.5,  axis: 'x', min: 244,  max: 410, dir: 1,  speed: 11.0, nightActive: true  },
      { kind: 'pickup',  color: 0xe2e8f0, laneZ: 56.5,  axis: 'x', min: 244,  max: 410, dir: -1, speed: 10.2, nightActive: false },
      { kind: 'amjad',   color: 0xffffff, laneZ: 135.0, axis: 'x', min: 18,   max: 168, dir: 1,  speed: 10.4, nightActive: true  },
      { kind: 'sedan',   color: 0x0f172a, laneX: 184.0, axis: 'z', min: 158,  max: 274, dir: 1,  speed: 12.6, nightActive: true  },
      { kind: 'pickup',  color: 0x334155, laneX: 180.5, axis: 'z', min: 158,  max: 274, dir: -1, speed: 11.4, nightActive: true  },
      { kind: 'amjad',   color: 0xf8fafc, laneZ: 247.0, axis: 'x', min: -116, max: 162, dir: 1,  speed: 11.4, nightActive: true  },
      { kind: 'sedan',   color: 0x991b1b, laneZ: 243.5, axis: 'x', min: -116, max: 162, dir: -1, speed: 12.0, nightActive: true  },
      { kind: 'minibus', color: 0xe2e8f0, laneX: 324.0, axis: 'z', min: 74,   max: 282, dir: -1, speed: 10.6, nightActive: true  },
      { kind: 'pickup',  color: 0xd6d3d1, laneZ: 294.0, axis: 'x', min: 196,  max: 316, dir: 1,  speed: 10.8, nightActive: false },
      { kind: 'sedan',   color: 0x0284c7, laneX: -58.0, axis: 'z', min: 132,  max: 234, dir: 1,  speed: 10.6, nightActive: true  },
      { kind: 'amjad',   color: 0xf8fafc, laneZ: 406.0, axis: 'x', min: -108, max: 96,  dir: 1,  speed: 10.8, nightActive: true  },
      { kind: 'minibus', color: 0xe6e8ec, laneX: 4.0,   axis: 'z', min: 334,  max: 468, dir: 1,  speed: 9.8,  nightActive: true  },

      // Khartoum North (Bahri, Safia, Halfaya) & Greater Omdurman (Mohandeseen, Fitaihab, Halfaya Bridge)
      { kind: 'minibus', color: 0xe5e7eb, laneX: 206.0, axis: 'z', min: -380, max: -118, dir: -1, speed: 10.2, nightActive: true  },
      { kind: 'pickup',  color: 0xf8fafc, laneX: 198.0, axis: 'z', min: -380, max: -118, dir: 1,  speed: 11.2, nightActive: true  },
      { kind: 'sedan',   color: 0x166534, laneZ: -308.0,axis: 'x', min: 214,  max: 404, dir: 1,  speed: 11.4, nightActive: true  },
      { kind: 'sedan',   color: 0x1e3a5f, laneZ: -465.0,axis: 'x', min: -230, max: 184, dir: 1,  speed: 12.8, nightActive: true  },
      { kind: 'minibus', color: 0xe6e8ec, laneX: -254.0,axis: 'z', min: 40,   max: 228, dir: -1, speed: 10.4, nightActive: true  },
      { kind: 'pickup',  color: 0xcbd5e1, laneX: -250.5,axis: 'z', min: -368, max: -196,dir: -1, speed: 10.6, nightActive: false }
    ];

    specs.forEach((sp, idx) => {
      const rig = this._buildTrafficMesh(sp.kind, sp.color);
      const span = sp.max - sp.min;
      const startCoord = sp.min + ((idx * 0.37 + 0.18) % 0.85) * span;
      if (sp.axis === 'z') {
        rig.mesh.position.set(sp.laneX, 0, startCoord);
        rig.mesh.rotation.y = sp.dir > 0 ? 0 : Math.PI;
      } else {
        rig.mesh.position.set(startCoord, 0, sp.laneZ);
        rig.mesh.rotation.y = sp.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      this.cars.push({
        ...sp,
        ...rig,
        curSpeed: sp.speed,
        honkCd: 0
      });
    });
  }

  update(dt, playerPos, playerVehicles, isNight, tierOrMobile = false) {
    const tier = typeof tierOrMobile === 'string' ? tierOrMobile : (tierOrMobile ? 'mobile' : 'laptop_igpu');
    const cullR = tier === 'mobile' ? 160 : (tier === 'laptop_igpu' ? 195 : 280);
    const cullSq = cullR * cullR;
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i];
      if (c.honkCd > 0) c.honkCd -= dt;

      const activeNow = !isNight || c.nightActive;
      const distSq = (playerPos.x - c.mesh.position.x) ** 2 + (playerPos.z - c.mesh.position.z) ** 2;
      const near = distSq < cullSq;
      c.mesh.visible = activeNow && near;
      if (!activeNow) continue;
      if (!near) {
        // Ultra-cheap background cruise update (zero wheel/collision overhead when offscreen!)
        const move = c.speed * dt * c.dir;
        if (c.axis === 'z') {
          c.mesh.position.z += move;
          if (c.mesh.position.z > c.max) c.mesh.position.z = c.min;
          if (c.mesh.position.z < c.min) c.mesh.position.z = c.max;
        } else {
          c.mesh.position.x += move;
          if (c.mesh.position.x > c.max) c.mesh.position.x = c.min;
          if (c.mesh.position.x < c.min) c.mesh.position.x = c.max;
        }
        continue;
      }
      for (const l of c.lights) l.visible = isNight;

      // Forward unit vector
      const fx = c.axis === 'x' ? c.dir : 0;
      const fz = c.axis === 'z' ? c.dir : 0;

      // Check if player or any player vehicle is directly ahead in our lane
      let blocked = false;
      const checkObstacle = (ox, oz, margin) => {
        const dx = ox - c.mesh.position.x;
        const dz = oz - c.mesh.position.z;
        const ahead = dx * fx + dz * fz;
        const lateral = Math.abs(dx * (-fz) + dz * fx);
        if (ahead > 0.5 && ahead < margin && lateral < 3.4) {
          blocked = true;
        }
      };

      checkObstacle(playerPos.x, playerPos.z, 11.0);
      if (playerVehicles) {
        for (let v = 0; v < playerVehicles.length; v++) {
          const pv = playerVehicles[v].mesh.position;
          checkObstacle(pv.x, pv.z, 12.5);
        }
      }

      if (blocked) {
        c.curSpeed = THREE.MathUtils.lerp(c.curSpeed, 0, dt * 7.5);
        const distP = Math.hypot(playerPos.x - c.mesh.position.x, playerPos.z - c.mesh.position.z);
        if (c.honkCd <= 0 && distP < 18) {
          c.honkCd = 3.8 + Math.random() * 2;
          this.audio.playSpatial('horn', distP, 26, 0.55);
        }
      } else {
        c.curSpeed = THREE.MathUtils.lerp(c.curSpeed, c.speed, dt * 3.5);
      }

      // Advance smoothly along route & loop cleanly
      if (c.axis === 'z') {
        c.mesh.position.z += c.dir * c.curSpeed * dt;
        if (c.dir > 0 && c.mesh.position.z > c.max) c.mesh.position.z = c.min;
        if (c.dir < 0 && c.mesh.position.z < c.min) c.mesh.position.z = c.max;
      } else {
        c.mesh.position.x += c.dir * c.curSpeed * dt;
        if (c.dir > 0 && c.mesh.position.x > c.max) c.mesh.position.x = c.min;
        if (c.dir < 0 && c.mesh.position.x < c.min) c.mesh.position.x = c.max;
      }

      // Spin wheels proportionally
      for (const w of c.wheels) w.rotation.x += c.curSpeed * dt * 2.2;
    }
  }
}
