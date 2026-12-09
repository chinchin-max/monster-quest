// ============================================================
// เมนูหลัก + สมัครตัวละคร / เข้าสู่ระบบ (ฟอร์มกรอกง่าย)
// ============================================================

var mainMenuCursor = 0;
var mainMenuOptions = [];
var authScreen = 'main'; // main | login | register

function openAuthScreen() {
  mode = 'auth';
  authScreen = 'main';
  mainMenuCursor = 0;
  hideAuthPanel();
  buildMainMenu();
  if (typeof playSfx === 'function') playSfx('menu');
  renderMainMenu(true);
  if (typeof hideA11yList === 'function') hideA11yList();
  if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
  if (typeof focusGame === 'function') {
    setTimeout(function() { focusGame(); }, 50);
  }
}

function buildMainMenu() {
  var saved = (typeof getSavedUser === 'function') ? getSavedUser() : null;
  var hasToken = (typeof getToken === 'function') ? !!getToken() : false;
  mainMenuOptions = [];

  if (hasToken && saved && saved.displayName) {
    mainMenuOptions.push({
      id: 'play',
      label: 'เข้าเล่น (ชื่อ: ' + saved.displayName + ')',
      speak: 'เข้าเล่น ด้วยชื่อ ' + saved.displayName
    });
    mainMenuOptions.push({
      id: 'login',
      label: 'เปลี่ยนบัญชี',
      speak: 'เปลี่ยนบัญชี เข้าสู่ระบบด้วยอีเมลอื่น'
    });
  } else {
    mainMenuOptions.push({
      id: 'login',
      label: 'เข้าสู่ระบบ',
      speak: 'เข้าสู่ระบบ'
    });
  }

  mainMenuOptions.push({
    id: 'register',
    label: 'สมัครตัวละครใหม่',
    speak: 'สมัครตัวละครใหม่'
  });
  mainMenuOptions.push({
    id: 'settings',
    label: 'ตั้งค่าเสียง',
    speak: 'ตั้งค่าเสียง'
  });
  mainMenuOptions.push({
    id: 'exit',
    label: 'ออกจากเกม',
    speak: 'ออกจากเกม'
  });

  if (mainMenuCursor < 0 || mainMenuCursor >= mainMenuOptions.length) {
    mainMenuCursor = 0;
  }
}

function renderMainMenu(isOpen) {
  var t = '=== Monster Quest ===\n\n';
  mainMenuOptions.forEach(function(opt, i) {
    t += (i === mainMenuCursor ? '▶ ' : '  ') + opt.label + '\n';
  });
  t += '\n↑↓ เลือกเมนู · Enter ยืนยัน';

  if (typeof announce === 'function') announce(t, false);

  var cur = mainMenuOptions[mainMenuCursor];
  if (cur && typeof speakOnly === 'function') {
    var prefix = isOpen ? 'เมนูหลัก Monster Quest' : '';
    if (typeof speakMenuItem === 'function') {
      speakMenuItem(mainMenuCursor, mainMenuOptions.length, cur.speak || cur.label, prefix);
    } else {
      var line = (mainMenuCursor + 1) + ' จาก ' + mainMenuOptions.length + '. ' + (cur.speak || cur.label);
      speakOnly((prefix ? prefix + '. ' : '') + line);
    }
  }
}

function handleMainMenuConfirm() {
  var opt = mainMenuOptions[mainMenuCursor];
  if (!opt) return;

  if (opt.id === 'play') {
    tryQuickPlay();
  } else if (opt.id === 'login') {
    openLoginForm();
  } else if (opt.id === 'register') {
    openRegisterForm();
  } else if (opt.id === 'settings') {
    if (typeof openSoundSettings === 'function') {
      openSoundSettings();
    } else if (typeof announce === 'function') {
      announce('ยังไม่มีระบบตั้งค่าเสียง', false);
    }
  } else if (opt.id === 'exit') {
    if (typeof announce === 'function') announce('ขอบคุณที่เล่น Monster Quest ปิดหน้าต่างได้เลย', false);
    if (typeof speakOnly === 'function') speakOnly('ขอบคุณที่เล่น ปิดหน้าต่างได้เลย');
    try { window.close(); } catch (e) {}
  }
}

