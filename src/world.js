import * as THREE from 'three';
import { createNileWaterMaterial } from './graphics.js';
import { makeArabicSignTexture } from './khartoumRealism.js';

let _mobileTexMode = false;
function loadTex(loader, path, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = loader.load(path);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function loadAllTextures(isLightGpu = false) {
  _mobileTexMode = !!isLightGpu;
  const loader = new THREE.TextureLoader();
  return {
    asphaltAlbedo: loadTex(loader, '/textures/asphalt_albedo.jpg', { repeatX: 1, repeatY: 34, srgb: true }),
    asphaltNormal: loadTex(loader, '/textures/asphalt_normal.png', { repeatX: 1, repeatY: 34, srgb: false }),
    asphaltRough:  loadTex(loader, '/textures/asphalt_roughness.jpg', { repeatX: 1, repeatY: 34, srgb: false }),
    bridgeAlbedo:  loadTex(loader, '/textures/asphalt_albedo.jpg', { repeatX: 1, repeatY: 12, srgb: true }),
    sandGround:    loadTex(loader, '/textures/sand_ground.jpg', { repeatX: 7, repeatY: 7, srgb: true }),
    kushStone:     loadTex(loader, '/textures/kush_stone.jpg', { repeatX: 1, repeatY: 3, srgb: true }),
    omdurmanClay:  loadTex(loader, '/textures/omdurman_clay.jpg', { repeatX: 3, repeatY: 2, srgb: true }),
    uniFacade:     loadTex(loader, '/textures/university_facade.jpg', { repeatX: 3, repeatY: 1, srgb: true }),
    curbAlbedo:    loadTex(loader, '/textures/curb_albedo.jpg', { repeatX: 60, repeatY: 1, srgb: true }),
    bldg1Albedo:   loadTex(loader, '/textures/building_albedo_1.jpg', { srgb: true }),
    bldg1Emissive: loadTex(loader, '/textures/building_emissive_1.jpg', { srgb: true }),
    bldg2Albedo:   loadTex(loader, '/textures/building_albedo_2.jpg', { srgb: true }),
    bldg2Emissive: loadTex(loader, '/textures/building_emissive_2.jpg', { srgb: true }),
    bldgNormal:    loadTex(loader, '/textures/building_normal.png', { srgb: false }),
    signBaqala:    loadTex(loader, '/textures/sign_baqala.jpg', { srgb: true }),
    signSouq:      loadTex(loader, '/textures/sign_souq.jpg', { srgb: true }),
    signMugran:    loadTex(loader, '/textures/sign_mugran.jpg', { srgb: true }),
    signPharmacy:  loadTex(loader, '/textures/sign_pharmacy.jpg', { srgb: true }),
    signTuti:      loadTex(loader, '/textures/sign_tuti.jpg', { srgb: true }),
    signMuseum:    loadTex(loader, '/textures/sign_museum.jpg', { srgb: true }),
    signTutiIsl:   loadTex(loader, '/textures/sign_tuti_island.jpg', { srgb: true }),
    signUniversity:loadTex(loader, '/textures/sign_university.jpg', { srgb: true }),
    signBurjPlaza: loadTex(loader, '/textures/sign_burj_plaza.jpg', { srgb: true }),
    signOmdurman:  loadTex(loader, '/textures/sign_omdurman.jpg', { srgb: true }),
    signManshiya:  loadTex(loader, '/textures/sign_manshiya.jpg', { srgb: true }),
    signEastHosp:  loadTex(loader, '/textures/sign_east_hosp.jpg', { srgb: true }),
    signAlnasr:    loadTex(loader, '/textures/sign_alnasr.jpg', { srgb: true }),
    signSouq6:     loadTex(loader, '/textures/sign_souq6.jpg', { srgb: true }),
    signUmdom:     loadTex(loader, '/textures/sign_umdom.jpg', { srgb: true }),
    burjAlbedo:    loadTex(loader, '/textures/burj_albedo.jpg', { repeatX: 3, repeatY: 4, srgb: true }),
    burjEmissive:  loadTex(loader, '/textures/burj_emissive.jpg', { repeatX: 3, repeatY: 4, srgb: true }),
    nileNormal:    loadTex(loader, '/textures/nile_normal.png', { repeatX: 28, repeatY: 36, srgb: false }),
    monsterAlbedo: loadTex(loader, '/textures/monster_flesh_albedo.jpg', { srgb: true }),
    monsterNormal: loadTex(loader, '/textures/monster_flesh_normal.png', { srgb: false }),
    bossAlbedo:    loadTex(loader, '/textures/boss_albedo.jpg', { srgb: true }),
    bossEmissive:  loadTex(loader, '/textures/boss_emissive.jpg', { srgb: true }),
    gunMetal:      loadTex(loader, '/textures/gun_metal.jpg', { srgb: true }),
    gunWood:       loadTex(loader, '/textures/gun_wood.jpg', { srgb: true }),
    gunKushGold:   loadTex(loader, '/textures/gun_kush_gold.jpg', { srgb: true }),
    signJabana:    loadTex(loader, '/textures/sign_jabana.jpg', { srgb: true }),
    signShai:      loadTex(loader, '/textures/sign_shai.jpg', { srgb: true }),
    courtyardTile: loadTex(loader, '/textures/courtyard_tile.jpg', { repeatX: 6, repeatY: 6, srgb: true }),
    housePlaster:  loadTex(loader, '/textures/house_plaster.jpg', { repeatX: 2, repeatY: 1, srgb: true }),
    rugSudan:      loadTex(loader, '/textures/rug_sudan.jpg', { srgb: true }),
    signSafehouse: loadTex(loader, '/textures/sign_safehouse.jpg', { srgb: true }),
    glowGold:      loadTex(loader, '/textures/glow_gold.png', { srgb: true }),
    glowRed:       loadTex(loader, '/textures/glow_red.png', { srgb: true }),
    glowCyan:      loadTex(loader, '/textures/glow_cyan.png', { srgb: true }),
    glowGreen:     loadTex(loader, '/textures/glow_green.png', { srgb: true }),
    smokePuff:     loadTex(loader, '/textures/smoke_puff.png', { srgb: true }),
    bulletHole:    loadTex(loader, '/textures/bullet_hole.png', { srgb: true })
  };
}

export function applyKhartoumEnvironment(renderer, scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x091022);

  const riftStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 6),
    new THREE.MeshBasicMaterial({ color: 0xffb84d, side: THREE.DoubleSide })
  );
  riftStrip.position.set(-10, 14, -22);
  riftStrip.lookAt(0, 0, 0);
  envScene.add(riftStrip);

  const moonFill = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 12), new THREE.MeshBasicMaterial({ color: 0x3b5998 }));
  moonFill.position.set(16, 20, 14);
  envScene.add(moonFill);

  const lampMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  [[-12, 4, -8], [12, 4, -8], [-12, 4, 8], [12, 4, 8]].forEach(([x, y, z]) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 8), lampMat);
    s.position.set(x, y, z);
    envScene.add(s);
  });

  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();
}

