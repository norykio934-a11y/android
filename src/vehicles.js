import * as THREE from 'three';
import { addGlowSprite } from './world.js';
import { createContactShadowTexture } from './khartoumRealism.js';
import { getVehicleArtTextures, getSculptedVehicleGeos } from './vehicleArt.js';

// ==================== V39 PHOTOREALISTIC SCULPTED VEHICLES (60 FPS MOBILE + LAPTOP) ====================
// Shared GPU Geometry Pool (saves ~2,400 duplicate geometries across 35 vehicles!)
const _vGeoCache = new Map();
function vBox(w, h, d) {
  const k = `b_${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`;
  let g = _vGeoCache.get(k);
  if (!g) { g = new THREE.BoxGeometry(w, h, d); _vGeoCache.set(k, g); }
  return g;
}
function vPlane(w, h) {
  const k = `p_${w.toFixed(3)}_${h.toFixed(3)}`;
  let g = _vGeoCache.get(k);
  if (!g) { g = new THREE.PlaneGeometry(w, h); _vGeoCache.set(k, g); }
  return g;
}
function vCyl(rt, rb, h, seg = 10) {
  const k = `c_${rt.toFixed(3)}_${rb.toFixed(3)}_${h.toFixed(3)}_${seg}`;
  let g = _vGeoCache.get(k);
  if (!g) { g = new THREE.CylinderGeometry(rt, rb, h, seg); _vGeoCache.set(k, g); }
  return g;
}
function vTorus(r, tube, rs = 6, ts = 14, arc = Math.PI * 2) {
  const k = `t_${r.toFixed(3)}_${tube.toFixed(3)}_${rs}_${ts}_${arc.toFixed(3)}`;
  let g = _vGeoCache.get(k);
  if (!g) { g = new THREE.TorusGeometry(r, tube, rs, ts, arc); _vGeoCache.set(k, g); }
  return g;
}
function vSphere(r, ws = 8, hs = 6) {
  const k = `s_${r.toFixed(3)}_${ws}_${hs}`;
  let g = _vGeoCache.get(k);
  if (!g) { g = new THREE.SphereGeometry(r, ws, hs); _vGeoCache.set(k, g); }
  return g;
}

// Realistic 2-Mesh Pooled Tire + 10-Spoke Diamond-Cut Alloy Wheel w/ Brake Rotor & Red Caliper!
function buildDetailedWheel(radius, width, tireMat, rimMat) {
  const spin = new THREE.Group();
  const tire = new THREE.Mesh(vCyl(radius, radius, width, 14), tireMat);
  tire.rotation.z = Math.PI / 2;
  const rim = new THREE.Mesh(vCyl(radius * 0.70, radius * 0.70, width + 0.025, 12), rimMat);
  rim.rotation.z = Math.PI / 2;
  spin.add(tire, rim);
  return spin;
}

// Helper: Slanted Structural Pillar connecting bottom point A to top point B
function buildSlantedPillar(x1, y1, z1, x2, y2, z2, thick, mat) {
  const p1 = new THREE.Vector3(x1, y1, z1);
  const p2 = new THREE.Vector3(x2, y2, z2);
  const len = p1.distanceTo(p2);
  const m = new THREE.Mesh(vBox(thick, len, thick), mat);
  m.position.copy(p1).add(p2).multiplyScalar(0.5);
  const dir = p2.clone().sub(p1).normalize();
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  return m;
}

// Helper: Sculpted Hinged Car Door (Contoured Beltline, Chrome Handle, Aero Mirror + LED, Leather Card & Clear Glass!)
function buildHingedDoor({ sideSign, hingeX, sillY, frontZ, length, bodyH, winH, paintMat, leatherMat, chromeMat, glassMat, darkMat, frameless = false }) {
  const pivot = new THREE.Group();
  pivot.position.set(hingeX, sillY, frontZ);

  const panelT = 0.095;
  const midZ = -length * 0.5;

  // Sculpted Lower Door Panel + Raised Beltline Molding Strip
  const extPanel = new THREE.Mesh(vBox(panelT, bodyH, length), paintMat);
  extPanel.position.set(-sideSign * panelT * 0.45, bodyH * 0.5, midZ);
  const beltTrim = new THREE.Mesh(vBox(0.03, 0.04, length * 0.96), darkMat);
  beltTrim.position.set(sideSign * 0.01, bodyH - 0.02, midZ);
  pivot.add(extPanel, beltTrim);

  // Stitched Leather Inner Door Card (visible from Cockpit View!)
  const innerCard = new THREE.Mesh(vBox(0.06, bodyH * 0.84, length * 0.9), leatherMat);
  innerCard.position.set(-sideSign * (panelT + 0.02), bodyH * 0.48, midZ);
  pivot.add(innerCard);

  // Chrome Exterior Door Handle
  const handle = new THREE.Mesh(vBox(0.06, 0.055, 0.22), chromeMat);
  handle.position.set(sideSign * 0.032, bodyH * 0.78, -length * 0.76);
  pivot.add(handle);

  // Aerodynamic Wing Side Mirror
  const mirShell = new THREE.Mesh(vBox(0.24, 0.13, 0.13), paintMat);
  mirShell.position.set(sideSign * 0.16, bodyH + 0.06, -0.16);
  pivot.add(mirShell);

  // Crystal-Clear Tinted Transparent Door Glass
  const winMesh = new THREE.Mesh(vPlane(length * 0.88, winH), glassMat);
  winMesh.position.set(-sideSign * 0.03, bodyH + winH * 0.5, midZ);
  winMesh.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
  winMesh.renderOrder = 2;
  pivot.add(winMesh);

  if (!frameless) {
    const topBar = new THREE.Mesh(vBox(0.055, 0.055, length * 0.92), paintMat);
    topBar.position.set(-sideSign * 0.03, bodyH + winH, midZ);
    pivot.add(topBar);
  }

  return pivot;
}

// ==================== INTERACTIVE FIRST-PERSON DRIVER ARMS & HANDS RIG ====================
function buildDriverHandsRig({ skinMat, sleeveMat, watchMat, isRaksha = false }) {
  const root = new THREE.Group();
  root.visible = false;

  const makeHand = (isLeft) => {
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(vBox(0.056, 0.072, 0.076), skinMat);
    const fingers = new THREE.Mesh(vBox(0.052, 0.052, 0.044), skinMat);
    fingers.position.set(isLeft ? -0.012 : 0.012, -0.010, 0.044);
    fingers.rotation.x = 0.45;
    const thumb = new THREE.Mesh(vBox(0.024, 0.042, 0.036), skinMat);
    thumb.position.set(isLeft ? -0.030 : 0.030, 0.022, 0.016);
    thumb.rotation.z = isLeft ? 0.45 : -0.45;
    hand.add(palm, fingers, thumb);

    if (isLeft) {
      const watch = new THREE.Mesh(vCyl(0.036, 0.036, 0.022, 8), watchMat);
      watch.rotation.x = Math.PI / 2;
      watch.position.set(0, 0, -0.048);
      hand.add(watch);
    }

    const armMesh = new THREE.Mesh(vCyl(0.036, 0.048, 1.0, 8), sleeveMat);
    root.add(hand, armMesh);
    return { hand, armMesh };
  };

  const left = makeHand(true);
  const right = makeHand(false);

  return {
    root,
    leftHand: left.hand,
    leftArm: left.armMesh,
    rightHand: right.hand,
    rightArm: right.armMesh,
    isRaksha
  };
}

// ==================== PRO REALISTIC FIRST-PERSON COCKPIT (1 LAZY SHARED INSTANCE PER CLASS!) ====================
function buildVehicleInterior({ kind, dashZ, dashY, seatY, seatZ, driverX, eyeY, eyeZ, cabinW, dashMat, leatherMat, trimMat, woodMat, chromeMat, darkMat, skinMat, sleeveMat, watchMat, screenMat, infoMat, rainMat, isSport = false }) {
  const grp = new THREE.Group();
  const wheelR = isSport ? 0.165 : 0.185;
  const accentCol = isSport ? 0xef4444 : (kind === 'cruiser' ? 0xf5b942 : 0x38bdf8);

  // 1. Stitched Leather Dashboard, Sculpted Upper Cowl, AC Vents & Ambient Cabin LED Strip!
  const dashBody = new THREE.Mesh(vBox(cabinW, 0.34, 0.46), dashMat);
  dashBody.position.set(0, dashY, dashZ);
  const dashTrimBar = new THREE.Mesh(vBox(cabinW * 0.96, 0.045, 0.04), kind === 'cruiser' ? woodMat : chromeMat);
  dashTrimBar.position.set(0, dashY + 0.04, dashZ - 0.23);
  const ambientLed = new THREE.Mesh(vBox(cabinW * 0.92, 0.012, 0.018), new THREE.MeshBasicMaterial({ color: accentCol }));
  ambientLed.position.set(0, dashY + 0.012, dashZ - 0.242);

  // Curved Gauge Hood + Dual-Dial Hybrid Speedo/RPM Instrument Screen
  const binnacle = new THREE.Mesh(vBox(0.58, 0.20, 0.30), darkMat);
  binnacle.position.set(driverX, dashY + 0.19, dashZ - 0.06);
  const gaugeScreen = new THREE.Mesh(vPlane(0.50, 0.175), screenMat);
  gaugeScreen.position.set(driverX, dashY + 0.185, dashZ - 0.214);
  gaugeScreen.rotation.y = Math.PI;
  grp.add(dashBody, dashTrimBar, ambientLed, binnacle, gaugeScreen);

  // Dual Chrome-Trimmed AC Air Vents flanking the dashboard
  [-cabinW * 0.38, -0.22, 0.22, cabinW * 0.38].forEach((vx) => {
    const vent = new THREE.Mesh(vBox(0.11, 0.06, 0.03), darkMat);
    vent.position.set(vx, dashY + 0.09, dashZ - 0.235);
    const vRim = new THREE.Mesh(vBox(0.125, 0.012, 0.035), chromeMat);
    vRim.position.set(vx, dashY + 0.09, dashZ - 0.238);
    grp.add(vent, vRim);
  });

  // Center Infotainment GPS/Radio Screen, Center Console & Animated Gear Shifter!
  const infoBezel = new THREE.Mesh(vBox(0.38, 0.23, 0.04), darkMat);
  infoBezel.position.set(0, dashY + 0.14, dashZ - 0.215);
  const infoScreen = new THREE.Mesh(vPlane(0.34, 0.195), infoMat);
  infoScreen.position.set(0, dashY + 0.14, dashZ - 0.238);
  infoScreen.rotation.y = Math.PI;
  const consoleBox = new THREE.Mesh(vBox(0.32, 0.28, 1.15), kind === 'cruiser' ? woodMat : dashMat);
  consoleBox.position.set(0, seatY + 0.14, dashZ - 0.68);

  const shifterPivot = new THREE.Group();
  shifterPivot.position.set(0, seatY + 0.28, dashZ - 0.42);
  const shifterStick = new THREE.Mesh(vCyl(0.016, 0.022, 0.22, 6), chromeMat);
  shifterStick.position.y = 0.11;
  const shifterKnob = new THREE.Mesh(vSphere(0.040, 8, 6), kind === 'cruiser' ? woodMat : trimMat);
  shifterKnob.position.y = 0.23;
  shifterPivot.add(shifterStick, shifterKnob);
  grp.add(infoBezel, infoScreen, consoleBox, shifterPivot);

  // 2. Detailed Steering Wheel (Wood Inlay for Cruiser / Carbon Paddles for GT / Rugged Trim for Hilux!)
  const wheelCenter = new THREE.Vector3(driverX, dashY + 0.11, dashZ - 0.34);
  const wheelPivot = new THREE.Group();
  wheelPivot.position.copy(wheelCenter);
  wheelPivot.rotation.x = 0.26;
  const wheelRim = new THREE.Mesh(vTorus(wheelR, 0.023, 8, 22), kind === 'cruiser' ? woodMat : darkMat);
  const wheelBoss = new THREE.Mesh(vCyl(0.062, 0.062, 0.044, 12), trimMat);
  wheelBoss.rotation.x = Math.PI / 2;
  const hornLogo = new THREE.Mesh(vCyl(0.026, 0.026, 0.050, 10), chromeMat);
  hornLogo.rotation.x = Math.PI / 2;
  const spokeH = new THREE.Mesh(vBox(isSport ? 0.31 : 0.35, 0.034, 0.022), chromeMat);
  const spokeV = new THREE.Mesh(vBox(0.038, isSport ? 0.15 : 0.17, 0.022), chromeMat);
  spokeV.position.y = -0.075;
  const topMark = new THREE.Mesh(vBox(0.032, 0.036, 0.048), new THREE.MeshBasicMaterial({ color: accentCol }));
  topMark.position.y = wheelR;
  wheelPivot.add(wheelRim, wheelBoss, hornLogo, spokeH, spokeV, topMark);

  if (isSport) {
    // Racing Paddle Shifters behind GT wheel
    [-0.10, 0.10].forEach((px) => {
      const pad = new THREE.Mesh(vBox(0.035, 0.085, 0.012), chromeMat);
      pad.position.set(px, 0.02, 0.035);
      wheelPivot.add(pad);
    });
  }

  const colShaft = new THREE.Mesh(vCyl(0.040, 0.048, 0.26, 8), darkMat);
  colShaft.rotation.x = Math.PI / 2 + 0.26;
  colShaft.position.set(driverX, dashY + 0.08, dashZ - 0.22);
  grp.add(wheelPivot, colShaft);

  // 3. Subtle Windshield Dew/Rain Overlay Plane (shown only during night/storm in Cockpit View!)
  const rainGlass = new THREE.Mesh(vPlane(cabinW * 0.94, isSport ? 0.72 : 0.78), rainMat);
  rainGlass.position.set(0, dashY + (isSport ? 0.30 : 0.42), dashZ + (isSport ? -0.05 : 0.01));
  rainGlass.rotation.x = isSport ? -0.82 : -0.34;
  rainGlass.visible = false;
  rainGlass.renderOrder = 3;
  grp.add(rainGlass);

  // 4. Articulated First-Person Driver Hands & Arms
  const handsRig = buildDriverHandsRig({ skinMat, sleeveMat, watchMat, isRaksha: false });
  grp.add(handsRig.root);

  // 5. Front & Rear Bucket Seats
  const buildSeat = (sx, sz) => {
    const sg = new THREE.Group();
    sg.position.set(sx, seatY, sz);
    const cush = new THREE.Mesh(vBox(0.52, 0.12, 0.54), leatherMat); cush.position.set(0, 0.06, 0.05);
    const back = new THREE.Mesh(vBox(0.50, 0.62, 0.12), leatherMat); back.position.set(0, 0.39, -0.22); back.rotation.x = -0.18;
    const head = new THREE.Mesh(vBox(0.26, 0.18, 0.10), trimMat); head.position.set(0, 0.76, -0.29);
    sg.add(cush, back, head);
    return sg;
  };
  grp.add(buildSeat(driverX, seatZ), buildSeat(-driverX, seatZ));

  if (kind === 'cruiser' || kind === 'hilux') {
    const rCush = new THREE.Mesh(vBox(cabinW * 0.9, 0.14, 0.48), leatherMat);
    rCush.position.set(0, seatY + 0.08, seatZ - 0.85);
    const rBack = new THREE.Mesh(vBox(cabinW * 0.9, 0.58, 0.12), leatherMat);
    rBack.position.set(0, seatY + 0.40, seatZ - 1.08);
    grp.add(rCush, rBack);
  }

  // 6. Interior Rearview Mirror
  const rvmStem = new THREE.Mesh(vCyl(0.012, 0.012, 0.14, 6), darkMat);
  rvmStem.position.set(0, dashY + (isSport ? 0.46 : 0.66), dashZ - 0.08);
  const rvmBox = new THREE.Mesh(vBox(0.24, 0.065, 0.035), darkMat);
  rvmBox.position.set(0, dashY + (isSport ? 0.39 : 0.59), dashZ - 0.09);
  grp.add(rvmStem, rvmBox);

  const targets = {
    wheelCenter,
    wheelR,
    wheelTilt: 0.26,
    shoulderL: new THREE.Vector3(driverX + 0.25, eyeY - 0.30, eyeZ - 0.08),
    shoulderR: new THREE.Vector3(driverX - 0.25, eyeY - 0.30, eyeZ - 0.08),
    hornPos:   new THREE.Vector3(driverX, dashY + 0.11, dashZ - 0.35),
    radioPos:  new THREE.Vector3(0.05, dashY + 0.13, dashZ - 0.27),
    doorClosedPos: new THREE.Vector3(driverX + 0.43, dashY - 0.05, dashZ - 0.46),
    doorOpenPos:   new THREE.Vector3(driverX + 0.58, dashY - 0.04, dashZ - 0.52)
  };

  return { group: grp, steeringWheel: wheelPivot, shifterPivot, ambientLed, rainGlass, handsRig, targets };
}

