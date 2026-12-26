// Core 60fps 8-bit Vampire Survivors Game Engine
window.RetroSurvivor = window.RetroSurvivor || {};

(function (RS) {
  const { DATA } = RS;

  class GameEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};

      this.state = 'title'; // title | playing | paused | levelup | chest | gameover | victory
      this.gameSpeed = 1; // 1 | 2 | 3 | 4 | 5
      this.lastFrameTime = 0;
      this.rafId = null;

      this.keys = {};
      this.touchMove = { active: false, startX: 0, startY: 0, curX: 0, curY: 0, dx: 0, dy: 0 };

      this.resetEntities();
      this.bindInputs();
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    resetEntities() {
      this.elapsed = 0;
      this.kills = 0;
      this.runGold = 0;
      this.shakeTime = 0;
      this.shakeMag = 0;
      this.screenFlash = 0;
      this.screenFlashColor = '#ffffff';

      this.player = null;
      this.enemies = [];
      this.projectiles = [];
      this.enemyBullets = [];
      this.slashes = [];
      this.lightnings = [];
      this.chainArcs = [];
      this.arrowRains = [];
      this.hazards = [];
      this.hazardTimer = 2.5;
      this.explosions = [];
      this.gems = [];
      this.pickups = [];
      this.lootDrops = [];
      this.pots = [];
      this.particles = [];
      this.damageTexts = [];
      this.firstLootDropped = false;
      this.levelUpOpen = false;
      this.inventoryOpen = false;
      this.statsOpen = false;
      this.skillsOpen = false;
      this.pendingLevelUps = 0;

      this.spawnTimer = 0;
      this.potTimer = 0;
      this.triggeredEvents = {};
      this.finalBoss = null;
      this.orbitAngle = 0;
      this.bannerText = '';
      this.bannerTimer = 0;
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.viewW = window.innerWidth;
      this.viewH = window.innerHeight;
      // Auto zoom-out on mobile screens so character/enemies fit nicely and field of view is wider!
      const minSide = Math.min(this.viewW, this.viewH);
      this.camZoom = minSide < 700 ? 0.62 : 1.0;
      this.worldViewW = this.viewW / this.camZoom;
      this.worldViewH = this.viewH / this.camZoom;
      this.canvas.width = Math.floor(this.viewW * dpr);
      this.canvas.height = Math.floor(this.viewH * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
    }

    bindInputs() {
      window.addEventListener('keydown', (e) => {
        const k = e.key.toLowerCase();
        this.keys[k] = true;
        if (k === 'escape' || k === 'p') {
          if (this.skillsOpen) {
            this.toggleSkills();
          } else if (this.inventoryOpen) {
            this.toggleInventory();
          } else if (this.statsOpen) {
            this.toggleStats();
          } else if (this.state === 'playing') {
            this.pause();
          } else if (this.state === 'paused') {
            this.resume();
          }
        }
        const canTogglePanel =
          this.state === 'playing' ||
          this.state === 'inventory' ||
          this.state === 'stats' ||
          this.state === 'skills';
        if (k === 'i' && canTogglePanel) {
          this.toggleInventory();
        }
        if (k === 'c' && canTogglePanel) {
          this.toggleStats();
        }
        if (k === 't' && canTogglePanel) {
          this.toggleSkills();
        }
        if (k === ',' || k === '<') {
          if (this.state === 'playing') this.changeSpeed(-1);
        }
        if (k === '.' || k === '>') {
          if (this.state === 'playing') this.changeSpeed(1);
        }
        if (this.levelUpOpen) {
          if (k === '1' || k === '2' || k === '3') {
            if (this.callbacks.onLevelUpShortcut) {
              this.callbacks.onLevelUpShortcut(parseInt(k, 10) - 1);
            }
          }
        }
      });
      window.addEventListener('keyup', (e) => {
        this.keys[e.key.toLowerCase()] = false;
      });

      // Touch drag joystick for mobile/tablet
      this.canvas.addEventListener('touchstart', (e) => {
        if (this.state !== 'playing') return;
        e.preventDefault();
        const t = e.touches[0];
        this.touchMove.active = true;
        this.touchMove.startX = t.clientX;
        this.touchMove.startY = t.clientY;
        this.touchMove.curX = t.clientX;
        this.touchMove.curY = t.clientY;
        this.touchMove.dx = 0;
        this.touchMove.dy = 0;
      }, { passive: false });

      this.canvas.addEventListener('touchmove', (e) => {
        if (!this.touchMove.active) return;
        e.preventDefault();
        const t = e.touches[0];
        this.touchMove.curX = t.clientX;
        this.touchMove.curY = t.clientY;
        const dx = t.clientX - this.touchMove.startX;
        const dy = t.clientY - this.touchMove.startY;
        const len = Math.hypot(dx, dy);
        if (len > 8) {
          this.touchMove.dx = dx / len;
          this.touchMove.dy = dy / len;
        }
      }, { passive: false });

      this.canvas.addEventListener('touchend', () => {
        this.touchMove.active = false;
        this.touchMove.dx = 0;
        this.touchMove.dy = 0;
      });
    }

    startRun(charId, stageId = 1) {
      const charDef = DATA.CHARACTERS.find((c) => c.id === charId) || DATA.CHARACTERS[0];
      const stageDef = DATA.STAGES.find((s) => s.id === stageId) || DATA.STAGES[0];
      const up = RS.save.data.upgrades;

      this.resetEntities();
      this.stage = stageDef;

      const maxHp = charDef.maxHp + (up.hp || 0) * 20;
      const startLv = Math.max(1, RS.save.data.clearLevel || 1);
      this.player = {
        charDef,
        x: 0,
        y: 0,
        facingX: 1,
        facingY: 0,
        flipX: false,
        hp: maxHp,
        maxHp,
        baseMaxHp: maxHp,
        baseSpeed: charDef.speed * (1 + (up.speed || 0) * 0.06),
        baseMight: charDef.might * (1 + (up.might || 0) * 0.08),
        baseAtkSpeed: (1 / (charDef.cooldown || 1)) + (up.atkSpeed || 0) * 0.08,
        baseMagnet: 72,
        expMult: 1 + (up.exp || 0) * 0.15,
        baseLifesteal: (up.lifesteal || 0) * 1.5,
        baseCrit: charDef.crit + (up.crit || 0) * 0.04,
        baseCritDmg: 1.8 + (up.critDmg || 0) * 0.15,
        greedMult: 1 + (up.greed || 0) * 0.2,
        level: startLv,
        exp: 0,
        expNext: this.getExpNext(startLv),
        invuln: 0,
        flashTimer: 0,
        animTimer: 0,
        animFrame: 0,
        radius: 14,
        weapons: {}, // id -> { level, evolved: bool, evolvedId: string|null, cdTimer: number }
        passives: {},
        skillPoints: startLv - 1,
        masteryLevel: 0,
        statPoints: (startLv - 1) * 3,
        allocatedStats: { hp: 0, might: 0, atkSpeed: 0, speed: 0, crit: 0, cooldown: 0 },
        equipment: JSON.parse(JSON.stringify(RS.save.data.equipment || { weapon: null, armor: null, gloves: null, amulet: null, ring1: null, ring2: null })),
        inventory: [], // max 20 Diablo-style loot items
        regenTimer: 0,
      };

      this.addWeapon(charDef.startWeapon);

      // Apply pre-allocated Start Build (Skills & Stats from Clear Level!)
      const sb = RS.save.data.startBuild;
      if (sb) {
        let spentSk = 0;
        // Tier 1 first, then Tier 2 so prerequisites always resolve cleanly
        DATA.SKILL_TREE.forEach((br) => {
          br.nodes.forEach((node) => {
            const pts = (sb.skills && sb.skills[node.id]) || 0;
            for (let k = 0; k < pts && spentSk < startLv - 1; k++) {
              this.addWeapon(node.id, true);
              spentSk++;
            }
          });
        });
        const mPts = Math.min(sb.mastery || 0, Math.max(0, (startLv - 1) - spentSk));
        this.player.masteryLevel = mPts;
        spentSk += mPts;
        this.player.skillPoints = Math.max(0, (startLv - 1) - spentSk);

        let spentSt = 0;
        const maxSt = (startLv - 1) * 3;
        Object.keys(this.player.allocatedStats).forEach((stKey) => {
          const want = (sb.stats && sb.stats[stKey]) || 0;
          const take = Math.min(want, Math.max(0, maxSt - spentSt));
          this.player.allocatedStats[stKey] = take;
          spentSt += take;
        });
        this.player.statPoints = Math.max(0, maxSt - spentSt);
      }

      this.recalcMaxHp();
      this.player.hp = this.player.maxHp;

      this.state = 'playing';
      RS.audio.startBgm(stageDef.id >= 2 ? 'boss' : 'field');
      this.showBanner(`${stageDef.name} (${stageDef.badge}) 시작!`);

      if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(this);

      this.lastFrameTime = performance.now();
      if (!this.rafId) {
        this.loop(this.lastFrameTime);
      }
    }

    pause() {
      if (this.state !== 'playing') return;
      this.state = 'paused';
      if (this.callbacks.onPauseChange) this.callbacks.onPauseChange(true);
    }

    resume() {
      if (this.state !== 'paused' && this.state !== 'levelup' && this.state !== 'chest' && this.state !== 'inventory' && this.state !== 'stats' && this.state !== 'skills' && this.state !== 'guide') return;
      this.state = 'playing';
      this.inventoryOpen = false;
      this.statsOpen = false;
      this.skillsOpen = false;
      this.lastFrameTime = performance.now();
      if (this.callbacks.onPauseChange) this.callbacks.onPauseChange(false);
      if (this.callbacks.onInventoryToggle) this.callbacks.onInventoryToggle(false, this);
      if (this.callbacks.onStatsToggle) this.callbacks.onStatsToggle(false, this);
      if (this.callbacks.onSkillsToggle) this.callbacks.onSkillsToggle(false, this);
    }

    stopToTitle() {
      this.state = 'title';
      this.inventoryOpen = false;
      this.statsOpen = false;
      this.skillsOpen = false;
      this.levelUpOpen = false;
      RS.audio.stopBgm();
    }

    changeSpeed(delta) {
      const next = Math.max(1, Math.min(5, this.gameSpeed + delta));
      if (next === this.gameSpeed) return this.gameSpeed;
      this.gameSpeed = next;
      RS.audio.playClick();
      if (this.callbacks.onSpeedChange) this.callbacks.onSpeedChange(this.gameSpeed);
      return this.gameSpeed;
    }

    closeOtherPanels(except) {
      if (except !== 'inventory' && this.inventoryOpen) {
        this.inventoryOpen = false;
        if (this.state === 'inventory') {
          this.state = 'playing';
          this.lastFrameTime = performance.now();
        }
        if (this.callbacks.onInventoryToggle) this.callbacks.onInventoryToggle(false, this);
      }
      if (except !== 'stats' && this.statsOpen) {
        this.statsOpen = false;
        if (this.state === 'stats') {
          this.state = 'playing';
          this.lastFrameTime = performance.now();
        }
        if (this.callbacks.onStatsToggle) this.callbacks.onStatsToggle(false, this);
      }
      if (except !== 'skills' && this.skillsOpen) {
        this.skillsOpen = false;
        if (this.state === 'skills') {
          this.state = 'playing';
          this.lastFrameTime = performance.now();
        }
        if (this.callbacks.onSkillsToggle) this.callbacks.onSkillsToggle(false, this);
      }
    }

    toggleInventory() {
      if (!this.inventoryOpen) {
        this.closeOtherPanels('inventory');
        if (this.state !== 'playing') return;
        this.inventoryOpen = true;
        const shouldPause = RS.save.data.pauseOnInventory !== false;
        if (shouldPause) {
          this.state = 'inventory';
        }
        RS.audio.playClick();
        if (this.callbacks.onInventoryToggle) this.callbacks.onInventoryToggle(true, this);
      } else {
        this.inventoryOpen = false;
        if (this.state === 'inventory') {
          this.state = 'playing';
          this.lastFrameTime = performance.now();
        }
        RS.audio.playClick();
        if (this.callbacks.onInventoryToggle) this.callbacks.onInventoryToggle(false, this);
      }
    }

    syncInventoryPauseMode() {
      if (!this.inventoryOpen) return;
      const shouldPause = RS.save.data.pauseOnInventory !== false;
      if (shouldPause && this.state === 'playing') {
        this.state = 'inventory';
      } else if (!shouldPause && this.state === 'inventory') {
        this.state = 'playing';
        this.lastFrameTime = performance.now();
      }
    }

    toggleStats() {
      if (!this.statsOpen) {
        this.closeOtherPanels('stats');
        if (this.state !== 'playing') return;
        this.statsOpen = true;
        const shouldPause = RS.save.data.pauseOnStats !== false;
        if (shouldPause) {
          this.state = 'stats';
        }
        RS.audio.playClick();
        if (this.callbacks.onStatsToggle) this.callbacks.onStatsToggle(true, this);
      } else {
        this.statsOpen = false;
        if (this.state === 'stats') {
          this.state = 'playing';
          this.lastFrameTime = performance.now();
        }
        RS.audio.playClick();
        if (this.callbacks.onStatsToggle) this.callbacks.onStatsToggle(false, this);
      }
    }

    syncStatsPauseMode() {
      if (!this.statsOpen) return;
      const shouldPause = RS.save.data.pauseOnStats !== false;
      if (shouldPause && this.state === 'playing') {
        this.state = 'stats';
      } else if (!shouldPause && this.state === 'stats') {
        this.state = 'playing';
        this.lastFrameTime = performance.now();
      }
    }

    allocateStat(statId, amount = 1) {
      const p = this.player;
      if (!p || p.statPoints <= 0) return false;
      const spend = Math.min(amount, p.statPoints);
      if (spend <= 0) return false;
      p.statPoints -= spend;
      p.allocatedStats[statId] = (p.allocatedStats[statId] || 0) + spend;
      if (statId === 'hp') {
        this.recalcMaxHp();
      }
      RS.audio.playClick();
      if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(this);
      return true;
    }

    resetAllocatedStats() {
      const p = this.player;
      if (!p) return false;
      let refunded = 0;
      for (const k in p.allocatedStats) {
        refunded += p.allocatedStats[k] || 0;
        p.allocatedStats[k] = 0;
      }
      if (refunded <= 0) return false;
      p.statPoints += refunded;
      this.recalcMaxHp();
      RS.audio.playClick();
      if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(this);
      return true;
    }

    // --- T-KEY SKILL TREE ---
    toggleSkills() {
      if (!this.skillsOpen) {
        this.closeOtherPanels('skills');
        if (this.state !== 'playing') return;
        this.skillsOpen = true;
        const shouldPause = RS.save.data.pauseOnSkills !== false;
        if (shouldPause) {
          this.state = 'skills';
        }
        RS.audio.playClick();
        if (this.callbacks.onSkillsToggle) this.callbacks.onSkillsToggle(true, this);
      } else {
        this.skillsOpen = false;
        if (this.state === 'skills') {
          this.state = 'playing';
          this.lastFrameTime = performance.now();
        }
        RS.audio.playClick();
        if (this.callbacks.onSkillsToggle) this.callbacks.onSkillsToggle(false, this);
      }
    }

    syncSkillsPauseMode() {
      if (!this.skillsOpen) return;
      const shouldPause = RS.save.data.pauseOnSkills !== false;
      if (shouldPause && this.state === 'playing') {
        this.state = 'skills';
      } else if (!shouldPause && this.state === 'skills') {
        this.state = 'playing';
        this.lastFrameTime = performance.now();
      }
    }

    isSkillUnlocked(skillId) {
      for (const b of DATA.SKILL_TREE) {
        for (const node of b.nodes) {
          if (node.id === skillId) {
            if (!node.reqId) return true;
            const reqW = this.player.weapons[node.reqId];
            return !!(reqW && reqW.level >= node.reqLv);
          }
        }
      }
      return true;
    }

    spendSkillPoint(skillId) {
      const p = this.player;
      if (!p || p.skillPoints <= 0) return false;
      if (skillId === 'mastery') {
        p.skillPoints--;
        p.masteryLevel++;
        RS.audio.playClick();
        if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(this);
        return true;
      }
      if (!this.isSkillUnlocked(skillId)) return false;
      const def = DATA.WEAPONS[skillId];
      if (!def) return false;
      const owned = p.weapons[skillId];
      if (owned && (owned.evolved || owned.level >= def.maxLevel)) return false;
      p.skillPoints--;
      const evo = this.addWeapon(skillId);
      if (!evo) RS.audio.playClick();
      if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(this);
      return true;
    }

    // --- EQUIPMENT BONUS AGGREGATION ---
    getEquipBonus(statKey) {
      if (!this.player || !this.player.equipment) return 0;
      let sum = 0;
      for (const slot in this.player.equipment) {
        const item = this.player.equipment[slot];
        if (item && item.stats && item.stats[statKey]) {
          sum += item.stats[statKey];
        }
      }
      return sum;
    }

    recalcMaxHp() {
      const p = this.player;
      const oldMax = p.maxHp;
      const statHp = (p.allocatedStats.hp || 0) * 12;
      const equipHp = this.getEquipBonus('maxHp');
      p.maxHp = p.baseMaxHp + statHp + equipHp;
      if (p.maxHp > oldMax) {
        p.hp = Math.min(p.maxHp, p.hp + (p.maxHp - oldMax));
      } else if (p.hp > p.maxHp) {
        p.hp = p.maxHp;
      }
    }

    equipItem(uid, targetSlot = null) {
      const p = this.player;
      const idx = p.inventory.findIndex((it) => it.uid === uid);
      if (idx === -1) return null;
      const item = p.inventory[idx];

      let destSlot = item.slot;
      if (item.slot === 'ring') {
        if (targetSlot === 'ring1' || targetSlot === 'ring2') {
          destSlot = targetSlot;
        } else if (!p.equipment.ring1) {
          destSlot = 'ring1';
        } else if (!p.equipment.ring2) {
          destSlot = 'ring2';
        } else {
          destSlot = 'ring1';
        }
      }

      const prev = p.equipment[destSlot];
      p.inventory.splice(idx, 1);
      if (prev) p.inventory.splice(idx, 0, prev);
      p.equipment[destSlot] = item;
      RS.save.setEquipment(p.equipment);
      this.recalcMaxHp();
      RS.audio.playEquip();
      if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(this);
      return destSlot;
    }

    isUpgradeItem(item) {
      if (!item || !this.player) return false;
      const eq = this.player.equipment;
      const ilv = RS.loot.getItemLevel(item);
      if (item.slot === 'ring') {
        if (!eq.ring1 || !eq.ring2) return true;
        const minRingIlv = Math.min(RS.loot.getItemLevel(eq.ring1), RS.loot.getItemLevel(eq.ring2));
        return ilv > minRingIlv;
      }
      const cur = eq[item.slot];
      if (!cur) return true;
      return ilv > RS.loot.getItemLevel(cur);
    }

    hasBetterGearInBag() {
      if (!this.player || !this.player.inventory) return false;
      return this.player.inventory.some((it) => this.isUpgradeItem(it));
    }

    autoEquipBestGear() {
      const p = this.player;
      if (!p || !p.inventory || p.inventory.length === 0) return 0;
      let equippedCount = 0;
      let changed = true;
      while (changed) {
        changed = false;
        // Find best upgrade candidate in bag
        let bestItem = null;
        let bestGain = 0;
        let bestSlot = null;
        for (let i = 0; i < p.inventory.length; i++) {
          const it = p.inventory[i];
          const ilv = RS.loot.getItemLevel(it);
          if (it.slot === 'ring') {
            if (!p.equipment.ring1) {
              if (ilv > bestGain) { bestGain = ilv; bestItem = it; bestSlot = 'ring1'; }
            } else if (!p.equipment.ring2) {
              if (ilv > bestGain) { bestGain = ilv; bestItem = it; bestSlot = 'ring2'; }
            } else {
              const r1 = RS.loot.getItemLevel(p.equipment.ring1);
              const r2 = RS.loot.getItemLevel(p.equipment.ring2);
              const target = r1 <= r2 ? 'ring1' : 'ring2';
              const diff = ilv - Math.min(r1, r2);
              if (diff > bestGain) { bestGain = diff; bestItem = it; bestSlot = target; }
            }
          } else {
            const cur = p.equipment[it.slot];
            const diff = cur ? ilv - RS.loot.getItemLevel(cur) : ilv;
            if (diff > bestGain) { bestGain = diff; bestItem = it; bestSlot = it.slot; }
          }
        }
        if (bestItem && bestSlot) {
          this.equipItem(bestItem.uid, bestSlot);
          equippedCount++;
          changed = true;
        }
      }
      return equippedCount;
    }

    triggerGuide(key) {
      if (RS.save.data.beginnerGuide === false) return false;
      const seen = RS.save.data.tutorialSeen || {};
      if (seen[key]) return false;
      if (this.state !== 'playing') return false;
      RS.save.markTutorialSeen(key);
      this.state = 'guide';
      if (this.callbacks.onGuideTrigger) {
        this.callbacks.onGuideTrigger(key, this);
      }
      return true;
    }

    unequipSlot(slot) {
      const p = this.player;
      const item = p.equipment[slot];
      if (!item || p.inventory.length >= 20) return false;
      p.equipment[slot] = null;
      p.inventory.push(item);
      RS.save.setEquipment(p.equipment);
      this.recalcMaxHp();
      RS.audio.playClick();
      if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(this);
      return true;
    }

    sellItem(uid) {
      const p = this.player;
      const idx = p.inventory.findIndex((it) => it.uid === uid);
      if (idx === -1) return false;
      const item = p.inventory[idx];
      p.inventory.splice(idx, 1);
      const gain = Math.round(item.sellGold * this.getGreedMult());
      this.runGold += gain;
      RS.audio.playCoin();
      if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(this);
      return gain;
    }

    sellCheckedRarities() {
      const p = this.player;
      const auto = RS.save.data.autoSell || {};
      let soldCount = 0;
      let totalGold = 0;
      for (let i = p.inventory.length - 1; i >= 0; i--) {
        const it = p.inventory[i];
        if (it.rarity !== 'legendary' && it.rarity !== 'mythic' && auto[it.rarity]) {
          p.inventory.splice(i, 1);
          totalGold += Math.round(it.sellGold * this.getGreedMult());
          soldCount++;
        }
      }
      if (soldCount > 0) {
        this.runGold += totalGold;
        RS.audio.playCoin();
        if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(this);
      }
      return { soldCount, totalGold };
    }

    // --- COMPUTED PLAYER STATS ---
    getMight() {
      const st = (this.player.allocatedStats.might || 0) * 0.04;
      const mas = (this.player.masteryLevel || 0) * 0.08;
      const eq = this.getEquipBonus('might') / 100;
      return this.player.baseMight * (1 + st + mas + eq);
    }

    getAttackSpeedMult() {
      const st = (this.player.allocatedStats.atkSpeed || 0) * 0.04;
      const mas = (this.player.masteryLevel || 0) * 0.04;
      // Convert any legacy 'cooldown' affix on old equipped items into attack speed
      const eq = (this.getEquipBonus('atkSpeed') + this.getEquipBonus('cooldown')) / 100;
      return (this.player.baseAtkSpeed || 1) + st + mas + eq;
    }

    getCooldownMult() {
      // Unified: all skill firing rates scale purely from Attack Speed!
      return Math.max(0.12, 1 / this.getAttackSpeedMult());
    }

    getSpeed() {
      const st = (this.player.allocatedStats.speed || 0) * 0.025;
      const eq = this.getEquipBonus('speed') / 100;
      return this.player.baseSpeed * (1 + st + eq);
    }

    getProjSpeedMult() {
      const st = (this.player.allocatedStats.speed || 0) * 0.02;
      const pLv = this.player.weapons.pierce_shot ? this.player.weapons.pierce_shot.level : 0;
      return 1 + st + pLv * 0.03;
    }

    getPierceChance() {
      const pw = this.player.weapons.pierce_shot;
      if (!pw) return 0;
      if (pw.evolved || pw.level >= 15) return 1.0;
      return RS.getPiercePercent(pw.level) / 100;
    }

    getArrowDamageMult() {
      const pw = this.player.weapons.pierce_shot;
      return (pw && pw.evolved) ? 1.35 : 1.0;
    }

    getArmor() {
      const st = Math.floor((this.player.allocatedStats.hp || 0) * 0.3);
      return st + this.getEquipBonus('armor');
    }

    getMagnetRadius() {
      return this.player.baseMagnet;
    }

    getCritChance() {
      const st = (this.player.allocatedStats.crit || 0) * 0.02;
      const eq = this.getEquipBonus('crit') / 100;
      return Math.min(1.0, this.player.baseCrit + st + eq);
    }

    getCritDamageMult() {
      const st = (this.player.allocatedStats.cooldown || 0) * 0.04;
      const eq = this.getEquipBonus('critDmg') / 100;
      return (this.player.baseCritDmg || 1.8) + st + eq;
    }

    getAreaMult() {
      const st = (this.player.allocatedStats.crit || 0) * 0.015;
      return 1 + st;
    }

    getGreedMult() {
      const stGold = this.stage ? this.stage.goldMult : 1.0;
      return (this.player.greedMult + this.getEquipBonus('greed') / 100) * stGold;
    }

    getLifesteal() {
      const st = (this.player.allocatedStats.cooldown || 0) * 0.4;
      return (this.player.baseLifesteal || 0) + st + this.getEquipBonus('lifesteal');
    }

    // --- WEAPON & PASSIVE MANAGEMENT ---
    addWeapon(id, silent = false) {
      const def = DATA.WEAPONS[id];
      if (!def) return null;
      if (this.player.weapons[id]) {
        const w = this.player.weapons[id];
        if (!w.evolved && w.level < def.maxLevel) {
          w.level++;
          // Auto-evolve immediately upon reaching max level (LV.8)!
          if (w.level >= def.maxLevel && def.evolveTo) {
            const evoDef = this.evolveWeapon(id);
            if (!silent) {
              RS.audio.playEvolution();
              this.showBanner(`★ 스킬 각성! [${evoDef.name}] 업그레이드! ★`);
            }
            return evoDef;
          }
        }
      } else {
        this.player.weapons[id] = { level: 1, evolved: false, evolvedId: null, cdTimer: 0.15 };
      }
      return null;
    }

    addPassive(id) {
      const cur = this.player.passives[id] || 0;
      if (cur < DATA.PASSIVES[id].maxLevel) {
        this.player.passives[id] = cur + 1;
        if (id === 'pendant') {
          this.recalcMaxHp();
        }
      }
    }

    getAvailableEvolutions() {
      const evos = [];
      for (const wId in this.player.weapons) {
        const w = this.player.weapons[wId];
        const def = DATA.WEAPONS[wId];
        if (!w.evolved && w.level >= def.maxLevel && (this.player.passives[def.evolveWith] || 0) >= 1) {
          evos.push({ weaponId: wId, evoDef: DATA.EVOLUTIONS[def.evolveTo] });
        }
      }
      return evos;
    }

    evolveWeapon(weaponId) {
      const w = this.player.weapons[weaponId];
      const def = DATA.WEAPONS[weaponId];
      if (!w || !def) return null;
      w.evolved = true;
      w.evolvedId = def.evolveTo;
      w.cdTimer = 0.05;
      return DATA.EVOLUTIONS[def.evolveTo];
    }

    getLevelUpChoices() {
      const pool = [];
      const weaponCount = Object.keys(this.player.weapons).length;
      const passiveCount = Object.keys(this.player.passives).length;

      // Skills only (Passives removed — replaced by C-key Stat Points!)
      for (const id in DATA.WEAPONS) {
        const def = DATA.WEAPONS[id];
        const owned = this.player.weapons[id];
        if (owned) {
          if (!owned.evolved && owned.level < def.maxLevel) {
            const willEvolve = owned.level === def.maxLevel - 1 && def.evolveTo;
            const evoDef = willEvolve ? DATA.EVOLUTIONS[def.evolveTo] : null;
            pool.push({
              type: 'weapon',
              id,
              name: willEvolve ? `★ ${evoDef.name}` : def.name,
              icon: willEvolve ? evoDef.icon : def.icon,
              nextLevel: owned.level + 1,
              desc: willEvolve ? evoDef.desc : (def.levelUps[owned.level] || def.desc),
              badge: willEvolve ? '★ 최종 업그레이드!' : `LV.${owned.level} → ${owned.level + 1}`,
            });
          }
        } else if (weaponCount < 6) {
          pool.push({
            type: 'weapon',
            id,
            name: def.name,
            icon: def.icon,
            nextLevel: 1,
            desc: def.desc,
            badge: 'NEW 스킬',
          });
        }
      }

      // Shuffle and pick 3
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }

      const choices = pool.slice(0, 3);
      if (choices.length === 0) {
        choices.push(
          { type: 'bonus_stat', id: 'bonus_stat', name: '보너스 스탯 +3', icon: 'icon_ring', desc: '추가 스탯 포인트 3점을 즉시 획득합니다!', badge: '스탯 보너스' },
          { type: 'heal', id: 'heal', name: '구운 고기', icon: 'meat', desc: '체력을 60 회복합니다.', badge: '회복' },
          { type: 'gold', id: 'gold', name: '황금 주머니', icon: 'coin', desc: '골드 50을 즉시 획득합니다.', badge: '보너스' }
        );
      }
      return choices;
    }

    applyLevelUpChoice(choice) {
      if (choice.type === 'weapon') {
        this.addWeapon(choice.id);
      } else if (choice.type === 'bonus_stat') {
        this.player.statPoints += 3;
        RS.audio.playLevelUp();
      } else if (choice.type === 'heal') {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 60);
        RS.audio.playHeal();
      } else if (choice.type === 'gold') {
        this.runGold += 50;
        RS.audio.playCoin();
      }

      if (this.pendingLevelUps > 0) {
        this.pendingLevelUps--;
        this.openLevelUpChoices();
      } else {
        const p = this.player;
        if (p.exp >= p.expNext) {
          this.triggerLevelUp();
        } else {
          this.levelUpOpen = false;
          if (this.state === 'levelup') {
            this.resume();
          }
        }
      }
      if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(this);
    }

    syncLevelUpPauseMode() {
      if (!this.levelUpOpen) return;
      const shouldPause = RS.save.data.pauseOnLevelUp !== false;
      if (shouldPause && this.state === 'playing') {
        this.state = 'levelup';
      } else if (!shouldPause && this.state === 'levelup') {
        this.state = 'playing';
        this.lastFrameTime = performance.now();
      }
    }

    openBossChest() {
      this.state = 'chest';
      RS.audio.playChestFanfare();

      const rewards = [];
      this.player.skillPoints += 2;
      this.player.statPoints += 3;
      rewards.push({
        kind: 'evolution',
        name: '스킬 포인트 +2 · 스탯 포인트 +3',
        icon: 'icon_thousand',
        desc: 'T키(스킬 트리)와 C키(스탯 창)에서 자유롭게 투자하세요!',
        badge: '보스 보상',
      });

      // Bonus gold & heal (1/10 normalized economy)
      const bonusGold = Math.max(1, Math.floor((4 + Math.random() * 5) * this.getGreedMult()));
      this.runGold += bonusGold;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 30);
      rewards.push({
        kind: 'gold',
        name: `황금 보물 +${bonusGold}G`,
        icon: 'coin',
        desc: '체력도 30 회복되었습니다!',
        badge: '보너스',
      });

      if (this.callbacks.onChestOpen) {
        this.callbacks.onChestOpen(rewards);
      }
      if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(this);
    }

    // --- MAIN LOOP (Sub-stepped for accurate 1x~5x speed) ---
    loop(now) {
      this.rafId = requestAnimationFrame((t) => this.loop(t));
      const dt = Math.min((now - this.lastFrameTime) / 1000, 0.04);
      this.lastFrameTime = now;

      if (this.state === 'playing') {
        const steps = this.gameSpeed || 1;
        for (let s = 0; s < steps; s++) {
          if (this.state !== 'playing') break;
          this.update(dt);
        }
      }
      if (this.state !== 'title') {
        this.render();
      }
    }

    update(dt) {
      this.elapsed += dt;
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.screenFlash > 0) this.screenFlash = Math.max(0, this.screenFlash - dt * 3);
      if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);

      this.updatePlayer(dt);
      this.updateSpawner(dt);
      this.updateWeapons(dt);
      this.updateProjectiles(dt);
      this.updateEnemies(dt);
      this.updateEnemyBullets(dt);
      this.updateGemsAndPickups(dt);
      this.updateEffects(dt);

      if (this.callbacks.onHudUpdate) {
        this.callbacks.onHudUpdate(this);
      }
    }

    updatePlayer(dt) {
      const p = this.player;
      if (p.invuln > 0) p.invuln -= dt;
      if (p.flashTimer > 0) p.flashTimer -= dt;

      // HP Regen (Equipment regen)
      const totalRegen = this.getEquipBonus('regen');
      if (totalRegen > 0) {
        p.regenTimer += dt;
        if (p.regenTimer >= 1.0) {
          p.regenTimer = 0;
          if (p.hp < p.maxHp) {
            p.hp = Math.min(p.maxHp, p.hp + totalRegen);
          }
        }
      }

      let mx = 0;
      let my = 0;
      if (this.keys['w'] || this.keys['arrowup']) my -= 1;
      if (this.keys['s'] || this.keys['arrowdown']) my += 1;
      if (this.keys['a'] || this.keys['arrowleft']) mx -= 1;
      if (this.keys['d'] || this.keys['arrowright']) mx += 1;

      if (mx === 0 && my === 0 && this.touchMove.active) {
        mx = this.touchMove.dx;
        my = this.touchMove.dy;
      }

      const len = Math.hypot(mx, my);
      if (len > 0) {
        mx /= len;
        my /= len;
        const spd = this.getSpeed();
        p.x += mx * spd * dt;
        p.y += my * spd * dt;
        p.facingX = mx;
        p.facingY = my;
        if (Math.abs(mx) > 0.1) p.flipX = mx < 0;

        p.animTimer += dt;
        if (p.animTimer >= 0.16) {
          p.animTimer = 0;
          p.animFrame = 1 - p.animFrame;
        }
      } else {
        p.animFrame = 0;
      }
    }

    // --- 10-MINUTE WAVE & BOSS SPAWNER ---
    updateSpawner(dt) {
      const t = this.elapsed;

      // Special timed events & Elite Bosses (scaled by Stage)
      const st = this.stage || DATA.STAGES[0];
      const isHard = st.id >= 2;
      const isHell = st.id >= 3;

      // STAGE 3 Hell Mode: Periodic Frost Meteor Hazard Zones!
      if (isHell) {
        this.hazardTimer -= dt;
        if (this.hazardTimer <= 0) {
          this.hazardTimer = Math.max(2.2, 4.2 - (t / 60) * 0.18);
          const count = t > 300 ? 3 : 2;
          for (let h = 0; h < count; h++) {
            const ang = Math.random() * Math.PI * 2;
            const dist = h === 0 ? 45 + Math.random() * 55 : 100 + Math.random() * 140;
            this.hazards.push({
              x: this.player.x + Math.cos(ang) * dist,
              y: this.player.y + Math.sin(ang) * dist,
              radius: 66,
              delay: 1.25,
              maxDelay: 1.25,
              damage: Math.round(32 * st.dmgMult),
            });
          }
        }
      }

      // STAGE 3 Extra Elite Boss Rush at 1:30, 4:30, 7:30 (every 1.5 minutes total!)
      if (isHell && t >= 90 && !this.triggeredEvents.hellBoss1) {
        this.triggeredEvents.hellBoss1 = true;
        this.showBanner('❄ [서리 성채] 엘리트 보스 러시 1파!');
        this.spawnEnemy('kingslime', 0.9);
        this.spawnEnemy('kingslime', 0.95);
      }
      if (t >= 120 && !this.triggeredEvents.ev2m) {
        this.triggeredEvents.ev2m = true;
        this.showBanner(isHell ? '❄ [서리 성채] 다크 나이트 빙결 군단!' : isHard ? '⚠ [심연] 스켈레톤 군단 포위망!' : '⚠ 슬라임 대군 포위망!');
        this.spawnRing(isHell ? 'darkknight' : isHard ? 'skeleton' : 'slime', isHell ? 52 : isHard ? 56 : 48, 360);
      }
      if (t >= 150 && !this.triggeredEvents.boss1) {
        this.triggeredEvents.boss1 = true;
        this.showBanner(isHell ? '👑 [서리 성채] 엘리트 보스 2체 출현!' : isHard ? '👑 [심연] 엘리트 보스 2체 동시 출현!' : '👑 엘리트 보스 [킹 슬라임] 출현!');
        this.spawnEnemy('kingslime', 1.0);
        if (isHard) this.spawnEnemy('kingslime', 1.15);
      }
      if (t >= 240 && !this.triggeredEvents.ev4m) {
        this.triggeredEvents.ev4m = true;
        this.showBanner(isHard ? '⚠ 오크 광전사 돌격대!' : '⚠ 고블린 돌격대 출현!');
        this.spawnRing(isHard ? 'orc' : 'goblin', isHard ? 58 : 52, 390);
      }
      if (t >= 300 && !this.triggeredEvents.boss2) {
        this.triggeredEvents.boss2 = true;
        this.showBanner(isHell ? '👑 [서리 성채] 강화 엘리트 보스 3체 러시!' : isHard ? '👑 [심연] 강화 엘리트 보스 2체 출현!' : '👑 엘리트 보스 [강화 킹 슬라임] 출현!');
        this.spawnEnemy('kingslime', 1.7);
        if (isHard) this.spawnEnemy('kingslime', 1.9);
        if (isHell) this.spawnEnemy('kingslime', 2.0);
      }
      if (t >= 360 && !this.triggeredEvents.ev6m) {
        this.triggeredEvents.ev6m = true;
        this.showBanner(isHard ? '⚠ 다크 나이트 탄막 군단!' : '⚠ 동굴 박쥐 떼 습격!');
        this.spawnRing(isHard ? 'darkknight' : 'bat', isHard ? 48 : 68, 400);
      }
      if (t >= 450 && !this.triggeredEvents.boss3) {
        this.triggeredEvents.boss3 = true;
        this.showBanner(isHell ? '👑 [서리 성채] 대왕 보스 3체 출현!' : '👑 엘리트 보스 [대왕 킹 슬라임] 출현!');
        this.spawnEnemy('kingslime', 2.5);
        if (isHard) this.spawnEnemy('kingslime', 2.8);
        if (isHell) this.spawnEnemy('kingslime', 3.0);
      }
      if (t >= 480 && !this.triggeredEvents.ev8m) {
        this.triggeredEvents.ev8m = true;
        this.showBanner(isHard ? '⚠ 암흑 기사단 총공세!' : '⚠ 오크 군단 총공세!');
        this.spawnRing(isHard ? 'darkknight' : 'orc', isHard ? 58 : 44, 410);
      }
      if (t >= 540 && !this.triggeredEvents.boss4) {
        this.triggeredEvents.boss4 = true;
        this.showBanner('👑 마지막 엘리트 보스 출현!');
        this.spawnEnemy('kingslime', 3.2);
        if (isHard) this.spawnEnemy('kingslime', 3.5);
        if (isHell) this.spawnEnemy('kingslime', 3.8);
      }
      if (t >= DATA.TARGET_TIME && !this.triggeredEvents.finalBoss) {
        this.triggeredEvents.finalBoss = true;
        this.showBanner(isHell ? '❄🔥 최종 보스 [절대영도 서리 황제 드래곤] 강림!' : isHard ? '🔥 최종 보스 [심연의 홍련 드래곤] 강림!' : '🔥 최종 보스 [마왕 레드 드래곤] 강림! 처치하라!');
        RS.audio.startBgm('boss');
        this.triggerShake(0.6, 10);
        this.finalBoss = this.spawnEnemy('dragon', isHell ? 1.35 : isHard ? 1.15 : 1.0);
      }

      // Regular enemy waves (scaled by Stage hordeMult)
      const minute = t / 60;
      const maxEnemies = Math.min(520, Math.round((70 + Math.floor(minute * 44)) * st.hordeMult));
      const spawnInterval = Math.max(0.08, (0.72 - minute * 0.065) / st.hordeMult);

      this.spawnTimer += dt;
      if (this.spawnTimer >= spawnInterval && this.enemies.length < maxEnemies) {
        this.spawnTimer = 0;
        const baseCount = minute > 6 ? 6 : minute > 3 ? 4 : 2;
        const count = Math.round(baseCount * st.hordeMult);
        const hpScale = 1 + minute * (isHard ? 0.34 : 0.22);
        for (let i = 0; i < count; i++) {
          const type = this.pickWaveEnemyType(minute, isHard);
          this.spawnEnemy(type, hpScale);
        }
      }
    }

    pickWaveEnemyType(minute, isHard = false) {
      const r = Math.random();
      if (isHard) {
        if (minute < 1.5) return r < 0.4 ? 'goblin' : r < 0.75 ? 'bat' : 'skeleton';
        if (minute < 3.5) return r < 0.25 ? 'bat' : r < 0.65 ? 'skeleton' : 'orc';
        if (minute < 6.0) return r < 0.3 ? 'skeleton' : r < 0.72 ? 'orc' : 'darkknight';
        return r < 0.42 ? 'orc' : 'darkknight';
      }
      if (minute < 1.2) return r < 0.8 ? 'slime' : 'blueslime';
      if (minute < 2.5) return r < 0.45 ? 'slime' : r < 0.8 ? 'blueslime' : 'goblin';
      if (minute < 4.2) return r < 0.25 ? 'blueslime' : r < 0.6 ? 'goblin' : r < 0.85 ? 'bat' : 'skeleton';
      if (minute < 6.2) return r < 0.2 ? 'goblin' : r < 0.45 ? 'bat' : r < 0.8 ? 'skeleton' : 'orc';
      if (minute < 8.2) return r < 0.2 ? 'bat' : r < 0.45 ? 'skeleton' : r < 0.8 ? 'orc' : 'darkknight';
      return r < 0.2 ? 'skeleton' : r < 0.55 ? 'orc' : 'darkknight';
    }

    spawnEnemy(type, hpScale = 1.0, customX = null, customY = null) {
      const def = DATA.ENEMIES[type];
      const st = this.stage || DATA.STAGES[0];
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.max(this.worldViewW || this.viewW, this.worldViewH || this.viewH) * 0.56 + 60;
      const x = customX !== null ? customX : this.player.x + Math.cos(angle) * dist;
      const y = customY !== null ? customY : this.player.y + Math.sin(angle) * dist;

      const hp = Math.round(def.hp * hpScale * st.hpMult);
      const enemy = {
        type,
        name: def.name,
        sprite: def.sprite,
        x,
        y,
        hp,
        maxHp: hp,
        speed: def.speed * st.spdMult,
        damage: Math.round(def.damage * st.dmgMult),
        exp: Math.round(def.exp * st.expMult),
        radius: def.radius,
        scale: def.scale,
        isBoss: !!def.isBoss,
        isElite: !!def.isElite,
        isFinalBoss: !!def.isFinalBoss,
        flipX: false,
        flashTimer: 0,
        animTimer: Math.random() * 0.3,
        animFrame: 0,
        vx: 0,
        vy: 0,
        freezeTimer: 0,
        burnTimer: 0,
        burnDps: 0,
        burnTick: 0,
        attackTimer: 1.8 + Math.random() * 1.5,
      };
      this.enemies.push(enemy);
      return enemy;
    }

    spawnRing(type, count, radius) {
      const hpScale = 1 + (this.elapsed / 60) * 0.18;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        this.spawnEnemy(type, hpScale, this.player.x + Math.cos(a) * radius, this.player.y + Math.sin(a) * radius);
      }
    }

    spawnPot() {
      const angle = Math.random() * Math.PI * 2;
      const dist = 260 + Math.random() * 480;
      this.pots.push({
        x: this.player.x + Math.cos(angle) * dist,
        y: this.player.y + Math.sin(angle) * dist,
        hp: 15,
        radius: 16,
      });
    }

    // --- ARCHER WEAPON FIRING LOGIC ---
    updateWeapons(dt) {
      const p = this.player;
      const cdMult = this.getCooldownMult();

      for (const id in p.weapons) {
        if (id === 'pierce_shot') continue; // Passive pierce mastery applies to all arrow skills!
        const w = p.weapons[id];
        w.cdTimer -= dt;
        if (w.cdTimer <= 0) {
          this.fireWeapon(id, w, cdMult);
        }
      }
    }

    fireWeapon(id, w, cdMult) {
      const p = this.player;
      const might = this.getMight() * this.getArrowDamageMult();
      const area = this.getAreaMult();
      const projSpd = this.getProjSpeedMult();
      const pierceChance = this.getPierceChance();
      const lv = w.level;

      const nearest = this.findNearestEnemies(5);
      const aimTarget = nearest[0];
      const baseAng = aimTarget
        ? Math.atan2(aimTarget.y - p.y, aimTarget.x - p.x)
        : Math.atan2(p.facingY, p.facingX);

      if (id === 'multi_shot') {
        const baseCd = w.evolved ? 0.30 : Math.max(0.42, 0.92 - lv * 0.034);
        w.cdTimer = baseCd * cdMult;
        const count = w.evolved ? 13 : Math.min(10, 1 + Math.floor((lv - 1) * 0.72));
        const dmg = (w.evolved ? 42 : 16 + lv * 3.2) * might;
        const spread = w.evolved ? 0.095 : 0.12;

        RS.audio.playBow();
        for (let i = 0; i < count; i++) {
          const ang = baseAng + (i - (count - 1) / 2) * spread;
          this.projectiles.push({
            kind: w.evolved ? 'thousand_arrow' : 'multi_arrow',
            x: p.x,
            y: p.y,
            vx: Math.cos(ang) * (w.evolved ? 660 : 530) * projSpd,
            vy: Math.sin(ang) * (w.evolved ? 660 : 530) * projSpd,
            angle: ang,
            damage: dmg,
            radius: pierceChance >= 0.5 ? 9 : 7,
            pierceChance,
            life: 1.45,
            hitIds: new Set(),
            color: w.evolved ? '#4ee8ff' : '#ffd93b',
          });
        }
      } else if (id === 'ice_arrow') {
        const baseCd = w.evolved ? 0.58 : Math.max(0.75, 1.45 - lv * 0.048);
        w.cdTimer = baseCd * cdMult;
        const count = w.evolved ? 6 : Math.min(5, 1 + Math.floor(lv / 3));
        const dmg = (w.evolved ? 64 : 18 + lv * 4.2) * might;
        const freezeDur = w.evolved ? 3.8 : 2.0 + lv * 0.14;
        const splashR = (w.evolved ? 92 : lv >= 3 ? 44 + lv * 3.2 : 0) * area;

        RS.audio.playBow();
        for (let i = 0; i < count; i++) {
          const t = nearest[i % Math.max(1, nearest.length)];
          const ang = t
            ? Math.atan2(t.y - p.y, t.x - p.x) + (i > 0 && nearest.length === 1 ? (i - 1) * 0.2 : 0)
            : baseAng + (i - (count - 1) / 2) * 0.2;
          this.projectiles.push({
            kind: w.evolved ? 'blizzard_arrow' : 'ice_arrow',
            x: p.x,
            y: p.y,
            vx: Math.cos(ang) * 490 * projSpd,
            vy: Math.sin(ang) * 490 * projSpd,
            angle: ang,
            damage: dmg,
            freezeDur,
            splashRadius: splashR,
            radius: w.evolved ? 11 : 8,
            pierceChance,
            life: 1.55,
            hitIds: new Set(),
            color: '#4ee8ff',
          });
        }
      } else if (id === 'fire_arrow') {
        const baseCd = w.evolved ? 0.65 : Math.max(0.85, 1.6 - lv * 0.05);
        w.cdTimer = baseCd * cdMult;
        const count = w.evolved ? 5 : Math.min(5, 1 + Math.floor(lv / 3));
        const dmg = (w.evolved ? 82 : 22 + lv * 5.0) * might;
        const boomR = (w.evolved ? 105 : 50 + lv * 4.0) * area;
        const burnDps = (w.evolved ? 34 : 8 + lv * 2.2) * might;

        RS.audio.playFireball();
        for (let i = 0; i < count; i++) {
          const t = nearest[i % Math.max(1, nearest.length)];
          const ang = t
            ? Math.atan2(t.y - p.y, t.x - p.x) + (i > 0 && nearest.length === 1 ? (i - 1) * 0.22 : 0)
            : baseAng + (i - (count - 1) / 2) * 0.22;
          this.projectiles.push({
            kind: w.evolved ? 'phoenix_arrow' : 'fire_arrow',
            x: p.x,
            y: p.y,
            vx: Math.cos(ang) * (w.evolved ? 530 : 460) * projSpd,
            vy: Math.sin(ang) * (w.evolved ? 530 : 460) * projSpd,
            angle: ang,
            damage: dmg,
            boomRadius: boomR,
            burnDps,
            radius: w.evolved ? 12 : 9,
            pierceChance,
            life: 1.55,
            hitIds: new Set(),
            color: w.evolved ? '#ff3b3b' : '#ff8826',
          });
        }
      } else if (id === 'lightning_arrow') {
        const baseCd = w.evolved ? 0.56 : Math.max(0.75, 1.45 - lv * 0.048);
        w.cdTimer = baseCd * cdMult;
        const count = w.evolved ? 5 : Math.min(4, 1 + Math.floor(lv / 4));
        const dmg = (w.evolved ? 68 : 20 + lv * 4.5) * might;
        const chains = w.evolved ? 8 : Math.min(7, 2 + Math.floor(lv * 0.4));
        const chainRange = (w.evolved ? 235 : 145 + lv * 6.5) * area;

        RS.audio.playThunder();
        for (let i = 0; i < count; i++) {
          const t = nearest[i % Math.max(1, nearest.length)];
          const ang = t
            ? Math.atan2(t.y - p.y, t.x - p.x) + (i > 0 && nearest.length === 1 ? (i - 1) * 0.2 : 0)
            : baseAng + (i - (count - 1) / 2) * 0.2;
          this.projectiles.push({
            kind: w.evolved ? 'tempest_arrow' : 'elec_arrow',
            x: p.x,
            y: p.y,
            vx: Math.cos(ang) * 590 * projSpd,
            vy: Math.sin(ang) * 590 * projSpd,
            angle: ang,
            damage: dmg,
            chains,
            chainRange,
            radius: 8,
            pierceChance,
            life: 1.45,
            hitIds: new Set(),
            color: w.evolved ? '#66f0ff' : '#ffe44d',
          });
        }
      } else if (id === 'power_shot') {
        const baseCd = w.evolved ? 1.15 : Math.max(1.35, 2.35 - lv * 0.065);
        w.cdTimer = baseCd * cdMult;
        const dmg = (w.evolved ? 290 : 48 + lv * 11) * might;
        // 3x normal arrow width (normal arrow radius is 7 -> 21, evolved 28!)
        const rad = (w.evolved ? 28 : 21) * area;

        // Prioritize Boss enemies if any boss is present!
        let bossTarget = null;
        let bestBossD = 900 * 900;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (e.isBoss && e.hp > 0) {
            const d2 = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
            if (d2 < bestBossD) {
              bestBossD = d2;
              bossTarget = e;
            }
          }
        }
        const target = bossTarget || aimTarget;
        const ang = target
          ? Math.atan2(target.y - p.y, target.x - p.x)
          : Math.atan2(p.facingY, p.facingX);

        RS.audio.playBow();
        this.projectiles.push({
          kind: w.evolved ? 'godslayer_arrow' : 'power_arrow',
          x: p.x,
          y: p.y,
          vx: Math.cos(ang) * (w.evolved ? 860 : 740) * projSpd,
          vy: Math.sin(ang) * (w.evolved ? 860 : 740) * projSpd,
          angle: ang,
          damage: dmg,
          bossBonus: w.evolved ? 1.35 : 1.15,
          radius: rad,
          pierceChance: 1.0, // Always 100% pierce from LV.1!
          life: 1.4,
          hitIds: new Set(),
          color: w.evolved ? '#ff55cc' : '#ff6622',
        });
      } else if (id === 'arrow_rain') {
        const baseCd = w.evolved ? 1.4 : Math.max(1.65, 3.0 - lv * 0.09);
        w.cdTimer = baseCd * cdMult;
        const zones = w.evolved ? 6 : Math.min(5, 1 + Math.floor(lv / 3));
        const dmg = (w.evolved ? 56 : 16 + lv * 3.6) * might;
        const rad = (w.evolved ? 122 : 66 + lv * 4.0) * area;

        const visible = this.enemies.filter(
          (e) => Math.abs(e.x - p.x) < (this.worldViewW || this.viewW) * 0.5 && Math.abs(e.y - p.y) < (this.worldViewH || this.viewH) * 0.5
        );
        RS.audio.playBow();
        for (let i = 0; i < zones; i++) {
          let tx, ty;
          if (visible.length > 0) {
            const pick = visible[Math.floor(Math.random() * visible.length)];
            tx = pick.x + (Math.random() - 0.5) * 30;
            ty = pick.y + (Math.random() - 0.5) * 30;
          } else {
            const a = Math.random() * Math.PI * 2;
            tx = p.x + Math.cos(a) * 140;
            ty = p.y + Math.sin(a) * 140;
          }
          this.arrowRains.push({
            x: tx,
            y: ty,
            radius: rad,
            damage: dmg,
            evolved: w.evolved,
            life: w.evolved ? 1.9 : 1.35,
            maxLife: w.evolved ? 1.9 : 1.35,
            tickTimer: 0,
            drops: [],
          });
        }
      }
    }

    triggerChainLightning(startEnemy, damage, maxJumps, range, evolved) {
      const hit = new Set([startEnemy]);
      let curr = startEnemy;
      for (let j = 0; j < maxJumps; j++) {
        let next = null;
        let bestD = range * range;
        for (let i = 0; i < this.enemies.length; i++) {
          const cand = this.enemies[i];
          if (hit.has(cand) || cand.hp <= 0) continue;
          const d2 = (cand.x - curr.x) ** 2 + (cand.y - curr.y) ** 2;
          if (d2 < bestD) {
            bestD = d2;
            next = cand;
          }
        }
        if (!next) break;
        hit.add(next);
        this.chainArcs.push({
          x1: curr.x,
          y1: curr.y,
          x2: next.x,
          y2: next.y,
          life: 0.22,
          maxLife: 0.22,
          color: evolved ? '#4ee8ff' : '#ffe44d',
        });
        this.damageEnemy(next, damage * 0.82, 40, curr.x, curr.y);
        curr = next;
      }
    }

    findNearestEnemies(limit) {
      const p = this.player;
      const list = this.enemies
        .map((e) => ({ e, d: (e.x - p.x) ** 2 + (e.y - p.y) ** 2 }))
        .filter((item) => item.d < 620 * 620);
      list.sort((a, b) => a.d - b.d);
      return list.slice(0, limit).map((item) => item.e);
    }

    damageArea(cx, cy, radius, damage, knockback = 80) {
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (Math.hypot(e.x - cx, e.y - cy) <= radius + e.radius) {
          this.damageEnemy(e, damage, knockback, cx, cy);
        }
      }
      for (let i = this.pots.length - 1; i >= 0; i--) {
        const pot = this.pots[i];
        if (Math.hypot(pot.x - cx, pot.y - cy) <= radius + pot.radius) {
          this.breakPot(i);
        }
      }
    }

    damageEnemy(e, rawDamage, knockback = 70, srcX = null, srcY = null) {
      if (e.hp <= 0) return;
      const isCrit = Math.random() < this.getCritChance();
      const critMult = isCrit ? this.getCritDamageMult() : 1;
      const dmg = Math.max(1, Math.round(rawDamage * critMult * (0.92 + Math.random() * 0.16)));

      e.hp -= dmg;
      e.flashTimer = 0.1;

      // Lifesteal (Permanent upgrade + Equipment affixes)
      const ls = this.getLifesteal();
      if (ls > 0 && this.player.hp < this.player.maxHp) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + dmg * (ls / 100));
      }

      if (isCrit) RS.audio.playCrit();
      else RS.audio.playHit();

      // Knockback (bosses resist most knockback)
      const kbFactor = e.isBoss ? 0.12 : 1.0;
      const fx = srcX !== null ? srcX : this.player.x;
      const fy = srcY !== null ? srcY : this.player.y;
      const ang = Math.atan2(e.y - fy, e.x - fx);
      e.vx += Math.cos(ang) * knockback * kbFactor;
      e.vy += Math.sin(ang) * knockback * kbFactor;

      // Floating damage number
      if (this.damageTexts.length < 90) {
        this.damageTexts.push({
          x: e.x + (Math.random() - 0.5) * 14,
          y: e.y - e.radius,
          text: isCrit ? `${dmg}!` : `${dmg}`,
          color: isCrit ? '#ffd93b' : '#ffffff',
          scale: isCrit ? 1.3 : 1.0,
          life: 0.55,
          vy: -42,
        });
      }

      if (e.hp <= 0) {
        this.killEnemy(e);
      }
    }

    killEnemy(e) {
      const idx = this.enemies.indexOf(e);
      if (idx !== -1) this.enemies.splice(idx, 1);
      this.kills++;
      RS.audio.playEnemyDie();

      // Death pixel burst particles
      const col = e.isFinalBoss ? '#ff3b3b' : e.isBoss ? '#ffd93b' : '#ffffff';
      const pCount = e.isBoss ? 24 : 6;
      for (let i = 0; i < pCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * (e.isBoss ? 180 : 90);
        this.particles.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: e.isBoss ? 6 : 4,
          color: col,
          life: 0.35 + Math.random() * 0.25,
        });
      }

      if (e.isFinalBoss) {
        this.finalBoss = null;
        this.triggerVictory();
        return;
      }

      if (e.isElite) {
        // Grant EXP immediately + Drop Treasure Chest + 2 Rare/Legendary/Mythic gear + Auto-trigger Magnet!
        const allowMythic = !!(this.stage && this.stage.allowMythic);
        this.gainExp(e.exp);
        RS.audio.playGem();
        this.pickups.push({ kind: 'chest', x: e.x, y: e.y, radius: 20, bob: 0 });
        this.spawnLootDrop(e.x - 32, e.y + 12, allowMythic ? 'legendary' : 'rare', true);
        const secondRar = allowMythic && Math.random() < 0.25 ? 'mythic' : (Math.random() < 0.45 ? 'legendary' : 'rare');
        this.spawnLootDrop(e.x + 32, e.y + 12, secondRar, true);
        // Auto-activate global magnet immediately on boss kill (Chest + Coins + All Loot)!
        RS.audio.playMagnet();
        this.gems.forEach((g) => (g.magnetized = true));
        this.pickups.forEach((item) => {
          if (item.kind === 'coin' || item.kind === 'chest') item.magnetized = true;
        });
        this.lootDrops.forEach((d) => (d.magnetized = true));
        this.triggerShake(0.3, 7);
        this.showBanner('✨ 보스 처치! 보물상자 & 전체 전리품 자동 흡수!');
      } else {
        // Grant EXP immediately on kill (no need to run around picking up gems!)
        this.gainExp(e.exp);
        RS.audio.playGem();
        // Small chance for coin (1/10 normalized economy)
        if (Math.random() < 0.02) {
          this.pickups.push({ kind: 'coin', x: e.x + 8, y: e.y, value: 1, radius: 14, bob: 0 });
        }
        // Diablo-style gear drop (1/10 normalized: 0.45% base × Stage lootMult, Common~Rare only!)
        const lootChance = 0.0045 * (this.stage ? this.stage.lootMult : 1.0);
        if (Math.random() < lootChance) {
          this.spawnLootDrop(e.x, e.y - 6, null, false);
        }
      }
    }

    spawnLootDrop(x, y, forcedMinRarity = null, isBossDrop = false) {
      if (this.lootDrops.length > 24) this.lootDrops.shift();
      const legBonus = this.stage ? this.stage.legBonus : 0;
      const allowMythic = isBossDrop && !!(this.stage && this.stage.allowMythic);
      const item = RS.loot.generate(this.elapsed / 60, forcedMinRarity, legBonus, allowMythic, isBossDrop);
      this.lootDrops.push({ x, y, item, bob: Math.random() * 6, radius: 20 });
      RS.audio.playLootDrop(item.rarity);
      if (item.rarity === 'mythic') {
        this.showBanner(`★★ 신화 아이템 드랍! [${item.name}] ★★`);
        this.triggerShake(0.35, 8);
      } else if (item.rarity === 'legendary') {
        this.showBanner(`★ 전설 아이템 드랍! [${item.name}] ★`);
      }
    }

    breakPot(index) {
      const pot = this.pots[index];
      this.pots.splice(index, 1);
      RS.audio.playEnemyDie();
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        this.particles.push({
          x: pot.x, y: pot.y,
          vx: Math.cos(a) * 80, vy: Math.sin(a) * 80,
          size: 4, color: '#b87442', life: 0.3,
        });
      }
      const r = Math.random();
      if (r < 0.25) {
        this.pickups.push({ kind: 'meat', x: pot.x, y: pot.y, radius: 16, bob: 0 });
      } else if (r < 0.42) {
        this.pickups.push({ kind: 'magnet', x: pot.x, y: pot.y, radius: 16, bob: 0 });
      } else if (r < 0.54) {
        this.pickups.push({ kind: 'bomb', x: pot.x, y: pot.y, radius: 16, bob: 0 });
      } else if (r < 0.72) {
        this.spawnLootDrop(pot.x, pot.y);
      } else {
        this.pickups.push({ kind: 'coin', x: pot.x, y: pot.y, value: 10, radius: 15, bob: 0 });
      }
    }

    // --- UPDATE PROJECTILES ---
    updateProjectiles(dt) {
      const p = this.player;
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        if (pr.life <= 0) {
          this.projectiles.splice(i, 1);
          continue;
        }

        if (pr.kind === 'axe' || pr.kind === 'cyclone') {
          pr.age += dt;
          pr.spin += 14 * dt;
          if (pr.age > pr.returnTime) {
            const ang = Math.atan2(p.y - pr.y, p.x - pr.x);
            pr.vx += Math.cos(ang) * 900 * dt;
            pr.vy += Math.sin(ang) * 900 * dt;
          }
        }

        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        // Pot collisions
        for (let k = this.pots.length - 1; k >= 0; k--) {
          const pot = this.pots[k];
          if (Math.hypot(pot.x - pr.x, pot.y - pr.y) < pot.radius + pr.radius) {
            this.breakPot(k);
          }
        }

        // Enemy collisions
        let destroyed = false;
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (Math.hypot(e.x - pr.x, e.y - pr.y) <= e.radius + pr.radius) {
            if (pr.hitIds.has(e)) continue;
            pr.hitIds.add(e);

            if (pr.kind === 'fire_arrow' || pr.kind === 'phoenix_arrow') {
              this.explosions.push({
                x: pr.x, y: pr.y,
                radius: pr.boomRadius,
                life: 0.26, maxLife: 0.26,
                color: pr.kind === 'phoenix_arrow' ? '#ff3b3b' : '#ff8826',
              });
              // Burn + AoE explosion
              for (let k = this.enemies.length - 1; k >= 0; k--) {
                const target = this.enemies[k];
                if (Math.hypot(target.x - pr.x, target.y - pr.y) <= pr.boomRadius + target.radius) {
                  target.burnTimer = 3.0;
                  target.burnDps = Math.max(target.burnDps || 0, pr.burnDps);
                  this.damageEnemy(target, pr.damage, 100, pr.x, pr.y);
                }
              }
              for (let k = this.pots.length - 1; k >= 0; k--) {
                const pot = this.pots[k];
                if (Math.hypot(pot.x - pr.x, pot.y - pr.y) <= pr.boomRadius + pot.radius) {
                  this.breakPot(k);
                }
              }
              if (pr.kind === 'phoenix_arrow') this.triggerShake(0.1, 3);
            } else if (pr.kind === 'ice_arrow' || pr.kind === 'blizzard_arrow') {
              e.freezeTimer = Math.max(e.freezeTimer || 0, pr.freezeDur);
              this.damageEnemy(e, pr.damage, 75, pr.x, pr.y);
              if (pr.splashRadius > 0) {
                this.explosions.push({
                  x: pr.x, y: pr.y,
                  radius: pr.splashRadius,
                  life: 0.24, maxLife: 0.24,
                  color: '#4ee8ff',
                });
                for (let k = this.enemies.length - 1; k >= 0; k--) {
                  const target = this.enemies[k];
                  if (target !== e && Math.hypot(target.x - pr.x, target.y - pr.y) <= pr.splashRadius + target.radius) {
                    target.freezeTimer = Math.max(target.freezeTimer || 0, pr.freezeDur);
                    this.damageEnemy(target, pr.damage * 0.65, 50, pr.x, pr.y);
                  }
                }
              }
            } else if (pr.kind === 'elec_arrow' || pr.kind === 'tempest_arrow') {
              this.damageEnemy(e, pr.damage, 70, pr.x, pr.y);
              this.triggerChainLightning(e, pr.damage, pr.chains, pr.chainRange, pr.kind === 'tempest_arrow');
            } else {
              // Multi-shot / Power-shot
              const bossMult = (pr.bossBonus && e.isBoss) ? pr.bossBonus : 1.0;
              const kb = (pr.kind === 'power_arrow' || pr.kind === 'godslayer_arrow') ? 160 : 75;
              this.damageEnemy(e, pr.damage * bossMult, kb, pr.x, pr.y);
            }

            // Percentage-based Pierce Roll (5% at LV.1 -> 100% at LV.15)
            const pChance = pr.pierceChance || 0;
            if (pChance <= 0 || Math.random() >= pChance) {
              destroyed = true;
              break;
            }
          }
        }
        if (destroyed) this.projectiles.splice(i, 1);
      }
    }

    // --- UPDATE ENEMIES ---
    updateEnemies(dt) {
      const p = this.player;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.flashTimer > 0) e.flashTimer -= dt;
        if (e.freezeTimer > 0) e.freezeTimer = Math.max(0, e.freezeTimer - dt);

        // Burn DoT from Fire Arrow
        if (e.burnTimer > 0) {
          e.burnTimer -= dt;
          e.burnTick += dt;
          if (e.burnTick >= 0.5) {
            e.burnTick = 0;
            this.damageEnemy(e, e.burnDps * 0.5, 0, e.x, e.y);
            if (e.hp <= 0) continue;
          }
        }

        e.animTimer += dt;
        if (e.animTimer >= 0.22) {
          e.animTimer = 0;
          e.animFrame = 1 - e.animFrame;
        }

        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;

        // Despawn non-boss enemies if way too far
        if (!e.isBoss && dist > 1500) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.max(this.worldViewW || this.viewW, this.worldViewH || this.viewH) * 0.58 + 50;
          e.x = p.x + Math.cos(a) * r;
          e.y = p.y + Math.sin(a) * r;
          continue;
        }

        const slowMult = e.freezeTimer > 0 ? (e.isBoss ? 0.72 : 0.45) : 1.0;
        e.x += (dx / dist) * e.speed * slowMult * dt + e.vx * dt;
        e.y += (dy / dist) * e.speed * slowMult * dt + e.vy * dt;
        e.vx *= Math.pow(0.04, dt);
        e.vy *= Math.pow(0.04, dt);
        e.flipX = dx < 0;

        // Soft separation from a neighbor to avoid complete stacking
        if (i + 1 < this.enemies.length) {
          const other = this.enemies[i + 1];
          const sx = e.x - other.x;
          const sy = e.y - other.y;
          const sd = Math.hypot(sx, sy);
          const minD = (e.radius + other.radius) * 0.65;
          if (sd > 0 && sd < minD) {
            const push = (minD - sd) * 0.4;
            e.x += (sx / sd) * push;
            e.y += (sy / sd) * push;
          }
        }

        // STAGE 2 Hard Mode: Dark Knights & Elite Bosses fire ranged projectiles!
        if (this.stage && this.stage.id >= 2 && (e.type === 'darkknight' || e.isElite) && dist < 440) {
          e.attackTimer -= dt;
          if (e.attackTimer <= 0) {
            e.attackTimer = e.isElite ? 2.2 : 3.2;
            const baseAng = Math.atan2(dy, dx);
            const spreadCount = e.isElite ? 5 : 1;
            for (let b = 0; b < spreadCount; b++) {
              const ang = baseAng + (b - (spreadCount - 1) / 2) * 0.32;
              this.enemyBullets.push({
                x: e.x, y: e.y,
                vx: Math.cos(ang) * (e.isElite ? 240 : 210),
                vy: Math.sin(ang) * (e.isElite ? 240 : 210),
                radius: 8,
                damage: Math.round(18 * this.stage.dmgMult),
                life: 3.0,
              });
            }
          }
        }

        // Final Boss Dragon Firebreath Attack!
        if (e.isFinalBoss) {
          e.attackTimer -= dt;
          if (e.attackTimer <= 0) {
            const isHard = this.stage && this.stage.id >= 2;
            e.attackTimer = isHard ? 1.9 : 2.6;
            const baseAng = Math.atan2(dy, dx);
            RS.audio.playFireball();
            if (isHard) {
              // 12-way radial hellfire ring!
              for (let b = 0; b < 12; b++) {
                const ang = baseAng + (b / 12) * Math.PI * 2;
                this.enemyBullets.push({
                  x: e.x, y: e.y,
                  vx: Math.cos(ang) * 245,
                  vy: Math.sin(ang) * 245,
                  radius: 10,
                  damage: 34,
                  life: 3.8,
                });
              }
            } else {
              for (let b = -3; b <= 3; b++) {
                const ang = baseAng + b * 0.28;
                this.enemyBullets.push({
                  x: e.x, y: e.y,
                  vx: Math.cos(ang) * 210,
                  vy: Math.sin(ang) * 210,
                  radius: 10,
                  damage: 22,
                  life: 3.5,
                });
              }
            }
          }
        }

        // Player contact damage
        if (dist < e.radius + p.radius - 4) {
          this.hurtPlayer(e.damage);
        }
      }
    }

    updateEnemyBullets(dt) {
      const p = this.player;
      for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
        const b = this.enemyBullets[i];
        b.life -= dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.life <= 0) {
          this.enemyBullets.splice(i, 1);
          continue;
        }
        if (Math.hypot(b.x - p.x, b.y - p.y) < b.radius + p.radius - 2) {
          this.hurtPlayer(b.damage);
          this.enemyBullets.splice(i, 1);
        }
      }
    }

    hurtPlayer(amount) {
      const p = this.player;
      if (p.invuln > 0) return;
      const dmg = Math.max(1, Math.round(amount - this.getArmor()));
      p.hp -= dmg;
      p.invuln = 0.42;
      p.flashTimer = 0.16;
      RS.audio.playPlayerHurt();
      this.triggerShake(0.2, 6);

      this.damageTexts.push({
        x: p.x, y: p.y - 22,
        text: `-${dmg}`,
        color: '#ff4444',
        scale: 1.2,
        life: 0.6,
        vy: -36,
      });

      if (p.hp <= 0) {
        p.hp = 0;
        this.triggerGameOver();
      }
    }

    // --- GEMS & PICKUPS ---
    updateGemsAndPickups(dt) {
      const p = this.player;
      const magR = this.getMagnetRadius();

      // Cap gems for performance by merging oldest
      if (this.gems.length > 260) {
        const removed = this.gems.splice(0, 40);
        const total = removed.reduce((s, g) => s + g.value, 0);
        this.gems[0].value += total;
        this.gems[0].sprite = 'gem_red';
      }

      for (let i = this.gems.length - 1; i >= 0; i--) {
        const g = this.gems[i];
        const dx = p.x - g.x;
        const dy = p.y - g.y;
        const dist = Math.hypot(dx, dy);

        if (dist < magR) g.magnetized = true;
        if (g.magnetized) {
          const pullSpd = 460;
          g.x += (dx / (dist || 1)) * pullSpd * dt;
          g.y += (dy / (dist || 1)) * pullSpd * dt;
        }

        if (dist < 22) {
          this.gems.splice(i, 1);
          this.gainExp(g.value);
          RS.audio.playGem();
        }
      }

      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const pk = this.pickups[i];
        pk.bob += dt * 4;
        const dist = Math.hypot(p.x - pk.x, p.y - pk.y);

        if ((pk.kind === 'coin' && (pk.magnetized || dist < magR)) || (pk.kind === 'chest' && pk.magnetized)) {
          const pullSpd = pk.kind === 'chest' ? 420 : 680;
          pk.x += ((p.x - pk.x) / (dist || 1)) * pullSpd * dt;
          pk.y += ((p.y - pk.y) / (dist || 1)) * pullSpd * dt;
        }

        if (dist < pk.radius + p.radius + 6) {
          this.pickups.splice(i, 1);
          if (pk.kind === 'meat') {
            p.hp = Math.min(p.maxHp, p.hp + 40);
            RS.audio.playHeal();
            this.damageTexts.push({ x: p.x, y: p.y - 24, text: '+40 HP', color: '#47ff6b', scale: 1.2, life: 0.7, vy: -35 });
          } else if (pk.kind === 'coin') {
            const val = Math.round((pk.value || 5) * this.getGreedMult());
            this.runGold += val;
            RS.audio.playCoin();
            this.damageTexts.push({ x: p.x, y: p.y - 24, text: `+${val}G`, color: '#ffd93b', scale: 1.1, life: 0.6, vy: -35 });
          } else if (pk.kind === 'magnet') {
            RS.audio.playMagnet();
            this.gems.forEach((g) => (g.magnetized = true));
            this.pickups.forEach((item) => { if (item.kind === 'coin') item.magnetized = true; });
            this.lootDrops.forEach((d) => (d.magnetized = true));
            this.showBanner('🧲 필드 골드 & 장비 전체 흡수!');
          } else if (pk.kind === 'bomb') {
            RS.audio.playBomb();
            this.screenFlash = 1.0;
            this.screenFlashColor = '#fff2a6';
            this.triggerShake(0.45, 11);
            this.showBanner('💥 화면 전체 대폭발!');
            for (let eIdx = this.enemies.length - 1; eIdx >= 0; eIdx--) {
              const e = this.enemies[eIdx];
              if (Math.hypot(e.x - p.x, e.y - p.y) < Math.max(this.viewW, this.viewH) * 0.7) {
                this.damageEnemy(e, e.isBoss ? 300 : 9999, 0);
              }
            }
          } else if (pk.kind === 'chest') {
            this.openBossChest();
            break;
          }
        }
      }

      // Diablo-style Loot Drops on ground
      const autoSellCfg = RS.save.data.autoSell || {};
      for (let i = this.lootDrops.length - 1; i >= 0; i--) {
        const drop = this.lootDrops[i];
        drop.bob += dt * 4.5;
        const dist = Math.hypot(p.x - drop.x, p.y - drop.y);
        const canAutoSell = drop.item.rarity !== 'legendary' && drop.item.rarity !== 'mythic' && autoSellCfg[drop.item.rarity];
        if (drop.magnetized && (p.inventory.length < 20 || canAutoSell)) {
          drop.x += ((p.x - drop.x) / (dist || 1)) * 680 * dt;
          drop.y += ((p.y - drop.y) / (dist || 1)) * 680 * dt;
        }
        if (dist < drop.radius + p.radius + 10) {
          const autoSell = RS.save.data.autoSell || {};
          if (drop.item.rarity !== 'legendary' && drop.item.rarity !== 'mythic' && autoSell[drop.item.rarity]) {
            this.lootDrops.splice(i, 1);
            const goldGain = Math.round(drop.item.sellGold * this.getGreedMult());
            this.runGold += goldGain;
            RS.audio.playCoin();
            this.damageTexts.push({
              x: p.x,
              y: p.y - 34,
              text: `+${goldGain}G (자동판매)`,
              color: '#ffd93b',
              scale: 1.05,
              life: 0.9,
              vy: -30,
            });
            if (this.callbacks.onLootAutoSell) this.callbacks.onLootAutoSell(drop.item, goldGain);
          } else if (p.inventory.length < 20) {
            this.lootDrops.splice(i, 1);
            p.inventory.push(drop.item);
            RS.audio.playEquip();
            this.damageTexts.push({
              x: p.x,
              y: p.y - 34,
              text: `[${drop.item.rarityLabel} Lv.${RS.loot.getItemLevel(drop.item)}] ${drop.item.name}`,
              color: drop.item.color,
              scale: 1.15,
              life: 1.1,
              vy: -28,
            });
            if (this.callbacks.onLootPickup) this.callbacks.onLootPickup(drop.item, this.isUpgradeItem(drop.item));
            this.triggerGuide('loot');
          } else if (!drop.fullWarned) {
            drop.fullWarned = true;
            this.showBanner('🎒 가방이 가득 찼습니다! (I키로 정리하세요)');
          }
        }
      }
    }

    getExpNext(lv) {
      const base = Math.floor(12 + lv * 9 + Math.pow(lv, 1.38) * 2.5);
      return lv >= 20 ? base * 2 : base;
    }

    gainExp(val) {
      const p = this.player;
      p.exp += val * (p.expMult || 1);
      let leveled = 0;
      while (p.exp >= p.expNext) {
        p.exp -= p.expNext;
        p.level++;
        p.skillPoints += 1;
        p.statPoints += 3;
        leveled++;
        p.expNext = this.getExpNext(p.level);
      }
      if (leveled > 0) {
        RS.audio.playLevelUp();
        this.damageTexts.push({
          x: p.x,
          y: p.y - 38,
          text: `LEVEL UP! LV.${p.level} (+${leveled}스킬 / +${leveled * 3}스탯)`,
          color: '#ffd93b',
          scale: 1.25,
          life: 1.25,
          vy: -26,
        });
        this.triggerGuide('levelup');
      }
    }

    triggerLevelUp() {
      const p = this.player;
      p.exp -= p.expNext;
      p.level++;
      p.statPoints += 3;
      p.expNext = this.getExpNext(p.level);
      this.openLevelUpChoices();
    }

    openLevelUpChoices() {
      this.levelUpOpen = true;
      const shouldPause = RS.save.data.pauseOnLevelUp !== false;
      if (shouldPause) {
        this.state = 'levelup';
      }
      RS.audio.playLevelUp();
      const choices = this.getLevelUpChoices();
      if (this.callbacks.onLevelUp) {
        this.callbacks.onLevelUp(choices, this.player.level, !shouldPause);
      }
    }

    updateEffects(dt) {
      for (let i = this.slashes.length - 1; i >= 0; i--) {
        this.slashes[i].life -= dt;
        if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
      }
      for (let i = this.lightnings.length - 1; i >= 0; i--) {
        this.lightnings[i].life -= dt;
        if (this.lightnings[i].life <= 0) this.lightnings.splice(i, 1);
      }
      for (let i = this.chainArcs.length - 1; i >= 0; i--) {
        this.chainArcs[i].life -= dt;
        if (this.chainArcs[i].life <= 0) this.chainArcs.splice(i, 1);
      }
      for (let i = this.arrowRains.length - 1; i >= 0; i--) {
        const rain = this.arrowRains[i];
        rain.life -= dt;
        rain.tickTimer -= dt;
        if (rain.tickTimer <= 0) {
          rain.tickTimer = rain.evolved ? 0.2 : 0.26;
          this.damageArea(rain.x, rain.y, rain.radius, rain.damage, 35);
          if (rain.evolved && this.player.hp < this.player.maxHp) {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
          }
          // Spawn visual falling arrow streaks
          for (let k = 0; k < (rain.evolved ? 5 : 3); k++) {
            const a = Math.random() * Math.PI * 2;
            const r = Math.random() * rain.radius;
            rain.drops.push({
              x: rain.x + Math.cos(a) * r,
              y: rain.y + Math.sin(a) * r,
              life: 0.22,
            });
          }
        }
        for (let d = rain.drops.length - 1; d >= 0; d--) {
          rain.drops[d].life -= dt;
          if (rain.drops[d].life <= 0) rain.drops.splice(d, 1);
        }
        if (rain.life <= 0) this.arrowRains.splice(i, 1);
      }
      for (let i = this.explosions.length - 1; i >= 0; i--) {
        this.explosions[i].life -= dt;
        if (this.explosions[i].life <= 0) this.explosions.splice(i, 1);
      }
      // STAGE 3 Frost Hazard Zones
      for (let i = this.hazards.length - 1; i >= 0; i--) {
        const hz = this.hazards[i];
        hz.delay -= dt;
        if (hz.delay <= 0) {
          this.hazards.splice(i, 1);
          this.explosions.push({ x: hz.x, y: hz.y, radius: hz.radius, life: 0.3, maxLife: 0.3, color: '#4ee8ff' });
          RS.audio.playThunder();
          if (Math.hypot(this.player.x - hz.x, this.player.y - hz.y) <= hz.radius + this.player.radius - 4) {
            this.hurtPlayer(hz.damage);
          }
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.damageTexts.length - 1; i >= 0; i--) {
        const t = this.damageTexts[i];
        t.life -= dt;
        t.y += t.vy * dt;
        if (t.life <= 0) this.damageTexts.splice(i, 1);
      }
    }

    triggerShake(duration, mag) {
      // Screen shake disabled
    }

    showBanner(text) {
      this.bannerText = text;
      this.bannerTimer = 3.2;
    }

    finalizeRun(isVictory) {
      const bonus = isVictory ? 25 : Math.floor(this.elapsed * 0.025);
      const totalGold = Math.round(this.runGold + bonus * this.getGreedMult());
      RS.save.addGold(totalGold);
      if (this.elapsed > RS.save.data.bestTime) RS.save.data.bestTime = Math.floor(this.elapsed);
      if (this.kills > RS.save.data.bestKills) RS.save.data.bestKills = this.kills;
      let clearExpRes = null;
      if (isVictory) {
        RS.save.data.clears++;
        const rewardExp = this.stage ? (this.stage.clearExpReward || this.stage.id) : 1;
        clearExpRes = RS.save.addClearExp(rewardExp);
      }
      RS.save.persist();
      return {
        victory: isVictory,
        stageName: this.stage ? this.stage.name : 'STAGE 1',
        time: this.elapsed,
        kills: this.kills,
        level: this.player.level,
        gold: totalGold,
        charName: this.player.charDef.name,
        clearExpRes,
      };
    }

    triggerGameOver() {
      this.state = 'gameover';
      RS.audio.stopBgm();
      RS.audio.playGameOver();
      const summary = this.finalizeRun(false);
      if (this.callbacks.onRunEnd) this.callbacks.onRunEnd(summary);
    }

    triggerVictory() {
      this.state = 'victory';
      RS.audio.stopBgm();
      RS.audio.playVictory();
      const summary = this.finalizeRun(true);
      if (this.callbacks.onRunEnd) this.callbacks.onRunEnd(summary);
    }

    // --- 2D PIXEL RENDERER ---
    render() {
      const ctx = this.ctx;
      const p = this.player;
      if (!p) return;

      ctx.imageSmoothingEnabled = false;

      let sx = 0;
      let sy = 0;
      if (this.shakeTime > 0) {
        sx = (Math.random() - 0.5) * this.shakeMag * 2;
        sy = (Math.random() - 0.5) * this.shakeMag * 2;
      }

      const zoom = this.camZoom || 1.0;
      const wViewW = this.worldViewW || this.viewW;
      const wViewH = this.worldViewH || this.viewH;
      const camX = p.x - wViewW / 2 + sx;
      const camY = p.y - wViewH / 2 + sy;

      ctx.save();
      ctx.scale(zoom, zoom);

      // 1. Tiled 8-bit Background (Meadow Stage 1 / Volcanic Stage 2 / Ice Citadel Stage 3)
      const tileType = this.stage ? this.stage.tile : 'ground';
      const tile = tileType === 'ice' ? RS.sprites.iceTile : tileType === 'dungeon' ? RS.sprites.dungeonTile : RS.sprites.groundTile;
      const tw = tile.width;
      const th = tile.height;
      const startX = -((Math.floor(camX) % tw + tw) % tw);
      const startY = -((Math.floor(camY) % th + th) % th);
      for (let y = startY; y < wViewH + th; y += th) {
        for (let x = startX; x < wViewW + tw; x += tw) {
          ctx.drawImage(tile, x, y);
        }
      }

      ctx.save();
      ctx.translate(-Math.floor(camX), -Math.floor(camY));

      // 2. Gems
      for (let i = 0; i < this.gems.length; i++) {
        const g = this.gems[i];
        if (Math.abs(g.x - p.x) > wViewW * 0.6 || Math.abs(g.y - p.y) > wViewH * 0.6) continue;
        const spr = RS.sprites.get(g.sprite);
        if (spr) ctx.drawImage(spr, g.x - 10, g.y - 10, 20, 20);
      }

      // 3. Pickups & Pots
      for (let i = 0; i < this.pots.length; i++) {
        const pot = this.pots[i];
        const spr = RS.sprites.get('pot');
        if (spr) ctx.drawImage(spr, pot.x - 18, pot.y - 18, 36, 36);
      }
      for (let i = 0; i < this.pickups.length; i++) {
        const pk = this.pickups[i];
        const spr = RS.sprites.get(pk.kind);
        const bobY = Math.sin(pk.bob) * 4;
        const sz = pk.kind === 'chest' ? 40 : 28;
        if (pk.kind === 'chest') {
          ctx.fillStyle = 'rgba(255, 217, 59, 0.35)';
          ctx.beginPath();
          ctx.arc(pk.x, pk.y, 26 + Math.sin(pk.bob * 2) * 4, 0, Math.PI * 2);
          ctx.fill();
        }
        if (spr) ctx.drawImage(spr, pk.x - sz / 2, pk.y - sz / 2 + bobY, sz, sz);
      }

      // 3.5 Diablo-style Loot Drops with Rarity Beams & Ground Name Labels
      for (let i = 0; i < this.lootDrops.length; i++) {
        const drop = this.lootDrops[i];
        const it = drop.item;
        const bobY = Math.sin(drop.bob) * 4;

        // Vertical light pillar for Magic / Rare / Legendary / Mythic!
        if (it.rarity !== 'common') {
          const beamH = it.rarity === 'mythic' ? 195 : it.rarity === 'legendary' ? 140 : it.rarity === 'rare' ? 95 : 55;
          const beamW = it.rarity === 'mythic' ? 26 : it.rarity === 'legendary' ? 20 : 12;
          const grad = ctx.createLinearGradient(drop.x, drop.y, drop.x, drop.y - beamH);
          grad.addColorStop(0, it.color);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.save();
          ctx.globalAlpha = it.rarity === 'mythic' ? 0.72 : it.rarity === 'legendary' ? 0.58 : 0.36;
          ctx.fillStyle = grad;
          ctx.fillRect(drop.x - beamW / 2, drop.y - beamH, beamW, beamH);
          ctx.restore();
        }

        // Glow aura
        ctx.save();
        ctx.fillStyle = it.color;
        ctx.globalAlpha = 0.25 + Math.sin(drop.bob * 1.5) * 0.1;
        ctx.beginPath();
        ctx.arc(drop.x, drop.y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const spr = RS.sprites.get(it.icon);
        if (spr) ctx.drawImage(spr, drop.x - 15, drop.y - 15 + bobY, 30, 30);

        // Ground Diablo-style item nameplate
        ctx.save();
        ctx.font = 'bold 11px "Malgun Gothic", sans-serif';
        const label = `[${it.rarityLabel} Lv.${RS.loot.getItemLevel(it)}] ${it.name}`;
        const tw2 = ctx.measureText(label).width + 10;
        ctx.fillStyle = 'rgba(12, 10, 20, 0.85)';
        ctx.fillRect(drop.x - tw2 / 2, drop.y - 34 + bobY, tw2, 16);
        ctx.strokeStyle = it.color;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(drop.x - tw2 / 2, drop.y - 34 + bobY, tw2, 16);
        ctx.fillStyle = it.color;
        ctx.textAlign = 'center';
        ctx.fillText(label, drop.x, drop.y - 22 + bobY);
        ctx.restore();
      }

      // 4. Enemies
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (Math.abs(e.x - p.x) > wViewW * 0.65 || Math.abs(e.y - p.y) > wViewH * 0.65) continue;
        const spr = RS.sprites.get(`${e.sprite}_${e.animFrame}`, e.flipX, e.flashTimer > 0);
        if (spr) {
          const w = spr.width * e.scale;
          const h = spr.height * e.scale;
          // Ground shadow
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.fillRect(e.x - w * 0.32, e.y + h * 0.34, w * 0.64, 6);
          ctx.drawImage(spr, e.x - w / 2, e.y - h / 2, w, h);

          // Freeze / Burn status visual indicators
          if (e.freezeTimer > 0) {
            ctx.fillStyle = 'rgba(78, 232, 255, 0.38)';
            ctx.fillRect(e.x - w * 0.4, e.y - h * 0.4, w * 0.8, h * 0.8);
          }
          if (e.burnTimer > 0) {
            ctx.fillStyle = 'rgba(255, 110, 30, 0.42)';
            ctx.fillRect(e.x - 4, e.y - h * 0.55, 8, 8);
          }

          // Elite HP bar
          if (e.isElite) {
            const bw = 54;
            ctx.fillStyle = '#14121d';
            ctx.fillRect(e.x - bw / 2 - 2, e.y - h / 2 - 12, bw + 4, 8);
            ctx.fillStyle = '#e83b3b';
            ctx.fillRect(e.x - bw / 2, e.y - h / 2 - 10, bw * Math.max(0, e.hp / e.maxHp), 4);
          }
        }
      }

      // 5. Player (24x24 16-bit sprite at exact 2x integer pixel scale = 48x48)
      const pSpr = RS.sprites.get(`${p.charDef.sprite}_${p.animFrame}`, p.flipX, p.flashTimer > 0);
      if (pSpr) {
        const pw = 48;
        const ph = 48;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(p.x - 16, p.y + 18, 32, 6);
        ctx.drawImage(pSpr, p.x - pw / 2, p.y - ph / 2, pw, ph);
      }

      // Player HP bar under feet
      const hpW = 40;
      ctx.fillStyle = '#14121d';
      ctx.fillRect(p.x - hpW / 2 - 1, p.y + 27, hpW + 2, 7);
      ctx.fillStyle = '#551a1a';
      ctx.fillRect(p.x - hpW / 2, p.y + 28, hpW, 5);
      ctx.fillStyle = '#47e85b';
      ctx.fillRect(p.x - hpW / 2, p.y + 28, hpW * Math.max(0, p.hp / p.maxHp), 5);

      // 6. Arrow Rain Zones
      for (let i = 0; i < this.arrowRains.length; i++) {
        const rain = this.arrowRains[i];
        const alpha = Math.min(1, rain.life / 0.35);
        ctx.save();
        ctx.globalAlpha = 0.22 * alpha;
        ctx.fillStyle = rain.evolved ? '#ffd93b' : '#47c947';
        ctx.beginPath();
        ctx.arc(rain.x, rain.y, rain.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.75 * alpha;
        ctx.strokeStyle = rain.evolved ? '#ffd93b' : '#8df556';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Falling arrows inside the rain zone
        for (let d = 0; d < rain.drops.length; d++) {
          const dr = rain.drops[d];
          const progress = 1 - dr.life / 0.22;
          const ay = dr.y - (1 - progress) * 110;
          ctx.strokeStyle = rain.evolved ? '#ffd93b' : '#ffffff';
          ctx.lineWidth = rain.evolved ? 3 : 2;
          ctx.beginPath();
          ctx.moveTo(dr.x + 12, ay - 24);
          ctx.lineTo(dr.x, ay);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 6.5 STAGE 3 Frost Hazard Warning Circles
      for (let i = 0; i < this.hazards.length; i++) {
        const hz = this.hazards[i];
        const ratio = 1 - Math.max(0, hz.delay / hz.maxDelay);
        ctx.save();
        ctx.strokeStyle = '#ff3b5c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 59, 92, 0.28)';
        ctx.beginPath();
        ctx.arc(hz.x, hz.y, hz.radius * ratio, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 8. Archer Arrow Projectiles
      for (let i = 0; i < this.projectiles.length; i++) {
        const pr = this.projectiles[i];
        ctx.save();
        ctx.translate(pr.x, pr.y);
        ctx.rotate(pr.angle || 0);
        if (pr.kind === 'godslayer_arrow') {
          // Massive 3x+ evolved beam arrow
          ctx.fillStyle = 'rgba(255, 59, 141, 0.45)';
          ctx.fillRect(-44, -22, 82, 44);
          ctx.fillStyle = '#ff88dd';
          ctx.fillRect(-38, -12, 72, 24);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-32, -5, 64, 10);
        } else if (pr.kind === 'power_arrow') {
          // Thick 3x-width piercing beam arrow (radius 21)
          ctx.fillStyle = 'rgba(255, 110, 34, 0.42)';
          ctx.fillRect(-36, -16, 66, 32);
          ctx.fillStyle = '#ff9922';
          ctx.fillRect(-32, -9, 58, 18);
          ctx.fillStyle = '#fff3c4';
          ctx.fillRect(-26, -4, 52, 8);
        } else if (pr.kind === 'fire_arrow' || pr.kind === 'phoenix_arrow') {
          ctx.fillStyle = pr.color;
          ctx.fillRect(-16, -4, 28, 8);
          ctx.fillStyle = '#ffd93b';
          ctx.fillRect(6, -5, 8, 10);
        } else if (pr.kind === 'ice_arrow' || pr.kind === 'blizzard_arrow') {
          ctx.fillStyle = '#4ee8ff';
          ctx.fillRect(-15, -3, 26, 6);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(8, -5, 7, 10);
        } else if (pr.kind === 'elec_arrow' || pr.kind === 'tempest_arrow') {
          ctx.fillStyle = pr.color;
          ctx.fillRect(-15, -3, 26, 6);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(7, -4, 6, 8);
        } else {
          // Multi-shot / Thousand arrows
          ctx.fillStyle = pr.color;
          ctx.fillRect(-12, -2, 22, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(6, -4, 6, 8);
        }
        ctx.restore();
      }

      // 8.5 Chain Lightning Arcs (Electric Arrow)
      for (let i = 0; i < this.chainArcs.length; i++) {
        const arc = this.chainArcs[i];
        const alpha = arc.life / arc.maxLife;
        const mx = (arc.x1 + arc.x2) / 2 + (Math.random() - 0.5) * 24;
        const my = (arc.y1 + arc.y2) / 2 + (Math.random() - 0.5) * 24;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(arc.x1, arc.y1);
        ctx.lineTo(mx, my);
        ctx.lineTo(arc.x2, arc.y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // 9. Enemy Bullets (Dragon Fire)
      for (let i = 0; i < this.enemyBullets.length; i++) {
        const b = this.enemyBullets[i];
        ctx.fillStyle = '#ff3b3b';
        ctx.fillRect(b.x - 8, b.y - 8, 16, 16);
        ctx.fillStyle = '#ffd93b';
        ctx.fillRect(b.x - 4, b.y - 4, 8, 8);
      }

      // 10. Explosions & Lightning
      for (let i = 0; i < this.explosions.length; i++) {
        const ex = this.explosions[i];
        const ratio = 1 - ex.life / ex.maxLife;
        ctx.save();
        ctx.globalAlpha = 1 - ratio;
        ctx.fillStyle = ex.color;
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, ex.radius * (0.4 + ratio * 0.65), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (let i = 0; i < this.lightnings.length; i++) {
        const lt = this.lightnings[i];
        const alpha = lt.life / lt.maxLife;
        ctx.save();
        ctx.strokeStyle = lt.evolved ? `rgba(78, 232, 255, ${alpha})` : `rgba(255, 240, 80, ${alpha})`;
        ctx.lineWidth = lt.evolved ? 8 : 5;
        ctx.beginPath();
        ctx.moveTo(lt.x + (Math.random() - 0.5) * 20, lt.y - 320);
        ctx.lineTo(lt.x - 14, lt.y - 180);
        ctx.lineTo(lt.x + 16, lt.y - 90);
        ctx.lineTo(lt.x, lt.y);
        ctx.stroke();
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.5})`;
        ctx.beginPath();
        ctx.arc(lt.x, lt.y, lt.radius * 0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 11. Particles
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }

      // 12. Floating Damage Numbers
      ctx.textAlign = 'center';
      for (let i = 0; i < this.damageTexts.length; i++) {
        const dt = this.damageTexts[i];
        ctx.font = `bold ${Math.round(14 * dt.scale)}px "Courier New", monospace`;
        ctx.fillStyle = '#14121d';
        ctx.fillText(dt.text, dt.x + 2, dt.y + 2);
        ctx.fillStyle = dt.color;
        ctx.fillText(dt.text, dt.x, dt.y);
      }

      ctx.restore(); // end camera translate
      ctx.restore(); // end zoom scale

      // 13. Screen Flash (Bomb)
      if (this.screenFlash > 0) {
        ctx.fillStyle = this.screenFlashColor;
        ctx.globalAlpha = this.screenFlash * 0.65;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
        ctx.globalAlpha = 1;
      }

      // 14. Event Banner
      if (this.bannerTimer > 0 && this.bannerText) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.bannerTimer);
        ctx.fillStyle = 'rgba(20, 18, 29, 0.85)';
        const bw = Math.min(this.viewW - 40, 520);
        ctx.fillRect((this.viewW - bw) / 2, 92, bw, 38);
        ctx.strokeStyle = '#ffd93b';
        ctx.lineWidth = 3;
        ctx.strokeRect((this.viewW - bw) / 2, 92, bw, 38);
        ctx.fillStyle = '#ffd93b';
        ctx.font = 'bold 14px "Courier New", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.bannerText, this.viewW / 2, 117);
        ctx.restore();
      }

      // 15. Mobile Virtual Joystick Overlay
      if (this.touchMove.active) {
        const sx2 = this.touchMove.startX;
        const sy2 = this.touchMove.startY;
        const maxR = 44;
        const ddx = this.touchMove.curX - sx2;
        const ddy = this.touchMove.curY - sy2;
        const dlen = Math.hypot(ddx, ddy);
        const kx = dlen > maxR ? sx2 + (ddx / dlen) * maxR : this.touchMove.curX;
        const ky = dlen > maxR ? sy2 + (ddy / dlen) * maxR : this.touchMove.curY;

        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.fillStyle = 'rgba(20, 18, 29, 0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sx2, sy2, maxR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 217, 59, 0.75)';
        ctx.beginPath();
        ctx.arc(kx, ky, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  RS.GameEngine = GameEngine;
})(window.RetroSurvivor);