async function tryQuickPlay() {
  if (typeof announce === 'function') announce('กำลังเข้าเกม...', false);
  try {
    var user = await fetchMe();
    if (user) {
      applyUserData(user);
      var name = user.displayName || 'นักผจญภัย';
      if (typeof announce === 'function') announce('ยินดีต้อนรับกลับ ' + name, false);
      if (typeof speakOnly === 'function') speakOnly('ยินดีต้อนรับกลับ ' + name);
      setTimeout(function() {
        enterGame();
      }, 500);
    } else {
      if (typeof clearAuth === 'function') clearAuth();
      if (typeof announce === 'function') announce('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่', false);
      if (typeof speakOnly === 'function') speakOnly('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่');
      buildMainMenu();
      renderMainMenu(false);
    }
  } catch (e) {
    if (typeof clearAuth === 'function') clearAuth();
    if (typeof announce === 'function') announce('ไม่สามารถเข้าเกมได้ กรุณาเข้าสู่ระบบใหม่', false);
    openLoginForm();
  }
}

function enterGame() {
  hideAuthPanel();
  authScreen = 'main';
  mode = 'explore';
  // เคลียร์ข้อความเมนูหลักออกจากจอ
  if (typeof announce === 'function') {
    announce('เข้าเกมแล้ว พร้อมสำรวจ', false);
  }
  // เชื่อมแชทออนไลน์ด้วยชื่อจากบัญชี
  try {
    if (typeof loadOnlinePlayerIdentity === 'function') loadOnlinePlayerIdentity();
    if (typeof reconnectChatWithName === 'function') reconnectChatWithName();
    else if (typeof initOnlineChatTransport === 'function') initOnlineChatTransport();
  } catch (e) {}
  if (typeof startGame === 'function') {
    startGame();
  }
  if (typeof focusGame === 'function') {
    setTimeout(function() { focusGame(); }, 50);
    setTimeout(function() { focusGame(); }, 150);
  }
}

/** ออกจากเกมกลับเมนูหลัก */
function returnToMainMenu(msg) {
  hideAuthPanel();
  if (typeof playSfx === 'function') playSfx('menu');
  if (typeof battleState !== 'undefined') battleState = null;
  if (typeof shopGuideTarget !== 'undefined') shopGuideTarget = null;
  if (typeof menuOptions !== 'undefined') menuOptions = [];
  if (typeof hideA11yList === 'function') hideA11yList();
  if (typeof saveGame === 'function') {
    try { saveGame(); } catch (e) {}
  }
  mode = 'auth';
  authScreen = 'main';
  mainMenuCursor = 0;
  buildMainMenu();
  if (msg && typeof announce === 'function') {
    // แสดงข้อความสั้น ๆ ก่อน แล้วค่อยโชว์เมนู
    announce(msg, false);
    if (typeof speakOnly === 'function') speakOnly(msg);
    setTimeout(function() { renderMainMenu(true); }, 400);
  } else {
    renderMainMenu(true);
  }
  if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
  if (typeof focusGame === 'function') {
    setTimeout(function() { focusGame(); }, 50);
  }
}

// ========== ฟอร์ม ==========
function ensureAuthPanel() {
  if (document.getElementById('authPanel')) return;
  var panel = document.createElement('div');
  panel.id = 'authPanel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'ฟอร์มเข้าสู่ระบบหรือสมัคร');
  panel.innerHTML =
    '<div class="auth-box">' +
      '<h2 id="authTitle">เข้าสู่ระบบ</h2>' +
      '<p class="auth-hint" id="authHint">กรอกข้อมูลด้านล่าง</p>' +
      '<div id="authNameRow" class="auth-field">' +
        '<label for="authDisplayName">ชื่อตัวละคร</label>' +
        '<input id="authDisplayName" type="text" maxlength="20" placeholder="เช่น นักผจญภัย" autocomplete="nickname" />' +
      '</div>' +
      '<div class="auth-field">' +
        '<label for="authEmail">อีเมล</label>' +
        '<input id="authEmail" type="email" inputmode="email" placeholder="name@email.com" autocomplete="email" />' +
      '</div>' +
      '<div class="auth-field">' +
        '<label for="authPassword">รหัสผ่าน</label>' +
        '<input id="authPassword" type="password" maxlength="50" placeholder="อย่างน้อย 6 ตัวอักษร" autocomplete="new-password" />' +
      '</div>' +
      '<div id="authError" class="auth-error" role="alert" aria-live="assertive"></div>' +
      '<button type="button" id="authSubmitBtn" class="auth-btn primary">ยืนยัน</button>' +
      '<button type="button" id="authBackBtn" class="auth-btn">กลับเมนูหลัก</button>' +
    '</div>';
  document.body.appendChild(panel);

  document.getElementById('authSubmitBtn').addEventListener('click', function() {
    if (authScreen === 'login') doLoginFromForm();
    else doRegisterFromForm();
  });
  document.getElementById('authBackBtn').addEventListener('click', backToMainMenu);

  ['authDisplayName', 'authEmail', 'authPassword'].forEach(function(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (authScreen === 'login') doLoginFromForm();
        else doRegisterFromForm();
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        backToMainMenu();
      }
    });
  });
}

