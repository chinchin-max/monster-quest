// ============================================================
// 4. ร้านค้า
// ============================================================
let lastShopNotice = '';

function openShopById(shopId) {
  mode = 'shop';
  const inv = playerData.inventory;
  menuCursor = 0;
  lastShopNotice = '';
  playSfx('shop_open');
  if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();

  if (shopId === 'ball_shop') {
    menuOptions = [
      { id: 'pokeball', label: 'Pokeball ธรรมดา  100G  (มี ' + (inv.pokeball||0) + ')', speak: 'Pokeball ธรรมดา ราคา 100 จี มี ' + (inv.pokeball||0) + ' ลูก' },
      { id: 'greatball', label: 'Great Ball       300G  (มี ' + (inv.greatball||0) + ')', speak: 'Great Ball ราคา 300 จี มี ' + (inv.greatball||0) + ' ลูก' },
      { id: 'ultraball', label: 'Ultra Ball       800G  (มี ' + (inv.ultraball||0) + ')', speak: 'Ultra Ball ราคา 800 จี มี ' + (inv.ultraball||0) + ' ลูก' }
    ];
    menuTitle = 'ร้านลูกบอล'; renderMenu(menuTitle, 'ลูกศรขึ้น/ลง เลือก | Enter ซื้อ | Esc กลับ', true);
    if (typeof enterListNavigation === 'function') enterListNavigation(menuTitle);
  } else if (shopId === 'food_shop') {
    menuOptions = [
      { id: 'food_fire', label: 'อาหารธาตุไฟ      80G  (มี ' + (inv.food_fire||0) + ')', speak: 'อาหารธาตุไฟ ราคา 80 จี มี ' + (inv.food_fire||0) + ' ชิ้น' },
      { id: 'food_water', label: 'อาหารธาตุน้ำ     80G  (มี ' + (inv.food_water||0) + ')', speak: 'อาหารธาตุน้ำ ราคา 80 จี มี ' + (inv.food_water||0) + ' ชิ้น' },
      { id: 'food_grass', label: 'อาหารธาตุพืช     80G  (มี ' + (inv.food_grass||0) + ')', speak: 'อาหารธาตุพืช ราคา 80 จี มี ' + (inv.food_grass||0) + ' ชิ้น' },
      { id: 'food_electric', label: 'อาหารธาตุไฟฟ้า 100G  (มี ' + (inv.food_electric||0) + ')', speak: 'อาหารธาตุไฟฟ้า ราคา 100 จี มี ' + (inv.food_electric||0) + ' ชิ้น' },
      { id: 'food_rock', label: 'อาหารธาตุหิน     80G  (มี ' + (inv.food_rock||0) + ')', speak: 'อาหารธาตุหิน ราคา 80 จี มี ' + (inv.food_rock||0) + ' ชิ้น' }
    ];
    menuTitle = 'ร้านอาหารสัตว์'; renderMenu(menuTitle, 'ลูกศรขึ้น/ลง เลือก | Enter ซื้อ | Esc กลับ', true);
    if (typeof enterListNavigation === 'function') enterListNavigation(menuTitle);
  } else if (shopId === 'evo_shop') {
    menuOptions = [
      { id: 'evo_stone', label: 'หินวิวัฒนาการ  500G  (มี ' + (inv.evo_stone||0) + ')', speak: 'หินวิวัฒนาการ ราคา 500 จี มี ' + (inv.evo_stone||0) + ' ก้อน' }
    ];
    menuTitle = 'ร้านหินวิวัฒนาการ'; renderMenu(menuTitle, 'Enter ซื้อ | Esc กลับ', true);
    if (typeof enterListNavigation === 'function') enterListNavigation(menuTitle);
  } else if (shopId === 'info_center') {
    mode = 'explore';
    menuOptions = [];
    // เควสง่าย 3 ขั้น
    if (typeof playerData.questStep !== 'number') playerData.questStep = 0;
    if (typeof playerData.catchCount !== 'number') playerData.catchCount = 0;
    var qs = playerData.questStep;
    var questLine = '';
    if (qs === 0) {
      playerData.questStep = 1;
      if (typeof saveGame === 'function') saveGame();
      questLine = "เควสเริ่มแล้ว!\nขั้น 1: จับมอนป่าให้ได้ 2 ตัว (ตอนนี้ " + (playerData.catchCount||0) + "/2)\n";
    } else if (qs === 1) {
      if ((playerData.catchCount||0) >= 2) {
        playerData.questStep = 2;
        if (typeof saveGame === 'function') saveGame();
        questLine = "ขั้น 1 สำเร็จ!\nขั้น 2: ชนะลานประลอง 1 ครั้ง (ชัยชนะ " + (playerData.arenaWins||0) + ")\n";
      } else {
        questLine = "ขั้น 1: จับมอนป่า 2 ตัว (ตอนนี้ " + (playerData.catchCount||0) + "/2)\n";
      }
    } else if (qs === 2) {
      if ((playerData.arenaWins||0) >= 1) {
        playerData.questStep = 3;
        playerData.money = (playerData.money||0) + 500;
        if (typeof saveGame === 'function') saveGame();
        if (typeof updateStatusBar === 'function') updateStatusBar();
        questLine = "จบเควส! ได้รับ 500 G\n";
      } else {
        questLine = "ขั้น 2: ชนะลานประลอง 1 ครั้ง (ชัยชนะ " + (playerData.arenaWins||0) + ")\n";
      }
    } else {
      questLine = "เควสหลักสำเร็จแล้ว\n";
    }
    announce(
      "ศูนย์ข้อมูลเมืองหลวง\n\n" +
      questLine + "\n" +
      "เงิน: " + playerData.money + " G\n" +
      "สัตว์เลี้ยง: " + petInventory.length + " ตัว\n" +
      "ชัยชนะลานประลอง: " + (playerData.arenaWins || 0) + "\n\n" +
      "กด C นำทางร้าน · H สถานะ · Esc ยกเลิกนำทาง\n" +
      "เข้าเมือง = ฮีลมอนทั้งหมด\n"
    );
  } else if (shopId === 'arena') {
    startArenaFromCity();
  }
}

