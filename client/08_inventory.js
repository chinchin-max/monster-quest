// ============================================================
// 8. คลัง / กระเป๋า
// รายการใครรายการมัน กดลูกศรเลือกใช้ได้
// ============================================================

const BAG_ITEM_DEFS = [
  { key: 'pokeball',      name: 'Pokeball ธรรมดา', type: 'ball' },
  { key: 'greatball',     name: 'Great Ball',      type: 'ball' },
  { key: 'ultraball',     name: 'Ultra Ball',      type: 'ball' },
  { key: 'food_fire',     name: 'อาหารธาตุไฟ',    type: 'food', element: 'ไฟ' },
  { key: 'food_water',    name: 'อาหารธาตุน้ำ',   type: 'food', element: 'น้ำ' },
  { key: 'food_grass',    name: 'อาหารธาตุพืช',   type: 'food', element: 'พืช' },
  { key: 'food_electric', name: 'อาหารธาตุไฟฟ้า', type: 'food', element: 'ไฟฟ้า' },
  { key: 'food_rock',     name: 'อาหารธาตุหิน',   type: 'food', element: 'หิน' },
  { key: 'evo_stone',     name: 'หินวิวัฒนาการ',  type: 'evo' }
];

function showInventory() {
  mode = 'inventory';
  selectedPetIndex = -1;
  menuCursor = 0;
  buildInventoryOptions();
  // อย่าให้ cursor ตกบน separator
  if (menuOptions[menuCursor] && menuOptions[menuCursor].kind === 'separator') {
    for (let i = 0; i < menuOptions.length; i++) {
      if (menuOptions[i].kind !== 'separator') { menuCursor = i; break; }
    }
  }
  playSfx('menu');
  renderInventoryMenu(true); // true = เปิดใหม่ ให้อ่านหัวข้อกระเป๋าก่อน
  // มือถือ/TalkBack: เข้าลิสต์ทันที ปัดอ่านได้ ไม่ต้องใช้ปุ่มเดิน
  if (typeof enterListNavigation === 'function') {
    enterListNavigation('กระเป๋า');
  } else {
    if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
    if (typeof syncA11yList === 'function') {
      setTimeout(function() { syncA11yList('กระเป๋า', true); }, 50);
    }
  }
}

function buildInventoryOptions() {
  const inv = playerData.inventory || {};
  menuOptions = [];

  // === ไอเทมทีละรายการ ===
  BAG_ITEM_DEFS.forEach(function(def) {
    const count = inv[def.key] || 0;
    menuOptions.push({
      kind: 'item',
      key: def.key,
      type: def.type,
      element: def.element || null,
      name: def.name,
      count: count,
      nameLine: def.name + ' × ' + count,
      label: def.name + ' มี ' + count,
      speak: def.name + '. มี ' + count
    });
  });

  // === สัตว์เลี้ยง ===
  if (petInventory.length > 0) {
    menuOptions.push({
      kind: 'separator',
      nameLine: '--- สัตว์เลี้ยง (' + petInventory.length + ' ตัว) ---',
      label: 'สัตว์เลี้ยง',
      speak: 'สัตว์เลี้ยง'
    });

    // นับชื่อซ้ำเพื่อติดหมายเลข
    var nameCount = {};
    petInventory.forEach(function(p) {
      nameCount[p.name] = (nameCount[p.name] || 0) + 1;
    });
    var nameSeen = {};
    petInventory.forEach(function(p, i) {
      nameSeen[p.name] = (nameSeen[p.name] || 0) + 1;
      var dispName = p.nick ? (p.nick + ' (' + p.name + ')') : p.name;
      if (!p.nick && nameCount[p.name] > 1) {
        dispName = p.name + ' ตัวที่ ' + nameSeen[p.name];
      }
      var maxHp = p.maxHp || p.hp;
      var hpStatus = '';
      var hpSpeak = '';
      if (p.hp <= 0) { hpStatus = ' [หมดแรง]'; hpSpeak = ' หมดแรง ต้องให้อาหาร'; }
      else if (maxHp > 0 && p.hp / maxHp <= 0.25) { hpStatus = ' [เลือดน้อย]'; hpSpeak = ' เลือดน้อยมาก'; }
      else if (maxHp > 0 && p.hp / maxHp <= 0.5) { hpStatus = ' [เลือดต่ำ]'; hpSpeak = ' เลือดต่ำ'; }
      const line = dispName + (p.evolved ? '★' : '') + ' Lv.' + p.level + ' ' + p.element +
                   ' ATK' + p.atk + ' HP' + p.hp + '/' + maxHp + hpStatus;
      menuOptions.push({
        kind: 'pet',
        id: i,
        name: p.name,
        nameLine: line,
        label: line,
        speak: dispName + '. เลเวล ' + p.level + '. ธาตุ' + p.element + '. เลือด ' + p.hp + ' จาก ' + maxHp + hpSpeak
      });
    });
  }
}

