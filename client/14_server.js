// ============================================================
// 9. ระบบแชทสนทนาออนไลน์ผู้เล่นกับผู้เล่น (Monster Quest Online P2P/WS Chat)
// ============================================================
const ONLINE_CHAT_HISTORY_KEY = 'tri_monster_online_chat_v1';
const ONLINE_PLAYER_NAME_KEY = 'tri_monster_player_nick_v1';
const ONLINE_ROOM_KEY = 'tri_monster_chat_room_v1';

// ตั้งค่าปลายทาง WebSocket ของคุณเอง (ถ้ามีเซิร์ฟเวอร์ WS ให้ใส่ เช่น 'wss://your-server.example/chat')
// ถ้าเว้นว่าง '' ระบบจะทำงานผ่าน BroadcastChannel (ข้ามแท็บในเครื่อง) + โหมดจำลองผู้เล่นออนไลน์อัตโนมัติ
const ONLINE_CHAT_WS_URL = '';

const ONLINE_ROOMS = [
  'ห้องรวม Monster Quest',
  'เมืองหลวง',
  'ภูเขาหิน',
  'ป่าลึก',
  'มหาสมุทร'
];

let onlineChatMessages = [];
let onlineReadIndex = -1;
let onlinePlayerName = '';
let onlineCurrentRoom = 'ห้องรวม Monster Quest';
let onlineWs = null;
let onlineWsConnected = false;
let onlineBroadcast = null;
let onlineClientId = '';
let onlineReplyTarget = null;
let onlineBotTimer = null;

function getOnlineClientId() {
  if (onlineClientId) return onlineClientId;
  try {
    let cid = sessionStorage.getItem('tri_monster_client_id');
    if (!cid) {
      cid = 'p_' + Math.random().toString(36).slice(2, 9);
      sessionStorage.setItem('tri_monster_client_id', cid);
    }
    onlineClientId = cid;
  } catch (e) {
    onlineClientId = 'p_' + Date.now().toString(36);
  }
  return onlineClientId;
}

function getTimeHHMM() {
  try {
    const d = new Date();
    return d.toTimeString().slice(0, 5);
  } catch (e) {
    return '';
  }
}

function getCurrentZoneText() {
  try {
    if (typeof getZoneName === 'function' && typeof r === 'number' && typeof c === 'number') {
      return getZoneName(r, c);
    }
  } catch (e) {}
  return 'เมืองหลวง';
}

function loadOnlinePlayerIdentity() {
  try {
    const savedName = localStorage.getItem(ONLINE_PLAYER_NAME_KEY);
    onlinePlayerName = (savedName && savedName.trim()) ? savedName.trim().slice(0, 20) : 'นักผจญภัย_' + getOnlineClientId().slice(-3);
  } catch (e) {
    onlinePlayerName = 'นักผจญภัย';
  }
  try {
    const savedRoom = localStorage.getItem(ONLINE_ROOM_KEY);
    if (savedRoom && ONLINE_ROOMS.indexOf(savedRoom) !== -1) {
      onlineCurrentRoom = savedRoom;
    }
  } catch (e) {}
}

function setOnlinePlayerName(newName, silent) {
  const clean = String(newName || '').trim().slice(0, 20);
  if (!clean) return false;
  onlinePlayerName = clean;
  try {
    localStorage.setItem(ONLINE_PLAYER_NAME_KEY, onlinePlayerName);
  } catch (e) {}
  if (!silent) {
    announce('ตั้งชื่อผู้เล่นเป็น: ' + onlinePlayerName, false);
    if (typeof speakOnly === 'function') speakOnly('ชื่อผู้เล่นของคุณคือ ' + onlinePlayerName);
  }
  return true;
}

function setOnlineRoom(roomName, silent) {
  if (ONLINE_ROOMS.indexOf(roomName) === -1) return false;
  onlineCurrentRoom = roomName;
  try {
    localStorage.setItem(ONLINE_ROOM_KEY, onlineCurrentRoom);
  } catch (e) {}
  sendPresencePacket('join');
  if (!silent) {
    renderOnlineChatLog();
    announce('เข้าห้องแชท: ' + onlineCurrentRoom, false);
    if (typeof speakOnly === 'function') speakOnly('เข้าห้องแชท ' + onlineCurrentRoom);
  }
  return true;
}