function renderMenu(title, hint, isOpen) {
  let t = title + "\n";
  if (lastShopNotice) {
    t += "[" + lastShopNotice + "]\n";
  }
  t += "\n";
  menuOptions.forEach(function(opt, i) {
    const mark = (i === menuCursor ? "▶ " : "  ");
    t += mark + opt.label + "\n\n";
  });
  t += (hint || "ลูกศรขึ้น/ลง เลือก | Enter ยืนยัน | Esc กลับ");
  // แสดงทั้งเมนูบนจอ ไม่อ่านทั้งก้อน
  announce(t, false);
  if (!menuOptions[menuCursor]) return;
  var opt = menuOptions[menuCursor];
  var itemText = opt.speak || opt.label;
  var prefix = '';
  if (lastShopNotice && !isOpen) prefix = lastShopNotice;
  else if (isOpen) prefix = title;
  if (typeof speakMenuItem === 'function') {
    speakMenuItem(menuCursor, menuOptions.length, itemText, prefix);
  } else {
    speakOnly((prefix ? prefix + '. ' : '') + (menuCursor + 1) + ' จาก ' + menuOptions.length + '. ' + itemText);
  }
  if (typeof syncA11yList === 'function') syncA11yList(title || menuTitle || 'ร้านค้า', !!isOpen);
}

function menuMove(delta) {
  if (!menuOptions.length) return;

  // ในโหมดกระเป๋า ให้ข้าม separator อัตโนมัติ
  if (mode === 'inventory') {
    let tries = 0;
    do {
      menuCursor = (menuCursor + delta + menuOptions.length) % menuOptions.length;
      tries++;
    } while (menuOptions[menuCursor] && menuOptions[menuCursor].kind === 'separator' && tries < menuOptions.length);
  } else {
    menuCursor = (menuCursor + delta + menuOptions.length) % menuOptions.length;
  }

  playSfx('menu');
  if (mode === 'shop') {
    lastShopNotice = '';
    renderMenu(menuTitle || 'ร้านค้า', 'ลูกศรขึ้น/ลง เลือก | Enter ซื้อ | Esc กลับ');
  } else if (mode === 'inventory') {
    renderInventoryMenu();
  } else if (mode === 'catch_select' || mode === 'arena_select') {
    renderPetSelectMenu(mode === 'arena_select' ? 'ลานประลอง — เลือกสัตว์' : 'เลือกสัตว์เลี้ยงเข้าต่อสู้');
  } else if (mode === 'battle') {
    renderBattleMenu();
  } else if (mode === 'inventory_action') {
    renderInvActionMenu();
  } else if (mode === 'inventory_feed_select') {
    renderFeedSelectMenu();
  } else if (mode === 'inventory_evo_select') {
    renderEvoSelectMenu();
  } else if (mode === 'inventory_nick') {
    if (typeof renderNickMenu === 'function') renderNickMenu();
  } else if (mode === 'settings') {
    renderSoundSettings();
  }
  if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
  if (typeof syncA11yList === 'function') {
    var ttl = menuTitle || (mode === 'inventory' ? 'กระเป๋า' : 'รายการ');
    syncA11yList(ttl, false);
  }
}

function buy(itemKey) {
  if (mode !== 'shop') return;
  const item = SHOP_ITEMS[itemKey] || PET_FOODS[itemKey] || SPECIAL_SHOP[itemKey];
  if (!item) return;
  if (playerData.money < item.price) {
    playSfx('no_money');
    lastShopNotice = "เงินไม่พอ! ต้องการ " + item.price + " G (มี " + playerData.money + " G)";
    return;
  }
  playerData.money -= item.price;
  playerData.inventory[itemKey] = (playerData.inventory[itemKey] || 0) + 1;
  saveGame();
  updateStatusBar();
  playSfx('buy');
  lastShopNotice = "ซื้อ " + item.name + " สำเร็จ! (-" + item.price + " G) เงินเหลือ " + playerData.money + " G";
}
