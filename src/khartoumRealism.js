import * as THREE from 'three';
function addGlowSprite(parent, tex, scale, x, y, z) {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sp.scale.set(scale, scale, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
  return sp;
}

// ==================== KHARTOUM ARCHITECTURAL REALISM ENGINE (V21) ====================
// Authentic Sudanese Hero Landmarks, Red-Brick & Plaster Architecture, Shopfronts,
// Rooftop Water Tanks/Satellite Dishes/Rebar, Lush Instanced Neem Trees, Roundabouts,
// Arabic Highway Gantries, Baked Contact Shadows & Spatial Chunk Distance Culling (LOD)!

let _cachedShadowTex = null;

// 1. Zero-FPS-Cost Soft Baked Contact Shadow Texture (for Cars, Traffic, Trees, Kiosks!)
export function createContactShadowTexture() {
  if (_cachedShadowTex) return _cachedShadowTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(4, 6, 10, 0.72)');
  g.addColorStop(0.55, 'rgba(4, 6, 10, 0.42)');
  g.addColorStop(0.85, 'rgba(4, 6, 10, 0.12)');
  g.addColorStop(1.0, 'rgba(4, 6, 10, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  _cachedShadowTex = tex;
  return tex;
}

// 2. Crisp Arabic Signboard Canvas Generator (Shopfronts, Highway Gantries, Mall Signs!)
export function makeArabicSignTexture(title, sub = '', {
  bg = '#0f2d52',
  border = '#e5c37e',
  fg = '#ffffff',
  subCol = '#fde68a',
  w = 512,
  h = 160
} = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  ctx.font = sub ? '900 42px Cairo, Tahoma, sans-serif' : '900 48px Cairo, Tahoma, sans-serif';
  ctx.fillText(title, w / 2, sub ? h * 0.40 : h * 0.52);

  if (sub) {
    ctx.fillStyle = subCol;
    ctx.font = '700 26px Cairo, Tahoma, sans-serif';
    ctx.fillText(sub, w / 2, h * 0.74);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// 3. Procedural Sudanese Curb Texture (Iconic Black & White / Yellow & Black Striped Curbs)
function makeStripedCurbTexture(c1 = '#eceef2', c2 = '#16181e') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.fillRect(i * 32, 0, 32, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  return tex;
}

// 4. Procedural Sudanese Red-Brick & Cream Plaster Apartment Textures (Ground-Floor Shutters + Balconies!)
function makeSudaneseFacadeTexture(style = 'redbrick') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  if (style === 'redbrick') {
    ctx.fillStyle = '#8b4332';
    ctx.fillRect(0, 0, 512, 512);
    // Subtle brick courses
    ctx.fillStyle = 'rgba(42, 16, 10, 0.22)';
    for (let y = 0; y < 390; y += 12) ctx.fillRect(0, y, 512, 2);
    // Concrete floor slabs
    ctx.fillStyle = '#c8bfb0';
    for (let fy = 95; fy < 395; fy += 96) ctx.fillRect(0, fy, 512, 10);
  } else {
    ctx.fillStyle = '#dfd5c3';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#c7bba6';
    for (let fy = 95; fy < 395; fy += 96) ctx.fillRect(0, fy, 512, 12);
  }

  // Upper Story Windows with Framed Trim & Air Conditioning Boxes
  for (let row = 0; row < 4; row++) {
    const wy = 22 + row * 96;
    for (let col = 0; col < 4; col++) {
      const wx = 26 + col * 124;
      // Window frame
      ctx.fillStyle = style === 'redbrick' ? '#e8e2d5' : '#8b6f4e';
      ctx.fillRect(wx - 4, wy - 4, 76, 56);
      // Dark tinted glass
      ctx.fillStyle = (row + col) % 3 === 0 ? '#2b3d52' : '#17202b';
      ctx.fillRect(wx, wy, 68, 48);
      // Window mullions
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(wx + 32, wy, 4, 48);
      ctx.fillRect(wx, wy + 22, 68, 3);
      // AC unit beside alternate windows
      if ((row + col) % 2 === 1) {
        ctx.fillStyle = '#d4d8df';
        ctx.fillRect(wx + 76, wy + 20, 26, 20);
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(wx + 86, wy + 30, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Ground-Floor Commercial Shopfronts (Corrugated Metal Rolling Shutters!)
  ctx.fillStyle = '#2d333d';
  ctx.fillRect(0, 396, 512, 116);
  const shutterColors = ['#3b5978', '#2f5d46', '#7c4a2d', '#475569'];
  for (let s = 0; s < 4; s++) {
    const sx = 12 + s * 126;
    ctx.fillStyle = shutterColors[s % shutterColors.length];
    ctx.fillRect(sx, 412, 108, 96);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    for (let sy = 420; sy < 504; sy += 8) ctx.fillRect(sx, sy, 108, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class KhartoumRealismManager {
  constructor(scene, physics, textures, isMobile = false) {
    this.scene = scene;
    this.physics = physics;
    this.tex = textures;
    this.isMobile = isMobile;
    this.detailChunks = []; // { cx, cz, group, radius }
    this.nightGlows = [];
    this._lastChunkTick = 0;

    this.shadowTex = createContactShadowTexture();
    this.curbTex = makeStripedCurbTexture('#eef2f6', '#16181f');
    this.redBrickTex = makeSudaneseFacadeTexture('redbrick');
    this.plasterTex = makeSudaneseFacadeTexture('plaster');

    // Shared materials (minimizes WebGL shader compilations!)
    this.mats = {
      whiteMarble: new THREE.MeshStandardMaterial({ color: 0xeeeae0, roughness: 0.52, metalness: 0.08 }),
      creamStone:  new THREE.MeshStandardMaterial({ color: 0xdfd4be, roughness: 0.78, metalness: 0.04 }),
      redBrick:    new THREE.MeshStandardMaterial({ map: this.redBrickTex, roughness: 0.84, metalness: 0.05 }),
      plasterBldg: new THREE.MeshStandardMaterial({ map: this.plasterTex, roughness: 0.80, metalness: 0.04 }),
      ntcGlass:    new THREE.MeshStandardMaterial({ color: 0x16537e, emissive: 0x0a2e4d, emissiveIntensity: 0.55, roughness: 0.12, metalness: 0.92, envMapIntensity: 1.7 }),
      silverSteel: new THREE.MeshStandardMaterial({ color: 0xbec7d4, roughness: 0.28, metalness: 0.86 }),
      darkSteel:   new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.6, metalness: 0.5 }),
      greenGate:   new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.48, metalness: 0.45 }),
      blueGate:    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.48, metalness: 0.45 }),
      zincRoof:    new THREE.MeshStandardMaterial({ color: 0x8f98a6, roughness: 0.52, metalness: 0.62 }),
      tankBlue:    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.36, metalness: 0.12 }),
      dishWhite:   new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.45, metalness: 0.2 }),
      rebarIron:   new THREE.MeshStandardMaterial({ color: 0x4b3b30, roughness: 0.85, metalness: 0.6 }),
      curbStriped: new THREE.MeshStandardMaterial({ map: this.curbTex, roughness: 0.78 }),
      grassRich:   new THREE.MeshStandardMaterial({ color: 0x1f562e, roughness: 0.92 }),
      neemTrunk:   new THREE.MeshStandardMaterial({ color: 0x453121, roughness: 0.95 }),
      neemLeaf:    new THREE.MeshStandardMaterial({ color: 0x1a4d26, roughness: 0.84 }),
      goldAccent:  new THREE.MeshBasicMaterial({ color: 0xffc857 }),
      cyanAccent:  new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      contactShad: new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, opacity: 0.62, depthWrite: false })
    };

    this._buildHeroLandmarks();
    this._buildSudaneseCompoundsAndApartments();
    this._buildInstancedNeemForestAndShadows();
    this._buildKhartoumRoundabouts();
    this._buildHighwayGantriesAndShopAwnings();
    this._buildRooftopSudaneseDetails();
  }

  _registerDetailChunk(cx, cz, group, radius = 230) {
    this.scene.add(group);
    this.detailChunks.push({ cx, cz, group, radius });
  }

  // ==================== A. ICONIC KHARTOUM HERO LANDMARKS (Always Visible on Horizon!) ====================
  _buildHeroLandmarks() {
    // 1. AL-NILIN MOSQUE (مسجد النيلين) — Iconic White Ribbed Seashell Dome at the Confluence (-95, 0, -245)!
    const nilin = new THREE.Group();
    nilin.position.set(-95, 0, -245);
    const terrace = new THREE.Mesh(new THREE.CylinderGeometry(28, 31, 3.2, 16), this.mats.creamStone);
    terrace.position.y = 1.0;
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(20, 22, 2.2, 16), this.mats.whiteMarble);
    plinth.position.y = 3.5;
    // Authentic Al-Nilin Mosque Faceted Silver-White Geodesic Seashell Dome!
    const geodesicMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9, roughness: 0.28, metalness: 0.42, flatShading: true
    });
    const domeShell = new THREE.Mesh(new THREE.IcosahedronGeometry(17.6, 2), geodesicMat);
    domeShell.scale.set(1.0, 0.92, 1.0);
    domeShell.position.y = 4.4;
    const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(18.6, 20.5, 4.4, 24), this.mats.whiteMarble);
    baseCollar.position.y = 2.6;
    const portico = new THREE.Mesh(new THREE.BoxGeometry(8.5, 5.2, 6.2), this.mats.whiteMarble);
    portico.position.set(17.5, 3.8, 0);
    nilin.add(terrace, plinth, baseCollar, domeShell, portico);

    // 16 Sculpted Arched White Shell Ribs radiating across the Dome!
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.TorusGeometry(17.7, 0.36, 6, 20, Math.PI), this.mats.silverSteel);
      rib.position.y = 4.2;
      rib.rotation.y = ang;
      nilin.add(rib);
    }
    // Golden Finial Crescent Spire
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.38, 6.5, 8), this.mats.goldAccent);
    spire.position.y = 24.5;
    const cres = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.22, 6, 14, Math.PI * 1.4), this.mats.goldAccent);
    cres.position.y = 28.4; cres.rotation.z = 0.6;
    nilin.add(spire, cres);
    const nilinGlow = addGlowSprite(nilin, this.tex.glowGold, 22, 0, 28, 0);
    this.nightGlows.push(nilinGlow);
    this.scene.add(nilin);

    // 2. NTC TOWER (برج الاتصالات السوداني) — Iconic Curved Blue-Glass Tower at Al-Mugran (28, 0, -242)!
    const ntc = new THREE.Group();
    ntc.position.set(28, 0, -242);
    const ntcPodium = new THREE.Mesh(new THREE.BoxGeometry(24, 7, 18), this.mats.whiteMarble);
    ntcPodium.position.y = 3.5;
    ntc.add(ntcPodium);
    // 8 Tapering Curved Glass Tiers creating the real NTC silhouette
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const w = 18.5 - t * 6.5;
      const d = 12.5 - t * 3.8;
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.46, w * 0.5, 7.6, 14), this.mats.ntcGlass);
      tier.scale.set(1.0, 1.0, d / w);
      tier.position.set(t * 2.2, 10.5 + i * 7.2, 0);
      ntc.add(tier);
      const band = new THREE.Mesh(new THREE.TorusGeometry(w * 0.49, 0.25, 6, 20), this.mats.silverSteel);
      band.rotation.x = Math.PI / 2;
      band.scale.set(1.0, d / w, 1.0);
      band.position.set(t * 2.2, 14.1 + i * 7.2, 0);
      ntc.add(band);
    }
    [-1, 1].forEach((side) => {
      const spine = new THREE.Mesh(new THREE.BoxGeometry(1.1, 61, 1.8), this.mats.whiteMarble);
      spine.position.set(1.1 + side * 6.8, 37.5, 0);
      spine.rotation.z = side * 0.045;
      ntc.add(spine);
    });
    const skyDeck = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 6.4, 2.2, 16), this.mats.whiteMarble);
    skyDeck.position.set(2.2, 66.8, 0);
    ntc.add(skyDeck);
    const ntcCrown = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.38, 6, 20), this.mats.cyanAccent);
    ntcCrown.rotation.x = Math.PI / 2; ntcCrown.position.set(2.2, 68.5, 0);
    const ntcMast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.45, 16, 8), this.mats.silverSteel);
    ntcMast.position.set(2.2, 76, 0);
    ntc.add(ntcCrown, ntcMast);
    const ntcGlow = addGlowSprite(ntc, this.tex.glowCyan, 20, 2.2, 83, 0);
    this.nightGlows.push(ntcGlow);
    this.scene.add(ntc);

    // 3. FRIENDSHIP HALL (قاعة الصداقة) — Iconic White Modernist Colonnade along Nile Corniche (-26, 0, -182)!
    const fHall = new THREE.Group();
    fHall.position.set(-26, 0, -182);
    const fhBase = new THREE.Mesh(new THREE.BoxGeometry(20, 2.4, 46), this.mats.creamStone); fhBase.position.y = 1.2;
    const fhCore = new THREE.Mesh(new THREE.BoxGeometry(13, 12.5, 36), this.mats.ntcGlass); fhCore.position.y = 8.4;
    const fhRoof = new THREE.Mesh(new THREE.BoxGeometry(21, 2.2, 48), this.mats.whiteMarble); fhRoof.position.y = 15.8;
    const fhTrim = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.55, 48.4), this.mats.goldAccent); fhTrim.position.y = 16.9;
    fHall.add(fhBase, fhCore, fhRoof, fhTrim);
    // 14 Iconic Tall Slim White Colonnade Columns along East & West facades
    const colGeo = new THREE.BoxGeometry(0.65, 13.4, 0.65);
    const colInst = new THREE.InstancedMesh(colGeo, this.mats.whiteMarble, 24);
    const dObj = new THREE.Object3D();
    let ci = 0;
    for (let z = -21; z <= 21; z += 4.2) {
      if (ci >= 22) break;
      dObj.position.set(9.2, 8.8, z); dObj.updateMatrix(); colInst.setMatrixAt(ci++, dObj.matrix);
      dObj.position.set(-9.2, 8.8, z); dObj.updateMatrix(); colInst.setMatrixAt(ci++, dObj.matrix);
    }
    colInst.count = ci;
    colInst.instanceMatrix.needsUpdate = true;
    fHall.add(colInst);
    this.scene.add(fHall);

    // 4. AUTHENTIC REPUBLICAN PALACE (القصر الجمهوري — Two-Story Arched Colonnade + Portico + Sudanese Flag!)
    const palace = new THREE.Group();
    palace.position.set(-26, 0, -78);
    const pTerrace = new THREE.Mesh(new THREE.BoxGeometry(20, 1.6, 44), this.mats.creamStone); pTerrace.position.y = 0.8;
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(15, 11.2, 38), this.mats.whiteMarble); pBase.position.y = 6.4;
    const pRoof = new THREE.Mesh(new THREE.BoxGeometry(17.6, 1.2, 40.5), this.mats.creamStone); pRoof.position.y = 12.4;
    const pPortico = new THREE.Mesh(new THREE.BoxGeometry(4.2, 11.5, 12), this.mats.whiteMarble); pPortico.position.set(8.6, 6.4, 0);
    const pPed = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.6, 4), this.mats.whiteMarble);
    pPed.rotation.y = Math.PI / 4; pPed.scale.set(0.45, 1, 1); pPed.position.set(8.6, 14.0, 0);
    const pDome = new THREE.Mesh(new THREE.SphereGeometry(4.4, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), this.mats.whiteMarble); pDome.position.y = 13.0;
    const pFlagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 10.5, 6), this.mats.silverSteel); pFlagPole.position.set(8.6, 18.8, 0);
    const flagC = document.createElement('canvas'); flagC.width = 192; flagC.height = 96;
    const fctx = flagC.getContext('2d');
    fctx.fillStyle = '#d21034'; fctx.fillRect(0, 0, 192, 32);
    fctx.fillStyle = '#ffffff'; fctx.fillRect(0, 32, 192, 32);
    fctx.fillStyle = '#000000'; fctx.fillRect(0, 64, 192, 32);
    fctx.fillStyle = '#007229'; fctx.beginPath(); fctx.moveTo(0, 0); fctx.lineTo(68, 48); fctx.lineTo(0, 96); fctx.closePath(); fctx.fill();
    const flagTex = new THREE.CanvasTexture(flagC); flagTex.colorSpace = THREE.SRGBColorSpace;
    const flagMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.4), new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide }));
    flagMesh.position.set(8.6, 22.4, 2.45); flagMesh.rotation.y = Math.PI / 2;
    for (let pz = -17; pz <= 17; pz += 4.25) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 11.0, 6), this.mats.whiteMarble);
      col.position.set(8.2, 6.4, pz);
      palace.add(col);
    }
    palace.add(pTerrace, pBase, pRoof, pPortico, pPed, pDome, pFlagPole, flagMesh);
    this.scene.add(palace);

    // Al-Waha Twin Glass Towers & Walk-In Mall Atrium are now built in high detail in src/downtownKhartoum.js!
  }

  // ==================== B. AUTHENTIC SUDANESE COMPOUNDS & RED-BRICK APARTMENTS ====================
  _buildSudaneseCompoundsAndApartments() {
    // 1. Authentic Sudanese Residential Houses & Compounds (أحواش سودانية بحائط وبوابة وراكوبة)
    const compounds = [
      // Al-Nasr Block 26 & Al-Fayhaa neighborhood homes (carefully clear of roads!)
      { x: 196, z: 32,  rotY: Math.PI / 2,  gate: 'green' },
      { x: 258, z: -30, rotY: 0,            gate: 'blue'  },
      { x: 186, z: -18, rotY: 0,            gate: 'green' },
      { x: 142, z: 39,  rotY: Math.PI,      gate: 'blue'  },
      // Um Dom / Al-Huda
      { x: 196, z: 76,  rotY: Math.PI / 2,  gate: 'green' },
      { x: 254, z: 92,  rotY: -Math.PI / 2, gate: 'blue'  },
      // Al-Riyadh Upscale Sudanese Villas
      { x: -112, z: 160, rotY: Math.PI / 2, gate: 'green' },
      { x: -112, z: 198, rotY: Math.PI / 2, gate: 'blue'  }
    ];

    const compGroup = new THREE.Group();
    compounds.forEach((c) => {
      const h = new THREE.Group();
      h.position.set(c.x, 0, c.z);
      h.rotation.y = c.rotY;

      // Perimeter Compound Wall (حائط الحوش بارتفاع 2.6م)
      const wBack = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.6, 0.4), this.mats.creamStone); wBack.position.set(0, 1.3, -5.5);
      const wL    = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.6, 11.2), this.mats.creamStone); wL.position.set(-5.6, 1.3, 0);
      const wR    = wL.clone(); wR.position.x = 5.6;
      const wFL   = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.6, 0.4), this.mats.creamStone); wFL.position.set(-3.9, 1.3, 5.5);
      const wFR   = wFL.clone(); wFR.position.x = 3.9;
      // Ornate Sudanese Iron Double Gate
      const gate = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.45, 0.16), c.gate === 'green' ? this.mats.greenGate : this.mats.blueGate);
      gate.position.set(0, 1.25, 5.5);
      // Inner House Structure + Veranda + Corrugated Zinc Rakouba
      const house = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.4, 5.8), this.mats.plasterBldg); house.position.set(0, 2.2, -2.2);
      const rakouba = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 3.6), this.mats.zincRoof);
      rakouba.position.set(0, 3.3, 2.0); rakouba.rotation.x = 0.08;
      // Rooftop Blue Water Tank
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.7, 1.35, 10), this.mats.tankBlue);
      tank.position.set(-2.6, 5.08, -2.5);

      h.add(wBack, wL, wR, wFL, wFR, gate, house, rakouba, tank);
      compGroup.add(h);
      this.physics.addBox(c.x, c.z, 11.6, 11.4);
    });
    this.scene.add(compGroup);

    // 2. Authentic Multi-Story Sudanese Red-Brick & Plaster Commercial Buildings (عمارات الطوب الأحمر والبياض)
    const apts = [
      // Al-Nasr & Souq 6 commercial blocks
      { x: 256, z: -48, w: 12, h: 15, d: 14, style: 'redbrick' },
      { x: 204, z: 50,  w: 12, h: 13, d: 12, style: 'plaster'  },
      // Africa Street flanking Khartoum commercial towers (set back cleanly off Burri Rd!)
      { x: -24, z: 108, w: 14, h: 18, d: 16, style: 'redbrick' },
      { x: 26,  z: 112, w: 14, h: 16, d: 16, style: 'plaster'  },
      // Bahri Kober commercial blocks
      { x: 166, z: -240, w: 16, h: 17, d: 16, style: 'redbrick' },
      { x: 242, z: -252, w: 16, h: 15, d: 16, style: 'plaster'  }
    ];
    apts.forEach((b) => {
      const grp = new THREE.Group();
      grp.position.set(b.x, 0, b.z);
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(b.w, b.h, b.d),
        b.style === 'redbrick' ? this.mats.redBrick : this.mats.plasterBldg
      );
      body.position.y = b.h * 0.5;
      // Rooftop parapet trim
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.5, 0.9, b.d + 0.5), this.mats.creamStone);
      parapet.position.y = b.h + 0.45;
      // Protruding Balcony slabs
      for (let by = 4.5; by < b.h - 1.5; by += 3.8) {
        const balc = new THREE.Mesh(new THREE.BoxGeometry(b.w + 1.2, 0.35, 1.6), this.mats.creamStone);
        balc.position.set(0, by, b.d * 0.5 + 0.65);
        grp.add(balc);
      }
      grp.add(body, parapet);
      this.scene.add(grp);
      this.physics.addBox(b.x, b.z, b.w + 0.4, b.d + 0.4);
    });
  }

  // ==================== C. LUSH INSTANCED NEEM TREES + BAKED CONTACT SHADOWS (3 Draw Calls Total!) ====================
  _buildInstancedNeemForestAndShadows() {
    const spots = [
      // Nile Street & University shade trees
      [-11.2, 72], [-11.2, 46], [-11.2, 18], [-11.2, -12], [-11.2, -40], [-11.2, -68], [-11.2, -96], [-11.2, -124], [-11.2, -172],
      [14.5, 42], [14.5, 78], [46, 42], [46, 78],
      // Al-Nasr Block 26 & Al-Fayhaa shaded avenues
      [216, -24], [216, -2], [216, 22], [216, 44], [242, -24], [242, 30], [242, 44],
      [148, -14], [148, 28], [182, -14], [182, 28],
      // Souq 6 & Um Dom
      [204, -44], [252, -44], [204, -96], [252, -96], [204, 68], [248, 68], [204, 108], [248, 108],
      // Africa Street & Airport Boulevard
      [-11.5, 102], [11.5, 102], [-11.5, 134], [11.5, 152], [-11.5, 174], [-11.5, 212],
      [26, 232], [68, 232], [114, 232], [150, 232],
      // Al-Riyadh & Green Square Lush Parkland (cleanly set back off Obeid Khatim Blvd!)
      [-46, 136], [-46, 166], [-46, 206], [-92, 172], [-92, 206],
      [-58, 264], [-32, 264], [32, 264], [58, 264], [-58, 298], [-36, 314], [36, 314], [58, 298], [-22, 326], [22, 326],
      // Khartoum North / Bahri & Shambat Groves
      [178, -128], [226, -128], [178, -178], [226, -178], [178, -238], [226, -238],
      [178, -286], [226, -286], [178, -322], [226, -322], [178, -366], [226, -366],
      // Soba East Oasis Trees
      [318, 32], [310, 86], [358, 102], [398, 72], [398, 22],
      // Tuti Island & Omdurman Shade Trees
      [-122, -124], [-146, -124], [-122, -176], [-146, -176],
      [-236, -122], [-274, -122], [-236, -178], [-274, -178],
      [-262, -238], [-262, -328], [-352, -242], [-352, -338]
    ];

    const n = spots.length;
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.38, 3.8, 7);
    const canopyGeo = new THREE.DodecahedronGeometry(2.65, 1);
    const shadowGeo = new THREE.PlaneGeometry(7.2, 7.2);

    const trunkInst = new THREE.InstancedMesh(trunkGeo, this.mats.neemTrunk, n);
    const canopyInst = new THREE.InstancedMesh(canopyGeo, this.mats.neemLeaf, n * 2);
    const shadowInst = new THREE.InstancedMesh(shadowGeo, this.mats.contactShad, n);

    const d = new THREE.Object3D();
    spots.forEach(([x, z], i) => {
      const sc = 0.88 + ((i * 37) % 35) * 0.01;
      // Trunk
      d.position.set(x, 1.9 * sc, z);
      d.rotation.set(0, (i * 1.1) % 6.28, 0.05 * ((i % 3) - 1));
      d.scale.set(sc, sc, sc);
      d.updateMatrix();
      trunkInst.setMatrixAt(i, d.matrix);

      // Lower lush Neem canopy
      d.position.set(x, 4.4 * sc, z);
      d.rotation.set(0, i * 0.8, 0);
      d.scale.set(1.25 * sc, 0.78 * sc, 1.2 * sc);
      d.updateMatrix();
      canopyInst.setMatrixAt(i * 2, d.matrix);

      // Upper offset foliage crown for organic silhouette
      d.position.set(x + 0.55 * sc, 5.4 * sc, z - 0.35 * sc);
      d.scale.set(0.95 * sc, 0.68 * sc, 0.92 * sc);
      d.updateMatrix();
      canopyInst.setMatrixAt(i * 2 + 1, d.matrix);

      // Zero-cost baked contact shadow directly on the ground!
      d.position.set(x, 0.04, z);
      d.rotation.set(-Math.PI / 2, 0, 0);
      d.scale.set(sc, sc, 1);
      d.updateMatrix();
      shadowInst.setMatrixAt(i, d.matrix);
    });

    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    shadowInst.instanceMatrix.needsUpdate = true;
    this.scene.add(trunkInst, canopyInst, shadowInst);
  }

  // ==================== D. AUTHENTIC KHARTOUM ROUNDABOUTS (الصواني السودانية) ====================
  _buildKhartoumRoundabouts() {
    const roundabouts = [
      { x: 0,    z: 146,  r: 2.5, name: 'صينية شارع أفريقيا' },
      { x: 228,  z: 28,   r: 2.4, name: 'صينية حي النصر 105' },
      { x: 0,    z: 244,  r: 3.6, name: 'صينية الساحة الخضراء' },
      { x: 196,  z: -140, r: 3.2, name: 'صينية كوبر — بحري' },
      { x: -68,  z: 194,  r: 3.4, name: 'صينية حي الرياض — عفراء' }
    ];

    roundabouts.forEach((rb) => {
      const g = new THREE.Group();
      g.position.set(rb.x, 0, rb.z);

      const curbRing = new THREE.Mesh(
        new THREE.CylinderGeometry(rb.r, rb.r + 0.25, 0.42, 20),
        this.mats.curbStriped
      );
      curbRing.position.y = 0.21;

      const grassTop = new THREE.Mesh(
        new THREE.CylinderGeometry(rb.r - 0.32, rb.r - 0.32, 0.48, 20),
        this.mats.grassRich
      );
      grassTop.position.y = 0.25;

      // Iconic Khartoum Central Monument / Lantern Obelisk inside the Roundabout
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.0, 2.4, 8), this.mats.whiteMarble);
      ped.position.y = 1.4;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.14, 6, 16), this.mats.goldAccent);
      ring.position.y = 3.1;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), this.mats.goldAccent);
      orb.position.y = 3.1;

      g.add(curbRing, grassTop, ped, ring, orb);
      const glow = addGlowSprite(g, this.tex.glowGold, 7.0, 0, 3.4, 0);
      this.nightGlows.push(glow);
      this.scene.add(g);
      this.physics.addBox(rb.x, rb.z, rb.r * 1.55, rb.r * 1.55);
    });
  }

  // ==================== E. ARABIC HIGHWAY GANTRIES, SHOP AWNINGS & TEA SEATING (LOD CHUNKED!) ====================
  _buildHighwayGantriesAndShopAwnings() {
    // 1. Sudanese Blue/Green Overhead Highway Direction Gantries
    const gantries = [
      { x: 0,    z: 96,   rotY: 0,           w: 15, bg: '#0b4a2b', t: 'شارع أفريقيا السريع ↓  مطار الخرطوم • الساحة الخضراء', s: 'حي الرياض →  |  وسط الخرطوم ↑' },
      { x: 188,  z: 9,    rotY: Math.PI / 2, w: 15, bg: '#0c3b6e', t: 'حي النصر مربع 26  •  شارع 105', s: 'سوق ستة وبحري ↑  |  أم دوم وسوبا ↓' },
      { x: 228,  z: -112, rotY: 0,           w: 16, bg: '#0b4a2b', t: 'الخرطوم بحري • كوبر • شمبات ↑', s: 'كبري المك نمر ←  |  كبري شمبات ↑' },
      { x: 274,  z: 57,   rotY: Math.PI / 2, w: 14, bg: '#0c3b6e', t: 'طريق سوبا شرق السريع →', s: 'محطة الكهرباء ومضمار الرالي' },
      { x: -16,  z: -219, rotY: Math.PI / 2, w: 14, bg: '#0b4a2b', t: 'كبري المك نمر →  الخرطوم بحري', s: 'ساحة المقرن وبرج الفاتح ←' }
    ];

    gantries.forEach((gn) => {
      const grp = new THREE.Group();
      grp.position.set(gn.x, 0, gn.z);
      grp.rotation.y = gn.rotY;

      const half = gn.w * 0.5;
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 7.6, 8), this.mats.silverSteel); pL.position.set(-half, 3.8, 0);
      const pR = pL.clone(); pR.position.x = half;
      const truss = new THREE.Mesh(new THREE.BoxGeometry(gn.w + 0.8, 0.45, 0.45), this.mats.silverSteel); truss.position.y = 7.3;

      const signTex = makeArabicSignTexture(gn.t, gn.s, { bg: gn.bg, border: '#e2e8f0', fg: '#ffffff', subCol: '#fde047', w: 640, h: 160 });
      const signMat = new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide });
      const board = new THREE.Mesh(new THREE.PlaneGeometry(gn.w * 0.72, 2.35), signMat);
      board.position.set(0, 6.2, 0.28);

      grp.add(pL, pR, truss, board);
      this._registerDetailChunk(gn.x, gn.z, grp, 260);
    });

    // 2. Authentic Sudanese Street Shopfronts (دكاكين بتندات قماشية ولافتات عربية سودانية)
    const shops = [
      { x: 11.8, z: -20,  rotY: -Math.PI / 2, bg: '#7c2d12', awn: 0xd97706, t: 'مطعم فول وطعمية البركة', s: 'فطور سوداني • بوش • شية' },
      { x: 11.8, z: -42,  rotY: -Math.PI / 2, bg: '#0f2d52', awn: 0x2563eb, t: 'مغلق النيلين لمواد البناء', s: 'أسمنت • سيخ • طلاء' },
      { x: 251,  z: -48,  rotY: -Math.PI / 2, bg: '#14532d', awn: 0x16a34a, t: 'بقالة ومركز حي النصر', s: 'زين • سوداني • تموين' },
      { x: 211,  z: 50,   rotY: Math.PI / 2,  bg: '#581c87', awn: 0x9333ea, t: 'بنشر وغسيل شارع 105', s: 'تغيير زيوت • لستك • تيربو' },
      { x: -16.5,z: 108,  rotY: Math.PI / 2,  bg: '#0c4a6e', awn: 0x0284c7, t: 'كافيه شارع أفريقيا', s: 'قهوة جبنة • عصائر طبيعية' },
      { x: 18.5, z: 112,  rotY: -Math.PI / 2, bg: '#7f1d1d', awn: 0xdc2626, t: 'مخبز الخرطوم الآلي', s: 'رغيف ساخن طوال اليوم' },
      { x: 175,  z: -240, rotY: Math.PI / 2,  bg: '#1e3a8a', awn: 0x3b82f6, t: 'ورش المنطقة الصناعية — بحري', s: 'قطع غيار هايلوكس ولاندكروزر' }
    ];

    shops.forEach((sh) => {
      const grp = new THREE.Group();
      grp.position.set(sh.x, 0, sh.z);
      grp.rotation.y = sh.rotY;

      const sTex = makeArabicSignTexture(sh.t, sh.s, { bg: sh.bg, border: '#fde68a', w: 512, h: 140 });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.6), new THREE.MeshBasicMaterial({ map: sTex }));
      sign.position.set(0, 3.85, 0.2);

      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(6.2, 0.16, 2.2),
        new THREE.MeshStandardMaterial({ color: sh.awn, roughness: 0.85 })
      );
      awning.position.set(0, 2.9, 1.1);
      awning.rotation.x = 0.22;

      grp.add(sign, awning);
      this._registerDetailChunk(sh.x, sh.z, grp, 200);
    });

    // 3. Authentic Sudanese Tea-Lady Seating Clusters (جلسات الشاي بالكراسي البلاستيك والكانون)
    const teaSpots = [
      [218, 22], [154, 24], [-10.2, 22], [-10.2, -52], [-30, 266], [182, -162], [-238, -138]
    ];
    const chairColors = [0xdc2626, 0x2563eb, 0x16a34a, 0xeab308];
    const chairMats = chairColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 }));

    teaSpots.forEach(([tx, tz], idx) => {
      const grp = new THREE.Group();
      grp.position.set(tx, 0, tz);

      // Low table + charcoal kanon + red thermos
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.7), this.mats.creamStone); tbl.position.y = 0.56;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.55, 6), this.mats.darkSteel); leg.position.y = 0.28;
      const kanon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.26, 8), this.mats.darkSteel); kanon.position.set(0.85, 0.13, 0.2);
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff5a00 })); ember.position.set(0.85, 0.27, 0.2);
      grp.add(tbl, leg, kanon, ember);

      // 4 Colorful Plastic Sudanese Chairs around the table
      [[-0.85, -0.55, 0.6], [-0.85, 0.55, 2.4], [0.85, -0.65, -0.7], [0.1, 0.95, Math.PI]].forEach(([cx, cz, ry], ci) => {
        const ch = new THREE.Group();
        ch.position.set(cx, 0, cz);
        ch.rotation.y = ry;
        const m = chairMats[(idx + ci) % chairMats.length];
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), m); seat.position.y = 0.44;
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.06), m); back.position.set(0, 0.67, -0.18);
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.38), m); base.position.y = 0.21;
        ch.add(seat, back, base);
        grp.add(ch);
      });

      this._registerDetailChunk(tx, tz, grp, 170);
    });
  }

  // ==================== F. ROOFTOP SUDANESE DETAILS (Tanks, Satellite Dishes & Steel Rebar Columns — 3 Draw Calls!) ====================
  _buildRooftopSudaneseDetails() {
    const roofs = [
      // Core Khartoum + East Nile + Expansion building rooftops
      [17.5, 12, -12], [17.5, 16, -36], [35, 20, -45], [57, 12, -86], [34, 16, -132], [53, 20, -170],
      [208, 10, 34], [256, 13, 38], [258, 10, -18], [256, 15, -48], [258, 13, 50],
      [-34, 11, 138], [-34, 12, 176], [-34, 10, 212], [-108, 13, 138], [-108, 11, 182], [-108, 12, 216],
      [152, 13, -138], [152, 15, -184], [254, 14, -148], [254, 16, -206], [154, 14, -296], [254, 13, -298],
      [-248, 10, -216], [-368, 11, -216], [-368, 12, -280], [-248, 10, -372], [324, 11, -22], [412, 12, -18],
      [-24, 18, 108], [26, 16, 118], [166, 17, -240], [242, 15, -252]
    ];

    const n = roofs.length;
    const tankInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.75, 0.82, 1.65, 10), this.mats.tankBlue, n);
    const dishInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.68, 0.35, 10), this.mats.dishWhite, n);
    const rebarInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 1.85, 5), this.mats.rebarIron, n * 4);

    const d = new THREE.Object3D();
    let ri = 0;
    roofs.forEach(([x, y, z], i) => {
      // Iconic Blue Water Tank on Roof
      d.position.set(x - 2.4, y + 0.85, z - 2.0);
      d.rotation.set(0, 0, 0);
      d.scale.set(1, 1, 1);
      d.updateMatrix();
      tankInst.setMatrixAt(i, d.matrix);

      // Satellite Dish tilted toward Nilesat
      d.position.set(x + 2.2, y + 0.75, z + 1.8);
      d.rotation.set(-0.65, 0.8, 0);
      d.updateMatrix();
      dishInst.setMatrixAt(i, d.matrix);

      // Iconic Sudanese Rooftop Protruding Concrete/Rebar Columns (أعمدة السيخ فوق السطح!)
      const corners = [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]];
      for (const [ox, oz] of corners) {
        d.position.set(x + ox, y + 0.92, z + oz);
        d.rotation.set(0, 0, 0);
        d.updateMatrix();
        rebarInst.setMatrixAt(ri++, d.matrix);
      }
    });

    tankInst.instanceMatrix.needsUpdate = true;
    dishInst.instanceMatrix.needsUpdate = true;
    rebarInst.instanceMatrix.needsUpdate = true;
    this.scene.add(tankInst, dishInst, rebarInst);
  }

  // ==================== G. SPATIAL CHUNK DISTANCE CULLING (Locks Mobile 60 FPS!) ====================
  update(elapsed, focusPos, isNight = false) {
    if (elapsed - this._lastChunkTick < 0.25) return;
    this._lastChunkTick = elapsed;

    const scale = this.isMobile ? 1.25 : 1.45;
    for (let i = 0; i < this.detailChunks.length; i++) {
      const ch = this.detailChunks[i];
      const maxR = ch.radius * scale;
      const dx = focusPos.x - ch.cx;
      const dz = focusPos.z - ch.cz;
      ch.group.visible = (dx * dx + dz * dz) <= (maxR * maxR);
    }

    for (let i = 0; i < this.nightGlows.length; i++) {
      this.nightGlows[i].visible = isNight;
    }
  }
}
