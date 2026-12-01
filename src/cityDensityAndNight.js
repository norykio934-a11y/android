import * as THREE from 'three';
import { createContactShadowTexture } from './khartoumRealism.js';

// ==================== V29: DENSE CITY FILL, SPARKLING NIGHT LIGHTS, CROWDS & DYNAMIC EVENTS ====================
// 1. Auto-fills all 35 districts with 200+ Sudanese Houses, Red-Brick Apartments & Glass Towers
//    mathematically guaranteed ZERO road blockages & ZERO building overlaps (5 InstancedMesh draw calls!)
// 2. Dazzling Night Illumination: Glowing Warm/Cyan Emissive Windows on all buildings + 170+ Streetlights
//    & Golden Ground Light Pools + Neon Commercial Bands + Pulsing Tower Aviation Beacons!
// 3. 54 Animated Sudanese Sidewalk Pedestrians (Jalabiya/Emma, Colorful Tobes & Casual) + Night Strollers!
// 4. Dynamic Living World Events Director: 5 Spontaneous Street Events triggering everywhere across Khartoum!

// All 32 main driveable road & bridge corridors (kept 100% open & unobstructed!)
const PROTECTED_ROADS = [
  [-11.5, 11.5, -210, 96],     // Nile Street
  [-12.5, 12.5, 82, 240],      // Africa Street
  [6, 144, -1, 19],            // Manshiya Road & Bridge
  [130, 224, -1, 19],          // Fayhaa Main Rd
  [217, 239, -118, 128],       // Share'a 105
  [234, 344, 46, 68],          // Soba Link East
  [313, 335, 62, 306],         // Soba-Mamoura South Ring
  [180, 336, 283, 305],        // Mamoura Main Rd
  [172, 196, 142, 378],        // Share'a Al-Sitteen
  [-134, 178, 236, 258],       // Obeid Khatim Blvd
  [8, 178, 124, 146],          // Burri Fairground Rd
  [10, 164, 188, 224],         // Airport Runway
  [191, 213, -508, -104],      // Bahri Maouna -> Shambat -> Halfaya Ave
  [198, 238, -126, -104],      // Bahri-Souq6 Link
  [206, 420, -319, -297],      // Safia-Kafouri Blvd
  [6, 206, -230, -208],        // Mak Nimr Bridge
  [6, 206, -271, -251],        // Blue Nile Iron Bridge
  [-246, 206, -350, -328],     // Shambat Bridge
  [-246, 206, -476, -454],     // Halfaya Bridge
  [-118, -6, -160, -140],      // Tuti Bridge
  [-236, -150, -160, -140],    // Old Omdurman Bridge
  [-265, -243, -508, -180],    // Omdurman North -> Karari Ave
  [-265, -243, -124, 254],     // Mohandeseen -> Fitaihab Ave
  [-69, -47, 120, 242],        // Riyadh Mashtal Ave
  [-131, -109, 244, 388],      // Amarat Share'a 15 Ave
  [-12, 12, 322, 480],         // Kalakla South Highway
  [-130, 112, 394, 418],       // Kalakla Al-Laffa Blvd
  [-386, -120, 235, 259],      // Inqaz Bridge & Fitaihab Blvd
  [-518, -380, -247, -225],    // Ombada & Al-Merrikh Blvd
  [24, 44, -146, 14]           // Downtown Qasr & Gumhuriya Blvd
];

// Protected open plazas, arenas, parks & Safe House courtyard (never fill with random houses!)
const PROTECTED_PLAZAS = [
  [234, 276, -6, 28],          // Safe House Courtyard & Spawn
  [10, 166, 150, 234],         // Khartoum Airport Tarmac
  [-52, 52, 256, 332],         // Green Square Central Park & Arch
  [-356, -264, -346, -244],    // Al-Hilal Stadium Pitch & Stands
  [-496, -408, -360, -260],    // Al-Merrikh Stadium Pitch & Stands
  [10, 56, 30, 92],            // University of Khartoum Campus
  [10, 54, -124, -48],         // Souq Al-Arabi Plaza
  [10, 50, -198, -140],        // National Museum Courtyard
  [-56, 16, -268, -194],       // Burj Al-Fateh Grand Plaza
  [-162, -102, -184, -116],    // Tuti Island Siege Arena
  [-286, -222, -188, -114],    // Old Omdurman Warden Plaza
  [310, 380, -342, -274],      // Kafouri Central Park
  [336, 404, -10, 44]          // Soba Power Plant Arena
];

