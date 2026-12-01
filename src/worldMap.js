// GTA V Greater Khartoum Tactical Map, Real Road-Network GPS Pathfinding & Rotating Radar Minimap (V24)

export const MAP_BOUNDS = { minX: -540, spanX: 1000, minZ: -530, spanZ: 1030 };

const ROAD_NODES = [
  { id: 'mugran',       x: -20,  z: -222, req: 'mugran' },
  { id: 'nile_mugran',  x: 0,    z: -219, req: 'mugran' },
  { id: 'nile_museum',  x: 0,    z: -170 },
  { id: 'museum_in',    x: 32,   z: -170 },
  { id: 'nile_tuti',    x: 0,    z: -150 },
  { id: 'nile_souq',    x: 0,    z: -86  },
  { id: 'souq_in',      x: 34,   z: -86  },
  { id: 'qasr_plaza',   x: 34,   z: -20  },
  { id: 'qasr_mansh',   x: 34,   z: 9    },
  { id: 'gumh_jct',     x: 34,   z: -132 },
  { id: 'nile_mansh',   x: 0,    z: 9    },
  { id: 'nile_uni',     x: 0,    z: 61   },
  { id: 'uni_in',       x: 34,   z: 61   },
  { id: 'africa_burri', x: 0,    z: 135  },
  { id: 'africa_air',   x: 0,    z: 206  },
  { id: 'africa_obeid', x: 0,    z: 247  },
  { id: 'saha_center',  x: 0,    z: 284  },
  { id: 'riyadh_n',     x: -58,  z: 146  },
  { id: 'riyadh_mid',   x: -58,  z: 194  },
  { id: 'riyadh_obeid', x: -58,  z: 247  },
  { id: 'burri_mid',    x: 82,   z: 135  },
  { id: 'burri_60',     x: 184,  z: 135  },
  { id: 'airport_mid',  x: 78,   z: 206  },
  { id: 'airport_twr',  x: 120,  z: 182  },
  { id: 'obeid_mid',    x: 86,   z: 247  },
  { id: 'sitteen_206',  x: 184,  z: 206  },
  { id: 'sitteen_247',  x: 184,  z: 247  },
  { id: 'sitteen_294',  x: 184,  z: 294  },
  { id: 'sitteen_s',    x: 184,  z: 356  },
  { id: 'mamoura_mid',  x: 268,  z: 294  },
  { id: 'mamoura_ring', x: 324,  z: 294  },
  { id: 'soba_ring_m',  x: 324,  z: 180  },
  { id: 'soba_jct',     x: 324,  z: 57   },
  { id: 'soba_plant',   x: 369,  z: 34   },
  { id: 'mansh_mid',    x: 100,  z: 9    },
  { id: 'fayhaa_mid',   x: 164,  z: 9    },
  { id: 'nasr_105',     x: 228,  z: 9    },
  { id: 'nasr_home',    x: 244,  z: 10   },
  { id: 'nasr_soba',    x: 228,  z: 57   },
  { id: 'umdom_s',      x: 228,  z: 100  },
  { id: 'souq6_mid',    x: 228,  z: -72  },
  { id: 'souq6_n',      x: 228,  z: -115 },
  { id: 'bahri_s',      x: 202,  z: -115 },
  { id: 'bahri_kober',  x: 202,  z: -158 },
  { id: 'bahri_core',   x: 202,  z: -190 },
  { id: 'bahri_mak',    x: 202,  z: -219 },
  { id: 'bahri_safia',  x: 202,  z: -308 },
  { id: 'safia_mid',    x: 344,  z: -308 },
  { id: 'bahri_shamb',  x: 202,  z: -339 },
  { id: 'bahri_n',      x: 202,  z: -376 },
  { id: 'tuti_center',  x: -134, z: -150, req: 'bridge' },
  { id: 'omd_center',   x: -254, z: -150, req: 'omd' },
  { id: 'omd_n_mid',    x: -254, z: -220, req: 'omd' },
  { id: 'omd_stad_e',   x: -254, z: -292, req: 'omd' },
  { id: 'omd_stad_in',  x: -308, z: -292, req: 'omd' },
  { id: 'omd_shamb',    x: -254, z: -339, req: 'omd' },
  { id: 'omd_moh_mid',  x: -254, z: -48,  req: 'omd' },
  { id: 'omd_tv',       x: -304, z: -48,  req: 'omd' },
  // V27 Complete Greater Khartoum Nodes
  { id: 'amarat_n',     x: -120, z: 247 },
  { id: 'amarat_mid',   x: -120, z: 318 },
  { id: 'amarat_s',     x: -120, z: 376 },
  { id: 'kalakla_mid',  x: 0,    z: 406 },
  { id: 'kalakla_w',    x: -108, z: 406 },
  { id: 'kalakla_e',    x: 86,   z: 406 },
  { id: 'fitaihab_s',   x: -254, z: 247, req: 'omd' },
  { id: 'fitaihab_mid', x: -254, z: 148, req: 'omd' },
  { id: 'fitaihab_w',   x: -340, z: 247, req: 'omd' },
  { id: 'merrikh_jct',  x: -396, z: -236, req: 'omd' },
  { id: 'merrikh_stad', x: -452, z: -236, req: 'omd' },
  { id: 'bahri_bn',     x: 202,  z: -261, req: 'mugran' },
  { id: 'mugran_bn',    x: 0,    z: -261, req: 'mugran' },
  { id: 'halfaya_e',    x: 202,  z: -465 },
  { id: 'karari_w',     x: -254, z: -465, req: 'omd' }
];