export function addGlowSprite(parent, tex, scale, x, y, z) {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  sp.scale.set(scale, scale, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
  return sp;
}

export function buildKhartoumWorld(scene, physics, tex, isMobile = false) {
  const animRefs = {
    riftGroup: null,
    dustPoints: null,
    nileNormal: tex.nileNormal,
    nileUniforms: null,
    worldHitMeshes: [],
    starsPoints: null,
    allLamps: [],
    flickerLamps: [],
    mugranGate: null,
    bridgeGate: null,
    omdGate: null,
    waypointBeam: null,
    beacon: null,
    skyBeam: null,
    omdBeacon: null,
    omdSkyBeam: null,
    mugranTerminal: null,
    makNimrGate: null,
    shambatGate: null,
    airportRadar: null,
    airportRadarDish: null,
    sobaConsole: null,
    bahriCore: null,
    sahaBeacon: null,
    sahaSkyBeam: null,
    stadiumBeacon: null,
    stadiumSkyBeam: null
  };

  // ==================== 1. STARS & GOLDEN DIMENSIONAL RIFT OVER BURJ AL-FATEH ====================
  const starGeo = new THREE.BufferGeometry();
  const starCount = isMobile ? 750 : 1300;
  const starArr = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starArr[i * 3] = -110 + (Math.random() - 0.5) * 720;
    starArr[i * 3 + 1] = 32 + Math.random() * 175;
    starArr[i * 3 + 2] = -90 + (Math.random() - 0.5) * 720;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starArr, 3));
  const starsPts = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffebd0, size: 0.9, transparent: true, opacity: 0.85 }));
  scene.add(starsPts);
  animRefs.starsPoints = starsPts;

  // Golden Dimensional Rift hovering directly above Burj Al-Fateh (-32, 82, -256)
  const rift = new THREE.Group();
  rift.position.set(-32, 82, -256);
  const coreTear = new THREE.Mesh(new THREE.PlaneGeometry(92, 2.8), new THREE.MeshBasicMaterial({ color: 0xfff9e2 }));
  coreTear.rotation.z = 0.18;
  rift.add(coreTear);
  addGlowSprite(rift, tex.glowGold, 138, 0, 0, -1);
  addGlowSprite(rift, tex.glowGold, 76, -32, -6, -1);
  addGlowSprite(rift, tex.glowGold, 76, 32, 6, -1);
  scene.add(rift);
  animRefs.riftGroup = rift;

  // ==================== 2. DISTRICT 1: GRAND NILE STREET (306m Long: z = 96 to -210) ====================
  const roadMat = new THREE.MeshStandardMaterial({
    map: tex.asphaltAlbedo,
    normalMap: tex.asphaltNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: tex.asphaltRough,
    roughness: 1.0,
    metalness: 0.28,
    envMapIntensity: 1.4
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(16, 310), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -57);
  road.receiveShadow = true;
  scene.add(road);
  animRefs.worldHitMeshes.push(road);
  roadMat.userData = { keepGlossy: true };
  animRefs.roadMat = roadMat;

  const walkMat = new THREE.MeshStandardMaterial({ color: 0x262933, roughness: 0.86 });
  const curbMat = new THREE.MeshStandardMaterial({ map: tex.curbAlbedo, roughness: 0.72 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x303440, roughness: 0.88 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x454e5e, roughness: 0.42, metalness: 0.72 });

  // Corniche Sidewalk & Wall split cleanly around Tuti Bridge (-158..-142) and stopping before Al-Mugran Plaza (-196)
  const addCornicheSegment = (zStart, zEnd) => {
    const len = Math.abs(zEnd - zStart);
    const cz = (zStart + zEnd) * 0.5;
    const walk = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, len), walkMat);
    walk.position.set(-10.2, 0.12, cz);
    walk.receiveShadow = true;
    scene.add(walk);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, len), curbMat);
    curb.position.set(-7.6, 0.13, cz);
    scene.add(curb);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.05, len), wallMat);
    wall.position.set(-12.6, 0.55, cz);
    scene.add(wall);
  };
  addCornicheSegment(95, -141);
  addCornicheSegment(-159, -195);

  // South Nile Street opens directly onto Africa Street Highway -> Airport, Riyadh & Green Square!

  // ==================== 3. MASSIVE GLSL ANIMATED NILE RIVER (Surrounding All Bridges & Islands) ====================
  const nileWater = createNileWaterMaterial(isMobile);
  animRefs.nileUniforms = nileWater.uniforms;
  // Subdivided 24x24 & dropped to y=-2.85 so water NEVER z-fights or bleeds through ground slabs on mobile GPUs!
  const nile = new THREE.Mesh(new THREE.PlaneGeometry(2200, 1850, 24, 24), nileWater.material);
  nile.rotation.x = -Math.PI / 2;
  nile.position.set(-20, -2.85, -40);
  nile.userData = { neverCull: true };
  scene.add(nile);

  // ==================== 4. DISTRICT 2: UNIVERSITY OF KHARTOUM — SCIENCE CAMPUS (x: 10..56, z: 30..92) ====================
  const uniFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(50, 66),
    new THREE.MeshStandardMaterial({ map: tex.courtyardTile, roughness: 0.82, metalness: 0.06 })
  );
  uniFloor.rotation.x = -Math.PI / 2;
  uniFloor.position.set(33, 0.02, 61);
  uniFloor.receiveShadow = true;
  scene.add(uniFloor);

  const uniMat = new THREE.MeshStandardMaterial({ map: tex.uniFacade, color: 0xb8523d, roughness: 0.84, metalness: 0.05 });
  const uniTrimMat = new THREE.MeshStandardMaterial({ color: 0xe9e1cf, roughness: 0.72 });
  // Authentic University of Khartoum Red-Brick Science Hall with Classical Arched Colonnade (البواكي)!
  const uniHall = new THREE.Mesh(new THREE.BoxGeometry(10, 14, 58), uniMat);
  uniHall.position.set(59, 7, 61);
  uniHall.castShadow = true;
  uniHall.receiveShadow = true;
  scene.add(uniHall);
  animRefs.worldHitMeshes.push(uniHall);
  physics.addBox(59, 61, 10, 58);

  const uniGroup = new THREE.Group();
  const uniCornice = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.0, 59.5), uniTrimMat);
  uniCornice.position.set(58.2, 14.3, 61);
  // Authentic University of Khartoum Sloped Red-Brick Roof + Iconic Central Clock Tower & Belfry Cupola!
  const uniRoofPitch = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 7.6, 58, 4), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.85 }));
  uniRoofPitch.rotation.x = Math.PI / 2;
  uniRoofPitch.rotation.y = Math.PI / 4;
  uniRoofPitch.scale.set(1.0, 1.0, 0.45);
  uniRoofPitch.position.set(59, 15.8, 61);

  const clockTower = new THREE.Group();
  clockTower.position.set(56.5, 14, 61);
  const ctShaft = new THREE.Mesh(new THREE.BoxGeometry(5.2, 9.5, 5.2), uniMat); ctShaft.position.y = 4.75;
  const ctCornice = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.6, 5.8), uniTrimMat); ctCornice.position.y = 9.6;
  const ctCupola = new THREE.Mesh(new THREE.SphereGeometry(2.3, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), uniTrimMat); ctCupola.position.y = 9.9;
  const ctSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 3.2, 6), new THREE.MeshBasicMaterial({ color: 0xffc857 })); ctSpire.position.y = 13.4;
  const faceMat = new THREE.MeshBasicMaterial({ color: 0xfefce8 });
  const rimMatC = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  [[-2.68, 0], [2.68, 0], [0, -2.68], [0, 2.68]].forEach(([fx, fz]) => {
    const cf = new THREE.Mesh(new THREE.CircleGeometry(1.15, 16), faceMat);
    cf.position.set(fx, 6.2, fz);
    if (fx !== 0) cf.rotation.y = fx < 0 ? -Math.PI / 2 : Math.PI / 2;
    else if (fz < 0) cf.rotation.y = Math.PI;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.04), rimMatC);
    hand.position.set(0, 0.22, 0.03);
    cf.add(hand);
    clockTower.add(cf);
  });
  clockTower.add(ctShaft, ctCornice, ctCupola, ctSpire);
  uniGroup.add(uniCornice, uniRoofPitch, clockTower);
  // Classical Two-Story Bawaki (Arched Colonnade Piers along West Campus Facade!)
  const pierInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 13.6, 1.0), uniTrimMat, 12);
  const archInst = new THREE.InstancedMesh(new THREE.TorusGeometry(2.1, 0.35, 6, 12, Math.PI), uniTrimMat, 22);
  const uDum = new THREE.Object3D();
  for (let i = 0; i < 12; i++) {
    const pz = 35 + i * 4.72;
    uDum.position.set(53.4, 6.8, pz);
    uDum.rotation.set(0, 0, 0);
    uDum.updateMatrix();
    pierInst.setMatrixAt(i, uDum.matrix);
    if (i < 11) {
      uDum.rotation.set(0, Math.PI / 2, 0);
      uDum.position.set(53.4, 4.2, pz + 2.36); uDum.updateMatrix();
      archInst.setMatrixAt(i * 2, uDum.matrix);
      uDum.position.set(53.4, 10.6, pz + 2.36); uDum.updateMatrix();
      archInst.setMatrixAt(i * 2 + 1, uDum.matrix);
    }
  }
  pierInst.instanceMatrix.needsUpdate = true;
  archInst.instanceMatrix.needsUpdate = true;
  uniGroup.add(pierInst, archInst);
  scene.add(uniGroup);

  // North & South Campus Wing Walls
  const uniNorth = new THREE.Mesh(new THREE.BoxGeometry(46, 9, 8), uniMat);
  uniNorth.position.set(35, 4.5, 26);
  scene.add(uniNorth);
  physics.addBox(35, 26, 46, 8);
  const uniSouth = new THREE.Mesh(new THREE.BoxGeometry(46, 9, 8), uniMat);
  uniSouth.position.set(35, 4.5, 96);
  scene.add(uniSouth);
  physics.addBox(35, 96, 46, 8);

  // Science Campus Entrance Archway + Nameplate Sign (x=12.4, z=61)
  const uniArchL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6.2, 1.2), wallMat); uniArchL.position.set(12.4, 3.1, 49);
  const uniArchR = uniArchL.clone(); uniArchR.position.z = 73;
  const uniSign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.2), new THREE.MeshBasicMaterial({ map: tex.signUniversity }));
  uniSign.rotation.y = -Math.PI / 2;
  uniSign.position.set(12.2, 5.4, 61);
  scene.add(uniArchL, uniArchR, uniSign);

  // Central Campus Stone Monument & Research Dish (x=34, z=61)
  const uniDishBase = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 1.2, 12), wallMat);
  uniDishBase.position.set(34, 0.6, 61);
  const uniDishPole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 5.5, 8), steelMat);
  uniDishPole.position.set(34, 3.6, 61);
  const uniDishBowl = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), steelMat);
  uniDishBowl.position.set(34, 6.6, 61);
  uniDishBowl.rotation.x = 0.65;
  scene.add(uniDishBase, uniDishPole, uniDishBowl);
  physics.addBox(34, 61, 4.4, 4.4);

  // ==================== 5. DISTRICT 3: SOUQ AL-ARABI PLAZA (x: 10..53, z: -50..-122) ====================
  const souqFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 78),
    new THREE.MeshStandardMaterial({ map: tex.asphaltAlbedo, normalMap: tex.asphaltNormal, roughness: 0.8, metalness: 0.12 })
  );
  souqFloor.rotation.x = -Math.PI / 2;
  souqFloor.position.set(31, 0.02, -86);
  souqFloor.receiveShadow = true;
  scene.add(souqFloor);

  // ==================== 6. DISTRICT 4: NATIONAL MUSEUM & KUSHITE OBELISK (x: 10..48, z: -142..-196) ====================
  const museumFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 60),
    new THREE.MeshStandardMaterial({ map: tex.sandGround, roughness: 0.88, metalness: 0.05 })
  );
  museumFloor.rotation.x = -Math.PI / 2;
  museumFloor.position.set(29, 0.03, -169);
  museumFloor.receiveShadow = true;
  scene.add(museumFloor);

  const kushMat = new THREE.MeshStandardMaterial({ map: tex.kushStone, roughness: 0.78, metalness: 0.08 });
  const obelisk = new THREE.Group();
  obelisk.position.set(36, 0, -170);
  const obBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 4.2), kushMat); obBase.position.y = 0.7;
  const obShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.25, 13.5, 4), kushMat); obShaft.position.y = 8.1; obShaft.rotation.y = Math.PI / 4;
  const obTip = new THREE.Mesh(new THREE.ConeGeometry(0.92, 2.2, 4), new THREE.MeshStandardMaterial({ color: 0xf5b942, metalness: 0.85, roughness: 0.25 }));
  obTip.position.y = 15.9; obTip.rotation.y = Math.PI / 4;
  obelisk.add(obBase, obShaft, obTip);
  addGlowSprite(obelisk, tex.glowGold, 8.5, 0, 16.5, 0);
  scene.add(obelisk);
  physics.addBox(36, -170, 4.2, 4.2);

  [[20, -152], [20, -186], [42, -152], [42, -186]].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 8.5, 10), kushMat);
    col.position.set(cx, 4.25, cz);
    scene.add(col);
    physics.addBox(cx, cz, 1.6, 1.6);
  });

  const musSign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.2), new THREE.MeshBasicMaterial({ map: tex.signMuseum }));
  musSign.rotation.y = -Math.PI / 2;
  musSign.position.set(12.2, 5.2, -169);
  scene.add(musSign);

  // ==================== 7. DISTRICT 5: AL-MUGRAN & BURJ AL-FATEH GRAND PLAZA (x: -56..16, z: -268..-196) ====================
  const mugranFloor = new THREE.Mesh(
    new THREE.BoxGeometry(76, 1.4, 76),
    new THREE.MeshStandardMaterial({ map: tex.courtyardTile, roughness: 0.72, metalness: 0.14 })
  );
  mugranFloor.position.set(-20, -0.69, -232);
  mugranFloor.receiveShadow = true;
  scene.add(mugranFloor);

  // Unlockable North Checkpoint Laser Gate leading to Al-Mugran & Burj Al-Fateh (z = -196.5)
  const mGate = new THREE.Group();
  mGate.position.set(0, 0, -196.5);
  const mgP1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.8, 0.8), steelMat); mgP1.position.set(-10.5, 2.4, 0);
  const mgP2 = mgP1.clone(); mgP2.position.x = 10.5;
  const mgBar = new THREE.Mesh(
    new THREE.PlaneGeometry(20.5, 3.6),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.36, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  mgBar.position.set(0, 2.1, 0);
  const mgSign = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.0), new THREE.MeshBasicMaterial({ map: tex.signBurjPlaza }));
  mgSign.position.set(0, 4.9, 0.4);
  mGate.add(mgP1, mgP2, mgBar, mgSign);
  scene.add(mGate);
  animRefs.mugranGate = mGate;

  // ICONIC BURJ AL-FATEH (Corinthia Hotel) standing right on the Grand Plaza (-32, 0, -256)!
  const burj = new THREE.Group();
  burj.position.set(-32, 0, -256);
  const burjBody = new THREE.Mesh(
    new THREE.SphereGeometry(17.5, 28, 22),
    new THREE.MeshStandardMaterial({
      map: tex.burjAlbedo,
      emissiveMap: tex.burjEmissive,
      emissive: new THREE.Color(0xffbe4d),
      emissiveIntensity: 1.15,
      roughness: 0.14,
      metalness: 0.9,
      envMapIntensity: 1.6
    })
  );
  burjBody.scale.set(1.06, 3.3, 0.56);
  burjBody.position.y = 35;
  burj.add(burjBody);

  // Grand Stepped Marble Podium, Curved Glass Lobby Atrium & Vertical Structural Fins (Authentic Corinthia!)
  const podium1 = new THREE.Mesh(new THREE.CylinderGeometry(21, 22.5, 2.2, 24), new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.55 }));
  podium1.position.y = 1.1;
  const podium2 = new THREE.Mesh(new THREE.CylinderGeometry(16, 17.5, 3.8, 24), new THREE.MeshStandardMaterial({ color: 0x163856, roughness: 0.14, metalness: 0.9 }));
  podium2.position.y = 4.0;
  const lobbyCanopy = new THREE.Mesh(new THREE.BoxGeometry(16, 0.65, 8.5), steelMat);
  lobbyCanopy.position.set(0, 5.2, 13.5);
  const lobbyRim = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.22, 8.8), new THREE.MeshBasicMaterial({ color: 0xffc452 }));
  lobbyRim.position.set(0, 5.6, 13.5);
  burj.add(podium1, podium2, lobbyCanopy, lobbyRim);

  // Authentic Corinthia Hotel (برج الفاتح) Horizontal Floor Bands + Criss-Crossing Steel Diagrid Fins & Golden Crown!
  const ribMat = new THREE.MeshBasicMaterial({ color: 0xffc452 });
  const diagMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, metalness: 0.92, roughness: 0.18 });
  for (let y = 12; y <= 82; y += 6.5) {
    const rf = Math.sin(((y + 8) / 104) * Math.PI);
    if (rf < 0.18) continue;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(17.9 * rf, 0.26, 8, 28), ribMat);
    ring.rotation.x = Math.PI / 2;
    ring.scale.set(1.06, 0.56, 1);
    ring.position.y = y;
    burj.add(ring);
  }
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.TorusGeometry(18.0, 0.28, 6, 26), diagMat);
    fin.scale.set(1.06, 3.3, 0.56);
    fin.position.y = 35;
    fin.rotation.y = ang;
    burj.add(fin);
  }
  const burjSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.55, 14, 8), diagMat);
  burjSpire.position.y = 95;
  burj.add(burjSpire);
  addGlowSprite(burj, tex.glowGold, 26, 0, 92, 0);
  scene.add(burj);
  physics.addBox(-32, -256, 22, 16);

  // Mission 9/10 Al-Mugran Final Pulse Terminal in front of Burj Al-Fateh (-20, 0, -222)
  const mtGroup = new THREE.Group();
  mtGroup.position.set(-20, 0, -222);
  const mtBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 1.3, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.28 }));
  mtBase.position.y = 0.65;
  const mtOrb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  mtOrb.position.y = 2.0;
  const mtGlow = addGlowSprite(mtGroup, tex.glowCyan, 4.8, 0, 2.0, 0);
  mtGroup.add(mtBase, mtOrb);
  scene.add(mtGroup);
  physics.addBox(-20, -222, 2.4, 2.4);
  animRefs.mugranTerminal = {
    type: 'mugran_terminal',
    pos: new THREE.Vector3(-20, 1.4, -222),
    orb: mtOrb,
    orbGlow: mtGlow,
    label: 'إطلاق نبضة إغلاق الصدع (المقرن)',
    collected: false
  };

  // ==================== 8. DISTRICT 6: TUTI SUSPENSION BRIDGE & TUTI ISLAND ====================
  const bridgeMat = new THREE.MeshStandardMaterial({ map: tex.bridgeAlbedo, roughness: 0.55, metalness: 0.22 });
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(102, 0.4, 16.6), bridgeMat);
  bridgeDeck.position.set(-60, -0.19, -150);
  bridgeDeck.receiveShadow = true;
  scene.add(bridgeDeck);

  const glowCableMat = new THREE.MeshBasicMaterial({ color: 0xffbc4c });
  [-158.2, -141.8].forEach((bz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(100, 1.25, 0.55), steelMat);
    rail.position.set(-60, 0.65, bz);
    scene.add(rail);
  });

  [-38, -82].forEach((px) => {
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 29, 2.0), steelMat); p1.position.set(px, 14.5, -158.4);
    const p2 = p1.clone(); p2.position.z = -141.6;
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 18.4), steelMat); bar1.position.set(px, 27, -150);
    const bar2 = bar1.clone(); bar2.position.y = 17.5;
    scene.add(p1, p2, bar1, bar2);
    addGlowSprite(scene, tex.glowGold, 9.5, px, 29.5, -150);
  });

  [-158.4, -141.6].forEach((cz) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const x = -108 + (i / 24) * 96;
      let y;
      if (x < -82) y = 3.5 + Math.pow((x + 108) / 26, 1.7) * 24;
      else if (x > -38) y = 3.5 + Math.pow((-12 - x) / 26, 1.7) * 24;
      else y = 7.5 + Math.pow((x + 60) / 22, 2) * 20;
      pts.push(new THREE.Vector3(x, y, cz));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.25, 6, false), glowCableMat));
  });

  // Unlockable Checkpoint Gate at Tuti Bridge Entrance (x = -12.2, z = -150)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(-12.2, 0, -150);
  const gPost1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.6, 0.8), steelMat); gPost1.position.set(0, 2.3, -7.8);
  const gPost2 = gPost1.clone(); gPost2.position.z = 7.8;
  const gBarrier = new THREE.Mesh(
    new THREE.PlaneGeometry(15.2, 3.6),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.36, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  gBarrier.rotation.y = Math.PI / 2;
  gBarrier.position.set(0, 2.1, 0);
  const gSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.7), new THREE.MeshBasicMaterial({ map: tex.signTuti }));
  gSign.rotation.y = Math.PI / 2;
  gSign.position.set(0.5, 4.6, 0);
  gateGroup.add(gPost1, gPost2, gBarrier, gSign);
  scene.add(gateGroup);
  animRefs.bridgeGate = gateGroup;

  // Tuti Island Arena (x: -162..-102, z: -184..-116)
  const tutiGround = new THREE.Mesh(
    new THREE.BoxGeometry(62, 1.6, 74),
    new THREE.MeshStandardMaterial({ map: tex.sandGround, roughness: 0.9, metalness: 0.04 })
  );
  tutiGround.position.set(-134, -0.82, -150);
  tutiGround.receiveShadow = true;
  scene.add(tutiGround);

  const tutiSign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.2), new THREE.MeshBasicMaterial({ map: tex.signTutiIsl }));
  tutiSign.rotation.y = Math.PI / 2;
  tutiSign.position.set(-108.5, 5.2, -150);
  scene.add(tutiSign);

  [[-124, -134], [-124, -166], [-146, -138], [-146, -162]].forEach(([bx, bz]) => {
    const cover = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.3, 1.0), wallMat);
    cover.position.set(bx, 0.65, bz);
    scene.add(cover);
    physics.addBox(bx, bz, 3.6, 1.1);
  });

  // Tuti Island Main Beacon Tower (-148, 0, -150)
  const buildBeacon = (bx, bz, label) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 1.6, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.28 }));
    base.position.y = 0.8;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 7.5, 8), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.25 }));
    mast.position.y = 4.9;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 14), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    orb.position.y = 8.9;
    const orbGlow = addGlowSprite(bg, tex.glowRed, 10.5, 0, 8.9, 0);
    const skyBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 1.8, 165, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffcf6e, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    skyBeam.position.y = 86;
    skyBeam.visible = false;
    bg.add(base, mast, orb, skyBeam);
    scene.add(bg);
    physics.addBox(bx, bz, 3.2, 3.2);
    return {
      beacon: { pos: new THREE.Vector3(bx, 1.5, bz), orb, orbGlow, label, collected: false },
      skyBeam
    };
  };

  const tutiB = buildBeacon(-138, -132, 'تفعيل محطة إرسال جزيرة توتي');
  animRefs.beacon = { ...tutiB.beacon, type: 'beacon' };
  animRefs.skyBeam = tutiB.skyBeam;

  // ==================== 9. DISTRICT 7: OLD OMDURMAN BRIDGE & HISTORIC OMDURMAN PLAZA ====================
  // Driveable Old Omdurman Steel Truss Bridge spanning x: -158 to -228 at z = -150
  const omdDeck = new THREE.Mesh(new THREE.BoxGeometry(78, 0.4, 16.6), bridgeMat);
  omdDeck.position.set(-193, -0.19, -150);
  omdDeck.receiveShadow = true;
  scene.add(omdDeck);

  [-158.2, -141.8].forEach((bz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(74, 1.4, 0.55), steelMat);
    rail.position.set(-193, 0.72, bz);
    scene.add(rail);
    // Steel Truss Arches along Old Omdurman Bridge
    for (let tx = -222; tx <= -166; tx += 14) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.2, 0.6), steelMat);
      post.position.set(tx, 3.1, bz);
      scene.add(post);
    }
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(70, 0.55, 0.6), steelMat);
    topBeam.position.set(-193, 6.2, bz);
    scene.add(topBeam);
  });

  // Unlockable West Gate on Tuti Island leading to Omdurman Bridge (x = -160.5, z = -150)
  const oGate = new THREE.Group();
  oGate.position.set(-160.5, 0, -150);
  const og1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.6, 0.8), steelMat); og1.position.set(0, 2.3, -7.8);
  const og2 = og1.clone(); og2.position.z = 7.8;
  const ogBar = new THREE.Mesh(
    new THREE.PlaneGeometry(15.2, 3.6),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.36, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  ogBar.rotation.y = Math.PI / 2;
  ogBar.position.set(0, 2.1, 0);
  oGate.add(og1, og2, ogBar);
  scene.add(oGate);
  animRefs.omdGate = oGate;

  // Historic Old Omdurman Plaza Ground (x: -286..-222, z: -186..-114)
  const omdGround = new THREE.Mesh(
    new THREE.BoxGeometry(68, 1.6, 76),
    new THREE.MeshStandardMaterial({ map: tex.sandGround, roughness: 0.92, metalness: 0.04 })
  );
  omdGround.position.set(-254, -0.82, -150);
  omdGround.receiveShadow = true;
  scene.add(omdGround);

  // Historic Clay-Brick Walls, Arched Gate & Iconic Domed Landmark in Old Omdurman!
  const clayMat = new THREE.MeshStandardMaterial({ map: tex.omdurmanClay, roughness: 0.9, metalness: 0.03 });
  const omdNorthWall = new THREE.Group();
  const onwL = new THREE.Mesh(new THREE.BoxGeometry(18, 7.5, 4), clayMat); onwL.position.set(-277, 3.75, -187);
  const onwR = new THREE.Mesh(new THREE.BoxGeometry(18, 7.5, 4), clayMat); onwR.position.set(-231, 3.75, -187);
  omdNorthWall.add(onwL, onwR);
  const omdSouthWall = new THREE.Group();
  const oswL = new THREE.Mesh(new THREE.BoxGeometry(18, 7.5, 4), clayMat); oswL.position.set(-277, 3.75, -113);
  const oswR = new THREE.Mesh(new THREE.BoxGeometry(18, 7.5, 4), clayMat); oswR.position.set(-231, 3.75, -113);
  omdSouthWall.add(oswL, oswR);
  const omdWestWall  = new THREE.Mesh(new THREE.BoxGeometry(6, 9.5, 76), clayMat);  omdWestWall.position.set(-289, 4.75, -150);
  scene.add(omdNorthWall, omdSouthWall, omdWestWall);
  animRefs.worldHitMeshes.push(omdNorthWall, omdSouthWall, omdWestWall);

  // Authentic Al-Mahdi Tomb Landmark (قبة المهدي) — Octagonal Whitewashed Base + Fluted Silver-Cream Conical Cupola!
  const mahdi = new THREE.Group();
  mahdi.position.set(-302, 0, -150);
  const mahdiWhite = new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: 0.68 });
  const mahdiSilver = new THREE.MeshStandardMaterial({ color: 0xd7dce3, roughness: 0.35, metalness: 0.55 });
  const mahdiBase = new THREE.Mesh(new THREE.BoxGeometry(18, 9.5, 18), mahdiWhite); mahdiBase.position.y = 4.75;
  const mahdiOct = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.5, 4.5, 8), mahdiWhite); mahdiOct.position.y = 11.7;
  const mahdiDome = new THREE.Mesh(new THREE.ConeGeometry(8.4, 18.5, 12), mahdiSilver); mahdiDome.position.y = 23.0;
  const mahdiRing = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.32, 6, 16), new THREE.MeshBasicMaterial({ color: 0xffc857 }));
  mahdiRing.rotation.x = Math.PI / 2; mahdiRing.position.y = 14.0;
  const mahdiParapet = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.85, 18.6), mahdiWhite);
  mahdiParapet.position.y = 9.7;
  const winDark = new THREE.MeshBasicMaterial({ color: 0x1e2530 });
  [-4.6, 0, 4.6].forEach((wz) => {
    const wArch = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 1.8), winDark);
    wArch.position.set(9.05, 5.2, wz);
    mahdi.add(wArch);
  });
  const goldFinMat = new THREE.MeshBasicMaterial({ color: 0xffc857 });
  const mahdiFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 4.8, 6), goldFinMat); mahdiFinial.position.y = 34.0;
  const mOrb1 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 10), goldFinMat); mOrb1.position.y = 32.8;
  const mOrb2 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), goldFinMat); mOrb2.position.y = 34.1;
  const mOrb3 = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), goldFinMat); mOrb3.position.y = 35.1;
  mahdi.add(mahdiBase, mahdiParapet, mahdiOct, mahdiDome, mahdiRing, mahdiFinial, mOrb1, mOrb2, mOrb3);
  addGlowSprite(mahdi, tex.glowGold, 15, 0, 35.5, 0);
  scene.add(mahdi);

  // Old Omdurman Welcome Arch Sign
  const omdSign = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 2.3), new THREE.MeshBasicMaterial({ map: tex.signOmdurman }));
  omdSign.rotation.y = Math.PI / 2;
  omdSign.position.set(-224.5, 5.6, -150);
  scene.add(omdSign);

  // Traditional Omdurman Market Stalls (Tactical cover for Mission 8 Warden Mini-Boss!)
  [[-246, -126], [-246, -174], [-264, -132], [-264, -168]].forEach(([sx, sz]) => {
    const stall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 4.4), clayMat);
    stall.position.set(sx, 1.6, sz);
    stall.castShadow = true;
    stall.receiveShadow = true;
    scene.add(stall);
    animRefs.worldHitMeshes.push(stall);
    physics.addBox(sx, sz, 5.2, 4.4);
  });

  // Old Omdurman Western Relay Beacon (-274, 0, -150)
  const omdB = buildBeacon(-274, -150, 'تفعيل منارة أم درمان القديمة');
  animRefs.omdBeacon = { ...omdB.beacon, type: 'omd_beacon' };
  animRefs.omdSkyBeam = omdB.skyBeam;

  // ==================== 10. KHARTOUM ARCHITECTURE & SOUQ STALLS ====================
  const bMat1 = new THREE.MeshStandardMaterial({
    map: tex.bldg1Albedo, normalMap: tex.bldgNormal, normalScale: new THREE.Vector2(0.7, 0.7),
    emissiveMap: tex.bldg1Emissive, emissive: new THREE.Color(0xffbe55), emissiveIntensity: 0.9, roughness: 0.85
  });
  const bMat2 = new THREE.MeshStandardMaterial({
    map: tex.bldg2Albedo, normalMap: tex.bldgNormal, normalScale: new THREE.Vector2(0.7, 0.7),
    emissiveMap: tex.bldg2Emissive, emissive: new THREE.Color(0xffbe55), emissiveIntensity: 0.9, roughness: 0.85
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x262933, roughness: 0.88 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 });

  const signTextures = [tex.signBaqala, tex.signMugran, tex.signSouq, tex.signPharmacy];
  const bldgSlots = [
    [17.5, -12, 10, 18, 1, 0],   // Nile Baqala & Osman (preserved!)
    [17.5, -36, 10, 22, 0, 2],   // Nile–Souq corner arcade
    [48, -45, 14, 10, 1, -1],    // East corner of Qasr Ave (opens x=23..41!)
    [57, -86, 10, 82, 0, -1],    // Souq East Arcade backing Grand Mosque
    [18, -132, 12, 18, 1, 3],    // West Gumhuriya Pharmacy & Dr. Tariq (preserved!)
    [49, -132, 14, 18, 1, -1],   // East Gumhuriya Central Bank base (opens x=24..42!)
    [57, -170, 10, 62, 0, -1],   // National Museum East Pavilion backdrop
    [34, -201, 36, 10, 1, -1]
  ];

  bldgSlots.forEach(([x, z, w, d, mIdx, signIdx], idx) => {
    const h = 12 + (idx % 3) * 4;
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mIdx === 0 ? bMat1 : bMat2);
    mesh.position.y = h * 0.5;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    grp.add(mesh);
    animRefs.worldHitMeshes.push(mesh);

    if (x < 25) {
      const acMat = new THREE.MeshStandardMaterial({ color: 0x8b909a, roughness: 0.65, metalness: 0.35 });
      const fanMat = new THREE.MeshBasicMaterial({ color: 0x16181e });
      for (let by = 5.0; by < h - 1.5; by += 4.2) {
        const balc = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, d * 0.7), trimMat);
        balc.position.set(-w * 0.5 - 0.5, by, 0);
        balc.castShadow = true;
        grp.add(balc);
        const ac = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.78), acMat);
        ac.position.set(-w * 0.5 - 0.22, by + 1.15, (idx % 2 === 0 ? 3.8 : -3.8));
        const fan = new THREE.Mesh(new THREE.CircleGeometry(0.2, 8), fanMat);
        fan.rotation.y = -Math.PI / 2;
        fan.position.set(-w * 0.5 - 0.44, by + 1.15, (idx % 2 === 0 ? 3.8 : -3.8));
        grp.add(ac, fan);
      }
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 1.9, 10), tankMat);
      tank.position.set(-2.2, h + 0.95, -2.5);
      grp.add(tank);
    }

    if (signIdx >= 0 && signTextures[signIdx]) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.0), new THREE.MeshBasicMaterial({ map: signTextures[signIdx] }));
      sign.rotation.y = -Math.PI / 2;
      sign.position.set(-w * 0.5 - 0.14, 3.85, 0);
      grp.add(sign);
    }
    scene.add(grp);
    physics.addBox(x, z, w + 0.5, d);
  });

  [[28, -72], [38, -100]].forEach(([kx, kz]) => {
    const k = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.6, 7.2), bMat2);
    k.position.set(kx, 1.8, kz);
    k.castShadow = true;
    k.receiveShadow = true;
    scene.add(k);
    animRefs.worldHitMeshes.push(k);
    physics.addBox(kx, kz, 5.5, 7.2);
  });

  // ==================== 11. INSTANCED STREETLAMPS & PALM GROVES ACROSS ALL 7 DISTRICTS ====================
  const lampCoords = [];
  for (let z = 88; z >= -190; z -= 26) {
    if (z < -138 && z > -162) continue;
    lampCoords.push([(Math.abs(z) % 52 < 26) ? -7.9 : 7.9, z]);
  }
  lampCoords.push(
    [24, 44], [46, 44], [24, 78], [46, 78],           // University of Khartoum
    [22, -62], [44, -62], [22, -108], [44, -108],     // Souq Al-Arabi
    [24, -158], [24, -184],                           // National Museum
    [-10, -214], [-42, -214], [-10, -244],            // Al-Mugran Burj Plaza
    [-32, -157], [-60, -157], [-88, -157],            // Tuti Bridge
    [-118, -134], [-118, -166], [-150, -134], [-150, -166], // Tuti Island
    [-176, -157], [-208, -157],                       // Old Omdurman Bridge
    [-236, -134], [-236, -166], [-268, -134], [-268, -166]  // Old Omdurman Plaza
  );

  // Merge East Nile lamp coordinates right here so ALL 63 streetlamps & pools use InstancedMesh!
  const eastLampCoords = [
    [36, 1], [36, 17], [82, 1.4], [118, 1.4],
    [146, 2], [178, 2], [146, 20], [178, 20],
    [220, 2], [220, 26], [236, -18], [236, 36],
    [220, -48], [236, -78], [220, -102],
    [220, 68], [236, 98], [220, 116]
  ];
  lampCoords.push(...eastLampCoords);

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b313e, metalness: 0.78, roughness: 0.35 });
  const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.16, 7.5, 7), poleMat, lampCoords.length);
  const poolMat = new THREE.MeshBasicMaterial({ map: tex.glowGold, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false });
  const poolInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(11, 11), poolMat, lampCoords.length);
  const dummy = new THREE.Object3D();

  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 3.75, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, 0.05, lz);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    poolInst.setMatrixAt(i, dummy.matrix);

    const bulb = addGlowSprite(scene, tex.glowGold, 5.5, lx, 7.45, lz);
    animRefs.allLamps.push({ bulb });
    if (i % 5 === 1) animRefs.flickerLamps.push({ bulb, phase: i * 2.1 });
  });
  poleInst.instanceMatrix.needsUpdate = true;
  poolInst.instanceMatrix.needsUpdate = true;
  scene.add(poleInst);
  scene.add(poolInst);
  animRefs.poolInst = poolInst;
  animRefs._lastNight = null;

  // Instanced Palm Trees across ALL districts (30 palms = 2 draw calls instead of 240!)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x332418, roughness: 0.94 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x102a1b, roughness: 0.82, side: THREE.DoubleSide });
  const palmSpots = [];
  for (let z = 84; z >= -188; z -= 24) {
    if (z < -136 && z > -164) continue;
    palmSpots.push([-11.3, z]);
  }
  palmSpots.push(
    [18, 36], [48, 36], [18, 86], [48, 86],
    [-114, -122], [-134, -120], [-156, -124], [-114, -178], [-156, -176],
    [-234, -120], [-276, -120], [-234, -180], [-276, -180],
    [192, 64], [192, 98], [240, 66], [240, 114], [196, 28], [240, -28]
  );

  const sharedCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.25, 3.4, 0.15),
    new THREE.Vector3(-0.75, 6.8, 0.25)
  ]);
  const trunkGeo = new THREE.TubeGeometry(sharedCurve, 7, 0.2, 6, false);
  const frondGeo = new THREE.ConeGeometry(0.75, 3.5, 4);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, palmSpots.length);
  const frondInst = new THREE.InstancedMesh(frondGeo, leafMat, palmSpots.length * 7);
  const frondObj = new THREE.Object3D();
  let fIdx = 0;

  palmSpots.forEach(([px, pz], idx) => {
    dummy.position.set(px, 0.2, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    for (let k = 0; k < 7; k++) {
      frondObj.position.set(px - 0.75, 6.95, pz + 0.25);
      frondObj.rotation.set(0, (k / 7) * Math.PI * 2, 0);
      frondObj.rotateX(1.08 + (k % 2) * 0.2);
      frondObj.translateY(1.3);
      frondObj.updateMatrix();
      frondInst.setMatrixAt(fIdx++, frondObj.matrix);
    }
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  frondInst.instanceMatrix.needsUpdate = true;
  scene.add(trunkInst);
  scene.add(frondInst);

  // ==================== 12. REALISTIC KHARTOUM STREET DRESSING & WAYPOINT BEAM ====================
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x161922 });
  for (let i = 0; i < 8; i++) {
    const z1 = 62 - i * 26;
    const z2 = z1 - 26;
    if (z2 < -136) break;
    const x1 = (Math.abs(z1) % 52 < 26) ? -7.9 : 7.9;
    const x2 = (Math.abs(z2) % 52 < 26) ? -7.9 : 7.9;
    const mid = new THREE.Vector3((x1 + x2) * 0.5, 6.25, (z1 + z2) * 0.5);
    const wireCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x1, 7.25, z1), mid, new THREE.Vector3(x2, 7.25, z2));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 10, 0.032, 4, false), wireMat));
  }

  const woodPropMat = new THREE.MeshStandardMaterial({ map: tex.gunWood, roughness: 0.78 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x2f3b4a, metalness: 0.65, roughness: 0.45 });
  const rustBarrelMat = new THREE.MeshStandardMaterial({ color: 0x6b3224, metalness: 0.5, roughness: 0.65 });

  [[-9.8, -18], [-9.8, -76], [-9.8, 48]].forEach(([tx, tz]) => {
    const teaGrp = new THREE.Group();
    teaGrp.position.set(tx, 0.24, tz);
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.75), woodPropMat); tbl.position.y = 0.68;
    const tLeg = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.66, 0.6), woodPropMat); tLeg.position.y = 0.33;
    const thermos = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.34, 8), new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.5, roughness: 0.3 }));
    thermos.position.set(0.2, 0.88, 0);
    teaGrp.add(tbl, tLeg, thermos);
    [[-0.8, -0.45], [-0.8, 0.45], [0.85, 0.1]].forEach(([sx, sz]) => {
      const stool = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.42), woodPropMat);
      stool.position.set(sx, 0.19, sz);
      teaGrp.add(stool);
    });
    scene.add(teaGrp);
  });

  [[11.2, -26], [11.2, -52], [22.0, -54], [46.0, -78], [22.5, -116], [-115, -142], [-232, -140]].forEach(([bx, bz], i) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.05, 10), i % 2 === 0 ? barrelMat : rustBarrelMat);
    b.position.set(bx, 0.52, bz);
    b.castShadow = true;
    b.receiveShadow = true;
    scene.add(b);
    animRefs.worldHitMeshes.push(b);
  });

  const wpBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.72, 48, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
  );
  wpBeam.position.set(0, 24, -30);
  scene.add(wpBeam);
  animRefs.waypointBeam = wpBeam;

  const dGeo = new THREE.BufferGeometry();
  const dArr = new Float32Array(550 * 3);
  for (let i = 0; i < 550; i++) {
    dArr[i * 3] = -90 + (Math.random() - 0.5) * 380;
    dArr[i * 3 + 1] = 0.4 + Math.random() * 9.5;
    dArr[i * 3 + 2] = -85 + (Math.random() - 0.5) * 340;
  }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dArr, 3));
  const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0xffcf77, size: 0.14, transparent: true, opacity: 0.48 }));
  scene.add(dust);
  animRefs.dustPoints = dust;


  // ==================== 13. EAST NILE SECTOR: MANSHIYA BRIDGE, FAYHAA/HOSPITAL, AL-NASR BLOCK 26, SOUQ 6 & UM DOM ====================
  // A) Al-Manshiya Eastern Approach Road (x: 8..64, z: 9)
  const manshiyaRoad = new THREE.Mesh(new THREE.BoxGeometry(58, 0.2, 20), bridgeMat);
  manshiyaRoad.position.set(36, -0.09, 9);
  manshiyaRoad.receiveShadow = true;
  scene.add(manshiyaRoad);
  animRefs.worldHitMeshes.push(manshiyaRoad);

  // B) Driveable Al-Manshiya Bridge spanning the Blue Nile (x: 62..138, z: 9)
  const manshiyaDeck = new THREE.Mesh(new THREE.BoxGeometry(82, 0.4, 16.6), bridgeMat);
  manshiyaDeck.position.set(100, -0.19, 9);
  manshiyaDeck.receiveShadow = true;
  scene.add(manshiyaDeck);
  animRefs.worldHitMeshes.push(manshiyaDeck);

  [0.8, 17.2].forEach((bz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(78, 1.35, 0.55), steelMat);
    rail.position.set(100, 0.68, bz);
    scene.add(rail);
  });
  // Al-Manshiya Signature Twin Arch Pylons + Golden Glow
  [82, 118].forEach((px) => {
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 22, 1.8), steelMat); p1.position.set(px, 11, 0.6);
    const p2 = p1.clone(); p2.position.z = 17.4;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.5, 18.0), steelMat); beam.position.set(px, 21, 9);
    scene.add(p1, p2, beam);
    addGlowSprite(scene, tex.glowGold, 9.0, px, 23.0, 9);
  });
  const mSign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.1), new THREE.MeshBasicMaterial({ map: tex.signManshiya }));
  mSign.rotation.y = -Math.PI / 2;
  mSign.position.set(63, 5.4, 9);
  scene.add(mSign);

  // C) Al-Fayhaa Street & East Nile Hospital (x: 132..196, z: -26..44)
  const fayhaaFloor = new THREE.Mesh(
    new THREE.BoxGeometry(72, 2.8, 78),
    new THREE.MeshStandardMaterial({ map: tex.asphaltAlbedo, normalMap: tex.asphaltNormal, roughness: 0.78, metalness: 0.12 })
  );
  fayhaaFloor.position.set(164, -1.41, 9);
  fayhaaFloor.receiveShadow = true;
  scene.add(fayhaaFloor);

  // East Nile Hospital Main Complex (x: 164, z: -19)
  const hospMat = new THREE.MeshStandardMaterial({ color: 0xd8dfe6, roughness: 0.72, metalness: 0.08 });
  const hospBldg = new THREE.Mesh(new THREE.BoxGeometry(26, 12, 12), hospMat);
  hospBldg.position.set(164, 6, -21);
  hospBldg.castShadow = true;
  hospBldg.receiveShadow = true;
  scene.add(hospBldg);
  animRefs.worldHitMeshes.push(hospBldg);
  physics.addBox(164, -21, 26, 12);

  // Green Emergency Cross & Clean Hospital Signboard
  const hospCrossMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const hc1 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.75, 0.2), hospCrossMat); hc1.position.set(164, 9.2, -14.8);
  const hc2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.8, 0.2), hospCrossMat); hc2.position.set(164, 9.2, -14.8);
  const hospSign = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.2), new THREE.MeshBasicMaterial({ map: tex.signEastHosp }));
  hospSign.position.set(164, 4.6, -14.8);
  scene.add(hc1, hc2, hospSign);
  addGlowSprite(scene, tex.glowGreen, 8.5, 164, 9.2, -14.5);

  // Al-Fayhaa South Shops Block (x: 164, z: 39)
  const fayhaaSouth = new THREE.Mesh(new THREE.BoxGeometry(30, 10, 10), bMat1);
  fayhaaSouth.position.set(164, 5, 40);
  fayhaaSouth.castShadow = true;
  scene.add(fayhaaSouth);
  animRefs.worldHitMeshes.push(fayhaaSouth);
  physics.addBox(164, 40, 30, 10);

  // D) AL-NASR DISTRICT — BLOCK 26 (YOUR COORDINATES: 15°34'44.4"N 32°38'24.7"E) (x: 186..274, z: -34..56)
  const alnasrFloor = new THREE.Mesh(
    new THREE.BoxGeometry(96, 2.8, 98),
    new THREE.MeshStandardMaterial({ map: tex.sandGround, roughness: 0.86, metalness: 0.05 })
  );
  alnasrFloor.position.set(230, -1.42, 11);
  alnasrFloor.receiveShadow = true;
  scene.add(alnasrFloor);

  // Share'a 105 (Al-Nasr Main Paved Avenue running North-South x = 228, z: -110..124)
  const road105 = new THREE.Mesh(new THREE.PlaneGeometry(16, 236), bridgeMat);
  road105.rotation.x = -Math.PI / 2;
  road105.position.set(228, 0.05, 7);
  road105.receiveShadow = true;
  scene.add(road105);
  animRefs.worldHitMeshes.push(road105);

  // Share'a Al-Fayhaa / Al-Nasr East-West Connector (x: 134..246, z: 10)
  const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(114, 14), bridgeMat);
  roadEW.rotation.x = -Math.PI / 2;
  roadEW.position.set(190, 0.08, 10);
  roadEW.receiveShadow = true;
  scene.add(roadEW);

  // Al-Nasr Block 26 Welcome Arch Sign
  const alnasrSign = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 2.3), new THREE.MeshBasicMaterial({ map: tex.signAlnasr }));
  alnasrSign.rotation.y = -Math.PI / 2;
  alnasrSign.position.set(192, 5.4, 10);
  scene.add(alnasrSign);

  // REAL LANDMARK: Mosque of Al-Nasr Block 26 East (مسجد حي النصر مربع 26 شرق) at (208, -14)
  const mosqMat = new THREE.MeshStandardMaterial({ color: 0xe8e0d2, roughness: 0.78 });
  const mosqDomeMat = new THREE.MeshStandardMaterial({ color: 0x1e6b4a, roughness: 0.45, metalness: 0.25 });
  const mosque = new THREE.Group();
  mosque.position.set(208, 0, -14);
  const mHall = new THREE.Mesh(new THREE.BoxGeometry(12, 6.2, 11), mosqMat); mHall.position.y = 3.1; mHall.castShadow = true; mHall.receiveShadow = true;
  const mDome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mosqDomeMat); mDome.position.y = 6.1;
  const mMinaret = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.05, 16.5, 10), mosqMat); mMinaret.position.set(5.4, 8.25, 4.8); mMinaret.castShadow = true;
  const mSpire = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.8, 10), mosqDomeMat); mSpire.position.set(5.4, 17.8, 4.8);
  mosque.add(mHall, mDome, mMinaret, mSpire);
  addGlowSprite(mosque, tex.glowGreen, 6.2, 5.4, 19.3, 4.8);
  scene.add(mosque);
  animRefs.worldHitMeshes.push(mHall);
  physics.addBox(208, -14, 12.6, 11.6);

  // Al-Nasr Block 26 Residential Buildings flanking your Safe House (South & North-East)
  [[208, 34, 12, 14, 0], [256, 38, 14, 12, 1], [258, -18, 12, 12, 0]].forEach(([bx, bz, bw, bd, mi]) => {
    const hb = 10 + mi * 3;
    const bm = new THREE.Mesh(new THREE.BoxGeometry(bw, hb, bd), mi === 0 ? bMat1 : bMat2);
    bm.position.set(bx, hb * 0.5, bz);
    bm.castShadow = true;
    bm.receiveShadow = true;
    scene.add(bm);
    animRefs.worldHitMeshes.push(bm);
    physics.addBox(bx, bz, bw, bd);
  });

  // E) SOUQ 6 HAJ YOUSIF & AL-BARAKA (North of Al-Nasr: x: 192..268, z: -112..-30)
  const souq6Floor = new THREE.Mesh(
    new THREE.BoxGeometry(84, 2.8, 90),
    new THREE.MeshStandardMaterial({ map: tex.asphaltAlbedo, normalMap: tex.asphaltNormal, roughness: 0.82, metalness: 0.1 })
  );
  souq6Floor.position.set(230, -1.42, -70);
  souq6Floor.receiveShadow = true;
  scene.add(souq6Floor);

  const s6Sign = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 2.3), new THREE.MeshBasicMaterial({ map: tex.signSouq6 }));
  s6Sign.position.set(228, 5.4, -34);
  scene.add(s6Sign);

  // Souq 6 Perimeter Buildings & Market Stalls (Wide alleys for Hilux driving!)
  [[190, -72, 8, 76], [270, -72, 8, 76], [256, -114, 24, 8]].forEach(([wx, wz, ww, wd]) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(ww, 9, wd), bMat2);
    w.position.set(wx, 4.5, wz);
    scene.add(w);
    animRefs.worldHitMeshes.push(w);
    physics.addBox(wx, wz, ww, wd);
  });
  [[210, -64], [248, -64], [210, -90], [248, -90]].forEach(([kx, kz]) => {
    const st = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.6, 7.0), bMat1);
    st.position.set(kx, 1.8, kz);
    st.castShadow = true;
    scene.add(st);
    animRefs.worldHitMeshes.push(st);
    physics.addBox(kx, kz, 6.5, 7.0);
  });

  // F) UM DOM, AL-HUDA & AL-JEREIF EAST + BASHAIR PETROL STATION (South of Al-Nasr: x: 182..266, z: 50..126)
  const umdomFloor = new THREE.Mesh(
    new THREE.BoxGeometry(88, 1.4, 80),
    new THREE.MeshStandardMaterial({ map: tex.sandGround, roughness: 0.9, metalness: 0.04 })
  );
  umdomFloor.position.set(224, -0.71, 88);
  umdomFloor.receiveShadow = true;
  scene.add(umdomFloor);

  const udSign = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 2.3), new THREE.MeshBasicMaterial({ map: tex.signUmdom }));
  udSign.position.set(228, 5.4, 54);
  scene.add(udSign);

  // Bashair Petrol Station (محطة بشائر — الجريف شرق / حي الهدى) at (204, 86)
  const bashairCanopy = new THREE.Mesh(new THREE.BoxGeometry(14, 0.55, 9), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 }));
  bashairCanopy.position.set(204, 4.6, 86);
  scene.add(bashairCanopy);
  [[198, 82], [210, 82], [198, 90], [210, 90]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 4.6, 8), steelMat);
    p.position.set(px, 2.3, pz);
    scene.add(p);
  });
  const pumpIsland = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.35, 1.6), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }));
  pumpIsland.position.set(204, 0.68, 86);
  scene.add(pumpIsland);
  physics.addBox(204, 86, 6.4, 1.8);
  addGlowSprite(scene, tex.glowGold, 7.5, 204, 4.2, 86);

  // Um Dom / Al-Huda Houses & Palm Groves
  [[250, 78, 12, 12], [250, 106, 12, 12], [196, 112, 14, 10]].forEach(([hx, hz, hw, hd]) => {
    const hm = new THREE.Mesh(new THREE.BoxGeometry(hw, 7.5, hd), clayMat);
    hm.position.set(hx, 3.75, hz);
    hm.castShadow = true;
    scene.add(hm);
    animRefs.worldHitMeshes.push(hm);
    physics.addBox(hx, hz, hw, hd);
  });

  // East Nile Streetlamps & Palm Groves are already batched in InstancedMesh above!


  // ==================== 14. GREATER KHARTOUM MEGA-EXPANSION (8 NEW DISTRICTS + 2 BRIDGES) ====================
  const expAsphaltMat = new THREE.MeshStandardMaterial({ map: tex.asphaltAlbedo, roughness: 0.82, metalness: 0.14 });
  const expGrassMat   = new THREE.MeshStandardMaterial({ color: 0x1e4d2b, roughness: 0.92, metalness: 0.02 });
  const expDesertMat  = new THREE.MeshStandardMaterial({ map: tex.sandGround, color: 0xd9b382, roughness: 0.94, metalness: 0.03 });
  const expWhiteMat   = new THREE.MeshStandardMaterial({ color: 0xe6e8ee, roughness: 0.55, metalness: 0.18 });
  const expGlassMat   = new THREE.MeshStandardMaterial({ color: 0x163856, roughness: 0.12, metalness: 0.88 });
  const expIndMat     = new THREE.MeshStandardMaterial({ color: 0x3b4554, roughness: 0.65, metalness: 0.45 });
  const expGoldMat    = new THREE.MeshBasicMaterial({ color: 0xffc857 });
  const expCyanMat    = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const makeTerminal = (type, x, z, label, colorHex = 0x38bdf8, glowTex = tex.glowCyan) => {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 1.35, 10), expIndMat);
    base.position.y = 0.68;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 12), new THREE.MeshBasicMaterial({ color: colorHex }));
    orb.position.y = 2.05;
    const orbGlow = addGlowSprite(grp, glowTex, 5.2, 0, 2.05, 0);
    grp.add(base, orb);
    scene.add(grp);
    physics.addBox(x, z, 2.4, 2.4);
    return { type, pos: new THREE.Vector3(x, 1.4, z), mesh: grp, orb, orbGlow, collected: false, label };
  };

  // --- SECTOR A: AFRICA STREET HIGHWAY (x: -14..14, z: 84..238) ---
  const africaRd = new THREE.Mesh(new THREE.BoxGeometry(28, 1.4, 156), expAsphaltMat);
  africaRd.position.set(0, -0.72, 161);
  africaRd.receiveShadow = true;
  scene.add(africaRd);

  // --- SECTOR B: KHARTOUM INTERNATIONAL AIRPORT (x: 6..166, z: 146..256) ---
  const airportGround = new THREE.Mesh(new THREE.BoxGeometry(162, 1.4, 112), expAsphaltMat);
  airportGround.position.set(86, -0.71, 201);
  airportGround.receiveShadow = true;
  scene.add(airportGround);

  const stripeInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(8.5, 1.1), expWhiteMat, 11);
  const rwyLightInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), expGoldMat, 22);
  for (let i = 0; i < 11; i++) {
    const rx = 22 + i * 12.5;
    dummy.position.set(rx, 0.04, 206);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    stripeInst.setMatrixAt(i, dummy.matrix);

    dummy.rotation.set(0, 0, 0);
    dummy.position.set(rx, 0.25, 191);
    dummy.updateMatrix();
    rwyLightInst.setMatrixAt(i * 2, dummy.matrix);
    dummy.position.set(rx, 0.25, 221);
    dummy.updateMatrix();
    rwyLightInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  stripeInst.instanceMatrix.needsUpdate = true;
  rwyLightInst.instanceMatrix.needsUpdate = true;
  scene.add(stripeInst, rwyLightInst);

  // Airport Control Tower + Rotating Radar Dish (132, 0, 166)
  const towerGrp = new THREE.Group();
  towerGrp.position.set(132, 0, 166);
  const tShaft = new THREE.Mesh(new THREE.BoxGeometry(8, 22, 8), expWhiteMat); tShaft.position.y = 11;
  const tDeck  = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 5.2, 4.4, 8), expGlassMat); tDeck.position.y = 24;
  const tRoof  = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.6, 0.9, 8), expIndMat); tRoof.position.y = 26.6;
  const radarDish = new THREE.Group();
  radarDish.position.y = 28.5;
  radarDish.add(new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.1, 0.6), expGoldMat));
  towerGrp.add(tShaft, tDeck, tRoof, radarDish);
  addGlowSprite(towerGrp, tex.glowRed, 8, 0, 30, 0);
  scene.add(towerGrp);
  physics.addBox(132, 166, 9, 9);
  animRefs.airportRadarDish = radarDish;
  animRefs.airportRadar = makeTerminal('airport_radar', 120, 174, 'تفعيل رادار برج مراقبة مطار الخرطوم', 0x38bdf8, tex.glowCyan);

  // Parked Sudanese Cargo Jet on Tarmac (84, 0, 174)
  const jet = new THREE.Group();
  jet.position.set(84, 0, 174);
  jet.rotation.y = Math.PI / 2;
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.2, 34, 12), expWhiteMat);
  fuselage.rotation.x = Math.PI / 2; fuselage.position.y = 3.8;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(2.35, 6.2, 12), expWhiteMat);
  nose.rotation.x = Math.PI / 2; nose.position.set(0, 3.8, 20);
  const wings = new THREE.Mesh(new THREE.BoxGeometry(32, 0.55, 5.8), expIndMat);
  wings.position.set(0, 3.2, 2);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7.5, 5.2), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 }));
  tailFin.position.set(0, 8.2, -14.5);
  const tailStab = new THREE.Mesh(new THREE.BoxGeometry(11, 0.4, 3.0), expIndMat);
  tailStab.position.set(0, 4.4, -15);
  jet.add(fuselage, nose, wings, tailFin, tailStab);
  scene.add(jet);
  physics.addBox(84, 174, 34, 9);

  const hangar = new THREE.Mesh(new THREE.BoxGeometry(28, 11, 16), bMat1);
  hangar.position.set(44, 5.5, 162);
  scene.add(hangar);
  physics.addBox(44, 162, 28, 16);

  // --- SECTOR C: AL-RIYADH & AFRA MALL (x: -126..-4, z: 118..238) ---
  const riyadhGround = new THREE.Mesh(new THREE.BoxGeometry(124, 1.4, 122), expAsphaltMat);
  riyadhGround.position.set(-65, -0.71, 178);
  riyadhGround.receiveShadow = true;
  scene.add(riyadhGround);

  // Authentic Afra Mall (عفراء مول — حي الرياض): Stepped Cream & Terracotta Facade + Glass Atrium + Skylight Dome!
  const afraMall = new THREE.Group();
  afraMall.position.set(-88, 0, 146);
  const afraCream = new THREE.MeshStandardMaterial({ color: 0xece3d0, roughness: 0.65 });
  const afraTerra = new THREE.MeshStandardMaterial({ color: 0xa63a2a, roughness: 0.62 });
  const afraMain = new THREE.Mesh(new THREE.BoxGeometry(32, 13.5, 22), afraCream); afraMain.position.y = 6.75;
  const afraBand = new THREE.Mesh(new THREE.BoxGeometry(32.8, 2.2, 22.8), afraTerra); afraBand.position.y = 12.6;
  const afraAtrium = new THREE.Mesh(new THREE.CylinderGeometry(8.0, 8.0, 11.5, 16, 1, false, -Math.PI * 0.5, Math.PI), expGlassMat);
  afraAtrium.position.set(0, 5.75, 10.6);
  const afraSkylight = new THREE.Mesh(new THREE.SphereGeometry(6.8, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), expGlassMat);
  afraSkylight.position.set(0, 13.5, 0);
  const afraSignTex = makeArabicSignTexture('عفراء مول • AFRA MALL', 'حي الرياض • شارع المشتل', { bg: '#7f1d1d', border: '#fde047', w: 512, h: 140 });
  const afraSign = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 3.6), new THREE.MeshBasicMaterial({ map: afraSignTex }));
  afraSign.position.set(0, 11.6, 11.6);
  afraMall.add(afraMain, afraBand, afraAtrium, afraSkylight, afraSign);
  addGlowSprite(afraMall, tex.glowGold, 16, 0, 19.5, 6);
  scene.add(afraMall);
  physics.addBox(-88, 146, 32.5, 22.5);

  // Batched InstancedMesh for 22 New Buildings across Riyadh, Bahri, Omdurman North & Soba (1 draw call!)
  const villaCoords = [
    [-34, 138, 14, 11, 12], [-34, 176, 14, 12, 12], [-34, 212, 14, 10, 12],
    [-116, 132, 14, 13, 12], [-108, 182, 14, 11, 12], [-108, 216, 16, 12, 14],
    [152, -138, 20, 13, 18], [152, -184, 22, 15, 18], [254, -148, 18, 14, 20],
    [254, -206, 18, 16, 20], [154, -280, 20, 14, 18], [254, -278, 20, 13, 18],
    [154, -366, 22, 15, 18], [254, -366, 22, 14, 18],
    [-232, -216, 14, 10, 14], [-368, -216, 18, 11, 16], [-368, -280, 18, 12, 16],
    [-368, -356, 18, 11, 16], [-232, -372, 14, 10, 14],
    [324, -22, 18, 11, 16], [412, -18, 18, 12, 18], [412, 112, 18, 10, 16]
  ];
  const expBldgInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bMat2, villaCoords.length);
  villaCoords.forEach(([bx, bz, bw, bh, bd], i) => {
    dummy.position.set(bx, bh * 0.5, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(bw, bh, bd);
    dummy.updateMatrix();
    expBldgInst.setMatrixAt(i, dummy.matrix);
    physics.addBox(bx, bz, bw, bd);
  });
  expBldgInst.instanceMatrix.needsUpdate = true;
  scene.add(expBldgInst);

  // --- SECTOR D: GREEN SQUARE / الساحة الخضراء (x: -78..78, z: 226..336) ---
  const sahaGround = new THREE.Mesh(new THREE.BoxGeometry(158, 1.4, 112), expGrassMat);
  sahaGround.position.set(0, -0.71, 281);
  sahaGround.receiveShadow = true;
  scene.add(sahaGround);
  const sahaPlaza = new THREE.Mesh(new THREE.CircleGeometry(34, 24), expAsphaltMat);
  sahaPlaza.rotation.x = -Math.PI / 2; sahaPlaza.position.set(0, 0.03, 284);
  scene.add(sahaPlaza);

  const sahaArch = new THREE.Group();
  sahaArch.position.set(0, 0, 314);
  const aP1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 16, 3.2), expWhiteMat); aP1.position.set(-14, 8, 0);
  const aP2 = aP1.clone(); aP2.position.x = 14;
  const aTop = new THREE.Mesh(new THREE.BoxGeometry(33, 2.8, 3.8), expGoldMat); aTop.position.set(0, 16.6, 0);
  sahaArch.add(aP1, aP2, aTop);
  addGlowSprite(sahaArch, tex.glowGreen, 14, 0, 19, 0);
  scene.add(sahaArch);
  physics.addBox(-14, 314, 3.6, 3.6);
  physics.addBox(14, 314, 3.6, 3.6);

  const sahaB = buildBeacon(0, 284, 'تفعيل منارة إجلاء الساحة الخضراء');
  animRefs.sahaBeacon = { ...sahaB.beacon, type: 'saha_beacon' };
  animRefs.sahaSkyBeam = sahaB.skyBeam;

  // --- SECTOR E: SOBA EAST POWER PLANT & DESERT RALLY (x: 256..436, z: -48..140) ---
  const sobaRoadMesh = new THREE.Mesh(new THREE.BoxGeometry(58, 1.4, 22), expAsphaltMat);
  sobaRoadMesh.position.set(284, -0.71, 57);
  scene.add(sobaRoadMesh);

  const sobaGround = new THREE.Mesh(new THREE.BoxGeometry(138, 1.4, 190), expDesertMat);
  sobaGround.position.set(368, -0.72, 46);
  sobaGround.receiveShadow = true;
  scene.add(sobaGround);

  [[352, 6], [386, 6]].forEach(([tx, tz]) => {
    const turb = new THREE.Group();
    turb.position.set(tx, 0, tz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 7.2, 18, 12), expIndMat); body.position.y = 9;
    const coil = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.55, 8, 18), expCyanMat); coil.rotation.x = Math.PI / 2; coil.position.y = 14;
    turb.add(body, coil);
    addGlowSprite(turb, tex.glowCyan, 12, 0, 19, 0);
    scene.add(turb);
    physics.addBox(tx, tz, 13, 13);
  });
  animRefs.sobaConsole = makeTerminal('soba_console', 369, 24, 'تشغيل توربينات محطة كهرباء سوبا شرق', 0x38bdf8, tex.glowCyan);

  // --- SECTOR F: KHARTOUM NORTH / BAHRI + SHAMBAT + MAK NIMR & SHAMBAT BRIDGES ---
  const bahriGround = new THREE.Mesh(new THREE.BoxGeometry(150, 1.4, 294), expAsphaltMat);
  bahriGround.position.set(202, -0.71, -250);
  bahriGround.receiveShadow = true;
  scene.add(bahriGround);

  animRefs.bahriCore = makeTerminal('bahri_core', 202, -190, 'استرجاع نواة الاستقرار الكوشية (مصنع كوبر)', 0xf59e0b, tex.glowGold);

  // MAK NIMR BRIDGE (x: 8..138, z: -228..-210)
  const makDeck = new THREE.Mesh(new THREE.BoxGeometry(134, 1.4, 18), bridgeMat);
  makDeck.position.set(73, -0.71, -219);
  scene.add(makDeck);
  [36, 73, 110].forEach((px) => {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(12, 0.65, 6, 16, Math.PI), expGoldMat);
    arch.position.set(px, 0.8, -219);
    arch.rotation.y = Math.PI / 2;
    scene.add(arch);
  });
  const mnGate = new THREE.Group();
  mnGate.position.set(126, 0, -219);
  const mnBar = new THREE.Mesh(
    new THREE.PlaneGeometry(17.5, 4.2),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.36, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  mnBar.rotation.y = Math.PI / 2; mnBar.position.y = 2.1;
  mnGate.add(mnBar);
  scene.add(mnGate);
  animRefs.makNimrGate = mnGate;

  // SHAMBAT BRIDGE (x: -242..140, z: -348..-330)
  const shambatDeck = new THREE.Mesh(new THREE.BoxGeometry(386, 1.4, 18), bridgeMat);
  shambatDeck.position.set(-51, -0.71, -339);
  scene.add(shambatDeck);
  [-180, -90, 0, 80].forEach((px) => {
    const pL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 18, 1.6), steelMat); pL.position.set(px, 9, -347.5);
    const pR = pL.clone(); pR.position.z = -330.5;
    const topB = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 18.6), expGoldMat); topB.position.set(px, 17.5, -339);
    scene.add(pL, pR, topB);
  });
  const shGate = new THREE.Group();
  shGate.position.set(126, 0, -339);
  const shBar = new THREE.Mesh(
    new THREE.PlaneGeometry(17.5, 4.2),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.36, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  shBar.rotation.y = Math.PI / 2; shBar.position.y = 2.1;
  shGate.add(shBar);
  scene.add(shGate);
  animRefs.shambatGate = shGate;

  // --- SECTOR G: OMDURMAN NORTH (AL-THAWRA, OMDURMAN STADIUM & SOUQ LIBYA) ---
  const omdNorthGround = new THREE.Mesh(new THREE.BoxGeometry(176, 1.4, 222), expDesertMat);
  omdNorthGround.position.set(-309, -0.72, -286);
  omdNorthGround.receiveShadow = true;
  scene.add(omdNorthGround);

  const stadiumPitch = new THREE.Mesh(new THREE.PlaneGeometry(66, 86), expGrassMat);
  stadiumPitch.rotation.x = -Math.PI / 2; stadiumPitch.position.set(-308, 0.04, -292);
  scene.add(stadiumPitch);
  // Crisp White Football Pitch Markings (Center Line, Center Circle, Penalty Boxes!)
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const midLine = new THREE.Mesh(new THREE.PlaneGeometry(62, 0.55), lineMat);
  midLine.rotation.x = -Math.PI / 2; midLine.position.set(-308, 0.06, -292);
  const midCircle = new THREE.Mesh(new THREE.RingGeometry(8.2, 8.75, 28), lineMat);
  midCircle.rotation.x = -Math.PI / 2; midCircle.position.set(-308, 0.06, -292);
  scene.add(midLine, midCircle);
  const goalPostMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  [-330, -254].forEach((gz) => {
    const pBox = new THREE.Mesh(new THREE.PlaneGeometry(28, 0.45), lineMat);
    pBox.rotation.x = -Math.PI / 2; pBox.position.set(-308, 0.06, gz < -292 ? gz + 12 : gz - 12);
    const gL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 6), goalPostMat); gL.position.set(-313, 1.6, gz);
    const gR = gL.clone(); gR.position.x = -303;
    const gBar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 10.2, 6), goalPostMat);
    gBar.rotation.z = Math.PI / 2; gBar.position.set(-308, 3.2, gz);
    scene.add(pBox, gL, gR, gBar);
  });

  // Multi-Tiered Sculpted Stadium Stands with Sudanese Blue/Gold Seating & Cantilevered Roof Canopies!
  const seatBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.72 });
  const roofCanopyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.3 });
  [[-344, -292, 7, 12, 88, true], [-308, -338, 76, 12, 7, true], [-272, -318, 7, 10, 34, false], [-272, -266, 7, 10, 34, false]].forEach(([sx, sz, sw, sh, sd, hasRoof]) => {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), expWhiteMat);
    stand.position.set(sx, sh * 0.5, sz);
    const tierSeat = new THREE.Mesh(new THREE.BoxGeometry(sw > sd ? sw - 2 : 3.2, sh * 0.55, sd > sw ? sd - 2 : 3.2), seatBlueMat);
    tierSeat.position.set(sx === -344 ? sx + 2.4 : (sx === -272 ? sx - 2.4 : sx), sh * 0.38, sz === -338 ? sz + 2.4 : sz);
    scene.add(stand, tierSeat);
    if (hasRoof) {
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(sw > sd ? sw + 2 : 12, 0.7, sd > sw ? sd + 2 : 12), roofCanopyMat);
      canopy.position.set(sx === -344 ? sx + 3.5 : sx, sh + 1.2, sz === -338 ? sz + 3.5 : sz);
      scene.add(canopy);
    }
    physics.addBox(sx, sz, sw, sd);
  });
  const stadSignTex = makeArabicSignTexture('إستاد أم درمان • الجوهرة', 'حي الثورة — المدن الثلاث', { bg: '#0c2d5e', border: '#38bdf8', w: 512, h: 130 });
  const stadSign = new THREE.Mesh(new THREE.PlaneGeometry(15, 3.6), new THREE.MeshBasicMaterial({ map: stadSignTex, side: THREE.DoubleSide }));
  stadSign.rotation.y = Math.PI / 2;
  stadSign.position.set(-268.2, 9.6, -292);
  scene.add(stadSign);
  [[-342, -334], [-274, -334], [-342, -250], [-274, -250]].forEach(([fx, fz]) => {
    const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.75, 28, 6), steelMat);
    ft.position.set(fx, 14, fz);
    scene.add(ft);
    addGlowSprite(scene, tex.glowGold, 16, fx, 28.5, fz);
  });
  const stadB = buildBeacon(-308, -292, 'تفعيل الرنّان الشمالي — إستاد أم درمان');
  animRefs.stadiumBeacon = { ...stadB.beacon, type: 'stadium_beacon' };
  animRefs.stadiumSkyBeam = stadB.skyBeam;

  const expLamps = [
    [-10, 120], [10, 155], [-10, 195], [10, 225],
    [-60, 185], [-60, 220], [50, 240], [115, 240],
    [-40, 280], [40, 280], [330, 56], [395, 56],
    [202, -145], [202, -225], [202, -305], [202, -365],
    [-255, -245], [-255, -335]
  ];
  const expLampInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.16, 7.6, 6), poleMat, expLamps.length);
  expLamps.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 3.8, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    expLampInst.setMatrixAt(i, dummy.matrix);
    const bulb = addGlowSprite(scene, tex.glowGold, 5.5, lx, 7.6, lz);
    animRefs.allLamps.push({ bulb });
  });
  expLampInst.instanceMatrix.needsUpdate = true;
  scene.add(expLampInst);

  return animRefs;
}

