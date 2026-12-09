var _helpPage = 0;
var HELP_PAGES = [
  '=== ควบคุม ===\nลูกศร/WASD เดิน · Enter ยืนยัน · Esc ปิดเมนูหรือยกเลิกนำทาง\nC นำทางร้าน · I คลัง · H สถานะ · B พิกัด · M หน้าถัดไป · O เสียง · / แชท',
  '=== ร้านและเมือง ===\nC บอกก้าวถัดไปถึงร้าน · Esc ยกเลิกนำทาง\nเข้าเมืองฮีลมอนทั้งหมด · ศูนย์ข้อมูลมีเควส',
  '=== ต่อสู้ ===\nเจอมอนรอ 3 วิ · จำมอนตัวล่าสุดอัตโนมัติ\nสกิล ปกติ หนัก ธาตุ · โยนบอล · หนี · พัก 8 วิหลังสู้'
];
// ============================================================
// Keyboard
// ============================================================
window.addEventListener('keydown', function(e) {
  const code = e.code;
  const key = e.key;
  const inp = document.getElementById('chatInput');
  const typing = (inp && document.activeElement === inp);

  // ===== โหมด Auth (เมนูหลัก / ฟอร์ม) =====
  if (typeof mode !== 'undefined' && mode === 'auth') {
    var ae = document.activeElement;
    var onForm = ae && (ae.id === 'authDisplayName' || ae.id === 'authEmail' || ae.id === 'authPassword' || ae.id === 'authLoginBtn' || ae.id === 'authRegisterBtn' || ae.id === 'authBackBtn');
    if (onForm) {
      // กำลังกรอกฟอร์ม HTML → ปล่อยให้พิมพ์ได้
      return;
    }
    // อยู่เมนูหลัก → ใช้ลูกศรเลือก
    if (typeof handleAuthKey === 'function') {
      handleAuthKey(e);
    }
    return;
  }

  if (typing) {
    if (code === 'Enter') {
      e.preventDefault();
      sendChat();
      return;
    }
    if (code === 'Escape') {
      e.preventDefault();
      cancelChat();
      return;
    }
    return;
  }

  if (key === '/') {
    e.preventDefault();
    startChatType();
    return;
  }
  if (key === '[') {
    e.preventDefault();
    chatReadPrev();
    return;
  }
  if (key === ']') {
    e.preventDefault();
    chatReadNext();
    return;
  }

  if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyW","KeyA","KeyS","KeyD"].includes(code)) {
    e.preventDefault();
  }
  startBGM();

  if (mode === 'explore') {
    if (code === 'Escape') {
      e.preventDefault();
      // ถ้ากำลังนำทางร้าน → ยกเลิกนำทางก่อน
      if (typeof shopGuideTarget !== 'undefined' && shopGuideTarget) {
        var nm = shopGuideTarget.name;
        shopGuideTarget = null;
        announce('ยกเลิกนำทางไป' + nm, false);
        if (typeof speakOnly === 'function') speakOnly('ยกเลิกนำทาง');
        return;
      }
      // ไม่มีนำทาง → กลับเมนูหลัก
      if (typeof returnToMainMenu === 'function') {
        returnToMainMenu('ออกจากเกม กลับเมนูหลัก');
      } else if (typeof openAuthScreen === 'function') {
        openAuthScreen();
      }
      return;
    }
    if (code === 'ArrowUp' || code === 'KeyW') move(-1, 0);
    else if (code === 'ArrowDown' || code === 'KeyS') move(1, 0);
    else if (code === 'ArrowLeft' || code === 'KeyA') move(0, -1);
    else if (code === 'ArrowRight' || code === 'KeyD') move(0, 1);
    else if (code === 'Enter') tryInteract();
    else if (code === 'KeyB') checkCurrentPosition();
    else if (code === 'KeyC') trackShops();
    else if (code === 'KeyR') showArena();
    else if (code === 'KeyI') {
      if (mode === 'inventory' || mode === 'inventory_action' || mode === 'inventory_feed_select' || mode === 'inventory_evo_select') {
        if (typeof returnToExplore === 'function') returnToExplore('ปิดกระเป๋า พร้อมเดิน');
        else { mode = 'explore'; announce('ปิดกระเป๋า'); }
      } else showInventory();
    }
    else if (code === 'KeyM') {
      _helpPage = (_helpPage || 0) % HELP_PAGES.length;
      announce(HELP_PAGES[_helpPage] + '\n\n(หน้า ' + (_helpPage + 1) + '/' + HELP_PAGES.length + ' กด M หน้าถัดไป)\nกด O ตั้งค่าเสียง');
      if (typeof speakOnly === 'function') speakOnly(HELP_PAGES[_helpPage]);
      _helpPage = (_helpPage + 1) % HELP_PAGES.length;
    }
    else if (code === 'KeyO') {
      if (typeof openSoundSettings === 'function') openSoundSettings();
    }
    else if (code === 'KeyT') {
      if (typeof challengeNearestPlayer === 'function') challengeNearestPlayer('trade');
    }
    else if (code === 'KeyV') {
      if (typeof challengeNearestPlayer === 'function') challengeNearestPlayer('pvp');
    }
    else if (key === 'y' || key === 'Y') {
      if (typeof respondPendingRequest === 'function') respondPendingRequest(true);
    }
    else if (key === 'n' || key === 'N') {
      if (typeof respondPendingRequest === 'function') respondPendingRequest(false);
    }
    else if (code === 'KeyP') {
      if (typeof checkPlayersHere === 'function') checkPlayersHere();
      else announce('ระบบผู้เล่นออนไลน์ยังไม่พร้อม', false);
    }
    else if (code === 'KeyH') {
      var zone = (typeof getZoneName === 'function') ? getZoneName(r, c) : '';
      var pets = (typeof petInventory !== 'undefined') ? petInventory.length : 0;
      var guide = (typeof shopGuideTarget !== 'undefined' && shopGuideTarget) ? ('นำทางไป ' + shopGuideTarget.name) : 'ไม่มีเป้าหมายร้าน';
      var faint = 0;
      if (typeof petInventory !== 'undefined') {
        petInventory.forEach(function(p) { if (p.hp <= 0) faint++; });
      }
      var status =
        'สถานะ: เงิน ' + (playerData.money || 0) + ' จี' +
        '. มอน ' + pets + ' ตัว' + (faint ? ' หมดแรง ' + faint + ' ตัว' : '') +
        '. พิกัด ' + (r + 1) + ', ' + (c + 1) +
        '. โซน ' + zone +
        '. ' + guide +
        '. ชัยชนะลาน ' + (playerData.arenaWins || 0);
      announce(status, false);
      if (typeof speakOnly === 'function') speakOnly(status);
    }
  }
  else if (mode === 'shop' || mode === 'catch_select' || mode === 'arena_select' || mode === 'battle' || mode === 'inventory' || mode === 'inventory_action' || mode === 'inventory_feed_select' || mode === 'inventory_evo_select' || mode === 'inventory_nick' || mode === 'settings' || mode === 'encounter_wait') {
    if (mode === 'settings' && (key === '+' || key === '=' || code === 'NumpadAdd')) {
      e.preventDefault();
      if (typeof adjustSelectedSound === 'function') adjustSelectedSound(1);
      return;
    }
    if (mode === 'settings' && (key === '-' || key === '_' || code === 'NumpadSubtract')) {
      e.preventDefault();
      if (typeof adjustSelectedSound === 'function') adjustSelectedSound(-1);
      return;
    }

    if (mode === 'encounter_wait') {
      e.preventDefault();
      return;
    }
    if (code === 'ArrowUp' || code === 'KeyW') {
      menuMove(-1);
      e.preventDefault();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      menuMove(1);
      e.preventDefault();
    } else if (code === 'ArrowLeft' || code === 'KeyA') {
      menuMove(-1);
      e.preventDefault();
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      menuMove(1);
      e.preventDefault();
    } else if (code === 'Enter') {
      e.preventDefault();
      handleConfirm();
    } else if (code === 'Escape') {
      handleEsc();
    } else if (code === 'KeyI') {
      e.preventDefault();
      if (mode === 'inventory' || mode === 'inventory_action' || mode === 'inventory_feed_select' || mode === 'inventory_evo_select') {
        if (typeof returnToExplore === 'function') returnToExplore('ปิดกระเป๋า พร้อมเดิน');
        else handleEsc();
      } else if (typeof showInventory === 'function') {
        showInventory();
      }
    } else if (code === 'KeyC') {
      e.preventDefault();
      if (typeof trackShops === 'function') trackShops();
    } else if (code === 'KeyB') {
      e.preventDefault();
      if (typeof rereadCurrentMenuItem === 'function') rereadCurrentMenuItem();
    }
  }
});

