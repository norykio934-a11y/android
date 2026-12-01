import * as THREE from 'three';

// ==================== V39 PHOTOREALISTIC AUTOMOTIVE ART & SCULPTED GEOMETRY POOL ====================
// Builds ALL realistic automotive textures & beveled sculpted curved body geometries ONCE at startup
// and shares them across all 35 vehicles -> Real-world car realism at 60 FPS on Mobile & Laptop!

let _texCache = null;
let _geoCache = null;

function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d') };
}

function finalizeTex(c, { srgb = true, repeatX = 1, repeatY = 1 } = {}) {
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

function makeExtrudedSideProfile(pts, width, { bevelThickness = 0.075, bevelSize = 0.055, bevelSegments = 2 } = {}) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();

  const innerDepth = Math.max(0.04, width - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: bevelThickness > 0.005,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: 8
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  geo.rotateY(-Math.PI / 2); // Maps 2D x -> car +Z (forward), 2D y -> car +Y (up), extrusion -> car X (width)
  geo.computeVertexNormals();
  return geo;
}

export function getVehicleArtTextures() {
  if (_texCache) return _texCache;

  // 1. Lightweight Procedural Showroom Sky-Horizon Reflection Map (128x64 -> 0% FPS cost, real paint gloss!)
  const env = mkCanvas(128, 64);
  const eg = env.ctx.createLinearGradient(0, 0, 0, 64);
  eg.addColorStop(0.00, '#1e3a5f');
  eg.addColorStop(0.28, '#6fa3d6');
  eg.addColorStop(0.47, '#fff3d6');
  eg.addColorStop(0.51, '#d9b589');
  eg.addColorStop(0.56, '#3b3228');
  eg.addColorStop(1.00, '#11141c');
  env.ctx.fillStyle = eg;
  env.ctx.fillRect(0, 0, 128, 64);
  // Crisp overhead sun/studio specular highlight band
  env.ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
  env.ctx.fillRect(28, 12, 34, 6);
  env.ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
  env.ctx.fillRect(78, 16, 26, 4);
  const carEnvMap = finalizeTex(env.c, { srgb: true });
  carEnvMap.mapping = THREE.EquirectangularReflectionMapping;

  // 2. Sudan License Plate
  const pl = mkCanvas(160, 56);
  pl.ctx.fillStyle = '#f8fafc'; pl.ctx.fillRect(0, 0, 160, 56);
  pl.ctx.fillStyle = '#1d4ed8'; pl.ctx.fillRect(0, 0, 160, 16);
  pl.ctx.strokeStyle = '#0f172a'; pl.ctx.lineWidth = 4; pl.ctx.strokeRect(2, 2, 156, 52);
  pl.ctx.fillStyle = '#ffffff'; pl.ctx.font = 'bold 11px sans-serif'; pl.ctx.textAlign = 'center';
  pl.ctx.fillText('SUDAN  •  الخرطوم', 80, 12);
  pl.ctx.fillStyle = '#0f172a'; pl.ctx.font = '900 24px monospace';
  pl.ctx.fillText('KH 4026', 80, 44);
  const plateTex = finalizeTex(pl.c);

  // 3. Detailed 10-Spoke Diamond-Cut Alloy Wheel + Ventilated Brake Rotor + Red Sport Caliper!
  const rw = mkCanvas(256, 256);
  const rc = rw.ctx;
  rc.fillStyle = '#0f1218'; rc.fillRect(0, 0, 256, 256);
  // Metallic ventilated brake rotor disc behind spokes
  const discGrad = rc.createRadialGradient(128, 128, 28, 128, 128, 92);
  discGrad.addColorStop(0, '#334155');
  discGrad.addColorStop(0.65, '#64748b');
  discGrad.addColorStop(1, '#1e293b');
  rc.fillStyle = discGrad;
  rc.beginPath(); rc.arc(128, 128, 92, 0, Math.PI * 2); rc.fill();
  // Red Brembo-style Brake Caliper on left side
  rc.fillStyle = '#dc2626';
  rc.beginPath(); rc.arc(128, 128, 84, Math.PI * 0.78, Math.PI * 1.22); rc.lineTo(128, 128); rc.closePath(); rc.fill();
  rc.fillStyle = '#0f1218';
  rc.beginPath(); rc.arc(128, 128, 52, 0, Math.PI * 2); rc.fill();
  // Outer machined alloy barrel lip
  const lipGrad = rc.createLinearGradient(0, 0, 256, 256);
  lipGrad.addColorStop(0, '#f8fafc'); lipGrad.addColorStop(0.5, '#94a3b8'); lipGrad.addColorStop(1, '#e2e8f0');
  rc.strokeStyle = lipGrad; rc.lineWidth = 18;
  rc.beginPath(); rc.arc(128, 128, 112, 0, Math.PI * 2); rc.stroke();
  // 5 Twin-Spoke (10-spoke) sculpted diamond-cut spokes
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    [-0.14, 0.14].forEach((off) => {
      rc.strokeStyle = '#1e293b'; rc.lineWidth = 15;
      rc.beginPath(); rc.moveTo(128 + Math.cos(a + off) * 32, 128 + Math.sin(a + off) * 32);
      rc.lineTo(128 + Math.cos(a + off * 0.7) * 108, 128 + Math.sin(a + off * 0.7) * 108); rc.stroke();
      rc.strokeStyle = '#e2e8f0'; rc.lineWidth = 8;
      rc.beginPath(); rc.moveTo(128 + Math.cos(a + off) * 30, 128 + Math.sin(a + off) * 30);
      rc.lineTo(128 + Math.cos(a + off * 0.7) * 108, 128 + Math.sin(a + off * 0.7) * 108); rc.stroke();
    });
  }
  // Center hub + 5 lug bolts
  rc.fillStyle = '#1e293b'; rc.beginPath(); rc.arc(128, 128, 34, 0, Math.PI * 2); rc.fill();
  rc.strokeStyle = '#cbd5e1'; rc.lineWidth = 3; rc.stroke();
  rc.fillStyle = '#dc2626'; rc.beginPath(); rc.arc(128, 128, 13, 0, Math.PI * 2); rc.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    rc.fillStyle = '#e2e8f0';
    rc.beginPath(); rc.arc(128 + Math.cos(a) * 23, 128 + Math.sin(a) * 23, 4.2, 0, Math.PI * 2); rc.fill();
  }
  const alloyRimTex = finalizeTex(rw.c);

  // 4. Deep Rubber Tire Tread Texture
  const tt = mkCanvas(128, 128);
  tt.ctx.fillStyle = '#13161c'; tt.ctx.fillRect(0, 0, 128, 128);
  tt.ctx.fillStyle = '#090b0f';
  for (let y = 0; y < 128; y += 14) {
    tt.ctx.fillRect(8, y, 42, 6);
    tt.ctx.fillRect(78, y + 7, 42, 6);
    tt.ctx.fillRect(54, y + 3, 20, 6);
  }
  const tireTreadTex = finalizeTex(tt.c, { repeatX: 1, repeatY: 4 });

  // 5. Realistic Toyota Hilux Revo Chrome-Surround Honeycomb Grille
  const gh = mkCanvas(256, 112);
  gh.ctx.fillStyle = '#0d1016'; gh.ctx.fillRect(0, 0, 256, 112);
  // Honeycomb mesh
  gh.ctx.strokeStyle = '#252c38'; gh.ctx.lineWidth = 2;
  for (let x = 8; x < 248; x += 14) {
    for (let y = 10; y < 102; y += 12) {
      gh.ctx.strokeRect(x + ((y / 12) % 2) * 7, y, 10, 8);
    }
  }
  // Thick Chrome Trapezoidal Surround + Dual Chrome Slats
  const chrG = gh.ctx.createLinearGradient(0, 0, 0, 112);
  chrG.addColorStop(0, '#f8fafc'); chrG.addColorStop(0.45, '#94a3b8'); chrG.addColorStop(1, '#e2e8f0');
  gh.ctx.strokeStyle = chrG; gh.ctx.lineWidth = 10;
  gh.ctx.strokeRect(7, 7, 242, 98);
  gh.ctx.fillStyle = chrG;
  gh.ctx.fillRect(14, 34, 228, 11);
  gh.ctx.fillRect(14, 64, 228, 10);
  // Central Emblem Oval
  gh.ctx.fillStyle = '#0f172a'; gh.ctx.beginPath(); gh.ctx.ellipse(128, 54, 26, 18, 0, 0, Math.PI * 2); gh.ctx.fill();
  gh.ctx.strokeStyle = '#f8fafc'; gh.ctx.lineWidth = 4; gh.ctx.stroke();
  gh.ctx.beginPath(); gh.ctx.ellipse(128, 54, 15, 7, 0, 0, Math.PI * 2); gh.ctx.stroke();
  const grilleHilux = finalizeTex(gh.c);

  // 6. Realistic Toyota Land Cruiser 300 V8 4-Slat Luxury Chrome Grille
  const gc = mkCanvas(256, 128);
  gc.ctx.fillStyle = '#0b0e14'; gc.ctx.fillRect(0, 0, 256, 128);
  const chrC = gc.ctx.createLinearGradient(0, 0, 0, 128);
  chrC.addColorStop(0, '#ffffff'); chrC.addColorStop(0.5, '#cbd5e1'); chrC.addColorStop(1, '#64748b');
  gc.ctx.strokeStyle = chrC; gc.ctx.lineWidth = 9;
  gc.ctx.strokeRect(6, 6, 244, 116);
  for (let i = 0; i < 4; i++) {
    gc.ctx.fillStyle = chrC;
    gc.ctx.fillRect(14, 20 + i * 26, 228, 12);
    gc.ctx.fillStyle = '#1e293b';
    gc.ctx.fillRect(14, 32 + i * 26, 228, 4);
  }
  gc.ctx.fillStyle = '#0f172a'; gc.ctx.beginPath(); gc.ctx.ellipse(128, 64, 28, 20, 0, 0, Math.PI * 2); gc.ctx.fill();
  gc.ctx.strokeStyle = '#f8fafc'; gc.ctx.lineWidth = 4; gc.ctx.stroke();
  const grilleCruiser = finalizeTex(gc.c);

  // 7. Aggressive Supercar Carbon-Honeycomb Intake Grille
  const gg = mkCanvas(256, 96);
  gg.ctx.fillStyle = '#090b10'; gg.ctx.fillRect(0, 0, 256, 96);
  gg.ctx.strokeStyle = '#334155'; gg.ctx.lineWidth = 2;
  for (let x = 0; x < 256; x += 12) {
    for (let y = 0; y < 96; y += 10) {
      gg.ctx.strokeRect(x + ((y / 10) % 2) * 6, y, 9, 7);
    }
  }
  gg.ctx.strokeStyle = '#ef4444'; gg.ctx.lineWidth = 4;
  gg.ctx.strokeRect(4, 4, 248, 88);
  const grilleGT = finalizeTex(gg.c);

  // 8. Photorealistic Multi-Projector Bi-LED Headlight + DRL Light Guide
  const hl = mkCanvas(192, 96);
  hl.ctx.fillStyle = '#0c1220'; hl.ctx.fillRect(0, 0, 192, 96);
  // Chrome reflector housing border
  hl.ctx.strokeStyle = '#94a3b8'; hl.ctx.lineWidth = 5; hl.ctx.strokeRect(3, 3, 186, 90);
  // Dual Glowing Bi-LED Projector Lenses
  [66, 130].forEach((cx) => {
    const pg = hl.ctx.createRadialGradient(cx, 44, 4, cx, 44, 24);
    pg.addColorStop(0, '#ffffff');
    pg.addColorStop(0.55, '#bae6fd');
    pg.addColorStop(1, '#1e3a5f');
    hl.ctx.fillStyle = pg;
    hl.ctx.beginPath(); hl.ctx.arc(cx, 44, 22, 0, Math.PI * 2); hl.ctx.fill();
  });
  // Sharp White Angular LED DRL Signature Strip
  hl.ctx.strokeStyle = '#f8fafc'; hl.ctx.lineWidth = 7;
  hl.ctx.beginPath(); hl.ctx.moveTo(14, 76); hl.ctx.lineTo(162, 76); hl.ctx.lineTo(178, 22); hl.ctx.stroke();
  // Amber Turn-Signal Corner
  hl.ctx.fillStyle = '#f59e0b'; hl.ctx.fillRect(10, 14, 24, 44);
  const headlightLed = finalizeTex(hl.c);

  // 9. Photorealistic Multi-Element Crimson LED Taillight
  const tl = mkCanvas(192, 96);
  tl.ctx.fillStyle = '#22060a'; tl.ctx.fillRect(0, 0, 192, 96);
  tl.ctx.strokeStyle = '#7f1d1d'; tl.ctx.lineWidth = 5; tl.ctx.strokeRect(3, 3, 186, 90);
  // Dual Glowing Red 3D LED Light Tubes
  tl.ctx.fillStyle = '#ef4444';
  tl.ctx.fillRect(14, 14, 164, 16);
  tl.ctx.fillRect(14, 66, 164, 16);
  tl.ctx.fillStyle = '#fca5a5';
  tl.ctx.fillRect(18, 19, 156, 6);
  tl.ctx.fillRect(18, 71, 156, 6);
  // White Reverse Bar + Amber Indicator
  tl.ctx.fillStyle = '#f8fafc'; tl.ctx.fillRect(18, 38, 92, 18);
  tl.ctx.fillStyle = '#f59e0b'; tl.ctx.fillRect(118, 38, 56, 18);
  const taillightLed = finalizeTex(tl.c);

  // 10. Stitched Automotive Dashboard Leather Texture
  const dl = mkCanvas(128, 128);
  dl.ctx.fillStyle = '#1b1f27'; dl.ctx.fillRect(0, 0, 128, 128);
  dl.ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 6) {
      dl.ctx.fillRect(x + ((y / 4) % 2) * 3, y, 2, 2);
    }
  }
  // Subtle leather contrast stitch seam
  dl.ctx.strokeStyle = 'rgba(212, 168, 83, 0.35)';
  dl.ctx.setLineDash([6, 4]);
  dl.ctx.lineWidth = 2;
  dl.ctx.beginPath(); dl.ctx.moveTo(0, 114); dl.ctx.lineTo(128, 114); dl.ctx.stroke();
  const dashLeather = finalizeTex(dl.c, { repeatX: 3, repeatY: 2 });

  // 11. Warm Dark Walnut Wood Trim (Land Cruiser V8 Luxury Accent)
  const wd = mkCanvas(128, 64);
  const wg = wd.ctx.createLinearGradient(0, 0, 128, 0);
  wg.addColorStop(0, '#3b1f10'); wg.addColorStop(0.5, '#6b3619'); wg.addColorStop(1, '#2e160b');
  wd.ctx.fillStyle = wg; wd.ctx.fillRect(0, 0, 128, 64);
  wd.ctx.strokeStyle = 'rgba(18, 8, 3, 0.35)'; wd.ctx.lineWidth = 2;
  for (let y = 6; y < 60; y += 8) {
    wd.ctx.beginPath(); wd.ctx.moveTo(0, y); wd.ctx.quadraticCurveTo(64, y + 5, 128, y - 2); wd.ctx.stroke();
  }
  const woodTrim = finalizeTex(wd.c);

  // 12. Volumetric Headlight Fog Beam Cone Gradient Texture
  const bm = mkCanvas(64, 128);
  const bg = bm.ctx.createLinearGradient(0, 0, 0, 128);
  bg.addColorStop(0.0, 'rgba(255, 248, 224, 0.42)');
  bg.addColorStop(0.45, 'rgba(255, 240, 200, 0.14)');
  bg.addColorStop(1.0, 'rgba(255, 240, 200, 0.0)');
  bm.ctx.fillStyle = bg; bm.ctx.fillRect(0, 0, 64, 128);
  const beamConeTex = finalizeTex(bm.c);

  // 13. Subtle Cockpit Windshield Edge Dew/Raindrops Texture
  const rn = mkCanvas(256, 128);
  rn.ctx.clearRect(0, 0, 256, 128);
  for (let i = 0; i < 65; i++) {
    // Keep center vision clear; place tiny glossy drops along outer frame & upper edges!
    const rx = (i * 47) % 256;
    const ry = (i * 29) % 128;
    const inCenter = rx > 58 && rx < 198 && ry > 34 && ry < 104;
    if (inCenter && i % 4 !== 0) continue;
    const rad = 1.4 + (i % 3) * 0.9;
    rn.ctx.fillStyle = 'rgba(215, 238, 255, 0.34)';
    rn.ctx.beginPath(); rn.ctx.arc(rx, ry, rad, 0, Math.PI * 2); rn.ctx.fill();
    rn.ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    rn.ctx.beginPath(); rn.ctx.arc(rx - rad * 0.3, ry - rad * 0.3, rad * 0.35, 0, Math.PI * 2); rn.ctx.fill();
  }
  const rainWindTex = finalizeTex(rn.c);

  _texCache = {
    carEnvMap, plateTex, alloyRimTex, tireTreadTex,
    grilleHilux, grilleCruiser, grilleGT,
    headlightLed, taillightLed, dashLeather, woodTrim,
    beamConeTex, rainWindTex
  };
  return _texCache;
}