// นับเฉพาะรายการที่เลือกได้ (ไม่นับ separator) สำหรับพูดตำแหน่ง
function inventorySelectableCount() {
  var n = 0;
  for (var i = 0; i < menuOptions.length; i++) {
    if (menuOptions[i].kind !== 'separator') n++;
  }
  return n;
}

function inventorySelectableIndex(cursor) {
  var n = 0;
  for (var i = 0; i <= cursor && i < menuOptions.length; i++) {
    if (menuOptions[i].kind !== 'separator') n++;
  }
  return n;
}

function renderInventoryMenu(isOpen) {
  var t = '=== กระเป๋า ===\n';
  t += 'เงิน: ' + playerData.money.toLocaleString() + ' G\n\n';

  menuOptions.forEach(function(opt, i) {
    if (opt.kind === 'separator') {
      t += opt.nameLine + '\n';
      return;
    }
    var mark = (i === menuCursor) ? '▶ ' : '  ';
    t += mark + opt.nameLine + '\n';
  });

  t += '\n↑↓ เลื่อนรายการ · Enter ใช้ · Esc กลับ';

  // แสดงทั้งลิสต์บนจอ แต่ให้อ่านจออ่านทีละรายการเท่านั้น
  announce(t, false);

  var opt = menuOptions[menuCursor];
  if (!opt) return;

  var pos = inventorySelectableIndex(menuCursor);
  var total = inventorySelectableCount();
  // พูดสั้น: ตำแหน่ง + ชื่อรายการ เท่านั้น
  var spoken;
  if (opt.kind === 'separator') {
    spoken = (opt.speak || 'หมวดถัดไป');
  } else {
    spoken = pos + ' จาก ' + total + '. ' + (opt.speak || opt.label);
  }

  if (opt.kind === 'separator') {
    speakOnly(spoken);
  } else if (typeof speakMenuItem === 'function') {
    var prefix = isOpen ? ('กระเป๋า. เงิน ' + playerData.money.toLocaleString() + ' จี') : '';
    speakMenuItem(pos - 1, total, (opt.speak || opt.label), prefix);
  } else if (isOpen) {
    speakOnly('กระเป๋า. เงิน ' + playerData.money.toLocaleString() + ' จี. ' + spoken);
  } else {
    speakOnly(spoken);
  }
  if (typeof syncA11yList === 'function') syncA11yList('กระเป๋า', !!isOpen);
}