function hideAuthPanel() {
  var panel = document.getElementById('authPanel');
  if (panel) {
    panel.style.display = 'none';
    panel.setAttribute('aria-hidden', 'true');
  }
}

function openLoginForm() {
  if (typeof playSfx === 'function') playSfx('menu');
  authScreen = 'login';
  ensureAuthPanel();
  document.getElementById('authTitle').textContent = 'เข้าสู่ระบบ';
  document.getElementById('authHint').textContent = 'กรอกอีเมลและรหัสผ่าน แล้วกดยืนยัน';
  document.getElementById('authNameRow').style.display = 'none';
  document.getElementById('authSubmitBtn').textContent = 'เข้าเกม';
  document.getElementById('authError').textContent = '';
  document.getElementById('authDisplayName').value = '';
  document.getElementById('authEmail').value = '';
  document.getElementById('authPassword').value = '';
  document.getElementById('authPassword').setAttribute('autocomplete', 'current-password');

  var panel = document.getElementById('authPanel');
  panel.style.display = 'flex';
  panel.setAttribute('aria-hidden', 'false');

  setTimeout(function() {
    var el = document.getElementById('authEmail');
    if (el) el.focus();
  }, 80);

  if (typeof speakOnly === 'function') speakOnly('หน้าเข้าสู่ระบบ กรอกอีเมลและรหัสผ่าน แล้วกดปุ่มเข้าเกม');
}

function openRegisterForm() {
  if (typeof playSfx === 'function') playSfx('menu');
  authScreen = 'register';
  ensureAuthPanel();
  document.getElementById('authTitle').textContent = 'สมัครตัวละครใหม่';
  document.getElementById('authHint').textContent = 'ตั้งชื่อตัวละคร อีเมล และรหัสผ่าน';
  document.getElementById('authNameRow').style.display = 'block';
  document.getElementById('authSubmitBtn').textContent = 'สร้างตัวละคร';
  document.getElementById('authError').textContent = '';
  document.getElementById('authDisplayName').value = '';
  document.getElementById('authEmail').value = '';
  document.getElementById('authPassword').value = '';
  document.getElementById('authPassword').setAttribute('autocomplete', 'new-password');

  var panel = document.getElementById('authPanel');
  panel.style.display = 'flex';
  panel.setAttribute('aria-hidden', 'false');

  setTimeout(function() {
    var el = document.getElementById('authDisplayName');
    if (el) el.focus();
  }, 80);

  if (typeof speakOnly === 'function') speakOnly('หน้าสมัครตัวละคร ตั้งชื่อ อีเมล และรหัสผ่าน แล้วกดสร้างตัวละคร');
}

function backToMainMenu() {
  hideAuthPanel();
  authScreen = 'main';
  buildMainMenu();
  if (typeof playSfx === 'function') playSfx('menu');
  renderMainMenu(true);
  if (typeof focusGame === 'function') {
    setTimeout(function() { focusGame(); }, 50);
  }
}

function showAuthError(msg) {
  var el = document.getElementById('authError');
  if (el) el.textContent = msg || '';
  if (msg && typeof speakOnly === 'function') speakOnly(msg);
}

function getFormValues() {
  return {
    displayName: (document.getElementById('authDisplayName').value || '').trim(),
    email: (document.getElementById('authEmail').value || '').trim().toLowerCase(),
    password: document.getElementById('authPassword').value || ''
  };
}

