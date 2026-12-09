// ============================================================
// ระบบสมัคร / เข้าสู่ระบบ
// ============================================================

const TOKEN_KEY = 'mq_token_v1';
const USER_KEY = 'mq_user_v1';

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function saveAuth(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function getSavedUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function isLoggedIn() {
  return !!getToken();
}

async function register(email, password, displayName) {
  const res = await fetch(API_BASE + '/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, displayName })
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'สมัครไม่สำเร็จ');
  }

  saveAuth(data.token, data.user);
  return data;
}

async function login(email, password) {
  const res = await fetch(API_BASE + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'เข้าสู่ระบบไม่สำเร็จ');
  }

  saveAuth(data.token, data.user);
  return data;
}

async function fetchMe() {
  const token = getToken();
  if (!token) return null;

  try {
    const res = await fetch(API_BASE + '/api/auth/me', {
      headers: {
        'Authorization': 'Bearer ' + token
      }
    });

    if (!res.ok) {
      clearAuth();
      return null;
    }

    const data = await res.json();
    return data.user;
  } catch (e) {
    console.error('fetchMe error:', e);
    return null;
  }
}

function logout() {
  clearAuth();
  // ถ้าต้องการกลับไปหน้า login สามารถเรียกฟังก์ชันแสดงหน้า login ที่นี่
}


async function saveToServer() {
  const token = getToken();
  if (!token) return false;
  if (typeof playerData === 'undefined') return false;

  try {
    const body = {
      money: playerData.money,
      inventory: playerData.inventory,
      pets: (typeof petInventory !== 'undefined') ? petInventory : [],
      arenaWins: playerData.arenaWins || 0,
      posR: (typeof r === 'number') ? r : (playerData.posR || 49),
      posC: (typeof c === 'number') ? c : (playerData.posC || 49),
      shortMenuSpeak: !!playerData.shortMenuSpeak
    };
    const res = await fetch(API_BASE + '/api/auth/save', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const data = await res.json().catch(function() { return {}; });
      console.warn('saveToServer failed', data.message);
      return false;
    }
    return true;
  } catch (e) {
    console.warn('saveToServer error', e);
    return false;
  }
}