function cycleOnlineRoom() {
  const idx = ONLINE_ROOMS.indexOf(onlineCurrentRoom);
  const nextRoom = ONLINE_ROOMS[(idx + 1) % ONLINE_ROOMS.length];
  setOnlineRoom(nextRoom, false);
}

function loadOnlineChat() {
  loadOnlinePlayerIdentity();
  try {
    const raw = localStorage.getItem(ONLINE_CHAT_HISTORY_KEY);
    onlineChatMessages = raw ? JSON.parse(raw) : [];
  } catch (e) {
    onlineChatMessages = [];
  }
  if (!Array.isArray(onlineChatMessages) || !onlineChatMessages.length) {
    onlineChatMessages = [
      {
        id: 'sys_init_1',
        senderId: 'system',
        senderName: 'ระบบออนไลน์',
        room: onlineCurrentRoom,
        zone: getCurrentZoneText(),
        text: 'ยินดีต้อนรับสู่แชท Monster Quest ชื่อของคุณคือ "' + onlinePlayerName + '" กด / เพื่อพิมพ์ [ และ ] เพื่ออ่าน',
        time: getTimeHHMM()
      }
    ];
    saveOnlineChat();
  }
  onlineReadIndex = onlineChatMessages.length - 1;
}

function saveOnlineChat() {
  try {
    if (onlineChatMessages.length > 150) {
      onlineChatMessages = onlineChatMessages.slice(-150);
    }
    localStorage.setItem(ONLINE_CHAT_HISTORY_KEY, JSON.stringify(onlineChatMessages));
  } catch (e) {}
}

function getRoomMessages() {
  return onlineChatMessages.filter(function(m) {
    return !m.room || m.room === onlineCurrentRoom;
  });
}

function renderOnlineChatLog() {
  const log = document.getElementById('chatLog');
  if (!log) return;
  const list = getRoomMessages();
  const statusTag = onlineWsConnected ? '[WS ออนไลน์]' : '[โหมดห้อง/ข้ามแท็บ]';
  let header = 'ห้อง: ' + onlineCurrentRoom + ' · คุณ: ' + onlinePlayerName + ' ' + statusTag + '\n';
  let body = '';
  list.forEach(function(m, idx) {
    const isSel = (idx === onlineReadIndex);
    const mark = isSel ? '▶ ' : '  ';
    const timeTxt = m.time ? ' (' + m.time + ')' : '';
    const replyTxt = m.replyTo ? ' [ตอบ ' + m.replyTo + ']' : '';
    body += mark + m.senderName + timeTxt + replyTxt + ': ' + m.text + '\n';
  });
  log.textContent = header + (body || '(ยังไม่มีข้อความในห้องนี้)');
  log.scrollTop = log.scrollHeight;
}

function showOnlineChatPanel() {
  const panel = document.getElementById('chatPanel');
  if (panel) panel.style.display = 'block';
  renderOnlineChatLog();
}

function hideOnlineChatPanel() {
  const panel = document.getElementById('chatPanel');
  if (panel) panel.style.display = 'none';
  if (typeof focusGame === 'function') focusGame();
}

