var lastZoneName = "";
var lastWasInCity = true;
var encounterSafeUntil = 0;
var shopGuideTarget = null; // {row,col,name}
// ============================================================
// 3. การเดิน
// ============================================================
function move(dr, dc) {
  if (mode !== 'explore') return;
  const now = Date.now();
  if (now - lastMoveTime < MOVE_COOLDOWN) return;
  lastMoveTime = now;
  const newR = r + dr;
  const newC = c + dc;

  if (newR >= 0 && newR < size && newC >= 0 && newC < size) {
    const wallReason = isWall(newR, newC);
    if (wallReason) {
      playWallSound();
      announce("เดินไปไม่ได้! ชนเข้ากับ: " + wallReason);
      return;
    }
    r = newR; c = newC;
    if (typeof saveGame === 'function') {
      try { playerData.posR = r; playerData.posC = c; } catch (e) {}
    }
    const zone = getZoneName(r, c);
    var inCity = zone.indexOf('เมืองหลวง') >= 0;

    // ประกาศเมื่อเปลี่ยนโซน
    if (zone !== lastZoneName) {
      lastZoneName = zone;
      if (typeof speakOnly === 'function') {
        // ไม่อ่านทุกก้าว — อ่านเฉพาะตอนเปลี่ยนโซน
        setTimeout(function() {
          if (getZoneName(r, c) === zone) speakOnly('เข้าโซน ' + zone);
        }, 30);
      }
    }

    // เข้าเมือง → ฮีลมอนทั้งหมด + เคลียร์นำทางร้านถ้าต้องการ
    if (inCity && !lastWasInCity) {
      var healed = 0;
      if (typeof petInventory !== 'undefined') {
        petInventory.forEach(function(p) {
          var maxHp = p.maxHp || p.hp;
          if (p.hp < maxHp) { p.hp = maxHp; healed++; }
        });
        if (typeof saveGame === 'function') saveGame();
      }
      if (healed > 0) {
        announce('เข้าเมืองหลวง ฮีลสัตว์เลี้ยง ' + healed + ' ตัวแล้ว\nโซน: ' + zone);
        if (typeof speakOnly === 'function') speakOnly('เข้าเมือง ฮีลสัตว์เลี้ยง ' + healed + ' ตัว');
        lastWasInCity = inCity;
        playStepSound('stone');
        updateAmbientSound(zone);
        return;
      }
    }
    lastWasInCity = inCity;

    let soundType = 'dirt';
    if (zone.includes("ป่าลึก") || zone.includes("ทุ่งหญ้า") || zone.includes("ป่าชายแดน")) soundType = 'grass';
    else if (zone.includes("เมืองหลวง")) soundType = 'stone';
    else if (zone.includes("ภูเขาหิน")) soundType = 'mountain';
    else if (zone.includes("มหาสมุทร")) soundType = 'water';

    playStepSound(soundType);
    updateAmbientSound(zone);

    // ออนไลน์: ส่งตำแหน่ง + ตรวจผู้เล่นใกล้เคียง
    if (typeof onPlayerWalkedOnline === 'function') {
      try { onPlayerWalkedOnline(); } catch (e) {}
    }

    const shop = getShopAt(r, c);
    if (shop) {
      if (shopGuideTarget) shopGuideTarget = null;
      announce("คุณยืนอยู่หน้า" + shop.name + "\n" + shop.desc + "\n\nกด Enter เพื่อเข้าใช้บริการ");
      return;
    }

    // นำทางร้านทีละก้าว — บอกทิศถัดไปหลังเดิน
    if (shopGuideTarget) {
      if (r === shopGuideTarget.row && c === shopGuideTarget.col) {
        var nm = shopGuideTarget.name;
        shopGuideTarget = null;
        announce("ถึง" + nm + "แล้ว\nกด Enter เพื่อเปิด");
        if (typeof speakOnly === 'function') speakOnly("ถึง" + nm + "แล้ว กด Enter เพื่อเปิด");
        return;
      }
      var next = nextStepToward(r, c, shopGuideTarget.row, shopGuideTarget.col);
      announce("ไป" + shopGuideTarget.name + "\nก้าวถัดไป: " + next.label + "\nเหลือ " + next.dist + " ก้าว");
      if (typeof speakOnly === 'function') speakOnly("ก้าวถัดไป " + next.label + " เหลือ " + next.dist + " ก้าว");
      return;
    }

    // มอนโผล่เองนอกเมือง (~10%) + ช่วงปลอดภัยหลังต่อสู้
    const catchZone = getCatchZone(zone);
    var canEncounter = Date.now() >= (encounterSafeUntil || 0);
    if (catchZone && canEncounter && Math.random() < 0.10) {
      startSearch(true);
      return;
    }

    if (isCityGate(r, c)) {
      announce("คุณกำลังผ่านประตูเมืองหลวง | โซน: " + zone);
    } else if (!inCity && Math.random() < 0.04) {
      // บางครั้งบอกทิศกลับเมืองเมื่ออยู่นอกเมือง
      var next = nextStepToward(r, c, 49, 49);
      announce("โซน: " + zone + "\nทิศกลับเมืองหลวง: " + next.label + " (เหลือประมาณ " + next.dist + " ก้าว)");
    } else {
      announce("");
    }
  } else {
    playEdgeSound();
    announce("ชนขอบแผนที่ ไปต่อไม่ได้");
  }
}

