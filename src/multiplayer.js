import * as THREE from 'three';

// Firewall-Proof Real-Time Multi-Player Co-op Engine (MQTT 3.1.1 over Secure WebSockets WSS Port 443)
// Supports 2+ players in the same room with per-peer 3D avatars, auto-reconnect & zero packet glitches!

const WSS_BROKERS = [
  { name: 'EMQX',      url: 'wss://broker.emqx.io:8084/mqtt' },
  { name: 'HiveMQ',    url: 'wss://broker.hivemq.com:8884/mqtt' },
  { name: 'Mosquitto', url: 'wss://test.mosquitto.org:8081/mqtt' }
];

const TEXT_ENC = new TextEncoder();
const TEXT_DEC = new TextDecoder();

function encodeVarLen(len) {
  const out = [];
  let x = len;
  do {
    let b = x % 128;
    x = Math.floor(x / 128);
    if (x > 0) b |= 128;
    out.push(b);
  } while (x > 0);
  return out;
}

function encodeUtf8Str(str) {
  const bytes = TEXT_ENC.encode(str);
  const out = new Uint8Array(2 + bytes.length);
  out[0] = (bytes.length >> 8) & 0xff;
  out[1] = bytes.length & 0xff;
  out.set(bytes, 2);
  return out;
}

function concatBytes(parts) {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

function buildMqttConnect(clientId) {
  // Protocol "MQTT", Level 4 (3.1.1), CleanSession=1 (0x02), KeepAlive=60s
  const varHdr = new Uint8Array([0, 4, 77, 81, 84, 84, 4, 2, 0, 60]);
  const payload = encodeUtf8Str(clientId);
  const remLen = new Uint8Array(encodeVarLen(varHdr.length + payload.length));
  return concatBytes([new Uint8Array([0x10]), remLen, varHdr, payload]);
}

function buildMqttSubscribe(packetId, topic) {
  const varHdr = new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff]);
  const topicBytes = encodeUtf8Str(topic);
  const qos = new Uint8Array([0x00]);
  const remLen = new Uint8Array(encodeVarLen(varHdr.length + topicBytes.length + 1));
  return concatBytes([new Uint8Array([0x82]), remLen, varHdr, topicBytes, qos]);
}

function buildMqttPublish(topic, jsonStr) {
  const topicBytes = encodeUtf8Str(topic);
  const payload = TEXT_ENC.encode(jsonStr);
  const remLen = new Uint8Array(encodeVarLen(topicBytes.length + payload.length));
  return concatBytes([new Uint8Array([0x30]), remLen, topicBytes, payload]);
}