async function doLoginFromForm() {
  var v = getFormValues();
  if (!v.email || !v.password) {
    showAuthError('กรุณากรอกอีเมลและรหัสผ่าน');
    return;
  }
  showAuthError('กำลังเข้าสู่ระบบ...');
  try {
    var data = await login(v.email, v.password);
    if (data.user) applyUserData(data.user);
    var name = (data.user && data.user.displayName) ? data.user.displayName : 'นักผจญภัย';
    showAuthError('');
    hideAuthPanel();
    if (typeof announce === 'function') announce('เข้าสู่ระบบสำเร็จ สวัสดี ' + name, false);
    if (typeof speakOnly === 'function') speakOnly('เข้าสู่ระบบสำเร็จ สวัสดี ' + name);
    setTimeout(enterGame, 400);
  } catch (err) {
    showAuthError('เข้าสู่ระบบไม่สำเร็จ: ' + (err.message || 'ลองใหม่อีกครั้ง'));
  }
}

async function doRegisterFromForm() {
  var v = getFormValues();
  if (!v.displayName) {
    showAuthError('กรุณาตั้งชื่อตัวละคร');
    var el = document.getElementById('authDisplayName');
    if (el) el.focus();
    return;
  }
  if (!v.email) {
    showAuthError('กรุณากรอกอีเมล');
    var el2 = document.getElementById('authEmail');
    if (el2) el2.focus();
    return;
  }
  if (!v.password) {
    showAuthError('กรุณากรอกรหัสผ่าน');
    var el3 = document.getElementById('authPassword');
    if (el3) el3.focus();
    return;
  }
  if (v.password.length < 6) {
    showAuthError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
    return;
  }

  showAuthError('กำลังสร้างตัวละคร...');
  try {
    var data = await register(v.email, v.password, v.displayName);
    if (data.user) applyUserData(data.user);
    var name = (data.user && data.user.displayName) ? data.user.displayName : v.displayName;
    showAuthError('');
    hideAuthPanel();
    if (typeof announce === 'function') announce('สร้างตัวละครสำเร็จ สวัสดี ' + name, false);
    if (typeof speakOnly === 'function') speakOnly('สร้างตัวละครสำเร็จ สวัสดี ' + name);
    setTimeout(enterGame, 400);
  } catch (err) {
    showAuthError('สมัครไม่สำเร็จ: ' + (err.message || 'ลองใหม่อีกครั้ง'));
  }
}

function applyUserData(user) {
  if (!user) return;
  if (typeof playerData !== 'undefined') {
    playerData.money = user.money || 1000;
    if (user.inventory) playerData.inventory = user.inventory;
    playerData.arenaWins = user.arenaWins || 0;
    playerData.posR = user.posR || 49;
    playerData.posC = user.posC || 49;
    playerData.shortMenuSpeak = !!user.shortMenuSpeak;
  }
  if (typeof petInventory !== 'undefined' && Array.isArray(user.pets) && user.pets.length > 0) {
    petInventory = user.pets;
  }
  if (typeof r !== 'undefined') r = user.posR || 49;
  if (typeof c !== 'undefined') c = user.posC || 49;
  if (typeof updateStatusBar === 'function') updateStatusBar();
  if (typeof saveGame === 'function') saveGame();
}

async function checkAuthOnStart() {
  // เปิดเมนูหลักเสมอ ให้ผู้เล่นเลือกเอง
  openAuthScreen();
  return false;
}

function handleAuthKey(e) {
  if (mode !== 'auth') return false;
  if (authScreen !== 'main') return false;

  var code = e.code;
  e.preventDefault();

  if (code === 'ArrowUp' || code === 'KeyW') {
    mainMenuCursor = (mainMenuCursor - 1 + mainMenuOptions.length) % mainMenuOptions.length;
    if (typeof playSfx === 'function') playSfx('menu');
    renderMainMenu(false);
    return true;
  }
  if (code === 'ArrowDown' || code === 'KeyS') {
    mainMenuCursor = (mainMenuCursor + 1) % mainMenuOptions.length;
    if (typeof playSfx === 'function') playSfx('menu');
    renderMainMenu(false);
    return true;
  }
  if (code === 'Enter') {
    if (typeof playSfx === 'function') playSfx('confirm');
    handleMainMenuConfirm();
    return true;
  }
  return true;
}