function nextStepToward(fromR, fromC, toR, toC) {
  var dr = toR - fromR;
  var dc = toC - fromC;
  var dist = Math.abs(dr) + Math.abs(dc);
  var label = 'ถึงแล้ว';
  if (Math.abs(dr) >= Math.abs(dc) && dr !== 0) {
    label = dr < 0 ? 'ขึ้น' : 'ลง';
  } else if (dc !== 0) {
    label = dc < 0 ? 'ซ้าย' : 'ขวา';
  } else if (dr !== 0) {
    label = dr < 0 ? 'ขึ้น' : 'ลง';
  }
  return { label: label, dist: dist };
}

function checkCurrentPosition() {
  const zone = getZoneName(r, c);
  const shop = getShopAt(r, c);
  const catchable = getCatchZone(zone) ? "มอนโผล่ได้ตอนเดิน (มีช่วงพักหลังต่อสู้)" : "เขตปลอดภัย (มีร้าน + ลานประลอง)";
  let text = "พิกัด: " + (r+1) + ", " + (c+1) + "\nโซน: " + zone + "\n" + catchable + "\nชัยชนะลานประลอง: " + (playerData.arenaWins || 0);
  if (shopGuideTarget) text += "\nนำทางไป: " + shopGuideTarget.name;
  if (shop) text += "\n\nคุณยืนอยู่หน้า: " + shop.name + "\nกด Enter เพื่อเปิด";
  announce(text);
}

function tryInteract() {
  if (mode !== 'explore') return;
  const shop = getShopAt(r, c);
  if (!shop) {
    announce("ไม่มีอะไรให้โต้ตอบที่นี่\nเดินไปยืนหน้าร้านในเมืองแล้วกด Enter");
    return;
  }
  openShopById(shop.id);
}

// ===== ติดตามร้านในเมือง (ปุ่ม C) =====
var shopTrackIndex = 0;
var SHOP_TRACK_LIST = [
  { row: 48, col: 50, id: 'ball_shop', name: 'ร้านลูกบอล' },
  { row: 50, col: 48, id: 'food_shop', name: 'ร้านอาหารสัตว์' },
  { row: 52, col: 50, id: 'evo_shop', name: 'ร้านหินวิวัฒนาการ' },
  { row: 50, col: 50, id: 'arena', name: 'ลานประลอง' },
  { row: 50, col: 52, id: 'info_center', name: 'ศูนย์ข้อมูล' }
];

function directionHint(fromR, fromC, toR, toC) {
  var dr = toR - fromR;
  var dc = toC - fromC;
  if (dr === 0 && dc === 0) return 'คุณยืนอยู่ตรงนี้แล้ว';
  var parts = [];
  if (dr < 0) parts.push('ขึ้น ' + (-dr) + ' ก้าว');
  if (dr > 0) parts.push('ลง ' + dr + ' ก้าว');
  if (dc < 0) parts.push('ซ้าย ' + (-dc) + ' ก้าว');
  if (dc > 0) parts.push('ขวา ' + dc + ' ก้าว');
  return parts.join(' แล้ว');
}

function trackShops() {
  if (mode !== 'explore') {
    if (typeof returnToExplore === 'function') returnToExplore('');
    else {
      mode = 'explore';
      menuOptions = [];
      if (typeof hideA11yList === 'function') hideA11yList();
    }
  }
  if (!SHOP_TRACK_LIST.length) {
    announce('ยังไม่มีรายการร้าน');
    return;
  }
  var shop = SHOP_TRACK_LIST[shopTrackIndex % SHOP_TRACK_LIST.length];
  shopTrackIndex = (shopTrackIndex + 1) % SHOP_TRACK_LIST.length;

  // เริ่มโหมดนำทางทีละก้าวไปร้านนี้
  shopGuideTarget = { row: shop.row, col: shop.col, name: shop.name };

  var dist = Math.abs(shop.row - r) + Math.abs(shop.col - c);
  var dir = directionHint(r, c, shop.row, shop.col);
  var next = nextStepToward(r, c, shop.row, shop.col);
  var dispR = shop.row + 1;
  var dispC = shop.col + 1;

  var text;
  if (dist === 0) {
    shopGuideTarget = null;
    text = shop.name + '\nคุณยืนอยู่หน้าร้านนี้แล้ว\nพิกัด ' + dispR + ', ' + dispC + '\nกด Enter เพื่อเปิด\n\nกด C อีกครั้งเพื่อร้านถัดไป';
  } else {
    text = 'นำทางไป: ' + shop.name +
      '\nพิกัด: ' + dispR + ', ' + dispC +
      '\nระยะ: ' + dist + ' ก้าว' +
      '\nทิศรวม: ' + dir +
      '\nก้าวถัดไป: ' + next.label +
      '\n\nเดินตามที่บอก แล้วระบบจะบอกก้าวถัดไป\nกด C เพื่อเปลี่ยนร้านเป้าหมาย';
  }
  announce(text, false);
  var speak = (dist === 0)
    ? (shop.name + '. คุณยืนอยู่หน้าร้านนี้แล้ว กด Enter เพื่อเปิด')
    : ('นำทางไป ' + shop.name + '. ระยะ ' + dist + ' ก้าว. ก้าวถัดไป ' + next.label);
  if (typeof speakOnly === 'function') speakOnly(speak);
  if (typeof focusGame === 'function') focusGame();
}