function makeNameTagTexture(nameText, hpRatio = 1) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 76;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 76);

  ctx.fillStyle = 'rgba(8, 12, 18, 0.88)';
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.88)';
  ctx.lineWidth = 3;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(10, 8, 236, 58, 12);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(10, 8, 236, 58);
    ctx.strokeRect(10, 8, 236, 58);
  }

  ctx.fillStyle = '#ecfdf5';
  ctx.font = 'bold 24px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(nameText || 'شريكك', 128, 30);

  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(28, 49, 200, 8);
  ctx.fillStyle = hpRatio > 0.35 ? '#4ade80' : '#ef4444';
  ctx.fillRect(28, 49, Math.max(4, Math.round(200 * Math.max(0, Math.min(1, hpRatio)))), 8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const PEER_JACKET_COLORS = [0x1e3a5f, 0x3b4d2b, 0x5c2d2d, 0x3e2d5c, 0x264e52];

export class CoopManager {
  constructor(scene, textures, handlers) {
    this.scene = scene;
    this.textures = textures;
    this.handlers = handlers;

    this.sid = 'p_' + Math.random().toString(36).slice(2, 10);
    this.ws = null;
    this.rxBuf = new Uint8Array(0);
    this.brokerReady = false;
    this.activeBrokerIdx = 0;
    this.intentionalClose = false;
    this.pingTimer = null;
    this.beaconTimer = null;
    this.joinTimeout = null;
    this.peerTimeoutCheck = null;
    this.reconnectTimer = null;
    this.lastPeerRxTime = 0;

    this.isOnline = false;
    this.isHost = false;
    this.connected = false;
    this.roomCode = '';
    this.topic = '';

    // Compatibility stubs for voice.toggleMic(coop.peer, coop.remotePeerId)
    this.peer = null;
    this.remotePeerId = null;
    this.voice = null;

    // Multi-peer room map: sid -> peer record (supports 2, 3, 4+ players cleanly!)
    this.peers = new Map();
    this.primaryPeerSid = null;
    this.customAssetData = null;

    // Legacy compatibility mirrors (synced from primary peer)
    this.friendMesh = null;
    this.livePos = new THREE.Vector3(8.0, 0, 10.0);
    this.targetPos = new THREE.Vector3(8.0, 0, 10.0);
    this.lastLocalPos = new THREE.Vector3(8.0, 0, 10.0);
    this.friendInVeh = false;
    this.friendVehId = -1;
    this.friendInBed = false;
    this.friendStats = { name: 'شريكك', hp: 100, maxHp: 100, kills: 0, cash: 0, downed: false, sleeping: false };

    this.lastSend = 0;
    this._lastCriticalKey = '';
  }

  _cleanupSocket(isReconnect = false) {
    if (this.pingTimer) { clearInterval(this.pingTimer); this.pingTimer = null; }
    if (!isReconnect) {
      if (this.beaconTimer) { clearInterval(this.beaconTimer); this.beaconTimer = null; }
      if (this.joinTimeout) { clearTimeout(this.joinTimeout); this.joinTimeout = null; }
      if (this.peerTimeoutCheck) { clearInterval(this.peerTimeoutCheck); this.peerTimeoutCheck = null; }
      if (this.reconnectTimer) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
      this.connected = false;
      this._clearAllPeers();
    }
    this.brokerReady = false;
    this.rxBuf = new Uint8Array(0);
    if (this.ws) {
      try {
        this.ws.onopen = this.ws.onmessage = this.ws.onerror = this.ws.onclose = null;
        this.ws.close();
      } catch (_) {}
      this.ws = null;
    }
  }

  _disposePeer(p) {
    if (!p) return;
    if (p.mesh) this.scene.remove(p.mesh);
    if (p.nameSprite?.material?.map) p.nameSprite.material.map.dispose();
  }

  _clearAllPeers() {
    for (const p of this.peers.values()) this._disposePeer(p);
    this.peers.clear();
    this.primaryPeerSid = null;
    this.friendMesh = null;
  }

  _createPeerAvatar(colorIdx = 0) {
    const root = new THREE.Group();
    const jacketColor = PEER_JACKET_COLORS[colorIdx % PEER_JACKET_COLORS.length];

    const jacketMat = new THREE.MeshLambertMaterial({ color: jacketColor });
    const vestMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x262420 });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0x7c4a26 });
    const gunMat = new THREE.MeshLambertMaterial({ color: 0x2a303c });

    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.9;
    root.add(bodyPivot);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.68, 8), jacketMat);
    torso.position.y = 0.34;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.45, 0.33), vestMat);
    chest.position.y = 0.38;
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.18), vestMat);
    pack.position.set(0, 0.38, 0.22);
    bodyPivot.add(torso, chest, pack);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), skinMat);
    head.position.y = 0.82;
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.196, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshLambertMaterial({ color: 0x111114 })
    );
    hair.position.y = 0.84;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.1), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
    visor.position.set(0, 0.84, -0.14);
    bodyPivot.add(head, hair, visor);

    const armL = new THREE.Group();
    armL.position.set(-0.32, 0.58, 0);
    const aLM = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.54, 7), jacketMat);
    aLM.position.set(0.06, -0.22, -0.14);
    aLM.rotation.x = 0.75;
    armL.add(aLM);
    bodyPivot.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.32, 0.58, 0);
    const aRM = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.54, 7), jacketMat);
    aRM.position.set(-0.04, -0.2, -0.16);
    aRM.rotation.x = 1.05;
    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.74), gunMat);
    gun.position.set(-0.04, -0.26, -0.46);
    armR.add(aRM, gun);
    bodyPivot.add(armR);

    const mkLeg = (xOff) => {
      const hip = new THREE.Group();
      hip.position.set(xOff, 0.9, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.88, 7), pantsMat);
      leg.position.y = -0.44;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.25), vestMat);
      boot.position.set(0, -0.84, -0.04);
      hip.add(leg, boot);
      root.add(hip);
      return hip;
    };
    const legL = mkLeg(-0.14);
    const legR = mkLeg(0.14);

    const nameMat = new THREE.SpriteMaterial({ map: makeNameTagTexture('شريكك', 1), transparent: true, depthTest: false });
    const nameSprite = new THREE.Sprite(nameMat);
    nameSprite.scale.set(1.75, 0.52, 1);
    nameSprite.position.set(0, 2.38, 0);
    nameSprite.renderOrder = 20;
    root.add(nameSprite);

    const beaconBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.16, 26, 6, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x4ade80, transparent: true, opacity: 0.16,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
      })
    );
    beaconBeam.position.y = 14.5;
    root.add(beaconBeam);

    const flash = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.textures.glowGold, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    flash.scale.set(1.9, 1.9, 1);
    flash.position.set(0.26, 1.32, -0.88);
    flash.visible = false;
    root.add(flash);

    root.visible = false;
    this.scene.add(root);

    return {
      root,
      parts: { bodyPivot, armL, armR, legL, legR },
      flash,
      nameSprite,
      beaconBeam
    };
  }

  _getOrCreatePeer(sid) {
    let p = this.peers.get(sid);
    if (p) return p;

    const av = this._createPeerAvatar(this.peers.size);
    p = {
      sid,
      mesh: av.root,
      parts: av.parts,
      flash: av.flash,
      nameSprite: av.nameSprite,
      beaconBeam: av.beaconBeam,
      lastNameRendered: '',
      lastHpBucket: -1,
      livePos: new THREE.Vector3(8.0, 0, 10.0),
      targetPos: new THREE.Vector3(8.0, 0, 10.0),
      hasPos: false,
      targetYaw: 0,
      inVeh: false,
      vehId: -1,
      inBed: false,
      crouch: false,
      moving: false,
      walkPhase: 0,
      mixer: null,
      clips: {},
      activeAct: null,
      lastRxTime: performance.now(),
      stats: { name: 'شريكك', hp: 100, maxHp: 100, kills: 0, cash: 0, downed: false, sleeping: false }
    };
    this.peers.set(sid, p);

    if (this.customAssetData && this.peers.size === 1) {
      this._attachCustomAssetToPeer(p, this.customAssetData);
    }

    if (!this.primaryPeerSid) {
      this.primaryPeerSid = sid;
      this._syncLegacyMirrors();
    }
    return p;
  }

  _attachCustomAssetToPeer(p, asset) {
    if (!p || !asset || p.mixer) return;
    try {
      const fitted = asset.modelLib.fitModelToSize(asset.glbScene, 1.78, true, Math.PI);
      if (p.parts) {
        p.parts.bodyPivot.visible = false;
        p.parts.legL.visible = false;
        p.parts.legR.visible = false;
      }
      p.mesh.add(fitted);
      if (asset.animations && asset.animations.length > 0) {
        p.mixer = new THREE.AnimationMixer(fitted);
        for (const clip of asset.animations) {
          const n = (clip.name || '').toLowerCase();
          if (n.includes('run') || n.includes('walk')) p.clips.move = p.mixer.clipAction(clip);
          else if (n.includes('idle')) p.clips.idle = p.mixer.clipAction(clip);
        }
        p.activeAct = p.clips.idle || p.mixer.clipAction(asset.animations[0]);
        p.activeAct.play();
      }
    } catch (_) {}
  }

  _syncLegacyMirrors() {
    let primary = this.primaryPeerSid ? this.peers.get(this.primaryPeerSid) : null;
    if (!primary && this.peers.size > 0) {
      primary = this.peers.values().next().value;
      this.primaryPeerSid = primary.sid;
    }
    if (primary) {
      this.friendMesh = primary.mesh;
      this.livePos.copy(primary.livePos);
      this.targetPos.copy(primary.targetPos);
      this.friendInVeh = primary.inVeh;
      this.friendVehId = primary.vehId;
      this.friendInBed = primary.inBed;
      this.friendStats = primary.stats;
    } else {
      this.primaryPeerSid = null;
      this.friendMesh = null;
      this.friendInVeh = false;
      this.friendVehId = -1;
      this.friendInBed = false;
    }
  }

  _refreshPeerNameTag(p) {
    if (!p?.nameSprite) return;
    const { name, hp, maxHp } = p.stats;
    const ratio = maxHp > 0 ? hp / maxHp : 1;
    const bucket = Math.round(ratio * 10);
    if (name === p.lastNameRendered && bucket === p.lastHpBucket) return;
    p.lastNameRendered = name;
    p.lastHpBucket = bucket;
    const oldMap = p.nameSprite.material.map;
    p.nameSprite.material.map = makeNameTagTexture(name, ratio);
    p.nameSprite.material.needsUpdate = true;
    if (oldMap) oldMap.dispose();
  }

  _scheduleReconnect() {
    if (this.intentionalClose || !this.isOnline || !this.topic) return;
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.intentionalClose || !this.isOnline || !this.topic) return;
      this._cleanupSocket(true);
      this._connectToBroker(
        this.activeBrokerIdx,
        this.topic,
        () => {
          if (this.isHost) {
            this.send({ t: 'host_here' });
          } else {
            this.send({ t: 'guest_join' });
            this.send({ t: 'req_state' });
          }
        },
        () => this._scheduleReconnect()
      );
    }, 2200);
  }

  _connectToBroker(brokerIdx, topic, onBrokerReady, onBrokerFailed) {
    const broker = WSS_BROKERS[brokerIdx];
    if (!broker) {
      if (onBrokerFailed) onBrokerFailed();
      return;
    }

    this.activeBrokerIdx = brokerIdx;
    let settled = false;
    let ws;
    try {
      ws = new WebSocket(broker.url, 'mqtt');
      ws.binaryType = 'arraybuffer';
    } catch (_) {
      if (onBrokerFailed) onBrokerFailed();
      return;
    }

    const connectTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try { ws.close(); } catch (_) {}
        if (onBrokerFailed) onBrokerFailed();
      }
    }, 5500);

    this.ws = ws;
    this.rxBuf = new Uint8Array(0);
    this.topic = topic;

    ws.onopen = () => {
      try {
        ws.send(buildMqttConnect('ek_' + this.sid + '_' + (Date.now() % 10000)));
      } catch (_) {
        if (!settled) { settled = true; clearTimeout(connectTimer); onBrokerFailed?.(); }
      }
    };

    ws.onmessage = (ev) => {
      if (!(ev.data instanceof ArrayBuffer)) return;
      const chunk = new Uint8Array(ev.data);
      const merged = new Uint8Array(this.rxBuf.length + chunk.length);
      merged.set(this.rxBuf, 0);
      merged.set(chunk, this.rxBuf.length);
      this.rxBuf = merged;
      this._drainMqttBuffer((connAckOk) => {
        if (connAckOk && !settled) {
          settled = true;
          clearTimeout(connectTimer);
          this.brokerReady = true;
          try { ws.send(buildMqttSubscribe(1, topic)); } catch (_) {}
          if (this.pingTimer) clearInterval(this.pingTimer);
          this.pingTimer = setInterval(() => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
              try { this.ws.send(new Uint8Array([0xc0, 0x00])); } catch (_) {}
            }
          }, 22000);
          if (onBrokerReady) onBrokerReady(brokerIdx, broker.name);
        }
      });
    };

    ws.onerror = () => {
      if (!settled) {
        settled = true;
        clearTimeout(connectTimer);
        if (onBrokerFailed) onBrokerFailed();
      }
    };

    ws.onclose = () => {
      if (!settled) {
        settled = true;
        clearTimeout(connectTimer);
        if (onBrokerFailed) onBrokerFailed();
      } else if (!this.intentionalClose && this.isOnline) {
        this.brokerReady = false;
        this._scheduleReconnect();
      }
    };
  }

  _drainMqttBuffer(onConnAck) {
    while (this.rxBuf.length >= 2) {
      const b0 = this.rxBuf[0];
      const pktType = (b0 >> 4) & 0x0f;

      let mult = 1;
      let remLen = 0;
      let idx = 1;
      let hasLen = false;
      while (idx < this.rxBuf.length && idx <= 4) {
        const enc = this.rxBuf[idx++];
        remLen += (enc & 0x7f) * mult;
        mult *= 128;
        if ((enc & 0x80) === 0) { hasLen = true; break; }
      }
      if (!hasLen) return;
      const totalPktLen = idx + remLen;
      if (this.rxBuf.length < totalPktLen) return;

      const body = this.rxBuf.subarray(idx, totalPktLen);
      this.rxBuf = this.rxBuf.subarray(totalPktLen);

      if (pktType === 2) {
        const returnCode = body.length >= 2 ? body[1] : 1;
        if (onConnAck) onConnAck(returnCode === 0);
      } else if (pktType === 3) {
        if (body.length < 2) continue;
        const tLen = (body[0] << 8) | body[1];
        const qos = (b0 >> 1) & 0x03;
        const payStart = 2 + tLen + (qos > 0 ? 2 : 0);
        if (payStart <= body.length) {
          try {
            const str = TEXT_DEC.decode(body.subarray(payStart));
            const msg = JSON.parse(str);
            this._handleIncomingMsg(msg);
          } catch (_) {}
        }
      }
    }
  }

  _startWatchdog() {
    if (this.peerTimeoutCheck) return;
    this.peerTimeoutCheck = setInterval(() => {
      const now = performance.now();
      let removedAny = false;
      for (const [sid, p] of this.peers.entries()) {
        if (now - p.lastRxTime > 14000) {
          this._disposePeer(p);
          this.peers.delete(sid);
          removedAny = true;
        }
      }
      if (removedAny) {
        this._syncLegacyMirrors();
        if (this.peers.size === 0 && this.connected) {
          this.connected = false;
          this.handlers.onStatus?.('disconnected', this.roomCode);
        }
      }
    }, 3000);
  }

  _markPeerConnected(sid, onFirstConnect = null) {
    const now = performance.now();
    this.lastPeerRxTime = now;
    const isNewPeer = sid && !this.peers.has(sid);
    if (sid) {
      const p = this._getOrCreatePeer(sid);
      p.lastRxTime = now;
      if (p.hasPos) p.mesh.visible = !p.inVeh || p.inBed;
    }

    const wasConnected = this.connected;
    if (!this.connected) {
      this.connected = true;
      this.isOnline = true;
      if (this.joinTimeout) { clearTimeout(this.joinTimeout); this.joinTimeout = null; }
      this._startWatchdog();
      this.handlers.onStatus?.('connected', this.roomCode);
      if (onFirstConnect) onFirstConnect(this.roomCode);
    } else if (isNewPeer && this.isHost) {
      // Another player joined the room — sync full state to them!
      this.handlers.onStateRequested?.();
    } else if (!wasConnected && onFirstConnect) {
      onFirstConnect(this.roomCode);
    }
  }

  _handleIncomingMsg(msg) {
    if (!msg || typeof msg !== 'object' || !msg.sid || msg.sid === this.sid) return;

    // Room Handshake & State Requests
    if (msg.t === 'guest_join') {
      if (this.isHost) {
        this.send({ t: 'welcome' });
        this._markPeerConnected(msg.sid);
        this.handlers.onStateRequested?.();
      }
      return;
    }
    if (msg.t === 'req_state') {
      if (this.isHost) {
        this._markPeerConnected(msg.sid);
        this.handlers.onStateRequested?.();
      }
      return;
    }
    if (msg.t === 'welcome' || msg.t === 'host_here') {
      if (!this.isHost) {
        this._markPeerConnected(msg.sid, this._pendingJoinCallback);
        this._pendingJoinCallback = null;
        if (this.beaconTimer) { clearInterval(this.beaconTimer); this.beaconTimer = null; }
      }
      return;
    }

    // Any real gameplay packet confirms live connection for this peer
    this._markPeerConnected(msg.sid, this._pendingJoinCallback);
    this._pendingJoinCallback = null;

    if (msg.t === 'p') {
      const p = this._getOrCreatePeer(msg.sid);
      const nx = Number(msg.x) || 0;
      const ny = Math.max(0, (Number(msg.y) || 1.72) - (msg.cr ? 1.12 : 1.72));
      const nz = Number(msg.z) || 0;

      if (!p.hasPos) {
        p.hasPos = true;
        p.livePos.set(nx, ny, nz);
        p.targetPos.set(nx, ny, nz);
        p.mesh.position.copy(p.livePos);
        p.mesh.rotation.y = msg.yaw ?? 0;
      } else {
        const dx = nx - p.targetPos.x;
        const dz = nz - p.targetPos.z;
        p.moving = Math.hypot(dx, dz) > 0.03;
        p.targetPos.set(nx, ny, nz);
      }
      p.targetYaw = msg.yaw ?? 0;
      p.inVeh = !!msg.inVeh;
      p.vehId = typeof msg.vid === 'number' ? msg.vid : -1;
      p.inBed = !!msg.inBed;
      p.crouch = !!msg.cr;
      p.mesh.visible = !p.inVeh || p.inBed;
      p.flash.visible = !!msg.fl;
      p.stats.hp = msg.hp ?? 100;
      p.stats.maxHp = msg.mhp ?? 100;
      p.stats.kills = msg.k ?? 0;
      p.stats.cash = msg.c ?? 0;
      p.stats.downed = !!msg.dn;
      if (msg.nm) p.stats.name = msg.nm;
      this._refreshPeerNameTag(p);

      if (p.livePos.distanceTo(p.targetPos) > 15) {
        p.livePos.copy(p.targetPos);
        p.mesh.position.copy(p.livePos);
      }
      if (msg.sid === this.primaryPeerSid) this._syncLegacyMirrors();
    } else if (msg.t === 'veh') {
      this.handlers.onVehicleSync?.(msg.id, msg.x, msg.z, msg.ry, msg.spd || 0, msg.st || 0);
    } else if (msg.t === 'mons') {
      this.handlers.onMonstersSync?.(msg.list);
    } else if (msg.t === 'mon_dmg') {
      this.handlers.onMonsterDamage?.(msg);
    } else if (msg.t === 'full_state') {
      this.handlers.onFullState?.(msg.st);
    } else if (msg.t === 'ev') {
      this.handlers.onGameEvent?.(msg.ev, msg.sid);
    } else if (msg.t === 'shot') {
      this.handlers.onShot?.(msg.w || 'akm');
    } else if (msg.t === 'voice_clip') {
      if (this.voice) {
        const sender = this.peers.get(msg.sid);
        const dist = sender ? sender.livePos.distanceTo(this.lastLocalPos) : 10;
        this.voice.playIncomingWssVoiceClip(msg.b64, dist);
      }
    } else if (msg.t === 'chapter') {
      this.handlers.onChapterSync?.(msg.ch, msg.charge || 0, msg.siegeStarted || false, msg.by || '');
    } else if (msg.t === 'boss_dmg') {
      this.handlers.onBossDmg?.(msg.dmg);
    } else if (msg.t === 'boss_hp') {
      this.handlers.onBossHp?.(msg.hp, msg.maxHp);
    } else if (msg.t === 'sleep') {
      const p = this._getOrCreatePeer(msg.sid);
      p.stats.sleeping = !!msg.ready;
      if (msg.sid === this.primaryPeerSid) this._syncLegacyMirrors();
      this.handlers.onSleepSync?.(!!msg.ready, msg.wakeMorning || false);
    } else if (msg.t === 'fuel') {
      this.handlers.onFuelSync?.(msg.idx, msg.by || '');
    } else if (msg.t === 'gate') {
      this.handlers.onGateSync?.(!!msg.open);
    } else if (msg.t === 'time') {
      this.handlers.onTimeSync?.(msg.hours);
    } else if (msg.t === 'victory') {
      this.handlers.onVictory?.();
    }
  }

  host(onReady) {
    this.intentionalClose = false;
    this._cleanupSocket(false);
    this.isHost = true;
    this.isOnline = true;
    this._pendingJoinCallback = null;

    const suffix = String(100 + Math.floor(Math.random() * 900));
    const tryBroker = (idx) => {
      if (idx >= WSS_BROKERS.length) {
        this.handlers.onStatus?.('error', '----', 'تعذر الاتصال بخوادم الأونلاين — تحقق من اتصالك بالإنترنت.');
        return;
      }
      const code = String(idx + 1) + suffix;
      this.roomCode = code;
      this.handlers.onStatus?.('connecting', code);

      this._connectToBroker(
        idx,
        `echoes-krt-v83/room/${code}`,
        () => {
          this.handlers.onStatus?.('hosting', code);
          this.send({ t: 'host_here' });
          this.beaconTimer = setInterval(() => {
            if (this.brokerReady) this.send({ t: 'host_here' });
          }, 1800);
          if (onReady) onReady(code);
        },
        () => tryBroker(idx + 1)
      );
    };
    tryBroker(0);
  }

  join(code, onConnected) {
    this.intentionalClose = false;
    this._cleanupSocket(false);
    this.isHost = false;
    this.isOnline = true;
    this.roomCode = code;
    this._pendingJoinCallback = onConnected;
    this.handlers.onStatus?.('connecting', code);

    const firstDigit = parseInt(code[0], 10);
    const brokerIdx = (firstDigit >= 1 && firstDigit <= WSS_BROKERS.length) ? (firstDigit - 1) : 0;

    this.joinTimeout = setTimeout(() => {
      if (!this.connected) {
        this.intentionalClose = true;
        this._cleanupSocket(false);
        this.handlers.onStatus?.(
          'error',
          code,
          `لم يتم العثور على المضيف في الغرفة ${code} — تأكد أن صديقك داخل اللعبة بهذا الكود.`
        );
      }
    }, 12000);

    this._connectToBroker(
      brokerIdx,
      `echoes-krt-v83/room/${code}`,
      () => {
        this.handlers.onStatus?.('handshaking', code);
        this.send({ t: 'guest_join' });
        this.beaconTimer = setInterval(() => {
          if (!this.connected && this.brokerReady) this.send({ t: 'guest_join' });
        }, 900);
      },
      () => {
        this.intentionalClose = true;
        this._cleanupSocket(false);
        this.handlers.onStatus?.('error', code, 'تعذر الوصول لخادم الغرفة — تحقق من اتصال الإنترنت وحاول مجدداً.');
      }
    );
  }

  update(dt, localPlayerPos) {
    if (localPlayerPos) this.lastLocalPos.copy(localPlayerPos);
    if (!this.connected || this.peers.size === 0) return;

    const lerpF = Math.min(1, dt * 13);
    for (const p of this.peers.values()) {
      p.livePos.lerp(p.targetPos, lerpF);
      p.mesh.position.copy(p.livePos);

      let yawDiff = p.targetYaw - p.mesh.rotation.y;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      p.mesh.rotation.y += yawDiff * lerpF;

      if (p.mixer && p.mesh.visible) {
        const want = p.moving ? (p.clips.move || p.activeAct) : (p.clips.idle || p.activeAct);
        if (want && want !== p.activeAct) {
          want.reset().fadeIn(0.18).play();
          if (p.activeAct) p.activeAct.fadeOut(0.18);
          p.activeAct = want;
        }
        p.mixer.update(dt);
      } else if (p.parts && p.mesh.visible) {
        const targetBodyY = p.crouch ? 0.62 : 0.9;
        p.parts.bodyPivot.position.y = THREE.MathUtils.lerp(p.parts.bodyPivot.position.y, targetBodyY, dt * 12);

        if (p.moving) {
          p.walkPhase += dt * 11;
          const sw = Math.sin(p.walkPhase);
          p.parts.legL.rotation.x = sw * 0.6;
          p.parts.legR.rotation.x = -sw * 0.6;
        } else {
          p.parts.legL.rotation.x = THREE.MathUtils.lerp(p.parts.legL.rotation.x, 0, dt * 10);
          p.parts.legR.rotation.x = THREE.MathUtils.lerp(p.parts.legR.rotation.x, 0, dt * 10);
        }
      }

      if (p.beaconBeam && localPlayerPos) {
        const d = Math.hypot(localPlayerPos.x - p.livePos.x, localPlayerPos.z - p.livePos.z);
        p.beaconBeam.visible = d > 16;
      }
    }
    this._syncLegacyMirrors();
  }

  send(payload) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.brokerReady || !this.topic) return;
    try {
      const data = JSON.stringify({ ...payload, sid: this.sid });
      this.ws.send(buildMqttPublish(this.topic, data));
    } catch (_) {}
  }

  requestFullState() {
    this.send({ t: 'req_state' });
  }

  sendTransform(elapsed, pos, yaw, flashOn, hp, maxHp, kills, cash, downed, inVeh = false, crouch = false, name = '', vehId = -1, inBed = false) {
    if (!this.connected) return;
    const critKey = `${downed ? 1 : 0}_${inVeh ? 1 : 0}_${vehId}_${inBed ? 1 : 0}`;
    const forceNow = critKey !== this._lastCriticalKey || this.lastSend < 0;
    if (!forceNow && elapsed - this.lastSend < 0.08) return;
    this.lastSend = elapsed;
    this._lastCriticalKey = critKey;
    this.send({
      t: 'p',
      x: Number(pos.x.toFixed(2)),
      y: Number(pos.y.toFixed(2)),
      z: Number(pos.z.toFixed(2)),
      yaw: Number(yaw.toFixed(3)),
      fl: flashOn ? 1 : 0,
      hp: Math.round(hp),
      mhp: Math.round(maxHp),
      k: kills,
      c: cash,
      dn: downed ? 1 : 0,
      inVeh: inVeh ? 1 : 0,
      vid: vehId,
      inBed: inBed ? 1 : 0,
      cr: crouch ? 1 : 0,
      nm: name
    });
  }

  sendVehicle(id, x, z, ry, spd = 0, steer = 0) {
    if (!this.connected) return;
    this.send({
      t: 'veh', id,
      x: Number(x.toFixed(2)), z: Number(z.toFixed(2)), ry: Number(ry.toFixed(3)),
      spd: Number(spd.toFixed(2)), st: Number(steer.toFixed(2))
    });
  }
  sendMonstersSnapshot(list) { if (this.connected) this.send({ t: 'mons', list }); }
  sendMonsterDamage(id, dmg, head, knock, fx, fz) {
    if (this.connected) this.send({ t: 'mon_dmg', id, dmg: Math.round(dmg), head: head ? 1 : 0, knock: Number((knock || 0).toFixed(2)), fx: Number(fx.toFixed(1)), fz: Number(fz.toFixed(1)) });
  }
  sendFullState(st) { if (this.connected) this.send({ t: 'full_state', st }); }
  sendEvent(ev) { if (this.connected) this.send({ t: 'ev', ev }); }
  sendShot(wpnId) { if (this.connected) this.send({ t: 'shot', w: wpnId }); }
  sendVoiceClip(b64) { if (this.connected) this.send({ t: 'voice_clip', b64 }); }
  sendChapter(ch, charge = 0, siegeStarted = false, by = '') { if (this.connected) this.send({ t: 'chapter', ch, charge: Math.round(charge), siegeStarted, by }); }
  sendBossDamage(dmg) { if (this.connected) this.send({ t: 'boss_dmg', dmg: Math.round(dmg) }); }
  sendBossHp(hp, maxHp) { if (this.connected) this.send({ t: 'boss_hp', hp: Math.round(hp), maxHp: Math.round(maxHp) }); }
  sendSleep(ready, wakeMorning = false) { if (this.connected) this.send({ t: 'sleep', ready, wakeMorning }); }
  sendFuel(idx, by = '') { if (this.connected) this.send({ t: 'fuel', idx, by }); }
  sendGate(open) { if (this.connected) this.send({ t: 'gate', open }); }
  sendTime(hours) { if (this.connected) this.send({ t: 'time', hours: Number(hours.toFixed(2)) }); }
  sendVictory() { if (this.connected) this.send({ t: 'victory' }); }

  setCustomFriendAsset(glbScene, animations, modelLib) {
    this.customAssetData = { glbScene, animations, modelLib };
    const first = this.peers.values().next().value;
    if (first) this._attachCustomAssetToPeer(first, this.customAssetData);
  }

  attachVoice(voiceManager) {
    this.voice = voiceManager;
    if (voiceManager && voiceManager.setWssVoiceSender) {
      voiceManager.setWssVoiceSender((b64) => this.sendVoiceClip(b64));
    }
  }

  getFriendPos() {
    if (!this.connected || this.peers.size === 0) return null;
    const primary = this.primaryPeerSid ? this.peers.get(this.primaryPeerSid) : this.peers.values().next().value;
    return primary ? primary.livePos : null;
  }

  getAllFriendPositions() {
    const out = [];
    if (!this.connected) return out;
    for (const p of this.peers.values()) {
      out.push({ sid: p.sid, pos: p.livePos, name: p.stats.name, downed: p.stats.downed, sleeping: p.stats.sleeping });
    }
    return out;
  }

  getDriverForVehicle(vehId) {
    if (!this.connected) return null;
    for (const p of this.peers.values()) {
      if (p.inVeh && !p.inBed && p.vehId === vehId) return p;
    }
    return null;
  }

  isAnyPeerAlive() {
    if (!this.connected) return false;
    for (const p of this.peers.values()) {
      if (!p.stats.downed) return true;
    }
    return false;
  }

  getPeerCount() {
    return this.peers.size;
  }

  getTotalFriendKills() {
    let total = 0;
    for (const p of this.peers.values()) total += (p.stats.kills || 0);
    return total;
  }
}