function openInvActionMenu() {
  if (!menuOptions.length) return;
  const opt = menuOptions[menuCursor];
  if (!opt || opt.kind === 'separator') {
    // ถ้าอยู่บน separator ให้เลื่อนไปรายการถัดไปแล้วหยุด
    menuMove(1);
    return;
  }

  // ---- เลือกไอเทม ----
  if (opt.kind === 'item') {
    handleUseItem(opt);
    return;
  }

  // ---- เลือกสัตว์ ----
  if (opt.kind === 'pet') {
    selectedPetIndex = opt.id;
    mode = 'inventory_action';
    const p = petInventory[selectedPetIndex];
    const inv = playerData.inventory || {};
    const foodMap = { 'ไฟ': 'food_fire', 'น้ำ': 'food_water', 'พืช': 'food_grass', 'ไฟฟ้า': 'food_electric', 'หิน': 'food_rock' };
    const foodKey = foodMap[p.element];
    const foodCount = foodKey ? (inv[foodKey] || 0) : 0;
    const evoCount = inv.evo_stone || 0;

    menuCursor = 0;
    menuOptions = [
      { id: 'feed',   label: 'ให้อาหารธาตุ' + p.element + ' มี ' + foodCount + ' ชิ้น', speak: 'ให้อาหารธาตุ' + p.element + ' มี ' + foodCount + ' ชิ้น' },
      { id: 'evolve', label: 'วิวัฒนาการ หิน ' + evoCount + ' ต้องการเลเวล 12 ขึ้นไป', speak: 'วิวัฒนาการ หินเหลือ ' + evoCount + ' ต้องการเลเวล 12 ขึ้นไป' },
      { id: 'nick',   label: 'ตั้งชื่อเล่น' + (p.nick ? ' (ตอนนี้: ' + p.nick + ')' : ''), speak: p.nick ? 'ตั้งชื่อเล่น ตอนนี้ ' + p.nick : 'ตั้งชื่อเล่น' },
      { id: 'sell',   label: 'ขาย ' + p.name + ' ได้ ' + p.sellPrice + ' G', speak: 'ขาย ' + p.name + ' ได้ ' + p.sellPrice + ' เหรียญ' },
      { id: 'back',   label: 'กลับ', speak: 'ปิดกระเป๋า' }
    ];
    menuTitle = p.name + ' Lv.' + p.level + ' (' + p.element + ')';
    renderInvActionMenu(true);
  }
}

function handleUseItem(opt) {
  const inv = playerData.inventory || {};
  const count = inv[opt.key] || 0;

  if (count <= 0) {
    playSfx('error');
    announce(opt.name + ' ไม่มีเหลือ\n\nEsc กลับ');
    return;
  }

  if (opt.type === 'ball') {
    playSfx('menu');
    announce(opt.name + ' มี ' + count + ' ชิ้น\nใช้ได้เฉพาะตอนต่อสู้กับมอนป่า\n\nEsc กลับ');
    return;
  }

  if (opt.type === 'food') {
    const matching = [];
    petInventory.forEach(function(p, i) {
      if (p.element === opt.element) matching.push({ index: i, pet: p });
    });
    if (matching.length === 0) {
      playSfx('error');
      announce('ไม่มีสัตว์ธาตุ' + opt.element + '\n\nEsc กลับ');
      return;
    }
    mode = 'inventory_feed_select';
    menuCursor = 0;
    menuTitle = 'ให้อาหาร ' + opt.name + ' เหลือ ' + count;
    menuOptions = matching.map(function(m) {
      const p = m.pet;
      return {
        id: m.index,
        nameLine: p.name + ' Lv.' + p.level + ' HP' + p.hp + '/' + (p.maxHp || p.hp),
        label: p.name + ' Lv.' + p.level,
        speak: p.name + ' เลเวล ' + p.level + ' เลือด ' + p.hp + ' จาก ' + (p.maxHp || p.hp)
      };
    });
    renderFeedSelectMenu(true);
    return;
  }

  if (opt.type === 'evo') {
    const evoPets = [];
    petInventory.forEach(function(p, i) {
      if (!p.evolved && EVOLUTION_MAP[p.name] && p.level >= 12) {
        evoPets.push({ index: i, pet: p });
      }
    });
    if (evoPets.length === 0) {
      playSfx('error');
      announce('ไม่มีสัตว์ที่วิวัฒนาการได้\nต้องเลเวล 12 ขึ้นไป และยังไม่เคยวิวัฒนาการ\n\nEsc กลับ');
      return;
    }
    mode = 'inventory_evo_select';
    menuCursor = 0;
    menuTitle = 'ใช้หินวิวัฒนาการ เหลือ ' + count;
    menuOptions = evoPets.map(function(m) {
      const p = m.pet;
      return {
        id: m.index,
        nameLine: p.name + ' → ' + EVOLUTION_MAP[p.name] + ' (Lv.' + p.level + ')',
        label: p.name + ' → ' + EVOLUTION_MAP[p.name],
        speak: p.name + ' วิวัฒนาการเป็น ' + EVOLUTION_MAP[p.name] + ' เลเวล ' + p.level
      };
    });
    renderEvoSelectMenu(true);
    return;
  }
}