function handleConfirm() {
  if (mode === 'shop') {
    if (menuOptions[menuCursor]) buy(menuOptions[menuCursor].id);
    const inv = playerData.inventory;
    menuOptions.forEach(function(opt) {
      if (opt.id === 'pokeball') { opt.label = 'Pokeball ธรรมดา  100G  (มี ' + (inv.pokeball||0) + ')'; opt.speak = 'Pokeball ธรรมดา ราคา 100 จี มี ' + (inv.pokeball||0) + ' ลูก'; }
      if (opt.id === 'greatball') { opt.label = 'Great Ball       300G  (มี ' + (inv.greatball||0) + ')'; opt.speak = 'Great Ball ราคา 300 จี มี ' + (inv.greatball||0) + ' ลูก'; }
      if (opt.id === 'ultraball') { opt.label = 'Ultra Ball       800G  (มี ' + (inv.ultraball||0) + ')'; opt.speak = 'Ultra Ball ราคา 800 จี มี ' + (inv.ultraball||0) + ' ลูก'; }
      if (opt.id === 'food_fire') { opt.label = 'อาหารธาตุไฟ      80G  (มี ' + (inv.food_fire||0) + ')'; opt.speak = 'อาหารธาตุไฟ ราคา 80 จี มี ' + (inv.food_fire||0) + ' ชิ้น'; }
      if (opt.id === 'food_water') { opt.label = 'อาหารธาตุน้ำ     80G  (มี ' + (inv.food_water||0) + ')'; opt.speak = 'อาหารธาตุน้ำ ราคา 80 จี มี ' + (inv.food_water||0) + ' ชิ้น'; }
      if (opt.id === 'food_grass') { opt.label = 'อาหารธาตุพืช     80G  (มี ' + (inv.food_grass||0) + ')'; opt.speak = 'อาหารธาตุพืช ราคา 80 จี มี ' + (inv.food_grass||0) + ' ชิ้น'; }
      if (opt.id === 'food_electric') { opt.label = 'อาหารธาตุไฟฟ้า 100G  (มี ' + (inv.food_electric||0) + ')'; opt.speak = 'อาหารธาตุไฟฟ้า ราคา 100 จี มี ' + (inv.food_electric||0) + ' ชิ้น'; }
      if (opt.id === 'food_rock') { opt.label = 'อาหารธาตุหิน     80G  (มี ' + (inv.food_rock||0) + ')'; opt.speak = 'อาหารธาตุหิน ราคา 80 จี มี ' + (inv.food_rock||0) + ' ชิ้น'; }
      if (opt.id === 'evo_stone') { opt.label = 'หินวิวัฒนาการ  500G  (มี ' + (inv.evo_stone||0) + ')'; opt.speak = 'หินวิวัฒนาการ ราคา 500 จี มี ' + (inv.evo_stone||0) + ' ก้อน'; }
    });
    renderMenu(menuTitle || 'ร้านค้า', 'ลูกศรขึ้น/ลง เลือก | Enter ซื้อ | Esc กลับ');
  } else if (mode === 'encounter_wait') {
    if (window._encounterWaitTimer) { clearTimeout(window._encounterWaitTimer); window._encounterWaitTimer = null; }
    returnToExplore('คุณหนีจากสัตว์ป่า');
  } else if (mode === 'catch_select') {
    if (menuOptions[menuCursor]) selectBattlePet(menuOptions[menuCursor].id);
  } else if (mode === 'arena_select') {
    if (menuOptions[menuCursor]) selectArenaPet(menuOptions[menuCursor].id);
  } else if (mode === 'battle') {
    if (menuOptions[menuCursor]) doSkill(menuOptions[menuCursor].id);
    if (mode !== 'battle' && typeof endBattleToExplore === 'function') {
      endBattleToExplore();
    }
  } else if (mode === 'inventory') {
    openInvActionMenu();
  } else if (mode === 'inventory_action') {
    const act = menuOptions[menuCursor] && menuOptions[menuCursor].id;
    if (act === 'feed') { feedPet(selectedPetIndex); if (typeof returnToExplore === 'function') returnToExplore('ให้อาหารแล้ว พร้อมเดิน'); else showInventory(); }
    else if (act === 'evolve') { evolvePet(selectedPetIndex); if (typeof returnToExplore === 'function') returnToExplore('วิวัฒนาการแล้ว พร้อมเดิน'); else showInventory(); }
    else if (act === 'nick') { setPetNick(selectedPetIndex); }
    else if (act === 'sell') { sellPet(selectedPetIndex); if (typeof returnToExplore === 'function') returnToExplore('ขายแล้ว พร้อมเดิน'); else showInventory(); }
    else { if (typeof returnToExplore === 'function') returnToExplore('ปิดกระเป๋า พร้อมเดิน'); else showInventory(); }
  } else if (mode === 'inventory_feed_select') {
    if (menuOptions[menuCursor]) {
      feedPet(menuOptions[menuCursor].id);
      if (typeof returnToExplore === 'function') returnToExplore('ให้อาหารแล้ว พร้อมเดิน');
      else showInventory();
    }
  } else if (mode === 'inventory_evo_select') {
    if (menuOptions[menuCursor]) {
      evolvePet(menuOptions[menuCursor].id);
      if (typeof returnToExplore === 'function') returnToExplore('วิวัฒนาการแล้ว พร้อมเดิน');
      else showInventory();
    }
  } else if (mode === 'inventory_nick') {
    if (typeof handleNickConfirm === 'function') handleNickConfirm();
  } else if (mode === 'settings') {
    if (typeof adjustSelectedSound === 'function') adjustSelectedSound(1);
  } else if (mode === 'explore') {
    tryInteract();
  }
}