export function updateWorldAmbience(animRefs, elapsed, isNight = true, weather = null, scene = null) {
  if (animRefs.airportRadarDish) animRefs.airportRadarDish.rotation.y = elapsed * 1.15;
  if (animRefs.nileUniforms) {
    animRefs.nileUniforms.uTime.value = elapsed;
    if (weather) {
      animRefs.nileUniforms.uSunDir.value.copy(weather.getSunDirection());
      animRefs.nileUniforms.uSunColor.value.setHex(isNight ? 0xffb84d : 0xfff1cc);
      animRefs.nileUniforms.uSkyColor.value.setHex(isNight ? 0x101c34 : 0x628fb8);
      animRefs.nileUniforms.uDeepColor.value.setHex(isNight ? 0x040c18 : 0x103248);
    }
    if (scene && scene.fog) {
      animRefs.nileUniforms.uFogColor.value.copy(scene.fog.color);
      animRefs.nileUniforms.uFogDensity.value = scene.fog.density;
    }
  }
  if (animRefs.nileNormal) {
    animRefs.nileNormal.offset.y = elapsed * 0.032;
    animRefs.nileNormal.offset.x = Math.sin(elapsed * 0.35) * 0.03;
  }
  if (animRefs.starsPoints) animRefs.starsPoints.visible = isNight;
  if (animRefs.riftGroup) {
    animRefs.riftGroup.visible = isNight;
    if (isNight) animRefs.riftGroup.scale.y = 1 + Math.sin(elapsed * 2.4) * 0.1;
  }
  if (animRefs.dustPoints) animRefs.dustPoints.position.y = Math.sin(elapsed * 0.55) * 0.45;
  if (animRefs.waypointBeam && animRefs.waypointBeam.visible) {
    animRefs.waypointBeam.rotation.y = elapsed * 1.4;
    animRefs.waypointBeam.material.opacity = 0.18 + Math.sin(elapsed * 4) * 0.08;
  }
  if (animRefs._lastNight !== isNight) {
    animRefs._lastNight = isNight;
    if (animRefs.poolInst) animRefs.poolInst.visible = isNight;
    if (animRefs.roadMat) {
      const wet = weather ? (weather.wetness || 0) : 0;
      const baseR = isNight ? 0.34 : 0.88;
      if ('roughness' in animRefs.roadMat) animRefs.roadMat.roughness = THREE.MathUtils.lerp(baseR, 0.13, wet);
      if ('metalness' in animRefs.roadMat) animRefs.roadMat.metalness = THREE.MathUtils.lerp(0.14, 0.52, wet);
      if ('shininess' in animRefs.roadMat) animRefs.roadMat.shininess = isNight ? 68 + wet * 48 : 14 + wet * 86;
    }
    for (let i = 0; i < animRefs.allLamps.length; i++) {
      animRefs.allLamps[i].bulb.visible = isNight;
    }
  }
  if (animRefs.roadMat && weather) {
    const wet = weather.wetness || 0;
    if (Math.abs((animRefs._lastWet ?? -1) - wet) > 0.03) {
      animRefs._lastWet = wet;
      const baseR = isNight ? 0.34 : 0.88;
      if ('roughness' in animRefs.roadMat) animRefs.roadMat.roughness = THREE.MathUtils.lerp(baseR, 0.13, wet);
      if ('metalness' in animRefs.roadMat) animRefs.roadMat.metalness = THREE.MathUtils.lerp(0.14, 0.52, wet);
      if ('envMapIntensity' in animRefs.roadMat) animRefs.roadMat.envMapIntensity = 1.0 + wet * 1.45;
      if ('shininess' in animRefs.roadMat) animRefs.roadMat.shininess = isNight ? 68 + wet * 48 : 14 + wet * 86;
    }
  }
  if (isNight) {
    for (let i = 0; i < animRefs.flickerLamps.length; i++) {
      const l = animRefs.flickerLamps[i];
      l.bulb.visible = Math.sin(elapsed * 14 + l.phase) > -0.82;
    }
  }
}