function renderFeedSelectMenu(isOpen) {
  let t = menuTitle + '\n\n';
  menuOptions.forEach(function(opt, i) {
    const mark = (i === menuCursor) ? '▶ ' : '  ';
    t += mark + opt.nameLine + '\n';
  });
  t += '\n↑↓ เลื่อน · Enter ให้อาหาร · Esc กลับ';
  announce(t, false);
  if (!menuOptions[menuCursor]) return;
  var spoken = 'รายการ ' + (menuCursor + 1) + ' จาก ' + menuOptions.length + ' ' +
    (menuOptions[menuCursor].speak || menuOptions[menuCursor].label);
  if (typeof speakMenuItem === 'function') {
    speakMenuItem(menuCursor, menuOptions.length, menuOptions[menuCursor].speak || menuOptions[menuCursor].label, isOpen ? menuTitle : '');
  } else if (isOpen) speakOnly(menuTitle + '. ' + spoken);
  else speakOnly(spoken);
  if (typeof syncA11yList === 'function') syncA11yList(menuTitle || 'รายการ', !!isOpen);
}


function renderEvoSelectMenu(isOpen) {
  let t = menuTitle + '\n\n';
  menuOptions.forEach(function(opt, i) {
    const mark = (i === menuCursor) ? '▶ ' : '  ';
    t += mark + opt.nameLine + '\n';
  });
  t += '\n↑↓ เลื่อน · Enter วิวัฒนาการ · Esc กลับ';
  announce(t, false);
  if (!menuOptions[menuCursor]) return;
  var spoken = 'รายการ ' + (menuCursor + 1) + ' จาก ' + menuOptions.length + ' ' +
    (menuOptions[menuCursor].speak || menuOptions[menuCursor].label);
  if (typeof speakMenuItem === 'function') {
    speakMenuItem(menuCursor, menuOptions.length, menuOptions[menuCursor].speak || menuOptions[menuCursor].label, isOpen ? menuTitle : '');
  } else if (isOpen) speakOnly(menuTitle + '. ' + spoken);
  else speakOnly(spoken);
  if (typeof syncA11yList === 'function') syncA11yList(menuTitle || 'รายการ', !!isOpen);
}


function renderInvActionMenu(isOpen) {
  let t = menuTitle + '\n\n';
  menuOptions.forEach(function(opt, i) {
    const mark = (i === menuCursor) ? '▶ ' : '  ';
    t += mark + opt.label + '\n';
  });
  t += '\n↑↓ เลื่อน · Enter ยืนยัน · Esc กลับ';
  announce(t, false);
  if (!menuOptions[menuCursor]) return;
  var spoken = 'รายการ ' + (menuCursor + 1) + ' จาก ' + menuOptions.length + ' ' +
    (menuOptions[menuCursor].speak || menuOptions[menuCursor].label);
  if (typeof speakMenuItem === 'function') {
    speakMenuItem(menuCursor, menuOptions.length, menuOptions[menuCursor].speak || menuOptions[menuCursor].label, isOpen ? menuTitle : '');
  } else if (isOpen) speakOnly(menuTitle + '. ' + spoken);
  else speakOnly(spoken);
  if (typeof syncA11yList === 'function') syncA11yList(menuTitle || 'รายการ', !!isOpen);
}