export function getSculptedVehicleGeos() {
  if (_geoCache) return _geoCache;

  _geoCache = {
    // === GT SUPERCAR SCULPTED CURVED PANELS (HOLLOW CABIN PRESERVED!) ===
    gtHood: makeExtrudedSideProfile([
      [0.74, 0.30], [2.24, 0.28], [2.42, 0.44], [2.26, 0.62], [1.65, 0.72], [0.78, 0.78]
    ], 1.96, { bevelThickness: 0.08, bevelSize: 0.055, bevelSegments: 2 }),

    gtRear: makeExtrudedSideProfile([
      [-2.32, 0.32], [-0.88, 0.32], [-0.88, 0.86], [-1.52, 0.90], [-2.18, 0.84], [-2.36, 0.62]
    ], 1.98, { bevelThickness: 0.08, bevelSize: 0.055, bevelSegments: 2 }),

    gtRoof: makeExtrudedSideProfile([
      [-0.88, 1.19], [0.40, 1.19], [0.34, 1.27], [-0.22, 1.30], [-0.84, 1.26]
    ], 1.50, { bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 2 }),

    // === LAND CRUISER 300 V8 SCULPTED PANELS ===
    crHood: makeExtrudedSideProfile([
      [1.00, 0.48], [2.36, 0.48], [2.46, 0.68], [2.42, 1.06], [2.20, 1.18], [1.02, 1.22]
    ], 1.98, { bevelThickness: 0.08, bevelSize: 0.055, bevelSegments: 2 }),

    crRear: makeExtrudedSideProfile([
      [-2.38, 0.50], [-0.42, 0.50], [-0.42, 1.20], [-2.32, 1.20], [-2.42, 0.88]
    ], 1.98, { bevelThickness: 0.075, bevelSize: 0.05, bevelSegments: 2 }),

    crRoof: makeExtrudedSideProfile([
      [-2.08, 1.89], [0.88, 1.89], [0.80, 1.99], [-0.60, 2.02], [-2.02, 1.98]
    ], 1.84, { bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 2 }),

    // === TOYOTA HILUX REVO 4x4 SCULPTED PANELS ===
    hiHood: makeExtrudedSideProfile([
      [1.02, 0.46], [2.40, 0.46], [2.52, 0.68], [2.46, 1.02], [2.22, 1.14], [1.04, 1.18]
    ], 1.94, { bevelThickness: 0.075, bevelSize: 0.05, bevelSegments: 2 }),

    hiBedSide: makeExtrudedSideProfile([
      [-2.44, 0.48], [-0.50, 0.48], [-0.50, 1.16], [-2.42, 1.15], [-2.48, 0.80]
    ], 0.16, { bevelThickness: 0.035, bevelSize: 0.025, bevelSegments: 2 }),

    hiRoof: makeExtrudedSideProfile([
      [-0.50, 1.81], [0.82, 1.81], [0.74, 1.91], [0.16, 1.94], [-0.46, 1.90]
    ], 1.78, { bevelThickness: 0.055, bevelSize: 0.035, bevelSegments: 2 }),

    // === SUDANESE BAJAJ RE RAKSHA SCULPTED CURVED COWL ===
    rkNose: makeExtrudedSideProfile([
      [0.72, 0.36], [1.32, 0.38], [1.46, 0.66], [1.36, 1.08], [1.14, 1.16], [0.76, 1.14]
    ], 1.24, { bevelThickness: 0.06, bevelSize: 0.045, bevelSegments: 2 }),

    rkRear: makeExtrudedSideProfile([
      [-1.18, 0.36], [-0.28, 0.36], [-0.28, 0.94], [-1.14, 0.94], [-1.22, 0.64]
    ], 1.24, { bevelThickness: 0.055, bevelSize: 0.04, bevelSegments: 2 }),

    // === FLARED 3D WHEEL-ARCH FENDERS ===
    fenderGT:      new THREE.TorusGeometry(0.45, 0.07, 6, 14, Math.PI),
    fenderCruiser: new THREE.TorusGeometry(0.55, 0.085, 6, 14, Math.PI),
    fenderHilux:   new THREE.TorusGeometry(0.52, 0.08, 6, 14, Math.PI),

    // === VOLUMETRIC NIGHT HEADLIGHT CONE (OPEN-ENDED, ZERO OVERDRAW!) ===
    beamCone: new THREE.CylinderGeometry(0.18, 1.85, 13.5, 10, 1, true)
  };
  // Orient beamCone so narrow tip is at z=0 and wide fog glow projects forward along +Z!
  _geoCache.beamCone.rotateX(-Math.PI / 2);
  _geoCache.beamCone.translate(0, 0, 6.75);

  return _geoCache;
}
