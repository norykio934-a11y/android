import * as THREE from 'three';
import { makeArabicSignTexture, createContactShadowTexture } from './khartoumRealism.js';

// ==================== V27 COMPLETE GREATER KHARTOUM GTA-SCALE EXPANSION ====================
// 100% Local, Instant 0ms Load, Zero External API Glitches, Optimal Video-Game Density!
// Adds 8 Beloved Khartoum Districts + 3 Driveable Bridges + Al-Merrikh Stadium (القلعة الحمراء)
// + 2 New Walk-In Open Interiors (Amarat Cafe & Kalakla Market) — Zero Road/Building Overlaps!

function addGlow(parent, tex, scale, x, y, z) {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sp.scale.set(scale, scale, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
  return sp;
}

export class KhartoumCompleteExpansion {
  constructor(scene, physics, textures, isMobile = false) {
    this.scene = scene;
    this.physics = physics;
    this.tex = textures;
    this.isMobile = isMobile;

    this.gates = { inqaz: null, halfaya: null, bluenile: null };
    this.interiors = [];
    this.detailGroups = [];
    this._lastTick = 0;

    this.mats = {
      asphalt:    new THREE.MeshStandardMaterial({ map: textures.asphaltAlbedo, roughness: 0.8, metalness: 0.14 }),
      desert:     new THREE.MeshStandardMaterial({ map: textures.sandGround, color: 0xd9b584, roughness: 0.92, metalness: 0.03 }),
      grass:      new THREE.MeshStandardMaterial({ color: 0x1e582e, roughness: 0.92 }),
      marble:     new THREE.MeshStandardMaterial({ color: 0xeee9df, roughness: 0.52, metalness: 0.08 }),
      plaster:    new THREE.MeshStandardMaterial({ map: textures.housePlaster, roughness: 0.78 }),
      brick:      new THREE.MeshStandardMaterial({ color: 0x914533, roughness: 0.85 }),
      clay:       new THREE.MeshStandardMaterial({ map: textures.omdurmanClay, roughness: 0.9 }),
      glass:      new THREE.MeshStandardMaterial({ color: 0x164a72, emissive: 0x0a253d, emissiveIntensity: 0.52, roughness: 0.12, metalness: 0.92 }),
      steel:      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.78 }),
      silver:     new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.85 }),
      dark:       new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.72, metalness: 0.3 }),
      wood:       new THREE.MeshStandardMaterial({ map: textures.gunWood, roughness: 0.65 }),
      tile:       new THREE.MeshStandardMaterial({ map: textures.courtyardTile, roughness: 0.62 }),
      merrikhRed: new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 }),
      mosqueGrn:  new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.45 }),
      neemTrunk:  new THREE.MeshStandardMaterial({ color: 0x453121, roughness: 0.95 }),
      neemLeaf:   new THREE.MeshStandardMaterial({ color: 0x1a5028, roughness: 0.84 }),
      gold:       new THREE.MeshBasicMaterial({ color: 0xffc857 }),
      lineWhite:  new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
      warmLight:  new THREE.MeshBasicMaterial({ color: 0xfff3cc }),
      gateRed:    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.36, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      shadow:     new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.62, depthWrite: false })
    };

    this._buildDistrictsAndBridges();
    this._buildAlMerrikhStadium();
    this._buildTwoExtraWalkInInteriors();
    this._buildInstancedBuildingsTreesAndDashes();
  }

  setGatesUnlocked(mugranOpen, omdOpen) {
    if (this.gates.bluenile) this.gates.bluenile.visible = !mugranOpen;
    if (this.gates.inqaz) this.gates.inqaz.visible = !omdOpen;
    if (this.gates.halfaya) this.gates.halfaya.visible = !omdOpen;
  }

  _buildRoundabout(x, z, r) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.25, 0.4, 18), this.mats.marble); base.position.y = 0.2;
    const top  = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.35, r - 0.35, 0.46, 18), this.mats.grass); top.position.y = 0.24;
    const ped  = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 3.2, 8), this.mats.marble); ped.position.y = 1.8;
    const orb  = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 10), this.mats.gold); orb.position.y = 3.7;
    g.add(base, top, ped, orb);
    addGlow(g, this.tex.glowGold, 7.5, 0, 3.9, 0);
    this.scene.add(g);
    this.physics.addBox(x, z, r * 1.45, r * 1.45);
  }

  _buildGantry(x, z, rotY, w, bg, title, sub) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;
    const half = w * 0.5;
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 7.6, 6), this.mats.silver); pL.position.set(-half, 3.8, 0);
    const pR = pL.clone(); pR.position.x = half;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.45, 0.45), this.mats.silver); bar.position.y = 7.3;
    const sTex = makeArabicSignTexture(title, sub, { bg, border: '#fde047', w: 640, h: 150 });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.72, 2.3), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide }));
    board.position.set(0, 6.2, 0.28);
    grp.add(pL, pR, bar, board);
    this.scene.add(grp);
    this.detailGroups.push({ cx: x, cz: z, group: grp, radius: 260 });
  }

  // ==================== 1. 8 NEW DISTRICTS + 3 NEW DRIVEABLE BRIDGES ====================
  _buildDistrictsAndBridges() {
    // A) AMARAT (SHARE'A 15) & AL-SAHAFA (x: -176..-66, z: 248..386)
    const amaratFloor = new THREE.Mesh(new THREE.BoxGeometry(112, 1.4, 140), this.mats.asphalt);
    amaratFloor.position.set(-121, -0.73, 317);
    amaratFloor.receiveShadow = true;
    this.scene.add(amaratFloor);
    this._buildRoundabout(-120, 318, 3.4);
    this._buildGantry(-120, 268, 0, 16, '#0c3b6e', 'العمارات شارع 15 • الصحافة ↓', 'عبيد ختم وكبري الإنقاذ ←  |  الساحة الخضراء →');

    // B) AL-KALAKLA & SOUTH KHARTOUM (x: -130..112, z: 326..480)
    const kalaklaFloor = new THREE.Mesh(new THREE.BoxGeometry(244, 1.4, 156), this.mats.desert);
    kalaklaFloor.position.set(-9, -0.74, 403);
    kalaklaFloor.receiveShadow = true;
    this.scene.add(kalaklaFloor);
    // Clean Paved Kalakla Main Boulevards (N-S x=0 & E-W z=406)
    const kalRdNS = new THREE.Mesh(new THREE.BoxGeometry(18, 0.12, 150), this.mats.asphalt); kalRdNS.position.set(0, -0.02, 402);
    const kalRdEW = new THREE.Mesh(new THREE.BoxGeometry(236, 0.12, 18), this.mats.asphalt); kalRdEW.position.set(-9, -0.02, 406);
    this.scene.add(kalRdNS, kalRdEW);
    this._buildRoundabout(0, 406, 4.0);
    this._buildGantry(0, 344, 0, 17, '#0b4a2b', 'الكلاكلة اللفة • جنوب الخرطوم ↓', 'الساحة الخضراء وشارع أفريقيا ↑');

    // C) AL-INQAZ / FITAIHAB BRIDGE (x: -242..-124, z: 238..256) across the White Nile!
    const inqazDeck = new THREE.Mesh(new THREE.BoxGeometry(122, 1.4, 18), this.mats.asphalt);
    inqazDeck.position.set(-183, -0.70, 247);
    this.scene.add(inqazDeck);
    [-162, -183, -204].forEach((px) => {
      const pL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 16, 1.4), this.mats.silver); pL.position.set(px, 8, 238.5);
      const pR = pL.clone(); pR.position.z = 255.5;
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 18), this.mats.gold); top.position.set(px, 15.6, 247);
      this.scene.add(pL, pR, top);
    });
    const inqGate = new THREE.Group(); inqGate.position.set(-130, 0, 247);
    const inqBar = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 4.2), this.mats.gateRed);
    inqBar.rotation.y = Math.PI / 2; inqBar.position.y = 2.1;
    inqGate.add(inqBar); this.scene.add(inqGate);
    this.gates.inqaz = inqGate;
    this._buildGantry(-136, 247, Math.PI / 2, 16, '#0c3b6e', 'كبري الإنقاذ (الفتيحاب) ← أم درمان', 'شارع عبيد ختم والرياض →');

    // D) AL-FITAIHAB & ABU SAAD (SOUTH OMDURMAN) (x: -392..-222, z: 24..276)
    const fitFloor = new THREE.Mesh(new THREE.BoxGeometry(172, 1.4, 254), this.mats.desert);
    fitFloor.position.set(-307, -0.74, 150);
    fitFloor.receiveShadow = true;
    this.scene.add(fitFloor);
    const fitAveNS = new THREE.Mesh(new THREE.BoxGeometry(18, 0.12, 244), this.mats.asphalt); fitAveNS.position.set(-254, -0.02, 148);
    const fitAveEW = new THREE.Mesh(new THREE.BoxGeometry(156, 0.12, 18), this.mats.asphalt); fitAveEW.position.set(-306, -0.02, 247);
    this.scene.add(fitAveNS, fitAveEW);
    this._buildRoundabout(-254, 148, 3.4);

    // Fitaihab Grand Mosque Landmark (-316, 0, 148)
    const fMosq = new THREE.Group(); fMosq.position.set(-316, 0, 148);
    const fmH = new THREE.Mesh(new THREE.BoxGeometry(18, 8, 16), this.mats.marble); fmH.position.y = 4;
    const fmD = new THREE.Mesh(new THREE.SphereGeometry(5.0, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), this.mats.mosqueGrn); fmD.position.y = 8;
    const fmM = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.1, 22, 8), this.mats.marble); fmM.position.set(8.2, 11, 7.2);
    fMosq.add(fmH, fmD, fmM);
    addGlow(fMosq, this.tex.glowGreen, 10, 8.2, 22.8, 7.2);
    this.scene.add(fMosq);
    this.physics.addBox(-316, 148, 18.6, 16.6);

    // E) OMBADA & AL-MERRIKH DISTRICT (WEST OMDURMAN) (x: -520..-384, z: -380..-176)
    const ombFloor = new THREE.Mesh(new THREE.BoxGeometry(138, 1.4, 206), this.mats.desert);
    ombFloor.position.set(-452, -0.74, -278);
    ombFloor.receiveShadow = true;
    this.scene.add(ombFloor);
    const ombRdEW = new THREE.Mesh(new THREE.BoxGeometry(134, 0.12, 18), this.mats.asphalt); ombRdEW.position.set(-448, -0.02, -236);
    this.scene.add(ombRdEW);
    this._buildGantry(-394, -236, Math.PI / 2, 16, '#7f1d1d', 'أمبدة • إستاد المريخ (القلعة الحمراء) ←', 'إستاد الهلال والثورة →');

    // F) HALFAYA AL-MULUK (NORTH BAHRI) + HALFAYA BRIDGE + KARARI (NORTH OMDURMAN)
    const halBahri = new THREE.Mesh(new THREE.BoxGeometry(164, 1.4, 128), this.mats.asphalt);
    halBahri.position.set(209, -0.73, -447);
    this.scene.add(halBahri);
    this._buildRoundabout(202, -465, 3.6);

    const halDeck = new THREE.Mesh(new THREE.BoxGeometry(386, 1.4, 18), this.mats.asphalt);
    halDeck.position.set(-51, -0.70, -465);
    this.scene.add(halDeck);
    [-170, -85, 0, 85].forEach((px) => {
      const pL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 20, 1.6), this.mats.silver); pL.position.set(px, 10, -473.5);
      const pR = pL.clone(); pR.position.z = -456.5;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 18.6), this.mats.gold); bar.position.set(px, 19.6, -465);
      this.scene.add(pL, pR, bar);
    });
    const halGate = new THREE.Group(); halGate.position.set(126, 0, -465);
    const halBar = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 4.2), this.mats.gateRed);
    halBar.rotation.y = Math.PI / 2; halBar.position.y = 2.1;
    halGate.add(halBar); this.scene.add(halGate);
    this.gates.halfaya = halGate;
    this._buildGantry(114, -465, Math.PI / 2, 16, '#0b4a2b', 'كبري الحلفايا الكبير ← كرري وأم درمان', 'حلفاية الملوك وبحري →');

    const karFloor = new THREE.Mesh(new THREE.BoxGeometry(176, 1.4, 128), this.mats.desert);
    karFloor.position.set(-309, -0.74, -447);
    this.scene.add(karFloor);
    const karRd = new THREE.Mesh(new THREE.BoxGeometry(18, 0.12, 122), this.mats.asphalt); karRd.position.set(-254, -0.02, -446);
    this.scene.add(karRd);
    this._buildRoundabout(-254, -465, 3.6);

    // G) BLUE NILE HISTORIC IRON BRIDGE (x: 8..140, z: -269..-253) linking Al-Mugran <-> Bahri!
    const bnDeck = new THREE.Mesh(new THREE.BoxGeometry(134, 1.4, 16), this.mats.asphalt);
    bnDeck.position.set(74, -0.70, -261);
    this.scene.add(bnDeck);
    for (let tx = 26; tx <= 122; tx += 16) {
      const tL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 7.2, 0.7), this.mats.steel); tL.position.set(tx, 3.6, -268.6);
      const tR = tL.clone(); tR.position.z = -253.4;
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 15.8), this.mats.steel); top.position.set(tx, 7.2, -261);
      this.scene.add(tL, tR, top);
    }
    const bnGate = new THREE.Group(); bnGate.position.set(126, 0, -261);
    const bnBar = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 4.2), this.mats.gateRed);
    bnBar.rotation.y = Math.PI / 2; bnBar.position.y = 2.1;
    bnGate.add(bnBar); this.scene.add(bnGate);
    this.gates.bluenile = bnGate;
  }

  // ==================== 2. AL-MERRIKH STADIUM (القلعة الحمراء) IN OMBADA (-452, 0, -310) ====================
  _buildAlMerrikhStadium() {
    const g = new THREE.Group();
    g.position.set(-452, 0, -310);

    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(58, 78), this.mats.grass);
    pitch.rotation.x = -Math.PI / 2; pitch.position.y = 0.04;
    const midL = new THREE.Mesh(new THREE.PlaneGeometry(54, 0.5), this.mats.lineWhite);
    midL.rotation.x = -Math.PI / 2; midL.position.y = 0.06;
    const midC = new THREE.Mesh(new THREE.RingGeometry(7.2, 7.75, 24), this.mats.lineWhite);
    midC.rotation.x = -Math.PI / 2; midC.position.y = 0.06;
    g.add(pitch, midL, midC);

    // 3D Football Goals
    [-34, 34].forEach((gz) => {
      const gL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.0, 6), this.mats.lineWhite); gL.position.set(-4.5, 1.5, gz);
      const gR = gL.clone(); gR.position.x = 4.5;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9.2, 6), this.mats.lineWhite); bar.rotation.z = Math.PI / 2; bar.position.set(0, 3.0, gz);
      g.add(gL, gR, bar);
    });

    // Red Castle Tiered Stands (with wide open South gate at z=+42 for driving in!)
    [[-34, 0, 7, 12, 78], [34, 0, 7, 12, 78], [0, -42.5, 60, 12, 7]].forEach(([sx, sz, sw, sh, sd]) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), this.mats.marble); wall.position.set(sx, sh * 0.5, sz);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(sw > sd ? sw - 2 : 3.2, sh * 0.55, sd > sw ? sd - 2 : 3.2), this.mats.merrikhRed);
      seat.position.set(sx === -34 ? sx + 2.4 : (sx === 34 ? sx - 2.4 : sx), sh * 0.38, sz === -42 ? sz + 2.4 : sz);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(sw > sd ? sw + 2 : 11, 0.65, sd > sw ? sd + 2 : 11), this.mats.merrikhRed);
      roof.position.set(sx === -34 ? sx + 3.2 : (sx === 34 ? sx - 3.2 : sx), sh + 1.0, sz === -42 ? sz + 3.2 : sz);
      g.add(wall, seat, roof);
      this.physics.addBox(-452 + sx, -310 + sz, sw, sd);
    });

    [[-36, -40], [36, -40], [-36, 40], [36, 40]].forEach(([fx, fz]) => {
      const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.75, 28, 6), this.mats.steel); ft.position.set(fx, 14, fz);
      g.add(ft);
      addGlow(g, this.tex.glowGold, 16, fx, 28.5, fz);
    });

    const sTex = makeArabicSignTexture('إستاد المريخ • القلعة الحمراء', 'أم درمان — أمبدة', { bg: '#7f1d1d', border: '#facc15', w: 512, h: 130 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.8), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide }));
    sign.position.set(0, 14.8, -45.8);
    g.add(sign);

    this.scene.add(g);
  }

  // ==================== 3. TWO NEW WALK-IN OPEN INTERIORS (AMARAT CAFE & KALAKLA MARKET) ====================
  _buildWalkIn(cfg) {
    const { id, name, kind, cx, cz, w, d, doorSide, wallMat, floorMat, signTitle, signSub, signBg, accentHex, label } = cfg;
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    const h = 4.6; const t = 0.45; const doorW = 4.4;

    const fl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), floorMat); fl.position.y = 0.05;
    const rf = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.38, d + 0.6), this.mats.marble); rf.position.y = h;
    const cl = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.45, d * 0.45), this.mats.warmLight); cl.rotation.x = Math.PI / 2; cl.position.y = h - 0.22;
    grp.add(fl, rf, cl);

    const addSeg = (lx, lz, sw, sd) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sw, h, sd), wallMat);
      m.position.set(lx, h * 0.5, lz);
      grp.add(m);
      this.physics.addBox(cx + lx, cz + lz, sw, sd);
    };
    for (const side of ['N', 'S', 'E', 'W']) {
      const horiz = (side === 'N' || side === 'S');
      const len = horiz ? w : d;
      const off = (horiz ? d : w) * 0.5 - t * 0.5;
      const sgn = (side === 'S' || side === 'E') ? 1 : -1;
      if (side !== doorSide) {
        if (horiz) addSeg(0, sgn * off, len, t);
        else addSeg(sgn * off, 0, t, len);
      } else {
        const sl = Math.max(0.8, (len - doorW) * 0.5);
        const so = (doorW + sl) * 0.5;
        if (horiz) { addSeg(-so, sgn * off, sl, t); addSeg(so, sgn * off, sl, t); }
        else { addSeg(sgn * off, -so, t, sl); addSeg(sgn * off, so, t, sl); }
        const sTex = makeArabicSignTexture(signTitle, signSub, { bg: signBg, border: '#fde68a', w: 512, h: 140 });
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(len - 0.8, 7.2), 1.75), new THREE.MeshBasicMaterial({ map: sTex }));
        if (side === 'N') { sm.position.set(0, h + 0.95, -d * 0.5 - 0.12); sm.rotation.y = Math.PI; }
        else if (side === 'S') { sm.position.set(0, h + 0.95, d * 0.5 + 0.12); }
        else if (side === 'E') { sm.position.set(w * 0.5 + 0.12, h + 0.95, 0); sm.rotation.y = Math.PI / 2; }
        else { sm.position.set(-w * 0.5 - 0.12, h + 0.95, 0); sm.rotation.y = -Math.PI / 2; }
        grp.add(sm);
      }
    }

    const counter = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.1, 1.1), this.mats.wood);
    counter.position.set(0, 0.6, doorSide === 'N' ? 3.2 : -3.2);
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.25, 20),
      new THREE.MeshBasicMaterial({ color: accentHex, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ringMesh.rotation.x = -Math.PI / 2; ringMesh.position.set(0, 0.14, 0);
    grp.add(counter, ringMesh);
    addGlow(grp, this.tex.glowGold, 3.6, 0, 2.2, 0);

    this.scene.add(grp);
    this.interiors.push({ id, name, kind, cx, cz, radius: 3.4, actionPos: new THREE.Vector3(cx, 1.0, cz), label, ringMesh });
  }

  _buildTwoExtraWalkInInteriors() {
    // 6. Amarat Street 15 Lounge & Cafe (-96, 304) facing West onto Amarat Ave (x=-120)
    this._buildWalkIn({
      id: 'int_amarat_cafe', name: 'كافيه العمارات شارع 15', kind: 'cafe',
      cx: -96, cz: 304, w: 12, d: 12, doorSide: 'W',
      wallMat: this.mats.marble, floorMat: this.mats.tile,
      signTitle: 'كافيه واستراحة العمارات — ش15', signSub: 'دخول مفتوح • جبنة وشاي ودرع كامل',
      signBg: '#1e3a8a', accentHex: 0x38bdf8,
      label: 'استراحة العمارات (صحة ودرع كامل + شحن زمن) — 90 CP'
    });
    // 7. Kalakla Supermarket (26, 384) facing South onto Kalakla Blvd (z=406)
    this._buildWalkIn({
      id: 'int_kalakla_market', name: 'سوبرماركت الكلاكلة اللفة', kind: 'supermarket',
      cx: 26, cz: 384, w: 12, d: 10, doorSide: 'S',
      wallMat: this.mats.plaster, floorMat: this.mats.tile,
      signTitle: 'سوبرماركت الكلاكلة اللفة', signSub: 'دخول مفتوح • مؤن وإسعاف ودرع',
      signBg: '#14532d', accentHex: 0x4ade80,
      label: 'شراء مؤن الكلاكلة (صحة 100% + 2 إسعاف + درع 50) — 110 CP'
    });
  }

  // ==================== 4. BATCHED NEIGHBORHOOD BUILDINGS, NEEM TREES & ROAD MARKINGS ====================
  _buildInstancedBuildingsTreesAndDashes() {
    const dummy = new THREE.Object3D();

    // A) Modern Glass Towers (Amarat Share'a 15 & Halfaya)
    const glassList = [
      [-152, 286, 18, 22, 16], [-152, 336, 18, 24, 18], [-152, 368, 16, 18, 14],
      [-92, 344, 16, 20, 16],  [-98, 370, 16, 16, 14],
      [158, -424, 20, 18, 18], [254, -424, 20, 16, 18], [254, -490, 20, 15, 16]
    ];
    const glassInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.mats.glass, glassList.length);
    glassList.forEach(([x, z, w, h, d], i) => {
      dummy.position.set(x, h * 0.5, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(w, h, d); dummy.updateMatrix();
      glassInst.setMatrixAt(i, dummy.matrix);
      this.physics.addBox(x, z, w, d);
    });
    glassInst.instanceMatrix.needsUpdate = true;
    this.scene.add(glassInst);

    // B) Authentic Red-Brick Sudanese Apartments (Kalakla, Karari, Halfaya)
    const brickList = [
      [-44, 376, 16, 11, 14], [-74, 376, 16, 10, 14], [72, 376, 16, 12, 14],
      [-44, 442, 18, 12, 16], [-96, 442, 18, 10, 16], [46, 442, 18, 11, 16], [86, 442, 16, 13, 14],
      [-298, -426, 18, 12, 16], [-364, -426, 18, 11, 16], [-364, -488, 18, 12, 16], [-298, -488, 16, 10, 14]
    ];
    const brickInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.mats.brick, brickList.length);
    brickList.forEach(([x, z, w, h, d], i) => {
      dummy.position.set(x, h * 0.5, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(w, h, d); dummy.updateMatrix();
      brickInst.setMatrixAt(i, dummy.matrix);
      this.physics.addBox(x, z, w, d);
    });
    brickInst.instanceMatrix.needsUpdate = true;
    this.scene.add(brickInst);

    // C) Authentic Omdurman Clay & Plaster Houses (Fitaihab, Abu Saad & Ombada Souq Libya)
    const clayList = [
      [-234, 62, 14, 9, 14],   [-234, 106, 14, 10, 14], [-234, 198, 14, 9, 14],
      [-294, 66, 16, 9, 14],   [-364, 66, 18, 10, 16],  [-364, 148, 18, 11, 16],
      [-364, 212, 18, 10, 16], [-294, 212, 16, 9, 14],
      [-414, -206, 16, 9, 14], [-462, -206, 18, 10, 14], [-502, -206, 14, 9, 14], [-502, -276, 14, 10, 16]
    ];
    const clayInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.mats.clay, clayList.length);
    clayList.forEach(([x, z, w, h, d], i) => {
      dummy.position.set(x, h * 0.5, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(w, h, d); dummy.updateMatrix();
      clayInst.setMatrixAt(i, dummy.matrix);
      this.physics.addBox(x, z, w, d);
    });
    clayInst.instanceMatrix.needsUpdate = true;
    this.scene.add(clayInst);

    // D) Shaded Neem Trees & Grounded Contact Shadows along all 8 new districts (strictly off roads!)
    const trees = [
      [-134, 286], [-134, 344], [-106, 286], [-106, 358],
      [-14, 358], [14, 358], [-14, 434], [14, 434], [-64, 392], [64, 392], [-64, 420], [64, 420],
      [-270, 88], [-270, 184], [-270, 232], [-334, 112], [-334, 188],
      [-410, -252], [-456, -252], [-494, -252],
      [186, -424], [218, -424], [-270, -424], [-238, -424]
    ];
    const tn = trees.length;
    const trInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.36, 3.8, 6), this.mats.neemTrunk, tn);
    const lfInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.6, 1), this.mats.neemLeaf, tn);
    const shInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(6.8, 6.8), this.mats.shadow, tn);
    trees.forEach(([tx, tz], i) => {
      dummy.position.set(tx, 1.9, tz); dummy.rotation.set(0, i, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); trInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tx, 4.6, tz); dummy.scale.set(1.2, 0.8, 1.2); dummy.updateMatrix(); lfInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tx, 0.04, tz); dummy.rotation.set(-Math.PI / 2, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); shInst.setMatrixAt(i, dummy.matrix);
    });
    trInst.instanceMatrix.needsUpdate = lfInst.instanceMatrix.needsUpdate = shInst.instanceMatrix.needsUpdate = true;
    this.scene.add(trInst, lfInst, shInst);

    // E) Crisp White Road Lane Dashes across all new arterials & bridges (1 draw call!)
    const dashes = [];
    for (let z = 334; z <= 472; z += 12) dashes.push([0, z, 0]);
    for (let x = -120; x <= 104; x += 12) dashes.push([x, 406, Math.PI / 2]);
    for (let z = 260; z <= 376; z += 12) dashes.push([-120, z, 0]);
    for (let x = -380; x <= -130; x += 12) dashes.push([x, 247, Math.PI / 2]);
    for (let z = 32; z <= 240; z += 12) dashes.push([-254, z, 0]);
    for (let x = -506; x <= -388; x += 12) dashes.push([x, -236, Math.PI / 2]);
    for (let x = -236; x <= 194; x += 14) dashes.push([x, -465, Math.PI / 2]);
    for (let z = -498; z <= -392; z += 12) { dashes.push([202, z, 0]); dashes.push([-254, z, 0]); }
    for (let x = 16; x <= 132; x += 12) dashes.push([x, -261, Math.PI / 2]);

    const dInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 4.8), this.mats.lineWhite, dashes.length);
    dashes.forEach(([x, z, ry], i) => {
      dummy.position.set(x, 0.05, z); dummy.rotation.set(-Math.PI / 2, 0, ry); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      dInst.setMatrixAt(i, dummy.matrix);
    });
    dInst.instanceMatrix.needsUpdate = true;
    this.scene.add(dInst);
  }

  findNearbyAction(pos) {
    for (let i = 0; i < this.interiors.length; i++) {
      const it = this.interiors[i];
      if (Math.hypot(pos.x - it.actionPos.x, pos.z - it.actionPos.z) < it.radius) return it;
    }
    return null;
  }

  update(elapsed, focusPos) {
    for (let i = 0; i < this.interiors.length; i++) {
      if (this.interiors[i].ringMesh) this.interiors[i].ringMesh.rotation.z = elapsed * 1.4;
    }
    if (elapsed - this._lastTick < 0.28) return;
    this._lastTick = elapsed;
    const scale = this.isMobile ? 1.25 : 1.5;
    for (let i = 0; i < this.detailGroups.length; i++) {
      const dg = this.detailGroups[i];
      const maxR = dg.radius * scale;
      dg.group.visible = ((focusPos.x - dg.cx) ** 2 + (focusPos.z - dg.cz) ** 2) <= maxR * maxR;
    }
  }
}