function feedPet(index) {
  if (index < 0 || index >= petInventory.length) return;
  const pet = petInventory[index];
  const foodMap = { 'ไฟ': 'food_fire', 'น้ำ': 'food_water', 'พืช': 'food_grass', 'ไฟฟ้า': 'food_electric', 'หิน': 'food_rock' };
  const foodKey = foodMap[pet.element];
  if (!foodKey || (playerData.inventory[foodKey] || 0) <= 0) {
    announce('ไม่มีอาหารธาตุ' + pet.element);
    return;
  }
  playerData.inventory[foodKey]--;
  pet.level += 1;
  pet.atk += 4 + Math.floor(Math.random() * 3);
  const addHp = 6 + Math.floor(Math.random() * 4);
  pet.maxHp = (pet.maxHp || pet.hp) + addHp;
  pet.hp = pet.maxHp;
  pet.sellPrice = Math.floor(pet.level * 42 + 80);
  saveGame();
  updateStatusBar();
  playSfx('feed');
  announce('ให้อาหาร ' + pet.name + ' สำเร็จ\nLv.' + pet.level + ' ATK ' + pet.atk + ' HP ' + pet.hp);
}

function evolvePet(index) {
  if (index < 0 || index >= petInventory.length) return;
  const pet = petInventory[index];
  if (pet.evolved) { announce(pet.name + ' วิวัฒนาการไปแล้ว'); return; }
  if (!EVOLUTION_MAP[pet.name]) { announce(pet.name + ' วิวัฒนาการไม่ได้'); return; }
  if (pet.level < 12) { announce('เลเวลยังไม่พอ (ต้องการ ≥ 12)'); return; }
  if ((playerData.inventory.evo_stone || 0) <= 0) {
    announce('ไม่มีหินวิวัฒนาการ');
    return;
  }
  playerData.inventory.evo_stone--;
  const old = pet.name;
  pet.name = EVOLUTION_MAP[old];
  pet.evolved = true;
  pet.level += 2;
  pet.atk = Math.floor(pet.atk * 1.35) + 8;
  pet.maxHp = Math.floor((pet.maxHp || pet.hp) * 1.30) + 15;
  pet.hp = pet.maxHp;
  pet.sellPrice = Math.floor(pet.level * 55 + 150);
  saveGame();
  updateStatusBar();
  playSfx('evolve');
  announce('วิวัฒนาการ!\n' + old + ' → ' + pet.name + '\nLv.' + pet.level + ' ATK ' + pet.atk + ' HP ' + pet.hp);
}

function sellPet(index) {
  if (index < 0 || index >= petInventory.length) return;
  const pet = petInventory[index];
  playerData.money += pet.sellPrice;
  petInventory.splice(index, 1);
  saveGame();
  updateStatusBar();
  playSfx('sell');
  announce('ขาย ' + pet.name + ' ได้ ' + pet.sellPrice + ' G');
}

let bgmStarted = false;
function startBGM() {
  try {
    if (!bgm) return;
    bgm.loop = true;
    if (typeof audioSettings !== 'undefined') bgm.volume = audioSettings.bgm;
    else if (bgm.volume > 0.45) bgm.volume = 0.4;
    var p = bgm.play();
    if (p && typeof p.then === 'function') {
      p.then(function() { bgmStarted = true; }).catch(function() {
        // เบราว์เซอร์ยังบล็อกเสียง — รอ gesture ถัดไป
        bgmStarted = false;
      });
    } else {
      bgmStarted = true;
    }
  } catch (e) {
    bgmStarted = false;
  }
}

// พยายามเล่น BGM ใหม่ถ้าถูกหยุด
function ensureBGM() {
  try {
    if (!bgm) return;
    if (bgm.paused || bgm.ended) {
      bgmStarted = false;
      startBGM();
    }
  } catch (e) {}
}


// ตั้งชื่อเล่นด้วยเมนูลูกศร (ไม่ใช้ prompt)
var _nickDraft = '';
var _nickPetIndex = -1;
var NICK_CHARS = 'กขคงจชซณดตถนบปผพฟมยรลวสหอะาิีุูเแโใไ่้๊๋์ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function openNickMenu(index) {
  if (index < 0 || index >= petInventory.length) return;
  _nickPetIndex = index;
  var pet = petInventory[index];
  _nickDraft = pet.nick || '';
  mode = 'inventory_nick';
  menuTitle = 'ตั้งชื่อเล่น: ' + pet.name;
  menuCursor = 0;
  rebuildNickOptions();
  playSfx('menu');
  renderNickMenu(true);
  if (typeof enterListNavigation === 'function') enterListNavigation('ตั้งชื่อเล่น');
}

