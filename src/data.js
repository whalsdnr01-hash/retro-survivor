// Game Data: Characters, Weapons, Passives, Evolutions, Enemies, Shop
window.RetroSurvivor = window.RetroSurvivor || {};

(function (RS) {
  const DATA = {
    TARGET_TIME: 600, // 10 minutes (600 seconds)

    STAGES: [
      {
        id: 1,
        name: 'STAGE 1: 초원의 서막',
        badge: 'NORMAL',
        tile: 'ground',
        hpMult: 1.0,
        dmgMult: 1.0,
        spdMult: 1.0,
        hordeMult: 1.0,
        goldMult: 1.0,
        expMult: 1.0,
        lootMult: 1.0,
        legBonus: 0,
        allowMythic: false,
        clearExpReward: 1,
        desc: '평화로운 초원 지대. 입문 및 기초 장비 파밍에 적합합니다. (클리어 경험치 +1)',
      },
      {
        id: 2,
        name: 'STAGE 2: 화염의 심연',
        badge: 'HARD',
        tile: 'dungeon',
        hpMult: 2.8,
        dmgMult: 1.8,
        spdMult: 1.2,
        hordeMult: 1.5,
        goldMult: 2.0,
        expMult: 1.5,
        lootMult: 2.0,
        legBonus: 0.1,
        allowMythic: false,
        clearExpReward: 2,
        desc: '적 체력 2.8배 · 공격 1.8배 · 탄막 공격 추가! 골드 2배 · 드랍 2배 · 클리어 경험치 +2',
      },
      {
        id: 3,
        name: 'STAGE 3: 얼어붙은 서리 성채',
        badge: 'HELL',
        tile: 'ice',
        hpMult: 4.0,
        dmgMult: 2.6,
        spdMult: 1.35,
        hordeMult: 1.8,
        goldMult: 3.5,
        expMult: 2.2,
        lootMult: 3.0,
        legBonus: 0.2,
        allowMythic: true,
        clearExpReward: 3,
        desc: '지옥 난이도(체력 4배·서리 장판·보스 러시)! ★신화 등급 장비 해금 · 골드 3.5배 · 클리어 경험치 +3',
      },
    ],

    CHARACTERS: [
      {
        id: 'hero',
        name: '용사 아서',
        job: 'HERO',
        sprite: 'hero',
        startWeapon: 'multi_shot',
        hidden: true,
        maxHp: 130,
        speed: 218,
        might: 1.05,
        crit: 0.08,
        cooldown: 1.0,
        desc: '높은 체력과 균형 잡힌 능력치. (개편 준비 중)',
        color: '#3b78ff',
      },
      {
        id: 'mage',
        name: '마법사 루나',
        job: 'MAGE',
        sprite: 'mage',
        startWeapon: 'multi_shot',
        hidden: true,
        maxHp: 95,
        speed: 210,
        might: 1.15,
        crit: 0.1,
        cooldown: 0.9,
        desc: '강력한 마력과 빠른 쿨타임. (개편 준비 중)',
        color: '#9c4dff',
      },
      {
        id: 'archer',
        name: '궁수 실비아',
        job: 'ARCHER',
        sprite: 'archer',
        startWeapon: 'multi_shot',
        hidden: false,
        maxHp: 115,
        speed: 248,
        might: 1.05,
        crit: 0.18,
        cooldown: 0.92,
        desc: '원소 화살과 다중·관통 사격의 달인! [멀티플 샷]으로 시작합니다.',
        color: '#47c947',
      },
    ],

    WEAPONS: {
      multi_shot: {
        id: 'multi_shot',
        name: '멀티플 샷',
        icon: 'icon_multi',
        maxLevel: 15,
        evolveTo: 'thousand_arrows',
        desc: '1발 사격으로 시작해 레벨이 오를수록 부채꼴 다중 화살로 확장됩니다.',
        levelUps: [
          '가장 가까운 적에게 화살 1발 사격',
          '화살 수 증가 & 공격력 강화',
          '화살 수 증가 & 공격 속도 상승',
        ],
      },
      ice_arrow: {
        id: 'ice_arrow',
        name: '얼음 화살',
        icon: 'icon_ice',
        maxLevel: 15,
        evolveTo: 'blizzard_bow',
        desc: '적중 시 적을 얼려 이동속도를 크게 늦추는 냉기 화살을 발사합니다.',
        levelUps: [
          '적을 둔화(빙결)시키는 냉기 화살 발사',
          '얼음 화살 강화 (데미지·빙결 범위·발사 수 증가)',
        ],
      },
      fire_arrow: {
        id: 'fire_arrow',
        name: '불 화살',
        icon: 'icon_fire',
        maxLevel: 15,
        evolveTo: 'phoenix_bow',
        desc: '적중 시 화염 폭발을 일으키고 지속 화상 피해를 입힙니다.',
        levelUps: [
          '폭발 + 화상 도트 피해를 주는 불화살 발사',
          '불 화살 강화 (폭발 범위·화상 피해·발사 수 증가)',
        ],
      },
      lightning_arrow: {
        id: 'lightning_arrow',
        name: '전기 화살',
        icon: 'icon_elec',
        maxLevel: 15,
        evolveTo: 'tempest_bow',
        desc: '명중 시 주변 적들에게 연쇄 번개(체인 라이트닝)가 튑니다.',
        levelUps: [
          '연쇄 번개가 튀는 전기 화살 발사',
          '전기 화살 강화 (연쇄 횟수·범위·데미지 증가)',
        ],
      },
      pierce_shot: {
        id: 'pierce_shot',
        name: '관통 샷 (패시브)',
        icon: 'icon_pierce',
        maxLevel: 15,
        isPassiveSkill: true,
        evolveTo: 'railgun_bow',
        desc: '[패시브] 모든 화살 적중 시 관통 확률 부여! (LV.1: 5% → LV.15: 100%)',
        levelUps: [
          '모든 화살 관통 확률 5% · 화살 속도 +3%',
          '모든 화살 관통 확률 상승 (LV.15 도달 시 100% 확정 관통!)',
        ],
      },
      arrow_rain: {
        id: 'arrow_rain',
        name: '화살비',
        icon: 'icon_rain',
        maxLevel: 15,
        evolveTo: 'starfall_rain',
        desc: '적이 몰린 지역에 하늘에서 수많은 화살비를 쏟아 광역 폭격합니다.',
        levelUps: [
          '주변 적 머리 위로 광역 화살비 폭격',
          '화살비 강화 (폭격 지점·범위·데미지 증가)',
        ],
      },
      power_shot: {
        id: 'power_shot',
        name: '강력한 일격',
        icon: 'icon_powershot',
        maxLevel: 15,
        evolveTo: 'godslayer_shot',
        desc: '보스를 최우선 조준! 일반 화살 3배 폭의 거대한 한 줄기 100% 관통 저격 화살을 발사합니다.',
        levelUps: [
          '보스 우선 조준 · 3배 폭 · 100% 관통 초강력 한 줄기 저격!',
          '강력한 일격 데미지 & 치명타 보너스 대폭 강화!',
        ],
      },
    },

    EVOLUTIONS: {
      thousand_arrows: {
        id: 'thousand_arrows',
        baseWeapon: 'multi_shot',
        passiveId: 'boots',
        name: '천개의 화살',
        icon: 'icon_thousand',
        desc: '13갈래 초고속 화살을 쉴 새 없이 쏟아부어 화면을 화살로 뒤덮습니다!',
      },
      blizzard_bow: {
        id: 'blizzard_bow',
        baseWeapon: 'ice_arrow',
        passiveId: 'tome',
        name: '절대영도 서리궁',
        icon: 'icon_blizzard',
        desc: '서리 화살이 명중할 때마다 거대한 빙결 폭발을 일으켜 모든 적을 얼려버립니다!',
      },
      phoenix_bow: {
        id: 'phoenix_bow',
        baseWeapon: 'fire_arrow',
        passiveId: 'ring',
        name: '피닉스 염화궁',
        icon: 'icon_phoenix',
        desc: '불사조의 화염 화살이 연쇄 대폭발과 치명적 화상을 남깁니다!',
      },
      tempest_bow: {
        id: 'tempest_bow',
        baseWeapon: 'lightning_arrow',
        passiveId: 'tome',
        name: '뇌신 폭풍궁',
        icon: 'icon_tempest',
        desc: '초고속 전격 화살이 적중할 때마다 8연쇄 초고압 번개 폭풍이 몰아칩니다!',
      },
      railgun_bow: {
        id: 'railgun_bow',
        baseWeapon: 'pierce_shot',
        passiveId: 'clover',
        name: '절대 관통 (패시브 각성)',
        icon: 'icon_railgun',
        desc: '[패시브 각성] 모든 화살 관통 확률 100% (확정 무한 관통) + 화살 피해량 +35%!',
      },
      starfall_rain: {
        id: 'starfall_rain',
        baseWeapon: 'arrow_rain',
        passiveId: 'pendant',
        name: '심판의 유성우',
        icon: 'icon_starfall',
        desc: '별빛 화살 폭풍이 화면 전역에 쏟아져 적을 초토화하고 적중 시 HP를 회복합니다!',
      },
      godslayer_shot: {
        id: 'godslayer_shot',
        baseWeapon: 'power_shot',
        passiveId: 'ring',
        name: '신멸의 일격',
        icon: 'icon_godslayer',
        desc: '보스 최우선 조준! 화면을 가르는 초거대 100% 관통 광선 화살을 발사하며 보스에게 +35% 추가 피해!',
      },
    },

    SKILL_TREE: [
      {
        branch: '🏹 사격 트리',
        color: '#8df556',
        nodes: [
          { id: 'multi_shot', tier: 1, reqId: null, reqLv: 0 },
          { id: 'power_shot', tier: 2, reqId: 'multi_shot', reqLv: 3 },
        ],
      },
      {
        branch: '🎯 관통 패시브 트리 (모든 화살 관통)',
        color: '#ffd93b',
        nodes: [
          { id: 'pierce_shot', tier: 1, reqId: null, reqLv: 0 },
        ],
      },
      {
        branch: '🔥 화염 · 폭격 트리',
        color: '#ff8826',
        nodes: [
          { id: 'fire_arrow', tier: 1, reqId: null, reqLv: 0 },
          { id: 'arrow_rain', tier: 2, reqId: 'fire_arrow', reqLv: 3 },
        ],
      },
      {
        branch: '❄ 빙결 · 전격 트리',
        color: '#4ee8ff',
        nodes: [
          { id: 'ice_arrow', tier: 1, reqId: null, reqLv: 0 },
          { id: 'lightning_arrow', tier: 2, reqId: 'ice_arrow', reqLv: 3 },
        ],
      },
    ],

    PASSIVES: {},

    STAT_DEFS: [
      { id: 'hp', name: '체력 (VIT)', icon: 'icon_pendant', desc: '최대 HP +12 · 방어력 +0.3 / pt' },
      { id: 'might', name: '데미지 (STR)', icon: 'icon_ring', desc: '스킬 공격력 +4% / pt' },
      { id: 'atkSpeed', name: '공격 속도 (AGI)', icon: 'icon_quiver', desc: '모든 스킬 공속 +4% / pt' },
      { id: 'speed', name: '이동 속도 (DEX)', icon: 'icon_boots', desc: '이동 속도 +2.5% · 투사체 속도 +2% / pt' },
      { id: 'crit', name: '치명타 (LUK)', icon: 'icon_clover', desc: '치명타 확률 +2% · 공격 범위 +1.5% / pt' },
      { id: 'cooldown', name: '흡혈/치피 (INT)', icon: 'icon_tome', desc: '생명력 흡수 +0.4% · 치명타 피해 +4% / pt' },
    ],

    ENEMIES: {
      slime: { name: '그린 슬라임', sprite: 'slime', hp: 22, speed: 78, damage: 7, exp: 3, radius: 13, scale: 2.2 },
      blueslime: { name: '블루 슬라임', sprite: 'blueslime', hp: 34, speed: 117, damage: 9, exp: 5, radius: 13, scale: 2.2 },
      goblin: { name: '고블린', sprite: 'goblin', hp: 55, speed: 126, damage: 12, exp: 7, radius: 14, scale: 2.4 },
      bat: { name: '동굴 박쥐', sprite: 'bat', hp: 40, speed: 168, damage: 11, exp: 6, radius: 12, scale: 2.2 },
      skeleton: { name: '스켈레톤', sprite: 'skeleton', hp: 95, speed: 114, damage: 16, exp: 11, radius: 15, scale: 2.5 },
      orc: { name: '오크 전사', sprite: 'orc', hp: 185, speed: 102, damage: 22, exp: 18, radius: 18, scale: 2.8 },
      darkknight: { name: '다크 나이트', sprite: 'darkknight', hp: 310, speed: 129, damage: 28, exp: 28, radius: 19, scale: 2.9 },
      kingslime: { name: '킹 슬라임', sprite: 'kingslime', hp: 950, speed: 93, damage: 24, exp: 80, radius: 30, scale: 3.4, isBoss: true, isElite: true },
      dragon: { name: '마왕 레드 드래곤', sprite: 'dragon', hp: 9500, speed: 111, damage: 36, exp: 500, radius: 44, scale: 4.2, isBoss: true, isFinalBoss: true },
    },

    SHOP_UPGRADES: [
      { id: 'hp', name: '생명의 축복', icon: 'icon_pendant', maxLevel: 5, baseCost: 40, costStep: 45, desc: '시작 최대 HP +20 / 레벨' },
      { id: 'might', name: '용사의 투지', icon: 'icon_ring', maxLevel: 5, baseCost: 50, costStep: 55, desc: '기본 공격력 +8% / 레벨' },
      { id: 'speed', name: '바람의 가호', icon: 'icon_boots', maxLevel: 5, baseCost: 40, costStep: 45, desc: '이동 속도 +6% / 레벨' },
      { id: 'exp', name: '성장의 지혜', icon: 'gem_green', maxLevel: 5, baseCost: 40, costStep: 45, desc: '경험치 획득량 +15% / 레벨' },
      { id: 'atkSpeed', name: '신속의 가호', icon: 'icon_quiver', maxLevel: 5, baseCost: 60, costStep: 65, desc: '모든 스킬 공격 속도 +8% / 레벨' },
      { id: 'lifesteal', name: '흡혈의 축복', icon: 'icon_pendant', maxLevel: 5, baseCost: 55, costStep: 60, desc: '적에게 준 피해의 1.5% HP 흡수 / 레벨' },
      { id: 'crit', name: '예리한 눈', icon: 'icon_clover', maxLevel: 5, baseCost: 50, costStep: 55, desc: '기본 치명타 확률 +4% / 레벨' },
      { id: 'critDmg', name: '치명적 일격', icon: 'icon_pierce', maxLevel: 5, baseCost: 55, costStep: 60, desc: '치명타 피해량 +15% / 레벨' },
      { id: 'greed', name: '황금의 손', icon: 'coin', maxLevel: 5, baseCost: 45, costStep: 50, desc: '골드 획득량 +20% / 레벨' },
    ],
  };

  // Persistent Save Manager (v2 Hard Reset for balanced economy & LV.15 skill tree)
  const SAVE_KEY = 'retro_survivor_save_v2';
  try { localStorage.removeItem('retro_survivor_save_v1'); } catch (e) {}
  const defaultSave = {
    gold: 0,
    bestTime: 0,
    bestKills: 0,
    clears: 0,
    clearLevel: 1,
    clearExp: 0,
    startBuild: {
      skills: {},
      mastery: 0,
      stats: { hp: 0, might: 0, atkSpeed: 0, speed: 0, crit: 0, cooldown: 0 },
    },
    upgrades: { hp: 0, might: 0, speed: 0, exp: 0, atkSpeed: 0, lifesteal: 0, crit: 0, critDmg: 0, greed: 0 },
    equipment: { weapon: null, armor: null, gloves: null, amulet: null, ring1: null, ring2: null },
    autoSell: { common: false, magic: false, rare: false },
    pauseOnLevelUp: true,
    pauseOnInventory: true,
    pauseOnStats: true,
    pauseOnSkills: true,
    beginnerGuide: true,
    tutorialSeen: { levelup: false, stats: false, loot: false },
  };

  RS.save = {
    data: null,
    load() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const eq = Object.assign({}, defaultSave.equipment, parsed.equipment || {});
          // Migrate legacy single 'ring' slot into 'ring1' without losing equipped ring
          if (eq.ring && !eq.ring1) {
            eq.ring1 = eq.ring;
          }
          delete eq.ring;
          const sb = parsed.startBuild || {};
          const up = Object.assign({}, defaultSave.upgrades, parsed.upgrades || {});
          // Migrate legacy 'cooldown' shop upgrade into 'atkSpeed'
          if (up.cooldown && !up.atkSpeed) {
            up.atkSpeed = up.cooldown;
          }
          delete up.cooldown;
          this.data = Object.assign({}, defaultSave, parsed, {
            upgrades: up,
            equipment: eq,
            autoSell: Object.assign({}, defaultSave.autoSell, parsed.autoSell || {}),
            startBuild: {
              skills: Object.assign({}, sb.skills || {}),
              mastery: sb.mastery || 0,
              stats: Object.assign({}, defaultSave.startBuild.stats, sb.stats || {}),
            },
            tutorialSeen: Object.assign({}, defaultSave.tutorialSeen, parsed.tutorialSeen || {}),
          });
        } else {
          this.data = JSON.parse(JSON.stringify(defaultSave));
        }
      } catch (e) {
        this.data = JSON.parse(JSON.stringify(defaultSave));
      }
      return this.data;
    },
    setEquipment(eq) {
      this.data.equipment = JSON.parse(JSON.stringify(eq));
      this.persist();
    },
    setAutoSell(rarity, enabled) {
      if (!this.data.autoSell) this.data.autoSell = { common: false, magic: false, rare: false };
      this.data.autoSell[rarity] = !!enabled;
      this.persist();
    },
    setPauseOnLevelUp(enabled) {
      this.data.pauseOnLevelUp = !!enabled;
      this.persist();
    },
    setPauseOnInventory(enabled) {
      this.data.pauseOnInventory = !!enabled;
      this.persist();
    },
    setPauseOnStats(enabled) {
      this.data.pauseOnStats = !!enabled;
      this.persist();
    },
    setPauseOnSkills(enabled) {
      this.data.pauseOnSkills = !!enabled;
      this.persist();
    },
    setBeginnerGuide(enabled) {
      this.data.beginnerGuide = !!enabled;
      if (enabled) {
        this.data.tutorialSeen = { levelup: false, stats: false, loot: false };
      }
      this.persist();
    },
    markTutorialSeen(key) {
      if (!this.data.tutorialSeen) this.data.tutorialSeen = { levelup: false, stats: false, loot: false };
      this.data.tutorialSeen[key] = true;
      this.persist();
    },
    getStartBudget() {
      const lv = Math.max(1, this.data.clearLevel || 1);
      const sb = this.data.startBuild || defaultSave.startBuild;
      const totalSkills = lv - 1;
      const totalStats = (lv - 1) * 3;
      const usedSkills = Object.values(sb.skills || {}).reduce((s, v) => s + (v || 0), 0) + (sb.mastery || 0);
      const usedStats = Object.values(sb.stats || {}).reduce((s, v) => s + (v || 0), 0);
      return {
        totalSkills,
        totalStats,
        usedSkills,
        usedStats,
        remainSkills: Math.max(0, totalSkills - usedSkills),
        remainStats: Math.max(0, totalStats - usedStats),
      };
    },
    spendStartSkill(skillId) {
      const b = this.getStartBudget();
      if (b.remainSkills <= 0) return false;
      const sb = this.data.startBuild;
      if (skillId === 'mastery') {
        sb.mastery = (sb.mastery || 0) + 1;
        this.persist();
        return true;
      }
      const def = DATA.WEAPONS[skillId];
      if (!def) return false;
      // Check prerequisite
      for (const br of DATA.SKILL_TREE) {
        for (const node of br.nodes) {
          if (node.id === skillId && node.reqId) {
            const reqBase = node.reqId === 'multi_shot' ? 1 : 0;
            const reqLv = reqBase + (sb.skills[node.reqId] || 0);
            if (reqLv < node.reqLv) return false;
          }
        }
      }
      const baseLv = skillId === 'multi_shot' ? 1 : 0;
      const curLv = baseLv + (sb.skills[skillId] || 0);
      if (curLv >= def.maxLevel) return false;
      sb.skills[skillId] = (sb.skills[skillId] || 0) + 1;
      this.persist();
      return true;
    },
    spendStartStat(statId, amount = 1) {
      const b = this.getStartBudget();
      if (b.remainStats <= 0) return false;
      const spend = Math.min(amount, b.remainStats);
      if (spend <= 0) return false;
      this.data.startBuild.stats[statId] = (this.data.startBuild.stats[statId] || 0) + spend;
      this.persist();
      return true;
    },
    resetStartSkills() {
      this.data.startBuild.skills = {};
      this.data.startBuild.mastery = 0;
      this.persist();
    },
    resetStartStats() {
      this.data.startBuild.stats = { hp: 0, might: 0, atkSpeed: 0, speed: 0, crit: 0, cooldown: 0 };
      this.persist();
    },
    persist() {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
      } catch (e) {
        // ignore storage errors
      }
    },
    addGold(amount) {
      this.data.gold += Math.floor(amount);
      this.persist();
    },
    addClearExp(amount) {
      if (!this.data.clearLevel || this.data.clearLevel < 1) this.data.clearLevel = 1;
      if (typeof this.data.clearExp !== 'number') this.data.clearExp = 0;
      const beforeLv = this.data.clearLevel;
      this.data.clearExp += amount;
      // 1->2 needs 1, 2->3 needs 2, 3->4 needs 3, ..., N->N+1 needs N
      while (this.data.clearExp >= this.data.clearLevel) {
        this.data.clearExp -= this.data.clearLevel;
        this.data.clearLevel++;
      }
      this.persist();
      return { gained: amount, beforeLv, afterLv: this.data.clearLevel, curExp: this.data.clearExp, needExp: this.data.clearLevel };
    },
    getUpgradeCost(upgradeDef) {
      const lv = this.data.upgrades[upgradeDef.id] || 0;
      return upgradeDef.baseCost + lv * upgradeDef.costStep;
    },
    buyUpgrade(id) {
      const def = DATA.SHOP_UPGRADES.find((u) => u.id === id);
      if (!def) return false;
      const lv = this.data.upgrades[id] || 0;
      if (lv >= def.maxLevel) return false;
      const cost = this.getUpgradeCost(def);
      if (this.data.gold < cost) return false;
      this.data.gold -= cost;
      this.data.upgrades[id] = lv + 1;
      this.persist();
      return true;
    },
  };

  RS.save.load();
  RS.DATA = DATA;

  // Helper: Pierce % by skill level (LV.0 = 0%, LV.1 = 5% ... LV.15 = 100%)
  RS.getPiercePercent = function (lv) {
    if (!lv || lv <= 0) return 0;
    if (lv >= 15) return 100;
    return Math.round(5 + ((lv - 1) / 14) * 95);
  };

  // --- DIABLO-STYLE LOOT GENERATOR ---
  const RARITIES = {
    common: { id: 'common', label: '일반', color: '#e6e8f0', affixes: 1, mult: 1.0, sellGold: 2 },
    magic: { id: 'magic', label: '매직', color: '#5aa9ff', affixes: 2, mult: 1.35, sellGold: 4 },
    rare: { id: 'rare', label: '레어', color: '#ffd93b', affixes: 3, mult: 1.75, sellGold: 8 },
    legendary: { id: 'legendary', label: '전설', color: '#ff8c26', affixes: 4, mult: 2.35, sellGold: 18 },
    mythic: { id: 'mythic', label: '신화', color: '#ff3b8d', affixes: 5, mult: 3.2, sellGold: 40 },
  };

  const SLOTS = {
    weapon: {
      id: 'weapon',
      label: '무기',
      icon: 'loot_weapon',
      bases: ['철제 장검', '룬 블레이드', '마법 지팡이', '엘프의 활', '전투 도끼'],
      legendaryNames: ['용살자의 대검', '별빛의 파멸검', '태양왕의 홀', '폭풍의 영혼궁'],
      mythicNames: ['절대영도의 신궁', '성좌를 꿰뚫는 활', '창세신화의 천궁'],
      primaryPool: ['might', 'atkSpeed', 'crit', 'critDmg', 'lifesteal'],
    },
    armor: {
      id: 'armor',
      label: '갑옷',
      icon: 'loot_armor',
      bases: ['가죽 갑옷', '미스릴 흉갑', '기사의 판금', '대마법사 로브'],
      legendaryNames: ['불사조의 성갑', '티탄의 수호판금', '그림자 군주의 망토'],
      mythicNames: ['서리황제의 불멸성갑', '영원의 발키리 갑주', '신화의 에테르 망토'],
      primaryPool: ['maxHp', 'armor', 'regen'],
    },
    gloves: {
      id: 'gloves',
      label: '장갑',
      icon: 'loot_gloves',
      bases: ['가죽 장갑', '사냥꾼의 토시', '명사수의 장갑', '미스릴 건틀릿'],
      legendaryNames: ['신속의 엘프 장갑', '폭풍사수의 건틀릿', '천수관음의 토시'],
      mythicNames: ['천신 신속의 건틀릿', '광속의 성좌 장갑', '서리폭풍의 명사수 토시'],
      primaryPool: ['atkSpeed', 'atkSpeed', 'atkSpeed', 'crit', 'critDmg'],
    },
    ring: {
      id: 'ring',
      label: '반지',
      icon: 'loot_ring',
      bases: ['구리 반지', '사파이어 링', '루비 인장반지', '고대의 가락지'],
      legendaryNames: ['요르단의 반지', '무한 마력의 고리', '황금 군주의 인장'],
      mythicNames: ['창세의 절대반지', '영겁의 성좌 고리', '서리여왕의 얼음반지'],
      primaryPool: ['crit', 'critDmg', 'might', 'speed', 'lifesteal', 'greed'],
    },
    amulet: {
      id: 'amulet',
      label: '부적',
      icon: 'loot_amulet',
      bases: ['수호 목걸이', '별의 펜던트', '현자의 부적', '마력 수정 목걸이'],
      legendaryNames: ['마라의 만화경', '대천사의 축복', '드래곤의 심장'],
      mythicNames: ['영원의 별빛 성유물', '절대신화의 심장', '서리용제의 결정'],
      primaryPool: ['atkSpeed', 'critDmg', 'maxHp', 'regen', 'lifesteal'],
    },
  };

  const PREFIXES = ['날카로운', '견고한', '신속한', '고대의', '축복받은', '폭풍의', '화염의', '탐욕의', '수호의'];

  const AFFIX_DEFS = {
    might: { label: '공격력', min: 5, max: 11, suffix: '%', isPct: true },
    atkSpeed: { label: '공격 속도', min: 6, max: 14, suffix: '%', isPct: true },
    lifesteal: { label: '생명력 흡수', min: 1, max: 3, suffix: '%', isPct: true },
    maxHp: { label: '최대 HP', min: 12, max: 28, suffix: '', isPct: false },
    armor: { label: '방어력', min: 1, max: 3, suffix: '', isPct: false },
    speed: { label: '이동속도', min: 4, max: 9, suffix: '%', isPct: true },
    crit: { label: '치명타율', min: 3, max: 7, suffix: '%', isPct: true },
    critDmg: { label: '치명타 피해', min: 12, max: 24, suffix: '%', isPct: true },
    regen: { label: '초당 HP 재생', min: 1, max: 2, suffix: '', isPct: false },
    greed: { label: '골드 획득', min: 10, max: 22, suffix: '%', isPct: true },
  };

  let lootUid = 1;
  // Ensure new loot UIDs never collide with persisted equipped items
  Object.values(RS.save.data.equipment || {}).forEach((it) => {
    if (it && it.uid >= lootUid) lootUid = it.uid + 1;
  });

  RS.loot = {
    RARITIES,
    SLOTS,
    AFFIX_DEFS,
    generate(minute = 0, forcedMinRarity = null, legBonus = 0, allowMythic = false, allowLegendary = true) {
      // Roll rarity (Legendary & Mythic are Boss-only when allowLegendary is false!)
      const r = Math.random();
      const mythicChance = (allowLegendary && allowMythic) ? Math.min(0.12, 0.03 + minute * 0.009) : 0;
      const legChance = allowLegendary ? Math.min(0.32, 0.04 + minute * 0.014 + legBonus) : 0;
      const rareChance = Math.min(0.32, 0.14 + minute * 0.02);
      const magicChance = 0.42;

      let rarityKey = 'common';
      if (r < mythicChance) rarityKey = 'mythic';
      else if (r < mythicChance + legChance) rarityKey = 'legendary';
      else if (r < mythicChance + legChance + rareChance) rarityKey = 'rare';
      else if (r < mythicChance + legChance + rareChance + magicChance) rarityKey = 'magic';

      if (forcedMinRarity) {
        const order = ['common', 'magic', 'rare', 'legendary', 'mythic'];
        if (order.indexOf(rarityKey) < order.indexOf(forcedMinRarity)) {
          rarityKey = forcedMinRarity;
        }
      }

      const rarity = RARITIES[rarityKey];
      const slotKeys = Object.keys(SLOTS);
      const slotDef = SLOTS[slotKeys[Math.floor(Math.random() * slotKeys.length)]];

      let name;
      if (rarityKey === 'mythic' && slotDef.mythicNames) {
        name = slotDef.mythicNames[Math.floor(Math.random() * slotDef.mythicNames.length)];
      } else if (rarityKey === 'legendary') {
        name = slotDef.legendaryNames[Math.floor(Math.random() * slotDef.legendaryNames.length)];
      } else if (rarityKey === 'common') {
        name = slotDef.bases[Math.floor(Math.random() * slotDef.bases.length)];
      } else {
        const pref = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
        const base = slotDef.bases[Math.floor(Math.random() * slotDef.bases.length)];
        name = `${pref} ${base}`;
      }

      // Roll unique affixes
      const allStatKeys = Object.keys(AFFIX_DEFS);
      const chosenKeys = [];
      // Always include 1 primary stat for that slot
      const firstKey = slotDef.primaryPool[Math.floor(Math.random() * slotDef.primaryPool.length)];
      chosenKeys.push(firstKey);

      while (chosenKeys.length < rarity.affixes) {
        const candidate = allStatKeys[Math.floor(Math.random() * allStatKeys.length)];
        if (!chosenKeys.includes(candidate)) chosenKeys.push(candidate);
      }

      const stats = {};
      const timeBonus = 1 + minute * 0.05;
      chosenKeys.forEach((k) => {
        const def = AFFIX_DEFS[k];
        const raw = def.min + Math.random() * (def.max - def.min);
        stats[k] = Math.max(1, Math.round(raw * rarity.mult * timeBonus));
      });

      const item = {
        uid: lootUid++,
        slot: slotDef.id,
        slotLabel: slotDef.label,
        icon: slotDef.icon,
        rarity: rarityKey,
        rarityLabel: rarity.label,
        color: rarity.color,
        name,
        stats,
        sellGold: rarity.sellGold,
      };
      item.itemLevel = this.calcItemLevel(item);
      item.sellGold = Math.max(1, Math.round(rarity.sellGold + item.itemLevel * 0.06));
      return item;
    },
    calcItemLevel(item) {
      if (!item) return 1;
      const rarityBase = { common: 4, magic: 10, rare: 18, legendary: 28, mythic: 48 }[item.rarity] || 4;
      let powerScore = 0;
      Object.entries(item.stats || {}).forEach(([k, val]) => {
        const def = AFFIX_DEFS[k];
        if (def) powerScore += (val / def.max) * 14;
      });
      return Math.max(1, Math.round(rarityBase + powerScore));
    },
    getItemLevel(item) {
      if (!item) return 0;
      if (typeof item.itemLevel === 'number') return item.itemLevel;
      item.itemLevel = this.calcItemLevel(item);
      return item.itemLevel;
    },
    getAverageItemLevel(equipment) {
      if (!equipment) return 0;
      const slots = ['weapon', 'armor', 'gloves', 'amulet', 'ring1', 'ring2'];
      let total = 0;
      slots.forEach((k) => {
        if (equipment[k]) total += this.getItemLevel(equipment[k]);
      });
      return Math.round((total / slots.length) * 10) / 10;
    },
    formatStatLine(key, val) {
      if (key === 'cooldown') return `공격 속도 +${val}%`;
      const def = AFFIX_DEFS[key];
      if (!def) return '';
      return `${def.label} +${val}${def.suffix}`;
    },
  };
})(window.RetroSurvivor);