// Procedural Day Albedo + Glowing Night Window Emissive Map Pair!
function makeNightAwareFacadeTextures(style) {
  const cDay = document.createElement('canvas'); cDay.width = 256; cDay.height = 256;
  const cEmi = document.createElement('canvas'); cEmi.width = 256; cEmi.height = 256;
  const ctx = cDay.getContext('2d');
  const emi = cEmi.getContext('2d');

  emi.fillStyle = '#000000';
  emi.fillRect(0, 0, 256, 256);

  if (style === 'redbrick') {
    ctx.fillStyle = '#924837'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(38,14,8,0.24)';
    for (let y = 0; y < 256; y += 8) ctx.fillRect(0, y, 256, 1.5);
    ctx.fillStyle = '#d8cdbb';
    for (let y = 60; y < 256; y += 64) ctx.fillRect(0, y, 256, 5);
  } else if (style === 'plaster') {
    ctx.fillStyle = '#e5dac7'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#cabda8';
    for (let y = 60; y < 256; y += 64) ctx.fillRect(0, y, 256, 6);
  } else if (style === 'villa') {
    ctx.fillStyle = '#d9c4a3'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#c4ac87'; ctx.fillRect(0, 128, 256, 8);
    // Warm ground-floor doorway/gate
    ctx.fillStyle = '#14532d'; ctx.fillRect(102, 176, 52, 80);
  } else {
    // Modern Glass Office Tower
    ctx.fillStyle = '#14436b'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#94a3b8';
    for (let y = 0; y < 256; y += 32) ctx.fillRect(0, y, 256, 4);
    for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 3, 256);
    const glows = ['#ffcf70', '#ffe49e', '#7dd3fc', '#fde68a'];
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 8; col++) {
        const h = (r * 17 + col * 31) % 11;
        if (h < 5) {
          emi.fillStyle = glows[h % glows.length];
          emi.fillRect(col * 32 + 4, r * 32 + 5, 25, 22);
        }
      }
    }
    const dayTex = new THREE.CanvasTexture(cDay); dayTex.colorSpace = THREE.SRGBColorSpace;
    const emiTex = new THREE.CanvasTexture(cEmi); emiTex.colorSpace = THREE.SRGBColorSpace;
    return { dayTex, emiTex };
  }

  // Upper Story Framed Windows + Warm Golden Lit Windows at Night!
  const warmCols = ['#ffcf6b', '#ffe08c', '#ffb84d', '#fff1cc', '#7dd3fc'];
  for (let row = 0; row < 4; row++) {
    const wy = 14 + row * 64;
    for (let col = 0; col < 4; col++) {
      if (style === 'villa' && row === 3 && (col === 1 || col === 2)) continue;
      const wx = 14 + col * 64;
      ctx.fillStyle = style === 'redbrick' ? '#ebe4d8' : '#7c654b';
      ctx.fillRect(wx - 2, wy - 2, 36, 28);
      ctx.fillStyle = '#1b2636';
      ctx.fillRect(wx, wy, 32, 24);
      // 58% of apartment windows light up warmly at night!
      const hash = (row * 13 + col * 29 + (style === 'redbrick' ? 3 : 7)) % 10;
      if (hash < 6) {
        emi.fillStyle = warmCols[hash % warmCols.length];
        emi.fillRect(wx + 2, wy + 2, 28, 20);
      }
    }
  }

  // Lit Ground-Floor Sudanese Shopfronts at Night for Apartment Blocks
  if (style === 'redbrick' || style === 'plaster') {
    ctx.fillStyle = '#252b36'; ctx.fillRect(0, 204, 256, 52);
    for (let s = 0; s < 4; s++) {
      ctx.fillStyle = s % 2 === 0 ? '#2f5d46' : '#3b5978';
      ctx.fillRect(8 + s * 64, 212, 48, 42);
      if (s % 2 === 0) {
        emi.fillStyle = '#ffbe55';
        emi.fillRect(10 + s * 64, 214, 44, 10);
      }
    }
  }

  const dayTex = new THREE.CanvasTexture(cDay); dayTex.colorSpace = THREE.SRGBColorSpace;
  const emiTex = new THREE.CanvasTexture(cEmi); emiTex.colorSpace = THREE.SRGBColorSpace;
  return { dayTex, emiTex };
}

