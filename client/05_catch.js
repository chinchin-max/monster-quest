// ============================================================
// 5. ค้นหาสัตว์ป่า
// ============================================================
function startSearch(fromRandom) {
  if (mode !== 'explore') return;
  const zoneName = getZoneName(r, c);
  const catchZone = getCatchZone(zoneName);

  if (!catchZone) {
    if (!fromRandom) {
      announce("เมืองหลวงเป็นเขตปลอดภัย\nไม่สามารถจับหรือต่อสู้ได้ที่นี่\nออกไปนอกเมืองก่อน");
    }
    return;
  }

  const level   = Math.floor(Math.random() * (catchZone.levelMax - catchZone.levelMin + 1)) + catchZone.levelMin;
  const name    = catchZone.names[Math.floor(Math.random() * catchZone.names.length)];
  const element = catchZone.elements[Math.floor(Math.random() * catchZone.elements.length)];
  const atk     = level * 5 + Math.floor(Math.random() * 8) + 12;
  const hp      = level * 8 + Math.floor(Math.random() * 12) + 25;

  const enemy = {
    name: name, level: level, element: element, atk: atk, hp: hp, maxHp: hp,
    weakness: ELEMENT_WEAKNESS[element] || 'น้ำ',
    sellPrice: level * 40 + 80,
    zoneName: catchZone.name,
    evolved: false
  };

  playSfx('encounter');

  battleState = { myPet: null, enemy: enemy, isWild: true, canCatch: true };

  // โหมดรอ 3 วินาที ก่อนเปิดหน้าเลือกมอน (กันกดพลาด)
  mode = 'encounter_wait';
  menuOptions = [];
  menuCursor = 0;
  if (typeof hideA11yList === 'function') hideA11yList();
  if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();

  var intro =
    (fromRandom ? '!! สัตว์ป่าโผล่มา !!' : 'พบสัตว์ป่า') +
    '\n' + name + ' Lv.' + level + ' (' + element + ')!' +
    '\nATK ' + atk + ' | HP ' + hp +
    '\n\nรอสักครู่ กำลังเตรียมเลือกมอน...';
  announce(intro, false);
  if (typeof speakOnly === 'function') {
    speakOnly('พบศัตรู ' + name + ' เลเวล ' + level + ' ธาตุ' + element + '. รอ 3 วินาที แล้วเลือกมอน');
  }

  if (window._encounterWaitTimer) {
    clearTimeout(window._encounterWaitTimer);
    window._encounterWaitTimer = null;
  }

  window._encounterWaitTimer = setTimeout(function() {
    window._encounterWaitTimer = null;
    // ถ้าผู้เล่นหนีไปแล้วระหว่างรอ ไม่ต้องเปิดเมนู
    if (mode !== 'encounter_wait' || !battleState || !battleState.enemy) return;

    if (petInventory.length === 0) {
      mode = 'battle';
      showBattleUI('คุณยังไม่มีสัตว์เลี้ยง\nใช้การโยนบอลเพื่อจับตัวแรก!');
      return;
    }

    mode = 'catch_select';
    menuTitle =
      (fromRandom ? '!! สัตว์ป่าโผล่มา !!' : 'พบสัตว์ป่า') +
      '\n' + name + ' Lv.' + level + ' (' + element + ')!\nATK ' + atk + ' | HP ' + hp;
    menuOptions = petInventory.map(function(p, i) {
      var disp = p.nick ? (p.nick + '/' + p.name) : p.name;
      return {
        id: i,
        label: disp + ' Lv.' + p.level + ' (' + p.element + ') ATK' + p.atk + ' HP' + p.hp + '/' + (p.maxHp || p.hp),
        speak: (p.nick || p.name) + '. เลเวล ' + p.level + '. ธาตุ' + p.element + '. โจมตี ' + p.atk + '. เลือด ' + p.hp
      };
    });
    // จำมอนตัวล่าสุดที่ใช้ต่อสู้
    var last = (playerData && typeof playerData.lastBattlePetIndex === 'number') ? playerData.lastBattlePetIndex : 0;
    if (last < 0 || last >= menuOptions.length) last = 0;
    // ข้ามตัวหมดแรงถ้าเป็นไปได้
    if (petInventory[last] && petInventory[last].hp <= 0) {
      for (var li = 0; li < petInventory.length; li++) {
        if (petInventory[li].hp > 0) { last = li; break; }
      }
    }
    menuCursor = last;
    renderPetSelectMenu(menuTitle);
    if (typeof enterListNavigation === 'function') {
      enterListNavigation('เลือกมอนของเรา');
    } else if (typeof syncA11yList === 'function') {
      syncA11yList('เลือกมอนของเรา', true);
    }
    if (typeof speakOnly === 'function') {
      speakOnly('เลือกมอนของเรา. ' + (menuOptions[0] ? menuOptions[0].speak : ''));
    }
    if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
  }, 3000);
}

function renderPetSelectMenu(title) {
  let t = (title || menuTitle || 'เลือกสัตว์เลี้ยง') + '\n\n';
  menuOptions.forEach(function(opt, i) {
    const mark = (i === menuCursor ? '▶ ' : '  ');
    t += mark + opt.label + '\n\n';
  });
  t += 'ลูกศรขึ้น/ลง เลือก | Enter ยืนยัน | Esc ยกเลิก';
  announce(t, false);
  if (menuOptions[menuCursor]) {
    var line = menuOptions[menuCursor].speak || menuOptions[menuCursor].label;
    if (typeof speakMenuItem === 'function') {
      speakMenuItem(menuCursor, menuOptions.length, line, title ? 'เลือกมอน' : '');
    } else {
      speakOnly((menuCursor + 1) + ' จาก ' + menuOptions.length + '. ' + line);
    }
  }
  if (typeof syncA11yList === 'function') syncA11yList('เลือกมอนของเรา', false);
}




function selectBattlePet(index) {
  if (index < 0 || index >= petInventory.length) return;
  const pet = petInventory[index];
  if (pet.hp <= 0) {
    announce(pet.name + ' หมดแรง ให้อาหารหรือเข้าเมืองเพื่อฮีลก่อน');
    return;
  }
  if (playerData) {
    playerData.lastBattlePetIndex = index;
    if (typeof saveGame === 'function') saveGame();
  }
  battleState.myPet = {
    name: pet.nick || pet.name, level: pet.level, element: pet.element,
    atk: pet.atk, hp: pet.hp, maxHp: pet.maxHp || pet.hp,
    weakness: pet.weakness,
    _srcIndex: index
  };
  mode = 'battle';
  showBattleUI();
}