function returnToExplore(msg) {
  if (typeof lastShopNotice !== 'undefined') lastShopNotice = '';
  if (typeof shopGuideTarget !== 'undefined') shopGuideTarget = null;
  mode = 'explore';
  battleState = null;
  menuOptions = [];
  menuCursor = 0;
  menuTitle = '';
  selectedPetIndex = -1;
  if (typeof hideA11yList === 'function') hideA11yList();
  if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
  if (typeof saveGame === 'function') saveGame();
  var spoken = msg ? (String(msg).indexOf('พร้อมเดิน') >= 0 ? msg : (msg + ' พร้อมเดิน')) : 'พร้อมเดิน';
  announce(msg || 'กลับสู่โหมดสำรวจ', false);
  if (typeof speakOnly === 'function') speakOnly(spoken);
  if (typeof focusGame === 'function') {
    focusGame();
    setTimeout(focusGame, 100);
    setTimeout(focusGame, 200);
    setTimeout(focusGame, 400);
  }
}

function handleEsc() {
  if (mode === 'settings') {
    if (typeof closeVolumePanel === 'function') closeVolumePanel();
    // ถ้าเปิดตั้งค่าจากเมนูหลัก → กลับเมนูหลัก
    // เช็คว่ายังไม่ได้อยู่ในเกมจริง (gameStarted อาจเป็น true แล้วหรือยัง)
    var fromMain = (typeof authScreen !== 'undefined');
    if (typeof returnToMainMenu === 'function' && typeof gameStarted !== 'undefined' && !gameStarted) {
      returnToMainMenu('ปิดตั้งค่าเสียง');
      return;
    }
    // ถ้าอยู่ในเกมแล้ว → กลับ explore
    if (typeof returnToExplore === 'function') {
      returnToExplore('ปิดตั้งค่าเสียง');
      return;
    }
    mode = 'explore';
    if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
    if (typeof focusGame === 'function') {
      focusGame();
      setTimeout(focusGame, 50);
    }
    announce('ปิดตั้งค่าเสียง', false);
    if (typeof speakOnly === 'function') speakOnly('ปิดตั้งค่าเสียง');
  } else if (mode === 'inventory_nick') {
    returnToExplore('ยกเลิกตั้งชื่อเล่น');
  } else if (mode === 'inventory' || mode === 'inventory_action' || mode === 'inventory_feed_select' || mode === 'inventory_evo_select') {
    returnToExplore('ปิดกระเป๋า พร้อมเดิน');
  } else if (mode === 'encounter_wait') {
    if (window._encounterWaitTimer) { clearTimeout(window._encounterWaitTimer); window._encounterWaitTimer = null; }
    returnToExplore('คุณหนีจากสัตว์ป่า');
  } else if (mode === 'catch_select') {
    if (typeof endBattleToExplore === 'function') endBattleToExplore();
    else { returnToExplore('คุณหนีจากสัตว์ป่า'); return; }
    if (typeof focusGame === 'function') {
      focusGame();
      setTimeout(focusGame, 50);
    }
    announce('คุณหนีจากสัตว์ป่า', false);
    if (typeof speakOnly === 'function') speakOnly('คุณหนีจากสัตว์ป่า');
  } else if (mode === 'battle') {
    doSkill('flee');
  } else if (mode === 'shop' || mode === 'arena_select' || mode !== 'explore') {
    returnToExplore('กลับสู่โหมดสำรวจ พร้อมเดิน');
  }
}