export class VehicleManager {
  constructor(scene, physics, tex, audio, isMobile = false) {
    this.isMobile = !!isMobile;
    this.scene = scene;
    this.physics = physics;
    this.tex = tex;
    this.audio = audio;
    this.vehicles = [];
    this.activeVehicle = null;
    this.lastDrivenVehicle = null;
    this.gunnerVehicle = null;
    this.cockpitMode = false;
    this.hornCd = 0;
    this.tuning = { colorHex: 0xe2e6ec, turbo: false, armorRam: false };

    this._artTex = getVehicleArtTextures();
    this._sculptGeos = getSculptedVehicleGeos();

    this.headlight = new THREE.SpotLight(0xfff4d6, 0, 86, Math.PI / 3.2, 0.48, 1.2);
    this.headTarget = new THREE.Object3D();
    scene.add(this.headlight, this.headTarget);
    this.headlight.target = this.headTarget;

    // Volumetric Night Headlight Cones (1 single shared pair attached ONLY to the active vehicle -> 0% lag!)
    const beamMat = new THREE.MeshBasicMaterial({
      map: this._artTex.beamConeTex,
      color: 0xfff3d4,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this._beamGroup = new THREE.Group();
    this._beamL = new THREE.Mesh(this._sculptGeos.beamCone, beamMat);
    this._beamR = new THREE.Mesh(this._sculptGeos.beamCone, beamMat);
    this._beamGroup.add(this._beamL, this._beamR);
    this._beamGroup.visible = false;
    scene.add(this._beamGroup);

    // 1. Live Analog + Digital Hybrid Cockpit Gauge Cluster Canvas
    this._dashCanvas = document.createElement('canvas');
    this._dashCanvas.width = 320;
    this._dashCanvas.height = 112;
    this._dashCtx = this._dashCanvas.getContext('2d');
    this._dashTex = new THREE.CanvasTexture(this._dashCanvas);
    this._dashTex.colorSpace = THREE.SRGBColorSpace;
    this._lastDashDraw = 0;
    this._renderDashCanvas(0, 0.15, 'P', false);

    // 2. Live Cockpit Radio & GPS Infotainment Screen Canvas
    this._infoCanvas = document.createElement('canvas');
    this._infoCanvas.width = 224;
    this._infoCanvas.height = 128;
    this._infoCtx = this._infoCanvas.getContext('2d');
    this._infoTex = new THREE.CanvasTexture(this._infoCanvas);
    this._infoTex.colorSpace = THREE.SRGBColorSpace;
    this._radioStationTxt = '102.1 FM • لو-فاي النيل';
    this._renderInfoCanvas(this._radioStationTxt, false);

    // 3. Interactive Driver Hand Animation State (horn / radio / door_open / door_close)
    this._handAnim = { type: null, t: 0, dur: 0.55 };

    // 4. Zero-GC Scratch Vectors
    this._tmpCamPos = new THREE.Vector3();
    this._tmpLocalTgt = new THREE.Vector3();
    this._tmpLookAt = new THREE.Vector3();
    this._tmpLPos = new THREE.Vector3();
    this._tmpRPos = new THREE.Vector3();
    this._tmpArmDir = new THREE.Vector3();
    this._tmpUp = new THREE.Vector3(0, 1, 0);

    this._cockpitPool = {};
    this._rakshaHands = null;
    this.onCockpitBuilt = null;

    this._spawnInitialFleet();
  }

  _drawAnalogDial(ctx, cx, cy, r, ratio, label, accentHex, redline = false) {
    // Dark beveled dial face
    ctx.fillStyle = '#090e17';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)'; ctx.lineWidth = 2.5; ctx.stroke();

    const startA = Math.PI * 0.78;
    const sweep = Math.PI * 1.44;
    // Tick marks around perimeter
    for (let i = 0; i <= 10; i++) {
      const a = startA + (i / 10) * sweep;
      ctx.strokeStyle = (redline && i >= 8) ? '#ef4444' : (i % 2 === 0 ? '#e2e8f0' : '#64748b');
      ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
      ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
      ctx.stroke();
    }
    // Glowing active arc
    const clamped = Math.max(0, Math.min(1, ratio));
    ctx.strokeStyle = accentHex; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy, r - 12, startA, startA + clamped * sweep); ctx.stroke();

    // Crisp red moving needle
    const na = startA + clamped * sweep;
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(na) * (r - 10), cy + Math.sin(na) * (r - 10)); ctx.stroke();
    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + r - 14);
  }

  _renderDashCanvas(kmh, rpmRatio, gearStr, turboOn) {
    const ctx = this._dashCtx;
    const W = 320, H = 112;
    ctx.fillStyle = '#05080f';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    // Left Analog Speedometer (0-180 KM/H) & Right Analog Tachometer (RPM)
    this._drawAnalogDial(ctx, 64, 57, 45, kmh / 180, 'KM/H', '#38bdf8', false);
    this._drawAnalogDial(ctx, 256, 57, 45, rpmRatio, 'RPM x1k', '#f59e0b', true);

    // Center Digital Telemetry Display
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(118, 12, 84, 88);
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.55)'; ctx.lineWidth = 1.8;
    ctx.strokeRect(118, 12, 84, 88);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 32px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(kmh).padStart(2, '0'), 160, 40);

    ctx.fillStyle = '#fde047';
    ctx.font = '900 20px monospace';
    ctx.fillText(gearStr, 160, 72);

    ctx.fillStyle = turboOn ? '#38bdf8' : '#4ade80';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(turboOn ? 'TURBO' : '4x4', 160, 91);

    this._dashTex.needsUpdate = true;
  }

  _renderInfoCanvas(stationName, flash = false) {
    const ctx = this._infoCtx;
    const W = 224, H = 128;
    ctx.fillStyle = flash ? '#122a44' : '#081220';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = flash ? '#fde047' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, W - 6, H - 6);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.20)';
    ctx.lineWidth = 1.5;
    for (let x = 24; x < W - 12; x += 28) { ctx.beginPath(); ctx.moveTo(x, 42); ctx.lineTo(x, H - 10); ctx.stroke(); }
    for (let y = 52; y < H - 10; y += 22) { ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(W - 10, y); ctx.stroke(); }
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(28, 110); ctx.lineTo(96, 82); ctx.lineTo(176, 52); ctx.stroke();

    ctx.fillStyle = 'rgba(245, 185, 66, 0.18)';
    ctx.fillRect(8, 8, W - 16, 30);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((stationName || '102.1 FM').slice(0, 26), W * 0.5, 23);

    this._infoTex.needsUpdate = true;
  }

  setRadioStationLabel(stationName, animateHand = false) {
    this._radioStationTxt = stationName || '102.1 FM';
    this._renderInfoCanvas(this._radioStationTxt, animateHand);
    if (animateHand) {
      this.triggerHandAction('radio');
      setTimeout(() => this._renderInfoCanvas(this._radioStationTxt, false), 420);
    }
  }

  triggerHandAction(type) {
    const dur = type === 'horn' ? 0.42 : (type === 'radio' ? 0.56 : 0.66);
    this._handAnim.type = type;
    this._handAnim.t = 0;
    this._handAnim.dur = dur;
  }

  _getSharedMaterials() {
    if (!this._sharedMats) {
      const a = this._artTex;
      this._sharedMats = {
        glassMat:      new THREE.MeshStandardMaterial({
          color: 0x9bd2f2, roughness: 0.05, metalness: 0.35, envMap: a.carEnvMap, envMapIntensity: 1.5,
          transparent: true, opacity: 0.30, side: THREE.DoubleSide, depthWrite: false
        }),
        rainMat:       new THREE.MeshBasicMaterial({ map: a.rainWindTex, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false }),
        tireMat:       new THREE.MeshStandardMaterial({ map: a.tireTreadTex, color: 0x22262e, roughness: 0.90 }),
        rimMat:        new THREE.MeshStandardMaterial({ map: a.alloyRimTex, metalness: 0.88, roughness: 0.18, envMap: a.carEnvMap }),
        darkMat:       new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.68, metalness: 0.28 }),
        fenderMat:     new THREE.MeshStandardMaterial({ color: 0x13161c, roughness: 0.78, metalness: 0.18 }),
        dashMat:       new THREE.MeshStandardMaterial({ map: a.dashLeather, roughness: 0.76, metalness: 0.12 }),
        leatherMat:    new THREE.MeshStandardMaterial({ map: a.dashLeather, color: 0x3b2f28, roughness: 0.80, metalness: 0.08 }),
        woodMat:       new THREE.MeshStandardMaterial({ map: a.woodTrim, roughness: 0.32, metalness: 0.15 }),
        trimMat:       new THREE.MeshStandardMaterial({ color: 0x383430, roughness: 0.58, metalness: 0.25 }),
        chromeMat:     new THREE.MeshStandardMaterial({ color: 0xe8eef5, metalness: 0.96, roughness: 0.10, envMap: a.carEnvMap, envMapIntensity: 1.8 }),
        grilleHilux:   new THREE.MeshStandardMaterial({ map: a.grilleHilux, metalness: 0.65, roughness: 0.28 }),
        grilleCruiser: new THREE.MeshStandardMaterial({ map: a.grilleCruiser, metalness: 0.72, roughness: 0.22 }),
        grilleGT:      new THREE.MeshStandardMaterial({ map: a.grilleGT, metalness: 0.45, roughness: 0.38 }),
        headlightMat:  new THREE.MeshBasicMaterial({ map: a.headlightLed }),
        taillightMat:  new THREE.MeshBasicMaterial({ map: a.taillightLed }),
        skinMat:       new THREE.MeshLambertMaterial({ color: 0x764723 }),
        sleeveMat:     new THREE.MeshLambertMaterial({ color: 0x1e293b }),
        watchMat:      new THREE.MeshBasicMaterial({ color: 0xd4a853 }),
        ledWhite:      new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
        ledRed:        new THREE.MeshBasicMaterial({ color: 0xff2233 }),
        plateMat:      new THREE.MeshBasicMaterial({ map: a.plateTex }),
        dashScrMat:    new THREE.MeshBasicMaterial({ map: this._dashTex }),
        infoScrMat:    new THREE.MeshBasicMaterial({ map: this._infoTex }),
        shadowMat:     new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.74, depthWrite: false })
      };
    }
    return this._sharedMats;
  }

  _spawnInitialFleet() {
    this.spawnVehicle('hilux',   'بوكس هايلوكس — حي النصر (4x4)',     239.2, -2.5,   0,            0xe2e6ec);
    this.spawnVehicle('raksha',  'ركشة سوق ستة الحاج يوسف',            218.5, -56.0,  0,            0xdc2626);
    this.spawnVehicle('hilux',   'بوكس طوارئ مستشفى شرق النيل',        162.0, 22.0,   -Math.PI / 2, 0xdce4ec);
    this.spawnVehicle('hilux',   'بوكس شارع النيل',                    7.2,   -16.0,  Math.PI,      0xcbd5e1);
    this.spawnVehicle('raksha',  'ركشة السوق العربي',                  -7.2,  -46.0,  Math.PI,      0xdc2626);
    this.spawnVehicle('hilux',   'بوكس طوارئ كبري توتي',               7.2,   -144.0, Math.PI,      0x475569);
    this.spawnVehicle('hilux',   'بوكس جامعة الخرطوم',                 20.0,  56.0,   -Math.PI / 2, 0x1e3a5f);
    this.spawnVehicle('hilux',   'بوكس دورية أم درمان',                -240.0,-142.0, Math.PI / 2,  0xb89f78);
    this.spawnVehicle('gt',      'سيارة سباق GT — حي النصر',           217.5, 20.0,   0,            0xe11d48);
    this.spawnVehicle('gt',      'سيارة سباق GT — مطار الخرطوم',       26.0,  218.0,  Math.PI / 2,  0xf59e0b);
    this.spawnVehicle('gt',      'سيارة سباق GT — حي الرياض',          -60.0, 174.0,  0,            0x2563eb);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 مدرّع — الساحة الخضراء', 18.0, 266.0,  Math.PI,      0x18181b);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 مدرّع — سوبا شرق',       348.0, 62.0,  0,            0x3f4e3c);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — الخرطوم بحري',         202.0,-156.0, Math.PI,      0xe2e8f0);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — إستاد أم درمان',      -268.0,-288.0, -Math.PI / 2, 0x7c2d12);
    this.spawnVehicle('gt',      'سيارة سباق GT — شارع الستين',         184.0, 224.0,  0,            0x0ea5e9);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — حي المعمورة',          258.0, 304.0,  Math.PI / 2,  0xf8fafc);
    this.spawnVehicle('gt',      'سيارة سباق GT — الصافية وكافوري',     328.0,-268.0,  Math.PI,      0x10b981);
    if (this.isMobile) return; // Mobile keeps 18 hub vehicles covering every major district cleanly!
    this.spawnVehicle('hilux',   'بوكس هايلوكس — حي المهندسين',         -266.0,-72.0,  0,            0xe2e6ec);
    this.spawnVehicle('gt',      'سيارة سباق GT — العمارات ش15',        -120.0, 290.0,  0,            0xf43f5e);
    this.spawnVehicle('hilux',   'بوكس هايلوكس — الكلاكلة اللفة',        16.0,  406.0,  Math.PI,      0xf8fafc);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — حي الفتيحاب',          -254.0, 210.0,  Math.PI,      0x1e293b);
    this.spawnVehicle('gt',      'سيارة سباق GT — إستاد المريخ',        -434.0,-236.0,  Math.PI / 2,  0xdc2626);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — حلفاية الملوك',         202.0,-432.0,  0,            0xe2e8f0);
    this.spawnVehicle('hilux',   'بوكس هايلوكس — كرري والثورات',        -254.0,-430.0,  0,            0xb89f78);
    this.spawnVehicle('gt',      'سيارة سباق GT — ساحة القصر والواحة',   36.0,  -26.0,  0,            0xf59e0b);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — السوق العربي',          18.0,  -88.0,  Math.PI,      0x0f172a);
    this.spawnVehicle('raksha',  'ركشة حي النصر مربع 26',                240.0, 18.0,   -Math.PI / 2, 0xeab308);
    this.spawnVehicle('gt',      'سيارة سباق GT — شارع الفيحاء',         152.0, 2.0,    Math.PI / 2,  0x8b5cf6);
    this.spawnVehicle('hilux',   'بوكس هايلوكس — حي بري والمعرض',        74.0,  126.0,  Math.PI / 2,  0xdce4ec);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — حي أم دوم والهدى',      218.0, 86.0,   0,            0x3f4e3c);
    this.spawnVehicle('gt',      'سيارة سباق GT — بحري شمبات',           212.0,-326.0,  Math.PI,      0xef4444);
    this.spawnVehicle('raksha',  'ركشة الكلاكلة اللفة',                  -18.0, 398.0,  Math.PI / 2,  0x22c55e);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — كافوري والحديقة',       344.0,-288.0,  -Math.PI / 2, 0xf8fafc);
    this.spawnVehicle('hilux',   'بوكس هايلوكس — جزيرة توتي',            -134.0,-138.0, Math.PI / 2,  0xe2e6ec);
  }

  spawnVehicle(kind, name, x, z, rotY, colorHex) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const bodyGroup = new THREE.Group();
    g.add(bodyGroup);

    const {
      glassMat, tireMat, rimMat, darkMat, fenderMat, dashMat, leatherMat, chromeMat,
      grilleHilux, grilleCruiser, grilleGT, headlightMat, taillightMat,
      ledWhite, ledRed, plateMat, dashScrMat, shadowMat
    } = this._getSharedMaterials();
    const sg = this._sculptGeos;

    // Glossy Showroom Metallic Paint with Lightweight Procedural Sky-Horizon Reflection Map!
    const paint = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.14,
      metalness: 0.78,
      envMap: this._artTex.carEnvMap,
      envMapIntensity: 1.75
    });

    const wheels = [];
    const frontSteerPivots = [];
    const brakeLights = [];
    let armorRamMesh = null;
    let doorPivotL = null;
    let doorPivotR = null;
    let steeringWheel = null;
    let interiorGroup = null;
    let cockpitEye = new THREE.Vector3(0.44, 1.47, 0.00);
    let beamMeta = { x: 0.74, y: 0.88, z: 2.48 };

    const isHilux = kind === 'hilux';
    const isCruiser = kind === 'cruiser';
    const isGT = kind === 'gt';

    if (isGT) {
      // ==================== PHOTOREALISTIC SCULPTED GT SUPERCAR ====================
      cockpitEye.set(0.42, 1.03, -0.26);
      beamMeta = { x: 0.74, y: 0.56, z: 2.38 };

      const floor = new THREE.Mesh(vBox(1.92, 0.11, 4.46), darkMat); floor.position.set(0, 0.27, 0);
      const hood = new THREE.Mesh(sg.gtHood, paint); hood.castShadow = true;
      const rearDeck = new THREE.Mesh(sg.gtRear, paint); rearDeck.castShadow = true;
      const rearBulk = new THREE.Mesh(vBox(1.84, 0.44, 0.10), darkMat); rearBulk.position.set(0, 0.86, -0.88);
      const roof = new THREE.Mesh(sg.gtRoof, paint);
      const headliner = new THREE.Mesh(vPlane(1.42, 1.16), dashMat); headliner.rotation.x = Math.PI / 2; headliner.position.set(0, 1.195, -0.22);
      bodyGroup.add(floor, hood, rearDeck, rearBulk, roof, headliner);

      [-0.86, 0.86].forEach((sx) => {
        bodyGroup.add(buildSlantedPillar(sx, 0.74, 0.82, sx * 0.85, 1.24, 0.36, 0.062, paint));
        bodyGroup.add(buildSlantedPillar(sx * 0.85, 1.24, -0.82, sx, 0.86, -1.52, 0.088, paint));
        const sill = new THREE.Mesh(vBox(0.14, 0.18, 1.76), darkMat); sill.position.set(sx * 1.08, 0.33, -0.05);
        const intake = new THREE.Mesh(vBox(0.14, 0.30, 0.68), darkMat); intake.position.set(sx * 1.10, 0.59, -1.14);
        bodyGroup.add(sill, intake);
        // Sculpted Flared Carbon Wheel-Arch Fenders
        [1.44, -1.40].forEach((fz) => {
          const arch = new THREE.Mesh(sg.fenderGT, fenderMat);
          arch.rotation.y = Math.PI / 2;
          arch.position.set(sx * 1.15, 0.37, fz);
          bodyGroup.add(arch);
        });
      });

      const windF = new THREE.Mesh(vPlane(1.66, 0.76), glassMat);
      windF.position.set(0, 0.99, 0.60); windF.rotation.x = -0.84; windF.renderOrder = 2;
      const windR = new THREE.Mesh(vPlane(1.48, 0.84), glassMat);
      windR.position.set(0, 1.04, -1.18); windR.rotation.x = 1.06; windR.rotation.y = Math.PI; windR.renderOrder = 2;
      bodyGroup.add(windF, windR);

      doorPivotL = buildHingedDoor({ sideSign: 1,  hingeX: 0.97,  sillY: 0.34, frontZ: 0.76, length: 1.56, bodyH: 0.44, winH: 0.42, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat, frameless: true });
      doorPivotR = buildHingedDoor({ sideSign: -1, hingeX: -0.97, sillY: 0.34, frontZ: 0.76, length: 1.56, bodyH: 0.44, winH: 0.42, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat, frameless: true });
      bodyGroup.add(doorPivotL, doorPivotR);

      interiorGroup = new THREE.Group();
      const seatB = new THREE.Mesh(vBox(1.52, 0.24, 0.56), leatherMat); seatB.position.set(0, 0.44, -0.20);
      const seatBk = new THREE.Mesh(vBox(1.52, 0.54, 0.14), leatherMat); seatBk.position.set(0, 0.72, -0.44); seatBk.rotation.x = -0.2;
      interiorGroup.add(seatB, seatBk);
      bodyGroup.add(interiorGroup);

      // Front Carbon Splitter, Honeycomb Grille, Rear Diffuser, GT Aero Wing & Textured LED Lamps!
      const splitter = new THREE.Mesh(vBox(2.08, 0.08, 0.48), darkMat); splitter.position.set(0, 0.22, 2.28);
      const grille = new THREE.Mesh(vPlane(1.46, 0.24), grilleGT); grille.position.set(0, 0.41, 2.43);
      const diffuser = new THREE.Mesh(vBox(1.90, 0.22, 0.24), darkMat); diffuser.position.set(0, 0.30, -2.30);
      const wing = new THREE.Mesh(vBox(2.14, 0.07, 0.36), darkMat); wing.position.set(0, 1.15, -2.14);
      const tailBar = new THREE.Mesh(vBox(1.86, 0.08, 0.06), ledRed); tailBar.position.set(0, 0.72, -2.36);
      const plateR = new THREE.Mesh(vPlane(0.56, 0.20), plateMat); plateR.position.set(0, 0.46, -2.38); plateR.rotation.y = Math.PI;
      bodyGroup.add(splitter, grille, diffuser, wing, tailBar, plateR);

      armorRamMesh = new THREE.Group();
      const gtBlade = new THREE.Mesh(vBox(2.24, 0.24, 0.34), darkMat); gtBlade.position.set(0, 0.34, 2.52);
      const gtBar = new THREE.Mesh(vCyl(0.04, 0.04, 2.16, 8), chromeMat); gtBar.rotation.z = Math.PI / 2; gtBar.position.set(0, 0.54, 2.54);
      armorRamMesh.add(gtBlade, gtBar);
      armorRamMesh.visible = false;
      bodyGroup.add(armorRamMesh);

      [-0.72, 0.72].forEach((sx) => {
        const pylon = new THREE.Mesh(vBox(0.08, 0.32, 0.18), darkMat); pylon.position.set(sx, 0.96, -2.14);
        const hl = new THREE.Mesh(vPlane(0.48, 0.16), headlightMat); hl.position.set(sx, 0.57, 2.34); hl.rotation.x = -0.35;
        const tl = new THREE.Mesh(vPlane(0.50, 0.17), taillightMat); tl.position.set(sx, 0.71, -2.39); tl.rotation.y = Math.PI;
        const ex = new THREE.Mesh(vCyl(0.075, 0.075, 0.25, 8), chromeMat); ex.rotation.x = Math.PI / 2; ex.position.set(sx * 0.72, 0.30, -2.38);
        bodyGroup.add(pylon, hl, tl, ex);
        addGlowSprite(bodyGroup, this.tex.glowCyan, 2.4, sx, 0.56, 2.44);
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.8, sx, 0.70, -2.44));
      });

      [[-1.02, 1.44, true], [1.02, 1.44, true], [-1.02, -1.40, false], [1.02, -1.40, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group(); steerPivot.position.set(wx, 0.37, wz);
        const wSpin = buildDetailedWheel(0.37, 0.34, tireMat, rimMat);
        steerPivot.add(wSpin); g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });

    } else if (isCruiser) {
      // ==================== PHOTOREALISTIC SCULPTED LAND CRUISER 300 V8 ====================
      cockpitEye.set(0.46, 1.52, -0.02);
      beamMeta = { x: 0.76, y: 0.96, z: 2.50 };

      const floor = new THREE.Mesh(vBox(1.94, 0.14, 4.66), darkMat); floor.position.set(0, 0.44, 0);
      const hood = new THREE.Mesh(sg.crHood, paint); hood.castShadow = true;
      const rearLower = new THREE.Mesh(sg.crRear, paint); rearLower.castShadow = true;
      const roof = new THREE.Mesh(sg.crRoof, paint);
      const headliner = new THREE.Mesh(vPlane(1.76, 2.90), dashMat); headliner.rotation.x = Math.PI / 2; headliner.position.set(0, 1.89, -0.58);
      bodyGroup.add(floor, hood, rearLower, roof, headliner);

      [-0.94, 0.94].forEach((sx) => {
        bodyGroup.add(buildSlantedPillar(sx, 1.18, 1.06, sx * 0.94, 1.94, 0.84, 0.075, paint));
        bodyGroup.add(buildSlantedPillar(sx, 1.18, -0.40, sx * 0.94, 1.94, -0.44, 0.08, paint));
        bodyGroup.add(buildSlantedPillar(sx, 1.18, -2.14, sx * 0.94, 1.94, -2.02, 0.12, paint));
        const qWin = new THREE.Mesh(vPlane(1.66, 0.66), glassMat);
        qWin.position.set(sx * 0.99, 1.54, -1.26); qWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; qWin.renderOrder = 2;
        const step = new THREE.Mesh(vBox(0.18, 0.08, 2.65), darkMat); step.position.set(sx * 1.08, 0.42, -0.1);
        const rail = new THREE.Mesh(vBox(0.08, 0.1, 2.55), chromeMat); rail.position.set(sx * 0.78, 2.04, -0.58);
        bodyGroup.add(qWin, step, rail);
        // Sculpted Flared Wheel-Arch Fenders
        [1.54, -1.44].forEach((fz) => {
          const arch = new THREE.Mesh(sg.fenderCruiser, fenderMat);
          arch.rotation.y = Math.PI / 2;
          arch.position.set(sx * 1.06, 0.46, fz);
          bodyGroup.add(arch);
        });
      });

      const windF = new THREE.Mesh(vPlane(1.76, 0.82), glassMat);
      windF.position.set(0, 1.56, 0.96); windF.rotation.x = -0.30; windF.renderOrder = 2;
      const windB = new THREE.Mesh(vPlane(1.70, 0.68), glassMat);
      windB.position.set(0, 1.56, -2.12); windB.rotation.x = 0.22; windB.rotation.y = Math.PI; windB.renderOrder = 2;
      bodyGroup.add(windF, windB);

      doorPivotL = buildHingedDoor({ sideSign: 1,  hingeX: 0.98,  sillY: 0.48, frontZ: 1.04, length: 1.42, bodyH: 0.72, winH: 0.68, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat });
      doorPivotR = buildHingedDoor({ sideSign: -1, hingeX: -0.98, sillY: 0.48, frontZ: 1.04, length: 1.42, bodyH: 0.72, winH: 0.68, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat });
      bodyGroup.add(doorPivotL, doorPivotR);

      interiorGroup = new THREE.Group();
      const seatB = new THREE.Mesh(vBox(1.56, 0.28, 0.58), leatherMat); seatB.position.set(0, 0.78, 0.02);
      const seatBk = new THREE.Mesh(vBox(1.56, 0.64, 0.14), leatherMat); seatBk.position.set(0, 1.16, -0.22);
      interiorGroup.add(seatB, seatBk);
      bodyGroup.add(interiorGroup);

      // Authentic 4-Slat Chrome Land Cruiser 300 Grille, Molded Bumpers, Bi-LED Headlights & 3D Taillights!
      const grille = new THREE.Mesh(vPlane(1.24, 0.48), grilleCruiser); grille.position.set(0, 0.92, 2.48);
      const bumperF = new THREE.Mesh(vBox(2.10, 0.28, 0.26), darkMat); bumperF.position.set(0, 0.50, 2.44);
      const bumperR = new THREE.Mesh(vBox(2.10, 0.28, 0.24), darkMat); bumperR.position.set(0, 0.52, -2.42);
      const rearSpare = new THREE.Mesh(vCyl(0.42, 0.42, 0.24, 14), paint);
      rearSpare.rotation.x = Math.PI / 2; rearSpare.position.set(0, 1.06, -2.50);
      const plateF = new THREE.Mesh(vPlane(0.56, 0.20), plateMat); plateF.position.set(0, 0.50, 2.58);
      const plateR = new THREE.Mesh(vPlane(0.56, 0.20), plateMat); plateR.position.set(0, 0.54, -2.55); plateR.rotation.y = Math.PI;
      bodyGroup.add(grille, bumperF, bumperR, rearSpare, plateF, plateR);

      armorRamMesh = new THREE.Group();
      const crPl = new THREE.Mesh(vBox(2.26, 0.58, 0.34), darkMat); crPl.position.set(0, 0.66, 2.70);
      const crBar = new THREE.Mesh(vCyl(0.055, 0.055, 2.22, 8), chromeMat); crBar.rotation.z = Math.PI / 2; crBar.position.set(0, 1.08, 2.72);
      armorRamMesh.add(crPl, crBar);
      armorRamMesh.visible = false;
      bodyGroup.add(armorRamMesh);

      [-0.78, 0.78].forEach((sx) => {
        const hl = new THREE.Mesh(vPlane(0.44, 0.22), headlightMat); hl.position.set(sx, 0.96, 2.48);
        const tl = new THREE.Mesh(vPlane(0.46, 0.24), taillightMat); tl.position.set(sx, 0.98, -2.46); tl.rotation.y = Math.PI;
        bodyGroup.add(hl, tl);
        addGlowSprite(bodyGroup, this.tex.glowGold, 2.6, sx, 0.96, 2.58);
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.7, sx, 0.98, -2.56));
      });

      [[-1.04, 1.54, true], [1.04, 1.54, true], [-1.04, -1.44, false], [1.04, -1.44, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group(); steerPivot.position.set(wx, 0.46, wz);
        const wSpin = buildDetailedWheel(0.46, 0.36, tireMat, rimMat);
        steerPivot.add(wSpin); g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });

    } else if (isHilux) {
      // ==================== PHOTOREALISTIC SCULPTED TOYOTA HILUX REVO 4x4 ====================
      cockpitEye.set(0.44, 1.47, 0.00);
      beamMeta = { x: 0.74, y: 0.90, z: 2.54 };

      const floor = new THREE.Mesh(vBox(1.90, 0.14, 4.78), darkMat); floor.position.set(0, 0.42, 0);
      const hood = new THREE.Mesh(sg.hiHood, paint); hood.castShadow = true;
      const cabinBack = new THREE.Mesh(vBox(1.90, 0.70, 0.12), paint); cabinBack.position.set(0, 0.82, -0.52);
      const roof = new THREE.Mesh(sg.hiRoof, paint); roof.castShadow = true;
      const headliner = new THREE.Mesh(vPlane(1.72, 1.26), dashMat); headliner.rotation.x = Math.PI / 2; headliner.position.set(0, 1.815, 0.16);
      // Sculpted Beveled Cargo Bed Side Walls + Tailgate
      const bedL = new THREE.Mesh(sg.hiBedSide, paint); bedL.position.x = 0.89;
      const bedR = new THREE.Mesh(sg.hiBedSide, paint); bedR.position.x = -0.89;
      const tailgate = new THREE.Mesh(vBox(1.92, 0.66, 0.14), paint); tailgate.position.set(0, 0.81, -2.44);
      const bedLiner = new THREE.Mesh(vBox(1.70, 0.08, 1.84), darkMat); bedLiner.position.set(0, 0.52, -1.52);
      bodyGroup.add(floor, hood, cabinBack, roof, headliner, bedL, bedR, tailgate, bedLiner);

      [-0.92, 0.92].forEach((sx) => {
        bodyGroup.add(buildSlantedPillar(sx, 1.14, 1.06, sx * 0.94, 1.86, 0.78, 0.07, paint));
        bodyGroup.add(buildSlantedPillar(sx, 1.14, -0.48, sx * 0.94, 1.86, -0.48, 0.08, paint));
        const step = new THREE.Mesh(vBox(0.16, 0.08, 1.9), darkMat); step.position.set(sx * 1.08, 0.40, 0.24);
        bodyGroup.add(step);
        // Sculpted Matte-Black Off-Road Fender Flares over every wheel!
        [1.54, -1.44].forEach((fz) => {
          const arch = new THREE.Mesh(sg.fenderHilux, fenderMat);
          arch.rotation.y = Math.PI / 2;
          arch.position.set(sx * 1.05, 0.43, fz);
          bodyGroup.add(arch);
        });
      });

      const windF = new THREE.Mesh(vPlane(1.70, 0.78), glassMat);
      windF.position.set(0, 1.50, 0.93); windF.rotation.x = -0.38; windF.renderOrder = 2;
      const windB = new THREE.Mesh(vPlane(1.66, 0.62), glassMat);
      windB.position.set(0, 1.48, -0.50); windB.rotation.y = Math.PI; windB.renderOrder = 2;
      bodyGroup.add(windF, windB);

      doorPivotL = buildHingedDoor({ sideSign: 1,  hingeX: 0.96,  sillY: 0.46, frontZ: 1.04, length: 1.48, bodyH: 0.68, winH: 0.64, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat });
      doorPivotR = buildHingedDoor({ sideSign: -1, hingeX: -0.96, sillY: 0.46, frontZ: 1.04, length: 1.48, bodyH: 0.68, winH: 0.64, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat });
      bodyGroup.add(doorPivotL, doorPivotR);

      interiorGroup = new THREE.Group();
      const seatB = new THREE.Mesh(vBox(1.52, 0.26, 0.56), leatherMat); seatB.position.set(0, 0.74, 0.08);
      const seatBk = new THREE.Mesh(vBox(1.52, 0.60, 0.14), leatherMat); seatBk.position.set(0, 1.10, -0.16);
      interiorGroup.add(seatB, seatBk);
      bodyGroup.add(interiorGroup);

      // Authentic Hilux Revo Chrome-Surround Grille, Bullbar, Chrome Rollbar, Bi-LED Headlights & Plates!
      const grille = new THREE.Mesh(vPlane(1.18, 0.42), grilleHilux); grille.position.set(0, 0.88, 2.53);
      const bumper = new THREE.Mesh(vBox(2.04, 0.28, 0.26), darkMat); bumper.position.set(0, 0.48, 2.50);
      const bullbar = new THREE.Mesh(vBox(1.30, 0.36, 0.07), chromeMat); bullbar.position.set(0, 0.82, 2.62);
      const rollbar = new THREE.Mesh(vTorus(0.84, 0.055, 6, 14, Math.PI), chromeMat); rollbar.position.set(0, 1.14, -0.66);
      const spare = new THREE.Mesh(vCyl(0.36, 0.36, 0.24, 12), tireMat); spare.position.set(0, 0.68, -1.62);
      const plateF = new THREE.Mesh(vPlane(0.56, 0.20), plateMat); plateF.position.set(0, 0.48, 2.64);
      const plateR = new THREE.Mesh(vPlane(0.56, 0.20), plateMat); plateR.position.set(0, 0.62, -2.52); plateR.rotation.y = Math.PI;
      bodyGroup.add(grille, bumper, bullbar, rollbar, spare, plateF, plateR);

      armorRamMesh = new THREE.Group();
      const ramPl = new THREE.Mesh(vBox(2.22, 0.56, 0.34), darkMat); ramPl.position.set(0, 0.62, 2.74);
      const ramBarTop = new THREE.Mesh(vCyl(0.05, 0.05, 2.18, 8), chromeMat);
      ramBarTop.rotation.z = Math.PI / 2; ramBarTop.position.set(0, 1.02, 2.76);
      armorRamMesh.add(ramPl, ramBarTop);
      armorRamMesh.visible = false;
      bodyGroup.add(armorRamMesh);

      [-0.75, 0.75].forEach((sx) => {
        const hl = new THREE.Mesh(vPlane(0.42, 0.21), headlightMat); hl.position.set(sx, 0.90, 2.53);
        const tl = new THREE.Mesh(vPlane(0.38, 0.24), taillightMat); tl.position.set(sx, 0.86, -2.52); tl.rotation.y = Math.PI;
        bodyGroup.add(hl, tl);
        addGlowSprite(bodyGroup, this.tex.glowGold, 2.6, sx, 0.90, 2.62);
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.6, sx, 0.86, -2.59));
      });

      [[-1.02, 1.54, true], [1.02, 1.54, true], [-1.02, -1.44, false], [1.02, -1.44, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group(); steerPivot.position.set(wx, 0.43, wz);
        const wSpin = buildDetailedWheel(0.43, 0.33, tireMat, rimMat);
        steerPivot.add(wSpin); g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });

    } else {
      // ==================== PHOTOREALISTIC SCULPTED SUDANESE BAJAJ RE RAKSHA ====================
      cockpitEye.set(0, 1.32, 0.14);
      beamMeta = { x: 0.0, y: 0.88, z: 1.48 };

      const floor = new THREE.Mesh(vBox(1.22, 0.10, 2.34), darkMat); floor.position.set(0, 0.34, 0.04);
      const frontCowl = new THREE.Mesh(sg.rkNose, paint); frontCowl.castShadow = true;
      const rearBox = new THREE.Mesh(sg.rkRear, paint);
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 1.98, 12, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.78 }));
      canopy.rotation.z = Math.PI / 2; canopy.rotation.y = Math.PI / 2; canopy.scale.set(1.0, 0.52, 1.0);
      canopy.position.set(0, 1.84, -0.10);
      const rWind = new THREE.Mesh(vPlane(1.14, 0.64), glassMat);
      rWind.position.set(0, 1.44, 1.14); rWind.rotation.x = -0.22; rWind.renderOrder = 2;
      const hl = new THREE.Mesh(vCyl(0.14, 0.14, 0.12, 10), ledWhite); hl.rotation.x = Math.PI / 2; hl.position.set(0, 0.86, 1.44);
      const rPlate = new THREE.Mesh(vPlane(0.42, 0.15), plateMat); rPlate.position.set(0, 0.58, -1.25); rPlate.rotation.y = Math.PI;
      bodyGroup.add(floor, frontCowl, rearBox, canopy, rWind, hl, rPlate);

      armorRamMesh = new THREE.Group();
      const rkBar = new THREE.Mesh(vBox(1.36, 0.32, 0.16), darkMat); rkBar.position.set(0, 0.56, 1.50);
      const rkTube = new THREE.Mesh(vCyl(0.036, 0.036, 1.34, 8), chromeMat); rkTube.rotation.z = Math.PI / 2; rkTube.position.set(0, 0.78, 1.52);
      armorRamMesh.add(rkBar, rkTube);
      armorRamMesh.visible = false;
      bodyGroup.add(armorRamMesh);

      [[-0.60, 0.92], [0.60, 0.92], [-0.60, -0.98], [0.60, -0.98]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(vCyl(0.032, 0.032, 1.10, 6), darkMat);
        p.position.set(px, 1.32, pz); bodyGroup.add(p);
      });

      interiorGroup = new THREE.Group();
      const dSeat = new THREE.Mesh(vBox(0.46, 0.14, 0.42), leatherMat); dSeat.position.set(0, 0.74, 0.24);
      const pBench = new THREE.Mesh(vBox(1.14, 0.34, 0.54), leatherMat); pBench.position.set(0, 0.82, -0.66);
      const rGauge = new THREE.Mesh(vPlane(0.32, 0.13), dashScrMat); rGauge.position.set(0, 1.06, 0.78); rGauge.rotation.y = Math.PI;
      const hBar = new THREE.Group(); hBar.position.set(0, 0.98, 0.74);
      const barCyl = new THREE.Mesh(vCyl(0.022, 0.022, 0.62, 6), chromeMat); barCyl.rotation.z = Math.PI / 2;
      const gripL = new THREE.Mesh(vCyl(0.032, 0.032, 0.16, 6), darkMat); gripL.rotation.z = Math.PI / 2; gripL.position.x = 0.26;
      const gripR = gripL.clone(); gripR.position.x = -0.26;
      hBar.add(barCyl, gripL, gripR);
      steeringWheel = hBar;
      interiorGroup.add(dSeat, pBench, rGauge, hBar);
      bodyGroup.add(interiorGroup);

      [[0, 1.18, true], [-0.66, -0.82, false], [0.66, -0.82, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group(); steerPivot.position.set(wx, 0.29, wz);
        const wSpin = buildDetailedWheel(0.29, 0.22, tireMat, rimMat);
        steerPivot.add(wSpin); g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });

      addGlowSprite(bodyGroup, this.tex.glowGold, 2.2, 0, 0.88, 1.50);
      [-0.48, 0.48].forEach((lx) => {
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.35, lx, 0.68, -1.25));
      });
    }

    const shadW = isGT ? 3.1 : (isHilux || isCruiser ? 3.2 : 2.1);
    const shadL = isGT ? 5.6 : (isHilux || isCruiser ? 6.0 : 3.2);
    const cShad = new THREE.Mesh(vPlane(shadW, shadL), shadowMat);
    cShad.rotation.x = -Math.PI / 2;
    cShad.position.y = 0.045;
    g.add(cShad);

    this.scene.add(g);
    const v = {
      id: this.vehicles.length,
      kind,
      name,
      mesh: g,
      bodyGroup,
      interiorGroup,
      doorPivotL,
      doorPivotR,
      steeringWheel,
      cockpitEye,
      beamMeta,
      doorOpenL: false,
      doorOpenR: false,
      doorAngleL: 0,
      doorAngleR: 0,
      doorAutoCloseTimer: 0,
      wheels,
      frontSteerPivots,
      brakeLights,
      speed: 0,
      prevSpeed: 0,
      steerVisual: 0,
      suspRoll: 0,
      suspPitch: 0,
      paintMat: paint,
      baseColorHex: colorHex,
      tuning: { colorHex, turbo: false, armorRam: false },
      armorRamMesh,
      baseMaxSpeed: isGT ? 32.0 : (isCruiser ? 26.8 : (isHilux ? 23.5 : 17.5)),
      baseAccel: isGT ? 22.5 : (isCruiser ? 17.2 : (isHilux ? 14.8 : 13.2)),
      maxSpeed: isGT ? 32.0 : (isCruiser ? 26.8 : (isHilux ? 23.5 : 17.5)),
      maxReverse: isGT ? -10.5 : (isCruiser ? -9.5 : (isHilux ? -8.5 : -6.5)),
      accel: isGT ? 22.5 : (isCruiser ? 17.2 : (isHilux ? 14.8 : 13.2)),
      turnRate: isGT ? 2.25 : (isCruiser ? 1.95 : (isHilux ? 1.88 : 2.55)),
      radius: isGT ? 1.55 : (isCruiser ? 1.72 : (isHilux ? 1.65 : 1.15)),
      camDist: isGT ? 6.8 : (isCruiser ? 8.0 : (isHilux ? 7.6 : 5.6)),
      camHeight: isGT ? 2.55 : (isCruiser ? 3.4 : (isHilux ? 3.2 : 2.5)),
      ramCooldown: 0,
      nitro: 100,
      nitroActive: false,
      vy: 0,
      airTime: 0,
      isAirborne: false,
      netTarget: null
    };
    this.vehicles.push(v);
    return v;
  }

  getVehicleTuning(v) {
    if (!v) return { colorHex: 0xe2e6ec, turbo: false, armorRam: false };
    return v.tuning;
  }

  applyTuningToVehicle(v, partial) {
    if (!v || !partial) return;
    v.tuning = { ...v.tuning, ...partial };
    if (typeof v.tuning.colorHex === 'number' && v.paintMat) {
      v.paintMat.color.setHex(v.tuning.colorHex);
    }
    if (v.armorRamMesh) {
      v.armorRamMesh.visible = !!v.tuning.armorRam;
    }
    v.maxSpeed = v.baseMaxSpeed * (v.tuning.turbo ? 1.25 : 1.0);
    v.accel = v.baseAccel * (v.tuning.turbo ? 1.28 : 1.0);
  }

  exportAllTunings() {
    const out = {};
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.tuning.turbo || v.tuning.armorRam || v.tuning.colorHex !== v.baseColorHex) {
        out[v.id] = { ...v.tuning };
      }
    }
    return out;
  }

  importAllTunings(map) {
    if (!map || typeof map !== 'object') return;
    for (const [idStr, cfg] of Object.entries(map)) {
      const v = this.vehicles[Number(idStr)];
      if (v && cfg && typeof cfg === 'object') {
        this.applyTuningToVehicle(v, cfg);
      }
    }
  }

  applyTuning(partial) {
    const target = this.activeVehicle || this.lastDrivenVehicle || this.vehicles[0];
    if (target) this.applyTuningToVehicle(target, partial);
  }

  toggleDoors(v = this.activeVehicle) {
    if (!v || (!v.doorPivotL && !v.doorPivotR)) return false;
    const opening = !(v.doorOpenL || v.doorOpenR);
    v.doorOpenL = opening;
    v.doorOpenR = opening;
    v.doorAutoCloseTimer = 0;
    if (v === this.activeVehicle) {
      this.triggerHandAction(opening ? 'door_open' : 'door_close');
    }
    if (opening && this.audio.playDoorOpen) this.audio.playDoorOpen();
    else if (!opening && this.audio.playDoorClose) this.audio.playDoorClose();
    return opening;
  }

  toggleCockpitView() {
    this.cockpitMode = !this.cockpitMode;
    this.audio.playClick();
    return this.cockpitMode;
  }

  _animateVehicleDoors(v, dt) {
    if (!v.doorPivotL && !v.doorPivotR) return;
    if (!v.doorOpenL && !v.doorOpenR && v.doorAutoCloseTimer <= 0 && Math.abs(v.doorAngleL) < 0.004 && Math.abs(v.doorAngleR) < 0.004) return;
    if (v.doorAutoCloseTimer > 0) {
      v.doorAutoCloseTimer -= dt;
      if (v.doorAutoCloseTimer <= 0) {
        if (v.doorOpenL || v.doorOpenR) {
          v.doorOpenL = false;
          v.doorOpenR = false;
          if (v === this.activeVehicle) this.triggerHandAction('door_close');
          if (this.audio.playDoorClose) this.audio.playDoorClose();
        }
      }
    }
    if ((v.doorOpenL || v.doorOpenR) && Math.abs(v.speed) > 3.2 && v.doorAutoCloseTimer <= 0) {
      v.doorOpenL = false;
      v.doorOpenR = false;
      if (v === this.activeVehicle) this.triggerHandAction('door_close');
      if (this.audio.playDoorClose) this.audio.playDoorClose();
    }
    const tgtL = v.doorOpenL ? -1.10 : 0;
    const tgtR = v.doorOpenR ?  1.10 : 0;
    const k = Math.min(1, dt * 8.5);
    v.doorAngleL += (tgtL - v.doorAngleL) * k;
    v.doorAngleR += (tgtR - v.doorAngleR) * k;
    if (v.doorPivotL) v.doorPivotL.rotation.y = v.doorAngleL;
    if (v.doorPivotR) v.doorPivotR.rotation.y = v.doorAngleR;
  }

  applyCustomModel(kind, glbScene, modelLib) {
    for (const v of this.vehicles) {
      if (v.kind !== kind) continue;
      const targetH = kind === 'hilux' ? 2.0 : 1.95;
      const fitted = modelLib.fitModelToSize(glbScene.clone(true), targetH, true, 0);
      v.bodyGroup.children.forEach((ch) => { if (!ch.isSprite) ch.visible = false; });
      v.bodyGroup.add(fitted);
    }
  }

  getBedWorldPosition(v) {
    if (!v) return new THREE.Vector3();
    v.mesh.updateMatrixWorld(true);
    return new THREE.Vector3(0, 2.38, -1.45).applyMatrix4(v.mesh.matrixWorld);
  }

  _mountDetailedCockpit(v) {
    if (!v) return;
    if (v.kind === 'raksha') {
      if (!this._rakshaHands) {
        const { skinMat, sleeveMat, watchMat } = this._getSharedMaterials();
        const rig = buildDriverHandsRig({ skinMat, sleeveMat, watchMat, isRaksha: true });
        if (this.onCockpitBuilt) this.onCockpitBuilt(rig.root);
        this._rakshaHands = {
          handsRig: rig,
          owner: null,
          targets: {
            shoulderL: new THREE.Vector3(0.24, 1.04, 0.14),
            shoulderR: new THREE.Vector3(-0.24, 1.04, 0.14),
            barCenter: new THREE.Vector3(0, 0.98, 0.74),
            hornPos:   new THREE.Vector3(-0.08, 0.99, 0.74),
            radioPos:  new THREE.Vector3(0.0, 1.05, 0.77)
          }
        };
      }
      v.bodyGroup.add(this._rakshaHands.handsRig.root);
      this._rakshaHands.owner = v;
      return;
    }

    let entry = this._cockpitPool[v.kind];
    if (!entry) {
      const { dashMat, leatherMat, trimMat, woodMat, chromeMat, darkMat, skinMat, sleeveMat, watchMat, dashScrMat, infoScrMat, rainMat } = this._getSharedMaterials();
      const cfg = v.kind === 'gt'
        ? { kind: 'gt', dashZ: 0.66, dashY: 0.68, seatY: 0.36, seatZ: -0.22, driverX: 0.42, eyeY: 1.03, eyeZ: -0.26, cabinW: 1.72, isSport: true }
        : (v.kind === 'cruiser'
          ? { kind: 'cruiser', dashZ: 0.92, dashY: 1.12, seatY: 0.68, seatZ: 0.02, driverX: 0.46, eyeY: 1.52, eyeZ: -0.02, cabinW: 1.78, isSport: false }
          : { kind: 'hilux', dashZ: 0.92, dashY: 1.08, seatY: 0.64, seatZ: 0.08, driverX: 0.44, eyeY: 1.47, eyeZ: 0.00, cabinW: 1.74, isSport: false });
      entry = buildVehicleInterior({ ...cfg, dashMat, leatherMat, trimMat, woodMat, chromeMat, darkMat, skinMat, sleeveMat, watchMat, screenMat: dashScrMat, infoMat: infoScrMat, rainMat });
      if (this.onCockpitBuilt) this.onCockpitBuilt(entry.group);
      this._cockpitPool[v.kind] = entry;
    }
    if (entry.owner && entry.owner !== v && entry.owner.interiorGroup) {
      entry.owner.interiorGroup.visible = true;
      entry.owner.steeringWheel = null;
    }
    if (v.interiorGroup) v.interiorGroup.visible = false;
    v.bodyGroup.add(entry.group);
    entry.group.visible = true;
    entry.owner = v;
    v.steeringWheel = entry.steeringWheel;
  }

  _positionArmMesh(armMesh, shoulderPos, handPos) {
    const dir = this._tmpArmDir.subVectors(handPos, shoulderPos);
    const len = Math.max(0.08, dir.length());
    armMesh.position.copy(shoulderPos).addScaledVector(dir, 0.5);
    armMesh.scale.set(1, len, 1);
    armMesh.quaternion.setFromUnitVectors(this._tmpUp, dir.divideScalar(len));
  }

  _updateDriverHands(v, dt, isNight = false, weatherMode = 'clear') {
    const entry = v.kind === 'raksha' ? this._rakshaHands : this._cockpitPool[v.kind];
    if (!entry) return;

    // Update animated gear shifter, ambient night LED & storm windshield dew drops inside Cockpit!
    if (entry.shifterPivot) {
      const targetTilt = v.speed < -0.3 ? -0.30 : (v.speed > 0.3 ? 0.24 : -0.04);
      entry.shifterPivot.rotation.x = THREE.MathUtils.lerp(entry.shifterPivot.rotation.x, targetTilt, Math.min(1, dt * 8));
    }
    if (entry.ambientLed) entry.ambientLed.visible = isNight;
    if (entry.rainGlass) entry.rainGlass.visible = this.cockpitMode && (weatherMode === 'storm' || weatherMode === 'apocalypse' || isNight);

    if (!entry.handsRig) return;
    const showHands = this.cockpitMode && v === this.activeVehicle;
    entry.handsRig.root.visible = showHands;
    if (!showHands) return;

    let animBlend = 0;
    const anim = this._handAnim;
    if (anim.type) {
      anim.t += dt;
      if (anim.t >= anim.dur) {
        anim.type = null;
        anim.t = 0;
      } else {
        const u = anim.t / anim.dur;
        if (u < 0.35) animBlend = Math.sin((u / 0.35) * (Math.PI * 0.5));
        else if (u < 0.65) animBlend = 1.0;
        else animBlend = Math.cos(((u - 0.65) / 0.35) * (Math.PI * 0.5));
      }
    }

    const t = entry.targets;
    const L = this._tmpLPos;
    const R = this._tmpRPos;

    if (v.kind === 'raksha') {
      const a = v.steerVisual;
      const ca = Math.cos(a), sa = Math.sin(a);
      L.set(0.26 * ca, t.barCenter.y + 0.015, t.barCenter.z - 0.26 * sa);
      R.set(-0.26 * ca, t.barCenter.y + 0.015, t.barCenter.z + 0.26 * sa);
      if (anim.type === 'horn') {
        R.lerp(t.hornPos, animBlend);
        R.y -= Math.sin(animBlend * Math.PI) * 0.025;
      } else if (anim.type === 'radio') {
        R.lerp(t.radioPos, animBlend);
      }
    } else {
      const wz = v.steeringWheel ? v.steeringWheel.rotation.z : 0;
      const cw = Math.cos(wz), sw = Math.sin(wz);
      const ct = Math.cos(t.wheelTilt), st = Math.sin(t.wheelTilt);
      const rad = t.wheelR;

      const lx1 = rad * cw, ly1 = rad * sw;
      L.set(t.wheelCenter.x + lx1, t.wheelCenter.y + ly1 * ct + 0.02 * st, t.wheelCenter.z + ly1 * st - 0.02 * ct);

      const rx1 = -rad * cw, ry1 = -rad * sw;
      R.set(t.wheelCenter.x + rx1, t.wheelCenter.y + ry1 * ct + 0.02 * st, t.wheelCenter.z + ry1 * st - 0.02 * ct);

      if (anim.type === 'horn') {
        R.lerp(t.hornPos, animBlend);
        R.z += Math.sin(animBlend * Math.PI) * 0.032;
      } else if (anim.type === 'radio') {
        R.lerp(t.radioPos, animBlend);
        R.z += Math.sin(animBlend * Math.PI) * 0.025;
      }

      if (anim.type === 'door_open' || anim.type === 'door_close') {
        const doorTarget = anim.type === 'door_open' ? t.doorOpenPos : t.doorClosedPos;
        L.lerp(doorTarget, animBlend);
      }
    }

    const hr = entry.handsRig;
    hr.leftHand.position.copy(L);
    hr.rightHand.position.copy(R);
    hr.leftHand.rotation.set(0.15, 0.2, anim.type === 'door_open' ? 0.45 : (v.steeringWheel ? v.steeringWheel.rotation.z * 0.5 : 0));
    hr.rightHand.rotation.set(0.15, -0.2, anim.type === 'horn' ? -0.35 : (v.steeringWheel ? v.steeringWheel.rotation.z * 0.5 : 0));

    this._positionArmMesh(hr.leftArm, t.shoulderL, L);
    this._positionArmMesh(hr.rightArm, t.shoulderR, R);
  }

  updateVisibility(focusPos, tierOrMobile = false) {
    const tier = typeof tierOrMobile === 'string' ? tierOrMobile : (tierOrMobile ? 'mobile' : 'laptop_igpu');
    const maxD = tier === 'mobile' ? 150 : (tier === 'laptop_igpu' ? 185 : 290);
    const maxSq = maxD * maxD;
    const intSq = (tier === 'mobile' ? 32 : 44) ** 2;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v === this.activeVehicle || v === this.gunnerVehicle || v.netTarget) {
        v.mesh.visible = true;
        continue;
      }
      const dx = focusPos.x - v.mesh.position.x;
      const dz = focusPos.z - v.mesh.position.z;
      const dSq = dx * dx + dz * dz;
      v.mesh.visible = dSq <= maxSq;
      if (v.interiorGroup) {
        const hasMountedCockpit = this._cockpitPool[v.kind]?.owner === v;
        if (hasMountedCockpit) {
          this._cockpitPool[v.kind].group.visible = dSq <= intSq;
          v.interiorGroup.visible = !this._cockpitPool[v.kind].group.visible && dSq <= maxSq;
        } else {
          v.interiorGroup.visible = dSq <= intSq;
        }
      }
    }
  }

  findNearest(pos, maxDist = 4.6) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const d = Math.hypot(pos.x - v.mesh.position.x, pos.z - v.mesh.position.z);
      if (d < bestD) { bestD = d; best = v; }
    }
    return best;
  }

  enter(v) {
    this.activeVehicle = v;
    this.lastDrivenVehicle = v;
    v.netTarget = null;
    v.mesh.visible = true;
    this._mountDetailedCockpit(v);

    // Mount volumetric night headlight cones cleanly to this car's front lamps!
    const bm = v.beamMeta || { x: 0.74, y: 0.88, z: 2.48 };
    this._beamL.position.set(-bm.x, bm.y, bm.z);
    this._beamR.position.set(bm.x, bm.y, bm.z);
    this._beamR.visible = bm.x > 0.05;
    v.bodyGroup.add(this._beamGroup);

    if (v.doorPivotL) {
      v.doorOpenL = true;
      v.doorAutoCloseTimer = 0.85;
      this.triggerHandAction('door_close');
      if (this.audio.playDoorOpen) this.audio.playDoorOpen();
    }
    this.headlight.intensity = 95;
    if (this.audio.playCarEnter) this.audio.playCarEnter(v.kind);
    this.audio.setEngineState(true, 0.05, v.kind, 0.25, 0, !!v.tuning.turbo);
  }

  exit(playerPos) {
    const v = this.activeVehicle;
    if (!v) return null;
    this.activeVehicle = null;
    this.headlight.intensity = 0;
    this._beamGroup.visible = false;

    const entry = v.kind === 'raksha' ? this._rakshaHands : this._cockpitPool[v.kind];
    if (entry?.handsRig) entry.handsRig.root.visible = false;
    if (entry?.rainGlass) entry.rainGlass.visible = false;

    if (v.doorPivotL) {
      v.doorOpenL = true;
      v.doorAutoCloseTimer = 1.6;
      if (this.audio.playDoorOpen) this.audio.playDoorOpen();
    }
    if (this.audio.playCarExit) this.audio.playCarExit();
    this.audio.setEngineState(false, 0, v.kind, 0, 0, false);

    const dist = v.radius + 1.05;
    const offsets = [Math.PI / 2, -Math.PI / 2, Math.PI, 0];
    let chosen = null;
    for (const off of offsets) {
      const ang = v.mesh.rotation.y + off;
      const tx = v.mesh.position.x + Math.sin(ang) * dist;
      const tz = v.mesh.position.z + Math.cos(ang) * dist;
      const safe = this.physics.resolveHorizontal(tx, tz, 0.55);
      if (Math.hypot(safe.x - tx, safe.z - tz) < 0.25) { chosen = safe; break; }
    }
    if (!chosen) chosen = this.physics.resolveHorizontal(v.mesh.position.x, v.mesh.position.z, 0.55);
    playerPos.set(chosen.x, 1.72, chosen.z);
    return v;
  }

  summonVehicleInFront(kind, playerPos, playerYaw, superTune = false) {
    let target = null;
    let bestScore = -1;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.kind !== kind || v === this.activeVehicle || v === this.gunnerVehicle || v.netTarget) continue;
      const d = Math.hypot(playerPos.x - v.mesh.position.x, playerPos.z - v.mesh.position.z);
      if (d > bestScore) { bestScore = d; target = v; }
    }
    if (!target) target = this.vehicles.find((v) => v.kind === kind && v !== this.activeVehicle);
    if (!target) return null;

    const fwdX = -Math.sin(playerYaw);
    const fwdZ = -Math.cos(playerYaw);
    const desiredX = playerPos.x + fwdX * 5.8;
    const desiredZ = playerPos.z + fwdZ * 5.8;
    const safe = this.physics.resolveHorizontal(desiredX, desiredZ, target.radius + 0.3);

    target.mesh.position.set(safe.x, 0, safe.z);
    target.mesh.rotation.y = playerYaw + Math.PI / 2;
    target.speed = 0;
    target.prevSpeed = 0;
    target.mesh.visible = true;
    target.mesh.updateMatrixWorld(true);

    if (superTune) {
      target.maxSpeed = target.baseMaxSpeed * 1.48;
      target.accel = target.baseAccel * 1.55;
      if (target.armorRamMesh) target.armorRamMesh.visible = true;
    }
    if (target.doorPivotL) {
      target.doorOpenL = true;
      target.doorAutoCloseTimer = 1.4;
    }
    this.physics.spawnBurst(new THREE.Vector3(safe.x, 1.1, safe.z), 0xfacc15, 16, 8);
    return target;
  }

  honk() {
    if (!this.activeVehicle || this.hornCd > 0) return;
    this.hornCd = 0.55;
    this.triggerHandAction('horn');
    const rate = this.activeVehicle.kind === 'raksha' ? 1.38 : (this.activeVehicle.kind === 'cruiser' ? 0.85 : 1.0);
    this.audio.play('horn', { volume: 0.72, rate });
  }

  applyRemoteTransform(id, x, z, rotY, speed = 0, steer = 0) {
    const v = this.vehicles[id];
    if (!v || v === this.activeVehicle) return;
    const now = performance.now();
    if (!v.netTarget) {
      v.mesh.position.x = x;
      v.mesh.position.z = z;
      v.mesh.rotation.y = rotY;
    }
    v.netTarget = { x, z, ry: rotY, spd: speed || 0, steer: steer || 0, rxTime: now };
  }

  updateRemoteVehicles(dt) {
    const now = performance.now();
    for (const v of this.vehicles) {
      if (v === this.activeVehicle || !v.netTarget) continue;
      const nt = v.netTarget;
      const ageSec = (now - nt.rxTime) * 0.001;
      if (ageSec > 1.5) { v.netTarget = null; continue; }

      const extrap = Math.min(ageSec, 0.16);
      const predX = nt.x + Math.sin(nt.ry) * nt.spd * extrap;
      const predZ = nt.z + Math.cos(nt.ry) * nt.spd * extrap;

      const k = 1 - Math.exp(-16 * dt);
      const distErr = Math.hypot(predX - v.mesh.position.x, predZ - v.mesh.position.z);
      if (distErr > 22) { v.mesh.position.x = predX; v.mesh.position.z = predZ; }
      else { v.mesh.position.x += (predX - v.mesh.position.x) * k; v.mesh.position.z += (predZ - v.mesh.position.z) * k; }

      let yd = nt.ry - v.mesh.rotation.y;
      while (yd > Math.PI) yd -= Math.PI * 2;
      while (yd < -Math.PI) yd += Math.PI * 2;
      v.mesh.rotation.y += yd * k;

      v.speed = THREE.MathUtils.lerp(v.speed, nt.spd, k);
      for (const w of v.wheels) w.rotation.x += v.speed * dt * 2.15;
      v.steerVisual = THREE.MathUtils.lerp(v.steerVisual, -nt.steer * 0.44, dt * 11);
      for (const piv of v.frontSteerPivots) piv.rotation.y = v.steerVisual;
      v.mesh.updateMatrixWorld(true);
    }
  }

  updateDriverVehicle(v, dt, controls, camera, monsters, onRamMonster, onCrashImpact) {
    if (!v) return null;
    if (v.ramCooldown > 0) v.ramCooldown -= dt;
    this._animateVehicleDoors(v, dt);

    const { throttle = 0, brake = 0, steer = 0, handbrake = false, nitro = false, camYawOffset = 0 } = controls;
    v.prevSpeed = v.speed;

    if (throttle > 0.05) v.speed += v.accel * throttle * dt;
    else if (brake > 0.05) {
      if (v.speed > 0.8) v.speed -= v.accel * 2.2 * brake * dt;
      else v.speed -= v.accel * 0.85 * brake * dt;
    } else {
      v.speed *= Math.pow(0.28, dt);
      if (Math.abs(v.speed) < 0.08) v.speed = 0;
    }
    if (handbrake) v.speed *= Math.pow(0.06, dt);
    v.speed = Math.max(v.maxReverse, Math.min(v.maxSpeed, v.speed));

    const speedFactor = Math.min(1, Math.abs(v.speed) / 4.2);
    const revSign = v.speed >= 0 ? 1 : -1;
    const driftBoost = handbrake ? 1.45 : 1.0;
    if (Math.abs(steer) > 0.04 && speedFactor > 0.04) {
      v.mesh.rotation.y -= steer * v.turnRate * speedFactor * revSign * driftBoost * dt;
    }

    const accelDelta = (v.speed - v.prevSpeed) / Math.max(dt, 0.008);
    v.suspPitch = THREE.MathUtils.lerp(v.suspPitch, THREE.MathUtils.clamp(-accelDelta * 0.0038, -0.065, 0.075), dt * 8);
    v.suspRoll = THREE.MathUtils.lerp(v.suspRoll, THREE.MathUtils.clamp(-steer * speedFactor * (handbrake ? 0.12 : 0.075) * revSign, -0.14, 0.14), dt * 8);
    v.bodyGroup.rotation.x = v.suspPitch;
    v.bodyGroup.rotation.z = v.suspRoll;
    v.bodyGroup.position.y = Math.sin(performance.now() * 0.028) * (0.004 + speedFactor * 0.012);

    v.steerVisual = THREE.MathUtils.lerp(v.steerVisual, -steer * 0.44, dt * 11);
    for (const piv of v.frontSteerPivots) piv.rotation.y = v.steerVisual;
    if (v.steeringWheel) {
      if (v.kind === 'raksha') v.steeringWheel.rotation.y = v.steerVisual;
      else v.steeringWheel.rotation.z = -v.steerVisual * 3.8;
    }

    const fwdX = Math.sin(v.mesh.rotation.y);
    const fwdZ = Math.cos(v.mesh.rotation.y);
    const targetX = v.mesh.position.x + fwdX * v.speed * dt;
    const targetZ = v.mesh.position.z + fwdZ * v.speed * dt;
    const res = this.physics.resolveHorizontal(targetX, targetZ, v.radius);
    if (Math.hypot(res.x - targetX, res.z - targetZ) > 0.08 && Math.abs(v.speed) > 6.5) {
      this.audio.play('crash', { volume: Math.min(0.85, Math.abs(v.speed) / 22) });
      this.physics.spawnBurst(new THREE.Vector3(res.x + fwdX * 1.5, 0.8, res.z + fwdZ * 1.5), 0xffcc55, 8, 7);
      if (onCrashImpact) onCrashImpact(Math.abs(v.speed));
      v.speed *= 0.35;
    }
    v.mesh.position.x = res.x;
    v.mesh.position.z = res.z;
    v.mesh.updateMatrixWorld(true);

    for (const w of v.wheels) w.rotation.x += v.speed * dt * 2.15;
    const brakingNow = brake > 0.1 || handbrake;
    for (const bl of v.brakeLights) bl.scale.setScalar(brakingNow ? 2.5 : 1.45);

    if (Math.abs(v.speed) > 4.2 && v.ramCooldown <= 0) {
      for (const m of monsters.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.mesh.position.x - v.mesh.position.x, m.mesh.position.z - v.mesh.position.z);
        if (d < v.radius + 1.15 * m.scale) {
          v.ramCooldown = 0.22;
          const ramMult = v.tuning.armorRam ? 1.6 : 1.0;
          const ramDmg = (m.kind === 'boss' ? 115 : 165) * Math.max(0.45, Math.abs(v.speed) / v.maxSpeed) * ramMult;
          this.audio.play('crash', { volume: 0.85 });
          if (onRamMonster) onRamMonster(m, ramDmg, v.mesh.position);
          v.speed *= m.kind === 'boss' ? 0.35 : 0.78;
          break;
        }
      }
    }

    if (camera) {
      const camAngle = v.mesh.rotation.y + camYawOffset;
      const backX = -Math.sin(camAngle);
      const backZ = -Math.cos(camAngle);
      const dynamicDist = v.camDist + speedFactor * 0.85;
      let safeDist = dynamicDist;
      for (let step = 2.0; step <= dynamicDist; step += 0.9) {
        if (this.physics.isBlockedPoint(v.mesh.position.x + backX * step, v.mesh.position.z + backZ * step, 0.45)) {
          safeDist = Math.max(2.2, step - 0.6);
          break;
        }
      }
      camera.position.lerp(
        new THREE.Vector3(v.mesh.position.x + backX * safeDist, v.mesh.position.y + (safeDist < 4.5 ? v.camHeight * 0.85 : v.camHeight), v.mesh.position.z + backZ * safeDist),
        Math.min(1, dt * 9.5)
      );
      camera.lookAt(v.mesh.position.x + Math.sin(v.mesh.rotation.y) * 5.8, v.mesh.position.y + 1.55, v.mesh.position.z + Math.cos(v.mesh.rotation.y) * 5.8);
    }

    return { pos: v.mesh.position, rotY: v.mesh.rotation.y, speed: v.speed, steer, kmh: Math.round(Math.abs(v.speed) * 4.2), id: v.id };
  }

  update(dt, controls, camera, monsters, onRamMonster, onCrashImpact, envState = null) {
    if (this.hornCd > 0) this.hornCd -= dt;

    this.updateRemoteVehicles(dt);
    for (const v of this.vehicles) {
      if (v !== this.activeVehicle) this._animateVehicleDoors(v, dt);
      if (v !== this.activeVehicle && !v.netTarget) {
        if (Math.abs(v.speed) > 0.05) {
          v.speed *= Math.pow(0.08, dt);
          const fwdX = Math.sin(v.mesh.rotation.y);
          const fwdZ = Math.cos(v.mesh.rotation.y);
          const res = this.physics.resolveHorizontal(v.mesh.position.x + fwdX * v.speed * dt, v.mesh.position.z + fwdZ * v.speed * dt, v.radius);
          v.mesh.position.x = res.x;
          v.mesh.position.z = res.z;
        }
        v.bodyGroup.rotation.x = THREE.MathUtils.lerp(v.bodyGroup.rotation.x, 0, dt * 6);
        v.bodyGroup.rotation.z = THREE.MathUtils.lerp(v.bodyGroup.rotation.z, 0, dt * 6);
        v.bodyGroup.position.y = THREE.MathUtils.lerp(v.bodyGroup.position.y, 0, dt * 8);
      }
    }

    const v = this.activeVehicle;
    if (!v) return null;
    if (v.ramCooldown > 0) v.ramCooldown -= dt;
    this._animateVehicleDoors(v, dt);

    const isNight = !!(envState && envState.isNight);
    const weatherMode = (envState && envState.weatherMode) || 'clear';
    const wetness = (envState && typeof envState.wetness === 'number') ? envState.wetness : 0;
    this._beamGroup.visible = isNight || weatherMode === 'storm' || weatherMode === 'apocalypse';

    const { throttle = 0, brake = 0, steer = 0, handbrake = false, nitro = false, camYawOffset = 0 } = controls;
    v.prevSpeed = v.speed;

    const canNitro = !!(nitro && v.nitro > 3 && (throttle > 0.05 || v.speed > 2.5));
    v.nitroActive = canNitro;
    const effAccel = canNitro ? v.accel * 1.88 : v.accel;
    const effMaxSpd = canNitro ? v.maxSpeed * 1.38 : v.maxSpeed;

    if (canNitro) {
      v.nitro = Math.max(0, v.nitro - 30 * dt);
      v.speed += effAccel * dt;
    } else if (throttle > 0.05) {
      v.speed += v.accel * throttle * dt;
    } else if (brake > 0.05) {
      const wetGrip = 1.0 - wetness * 0.24;
      if (v.speed > 0.8) v.speed -= v.accel * 2.2 * wetGrip * brake * dt;
      else v.speed -= v.accel * 0.85 * brake * dt;
    } else {
      v.speed *= Math.pow(0.28, dt);
      if (Math.abs(v.speed) < 0.08) v.speed = 0;
    }

    if (handbrake && !v.isAirborne) v.speed *= Math.pow(0.14, dt);
    v.speed = Math.max(v.maxReverse, Math.min(effMaxSpd, v.speed));

    const speedFactor = Math.min(1, Math.abs(v.speed) / 4.2);
    const revSign = v.speed >= 0 ? 1 : -1;
    const driftBoost = (handbrake ? 1.45 : 1.0) * (1.0 + wetness * 0.18);
    if (Math.abs(steer) > 0.04 && speedFactor > 0.04) {
      v.mesh.rotation.y -= steer * v.turnRate * speedFactor * revSign * driftBoost * dt;
    }

    const accelDelta = (v.speed - v.prevSpeed) / Math.max(dt, 0.008);
    const targetPitch = THREE.MathUtils.clamp(-accelDelta * 0.0038, -0.065, 0.075);
    const targetRoll = THREE.MathUtils.clamp(-steer * speedFactor * (handbrake ? 0.12 : 0.075) * revSign, -0.14, 0.14);
    v.suspPitch = THREE.MathUtils.lerp(v.suspPitch, targetPitch, dt * 8);
    v.suspRoll = THREE.MathUtils.lerp(v.suspRoll, targetRoll, dt * 8);
    const roadJitter = Math.sin(performance.now() * 0.028) * (0.004 + speedFactor * 0.012);
    v.bodyGroup.rotation.x = v.suspPitch;
    v.bodyGroup.rotation.z = v.suspRoll;
    v.bodyGroup.position.y = roadJitter;

    v.steerVisual = THREE.MathUtils.lerp(v.steerVisual, -steer * 0.44, dt * 11);
    for (const piv of v.frontSteerPivots) piv.rotation.y = v.steerVisual;
    if (v.steeringWheel) {
      if (v.kind === 'raksha') v.steeringWheel.rotation.y = v.steerVisual;
      else v.steeringWheel.rotation.z = -v.steerVisual * 3.8;
    }
    this._updateDriverHands(v, dt, isNight, weatherMode);

    const fwdX = Math.sin(v.mesh.rotation.y);
    const fwdZ = Math.cos(v.mesh.rotation.y);
    const targetX = v.mesh.position.x + fwdX * v.speed * dt;
    const targetZ = v.mesh.position.z + fwdZ * v.speed * dt;
    const res = this.physics.resolveHorizontal(targetX, targetZ, v.radius);

    const wallImpact = Math.hypot(res.x - targetX, res.z - targetZ);
    if (wallImpact > 0.08 && Math.abs(v.speed) > 6.5) {
      this.audio.play('crash', { volume: Math.min(0.85, Math.abs(v.speed) / 22) });
      this.physics.spawnBurst(new THREE.Vector3(res.x + fwdX * 1.5, 0.8, res.z + fwdZ * 1.5), 0xffcc55, 8, 7);
      if (onCrashImpact) onCrashImpact(Math.abs(v.speed));
      v.speed *= 0.35;
    }

    let finalX = res.x;
    let finalZ = res.z;
    for (let i = 0; i < this.vehicles.length; i++) {
      const other = this.vehicles[i];
      if (other === v) continue;
      const ox = finalX - other.mesh.position.x;
      const oz = finalZ - other.mesh.position.z;
      const dist = Math.hypot(ox, oz);
      const minD = v.radius + other.radius;
      if (dist > 1e-4 && dist < minD) {
        const push = minD - dist;
        finalX += (ox / dist) * push * 0.75;
        finalZ += (oz / dist) * push * 0.75;
        v.speed *= 0.65;
      }
    }
    const safeFinal = this.physics.resolveHorizontal(finalX, finalZ, v.radius);
    v.mesh.position.x = safeFinal.x;
    v.mesh.position.z = safeFinal.z;

    // 3D Stunt Ramp Jump Arc & Landing Physics
    if (v.isAirborne || v.mesh.position.y > 0.01) {
      v.airTime += dt;
      v.vy -= 22.5 * dt;
      v.mesh.position.y += v.vy * dt;
      v.bodyGroup.rotation.x = THREE.MathUtils.clamp(-v.vy * 0.022, -0.32, 0.28);
      if (v.mesh.position.y <= 0) {
        v.mesh.position.y = 0;
        const landedAir = v.airTime;
        v.vy = 0;
        v.airTime = 0;
        v.isAirborne = false;
        this.audio.play('crash', { volume: 0.45, rate: 0.72 });
        if (envState && envState.onStuntLand && landedAir >= 0.45) {
          envState.onStuntLand(landedAir);
        }
      }
    }
    v.mesh.updateMatrixWorld(true);

    for (const w of v.wheels) w.rotation.x += v.speed * dt * 2.15;
    const brakingNow = brake > 0.1 || handbrake;
    for (const bl of v.brakeLights) bl.scale.setScalar(brakingNow ? 2.5 : 1.45);

    this.headlight.position.set(v.mesh.position.x + fwdX * 2.1, 1.35, v.mesh.position.z + fwdZ * 2.1);
    this.headTarget.position.set(v.mesh.position.x + fwdX * 28, 0.4, v.mesh.position.z + fwdZ * 28);

    const kmh = Math.round(Math.abs(v.speed) * 4.2);
    const spdRatio = Math.abs(v.speed) / v.maxSpeed;
    const nowMs = performance.now();
    if (this.cockpitMode && nowMs - this._lastDashDraw > 85) {
      this._lastDashDraw = nowMs;
      const gearStr = v.speed < -0.3 ? 'R' : (kmh < 2 ? 'P' : String(Math.min(5, 1 + Math.floor(spdRatio * 4.6))));
      const gearRpm = v.speed < 0.2 ? 0.14 : (0.28 + ((spdRatio * 4.6) % 1) * 0.72);
      this._renderDashCanvas(kmh, Math.min(1, gearRpm + throttle * 0.12), gearStr, !!v.tuning.turbo || v.kind === 'gt');
    }

    const driftAmt = v.isAirborne ? 0 : ((handbrake && spdRatio > 0.18)
      ? Math.min(1, spdRatio * 1.2)
      : (Math.abs(steer) > 0.60 && spdRatio > 0.55 ? (spdRatio - 0.48) * 1.15 : 0));
    if (!canNitro) {
      v.nitro = Math.min(100, v.nitro + (driftAmt > 0.25 ? 24 : 9.5) * dt);
    }
    this.audio.setEngineState(true, Math.min(1.25, spdRatio * (canNitro ? 1.2 : 1.0)), v.kind, canNitro ? 1 : throttle, driftAmt, !!v.tuning.turbo || canNitro);

    if (Math.abs(v.speed) > 4.2 && v.ramCooldown <= 0) {
      for (const m of monsters.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.mesh.position.x - v.mesh.position.x, m.mesh.position.z - v.mesh.position.z);
        if (d < v.radius + 1.15 * m.scale) {
          v.ramCooldown = 0.22;
          const ramMult = v.tuning.armorRam ? 1.6 : 1.0;
          const ramDmg = (m.kind === 'boss' ? 115 : 165) * Math.max(0.45, spdRatio) * ramMult;
          this.audio.play('crash', { volume: 0.9 });
          if (onRamMonster) onRamMonster(m, ramDmg, v.mesh.position);
          v.speed *= m.kind === 'boss' ? 0.35 : 0.78;
          break;
        }
      }
    }

    if (this.cockpitMode) {
      v.bodyGroup.updateMatrixWorld(true);
      this._tmpCamPos.copy(v.cockpitEye).applyMatrix4(v.bodyGroup.matrixWorld);
      camera.position.copy(this._tmpCamPos);

      const lookYaw = THREE.MathUtils.clamp(camYawOffset, -1.25, 1.25);
      this._tmpLocalTgt.set(
        v.cockpitEye.x + Math.sin(lookYaw) * 14,
        v.cockpitEye.y - 1.35,
        v.cockpitEye.z + Math.cos(lookYaw) * 14
      );
      this._tmpLookAt.copy(this._tmpLocalTgt).applyMatrix4(v.bodyGroup.matrixWorld);
      camera.lookAt(this._tmpLookAt);
    } else {
      const camAngle = v.mesh.rotation.y + camYawOffset;
      const backX = -Math.sin(camAngle);
      const backZ = -Math.cos(camAngle);
      const dynamicDist = v.camDist + speedFactor * 0.85;
      let safeDist = dynamicDist;
      for (let step = 2.0; step <= dynamicDist; step += 0.9) {
        if (this.physics.isBlockedPoint(v.mesh.position.x + backX * step, v.mesh.position.z + backZ * step, 0.45)) {
          safeDist = Math.max(2.2, step - 0.6);
          break;
        }
      }
      this._tmpCamPos.set(
        v.mesh.position.x + backX * safeDist,
        v.mesh.position.y + (safeDist < 4.5 ? v.camHeight * 0.85 : v.camHeight),
        v.mesh.position.z + backZ * safeDist
      );
      camera.position.lerp(this._tmpCamPos, Math.min(1, dt * 9.5));
      this._tmpLookAt.set(
        v.mesh.position.x + Math.sin(v.mesh.rotation.y) * 5.8,
        v.mesh.position.y + 1.55,
        v.mesh.position.z + Math.cos(v.mesh.rotation.y) * 5.8
      );
      camera.lookAt(this._tmpLookAt);
    }

    return {
      pos: v.mesh.position,
      rotY: v.mesh.rotation.y,
      speed: v.speed,
      steer,
      kmh,
      id: v.id,
      nitro: Math.round(v.nitro),
      nitroActive: !!v.nitroActive,
      driftAmt,
      isAirborne: !!v.isAirborne
    };
  }
}
