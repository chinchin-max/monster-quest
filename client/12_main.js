// ============================================================
// Main - จุดเริ่มต้นเกม + เช็ค Login
// ============================================================

function setupFocusOnTap() {
  const body = document.getElementById('gameBody');
  if (!body) return;
  body.addEventListener('click', function(e) {
    if (e.target && (e.target.id === 'chatInput' || e.target.id === 'chatCloseBtn')) return;
    if (e.target && e.target.closest && e.target.closest('#chatPanel') && e.target.tagName === 'INPUT') return;
    if (typeof focusGame === 'function') focusGame();
    if (typeof startBGM === 'function') startBGM();
  });
  body.addEventListener('blur', function() {
    setTimeout(function() {
      if (typeof mode !== 'undefined' && (mode === 'settings' || mode === 'auth')) return;
      const ae = document.activeElement;
      if (ae && (ae.id === 'chatInput' || ae.id === 'chatCloseBtn' || ae.id === 'volCloseBtn' || ae.id === 'volTestBtn')) return;
      if (ae && ae.classList && (ae.classList.contains('mc-btn') || ae.classList.contains('a11y-option') || ae.classList.contains('vol-btn'))) return;
      if (ae && ae.closest && (ae.closest('#a11yListPanel') || ae.closest('#volumePanel') || ae.closest('#mobileControls'))) return;
      if (typeof focusGame === 'function') focusGame();
    }, 0);
  });
  const closeBtn = document.getElementById('chatCloseBtn');
  if (closeBtn) {
    closeBtn.addEventListener('click', function(e) {
      e.preventDefault();
      if (typeof hideChatPanel === 'function') hideChatPanel();
    });
  }
}

window.onload = async function() {
  // โหลดข้อมูลเดิม
  if (typeof loadGame === 'function') loadGame();
  try { if (typeof loadChat === 'function') loadChat(); } catch (e) {}

  try {
    if (typeof onlineChatMessages !== 'undefined' && onlineChatMessages && onlineChatMessages.length) {
      onlineReadIndex = onlineChatMessages.length - 1;
    }
  } catch (e) {}

  try { if (typeof setupJoystick === 'function') setupJoystick(); } catch (e) {}
  try { if (typeof setupActionButtons === 'function') setupActionButtons(); } catch (e) {}
  if (typeof setupSheetBack === 'function') setupSheetBack();
  if (typeof setupVolumePanel === 'function') setupVolumePanel();
  setupFocusOnTap();

  const startBtn = document.getElementById('startBtn');
  if (startBtn) {
    startBtn.addEventListener('click', function(e) {
      e.preventDefault();
      if (typeof startGame === 'function') startGame();
    });
    startBtn.addEventListener('touchend', function(e) {
      e.preventDefault();
      if (typeof startGame === 'function') startGame();
    }, { passive: false });
  }

  document.addEventListener('pointerdown', function(e) {
    if (typeof lockFocusOnInteraction === 'function') lockFocusOnInteraction(e);
  }, true);

  // ===== เช็ค Login ก่อนเริ่มเกม =====
  var loggedIn = false;
  if (typeof checkAuthOnStart === 'function') {
    try {
      loggedIn = await checkAuthOnStart();
    } catch (e) {
      console.warn('checkAuthOnStart error', e);
      loggedIn = false;
    }
  } else {
    // ถ้ายังไม่มีระบบ auth ให้เริ่มเกมได้เลย
    loggedIn = true;
  }

  if (loggedIn) {
    // มี token และข้อมูลถูกต้อง → เริ่มเกม
    if (typeof startGame === 'function') {
      startGame();
    }
    if (typeof focusGame === 'function') {
      focusGame();
      setTimeout(focusGame, 50);
      setTimeout(focusGame, 150);
      setTimeout(focusGame, 300);
    }
  }
  // ถ้ายังไม่ login → หน้า auth จะเปิดเองจาก checkAuthOnStart

  document.addEventListener('visibilitychange', function() {
    if (!document.hidden && typeof gameStarted !== 'undefined' && gameStarted && typeof focusGame === 'function') {
      focusGame();
    }
  });

  window.addEventListener('focus', function() {
    if (typeof gameStarted !== 'undefined' && gameStarted && typeof focusGame === 'function') {
      focusGame();
    }
  });
};