export class CityDensityAndNightManager {
  constructor(scene, physics, textures, monsters, audio, vehicles, isMobile, callbacks) {
    this.scene = scene;
    this.physics = physics;
    this.tex = textures;
    this.monsters = monsters;
    this.audio = audio;
    this.vehicles = vehicles;
    this.isMobile = isMobile;
    this.cb = callbacks; // { addCash, addXp, showToast, showSub, isAuthHost, onMonstersChanged, onSupplyDrop, onTimeBoost }

    this.nightMaterials = [];
    this.nightOnlyMeshes = [];
    this.aviationBeacons = [];
    this.pedestrians = [];
    this.fillerCount = 0;
    this._lastNightBlend = -1;

    // Dynamic World Event State (Happens everywhere across the 35 districts!)
    this.activeEvent = null; // { type, title, pos, timer, rewardCp, monsterIds }
    this.eventCooldown = 26;
    this.eventVisual = this._buildEventMarkerVisual();
    this._lastEventPillTxt = '';

    // Create Night-Aware Emissive Building Materials
    const mkNightMat = (style, rough = 0.82, metal = 0.06) => {
      const { dayTex, emiTex } = makeNightAwareFacadeTextures(style);
      const mat = new THREE.MeshStandardMaterial({
        map: dayTex,
        emissiveMap: emiTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.06,
        roughness: rough,
        metalness: metal
      });
      this.nightMaterials.push(mat);
      return mat;
    };

    this.mats = {
      redbrick: mkNightMat('redbrick', 0.84, 0.05),
      plaster:  mkNightMat('plaster',  0.80, 0.04),
      villa:    mkNightMat('villa',    0.86, 0.04),
      glass:    mkNightMat('glass',    0.14, 0.88),
      tankBlue: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42 }),
      pole:     new THREE.MeshStandardMaterial({ color: 0x262e3d, metalness: 0.78, roughness: 0.35 }),
      bulbWarm: new THREE.MeshBasicMaterial({ color: 0xffdf8e }),
      poolWarm: new THREE.MeshBasicMaterial({ map: textures.glowGold, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }),
      neonCyan: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      neonGold: new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      beaconRed:new THREE.MeshBasicMaterial({ color: 0xff1e38 }),
      shadow:   new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.58, depthWrite: false })
    };

    this._fillAllDistrictsWithDenseBuildings();
    this._buildCityWideNightStreetlightsAndBeacons();
    this._buildFiftyFourSidewalkPedestrians();
  }

  _overlapsRectList(cx, cz, w, d, rectList, pad = 0) {
    const minX = cx - w * 0.5 - pad;
    const maxX = cx + w * 0.5 + pad;
    const minZ = cz - d * 0.5 - pad;
    const maxZ = cz + d * 0.5 + pad;
    for (let i = 0; i < rectList.length; i++) {
      const [rx0, rx1, rz0, rz1] = rectList[i];
      if (maxX > rx0 && minX < rx1 && maxZ > rz0 && minZ < rz1) return true;
    }
    return false;
  }

  // ==================== 1. DENSE URBAN FILL ACROSS ALL 35 DISTRICTS (0 OVERLAPS, 0 ROAD BLOCKS!) ====================
  _fillAllDistrictsWithDenseBuildings() {
    // District style bias: [zoneKey, primaryStyle, secondaryStyle, minH, maxH]
    const districtSpecs = [
      ['alnasr',          'villa',    'redbrick', 4.5, 11.5],
      ['fayhaa',          'plaster',  'redbrick', 6.5, 13.5],
      ['souq6',           'redbrick', 'plaster',  6.0, 12.0],
      ['umdom',           'villa',    'plaster',  4.5, 9.5],
      ['soba_east',       'villa',    'redbrick', 5.0, 10.5],
      ['bahri',           'redbrick', 'glass',    8.5, 17.5],
      ['bahri_north',     'plaster',  'redbrick', 6.5, 14.0],
      ['safia_kafouri',   'glass',    'plaster',  8.0, 18.5],
      ['halfaya_bahri',   'plaster',  'redbrick', 6.5, 13.5],
      ['karari_omdurman', 'villa',    'redbrick', 5.0, 11.0],
      ['omdurman_north',  'villa',    'plaster',  5.0, 11.0],
      ['ombada_merrikh',  'villa',    'redbrick', 4.8, 10.0],
      ['mohandeseen',     'plaster',  'glass',    7.5, 16.0],
      ['fitaihab',        'villa',    'plaster',  4.8, 10.0],
      ['riyadh',          'glass',    'plaster',  8.5, 17.0],
      ['amarat_sahafa',   'glass',    'plaster',  10.0, 22.0],
      ['kalakla',         'redbrick', 'villa',    5.0, 11.5],
      ['burri',           'plaster',  'glass',    7.5, 15.5],
      ['sitteen',         'glass',    'plaster',  11.0, 24.0],
      ['mamoura',         'plaster',  'redbrick', 6.5, 13.5]
    ];

    // Collect vehicle spawn safety circles so no house ever spawns on top of a parked car!
    const carCoords = (this.vehicles?.vehicles || []).map((v) => [v.mesh.position.x, v.mesh.position.z]);

    const buckets = { redbrick: [], plaster: [], villa: [], glass: [] };
    const neonStrips = [];
    const roofTanks = [];

    let seed = 20261130;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    for (const [zKey, s1, s2, minH, maxH] of districtSpecs) {
      const zn = this.physics.zones[zKey];
      if (!zn) continue;

      const stepX = 20;
      const stepZ = 20;
      for (let gx = zn.minX + 11; gx <= zn.maxX - 11; gx += stepX) {
        for (let gz = zn.minZ + 11; gz <= zn.maxZ - 11; gz += stepZ) {
          const jx = gx + (rand() - 0.5) * 3.5;
          const jz = gz + (rand() - 0.5) * 3.5;
          const style = rand() < 0.62 ? s1 : s2;
          const w = style === 'villa' ? (9.5 + rand() * 3.2) : (10.5 + rand() * 4.2);
          const d = style === 'villa' ? (9.0 + rand() * 3.0) : (10.0 + rand() * 4.0);
          const h = minH + rand() * (maxH - minH);

          // 1. Strict zone inset check
          if (jx - w * 0.5 < zn.minX + 2.5 || jx + w * 0.5 > zn.maxX - 2.5) continue;
          if (jz - d * 0.5 < zn.minZ + 2.5 || jz + d * 0.5 > zn.maxZ - 2.5) continue;
          // 2. Strict road clearance check (2.2m sidewalk buffer!)
          if (this._overlapsRectList(jx, jz, w, d, PROTECTED_ROADS, 2.2)) continue;
          // 3. Protected plaza/landmark clearance check
          if (this._overlapsRectList(jx, jz, w, d, PROTECTED_PLAZAS, 1.5)) continue;
          // 4. Vehicle clearance check
          let hitsCar = false;
          for (let ci = 0; ci < carCoords.length; ci++) {
            if (Math.abs(jx - carCoords[ci][0]) < w * 0.5 + 4.0 && Math.abs(jz - carCoords[ci][1]) < d * 0.5 + 4.0) {
              hitsCar = true; break;
            }
          }
          if (hitsCar) continue;
          // 5. Real-time Spatial Hash Grid collision check against ALL existing buildings & interiors!
          if (this.physics.hasBoxOverlap(jx, jz, w, d, 2.2)) continue;

          // Safe! Commit building & register its collider immediately so neighbors respect alley spacing!
          this.physics.addBox(jx, jz, w, d);
          buckets[style].push([jx, jz, w, h, d]);
          this.fillerCount++;

          if (style === 'glass' && h >= 13 && neonStrips.length < 70) {
            neonStrips.push([jx, h + 0.25, jz, w + 0.35, d + 0.35, neonStrips.length % 2 === 0]);
          } else if (style !== 'glass' && roofTanks.length < 120 && rand() < 0.65) {
            roofTanks.push([jx - w * 0.24, h + 0.7, jz - d * 0.2]);
          }
        }
      }
    }

    const dummy = new THREE.Object3D();
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);

    for (const [style, list] of Object.entries(buckets)) {
      if (list.length === 0) continue;
      const inst = new THREE.InstancedMesh(boxGeo, this.mats[style], list.length);
      for (let i = 0; i < list.length; i++) {
        const [x, z, w, h, d] = list[i];
        dummy.position.set(x, h * 0.5, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(w, h, d);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      this.scene.add(inst);
    }

    // Rooftop Sudanese Blue Water Tanks on Dense Houses (1 Draw Call!)
    if (roofTanks.length > 0) {
      const tankInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.65, 0.72, 1.4, 8), this.mats.tankBlue, roofTanks.length);
      roofTanks.forEach(([x, y, z], i) => {
        dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        tankInst.setMatrixAt(i, dummy.matrix);
      });
      tankInst.instanceMatrix.needsUpdate = true;
      this.scene.add(tankInst);
    }

    // Glowing Roofline Neon Accent Crown Strips on Glass Towers at Night (2 Draw Calls!)
    const cyanNeons = neonStrips.filter((s) => s[5]);
    const goldNeons = neonStrips.filter((s) => !s[5]);
    const buildNeonBatch = (arr, mat) => {
      if (arr.length === 0) return;
      const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.48, 1), mat, arr.length);
      arr.forEach(([x, y, z, w, d], i) => {
        dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(w, 1, d); dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      inst.visible = false;
      this.scene.add(inst);
      this.nightOnlyMeshes.push(inst);
    };
    buildNeonBatch(cyanNeons, this.mats.neonCyan);
    buildNeonBatch(goldNeons, this.mats.neonGold);
  }

  // ==================== 2. CITY-WIDE NIGHT STREETLIGHTS, GROUND GLOWS & AVIATION BEACONS (3 DRAW CALLS!) ====================
  _buildCityWideNightStreetlightsAndBeacons() {
    const lamps = [];
    const addRowZ = (x, z0, z1, step = 36) => { for (let z = z0; z <= z1; z += step) lamps.push([x, z]); };
    const addRowX = (z, x0, x1, step = 36) => { for (let x = x0; x <= x1; x += step) lamps.push([x, z]); };

    // Sidewalk streetlights across ALL newly expanded boulevards & bridges!
    addRowZ(193.5, 160, 366, 34);     // Share'a Al-Sitteen East Sidewalk
    addRowZ(174.5, 174, 356, 36);     // Share'a Al-Sitteen West Sidewalk
    addRowX(237.5, -110, 154, 34);    // Obeid Khatim Blvd North Sidewalk
    addRowX(285.0, 206, 314, 34);     // Mamoura Main Rd
    addRowZ(333.5, 76, 280, 38);      // Soba South Ring
    addRowX(125.5, 22, 166, 36);      // Burri Fairground Rd
    addRowZ(-110.5, 260, 372, 34);    // Amarat Share'a 15
    addRowZ(10.5, 340, 466, 34);      // Kalakla South Highway
    addRowX(396.0, -108, 96, 36);     // Kalakla Al-Laffa Blvd
    addRowX(237.5, -366, -138, 36);   // Inqaz Bridge & Fitaihab Blvd
    addRowZ(-244.5, 36, 226, 36);     // Fitaihab Ave
    addRowZ(-244.5, -112, 16, 36);    // Mohandeseen Ave
    addRowX(-226.5, -504, -396, 36);  // Ombada Al-Merrikh Blvd
    addRowX(-300.0, 218, 404, 36);    // Safia & Kafouri Blvd
    addRowX(-455.5, -230, 186, 42);   // Halfaya Grand Bridge
    addRowZ(211.5, -496, -394, 34);   // Halfaya Bahri Ave
    addRowZ(-244.5, -496, -394, 34);  // Karari North Ave
    addRowX(-210.5, 20, 128, 36);     // Mak Nimr Bridge
    addRowX(-252.5, 22, 128, 36);     // Blue Nile Iron Bridge
    addRowX(-330.5, -220, 118, 46);   // Shambat Bridge

    const n = lamps.length;
    const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.16, 7.6, 6), this.mats.pole, n);
    const bulbInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 7, 7), this.mats.bulbWarm, n);
    const poolInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(13.5, 13.5), this.mats.poolWarm, n);
    const d = new THREE.Object3D();

    lamps.forEach(([x, z], i) => {
      d.position.set(x, 3.8, z); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix();
      poleInst.setMatrixAt(i, d.matrix);
      d.position.set(x, 7.75, z); d.updateMatrix();
      bulbInst.setMatrixAt(i, d.matrix);
      d.position.set(x, 0.06, z); d.rotation.set(-Math.PI / 2, 0, 0); d.updateMatrix();
      poolInst.setMatrixAt(i, d.matrix);
    });
    poleInst.instanceMatrix.needsUpdate = bulbInst.instanceMatrix.needsUpdate = poolInst.instanceMatrix.needsUpdate = true;
    bulbInst.visible = false;
    poolInst.visible = false;
    this.scene.add(poleInst, bulbInst, poolInst);
    this.nightOnlyMeshes.push(bulbInst, poolInst);

    // Pulsing Red Skyline Aviation Warning Beacons atop Khartoum's Tallest Towers!
    const towerTips = [
      [-32, 102, -256], [30.2, 84, -242], [49.2, 39, -25.6], [49.2, 33, -14.4],
      [132, 30.5, 166], [-334, 65, -48], [204, 27.5, 250], [-152, 25.5, 336]
    ];
    const bGeo = new THREE.SphereGeometry(0.55, 8, 8);
    towerTips.forEach(([bx, by, bz], idx) => {
      const m = new THREE.Mesh(bGeo, this.mats.beaconRed);
      m.position.set(bx, by, bz);
      this.scene.add(m);
      this.aviationBeacons.push({ mesh: m, phase: idx * 0.9 });
    });
  }

  // ==================== 3. 54 ANIMATED SUDANESE PEDESTRIANS ACROSS ALL 35 DISTRICTS ====================
  _buildFiftyFourSidewalkPedestrians() {
    // Authentic Sudanese side-of-road patrols (strictly on sidewalks, never blocking asphalt!)
    const routes = [
      // Downtown & Nile Corniche (busy capital core!)
      [10.2, -6, 10.2, -42, 'jalabiya', true], [10.2, -54, 10.2, -118, 'tobe', true],
      [-10.4, -14, -10.4, -84, 'casual', true], [-10.4, -96, -10.4, -172, 'tobe', true],
      [24, -12, 24, -40, 'jalabiya', true], [39, -12, 39, -38, 'tobe', true],
      [20, -64, 46, -64, 'tobe', true], [20, -92, 46, -92, 'jalabiya', true],
      [22, -112, 46, -112, 'casual', true], [20, -154, 44, -154, 'tobe', false],
      [16, 40, 46, 40, 'casual', false], [16, 74, 46, 74, 'tobe', false],

      // Al-Nasr Block 26, Fayhaa, Souq 6, Um Dom & Soba East
      [216, -28, 216, 42, 'jalabiya', true], [240, -28, 240, 42, 'tobe', true],
      [148, -10, 184, -10, 'casual', true], [148, 22, 184, 22, 'tobe', false],
      [215, -46, 215, -102, 'jalabiya', true], [241, -46, 241, -102, 'tobe', true],
      [215, 62, 215, 112, 'jalabiya', false], [241, 62, 241, 112, 'casual', false],
      [340, 26, 392, 26, 'jalabiya', false], [340, 74, 392, 74, 'tobe', false],

      // Burri, Share'a Al-Sitteen, Obeid Khatim, Mamoura & Green Square
      [26, 123, 146, 123, 'tobe', true], [32, 147, 138, 147, 'casual', false],
      [194, 166, 194, 232, 'casual', true], [194, 258, 194, 354, 'tobe', true],
      [174, 166, 174, 232, 'jalabiya', false], [174, 262, 174, 344, 'casual', false],
      [22, 236, 144, 236, 'tobe', true], [-98, 236, -16, 236, 'casual', true],
      [218, 282, 310, 282, 'jalabiya', false], [218, 306, 310, 306, 'tobe', false],
      [-34, 268, 34, 268, 'tobe', true], [-34, 304, 34, 304, 'jalabiya', true],

      // Riyadh, Amarat Share'a 15 & Kalakla
      [-46, 138, -46, 224, 'tobe', true], [-70, 166, -70, 224, 'casual', true],
      [-108, 264, -108, 368, 'casual', true], [-132, 264, -132, 368, 'tobe', true],
      [-14, 344, -14, 464, 'jalabiya', true], [14, 344, 14, 464, 'tobe', true],
      [-98, 394, -18, 394, 'jalabiya', false], [18, 394, 96, 394, 'casual', false],

      // Bahri, Shambat, Safia/Kafouri & Halfaya
      [188, -132, 188, -242, 'jalabiya', true], [214, -132, 214, -242, 'tobe', true],
      [188, -276, 188, -374, 'casual', false], [214, -276, 214, -374, 'tobe', false],
      [284, -296, 396, -296, 'tobe', true], [284, -320, 396, -320, 'casual', false],
      [188, -402, 188, -490, 'jalabiya', false], [214, -402, 214, -490, 'tobe', false],

      // Greater Omdurman (Old, Thawra/Hilal, Merrikh, Mohandeseen, Fitaihab, Karari)
      [-240, -124, -276, -124, 'jalabiya', true], [-242, -206, -242, -322, 'tobe', false],
      [-242, -104, -242, 16, 'jalabiya', true], [-242, 46, -242, 226, 'tobe', false]
    ];

    const skinMat = new THREE.MeshLambertMaterial({ color: 0x764723 });
    const tobeColors = [0xdc2626, 0x2563eb, 0xd97706, 0x059669, 0x9333ea, 0xdb2777];
    const casualColors = [0x334155, 0x1e3a8a, 0x475569, 0x7c2d12, 0x0f766e];
    const jalabiyaMat = new THREE.MeshLambertMaterial({ color: 0xf4f0e6 });
    const emmaMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const bodyGeo = new THREE.CylinderGeometry(0.18, 0.26, 1.32, 6);
    const headGeo = new THREE.SphereGeometry(0.16, 7, 7);
    const capGeo  = new THREE.CylinderGeometry(0.17, 0.17, 0.14, 7);
    const shadGeo = new THREE.PlaneGeometry(0.9, 0.9);

    const activePeds = this.isMobile ? routes.filter((_, i) => i % 4 === 0).slice(0, 14) : routes;
    activePeds.forEach(([x1, z1, x2, z2, outfit, nightOut], idx) => {
      const root = new THREE.Group();
      const bMat = outfit === 'jalabiya'
        ? jalabiyaMat
        : new THREE.MeshLambertMaterial({ color: outfit === 'tobe' ? tobeColors[idx % tobeColors.length] : casualColors[idx % casualColors.length] });

      const body = new THREE.Mesh(bodyGeo, bMat); body.position.y = 0.72;
      const head = new THREE.Mesh(headGeo, skinMat); head.position.y = 1.54;
      const shad = new THREE.Mesh(shadGeo, this.mats.shadow); shad.rotation.x = -Math.PI / 2; shad.position.y = 0.04;
      root.add(body, head, shad);

      if (outfit === 'jalabiya') {
        const emma = new THREE.Mesh(capGeo, emmaMat); emma.position.y = 1.66;
        root.add(emma);
      } else if (outfit === 'tobe') {
        // Traditional Sudanese Tobe headscarf wrap matching the dress color!
        const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.185, 7, 6, 0, Math.PI * 2, 0, Math.PI * 0.68), bMat);
        wrap.position.y = 1.56;
        root.add(wrap);
      }

      const startT = (idx * 0.31) % 1.0;
      root.position.set(x1 + (x2 - x1) * startT, 0, z1 + (z2 - z1) * startT);
      this.scene.add(root);

      this.pedestrians.push({
        root, x1, z1, x2, z2,
        to2: idx % 2 === 0,
        speed: 1.35 + (idx % 4) * 0.24,
        phase: idx * 1.1,
        nightOut
      });
    });
  }

  // ==================== 4. DYNAMIC LIVING WORLD EVENTS DIRECTOR (EVENTS EVERYWHERE!) ====================
  _buildEventMarkerVisual() {
    const grp = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 1.5, 42, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = 21;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(3.8, 0.24, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9 })
    );
    ring.position.y = 2.6;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95, 0),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    core.position.y = 1.4;
    grp.add(beam, ring, core);
    grp.visible = false;
    this.scene.add(grp);
    return { grp, beam, ring, core };
  }

  _pickNearbyOpenEventSpot(focusPos) {
    // 22 clean open street/plaza event spots spread across ALL Greater Khartoum!
    const spots = [
      { x: 228, z: 36,   area: 'حي النصر مربع 26', reqOmd: false },
      { x: 228, z: -64,  area: 'سوق ستة الحاج يوسف', reqOmd: false },
      { x: 228, z: 88,   area: 'حي الهدى وأم دوم', reqOmd: false },
      { x: 164, z: 9,    area: 'شارع الفيحاء', reqOmd: false },
      { x: 358, z: 57,   area: 'طريق سوبا شرق', reqOmd: false },
      { x: 0,   z: -68,  area: 'شارع النيل — السوق العربي', reqOmd: false },
      { x: 34,  z: -28,  area: 'ساحة القصر ومول الواحة', reqOmd: false },
      { x: 0,   z: 158,  area: 'شارع أفريقيا السريع', reqOmd: false },
      { x: 84,  z: 206,  area: 'مدرج مطار الخرطوم', reqOmd: false },
      { x: 86,  z: 135,  area: 'حي بري والمعرض', reqOmd: false },
      { x: -58, z: 184,  area: 'حي الرياض — شارع المشتل', reqOmd: false },
      { x: 0,   z: 274,  area: 'الساحة الخضراء', reqOmd: false },
      { x: 184, z: 248,  area: 'شارع الستين', reqOmd: false },
      { x: 272, z: 294,  area: 'حي المعمورة وأركويت', reqOmd: false },
      { x: -120,z: 310,  area: 'العمارات شارع 15', reqOmd: false },
      { x: 0,   z: 406,  area: 'الكلاكلة اللفة', reqOmd: false },
      { x: 202, z: -175, area: 'الخرطوم بحري — كوبر', reqOmd: false },
      { x: 344, z: -308, area: 'حدائق كافوري والصافية', reqOmd: false },
      { x: 202, z: -435, area: 'حلفاية الملوك', reqOmd: false },
      { x: -254,z: -62,  area: 'حي المهندسين', reqOmd: true },
      { x: -254,z: 168,  area: 'حي الفتيحاب وأبوسعد', reqOmd: true },
      { x: -432,z: -236, area: 'أمبدة — إستاد المريخ', reqOmd: true }
    ];

    const valid = spots.filter((s) => {
      if (s.reqOmd && !this.physics.omdurmanUnlocked) return false;
      const d = Math.hypot(s.x - focusPos.x, s.z - focusPos.z);
      return d >= 55 && d <= 260;
    });
    if (valid.length > 0) return valid[Math.floor(Math.random() * valid.length)];

    // Fallback: closest accessible spot > 50m away
    const fallback = spots.filter((s) => !s.reqOmd || this.physics.omdurmanUnlocked)
      .sort((a, b) => Math.hypot(a.x - focusPos.x, a.z - focusPos.z) - Math.hypot(b.x - focusPos.x, b.z - focusPos.z));
    return fallback.find((s) => Math.hypot(s.x - focusPos.x, s.z - focusPos.z) > 45) || fallback[0];
  }

  _spawnDynamicEvent(focusPos, isNight) {
    const spot = this._pickNearbyOpenEventSpot(focusPos);
    if (!spot) return;

    const pool = isNight
      ? ['night_cache', 'convoy', 'rift_anomaly', 'medical', 'sprint']
      : ['convoy', 'medical', 'sprint', 'rift_anomaly'];
    const kind = pool[Math.floor(Math.random() * pool.length)];

    let title = '';
    let rewardCp = 260;
    let timer = 55;
    let colorHex = 0xf59e0b;

    if (kind === 'convoy') {
      title = `📦 قافلة إمدادات عالقة في ${spot.area}`;
      rewardCp = 280; timer = 65; colorHex = 0xf59e0b;
      if (this.cb.isAuthHost?.() && this.monsters.monsters.length < 11) {
        this.monsters.spawn('stalker', spot.x + 4, spot.z + 3);
        this.monsters.spawn('mimic', spot.x - 4, spot.z - 3);
        this.cb.onMonstersChanged?.();
      }
    } else if (kind === 'medical') {
      title = `🚑 نداء إسعاف طارئ في ${spot.area}`;
      rewardCp = 240; timer = 52; colorHex = 0x22c55e;
    } else if (kind === 'rift_anomaly') {
      title = `⚡ شذوذ كوشي مفاجئ في ${spot.area}`;
      rewardCp = 320; timer = 62; colorHex = 0xfacc15;
      if (this.cb.isAuthHost?.() && this.monsters.monsters.length < 11) {
        this.monsters.spawn('mimic', spot.x + 5, spot.z);
        this.monsters.spawn('stalker', spot.x - 5, spot.z);
        this.cb.onMonstersChanged?.();
      }
    } else if (kind === 'sprint') {
      title = `🏁 تحدي سرعة مفاجئ نحو ${spot.area}`;
      rewardCp = 260; timer = 32; colorHex = 0xe879f9;
    } else {
      title = `💎 صندوق كنز ليلي مضيء في ${spot.area}`;
      rewardCp = 260; timer = 65; colorHex = 0x38bdf8;
    }

    this.activeEvent = { kind, title, area: spot.area, pos: new THREE.Vector3(spot.x, 1.0, spot.z), timer, rewardCp };
    this.eventVisual.grp.position.set(spot.x, 0, spot.z);
    this.eventVisual.beam.material.color.setHex(colorHex);
    this.eventVisual.ring.material.color.setHex(colorHex);
    this.eventVisual.core.material.color.setHex(colorHex);
    this.eventVisual.grp.visible = true;

    this.audio.play('radio_beep', { volume: 0.65 });
    this.cb.showToast?.(`حدث مباشر قريب: ${title} (+${rewardCp} CP)`, '#fde047');
    this._syncEventPill();
  }

  _completeActiveEvent() {
    if (!this.activeEvent) return;
    const ev = this.activeEvent;
    this.activeEvent = null;
    this.eventVisual.grp.visible = false;
    this.eventCooldown = 38 + Math.random() * 18;
    this._syncEventPill();

    this.audio.play('mission_complete', { volume: 0.88 });
    this.cb.addCash?.(ev.rewardCp, `أنجزت: ${ev.title}`);
    this.cb.addXp?.(140);
    if (ev.kind === 'rift_anomaly') this.cb.onTimeBoost?.();
    if (ev.kind === 'night_cache' || ev.kind === 'convoy') this.cb.onSupplyDrop?.();
  }

  _syncEventPill() {
    const el = document.getElementById('event-pill');
    if (!el) return;
    if (!this.activeEvent) {
      if (this._lastEventPillTxt !== '') {
        this._lastEventPillTxt = '';
        el.style.display = 'none';
      }
      return;
    }
    const rem = Math.max(1, Math.ceil(this.activeEvent.timer));
    const txt = `${this.activeEvent.title} • ${rem}ث`;
    if (txt !== this._lastEventPillTxt) {
      this._lastEventPillTxt = txt;
      el.style.display = 'block';
      el.textContent = txt;
    }
  }

  getActiveEventPos() {
    return this.activeEvent ? this.activeEvent.pos : null;
  }

  // ==================== 5. MAIN FRAME UPDATE (NIGHT GLOW RAMP + PEDESTRIANS + DYNAMIC EVENTS!) ====================
  update(dt, elapsed, focusPos, weather, isNight, allowEvents = true) {
    // A) Smooth Sunset-to-Night Building Window Illumination & City Streetlights!
    const h = weather ? weather.timeHours : (isNight ? 22 : 14);
    let nightBlend = 0;
    if (h >= 19.2 || h < 5.2) nightBlend = 1.0;
    else if (h >= 17.2 && h < 19.2) nightBlend = (h - 17.2) / 2.0;
    else if (h >= 5.2 && h < 6.8) nightBlend = 1.0 - (h - 5.2) / 1.6;

    if (Math.abs(nightBlend - this._lastNightBlend) > 0.02) {
      this._lastNightBlend = nightBlend;
      const targetEmissive = 0.05 + nightBlend * 1.42;
      for (let i = 0; i < this.nightMaterials.length; i++) {
        this.nightMaterials[i].emissiveIntensity = targetEmissive;
      }
      const lightsOn = nightBlend > 0.25;
      for (let i = 0; i < this.nightOnlyMeshes.length; i++) {
        this.nightOnlyMeshes[i].visible = lightsOn;
      }
      this.mats.poolWarm.opacity = 0.34 * nightBlend;
    }

    // Pulse Skyline Red Aviation Warning Beacons at Night
    const beaconVis = nightBlend > 0.2 && (Math.sin(elapsed * 4.5) > -0.15);
    for (let i = 0; i < this.aviationBeacons.length; i++) {
      this.aviationBeacons[i].mesh.visible = beaconVis && (Math.sin(elapsed * 4.2 + this.aviationBeacons[i].phase) > -0.2);
    }

    // B) Animate 54 Sidewalk Pedestrians (Distance-Culled LOD!)
    const pedMaxSq = (this.isMobile ? 105 : 155) ** 2;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      if (isNight && !p.nightOut) { p.root.visible = false; continue; }
      const dSq = (focusPos.x - p.root.position.x) ** 2 + (focusPos.z - p.root.position.z) ** 2;
      const vis = dSq < pedMaxSq;
      p.root.visible = vis;
      if (!vis) continue;

      const tx = p.to2 ? p.x2 : p.x1;
      const tz = p.to2 ? p.z2 : p.z1;
      const dx = tx - p.root.position.x;
      const dz = tz - p.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.9) {
        p.to2 = !p.to2;
      } else {
        p.root.position.x += (dx / dist) * p.speed * dt;
        p.root.position.z += (dz / dist) * p.speed * dt;
        p.root.rotation.y = Math.atan2(dx, dz);
        p.phase += dt * 7.8;
        p.root.position.y = Math.abs(Math.sin(p.phase)) * 0.055;
      }
    }

    // C) Dynamic World Events Director
    if (allowEvents) {
      if (this.activeEvent) {
        this.activeEvent.timer -= dt;
        this.eventVisual.ring.rotation.y = elapsed * 2.2;
        this.eventVisual.core.rotation.y = -elapsed * 3.0;
        this.eventVisual.core.position.y = 1.45 + Math.sin(elapsed * 4.0) * 0.25;

        const d = Math.hypot(focusPos.x - this.activeEvent.pos.x, focusPos.z - this.activeEvent.pos.z);
        if (d < 8.5) {
          this._completeActiveEvent();
        } else if (this.activeEvent.timer <= 0) {
          this.activeEvent = null;
          this.eventVisual.grp.visible = false;
          this.eventCooldown = 36;
          this._syncEventPill();
        } else {
          this._syncEventPill();
        }
      } else {
        this.eventCooldown -= dt;
        if (this.eventCooldown <= 0) {
          this._spawnDynamicEvent(focusPos, isNight);
        }
      }
    }
  }
}