const ROAD_EDGES = [
  ['mugran', 'nile_mugran', 'mugran'],
  ['nile_mugran', 'nile_museum', 'mugran'],
  ['nile_museum', 'museum_in'],
  ['nile_museum', 'nile_tuti'],
  ['nile_tuti', 'nile_souq'],
  ['nile_souq', 'souq_in'],
  ['nile_mansh', 'qasr_mansh'],
  ['qasr_mansh', 'mansh_mid'],
  ['qasr_mansh', 'qasr_plaza'],
  ['qasr_plaza', 'souq_in'],
  ['souq_in', 'gumh_jct'],
  ['gumh_jct', 'museum_in'],
  ['nile_souq', 'nile_mansh'],
  ['nile_mansh', 'nile_uni'],
  ['nile_uni', 'uni_in'],
  ['nile_uni', 'africa_burri'],
  ['africa_burri', 'africa_air'],
  ['africa_air', 'africa_obeid'],
  ['africa_obeid', 'saha_center'],
  ['africa_burri', 'riyadh_n'],
  ['riyadh_n', 'riyadh_mid'],
  ['riyadh_mid', 'riyadh_obeid'],
  ['riyadh_obeid', 'africa_obeid'],
  ['africa_burri', 'burri_mid'],
  ['burri_mid', 'burri_60'],
  ['africa_air', 'airport_mid'],
  ['airport_mid', 'airport_twr'],
  ['airport_mid', 'obeid_mid'],
  ['africa_obeid', 'obeid_mid'],
  ['obeid_mid', 'sitteen_247'],
  ['burri_60', 'sitteen_206'],
  ['sitteen_206', 'sitteen_247'],
  ['sitteen_247', 'sitteen_294'],
  ['sitteen_294', 'sitteen_s'],
  ['sitteen_294', 'mamoura_mid'],
  ['mamoura_mid', 'mamoura_ring'],
  ['mamoura_ring', 'soba_ring_m'],
  ['soba_ring_m', 'soba_jct'],
  ['soba_jct', 'soba_plant'],
  ['nasr_soba', 'soba_jct'],
  ['nile_mansh', 'mansh_mid'],
  ['mansh_mid', 'fayhaa_mid'],
  ['fayhaa_mid', 'nasr_105'],
  ['nasr_105', 'nasr_home'],
  ['nasr_105', 'nasr_soba'],
  ['nasr_soba', 'umdom_s'],
  ['nasr_105', 'souq6_mid'],
  ['souq6_mid', 'souq6_n'],
  ['souq6_n', 'bahri_s'],
  ['bahri_s', 'bahri_kober'],
  ['bahri_kober', 'bahri_core'],
  ['bahri_core', 'bahri_mak'],
  ['bahri_mak', 'bahri_safia'],
  ['bahri_safia', 'safia_mid'],
  ['bahri_safia', 'bahri_shamb'],
  ['bahri_shamb', 'bahri_n'],
  ['nile_mugran', 'bahri_mak', 'mugran'],
  ['nile_tuti', 'tuti_center', 'bridge'],
  ['tuti_center', 'omd_center', 'omd'],
  ['bahri_shamb', 'omd_shamb', 'omd'],
  ['omd_center', 'omd_n_mid', 'omd'],
  ['omd_n_mid', 'omd_stad_e', 'omd'],
  ['omd_stad_e', 'omd_stad_in', 'omd'],
  ['omd_stad_e', 'omd_shamb', 'omd'],
  ['omd_center', 'omd_moh_mid', 'omd'],
  ['omd_moh_mid', 'omd_tv', 'omd'],
  // V27 Complete Greater Khartoum Roads & 3 New Bridges!
  ['riyadh_obeid', 'amarat_n'],
  ['amarat_n', 'amarat_mid'],
  ['amarat_mid', 'amarat_s'],
  ['amarat_s', 'kalakla_w'],
  ['saha_center', 'kalakla_mid'],
  ['kalakla_w', 'kalakla_mid'],
  ['kalakla_mid', 'kalakla_e'],
  ['amarat_n', 'fitaihab_s', 'omd'],       // Al-Inqaz / Fitaihab Bridge!
  ['fitaihab_s', 'fitaihab_w', 'omd'],
  ['fitaihab_s', 'fitaihab_mid', 'omd'],
  ['fitaihab_mid', 'omd_moh_mid', 'omd'],
  ['omd_n_mid', 'merrikh_jct', 'omd'],
  ['merrikh_jct', 'merrikh_stad', 'omd'],
  ['nile_mugran', 'mugran_bn', 'mugran'],
  ['mugran_bn', 'bahri_bn', 'mugran'],     // Blue Nile Historic Iron Bridge!
  ['bahri_mak', 'bahri_bn'],
  ['bahri_bn', 'bahri_safia'],
  ['bahri_n', 'halfaya_e'],
  ['halfaya_e', 'karari_w', 'omd'],        // Al-Halfaya Grand Bridge!
  ['omd_shamb', 'karari_w', 'omd']
];

