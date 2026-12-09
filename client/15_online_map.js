// ============================================================
// 15. เห็นผู้เล่นอื่นบนแผนที่ (ตำแหน่ง / ทิศทาง)
// ============================================================

var nearbyPlayersCache = []; // { id, displayName, posR, posC }
var lastNearbyAnnounce = 0;
var lastMoveEmit = 0;

function updateNearbyPlayersFromList(list) {
  nearbyPlayersCache = Array.isArray(list) ? list.slice() : [];
}

function handleRemotePlayerMoved(data) {
  if (!data || !data.id) return;
  var found = false;
  for (var i = 0; i < nearbyPlayersCache.length; i++) {
    if (nearbyPlayersCache[i].id === data.id) {
      nearbyPlayersCache[i].posR = data.posR;
      nearbyPlayersCache[i].posC = data.posC;
      if (data.displayName) nearbyPlayersCache[i].displayName = data.displayName;
      found = true;
      break;
    }
  }
  if (!found) {
    nearbyPlayersCache.push({
      id: data.id,
      displayName: data.displayName || 'ผู้เล่น',
      posR: data.posR,
      posC: data.posC
    });
  }
  // ถ้าอยู่ใกล้มาก อาจประกาศ
  maybeAnnounceNearby(false);
}

function directionToPlayer(fromR, fromC, toR, toC) {
  var dr = toR - fromR;
  var dc = toC - fromC;
  if (dr === 0 && dc === 0) return 'ตรงนี้';
  var parts = [];
  if (dr < 0) parts.push('เหนือ');
  if (dr > 0) parts.push('ใต้');
  if (dc < 0) parts.push('ตะวันตก');
  if (dc > 0) parts.push('ตะวันออก');
  return parts.join('');
}

function getNearbyPlayers(maxDist) {
  maxDist = maxDist || 8;
  if (typeof r !== 'number' || typeof c !== 'number') return [];
  var myId = null;
  try {
    if (typeof onlineSocket !== 'undefined' && onlineSocket && onlineSocket.id) myId = onlineSocket.id;
  } catch (e) {}

  var result = [];
  nearbyPlayersCache.forEach(function(p) {
    if (myId && p.id === myId) return;
    var dist = Math.abs((p.posR || 0) - r) + Math.abs((p.posC || 0) - c);
    if (dist <= maxDist) {
      result.push({
        id: p.id,
        name: p.displayName || 'ผู้เล่น',
        dist: dist,
        dir: directionToPlayer(r, c, p.posR, p.posC),
        posR: p.posR,
        posC: p.posC
      });
    }
  });
  result.sort(function(a, b) { return a.dist - b.dist; });
  return result;
}

function maybeAnnounceNearby(force) {
  if (typeof mode !== 'undefined' && mode !== 'explore') return;
  var now = Date.now();
  if (!force && now - lastNearbyAnnounce < 4000) return;

  var near = getNearbyPlayers(6);
  if (!near.length) return;

  lastNearbyAnnounce = now;
  var parts = near.slice(0, 3).map(function(p) {
    if (p.dist === 0) return p.name + ' อยู่จุดเดียวกับคุณ';
    return p.name + ' อยู่ทาง' + p.dir + ' ห่าง ' + p.dist + ' ก้าว';
  });
  var msg = 'ผู้เล่นใกล้เคียง: ' + parts.join(', ');
  if (typeof announce === 'function') {
    // ไม่ทับข้อความหลักทุกก้าว — ใช้ speak เบา ๆ
    if (force) announce(msg, false);
  }
  if (typeof speakOnly === 'function') speakOnly(msg);
}

function emitMyPosition() {
  var now = Date.now();
  if (now - lastMoveEmit < 400) return; // throttle
  lastMoveEmit = now;

  if (typeof onlineSocket === 'undefined' || !onlineSocket || !onlineWsConnected) return;
  if (typeof r !== 'number' || typeof c !== 'number') return;

  try {
    onlineSocket.emit('move', { posR: r, posC: c });
    // อัปเดต join เป็นระยะเพื่อให้ room ตรงโซน (optional)
  } catch (e) {}
}

function checkPlayersHere() {
  var near = getNearbyPlayers(12);
  if (!near.length) {
    if (typeof announce === 'function') announce('ไม่มีผู้เล่นอื่นในระยะใกล้', false);
    if (typeof speakOnly === 'function') speakOnly('ไม่มีผู้เล่นอื่นในระยะใกล้');
    return;
  }
  var lines = near.map(function(p, i) {
    return (i + 1) + '. ' + p.name + ' — ทาง' + p.dir + ' ห่าง ' + p.dist + ' ก้าว';
  });
  var text = 'ผู้เล่นใกล้เคียง (' + near.length + ' คน)\n' + lines.join('\n');
  if (typeof announce === 'function') announce(text, false);
  if (typeof speakOnly === 'function') {
    speakOnly('พบผู้เล่น ' + near.length + ' คน. ' + near.map(function(p) {
      return p.name + ' ทาง' + p.dir + ' ห่าง ' + p.dist + ' ก้าว';
    }).join('. '));
  }
}

// ผูกกับ socket events (เรียกหลัง init transport)
function bindOnlineMapEvents() {
  if (typeof onlineSocket === 'undefined' || !onlineSocket) return;
  if (onlineSocket._mapBound) return;
  onlineSocket._mapBound = true;

  onlineSocket.on('players_update', function(list) {
    updateNearbyPlayersFromList(list);
    if (typeof onlinePlayersList !== 'undefined') onlinePlayersList = list;
  });

  onlineSocket.on('player_moved', function(data) {
    handleRemotePlayerMoved(data);
  });
}

// เรียกจาก move() หลังเดินสำเร็จ
function onPlayerWalkedOnline() {
  emitMyPosition();
  maybeAnnounceNearby(false);
}
