import * as THREE from 'three';
import { makeArabicSignTexture, createContactShadowTexture } from './khartoumRealism.js';

// ==================== V28: ULTRA-DETAILED DOWNTOWN KHARTOUM ARCHITECTURAL PACK ====================
// Transforms Central Khartoum (Nile St, Qasr Ave, Gumhuriya St, Souq Al-Arabi, National Museum,
// Al-Waha Mall, Grand Mosque, Central Bank, Grand Hotel & Nile Corniche) into a richly detailed,
// authentic Sudanese capital core — batched with InstancedMesh & LOD for locked 60 FPS!

function addGlow(parent, tex, scale, x, y, z) {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sp.scale.set(scale, scale, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
  return sp;
}

export class DowntownKhartoumManager {
  constructor(scene, physics, textures, isMobile = false) {
    this.scene = scene;
    this.physics = physics;
    this.tex = textures;
    this.isMobile = isMobile;

    this.interiors = [];
    this.boats = [];
    this.trafficLights = []; // { redMesh, yellowMesh, greenMesh, phaseOffset }
    this.nightLights = [];
    this.fountainJets = [];
    this.detailGroups = [];
    this._lastLodTick = 0;

    this.mats = {
      asphalt:     new THREE.MeshStandardMaterial({ map: textures.asphaltAlbedo, roughness: 0.8, metalness: 0.14 }),
      marble:      new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.48, metalness: 0.08 }),
      sandstone:   new THREE.MeshStandardMaterial({ color: 0xd9b372, roughness: 0.84, metalness: 0.04 }),
      nubianStone: new THREE.MeshStandardMaterial({ map: textures.kushStone, color: 0xd4b079, roughness: 0.86 }),
      cream:       new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.76 }),
      brick:       new THREE.MeshStandardMaterial({ color: 0x914533, roughness: 0.84 }),
      terraRoof:   new THREE.MeshStandardMaterial({ color: 0x9e3826, roughness: 0.72 }),
      greenShut:   new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.65 }),
      glass:       new THREE.MeshStandardMaterial({ color: 0x144872, emissive: 0x0a2945, emissiveIntensity: 0.58, roughness: 0.1, metalness: 0.94 }),
      darkGlass:   new THREE.MeshStandardMaterial({ color: 0x0c1d30, roughness: 0.08, metalness: 0.95 }),
      steel:       new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.78 }),
      silver:      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.86 }),
      ironBlack:   new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.55, metalness: 0.65 }),
      wood:        new THREE.MeshStandardMaterial({ map: textures.gunWood, roughness: 0.68 }),
      tile:        new THREE.MeshStandardMaterial({ map: textures.courtyardTile, roughness: 0.62 }),
      poolWater:   new THREE.MeshStandardMaterial({ color: 0x0e6b8a, roughness: 0.12, metalness: 0.65, transparent: true, opacity: 0.88 }),
      gold:        new THREE.MeshBasicMaterial({ color: 0xffc857 }),
      cyan:        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      warmBulb:    new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
      lineWhite:   new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
      bumpYellow:  new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      shadow:      new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.6, depthWrite: false })
    };

    this._buildQasrAndGumhuriyaBoulevard();
    this._buildGrandMosqueOfKhartoum();
    this._buildAlWahaMallAndWalkInAtrium();
    this._buildCentralBankOfSudan();
    this._buildHistoricGrandHotelAndNilePiers();
    this._buildNationalMuseumPavilionAndNubianTemples();
    this._buildSouqAlArabiArcadesAndStringLights();
    this._buildNileCornicheFurnitureAndTrafficLights();
  }

  // ==================== 1. QASR & GUMHURIYA DOWNTOWN BOULEVARD + AL-QANDOUL FOUNTAIN ====================
  _buildQasrAndGumhuriyaBoulevard() {
    // Clean Paved Downtown Qasr Plaza & Boulevard linking Manshiya Rd (z=9) <-> Souq (-50) <-> Museum (-142)!
    const qasrFloor = new THREE.Mesh(new THREE.BoxGeometry(46, 0.14, 72), this.mats.asphalt);
    qasrFloor.position.set(34, -0.05, -18);
    qasrFloor.receiveShadow = true;
    this.scene.add(qasrFloor);

    const gumhFloor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.14, 32), this.mats.asphalt);
    gumhFloor.position.set(34, -0.05, -132);
    gumhFloor.receiveShadow = true;
    this.scene.add(gumhFloor);

    // Al-Qandoul / Palace Square Ornamental Marble Fountain at (31, 0, -20) (compact r=2.4m -> wide driving lanes!)
    const ftn = new THREE.Group();
    ftn.position.set(31, 0, -20);
    const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.75, 0.55, 20), this.mats.marble); outerRim.position.y = 0.28;
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.45, 20), this.mats.poolWater); pool.position.y = 0.36;
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.15, 1.2, 12), this.mats.marble); tier1.position.y = 0.85;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.55, 0.35, 16), this.mats.marble); bowl.position.y = 1.5;
    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 1.1, 10), this.mats.marble); tier2.position.y = 2.05;
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.6, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false }));
    jet.position.y = 2.9;
    ftn.add(outerRim, pool, tier1, bowl, tier2, jet);
    this.fountainJets.push(jet);
    this.nightLights.push(addGlow(ftn, this.tex.glowCyan, 6.5, 0, 2.6, 0));
    this.scene.add(ftn);
    this.physics.addBox(31, -20, 4.6, 4.6);

    // Overhead Downtown Arabic Direction Arch at Gumhuriya Intersection (x=34, z=-123)
    const arch = new THREE.Group();
    arch.position.set(34, 0, -123);
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 7.2, 6), this.mats.silver); pL.position.set(-7.6, 3.6, 0);
    const pR = pL.clone(); pR.position.x = 7.6;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.4, 0.4), this.mats.silver); bar.position.y = 7.0;
    const sTex = makeArabicSignTexture('شارع القصر والجمهورية • وسط الخرطوم', 'المتحف القومي ↑  |  السوق العربي والواحة ↓', { bg: '#0c3b6e', border: '#fde047', w: 600, h: 145 });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 2.3), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide }));
    board.position.set(0, 5.9, 0.2);
    arch.add(pL, pR, bar, board);
    this.scene.add(arch);
    this.detailGroups.push({ cx: 34, cz: -123, group: arch, radius: 220 });
  }

  // ==================== 2. GRAND MOSQUE OF KHARTOUM (الجامع الكبير — السوق العربي) ====================
  _buildGrandMosqueOfKhartoum() {
    // Positioned majestically along the eastern facade of Souq Al-Arabi (x=66, z=-86)
    const g = new THREE.Group();
    g.position.set(66, 0, -86);

    const hall = new THREE.Mesh(new THREE.BoxGeometry(20, 12.5, 44), this.mats.sandstone); hall.position.y = 6.25;
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(21.2, 1.1, 45.2), this.mats.cream); parapet.position.y = 12.9;

    // Iconic Ribbed Golden-Sandstone Central Dome + Drum
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 3.4, 16), this.mats.cream); drum.position.y = 14.5;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(7.1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), this.mats.sandstone); dome.position.y = 16.0;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 4.5, 6), this.mats.gold); spire.position.y = 25.0;
    const cres = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.16, 6, 12, Math.PI * 1.4), this.mats.gold); cres.position.y = 27.6; cres.rotation.z = 0.6;
    g.add(hall, parapet, drum, dome, spire, cres);

    // Twin Towering Octagonal Minarets (North & South Corners facing Souq Al-Arabi!)
    [-19.5, 19.5].forEach((mz) => {
      const mBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 14, 4.4), this.mats.sandstone); mBase.position.set(-9.5, 7, mz);
      const mShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 2.05, 18, 8), this.mats.sandstone); mShaft.position.set(-9.5, 22, mz);
      const mBalc1 = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.2, 1.1, 8), this.mats.cream); mBalc1.position.set(-9.5, 25.5, mz);
      const mTop = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 7.5, 8), this.mats.cream); mTop.position.set(-9.5, 34.5, mz);
      const mCap = new THREE.Mesh(new THREE.ConeGeometry(1.45, 4.6, 8), this.mats.gold); mCap.position.set(-9.5, 40.5, mz);
      g.add(mBase, mShaft, mBalc1, mTop, mCap);
      this.nightLights.push(addGlow(g, this.tex.glowGold, 14, -9.5, 43.2, mz));
    });

    // Arched Stone Arcade Piers along West Facade facing Souq Al-Arabi
    const archInst = new THREE.InstancedMesh(new THREE.TorusGeometry(2.1, 0.34, 6, 12, Math.PI), this.mats.cream, 7);
    const d = new THREE.Object3D();
    for (let i = 0; i < 7; i++) {
      d.position.set(-10.2, 5.2, -15 + i * 5.0);
      d.rotation.set(0, Math.PI / 2, 0);
      d.updateMatrix();
      archInst.setMatrixAt(i, d.matrix);
    }
    archInst.instanceMatrix.needsUpdate = true;
    g.add(archInst);

    const sTex = makeArabicSignTexture('الجامع الكبير بالخرطوم', 'قلب السوق العربي — 1901', { bg: '#78350f', border: '#fde047', w: 512, h: 130 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.0), new THREE.MeshBasicMaterial({ map: sTex }));
    sign.rotation.y = -Math.PI / 2;
    sign.position.set(-10.4, 9.8, 0);
    g.add(sign);

    this.scene.add(g);
  }

  // ==================== 3. AL-WAHA MALL & TWIN TOWERS + WALK-IN ATRIUM (مول وبرج الواحة) ====================
  _buildAlWahaMallAndWalkInAtrium() {
    // Walk-In Mall Atrium at (48, 0, -20) facing West (-X) directly onto Qasr Plaza!
    const cx = 48, cz = -20, w = 14, d = 22, h = 5.6;
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);

    // Ground Floor Marble Atrium + Illuminated Ceiling
    const fl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), this.mats.tile); fl.position.y = 0.06;
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.5, d + 0.6), this.mats.marble); ceil.position.y = h;
    const lightPanel = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.5, d * 0.6), this.mats.warmBulb);
    lightPanel.rotation.x = Math.PI / 2; lightPanel.position.y = h - 0.3;
    g.add(fl, ceil, lightPanel);

    // Perimeter walls with wide 5.6m open West entrance!
    const addW = (lx, lz, sw, sd) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sw, h, sd), this.mats.marble);
      m.position.set(lx, h * 0.5, lz);
      g.add(m);
      this.physics.addBox(cx + lx, cz + lz, sw, sd);
    };
    addW(w * 0.5 - 0.3, 0, 0.6, d);               // East back wall
    addW(0, -d * 0.5 + 0.3, w, 0.6);              // North wall
    addW(0, d * 0.5 - 0.3, w, 0.6);               // South wall
    addW(-w * 0.5 + 0.3, -7.2, 0.6, 7.6);         // West wall North side
    addW(-w * 0.5 + 0.3, 7.2, 0.6, 7.6);          // West wall South side

    // Iconic Twin Al-Waha Glass Towers rising directly ABOVE the Mall Podium!
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(11, 32, 9.5), this.mats.glass); t1.position.set(1.2, h + 16, -5.6);
    const t2 = new THREE.Mesh(new THREE.BoxGeometry(11, 26, 9.5), this.mats.glass); t2.position.set(1.2, h + 13, 5.6);
    const skyBridge = new THREE.Mesh(new THREE.BoxGeometry(7.5, 3.8, 5.2), this.mats.silver); skyBridge.position.set(1.2, h + 15, 0);
    const crown1 = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.7, 9.9), this.mats.gold); crown1.position.set(1.2, h + 32.3, -5.6);
    const crown2 = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.7, 9.9), this.mats.cyan); crown2.position.set(1.2, h + 26.3, 5.6);
    g.add(t1, t2, skyBridge, crown1, crown2);
    this.nightLights.push(addGlow(g, this.tex.glowGold, 16, 1.2, h + 34, -5.6));
    this.nightLights.push(addGlow(g, this.tex.glowCyan, 14, 1.2, h + 28, 5.6));

    // Mall Entrance Signboard & Interior Luxury Counter + Glowing Ring
    const sTex = makeArabicSignTexture('مول وبرج الواحة • AL-WAHA MALL', 'وسط الخرطوم — دخول مفتوح • تجهيز ودرع', { bg: '#0c3b6e', border: '#fde047', w: 512, h: 140 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 2.8), new THREE.MeshBasicMaterial({ map: sTex }));
    sign.rotation.y = -Math.PI / 2;
    sign.position.set(-w * 0.5 - 0.16, h + 1.5, 0);
    const kioskDesk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.15, 6.2), this.mats.darkGlass); kioskDesk.position.set(4.5, 0.6, 0);
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.4, 22), new THREE.MeshBasicMaterial({ color: 0xf5b942, side: THREE.DoubleSide, transparent: true, opacity: 0.88 }));
    ringMesh.rotation.x = -Math.PI / 2; ringMesh.position.set(0, 0.16, 0);
    g.add(sign, kioskDesk, ringMesh);

    this.scene.add(g);
    this.interiors.push({
      id: 'int_alwaha_mall',
      name: 'مول وبرج الواحة — وسط الخرطوم',
      kind: 'cafe',
      cx, cz, radius: 4.0,
      actionPos: new THREE.Vector3(cx, 1.0, cz),
      label: 'تجهيز مول الواحة (صحة ودرع 100% + شحن شق الزمن) — 90 CP',
      ringMesh
    });
  }

  // ==================== 4. CENTRAL BANK OF SUDAN (بنك السودان المركزي — شارع الجمهورية) ====================
  _buildCentralBankOfSudan() {
    // Architectural sun-breaker modernist wrap around the East wing at (49, -132)
    const g = new THREE.Group();
    g.position.set(49, 0, -132);

    const core = new THREE.Mesh(new THREE.BoxGeometry(13.2, 22, 17.2), this.mats.darkGlass); core.position.y = 11;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(14.8, 1.6, 18.8), this.mats.marble); crown.position.y = 22.6;
    const goldRim = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.45, 19.0), this.mats.gold); goldRim.position.y = 23.6;
    g.add(core, crown, goldRim);

    // Authentic Iconic Vertical Concrete Brise-Soleil Fins (كاسرات شمس بنك السودان!)
    const finInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 20.5, 0.85), this.mats.marble, 18);
    const d = new THREE.Object3D();
    let idx = 0;
    for (let z = -7.5; z <= 7.6; z += 3.0) {
      d.position.set(-7.1, 11, z); d.rotation.set(0, 0, 0); d.updateMatrix(); finInst.setMatrixAt(idx++, d.matrix);
      d.position.set(7.1, 11, z);  d.updateMatrix(); finInst.setMatrixAt(idx++, d.matrix);
    }
    for (let x = -4.5; x <= 4.6; x += 3.0) {
      d.position.set(x, 11, -9.1); d.rotation.set(0, Math.PI / 2, 0); d.updateMatrix(); finInst.setMatrixAt(idx++, d.matrix);
      d.position.set(x, 11, 9.1);  d.updateMatrix(); finInst.setMatrixAt(idx++, d.matrix);
    }
    finInst.count = idx;
    finInst.instanceMatrix.needsUpdate = true;
    g.add(finInst);

    const sTex = makeArabicSignTexture('بنك السودان المركزي', 'شارع الجمهورية — وسط الخرطوم', { bg: '#0f172a', border: '#f5b942', w: 512, h: 130 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.6), new THREE.MeshBasicMaterial({ map: sTex }));
    sign.rotation.y = -Math.PI / 2;
    sign.position.set(-7.45, 6.2, 0);
    g.add(sign);
    this.scene.add(g);
  }

  // ==================== 5. HISTORIC GRAND HOTEL + NILE CORNICHE PIERS & BOBBING BOATS ====================
  _buildHistoricGrandHotelAndNilePiers() {
    // A) Historic Colonial Grand Hotel Khartoum on the Nile Bank (-24, 0, -126)
    const gh = new THREE.Group();
    gh.position.set(-24, 0, -126);
    const main = new THREE.Mesh(new THREE.BoxGeometry(14, 10.5, 28), this.mats.marble); main.position.y = 5.25;
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 10.5, 29, 4), this.mats.terraRoof);
    roof.rotation.x = Math.PI / 2; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.38); roof.position.y = 12.0;
    const ver1 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.35, 28.4), this.mats.cream); ver1.position.set(8.2, 5.2, 0);
    const ver2 = ver1.clone(); ver2.position.y = 10.2;
    gh.add(main, roof, ver1, ver2);

    // Classic Colonial Arched Veranda Columns & Green Louvered Shutters
    for (let z = -12; z <= 12; z += 4.0) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 10.0, 6), this.mats.marble);
      col.position.set(9.2, 5.1, z);
      const shut = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 1.4), this.mats.greenShut);
      shut.position.set(7.1, 7.6, z);
      gh.add(col, shut);
    }
    const sTex = makeArabicSignTexture('فندق جراند هوتيل الخرطوم', 'كورنيش شارع النيل التاريخي', { bg: '#78350f', border: '#fde047', w: 512, h: 128 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 2.4), new THREE.MeshBasicMaterial({ map: sTex }));
    sign.rotation.y = Math.PI / 2; sign.position.set(9.7, 11.2, 0);
    gh.add(sign);
    this.scene.add(gh);

    // B) Nile Corniche Wooden Piers & Gently Bobbing Sudanese Nile Boats (z = -24 & z = -44)
    [-24, -44].forEach((pz, pi) => {
      const pier = new THREE.Group();
      pier.position.set(-18.5, 0, pz);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(12, 0.28, 3.6), this.mats.wood); deck.position.y = 0.05;
      pier.add(deck);
      [-5, 0, 5].forEach((px) => {
        const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.4, 6), this.mats.wood); post1.position.set(px, -0.4, -1.6);
        const post2 = post1.clone(); post2.position.z = 1.6;
        pier.add(post1, post2);
      });
      this.nightLights.push(addGlow(pier, this.tex.glowGold, 6.0, -5.2, 2.2, 0));
      this.scene.add(pier);

      // 2 Docked Traditional Sudanese Nile Boats per Pier!
      [-4.2, 4.2].forEach((bz, bi) => {
        const boat = new THREE.Group();
        boat.position.set(-26.5 - bi * 3.5, -0.95, pz + bz);
        boat.rotation.y = (pi + bi) % 2 === 0 ? 0.15 : -0.18;
        const hull = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.85, 7.6), this.mats.marble);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.2, 7.7), bi % 2 === 0 ? this.mats.greenShut : this.mats.terraRoof);
        trim.position.y = 0.25;
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 4.4), this.mats.cream); canopy.position.y = 1.65;
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 6), this.mats.wood); mast.position.set(0, 2.1, 1.4);
        boat.add(hull, trim, canopy, mast);
        this.scene.add(boat);
        this.boats.push({ mesh: boat, baseY: -0.95, phase: pi * 2.1 + bi * 1.4 });
      });
    });
  }

  // ==================== 6. NATIONAL MUSEUM PAVILION & NUBIAN TEMPLES (المتحف القومي ومعابد النوبة) ====================
  _buildNationalMuseumPavilionAndNubianTemples() {
    // Modernist Main National Museum Hall along East edge (x=54, z=-170)
    const mus = new THREE.Group();
    mus.position.set(54, 0, -170);
    const body = new THREE.Mesh(new THREE.BoxGeometry(10.5, 11, 44), this.mats.cream); body.position.y = 5.5;
    const glassFront = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7.5, 34), this.mats.glass); glassFront.position.set(-5.3, 5.2, 0);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.9, 46), this.mats.marble); canopy.position.set(-1.2, 11.4, 0);
    const sTex = makeArabicSignTexture('المتحف القومي السوداني', 'حضارة كوش ومروي ومعابد النوبة', { bg: '#78350f', border: '#f5b942', w: 512, h: 130 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.0), new THREE.MeshBasicMaterial({ map: sTex }));
    sign.rotation.y = -Math.PI / 2; sign.position.set(-6.0, 9.6, 0);
    mus.add(body, glassFront, canopy, sign);
    this.scene.add(mus);

    // Reflective Miniature Nile Pool inside Museum Garden (flush ground detail, walkable!)
    const gardenPool = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 22), this.mats.poolWater);
    gardenPool.rotation.x = -Math.PI / 2;
    gardenPool.position.set(27, 0.055, -169);
    this.scene.add(gardenPool);

    // Two Authentic Reconstructed Nubian Sandstone Temple Pylons (معبدا بوهين وسمنة)
    [[20, -192.5, 0], [42, -192.5, 0]].forEach(([tx, tz, ry]) => {
      const tp = new THREE.Group();
      tp.position.set(tx, 0, tz); tp.rotation.y = ry;
      const pL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 5.8, 1.8), this.mats.nubianStone); pL.position.set(-2.2, 2.9, 0);
      const pR = pL.clone(); pR.position.x = 2.2;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.3, 2.0), this.mats.nubianStone); lintel.position.set(0, 6.2, 0);
      const disc = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), this.mats.gold); disc.position.set(0, 6.2, 1.05);
      tp.add(pL, pR, lintel, disc);
      this.scene.add(tp);
      this.physics.addBox(tx, tz, 7.0, 2.2);
    });
  }

  // ==================== 7. ULTRA-DETAILED SOUQ AL-ARABI ARCADES, STALLS & NIGHT STRING LIGHTS ====================
  _buildSouqAlArabiArcadesAndStringLights() {
    const souqGrp = new THREE.Group();

    // 6 Authentic Sudanese Souq Al-Arabi Shopfronts with Striped Awnings & Clear Arabic Signs!
    const souqShops = [
      { x: 51.6, z: -60,  ry: -Math.PI / 2, bg: '#78350f', awn: 0xf59e0b, t: 'عمارة الذهب وسوق الصاغة', s: 'ذهب سوداني • صياغة تقليدية' },
      { x: 51.6, z: -76,  ry: -Math.PI / 2, bg: '#7f1d1d', awn: 0xdc2626, t: 'مطعم قدورة وشية الخرطوم', s: 'شية جمر • كمونية • عصائر' },
      { x: 51.6, z: -96,  ry: -Math.PI / 2, bg: '#581c87', awn: 0x9333ea, t: 'محلات التوب والأقمشة السودانية', s: 'أجود التياب والجلابيب' },
      { x: 51.6, z: -112, ry: -Math.PI / 2, bg: '#0c3b6e', awn: 0x2563eb, t: 'سوق الموبايلات والإلكترونيات', s: 'صيانة • هواتف • إكسسوارات' },
      { x: 25.2, z: -72,  ry: -Math.PI / 2, bg: '#14532d', awn: 0x16a34a, t: 'مكتبة الخرطوم المركزية', s: 'كتب • صحف • أدوات مكتبية' },
      { x: 35.2, z: -100, ry: -Math.PI / 2, bg: '#92400e', awn: 0xd97706, t: 'عطور وبخور السوق العربي', s: 'صندل • خمرة • بخور تيمان' }
    ];

    souqShops.forEach((sh) => {
      const g = new THREE.Group();
      g.position.set(sh.x, 0, sh.z);
      g.rotation.y = sh.ry;

      const sTex = makeArabicSignTexture(sh.t, sh.s, { bg: sh.bg, border: '#fde68a', w: 512, h: 135 });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.55), new THREE.MeshBasicMaterial({ map: sTex }));
      sign.position.set(0, 3.65, 0.16);

      const awn = new THREE.Mesh(
        new THREE.BoxGeometry(6.0, 0.14, 2.3),
        new THREE.MeshStandardMaterial({ color: sh.awn, roughness: 0.85 })
      );
      awn.position.set(0, 2.75, 1.15); awn.rotation.x = 0.22;

      // Display crates neatly tucked under awning
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.7), this.mats.wood); c1.position.set(-1.8, 0.33, 0.55);
      const c2 = c1.clone(); c2.position.x = 1.8;
      g.add(sign, awn, c1, c2);
      souqGrp.add(g);
    });

    // Festive Overhead Souq Al-Arabi Night String Lights spanning across the market alleys!
    const bulbCoords = [];
    for (let z = -62; z >= -114; z -= 13) {
      for (let x = 16; x <= 48; x += 6.4) {
        bulbCoords.push([x, 5.4 - Math.sin(((x - 16) / 32) * Math.PI) * 0.65, z]);
      }
    }
    const bulbInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 6, 6), this.mats.warmBulb, bulbCoords.length);
    const d = new THREE.Object3D();
    bulbCoords.forEach(([bx, by, bz], i) => {
      d.position.set(bx, by, bz); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix();
      bulbInst.setMatrixAt(i, d.matrix);
    });
    bulbInst.instanceMatrix.needsUpdate = true;
    souqGrp.add(bulbInst);
    this.nightLights.push(bulbInst);

    this.scene.add(souqGrp);
    this.detailGroups.push({ cx: 32, cz: -86, group: souqGrp, radius: 190 });
  }

  // ==================== 8. NILE CORNICHE FURNITURE, ZEBRA CROSSWALKS, SPEED BUMPS & WORKING TRAFFIC LIGHTS ====================
  _buildNileCornicheFurnitureAndTrafficLights() {
    const dummy = new THREE.Object3D();

    // A) Zebra Pedestrian Crosswalks at 7 Downtown Intersections (1 single InstancedMesh!)
    const crosswalks = [
      // [cx, cz, rotY]
      [0, 19.5, 0], [0, -1.5, 0], [11.5, 9, Math.PI / 2],
      [0, -49, 0], [0, -123, 0], [0, -140, 0], [34, -49, 0]
    ];
    const zInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 3.2), this.mats.lineWhite, crosswalks.length * 6);
    let zi = 0;
    crosswalks.forEach(([cx, cz, ry]) => {
      for (let k = 0; k < 6; k++) {
        const off = -5.0 + k * 2.0;
        const wx = ry === 0 ? cx + off : cx;
        const wz = ry === 0 ? cz : cz + off;
        dummy.position.set(wx, 0.045, wz);
        dummy.rotation.set(-Math.PI / 2, 0, ry);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        zInst.setMatrixAt(zi++, dummy.matrix);
      }
    });
    zInst.instanceMatrix.needsUpdate = true;
    this.scene.add(zInst);

    // B) Sudanese Yellow-Black Speed Bumps (مطبات وسط الخرطوم)
    const bumps = [[0, 26, 0], [0, -56, 0], [0, -135, 0], [34, -118, 0]];
    const bInst = new THREE.InstancedMesh(new THREE.BoxGeometry(13.5, 0.09, 0.72), this.mats.bumpYellow, bumps.length);
    bumps.forEach(([bx, bz, ry], i) => {
      dummy.position.set(bx, 0.04, bz); dummy.rotation.set(0, ry, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      bInst.setMatrixAt(i, dummy.matrix);
    });
    bInst.instanceMatrix.needsUpdate = true;
    this.scene.add(bInst);

    // C) Nile Street Ornamental Corniche Benches & Stone Rail Piers along x = -11.4 (facing the Nile!)
    const benchZ = [70, 42, 14, -14, -42, -70, -98, -126, -168, -184];
    const benchInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.65, 0.55, 2.2), this.mats.wood, benchZ.length);
    const pierInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 1.55, 0.75), this.mats.cream, benchZ.length * 2);
    let pi = 0;
    benchZ.forEach((bz, i) => {
      dummy.position.set(-11.4, 0.42, bz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      benchInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(-12.6, 0.78, bz - 5); dummy.updateMatrix(); pierInst.setMatrixAt(pi++, dummy.matrix);
      dummy.position.set(-12.6, 0.78, bz + 5); dummy.updateMatrix(); pierInst.setMatrixAt(pi++, dummy.matrix);
    });
    benchInst.instanceMatrix.needsUpdate = pierInst.instanceMatrix.needsUpdate = true;
    this.scene.add(benchInst, pierInst);

    // D) 4 WORKING 3-COLOR ANIMATED TRAFFIC LIGHTS AT DOWNTOWN INTERSECTIONS!
    const tlSpecs = [
      { x: 8.4,  z: 18.5,  ry: 0,           phase: 0 },
      { x: -8.4, z: -0.5,  ry: Math.PI,     phase: 0 },
      { x: 8.4,  z: -48.5, ry: 0,           phase: 3.5 },
      { x: 8.4,  z: -139,  ry: 0,           phase: 6.0 },
      { x: 41.2, z: -120,  ry: Math.PI / 2, phase: 2.0 }
    ];

    tlSpecs.forEach((tl) => {
      const grp = new THREE.Group();
      grp.position.set(tl.x, 0, tl.z);
      grp.rotation.y = tl.ry;

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.2, 6), this.mats.ironBlack); pole.position.y = 3.1;
      const arm  = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.14), this.mats.ironBlack); arm.position.set(-1.5, 6.0, 0);
      const box  = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.55, 0.42), this.mats.ironBlack); box.position.set(-2.6, 5.3, 0);

      const rMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const yMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const gMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), rMat); rBulb.position.set(-2.6, 5.75, 0.22);
      const yBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), yMat); yBulb.position.set(-2.6, 5.30, 0.22);
      const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), gMat); gBulb.position.set(-2.6, 4.85, 0.22);

      grp.add(pole, arm, box, rBulb, yBulb, gBulb);
      this.scene.add(grp);
      this.trafficLights.push({ rMat, yMat, gMat, phase: tl.phase });
    });
  }

  update(elapsed, focusPos, isNight) {
    // 1. Gentle Bobbing Animation for Nile Corniche Boats
    for (let i = 0; i < this.boats.length; i++) {
      const b = this.boats[i];
      b.mesh.position.y = b.baseY + Math.sin(elapsed * 1.8 + b.phase) * 0.08;
      b.mesh.rotation.z = Math.sin(elapsed * 1.4 + b.phase) * 0.04;
    }

    // 2. Animated Al-Qandoul Fountain Water Jet Shimmer
    for (let i = 0; i < this.fountainJets.length; i++) {
      const s = 0.92 + Math.sin(elapsed * 7.5 + i) * 0.12;
      this.fountainJets[i].scale.set(1, s, 1);
    }

    // 3. Spin Walk-In Al-Waha Mall Ring
    for (let i = 0; i < this.interiors.length; i++) {
      if (this.interiors[i].ringMesh) this.interiors[i].ringMesh.rotation.z = elapsed * 1.4;
    }

    // 4. Live 3-Color Downtown Traffic Light Cycles + LOD Culling (every 300ms)
    if (elapsed - this._lastLodTick < 0.3) return;
    this._lastLodTick = elapsed;

    for (let i = 0; i < this.trafficLights.length; i++) {
      const tl = this.trafficLights[i];
      const cyc = (elapsed + tl.phase) % 12;
      tl.gMat.color.setHex(cyc < 5.5 ? 0x22c55e : 0x0b2615);
      tl.yMat.color.setHex(cyc >= 5.5 && cyc < 7.0 ? 0xfacc15 : 0x29220a);
      tl.rMat.color.setHex(cyc >= 7.0 ? 0xef4444 : 0x2b0b0b);
    }

    for (let i = 0; i < this.nightLights.length; i++) {
      this.nightLights[i].visible = isNight;
    }

    const scale = this.isMobile ? 1.30 : 1.5;
    for (let i = 0; i < this.detailGroups.length; i++) {
      const dg = this.detailGroups[i];
      const maxR = dg.radius * scale;
      dg.group.visible = ((focusPos.x - dg.cx) ** 2 + (focusPos.z - dg.cz) ** 2) <= maxR * maxR;
    }
  }
}
