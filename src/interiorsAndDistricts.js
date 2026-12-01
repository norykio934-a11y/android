import * as THREE from 'three';
import { makeArabicSignTexture, createContactShadowTexture } from './khartoumRealism.js';

// ==================== V22 PHASE 2: 7 NEW GREATER KHARTOUM DISTRICTS + 5 WALK-IN INTERIORS ====================
// Standalone module (ZERO circular imports!) adding:
// - 7 New Districts: Burri & Fairground, Share'a Al-Sitteen, Obeid Khatim Blvd, Al-Mamoura & Arkaweet,
//   Mamoura–Soba Ring Link, Al-Safia & Kafouri (Bahri NE), Al-Mohandeseen & Omdurman Radio/TV Tower!
// - 5 Walk-In Open Interiors (No loading screen — walk right inside & interact!):
//   1) Al-Baraka Supermarket (Al-Nasr Block 26)
//   2) Al-Fayhaa Pharmacy & Clinic (Al-Fayhaa)
//   3) Share'a Al-Sitteen Auto Workshop & Garage (Share'a 60)
//   4) University of Khartoum Science Research Lab (U of K)
//   5) Nile Sudanese Cafe & Jabana Lounge (Burri)

function addSpriteGlow(parent, tex, scale, x, y, z) {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sp.scale.set(scale, scale, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
  return sp;
}

export class InteriorsAndDistrictsManager {
  constructor(scene, physics, textures, isMobile = false) {
    this.scene = scene;
    this.physics = physics;
    this.tex = textures;
    this.isMobile = isMobile;
    this.interiors = []; // { id, name, cx, cz, radius, actionPos, actionLabel, kind, ringMesh }
    this.detailGroups = [];
    this._lastTick = 0;

    this.mats = {
      asphalt:   new THREE.MeshStandardMaterial({ map: textures.asphaltAlbedo, roughness: 0.82, metalness: 0.14 }),
      desert:    new THREE.MeshStandardMaterial({ map: textures.sandGround, color: 0xdab88b, roughness: 0.92, metalness: 0.03 }),
      grass:     new THREE.MeshStandardMaterial({ color: 0x1e562d, roughness: 0.92 }),
      marble:    new THREE.MeshStandardMaterial({ color: 0xeee9df, roughness: 0.52, metalness: 0.08 }),
      plaster:   new THREE.MeshStandardMaterial({ map: textures.housePlaster, roughness: 0.78 }),
      brick:     new THREE.MeshStandardMaterial({ color: 0x8e4433, roughness: 0.85 }),
      glass:     new THREE.MeshStandardMaterial({ color: 0x16446b, emissive: 0x09243d, emissiveIntensity: 0.5, roughness: 0.12, metalness: 0.92 }),
      steel:     new THREE.MeshStandardMaterial({ color: 0x8b95a5, roughness: 0.35, metalness: 0.82 }),
      dark:      new THREE.MeshStandardMaterial({ color: 0x1f2530, roughness: 0.72, metalness: 0.3 }),
      wood:      new THREE.MeshStandardMaterial({ map: textures.gunWood, roughness: 0.65 }),
      tileFloor: new THREE.MeshStandardMaterial({ map: textures.courtyardTile, roughness: 0.62, metalness: 0.08 }),
      clinicFlr: new THREE.MeshStandardMaterial({ color: 0xdbeee4, roughness: 0.45 }),
      gold:      new THREE.MeshBasicMaterial({ color: 0xffc857 }),
      cyan:      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      green:     new THREE.MeshBasicMaterial({ color: 0x4ade80 }),
      red:       new THREE.MeshBasicMaterial({ color: 0xef4444 }),
      warmLight: new THREE.MeshBasicMaterial({ color: 0xfff3cc }),
      neemTrunk: new THREE.MeshStandardMaterial({ color: 0x453121, roughness: 0.95 }),
      neemLeaf:  new THREE.MeshStandardMaterial({ color: 0x1a5028, roughness: 0.84 }),
      shadow:    new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.6, depthWrite: false })
    };

    this._buildSevenNewDistricts();
    this._buildFiveWalkInInteriors();
  }

  // ==================== PART 1: 7 NEW GREATER KHARTOUM DISTRICTS ====================
  _buildSevenNewDistricts() {
    const dummy = new THREE.Object3D();

    // 1. DISTRICT: BURRI & KHARTOUM INTERNATIONAL FAIRGROUND (x: 10..162, z: 102..158)
    const burriGround = new THREE.Mesh(new THREE.BoxGeometry(154, 1.4, 58), this.mats.asphalt);
    burriGround.position.set(86, -0.71, 130);
    burriGround.receiveShadow = true;
    this.scene.add(burriGround);

    // Khartoum International Fairground Exhibition Pavilion (معرض الخرطوم الدولي — بري) at (124, 0, 118)
    const fairGrp = new THREE.Group();
    fairGrp.position.set(124, 0, 114);
    const fairHall = new THREE.Mesh(new THREE.BoxGeometry(30, 10, 16), this.mats.marble); fairHall.position.y = 5;
    const fairRoof = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 31, 14, 1, false, 0, Math.PI), this.mats.glass);
    fairRoof.rotation.z = Math.PI / 2; fairRoof.position.y = 10;
    const fairSignTex = makeArabicSignTexture('معرض الخرطوم الدولي • بري', 'شارع المعرض — صالات العرض', { bg: '#0c3b6e', border: '#facc15', w: 512, h: 130 });
    const fairSign = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.2), new THREE.MeshBasicMaterial({ map: fairSignTex }));
    fairSign.position.set(0, 7.2, 8.2);
    fairGrp.add(fairHall, fairRoof, fairSign);
    addSpriteGlow(fairGrp, this.tex.glowGold, 14, 0, 15, 0);
    this.scene.add(fairGrp);
    this.physics.addBox(124, 114, 30.5, 16.5);

    // 2. DISTRICT: SHARE'A AL-SITTEEN & AL-MANSHIYA WEST (x: 152..216, z: 146..376)
    const sitteenGround = new THREE.Mesh(new THREE.BoxGeometry(66, 1.4, 232), this.mats.asphalt);
    sitteenGround.position.set(184, -0.71, 261);
    sitteenGround.receiveShadow = true;
    this.scene.add(sitteenGround);

    // Share'a Al-Sitteen Illuminated Central Median Strips
    const medInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.35, 18), this.mats.grass, 7);
    [172, 206, 240, 274, 316, 344, 366].forEach((mz, i) => {
      dummy.position.set(174, 0.18, mz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      medInst.setMatrixAt(i, dummy.matrix);
    });
    medInst.instanceMatrix.needsUpdate = true;
    this.scene.add(medInst);

    // Share'a 60 Roundabout (صينية شارع الستين والمعمورة) at (184, 294)
    this._buildRoundabout(184, 294, 3.8);

    // Share'a 60 Overhead Highway Gantry
    this._buildGantry(174, 164, 0, 18, '#0c3b6e', 'شارع الستين • المنشية • المعمورة ↓', 'بري والمعرض ↑  |  عبيد ختم والساحة الخضراء ←');

    // 3. DISTRICT: OBEID KHATIM BOULEVARD (x: -136..164, z: 230..264)
    const obeidGround = new THREE.Mesh(new THREE.BoxGeometry(302, 1.4, 36), this.mats.asphalt);
    obeidGround.position.set(14, -0.72, 247);
    obeidGround.receiveShadow = true;
    this.scene.add(obeidGround);
    this._buildGantry(96, 247, Math.PI / 2, 16, '#0b4a2b', 'شارع عبيد ختم السريع ← الساحة الخضراء والرياض', 'شارع الستين والمعمورة →');

    // 4. DISTRICT: AL-MAMOURA & ARKAWEET + SOBA SOUTHERN RING LINK (x: 204..348, z: 230..376 & x: 300..348, z: 128..244)
    const mamouraGround = new THREE.Mesh(new THREE.BoxGeometry(146, 1.4, 148), this.mats.desert);
    mamouraGround.position.set(276, -0.72, 303);
    mamouraGround.receiveShadow = true;
    this.scene.add(mamouraGround);

    const mamouraRd = new THREE.Mesh(new THREE.BoxGeometry(144, 0.14, 18), this.mats.asphalt);
    mamouraRd.position.set(276, -0.02, 294);
    this.scene.add(mamouraRd);

    const sobaLinkRd = new THREE.Mesh(new THREE.BoxGeometry(48, 1.4, 118), this.mats.asphalt);
    sobaLinkRd.position.set(324, -0.71, 186);
    sobaLinkRd.receiveShadow = true;
    this.scene.add(sobaLinkRd);

    // Al-Mamoura Grand Mosque Landmark (مسجد المعمورة الكبير) at (272, 0, 260)
    const mMosq = new THREE.Group();
    mMosq.position.set(272, 0, 260);
    const mmHall = new THREE.Mesh(new THREE.BoxGeometry(18, 8, 16), this.mats.marble); mmHall.position.y = 4;
    const mmDome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.45 }));
    mmDome.position.y = 8;
    const mmMin = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 22, 10), this.mats.marble); mmMin.position.set(8.5, 11, 7.5);
    mMosq.add(mmHall, mmDome, mmMin);
    addSpriteGlow(mMosq, this.tex.glowGreen, 10, 8.5, 22.8, 7.5);
    this.scene.add(mMosq);
    this.physics.addBox(272, 260, 18.8, 16.8);

    // 5. DISTRICT: AL-SAFIA & KAFOURI (BAHRI NORTH-EAST) (x: 264..424, z: -396..-218)
    const safiaGround = new THREE.Mesh(new THREE.BoxGeometry(162, 1.4, 180), this.mats.asphalt);
    safiaGround.position.set(344, -0.71, -307);
    safiaGround.receiveShadow = true;
    this.scene.add(safiaGround);

    // Kafouri Lush Central Park (حدائق كافوري) at (344, 0, -308)
    const kafPark = new THREE.Mesh(new THREE.BoxGeometry(58, 0.12, 58), this.mats.grass);
    kafPark.position.set(344, 0.02, -308);
    this.scene.add(kafPark);
    this._buildRoundabout(344, -308, 4.0);
    this._buildGantry(276, -308, Math.PI / 2, 16, '#0b4a2b', 'حي الصافية وكافوري → حدائق كافوري', 'شمبات وكبري شمبات ←');

    // 6. DISTRICT: AL-MOHANDESEEN & OMDURMAN RADIO/TV TOWER (x: -392..-222, z: -124..36)
    const mohGround = new THREE.Mesh(new THREE.BoxGeometry(172, 1.4, 162), this.mats.desert);
    mohGround.position.set(-307, -0.72, -44);
    mohGround.receiveShadow = true;
    this.scene.add(mohGround);

    const mohAve = new THREE.Mesh(new THREE.BoxGeometry(20, 0.14, 152), this.mats.asphalt);
    mohAve.position.set(-254, -0.02, -44);
    this.scene.add(mohAve);
    this._buildRoundabout(-254, -44, 3.6);

    // ICONIC LANDMARK: Omdurman Radio & TV Broadcast Tower (برج الإذاعة والتلفزيون — أم درمان) at (-334, 0, -48)!
    const tvTower = new THREE.Group();
    tvTower.position.set(-334, 0, -48);
    const tvStudio = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 18), this.mats.marble); tvStudio.position.y = 4.5;
    const tvRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.35 });
    for (let seg = 0; seg < 6; seg++) {
      const rBot = 3.8 - seg * 0.5;
      const rTop = 3.3 - seg * 0.5;
      const sMesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 9, 8), seg % 2 === 0 ? tvRedMat : this.mats.marble);
      sMesh.position.y = 13.5 + seg * 9;
      tvTower.add(sMesh);
    }
    const tvDish = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.35, 6, 18), this.mats.steel);
    tvDish.rotation.x = Math.PI / 2; tvDish.position.y = 52;
    const tvSignTex = makeArabicSignTexture('هيئة الإذاعة والتلفزيون • أم درمان', 'حي المهندسين — هنا أم درمان', { bg: '#7f1d1d', border: '#fde047', w: 512, h: 130 });
    const tvSign = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.2), new THREE.MeshBasicMaterial({ map: tvSignTex }));
    tvSign.position.set(0, 7.2, 9.2);
    tvTower.add(tvStudio, tvDish, tvSign);
    addSpriteGlow(tvTower, this.tex.glowRed, 18, 0, 65, 0);
    this.scene.add(tvTower);
    this.physics.addBox(-334, -48, 24.5, 18.5);

    // 7. BATCHED INSTANCED BUILDINGS ACROSS ALL 7 NEW DISTRICTS (2 Draw Calls!)
    const glassBuildings = [
      // Share'a Al-Sitteen iconic modern glass towers (East & West flanks)
      [204, 168, 16, 22, 16], [204, 250, 16, 26, 18], [204, 336, 16, 20, 16],
      [158, 274, 14, 18, 16], [158, 338, 14, 21, 16],
      // Kafouri modern villas & commercial buildings
      [304, -242, 18, 14, 16], [386, -242, 18, 15, 16], [304, -372, 18, 14, 16], [386, -372, 18, 16, 16],
      // Burri towers
      [52, 114, 16, 15, 14]
    ];
    const glassInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.mats.glass, glassBuildings.length);
    glassBuildings.forEach(([bx, bz, bw, bh, bd], i) => {
      dummy.position.set(bx, bh * 0.5, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(bw, bh, bd);
      dummy.updateMatrix();
      glassInst.setMatrixAt(i, dummy.matrix);
      this.physics.addBox(bx, bz, bw, bd);
    });
    glassInst.instanceMatrix.needsUpdate = true;
    this.scene.add(glassInst);

    const brickBuildings = [
      // Al-Mamoura & Arkaweet residential blocks
      [232, 260, 16, 12, 16], [232, 344, 18, 13, 16], [286, 346, 18, 12, 16], [332, 336, 16, 14, 16],
      [346, 262, 16, 11, 16],
      // Safia residential blocks
      [404, -278, 16, 13, 16], [404, -334, 16, 12, 16], [286, -342, 16, 11, 14],
      // Al-Mohandeseen villas & blocks
      [-236, -84, 14, 11, 14], [-236, -6, 14, 12, 14], [-294, -92, 16, 10, 14],
      [-294, 10, 16, 11, 14], [-368, -94, 18, 12, 16], [-368, 4, 18, 11, 16]
    ];
    const brickInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.mats.brick, brickBuildings.length);
    brickBuildings.forEach(([bx, bz, bw, bh, bd], i) => {
      dummy.position.set(bx, bh * 0.5, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(bw, bh, bd);
      dummy.updateMatrix();
      brickInst.setMatrixAt(i, dummy.matrix);
      this.physics.addBox(bx, bz, bw, bd);
    });
    brickInst.instanceMatrix.needsUpdate = true;
    this.scene.add(brickInst);

    // 8. INSTANCED NEEM TREES & CONTACT SHADOWS ACROSS ALL 7 NEW DISTRICTS (3 Draw Calls!)
    const newTrees = [
      [38, 121], [64, 116], [104, 121], [146, 121],
      [162, 184], [162, 224], [196, 274], [196, 318], [196, 358],
      [234, 282], [262, 282], [308, 282], [254, 318], [306, 318],
      [310, 164], [338, 206],
      [320, -284], [368, -284], [320, -332], [368, -332], [292, -274], [392, -274],
      [-242, -58], [-274, -58], [-242, -26], [-274, -26], [-308, -18], [-356, -48]
    ];
    const tn = newTrees.length;
    const tTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.36, 3.8, 6), this.mats.neemTrunk, tn);
    const tLeaf  = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.6, 1), this.mats.neemLeaf, tn);
    const tShad  = new THREE.InstancedMesh(new THREE.PlaneGeometry(6.8, 6.8), this.mats.shadow, tn);
    newTrees.forEach(([tx, tz], i) => {
      dummy.position.set(tx, 1.9, tz); dummy.rotation.set(0, i, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      tTrunk.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tx, 4.6, tz); dummy.scale.set(1.2, 0.8, 1.2); dummy.updateMatrix();
      tLeaf.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tx, 0.04, tz); dummy.rotation.set(-Math.PI / 2, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      tShad.setMatrixAt(i, dummy.matrix);
    });
    tTrunk.instanceMatrix.needsUpdate = true;
    tLeaf.instanceMatrix.needsUpdate = true;
    tShad.instanceMatrix.needsUpdate = true;
    this.scene.add(tTrunk, tLeaf, tShad);
  }

  _buildRoundabout(x, z, r) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.25, 0.4, 18), this.mats.marble); base.position.y = 0.2;
    const top  = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.35, r - 0.35, 0.46, 18), this.mats.grass); top.position.y = 0.24;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 3.2, 8), this.mats.marble); spire.position.y = 1.8;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 10), this.mats.gold); orb.position.y = 3.7;
    g.add(base, top, spire, orb);
    addSpriteGlow(g, this.tex.glowGold, 7.0, 0, 3.9, 0);
    this.scene.add(g);
    this.physics.addBox(x, z, r * 1.5, r * 1.5);
  }

  _buildGantry(x, z, rotY, w, bg, title, sub) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;
    const half = w * 0.5;
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 7.6, 8), this.mats.steel); pL.position.set(-half, 3.8, 0);
    const pR = pL.clone(); pR.position.x = half;
    const truss = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.45, 0.45), this.mats.steel); truss.position.y = 7.3;
    const sTex = makeArabicSignTexture(title, sub, { bg, border: '#e2e8f0', fg: '#ffffff', subCol: '#fde047', w: 640, h: 150 });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.72, 2.3), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide }));
    board.position.set(0, 6.2, 0.28);
    grp.add(pL, pR, truss, board);
    this.scene.add(grp);
    this.detailGroups.push({ cx: x, cz: z, group: grp, radius: 260 });
  }

  // ==================== PART 2: 5 WALK-IN OPEN INTERIORS (NO LOADING SCREEN!) ====================
  // doorSide: 'N' (-Z) | 'S' (+Z) | 'E' (+X) | 'W' (-X)
  _buildWalkInRoom({ id, name, cx, cz, w, d, h = 4.6, doorSide = 'W', wallMat, floorMat, signTitle, signSub, signBg, accentHex, actionLabel, kind, populateFn }) {
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    const t = 0.45;
    const doorW = 4.4;

    // Floor & Illuminated Ceiling
    const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), floorMat);
    floor.position.y = 0.05;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.38, d + 0.6), this.mats.marble);
    roof.position.y = h;
    const ceilLight = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.45, d * 0.45), this.mats.warmLight);
    ceilLight.rotation.x = Math.PI / 2;
    ceilLight.position.y = h - 0.22;
    grp.add(floor, roof, ceilLight);

    // Helper: add wall mesh + exact world collider
    const addWallSeg = (lx, lz, sw, sd) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sw, h, sd), wallMat);
      m.position.set(lx, h * 0.5, lz);
      grp.add(m);
      this.physics.addBox(cx + lx, cz + lz, sw, sd);
    };

    const addSide = (side) => {
      const isHoriz = (side === 'N' || side === 'S');
      const len = isHoriz ? w : d;
      const offset = (isHoriz ? d : w) * 0.5 - t * 0.5;
      const sign = (side === 'S' || side === 'E') ? 1 : -1;

      if (side !== doorSide) {
        if (isHoriz) addWallSeg(0, sign * offset, len, t);
        else addWallSeg(sign * offset, 0, t, len);
      } else {
        // Split wall around a generous 4.4m walk-in open doorway!
        const segLen = Math.max(0.8, (len - doorW) * 0.5);
        const segOff = (doorW + segLen) * 0.5;
        if (isHoriz) {
          addWallSeg(-segOff, sign * offset, segLen, t);
          addWallSeg(segOff, sign * offset, segLen, t);
          // Lintel beam above doorway
          const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.4, 1.1, t + 0.1), wallMat);
          lintel.position.set(0, h - 0.55, sign * offset);
          grp.add(lintel);
        } else {
          addWallSeg(sign * offset, -segOff, t, segLen);
          addWallSeg(sign * offset, segOff, t, segLen);
          const lintel = new THREE.Mesh(new THREE.BoxGeometry(t + 0.1, 1.1, doorW + 0.4), wallMat);
          lintel.position.set(sign * offset, h - 0.55, 0);
          grp.add(lintel);
        }

        // Exterior Glowing Arabic Signboard above entrance!
        const sTex = makeArabicSignTexture(signTitle, signSub, { bg: signBg, border: '#fde68a', w: 512, h: 140 });
        const sMesh = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(len - 0.8, 7.2), 1.75), new THREE.MeshBasicMaterial({ map: sTex }));
        if (side === 'N') { sMesh.position.set(0, h + 0.95, -d * 0.5 - 0.12); sMesh.rotation.y = Math.PI; }
        else if (side === 'S') { sMesh.position.set(0, h + 0.95, d * 0.5 + 0.12); }
        else if (side === 'E') { sMesh.position.set(w * 0.5 + 0.12, h + 0.95, 0); sMesh.rotation.y = Math.PI / 2; }
        else { sMesh.position.set(-w * 0.5 - 0.12, h + 0.95, 0); sMesh.rotation.y = -Math.PI / 2; }
        grp.add(sMesh);
      }
    };

    addSide('N'); addSide('S'); addSide('E'); addSide('W');

    // Interior Glowing Service Point Ring right in the center-back of the room
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.25, 22),
      new THREE.MeshBasicMaterial({ color: accentHex, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(0, 0.14, 0);
    grp.add(ringMesh);
    addSpriteGlow(grp, this.tex.glowGold, 3.6, 0, 2.2, 0);

    // Populate room-specific 3D interior furniture & props!
    if (populateFn) populateFn(grp, w, d);

    this.scene.add(grp);
    this.interiors.push({
      id,
      name,
      kind,
      cx,
      cz,
      radius: 3.4,
      actionPos: new THREE.Vector3(cx, 1.0, cz),
      label: actionLabel,
      ringMesh
    });
  }

  _buildFiveWalkInInteriors() {
    // 1. WALK-IN SUPERMARKET (سوبرماركت البركة — حي النصر م26) at (243, -12), door facing West (-X)
    this._buildWalkInRoom({
      id: 'int_supermarket',
      name: 'سوبرماركت البركة — حي النصر',
      cx: 243, cz: -12, w: 10, d: 10, doorSide: 'W',
      wallMat: this.mats.plaster, floorMat: this.mats.tileFloor,
      signTitle: 'سوبرماركت البركة — حي النصر', signSub: 'مفتوح للدخول • تموين وإسعاف ودرع',
      signBg: '#14532d', accentHex: 0x4ade80,
      actionLabel: 'شراء مؤن السوبرماركت (صحة كاملة + 2 إسعاف + درع 50) — 110 CP',
      kind: 'supermarket',
      populateFn: (g) => {
        // Grocery shelves along North & South walls + Checkout Counter on East wall
        const shelfMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
        const prodMats = [0xdc2626, 0x2563eb, 0xeab308, 0x16a34a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
        [-3.8, 3.8].forEach((sz, si) => {
          const rack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.2, 0.8), shelfMat);
          rack.position.set(0.4, 1.15, sz);
          g.add(rack);
          for (let k = -2.4; k <= 2.6; k += 1.2) {
            const item = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.55), prodMats[(Math.abs(Math.round(k)) + si) % prodMats.length]);
            item.position.set(k, 1.6, sz);
            g.add(item);
          }
        });
        const counter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 4.2), this.mats.wood);
        counter.position.set(3.4, 0.6, 0);
        const cooler = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 2.2), this.mats.glass);
        cooler.position.set(3.6, 1.25, -3.2);
        g.add(counter, cooler);
      }
    });

    // 2. WALK-IN PHARMACY & CLINIC (صيدلية وعيادة الفيحاء) at (141, 25), door facing North (-Z)
    this._buildWalkInRoom({
      id: 'int_pharmacy',
      name: 'صيدلية وعيادة الفيحاء',
      cx: 141, cz: 25, w: 10, d: 10, doorSide: 'N',
      wallMat: this.mats.marble, floorMat: this.mats.clinicFlr,
      signTitle: 'صيدلية وعيادة الفيحاء الطبية', signSub: 'دخول مفتوح • علاج فوري وإسعافات',
      signBg: '#065f46', accentHex: 0x22c55e,
      actionLabel: 'علاج طبي شامل (صحة 100% + 3 حقائب إسعاف) — 100 CP',
      kind: 'pharmacy',
      populateFn: (g) => {
        const desk = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.1, 1.1), this.mats.marble);
        desk.position.set(0, 0.6, 3.2);
        const cross1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 0.12), this.mats.green); cross1.position.set(0, 2.8, 4.5);
        const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.4, 0.12), this.mats.green); cross2.position.set(0, 2.8, 4.5);
        const medCab = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.5, 5.2), this.mats.glass); medCab.position.set(4.1, 1.3, 0.5);
        const examBed = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.72, 2.4), this.mats.marble); examBed.position.set(-3.4, 0.42, 1.2);
        g.add(desk, cross1, cross2, medCab, examBed);
      }
    });

    // 3. WALK-IN AUTO WORKSHOP & GARAGE (ورشة وبنشر شارع الستين) at (198, 206), door facing West (-X)
    this._buildWalkInRoom({
      id: 'int_workshop',
      name: 'ورشة وبنشر شارع الستين',
      cx: 202, cz: 206, w: 14, d: 14, doorSide: 'W',
      wallMat: this.mats.brick, floorMat: this.mats.asphalt,
      signTitle: 'ورشة وتصفيح شارع الستين', signSub: 'دخول مفتوح • تعديل التيربو والدرع',
      signBg: '#7c2d12', accentHex: 0xf59e0b,
      actionLabel: 'فتح ورشة تعديل السيارات وإصلاح شامل',
      kind: 'workshop',
      populateFn: (g) => {
        // Two Red Hydraulic Lift Posts + Tool Bench + Stacked Spare Tires!
        const liftMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.55 });
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 0.45), liftMat); p1.position.set(1.5, 1.9, -2.8);
        const p2 = p1.clone(); p2.position.z = 2.8;
        const bench = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.05, 6.2), this.mats.dark); bench.position.set(5.4, 0.58, 0);
        g.add(p1, p2, bench);
        for (let k = 0; k < 4; k++) {
          const tire = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.16, 6, 12), this.mats.dark);
          tire.rotation.x = Math.PI / 2;
          tire.position.set(4.8, 0.25 + k * 0.34, 4.8);
          g.add(tire);
        }
      }
    });

    // 4. WALK-IN UNIVERSITY RESEARCH LAB (مختبر كلية العلوم — جامعة الخرطوم) at (34, 82), door facing North (-Z)
    this._buildWalkInRoom({
      id: 'int_lab',
      name: 'مختبر أبحاث جامعة الخرطوم',
      cx: 34, cz: 82, w: 12, d: 10, doorSide: 'N',
      wallMat: this.mats.marble, floorMat: this.mats.clinicFlr,
      signTitle: 'مختبر الفيزياء والصدع — جامعة الخرطوم', signSub: 'دخول مفتوح • شحن شق الزمن والذخيرة',
      signBg: '#1e3a8a', accentHex: 0x38bdf8,
      actionLabel: 'شحن شق الزمن 100% + تعبئة ذخيرة كاملة — 100 CP',
      kind: 'lab',
      populateFn: (g) => {
        const consoleDesk = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.05, 1.3), this.mats.dark); consoleDesk.position.set(0, 0.58, 3.2);
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.6), this.mats.cyan); screen.position.set(0, 2.3, 4.55); screen.rotation.y = Math.PI;
        // Glowing Kushite Energy Specimen Tubes
        [-4.2, 4.2].forEach((lx) => {
          const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.8, 12), this.mats.glass);
          tube.position.set(lx, 1.45, 2.2);
          const core = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.2, 8), this.mats.cyan);
          core.position.set(lx, 1.45, 2.2);
          g.add(tube, core);
        });
        g.add(consoleDesk, screen);
      }
    });

    // 5. WALK-IN SUDANESE CAFE (كافيه ومقهى النيل — حي بري) at (82, 134), door facing North (-Z)
    this._buildWalkInRoom({
      id: 'int_cafe',
      name: 'كافيه ومقهى النيل — حي بري',
      cx: 82, cz: 152, w: 12, d: 12, doorSide: 'N',
      wallMat: this.mats.plaster, floorMat: this.mats.tileFloor,
      signTitle: 'كافيه ومقهى النيل — حي بري', signSub: 'دخول مفتوح • قهوة جبنة وشاي مقنّن',
      signBg: '#78350f', accentHex: 0xfbbf24,
      actionLabel: 'استراحة جبنة وشاي (صحة ودرع كامل + شحن زمن) — 90 CP',
      kind: 'cafe',
      populateFn: (g) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.15, 1.2), this.mats.wood); bar.position.set(0, 0.62, 4.2);
        // Wall-mounted Football TV Screen inside the Sudanese Cafe!
        const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 0.14), this.mats.dark); tvFrame.position.set(0, 2.85, 5.55);
        const tvPitch = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.5), this.mats.green); tvPitch.position.set(0, 2.85, 5.46); tvPitch.rotation.y = Math.PI;
        // Cozy tables on East & West sides
        [-3.8, 3.8].forEach((tx) => {
          const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.72, 10), this.mats.wood);
          tbl.position.set(tx, 0.42, 0.8);
          g.add(tbl);
        });
        g.add(bar, tvFrame, tvPitch);
      }
    });
  }

  findNearbyAction(pos) {
    for (let i = 0; i < this.interiors.length; i++) {
      const it = this.interiors[i];
      const d = Math.hypot(pos.x - it.actionPos.x, pos.z - it.actionPos.z);
      if (d < it.radius) return it;
    }
    return null;
  }

  update(elapsed, focusPos) {
    for (let i = 0; i < this.interiors.length; i++) {
      const it = this.interiors[i];
      if (it.ringMesh) it.ringMesh.rotation.z = elapsed * 1.4;
    }
    if (elapsed - this._lastTick < 0.25) return;
    this._lastTick = elapsed;
    const scale = this.isMobile ? 1.25 : 1.5;
    for (let i = 0; i < this.detailGroups.length; i++) {
      const dg = this.detailGroups[i];
      const maxR = dg.radius * scale;
      const dx = focusPos.x - dg.cx;
      const dz = focusPos.z - dg.cz;
      dg.group.visible = (dx * dx + dz * dz) <= (maxR * maxR);
    }
  }
}
