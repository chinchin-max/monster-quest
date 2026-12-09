// ============================================================
// 16. แลกเปลี่ยน / ท้าประลอง กับผู้เล่นใกล้เคียง (พื้นฐาน)
// ============================================================

var pendingTrade = null;
var pendingPvp = null;

function bindTradePvpEvents() {
  if (typeof onlineSocket === 'undefined' || !onlineSocket) return;
  if (onlineSocket._tradeBound) return;
  onlineSocket._tradeBound = true;

  onlineSocket.on('trade_request', function(data) {
    pendingTrade = data;
    var msg = (data.fromName || 'ผู้เล่น') + ' ขอแลกเปลี่ยนมอนกับคุณ กด Y รับ หรือ N ปฏิเสธ';
    if (typeof announce === 'function') announce(msg, false);
    if (typeof speakOnly === 'function') speakOnly(msg);
    if (typeof playSfx === 'function') playSfx('chat');
  });

  onlineSocket.on('trade_response', function(data) {
    var msg = data.accepted ? 'อีกฝ่ายยอมรับการแลกเปลี่ยน (ระบบแลกของจริงจะต่อในเฟสถัดไป)' : 'อีกฝ่ายปฏิเสธการแลกเปลี่ยน';
    if (typeof announce === 'function') announce(msg, false);
    if (typeof speakOnly === 'function') speakOnly(msg);
    pendingTrade = null;
  });

  onlineSocket.on('pvp_challenge', function(data) {
    pendingPvp = data;
    var msg = (data.fromName || 'ผู้เล่น') + ' ท้าประลองคุณ กด Y รับ หรือ N ปฏิเสธ';
    if (typeof announce === 'function') announce(msg, false);
    if (typeof speakOnly === 'function') speakOnly(msg);
    if (typeof playSfx === 'function') playSfx('encounter');
  });

  onlineSocket.on('pvp_response', function(data) {
    var msg = data.accepted ? 'อีกฝ่ายรับท้าประลอง (ระบบต่อสู้ PvP เต็มรูปแบบจะต่อในเฟสถัดไป)' : 'อีกฝ่ายปฏิเสธการประลอง';
    if (typeof announce === 'function') announce(msg, false);
    if (typeof speakOnly === 'function') speakOnly(msg);
    pendingPvp = null;
  });
}

function challengeNearestPlayer(kind) {
  // kind: 'trade' | 'pvp'
  if (typeof getNearbyPlayers !== 'function') {
    if (typeof announce === 'function') announce('ระบบผู้เล่นใกล้เคียงยังไม่พร้อม', false);
    return;
  }
  if (typeof onlineSocket === 'undefined' || !onlineSocket || !onlineWsConnected) {
    if (typeof announce === 'function') announce('ยังไม่ได้เชื่อมต่อออนไลน์', false);
    return;
  }
  var near = getNearbyPlayers(8);
  if (!near.length) {
    if (typeof announce === 'function') announce('ไม่มีผู้เล่นใกล้พอที่จะ' + (kind === 'trade' ? 'แลกเปลี่ยน' : 'ท้าประลอง'), false);
    return;
  }
  var target = near[0];
  if (kind === 'trade') {
    onlineSocket.emit('trade_request', { toId: target.id, petOffer: null });
    if (typeof announce === 'function') announce('ส่งคำขอแลกเปลี่ยนถึง ' + target.name, false);
    if (typeof speakOnly === 'function') speakOnly('ส่งคำขอแลกเปลี่ยนถึง ' + target.name);
  } else {
    var pet = (typeof petInventory !== 'undefined' && petInventory[0]) ? petInventory[0] : null;
    onlineSocket.emit('pvp_challenge', {
      toId: target.id,
      petSummary: pet ? (pet.name + ' Lv.' + pet.level) : null
    });
    if (typeof announce === 'function') announce('ท้าประลอง ' + target.name, false);
    if (typeof speakOnly === 'function') speakOnly('ท้าประลอง ' + target.name);
  }
}

function respondPendingRequest(accept) {
  if (typeof onlineSocket === 'undefined' || !onlineSocket) return;
  if (pendingTrade) {
    onlineSocket.emit('trade_response', { toId: pendingTrade.fromId, accepted: !!accept });
    pendingTrade = null;
    if (typeof announce === 'function') announce(accept ? 'ยอมรับการแลกเปลี่ยน' : 'ปฏิเสธการแลกเปลี่ยน', false);
    return;
  }
  if (pendingPvp) {
    onlineSocket.emit('pvp_response', { toId: pendingPvp.fromId, accepted: !!accept });
    pendingPvp = null;
    if (typeof announce === 'function') announce(accept ? 'รับท้าประลอง' : 'ปฏิเสธการประลอง', false);
    return;
  }
}

// ผูกหลัง connect
(function waitBind() {
  if (typeof onlineSocket !== 'undefined' && onlineSocket) {
    bindTradePvpEvents();
  } else {
    setTimeout(waitBind, 1000);
  }
})();