function rebuildNickOptions() {
  menuOptions = [];
  menuOptions.push({ id: 'done', label: 'ยืนยันชื่อ: ' + (_nickDraft || '(ว่าง = ลบชื่อ)'), speak: 'ยืนยันชื่อ ' + (_nickDraft || 'ว่าง') });
  menuOptions.push({ id: 'del', label: 'ลบตัวอักษรท้าย', speak: 'ลบตัวอักษรท้าย' });
  menuOptions.push({ id: 'clear', label: 'ล้างชื่อทั้งหมด', speak: 'ล้างชื่อทั้งหมด' });
  menuOptions.push({ id: 'cancel', label: 'ยกเลิก', speak: 'ยกเลิก' });
  // ตัวอักษรยอดนิยมสั้น ๆ
  var chars = ['ก','ข','ค','ง','จ','ด','ต','น','บ','ป','พ','ม','ย','ร','ล','ว','ส','ห','อ','ะ','า','ิ','ี','ุ','ู','เ','แ','่','้','A','B','C','D','E','1','2','3','4','5'];
  chars.forEach(function(ch) {
    menuOptions.push({ id: 'ch:' + ch, label: 'ใส่ "' + ch + '"', speak: 'ใส่ ' + ch });
  });
}

function renderNickMenu(isOpen) {
  var t = menuTitle + '\nชื่อตอนนี้: ' + (_nickDraft || '(ว่าง)') + '\n\n';
  menuOptions.forEach(function(opt, i) {
    var mark = (i === menuCursor) ? '▶ ' : '  ';
    t += mark + opt.label + '\n';
  });
  t += '\n↑↓ เลือก · Enter ใส่/ยืนยัน · Esc ยกเลิก';
  announce(t, false);
  if (!menuOptions[menuCursor]) return;
  var spoken = menuOptions[menuCursor].speak || menuOptions[menuCursor].label;
  if (typeof speakMenuItem === 'function') {
    speakMenuItem(menuCursor, menuOptions.length, spoken, isOpen ? ('ตั้งชื่อ ' + (_nickDraft || 'ว่าง')) : '');
  } else {
    speakOnly(spoken);
  }
  if (typeof syncA11yList === 'function') syncA11yList('ตั้งชื่อเล่น', !!isOpen);
}

function handleNickConfirm() {
  var opt = menuOptions[menuCursor];
  if (!opt) return;
  if (opt.id === 'done') {
    var pet = petInventory[_nickPetIndex];
    if (!pet) { returnToExplore('ยกเลิก'); return; }
    pet.nick = String(_nickDraft || '').trim().slice(0, 12);
    saveGame();
    playSfx('confirm');
    var msg = pet.nick ? ('ตั้งชื่อเล่นเป็น ' + pet.nick) : ('ลบชื่อเล่นของ ' + pet.name);
    if (typeof returnToExplore === 'function') returnToExplore(msg + ' พร้อมเดิน');
    else { mode = 'explore'; announce(msg); }
    return;
  }
  if (opt.id === 'del') {
    _nickDraft = _nickDraft.slice(0, -1);
    rebuildNickOptions();
    menuCursor = 1;
    renderNickMenu(false);
    return;
  }
  if (opt.id === 'clear') {
    _nickDraft = '';
    rebuildNickOptions();
    menuCursor = 0;
    renderNickMenu(false);
    return;
  }
  if (opt.id === 'cancel') {
    if (typeof returnToExplore === 'function') returnToExplore('ยกเลิกตั้งชื่อเล่น');
    else showInventory();
    return;
  }
  if (opt.id.indexOf('ch:') === 0) {
    var ch = opt.id.slice(3);
    if (_nickDraft.length < 12) _nickDraft += ch;
    rebuildNickOptions();
    // อยู่ที่ตัวอักษรเดิม
    renderNickMenu(false);
    return;
  }
}

function setPetNick(index) {
  openNickMenu(index);
}