function appendIncomingOnlineMessage(packet, speakIncoming) {
  if (!packet || !packet.text) return;
  const msgObj = {
    id: packet.id || ('msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
    senderId: packet.senderId || 'remote',
    senderName: String(packet.senderName || 'ผู้เล่นอื่น').slice(0, 24),
    room: packet.room || onlineCurrentRoom,
    zone: packet.zone || '',
    replyTo: packet.replyTo || null,
    text: String(packet.text).slice(0, 160),
    time: packet.time || getTimeHHMM()
  };

  // กันข้อความซ้ำจาก id เดียวกัน
  const exists = onlineChatMessages.some(function(item) { return item.id === msgObj.id; });
  if (exists) return;

  onlineChatMessages.push(msgObj);
  saveOnlineChat();

  const roomList = getRoomMessages();
  onlineReadIndex = Math.max(0, roomList.length - 1);
  renderOnlineChatLog();

  if (msgObj.senderId !== getOnlineClientId()) {
    if (typeof playSfx === 'function') playSfx('chat');
    if (speakIncoming !== false && msgObj.room === onlineCurrentRoom && typeof speakOnly === 'function') {
      speakOnly(msgObj.senderName + ' พูดว่า: ' + msgObj.text);
    }
  }
}

function sendPresencePacket(kind) {
  const payload = {
    type: 'presence',
    kind: kind || 'ping',
    id: 'pres_' + getOnlineClientId() + '_' + Date.now(),
    senderId: getOnlineClientId(),
    senderName: onlinePlayerName,
    room: onlineCurrentRoom,
    zone: getCurrentZoneText(),
    time: getTimeHHMM()
  };
  dispatchTransport(payload);
}

function dispatchTransport(payload) {
  const raw = JSON.stringify(payload);
  if (onlineBroadcast) {
    try {
      onlineBroadcast.postMessage(payload);
    } catch (e) {}
  }
  if (onlineWs && onlineWsConnected && onlineWs.readyState === 1) {
    try {
      onlineWs.send(raw);
    } catch (e) {}
  }
}

function initOnlineChatTransport() {
  if (typeof BroadcastChannel !== 'undefined' && !onlineBroadcast) {
    try {
      onlineBroadcast = new BroadcastChannel('tri_monster_online_chat_channel');
      onlineBroadcast.onmessage = function(ev) {
        const data = ev && ev.data;
        if (!data || data.senderId === getOnlineClientId()) return;
        if (data.type === 'chat') {
          appendIncomingOnlineMessage(data, true);
        }
      };
    } catch (e) {}
  }

  if (ONLINE_CHAT_WS_URL && typeof WebSocket !== 'undefined') {
    try {
      onlineWs = new WebSocket(ONLINE_CHAT_WS_URL);
      onlineWs.onopen = function() {
        onlineWsConnected = true;
        renderOnlineChatLog();
        sendPresencePacket('join');
      };
      onlineWs.onmessage = function(ev) {
        try {
          const data = JSON.parse(ev.data);
          if (!data || data.senderId === getOnlineClientId()) return;
          if (data.type === 'chat') {
            appendIncomingOnlineMessage(data, true);
          }
        } catch (e) {}
      };
      onlineWs.onclose = function() {
        onlineWsConnected = false;
        renderOnlineChatLog();
      };
      onlineWs.onerror = function() {
        onlineWsConnected = false;
        renderOnlineChatLog();
      };
    } catch (e) {
      onlineWsConnected = false;
    }
  }
}

function startOnlineChatType(prefillText) {
  const inp = document.getElementById('chatInput');
  if (!inp) return;
  showOnlineChatPanel();

  if (typeof prefillText === 'string') {
    inp.value = prefillText;
  }

  const roomList = getRoomMessages();
  if (onlineReadIndex >= 0 && roomList[onlineReadIndex]) {
    const targetMsg = roomList[onlineReadIndex];
    onlineReplyTarget = targetMsg.senderName + ': ' + targetMsg.text.slice(0, 28);
    inp.placeholder = 'ตอบ ' + targetMsg.senderName + ' ใน ' + onlineCurrentRoom + '...';
    announce('กำลังตอบ ' + targetMsg.senderName + ' ในห้อง ' + onlineCurrentRoom + ' กด Enter ส่ง, Esc ยกเลิก', false);
    if (typeof speakOnly === 'function') {
      speakOnly('พิมพ์ข้อความตอบ ' + targetMsg.senderName);
    }
  } else {
    onlineReplyTarget = null;
    inp.placeholder = 'พิมพ์ข้อความในห้อง ' + onlineCurrentRoom + ' แล้วกด Enter...';
    announce('พิมพ์ข้อความในห้อง ' + onlineCurrentRoom + ' กด Enter ส่ง, Esc ยกเลิก', false);
    if (typeof speakOnly === 'function') {
      speakOnly('พิมพ์ข้อความในห้อง ' + onlineCurrentRoom);
    }
  }

  setTimeout(function() {
    try { inp.focus(); } catch (e) {}
  }, 40);
}

function handleChatSlashCommand(cmdLine) {
  if (cmdLine.startsWith('/name ')) {
    const nm = cmdLine.slice(6).trim();
    if (setOnlinePlayerName(nm, false)) {
      sendPresencePacket('rename');
    }
    return true;
  }
  if (cmdLine.startsWith('/room ')) {
    const rm = cmdLine.slice(6).trim();
    const matched = ONLINE_ROOMS.find(function(rName) {
      return rName === rm || rName.includes(rm);
    });
    if (matched) {
      setOnlineRoom(matched, false);
    } else {
      announce('ไม่พบห้องนี้ ห้องที่มี: ' + ONLINE_ROOMS.join(', '), false);
      if (typeof speakOnly === 'function') speakOnly('ห้องที่มีคือ ' + ONLINE_ROOMS.join(', '));
    }
    return true;
  }
  if (cmdLine === '/rooms') {
    cycleOnlineRoom();
    return true;
  }
  if (cmdLine === '/clear') {
    clearOnlineChatHistory();
    return true;
  }
  return false;
}

function schedulePeerEchoIfSolo(msgText) {
  // ตอบกลับอัตโนมัติเฉพาะเมื่อยังไม่ได้เชื่อมต่อ WebSocket ภายนอก เพื่อให้เทสการสนทนาได้ทันที
  if (onlineWsConnected) return;
  if (onlineBotTimer) clearTimeout(onlineBotTimer);

  const zone = getCurrentZoneText();
  const peers = [
    { name: 'เมฆา_ออนไลน์', line: 'เห็นด้วยเลย! แถว ' + zone + ' นี่บรรยากาศดีมาก' },
    { name: 'สายลม_MQ', line: 'ใครกำลังหาตี้หรือปั้นมอนอยู่ ทักมาได้เลยนะ' },
    { name: 'ตะวัน_นักรบ', line: 'ถ้าพร้อมลุยประลองหรือจับมอน ลองเช็คของในกระเป๋าให้ครบก่อน' }
  ];
  const picked = peers[Math.floor(Math.random() * peers.length)];
  const lower = String(msgText || '').toLowerCase();
  let replyText = picked.line;

  if (lower.includes('สวัสดี') || lower.includes('หวัดดี') || lower.includes('ทัก')) {
    replyText = 'สวัสดี ' + onlinePlayerName + '! ยินดีที่ได้เจอกันใน ' + onlineCurrentRoom;
  } else if (lower.includes('ช่วย') || lower.includes('ถาม') || lower.includes('แนะนำ')) {
    replyText = 'กด C เพื่อหามอนป่า กด I เปิดกระเป๋า และกด [ กับ ] เพื่อไล่อ่านแชทย้อนหลังได้เลย';
  }

  onlineBotTimer = setTimeout(function() {
    appendIncomingOnlineMessage({
      id: 'peer_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      senderId: 'peer_sim_' + picked.name,
      senderName: picked.name,
      room: onlineCurrentRoom,
      zone: zone,
      text: replyText,
      time: getTimeHHMM()
    }, true);
  }, 900);
}

function sendOnlineChat(customText) {
  const inp = document.getElementById('chatInput');
  const raw = (typeof customText === 'string') ? customText : (inp ? inp.value : '');
  const text = String(raw || '').trim();

  if (!text) {
    hideOnlineChatPanel();
    return;
  }

  if (inp) inp.value = '';

  if (handleChatSlashCommand(text)) {
    hideOnlineChatPanel();
    return;
  }

  const packet = {
    type: 'chat',
    id: 'msg_' + getOnlineClientId() + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    senderId: getOnlineClientId(),
    senderName: onlinePlayerName,
    room: onlineCurrentRoom,
    zone: getCurrentZoneText(),
    replyTo: onlineReplyTarget || null,
    text: text.slice(0, 160),
    time: getTimeHHMM()
  };

  onlineReplyTarget = null;
  appendIncomingOnlineMessage(packet, false);
  dispatchTransport(packet);
  if (typeof playSfx === 'function') playSfx('chat');
  announce('ส่งในห้อง ' + onlineCurrentRoom + ': ' + text, false);
  if (typeof speakOnly === 'function') speakOnly('ส่งข้อความแล้ว: ' + text);
  hideOnlineChatPanel();
  schedulePeerEchoIfSolo(text);
}

function readOnlineChatAt(index, label) {
  const list = getRoomMessages();
  if (!list.length) {
    announce('ยังไม่มีข้อความในห้อง ' + onlineCurrentRoom, false);
    if (typeof speakOnly === 'function') speakOnly('ยังไม่มีข้อความในห้องนี้');
    return;
  }
  onlineReadIndex = Math.max(0, Math.min(list.length - 1, index));
  showOnlineChatPanel();
  const m = list[onlineReadIndex];
  const replyTxt = m.replyTo ? ' ตอบ ' + m.replyTo : '';
  announce(
    (label || 'อ่านข้อความ') + ' (' + (onlineReadIndex + 1) + '/' + list.length + ')' +
    replyTxt + '\n' + m.senderName + ': ' + m.text,
    false
  );
  if (typeof speakOnly === 'function') {
    speakOnly(m.senderName + ' พูดว่า: ' + m.text);
  }
}

function chatReadPrev() {
  const list = getRoomMessages();
  if (!list.length) return;
  const nextIdx = (onlineReadIndex < 0) ? (list.length - 1) : Math.max(0, onlineReadIndex - 1);
  readOnlineChatAt(nextIdx, 'ข้อความก่อนหน้า');
}

function chatReadNext() {
  const list = getRoomMessages();
  if (!list.length) return;
  const nextIdx = (onlineReadIndex < 0) ? 0 : Math.min(list.length - 1, onlineReadIndex + 1);
  readOnlineChatAt(nextIdx, 'ข้อความถัดไป');
}

function cancelOnlineChat() {
  const inp = document.getElementById('chatInput');
  onlineReplyTarget = null;
  if (inp) inp.value = '';
  hideOnlineChatPanel();
  announce('ยกเลิกการพิมพ์แชท', false);
  if (typeof speakOnly === 'function') speakOnly('ยกเลิกการพิมพ์แชท');
}

function clearOnlineChatHistory() {
  onlineChatMessages = onlineChatMessages.filter(function(m) {
    return m.room !== onlineCurrentRoom;
  });
  onlineChatMessages.push({
    id: 'sys_clr_' + Date.now(),
    senderId: 'system',
    senderName: 'ระบบออนไลน์',
    room: onlineCurrentRoom,
    zone: getCurrentZoneText(),
    text: 'ล้างข้อความในห้อง ' + onlineCurrentRoom + ' แล้ว',
    time: getTimeHHMM()
  });
  saveOnlineChat();
  onlineReadIndex = 0;
  renderOnlineChatLog();
  announce('ล้างข้อความในห้อง ' + onlineCurrentRoom + ' แล้ว', false);
  if (typeof speakOnly === 'function') speakOnly('ล้างข้อความในห้องนี้แล้ว');
}

// ผูกกับชื่อฟังก์ชันเดิมเพื่อให้ 10_keyboard / 12_main เรียกใช้ได้ทันที
function loadChat() {
  loadOnlineChat();
  initOnlineChatTransport();
}
function renderChatLog() { renderOnlineChatLog(); }
function showChatPanel() { showOnlineChatPanel(); }
function hideChatPanel() { hideOnlineChatPanel(); }
function startChatType(prefillText) { startOnlineChatType(prefillText); }
function sendChat(customText) { sendOnlineChat(customText); }
function cancelChat() { cancelOnlineChat(); }
function clearChatHistory() { clearOnlineChatHistory(); }