const NODE_BY_ID = new Map(ROAD_NODES.map((n) => [n.id, n]));

function isReqUnlocked(req, physics) {
  if (!req || !physics) return true;
  if (req === 'mugran') return !!physics.mugranUnlocked;
  if (req === 'bridge') return !!physics.bridgeUnlocked;
  if (req === 'omd') return !!physics.omdurmanUnlocked;
  return true;
}

function projectToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-4) return { x: ax, z: az, t: 0, dist: Math.hypot(px - ax, pz - az) };
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  const cx = ax + vx * t;
  const cz = az + vz * t;
  return { x: cx, z: cz, t, dist: Math.hypot(px - cx, pz - cz) };
}

export function computeGpsRoute(startPos, endPos, physics) {
  if (!startPos || !endPos) return { points: [], distance: 0 };
  const directDist = Math.hypot(endPos.x - startPos.x, endPos.z - startPos.z);
  if (directDist < 28) {
    return {
      points: [{ x: startPos.x, z: startPos.z }, { x: endPos.x, z: endPos.z }],
      distance: Math.round(directDist)
    };
  }

  const adj = new Map();
  const activeEdges = [];
  for (const n of ROAD_NODES) {
    if (isReqUnlocked(n.req, physics)) adj.set(n.id, []);
  }
  for (const [aId, bId, req] of ROAD_EDGES) {
    if (!isReqUnlocked(req, physics)) continue;
    if (!adj.has(aId) || !adj.has(bId)) continue;
    const a = NODE_BY_ID.get(aId);
    const b = NODE_BY_ID.get(bId);
    const w = Math.hypot(b.x - a.x, b.z - a.z);
    adj.get(aId).push({ to: bId, w });
    adj.get(bId).push({ to: aId, w });
    activeEdges.push([a, b]);
  }

  const attachVirtual = (vid, pt) => {
    let best = null;
    for (const [a, b] of activeEdges) {
      const pr = projectToSegment(pt.x, pt.z, a.x, a.z, b.x, b.z);
      if (!best || pr.dist < best.dist) best = { ...pr, a, b };
    }
    adj.set(vid, []);
    if (!best) return { x: pt.x, z: pt.z };
    const dA = Math.hypot(best.x - best.a.x, best.z - best.a.z);
    const dB = Math.hypot(best.x - best.b.x, best.z - best.b.z);
    adj.get(vid).push({ to: best.a.id, w: dA }, { to: best.b.id, w: dB });
    adj.get(best.a.id).push({ to: vid, w: dA });
    adj.get(best.b.id).push({ to: vid, w: dB });
    return { x: best.x, z: best.z, aId: best.a.id, bId: best.b.id };
  };

  const sProj = attachVirtual('__S', startPos);
  const eProj = attachVirtual('__E', endPos);
  if (sProj.aId && eProj.aId && ((sProj.aId === eProj.aId && sProj.bId === eProj.bId) || (sProj.aId === eProj.bId && sProj.bId === eProj.aId))) {
    const segD = Math.hypot(eProj.x - sProj.x, eProj.z - sProj.z);
    adj.get('__S').push({ to: '__E', w: segD });
    adj.get('__E').push({ to: '__S', w: segD });
  }

  const dist = new Map();
  const prev = new Map();
  const visited = new Set();
  for (const k of adj.keys()) dist.set(k, Infinity);
  dist.set('__S', 0);

  while (true) {
    let u = null;
    let bestD = Infinity;
    for (const [k, d] of dist.entries()) {
      if (!visited.has(k) && d < bestD) { bestD = d; u = k; }
    }
    if (!u || u === '__E' || !Number.isFinite(bestD)) break;
    visited.add(u);
    for (const edge of (adj.get(u) || [])) {
      if (visited.has(edge.to)) continue;
      const alt = bestD + edge.w;
      if (alt < dist.get(edge.to)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, u);
      }
    }
  }

  if (!prev.has('__E')) {
    return {
      points: [{ x: startPos.x, z: startPos.z }, { x: endPos.x, z: endPos.z }],
      distance: Math.round(directDist)
    };
  }

  const rawPts = [];
  let cur = '__E';
  while (cur) {
    if (cur === '__S') rawPts.push({ x: sProj.x, z: sProj.z });
    else if (cur === '__E') rawPts.push({ x: eProj.x, z: eProj.z });
    else {
      const nd = NODE_BY_ID.get(cur);
      if (nd) rawPts.push({ x: nd.x, z: nd.z });
    }
    cur = prev.get(cur);
  }
  rawPts.reverse();

  const pts = [{ x: startPos.x, z: startPos.z }];
  for (const p of rawPts) {
    const last = pts[pts.length - 1];
    if (Math.hypot(p.x - last.x, p.z - last.z) > 2.0) pts.push(p);
  }
  const lastPt = pts[pts.length - 1];
  if (Math.hypot(endPos.x - lastPt.x, endPos.z - lastPt.z) > 2.0) pts.push({ x: endPos.x, z: endPos.z });

  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  return { points: pts, distance: Math.round(total) };
}

