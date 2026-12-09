// ============================================================
// 7. ลานประลอง
// ============================================================
function startArenaFromCity() {
  if (petInventory.length === 0) {
    playSfx('error');
    announce("คุณยังไม่มีสัตว์เลี้ยงสำหรับต่อสู้\nไปจับมอนนอกเมืองก่อนนะ");
    mode = 'explore';
    return;
  }
  playSfx('encounter');
  mode = 'arena_select';
  menuTitle = 'ลานประลอง\nชัยชนะสะสม: ' + (playerData.arenaWins || 0);
  menuCursor = 0;
  menuOptions = petInventory.map(function(p, i) {
    return {
      id: i,
      label: (p.nick ? p.nick + '/' + p.name : p.name) + ' Lv.' + p.level + ' (' + p.element + ') ATK' + p.atk + ' HP' + p.hp,
      speak: (p.nick || p.name) + '. เลเวล ' + p.level + '. ธาตุ' + p.element
    };
  });
  renderPetSelectMenu(menuTitle);
  if (typeof enterListNavigation === 'function') {
    enterListNavigation('เลือกมอนเข้าประลอง');
  } else if (typeof syncA11yList === 'function') {
    syncA11yList('เลือกมอนเข้าประลอง', true);
  }
  speakOnly('ลานประลอง. เลือกมอนของเรา.');
}

function showArena() {
  const shop = getShopAt(r, c);
  if (shop && shop.id === 'arena') {
    startArenaFromCity();
  } else {
    announce("ลานประลองอยู่กลางเมืองหลวง\nเดินไปที่พิกัด 51, 51 แล้วกด Enter");
  }
}

function selectArenaPet(index) {
  if (index < 0 || index >= petInventory.length) return;
  const pet = petInventory[index];
  if (pet.hp <= 0) {
    announce(pet.name + ' หมดแรง เข้าเมืองเพื่อฮีลหรือให้อาหารก่อน');
    return;
  }
  if (playerData) {
    playerData.lastBattlePetIndex = index;
    if (typeof saveGame === 'function') saveGame();
  }
  const win = playerData.arenaWins || 0;
  let pool = ARENA_OPPONENTS;
  if (win < 2) pool = ARENA_OPPONENTS.slice(0, 3);
  else if (win < 5) pool = ARENA_OPPONENTS.slice(0, 5);
  else if (win < 8) pool = ARENA_OPPONENTS.slice(1, 7);
  else pool = ARENA_OPPONENTS.slice(3);

  const opp = pool[Math.floor(Math.random() * pool.length)];
  const enemy = {
    name: opp.petName,
    level: opp.level,
    element: opp.element,
    atk: opp.atk,
    hp: opp.hp,
    maxHp: opp.hp,
    weakness: ELEMENT_WEAKNESS[opp.element] || 'น้ำ',
    trainer: opp.name
  };

  battleState = {
    myPet: { name: pet.name, level: pet.level, element: pet.element, atk: pet.atk, hp: pet.hp, maxHp: pet.maxHp || pet.hp, weakness: pet.weakness },
    enemy: enemy,
    isWild: false,
    canCatch: false
  };
  mode = 'battle';
  showBattleUI("พบคู่ต่อสู้: " + opp.name);
}