function getViewRect(view) {
  const zoom = Math.max(1, Math.min(3.2, view?.zoom || 1));
  const spanX = MAP_BOUNDS.spanX / zoom;
  const spanZ = MAP_BOUNDS.spanZ / zoom;
  const defCx = MAP_BOUNDS.minX + MAP_BOUNDS.spanX * 0.5;
  const defCz = MAP_BOUNDS.minZ + MAP_BOUNDS.spanZ * 0.5;
  const cx = Math.max(MAP_BOUNDS.minX + spanX * 0.5, Math.min(MAP_BOUNDS.minX + MAP_BOUNDS.spanX - spanX * 0.5, view?.camX ?? defCx));
  const cz = Math.max(MAP_BOUNDS.minZ + spanZ * 0.5, Math.min(MAP_BOUNDS.minZ + MAP_BOUNDS.spanZ - spanZ * 0.5, view?.camZ ?? defCz));
  return { minX: cx - spanX * 0.5, spanX, minZ: cz - spanZ * 0.5, spanZ, zoom, cx, cz };
}

export function mapCanvasPointToWorld(canvas, clientX, clientY, view = null) {
  const rect = canvas.getBoundingClientRect();
  const u = (clientX - rect.left) / Math.max(1, rect.width);
  const v = (clientY - rect.top) / Math.max(1, rect.height);
  const vr = getViewRect(view);
  return { x: vr.minX + u * vr.spanX, z: vr.minZ + v * vr.spanZ };
}

const MAP_ROAD_RIBBONS = [
  [0, -222, 0, 284, 15, null],
  [34, -170, 34, 9, 13, null],
  [-58, 135, -58, 247, 13, null],
  [0, 135, 184, 135, 14, null],
  [0, 206, 154, 206, 18, null],
  [-118, 247, 184, 247, 15, null],
  [184, 135, 184, 370, 16, null],
  [184, 294, 324, 294, 15, null],
  [324, 57, 324, 294, 14, null],
  [228, 57, 386, 57, 14, null],
  [0, 9, 244, 9, 15, null],
  [228, -115, 228, 118, 15, null],
  [202, -115, 228, -115, 14, null],
  [202, -390, 202, -115, 15, null],
  [202, -308, 412, -308, 14, null],
  [0, -219, 202, -219, 15, 'mugran'],
  [0, -150, -134, -150, 14, 'bridge'],
  [-134, -150, -254, -150, 14, 'omd'],
  [202, -339, -254, -339, 15, 'omd'],
  [-254, -380, -254, 24, 15, 'omd'],
  [-254, -292, -308, -292, 14, 'omd'],
  [-254, -48, -320, -48, 13, 'omd'],
  // V27 Complete Khartoum Arterials & 3 New Bridges
  [-120, 247, -120, 406, 15, null],       // Amarat Share'a 15 & Sahafa
  [0, 284, 0, 474, 16, null],             // Kalakla South Highway
  [-120, 406, 102, 406, 15, null],        // Kalakla Al-Laffa Blvd
  [-120, 247, -370, 247, 16, 'omd'],      // Inqaz Bridge & Fitaihab Blvd
  [-254, 24, -254, 247, 15, 'omd'],       // Fitaihab - Mohandeseen Ave
  [-254, -236, -508, -236, 15, 'omd'],    // Ombada & Al-Merrikh Stadium Blvd
  [0, -261, 202, -261, 15, 'mugran'],     // Blue Nile Iron Bridge
  [202, -390, 202, -496, 15, null],       // Halfaya Al-Muluk Ave
  [-254, -380, -254, -496, 15, 'omd'],    // Karari North Ave
  [-254, -465, 202, -465, 16, 'omd']      // Al-Halfaya Grand Bridge
];

export function drawFullCityMap(canvas, {
  playerPos, playerYaw, friendPos, allFriends = [], vehicles, objectivePos, customWaypoint = null,
  physics, monsters, activities = null, interiors = null, gpsRoute = null, view = null, cursorWorld = null, worldEventPos = null, ghostBusPos = null
}) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const vr = getViewRect(view);
  const toX = (wx) => ((wx - vr.minX) / vr.spanX) * W;
  const toY = (wz) => ((wz - vr.minZ) / vr.spanZ) * H;
  const toW = (dw) => (dw / vr.spanX) * W;
  const toH = (dh) => (dh / vr.spanZ) * H;

  ctx.fillStyle = '#0b1017';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.fillStyle = '#0c2742';
  ctx.fillRect(toX(-232), toY(-525), toW(222), toH(800));
  ctx.fillRect(toX(54), toY(-270), toW(78), toH(380));
  ctx.fillRect(toX(-232), toY(-525), toW(366), toH(275));
  ctx.restore();

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
  ctx.lineWidth = 1;
  for (let gx = -400; gx <= 440; gx += 80) {
    const sx = toX(gx);
    ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, H); ctx.stroke();
  }
  for (let gz = -400; gz <= 400; gz += 80) {
    const sy = toY(gz);
    ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(W, sy); ctx.stroke();
  }

  const drawLand = (x0, x1, z0, z1, fill, border, label = '', locked = false) => {
    const rx = toX(x0), ry = toY(z0), rw = toW(x1 - x0), rh = toH(z1 - z0);
    if (rx + rw < -40 || rx > W + 40 || ry + rh < -40 || ry > H + 40) return;
    ctx.fillStyle = fill;
    ctx.fillRect(rx, ry, rw, rh);
    if (border) { ctx.strokeStyle = border; ctx.lineWidth = 1; ctx.strokeRect(rx, ry, rw, rh); }
    if (label && rw > 28) {
      ctx.fillStyle = locked ? 'rgba(248, 113, 113, 0.72)' : 'rgba(226, 232, 240, 0.8)';
      ctx.font = `800 ${Math.max(9, Math.min(13, Math.round(9.5 * Math.sqrt(vr.zoom))))}px Cairo, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, rx + rw * 0.5, ry + rh * 0.5);
    }
  };

  drawLand(-12, 12, -206, 94, '#1b2028', '#2a323f');
  drawLand(12, 56, 30, 92, '#1d2734', '#2e3e52', 'جامعة الخرطوم');
  drawLand(12, 56, -50, 20, '#232836', '#4c5c75', 'القصر / الواحة');
  drawLand(12, 53, -122, -50, '#26221c', '#453928', 'السوق العربي');
  drawLand(12, 48, -196, -142, '#27231d', '#473c2a', 'المتحف');
  drawLand(-56, 16, -268, -196, physics.mugranUnlocked ? '#27241c' : '#181416', physics.mugranUnlocked ? '#6b5632' : '#4c1d1d', physics.mugranUnlocked ? 'المقرن • برج الفاتح' : 'المقرن (مغلق)', !physics.mugranUnlocked);

  drawLand(-14, 14, 90, 236, '#1b2028', '#2a323f');
  drawLand(10, 162, 102, 156, '#1e2731', '#314152', 'حي بري / المعرض');
  drawLand(12, 160, 152, 238, '#1a232e', '#324a66', 'مطار الخرطوم الدولي');
  drawLand(-126, -12, 118, 236, '#23202d', '#3e3652', 'حي الرياض / عفراء');
  drawLand(-136, 164, 232, 260, '#1e242d', '#323c4a');
  drawLand(-78, 78, 256, 336, '#162920', '#2b543e', 'الساحة الخضراء');
  drawLand(154, 214, 148, 376, '#1c2630', '#2d4658', 'شارع الستين');
  drawLand(208, 348, 232, 376, '#26221b', '#4b3f2b', 'المعمورة / أركويت');
  drawLand(300, 346, 130, 238, '#23211e', '#3a3630');

  drawLand(134, 196, -26, 44, '#1a2722', '#2d4b3f', 'الفيحاء');
  drawLand(190, 274, -34, 56, '#26221a', '#52442a', 'حي النصر م26');
  drawLand(246, 272, -2, 22, '#144226', '#4ade80', 'منزلك');
  drawLand(192, 268, -116, -30, '#22202b', '#3b3752', 'سوق ستة');
  drawLand(182, 266, 50, 126, '#27211a', '#4d3b27', 'أم دوم');
  drawLand(300, 436, -48, 140, '#2b2419', '#574326', 'سوبا شرق');

  drawLand(128, 272, -264, -108, '#20222e', '#3b415e', 'الخرطوم بحري');
  drawLand(128, 272, -396, -260, '#1b2625', '#2f4c48', 'شمبات');
  drawLand(268, 424, -396, -218, '#192a26', '#2c544b', 'الصافية وكافوري');

  drawLand(-162, -108, -184, -116, physics.bridgeUnlocked ? '#1b2a20' : '#14171a', physics.bridgeUnlocked ? '#3a6648' : '#334155', 'جزيرة توتي', !physics.bridgeUnlocked);
  drawLand(-286, -224, -186, -114, physics.omdurmanUnlocked ? '#2d2219' : '#171314', physics.omdurmanUnlocked ? '#664a32' : '#334155', 'أم درمان القديمة', !physics.omdurmanUnlocked);
  drawLand(-396, -224, -396, -184, physics.omdurmanUnlocked ? '#2e1f1e' : '#171314', physics.omdurmanUnlocked ? '#6b373a' : '#334155', 'الثورة / الإستاد', !physics.omdurmanUnlocked);
  drawLand(-392, -224, -116, 36, physics.omdurmanUnlocked ? '#2b2027' : '#171314', physics.omdurmanUnlocked ? '#633752' : '#334155', 'المهندسين / الإذاعة', !physics.omdurmanUnlocked);
  // V27 Complete Khartoum Districts
  drawLand(-176, -66, 250, 386, '#1e2736', '#38bdf8', 'العمارات ش15 / الصحافة');
  drawLand(-130, 112, 336, 480, '#2a2219', '#c89a49', 'الكلاكلة اللفة');
  drawLand(-392, -222, 24, 276, physics.omdurmanUnlocked ? '#2d231a' : '#171314', physics.omdurmanUnlocked ? '#d97706' : '#334155', physics.omdurmanUnlocked ? 'الفتيحاب وأبوسعد' : 'الفتيحاب', !physics.omdurmanUnlocked);
  drawLand(-520, -384, -380, -176, physics.omdurmanUnlocked ? '#361c1f' : '#171314', physics.omdurmanUnlocked ? '#ef4444' : '#334155', physics.omdurmanUnlocked ? 'أمبدة • إستاد المريخ' : 'أمبدة / المريخ', !physics.omdurmanUnlocked);
  drawLand(128, 290, -510, -388, '#1a2b25', '#34d399', 'حلفاية الملوك');
  drawLand(-396, -222, -510, -388, physics.omdurmanUnlocked ? '#2b221b' : '#171314', physics.omdurmanUnlocked ? '#e59f56' : '#334155', physics.omdurmanUnlocked ? 'كرري والثورات' : 'كرري', !physics.omdurmanUnlocked);

  // GTA V Road & Bridge Vector Ribbons
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [x1, z1, x2, z2, rw, req] of MAP_ROAD_RIBBONS) {
    const unlocked = isReqUnlocked(req, physics);
    const pxW = Math.max(3.5, toW(rw));
    ctx.strokeStyle = unlocked ? '#080b10' : '#3b1111';
    ctx.lineWidth = pxW + 2.4;
    ctx.beginPath(); ctx.moveTo(toX(x1), toY(z1)); ctx.lineTo(toX(x2), toY(z2)); ctx.stroke();

    ctx.strokeStyle = unlocked ? (req ? '#64748b' : '#475569') : '#521b1b';
    ctx.lineWidth = pxW;
    ctx.beginPath(); ctx.moveTo(toX(x1), toY(z1)); ctx.lineTo(toX(x2), toY(z2)); ctx.stroke();
  }
  ctx.restore();

  // Glowing GTA V Purple GPS Route along real streets!
  if (gpsRoute && gpsRoute.points && gpsRoute.points.length >= 2) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(192, 38, 211, 0.52)';
    ctx.lineWidth = Math.max(8, 8 * Math.sqrt(vr.zoom));
    ctx.beginPath();
    gpsRoute.points.forEach((pt, idx) => {
      const sx = toX(pt.x), sy = toY(pt.z);
      if (idx === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    });
    ctx.stroke();

    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = Math.max(3.6, 3.6 * Math.sqrt(vr.zoom));
    ctx.stroke();
    ctx.restore();
  }

  if (interiors && interiors.interiors) {
    for (const it of interiors.interiors) {
      const ix = toX(it.cx), iy = toY(it.cz);
      ctx.fillStyle = '#14b8a6'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
      ctx.fillRect(ix - 4.5, iy - 4.5, 9, 9); ctx.strokeRect(ix - 4.5, iy - 4.5, 9, 9);
    }
  }
  if (activities) {
    for (const r of (activities.raceDefinitions || [])) {
      const rx = toX(r.start.x), ry = toY(r.start.z);
      ctx.fillStyle = '#9333ea'; ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(rx, ry, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (activities.airdrop && activities.airdrop.active) {
      const ax = toX(activities.airdrop.pos.x), ay = toY(activities.airdrop.pos.z);
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(ax, ay, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#facc15'; ctx.fillRect(ax - 3.5, ay - 3.5, 7, 7);
    }
  }
  if (worldEventPos) {
    const ex = toX(worldEventPos.x), ey = toY(worldEventPos.z);
    ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(ex, ey, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.moveTo(ex, ey - 5); ctx.lineTo(ex + 5, ey); ctx.lineTo(ex, ey + 5); ctx.lineTo(ex - 5, ey); ctx.closePath(); ctx.fill();
  }
  if (ghostBusPos) {
    const gx = toX(ghostBusPos.x), gy = toY(ghostBusPos.z);
    ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(gx, gy, 9.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#e0f2fe'; ctx.fillRect(gx - 3.5, gy - 3.5, 7, 7);
  }
  for (const v of vehicles) {
    const vx = toX(v.mesh.position.x), vy = toY(v.mesh.position.z);
    ctx.fillStyle = v.kind === 'gt' ? '#f472b6' : (v.kind === 'cruiser' ? '#38bdf8' : '#fde047');
    ctx.fillRect(vx - 2.6, vy - 2.6, 5.2, 5.2);
  }
  for (const m of monsters) {
    if (m.dead) continue;
    const mx = toX(m.mesh.position.x), my = toY(m.mesh.position.z);
    ctx.fillStyle = (m.kind === 'boss' || m.kind === 'warden') ? '#ff2a55' : 'rgba(239, 68, 68, 0.85)';
    ctx.beginPath(); ctx.arc(mx, my, (m.kind === 'boss' || m.kind === 'warden') ? 5.2 : 2.3, 0, Math.PI * 2); ctx.fill();
  }
  if (objectivePos) {
    const ox = toX(objectivePos.x), oy = toY(objectivePos.z);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(ox, oy, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(ox, oy, 4.2, 0, Math.PI * 2); ctx.fill();
  }
  if (customWaypoint) {
    const cx = toX(customWaypoint.x), cy = toY(customWaypoint.z);
    ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(cx, cy, 10.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, cy, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c026d3'; ctx.beginPath(); ctx.arc(cx, cy, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  if (allFriends && allFriends.length > 0) {
    for (const fp of allFriends) {
      const fx = toX(fp.pos.x), fy = toY(fp.pos.z);
      ctx.fillStyle = '#4ade80'; ctx.strokeStyle = '#052e16'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(fx, fy, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else if (friendPos) {
    const fx = toX(friendPos.x), fy = toY(friendPos.z);
    ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(fx, fy, 5.2, 0, Math.PI * 2); ctx.fill();
  }

  const px = toX(playerPos.x), py = toY(playerPos.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(-playerYaw);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, -28); ctx.lineTo(14, -28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#090d14'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(-6, 6.5); ctx.lineTo(0, 3.2); ctx.lineTo(6, 6.5); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();

  if (cursorWorld) {
    const kx = toX(cursorWorld.x), ky = toY(cursorWorld.z);
    ctx.save(); ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(kx, ky, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(kx - 16, ky); ctx.lineTo(kx - 5, ky);
    ctx.moveTo(kx + 5, ky); ctx.lineTo(kx + 16, ky);
    ctx.moveTo(kx, ky - 16); ctx.lineTo(kx, ky - 5);
    ctx.moveTo(kx, ky + 5); ctx.lineTo(kx, ky + 16);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(7, 10, 16, 0.86)';
  ctx.fillRect(0, H - 28, W, 28);
  const hoverPt = cursorWorld || playerPos;
  const distName = physics.getDistrictName(hoverPt.x, hoverPt.z);
  const routeInfo = (gpsRoute && gpsRoute.distance > 0) ? `مسار GPS: ${gpsRoute.distance}م` : 'اضغط لتحديد مسار GPS';
  ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11.5px Cairo, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillText(`📍 ${distName}   •   ${routeInfo}   •   تقريب ${vr.zoom.toFixed(1)}x`, W - 12, H - 14);
  ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 10.5px Cairo, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('✕ تحديد مسار • □ مسح • L2/R2 تقريب • L1/R1 التبويبات', 12, H - 14);
}

export function drawGtaMinimap(canvas, {
  playerPos, playerYaw, physics, safeHousePos, vehicles, monsters,
  objectivePos, customWaypoint, airdropPos, allFriends = [], interiors = null,
  gpsRoute = null, timeShiftActive = false, worldEventPos = null, ghostBusPos = null, mimicDots = []
}) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const cx = W * 0.5;
  const cy = H * 0.56;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = timeShiftActive ? '#1c1507' : '#0b1119';
  ctx.fillRect(0, 0, W, H);

  const sc = 0.62;
  const sY = Math.sin(playerYaw);
  const cY = Math.cos(playerYaw);
  const toR = (wx, wz) => {
    const dx = wx - playerPos.x;
    const dz = wz - playerPos.z;
    return { x: cx + (dx * cY - dz * sY) * sc, y: cy + (dx * sY + dz * cY) * sc };
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [x1, z1, x2, z2, rw, req] of MAP_ROAD_RIBBONS) {
    if (!isReqUnlocked(req, physics)) continue;
    const p1 = toR(x1, z1);
    const p2 = toR(x2, z2);
    if (Math.min(p1.x, p2.x) > W + 30 || Math.max(p1.x, p2.x) < -30 || Math.min(p1.y, p2.y) > H + 30 || Math.max(p1.y, p2.y) < -30) continue;
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = Math.max(5, rw * sc + 2);
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    ctx.strokeStyle = '#475569'; ctx.lineWidth = Math.max(3.2, rw * sc);
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
  }

  if (gpsRoute && gpsRoute.points && gpsRoute.points.length >= 2) {
    ctx.strokeStyle = 'rgba(192, 38, 211, 0.55)'; ctx.lineWidth = 6.5;
    ctx.beginPath();
    gpsRoute.points.forEach((pt, idx) => {
      const rp = toR(pt.x, pt.z);
      if (idx === 0) ctx.moveTo(rp.x, rp.y); else ctx.lineTo(rp.x, rp.y);
    });
    ctx.stroke();
    ctx.strokeStyle = '#f0abfc'; ctx.lineWidth = 3.0; ctx.stroke();
  }
  ctx.restore();

  const clampBlip = (wx, wz, col, r, clamp = false, ring = false) => {
    let p = toR(wx, wz);
    const pad = 7;
    if (p.x < pad || p.x > W - pad || p.y < pad || p.y > H - pad) {
      if (!clamp) return;
      const dx = p.x - cx; const dy = p.y - cy;
      const sx = Math.abs(dx) > 1e-3 ? ((dx > 0 ? W - pad - cx : pad - cx) / dx) : 999;
      const sy = Math.abs(dy) > 1e-3 ? ((dy > 0 ? H - pad - cy : pad - cy) / dy) : 999;
      const k = Math.min(Math.abs(sx), Math.abs(sy), 1);
      p = { x: cx + dx * k, y: cy + dy * k };
    }
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    if (ring) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke(); }
  };

  if (safeHousePos) {
    const hp = toR(safeHousePos.x, safeHousePos.z);
    if (hp.x > 0 && hp.x < W && hp.y > 0 && hp.y < H) { ctx.fillStyle = '#22c55e'; ctx.fillRect(hp.x - 3.5, hp.y - 3.5, 7, 7); }
  }
  if (interiors && interiors.interiors) {
    for (const it of interiors.interiors) {
      const ip = toR(it.cx, it.cz);
      if (ip.x > 0 && ip.x < W && ip.y > 0 && ip.y < H) { ctx.fillStyle = '#2dd4bf'; ctx.fillRect(ip.x - 2.5, ip.y - 2.5, 5, 5); }
    }
  }
  for (const v of vehicles) {
    const vp = toR(v.mesh.position.x, v.mesh.position.z);
    if (vp.x > 0 && vp.x < W && vp.y > 0 && vp.y < H) { ctx.fillStyle = '#fde047'; ctx.fillRect(vp.x - 2, vp.y - 2, 4, 4); }
  }
  for (const m of monsters) {
    if (m.dead) continue;
    clampBlip(m.mesh.position.x, m.mesh.position.z, (m.kind === 'boss' || m.kind === 'warden') ? '#ff0044' : '#ef4444', (m.kind === 'boss' || m.kind === 'warden') ? 4.4 : 2.3, false);
  }
  for (const fp of allFriends) clampBlip(fp.pos.x, fp.pos.z, '#4ade80', 3.6, true, true);
  if (airdropPos) clampBlip(airdropPos.x, airdropPos.z, '#facc15', 3.8, true);
  if (worldEventPos) clampBlip(worldEventPos.x, worldEventPos.z, '#fb923c', 4.4, true, true);
  if (ghostBusPos) clampBlip(ghostBusPos.x, ghostBusPos.z, '#7dd3fc', 4.2, true, true);
  for (const md of mimicDots) clampBlip(md.x, md.z, '#4ade80', 3.4, false, false);
  if (objectivePos) clampBlip(objectivePos.x, objectivePos.z, '#38bdf8', 4.2, true, true);
  if (customWaypoint) clampBlip(customWaypoint.x, customWaypoint.z, '#e879f9', 4.6, true, true);

  const north = toR(playerPos.x, playerPos.z - 500);
  const ndx = north.x - cx; const ndy = north.y - cy;
  const nkx = Math.abs(ndx) > 1e-3 ? ((ndx > 0 ? W - 10 - cx : 10 - cx) / ndx) : 999;
  const nky = Math.abs(ndy) > 1e-3 ? ((ndy > 0 ? H - 10 - cy : 10 - cy) / ndy) : 999;
  const nk = Math.min(Math.abs(nkx), Math.abs(nky), 1);
  const nx = cx + ndx * nk; const ny = cy + ndy * nk;
  ctx.fillStyle = '#090d14'; ctx.beginPath(); ctx.arc(nx, ny, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('N', nx, ny + 0.5);

  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#090d14'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(cx, cy - 6.5); ctx.lineTo(cx - 4.8, cy + 5); ctx.lineTo(cx, cy + 2.5); ctx.lineTo(cx + 4.8, cy + 5); ctx.closePath();
  ctx.fill(); ctx.stroke();
}
