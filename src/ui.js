// UI Controller: Title, Character Select, Shop, Codex, HUD, LevelUp, Chest, Result
window.RetroSurvivor = window.RetroSurvivor || {};

(function (RS) {
  const { DATA, sprites, audio, save } = RS;

  let selectedCharId = 'archer';
  let selectedStageId = 1;
  let currentLevelChoices = [];
  let selectedInvRef = null; // { source: 'bag' | 'equip', uid?: number, slot?: string }
  let lastRenderedStatPts = -1;
  let lastRenderedSkillPts = -1;
  let closeWarned = false;
  let toastTimer = null;
  let game = null;

  const $ = (id) => document.getElementById(id);

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function updateMetaStats() {
    $('meta-gold').textContent = save.data.gold;
    $('meta-time').textContent = formatTime(save.data.bestTime);
    $('meta-kills').textContent = save.data.bestKills;
    $('meta-clears').textContent = save.data.clears;
    const clearLv = save.data.clearLevel || 1;
    if ($('meta-startlv')) $('meta-startlv').textContent = `LV.${clearLv}`;
    const eqCount = Object.values(save.data.equipment || {}).filter(Boolean).length;
    const avgIlv = RS.loot.getAverageItemLevel(save.data.equipment);
    if ($('meta-equip')) $('meta-equip').textContent = `${eqCount}/6 (평균 iLv ${avgIlv})`;
    $('shop-gold').textContent = save.data.gold;
  }

  function renderCharacterSelect() {
    const grid = $('char-grid');
    grid.innerHTML = '';
    const visibleChars = DATA.CHARACTERS.filter((c) => !c.hidden);
    if (!visibleChars.some((c) => c.id === selectedCharId) && visibleChars.length > 0) {
      selectedCharId = visibleChars[0].id;
    }
    visibleChars.forEach((c) => {
      const wDef = DATA.WEAPONS[c.startWeapon];
      const card = document.createElement('div');
      card.className = 'char-card' + (c.id === selectedCharId ? ' selected' : '');
      card.innerHTML = `
        <div class="char-sprite-wrap">
          <img class="char-sprite-img" src="${sprites.getIconDataUrl(c.sprite + '_0', 3)}" alt="${c.name}" />
          <img class="char-weapon-img" src="${sprites.getIconDataUrl(wDef.icon, 3)}" alt="${wDef.name}" title="시작 무기: ${wDef.name}" />
        </div>
        <div class="char-name">${c.name}</div>
        <div class="char-stats">HP ${c.maxHp} · 이속 ${c.speed} · 치명 ${Math.round(c.crit * 100)}%</div>
        <div class="char-desc">${c.desc}</div>
      `;
      card.addEventListener('click', () => {
        audio.playClick();
        selectedCharId = c.id;
        renderCharacterSelect();
      });
      grid.appendChild(card);
    });
  }

  function renderStageSelect() {
    const grid = $('stage-grid');
    if (!grid) return;
    grid.innerHTML = '';
    DATA.STAGES.forEach((st) => {
      const card = document.createElement('div');
      const tierCls = st.id >= 3 ? 'hell' : st.id === 2 ? 'hard' : '';
      card.className = 'stage-card' + (tierCls ? ` ${tierCls}` : '') + (st.id === selectedStageId ? ' selected' : '');
      card.innerHTML = `
        <div class="stage-top">
          <span class="stage-name">${st.name}</span>
          <span class="stage-badge ${tierCls}">${st.badge}</span>
        </div>
        <div class="stage-desc">${st.desc}</div>
      `;
      card.addEventListener('click', () => {
        audio.playClick();
        selectedStageId = st.id;
        renderStageSelect();
      });
      grid.appendChild(card);
    });
  }

  function renderShop() {
    updateMetaStats();
    const clearBox = $('clear-exp-box');
    if (clearBox) {
      const lv = save.data.clearLevel || 1;
      const cur = save.data.clearExp || 0;
      const need = lv;
      const pct = Math.min(100, (cur / need) * 100);
      const b = save.getStartBudget();
      clearBox.innerHTML = `
        <div class="clear-exp-top">
          <span>⭐ 시작 레벨 숙련도: LV.${lv} (시작 시 +${b.totalSkills} 스킬PT / +${b.totalStats} 스탯PT)</span>
          <span>클리어 EXP: ${cur} / ${need}</span>
        </div>
        <div class="clear-exp-bar-bg"><div class="clear-exp-bar-fill" style="width:${pct}%"></div></div>
        <div class="clear-exp-desc">스테이지 클리어 시 자동 누적! (STAGE 1: +1 EXP · STAGE 2: +2 EXP · STAGE 3: +3 EXP | 필요 EXP: 1→2→3...→N)</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">
          <button id="btn-open-preset-skills" class="pixel-btn sm-btn primary-btn">🌳 시작 스킬 미리 찍기 (${b.usedSkills}/${b.totalSkills})</button>
          <button id="btn-open-preset-stats" class="pixel-btn sm-btn info-btn">📊 시작 스탯 미리 찍기 (${b.usedStats}/${b.totalStats})</button>
          <button id="btn-reset-all-preset" class="pixel-btn sm-btn danger-btn">↺ 시작 빌드 전체 초기화</button>
        </div>
      `;
      $('btn-open-preset-skills').addEventListener('click', () => {
        audio.playClick();
        renderPresetSkillsModal();
        $('modal-preset-skills').classList.remove('hidden');
      });
      $('btn-open-preset-stats').addEventListener('click', () => {
        audio.playClick();
        renderPresetStatsModal();
        $('modal-preset-stats').classList.remove('hidden');
      });
      $('btn-reset-all-preset').addEventListener('click', () => {
        audio.playClick();
        save.resetStartSkills();
        save.resetStartStats();
        renderShop();
      });
    }
    const grid = $('shop-grid');
    grid.innerHTML = '';
    DATA.SHOP_UPGRADES.forEach((u) => {
      const lv = save.data.upgrades[u.id] || 0;
      const isMax = lv >= u.maxLevel;
      const cost = save.getUpgradeCost(u);
      const canAfford = !isMax && save.data.gold >= cost;

      let pipsHtml = '';
      for (let i = 0; i < u.maxLevel; i++) {
        pipsHtml += `<span class="pip ${i < lv ? 'filled' : ''}"></span>`;
      }

      const card = document.createElement('div');
      card.className = 'shop-card';
      card.innerHTML = `
        <img src="${sprites.getIconDataUrl(u.icon, 3)}" alt="${u.name}" />
        <div class="shop-info">
          <div class="shop-name">${u.name} (LV.${lv}/${u.maxLevel})</div>
          <div class="shop-desc">${u.desc}</div>
          <div class="shop-pips">${pipsHtml}</div>
        </div>
        <button class="pixel-btn ${canAfford ? 'gold-btn' : ''}" ${!canAfford ? 'disabled' : ''}>
          ${isMax ? 'MAX' : `${cost}G`}
        </button>
      `;
      const btn = card.querySelector('button');
      btn.addEventListener('click', () => {
        if (save.buyUpgrade(u.id)) {
          audio.playCoin();
          renderShop();
        }
      });
      grid.appendChild(card);
    });
  }

  function renderStageSelect() {
    const grid = $('stage-grid');
    if (!grid) return;
    grid.innerHTML = '';
    DATA.STAGES.forEach((st) => {
      const card = document.createElement('div');
      const tierCls = st.id >= 3 ? 'hell' : st.id === 2 ? 'hard' : '';
      card.className = 'stage-card' + (tierCls ? ` ${tierCls}` : '') + (st.id === selectedStageId ? ' selected' : '');
      card.innerHTML = `
        <div class="stage-top">
          <span class="stage-name">${st.name}</span>
          <span class="stage-badge ${tierCls}">${st.badge}</span>
        </div>
        <div class="stage-desc">${st.desc}</div>
      `;
      card.addEventListener('click', () => {
        audio.playClick();
        selectedStageId = st.id;
        renderStageSelect();
      });
      grid.appendChild(card);
    });
  }

  function renderPresetSkillsModal() {
    const b = save.getStartBudget();
    const sb = save.data.startBuild;
    $('preset-skill-pts').textContent = b.remainSkills;

    const grid = $('preset-skill-grid');
    grid.innerHTML = '';

    DATA.SKILL_TREE.forEach((branch) => {
      const col = document.createElement('div');
      col.className = 'tree-branch' + (branch.nodes.length === 1 ? ' single-node' : '');
      col.innerHTML = `<div class="tree-branch-title" style="color:${branch.color}">${branch.branch}</div>`;

      branch.nodes.forEach((node, idx) => {
        const def = DATA.WEAPONS[node.id];
        const evoDef = DATA.EVOLUTIONS[def.evolveTo];
        const baseLv = node.id === 'multi_shot' ? 1 : 0;
        const lv = baseLv + ((sb.skills && sb.skills[node.id]) || 0);
        const evolved = lv >= def.maxLevel;

        let unlocked = true;
        if (node.reqId) {
          const reqBase = node.reqId === 'multi_shot' ? 1 : 0;
          const reqLv = reqBase + ((sb.skills && sb.skills[node.reqId]) || 0);
          unlocked = reqLv >= node.reqLv;
        }
        const canUpgrade = unlocked && !evolved && b.remainSkills > 0;

        if (idx > 0) {
          const arrow = document.createElement('div');
          arrow.className = 'tree-arrow' + (unlocked ? ' unlocked' : '');
          arrow.textContent = '➡';
          col.appendChild(arrow);
        }

        const card = document.createElement('div');
        card.className =
          'tree-node' +
          (!unlocked ? ' locked' : '') +
          (lv > 0 && !evolved ? ' active' : '') +
          (evolved ? ' evolved maxed' : '');

        const iconKey = evolved ? evoDef.icon : def.icon;
        const title = evolved ? `★ ${evoDef.name}` : def.name;
        const lvText = evolved ? '★ 각성 완료 (MAX)' : `LV.${lv} / ${def.maxLevel}`;
        const reqDef = node.reqId ? DATA.WEAPONS[node.reqId] : null;

        const descText = node.id === 'pierce_shot'
          ? (evolved
            ? evoDef.desc
            : `현재 관통 확률 ${RS.getPiercePercent(lv)}% ➡ 다음 LV.${lv + 1}: ${RS.getPiercePercent(lv + 1)}%`)
          : (evolved ? evoDef.desc : (lv === 0 ? def.desc : (def.levelUps[lv] || def.desc)));

        card.innerHTML = `
          <div class="tree-node-top">
            <img src="${sprites.getIconDataUrl(iconKey, 3)}" alt="" />
            <div>
              <div class="tree-node-name">${title}</div>
              <div class="tree-node-lv">${lvText}</div>
            </div>
          </div>
          <div class="tree-node-desc">${descText}</div>
          ${!unlocked && reqDef ? `<div class="tree-node-req">🔒 선행: ${reqDef.name} LV.${node.reqLv} 필요</div>` : ''}
          ${canUpgrade ? `<div style="margin-top:6px;text-align:right;"><span class="choice-badge" style="background:#2f8f46;">클릭하여 미리 찍기 (-1 PT)</span></div>` : ''}
        `;

        if (unlocked && !evolved) {
          card.addEventListener('click', () => {
            if (save.spendStartSkill(node.id)) {
              audio.playClick();
              renderPresetSkillsModal();
            }
          });
        }
        col.appendChild(card);
      });
      grid.appendChild(col);
    });

    const bar = $('preset-mastery-bar');
    bar.innerHTML = `
      <div>
        <div style="font-size:14px;font-weight:900;color:#ffd93b;">★ 궁수의 극의 (LV.${sb.mastery || 0})</div>
        <div style="font-size:12px;color:#c7cce0;">모든 스킬 공격력 +8% · 공격 속도 +4% / 레벨</div>
      </div>
      <button id="btn-preset-mastery" class="pixel-btn gold-btn sm-btn" ${b.remainSkills < 1 ? 'disabled' : ''}>+1 강화 (-1 PT)</button>
    `;
    $('btn-preset-mastery').addEventListener('click', () => {
      if (save.spendStartSkill('mastery')) {
        audio.playClick();
        renderPresetSkillsModal();
      }
    });
  }

  function renderPresetStatsModal() {
    const b = save.getStartBudget();
    const stData = save.data.startBuild.stats || {};
    $('preset-stat-pts').textContent = b.remainStats;

    const list = $('preset-stat-list');
    list.innerHTML = '';
    DATA.STAT_DEFS.forEach((st) => {
      const lv = stData[st.id] || 0;
      const row = document.createElement('div');
      row.className = 'stat-row';
      row.innerHTML = `
        <img src="${sprites.getIconDataUrl(st.icon, 2)}" alt="" />
        <div class="stat-row-info">
          <div class="stat-row-name">${st.name} <span class="stat-row-lv">LV.${lv}</span></div>
          <div class="stat-row-desc">${st.desc}</div>
        </div>
        <div class="stat-row-btns">
          <button class="pixel-btn sm-btn primary-btn btn-p-1" ${b.remainStats < 1 ? 'disabled' : ''}>+1</button>
          <button class="pixel-btn sm-btn gold-btn btn-p-5" ${b.remainStats < 1 ? 'disabled' : ''}>+5</button>
        </div>
      `;
      row.querySelector('.btn-p-1').addEventListener('click', () => {
        if (save.spendStartStat(st.id, 1)) {
          audio.playClick();
          renderPresetStatsModal();
        }
      });
      row.querySelector('.btn-p-5').addEventListener('click', () => {
        if (save.spendStartStat(st.id, 5)) {
          audio.playClick();
          renderPresetStatsModal();
        }
      });
      list.appendChild(row);
    });
  }

  function renderCodex() {
    const list = $('codex-list');
    list.innerHTML = '';
    Object.values(DATA.EVOLUTIONS).forEach((evo) => {
      const wDef = DATA.WEAPONS[evo.baseWeapon];
      const row = document.createElement('div');
      row.className = 'codex-row';
      row.innerHTML = `
        <div class="codex-pair">
          <span class="codex-item">
            <img src="${sprites.getIconDataUrl(wDef.icon, 3)}" alt="" />
            ${wDef.name} (LV.${wDef.maxLevel} 만렙)
          </span>
          <span>→</span>
          <span class="codex-item codex-evo">
            <img src="${sprites.getIconDataUrl(evo.icon, 3)}" alt="" />
            ★ ${evo.name}
          </span>
        </div>
        <div class="codex-desc">${evo.desc}</div>
      `;
      list.appendChild(row);
    });
  }

  function updateMuteButtons() {
    const muted = audio.muted;
    $('btn-mute-title').textContent = muted ? '🔇 사운드 OFF' : '🔊 사운드 ON';
    $('btn-mute-hud').textContent = muted ? '🔇' : '🔊';
  }

  function updateGuideButtons() {
    const on = save.data.beginnerGuide !== false;
    if ($('btn-guide-title')) $('btn-guide-title').textContent = on ? '💡 초보자 가이드 ON' : '💡 초보자 가이드 OFF';
    if ($('btn-guide-pause')) $('btn-guide-pause').textContent = on ? '💡 초보자 가이드 ON' : '💡 초보자 가이드 OFF';
  }

  function showContextualGuide(key) {
    const titleEl = $('guide-title');
    const bodyEl = $('guide-body');
    const actEl = $('guide-actions');
    actEl.innerHTML = '';

    const closeGuide = (afterAction) => {
      audio.playClick();
      $('modal-guide').classList.add('hidden');
      if (game) game.resume();
      if (afterAction) afterAction();
    };

    if (key === 'levelup') {
      titleEl.textContent = '🎉 레벨업! 스킬 & 스탯을 함께 올려보세요!';
      bodyEl.innerHTML = `
        레벨이 오를 때마다 <strong>스킬 포인트 +1</strong>과 <strong>스탯 포인트 +3</strong>을 <strong>동시에</strong> 받습니다!<br /><br />
        👉 <strong>T 키 (🌳 T)</strong>로 새 궁수 스킬을 배우고,<br />
        👉 <strong>C 키 (📊 C)</strong>로 공격력·공속·체력 스탯도 함께 올려보세요!
      `;
      const btnSkill = document.createElement('button');
      btnSkill.className = 'pixel-btn primary-btn';
      btnSkill.textContent = '🌳 스킬 찍으러 가기 (T)';
      btnSkill.addEventListener('click', () => closeGuide(() => game && game.toggleSkills()));

      const btnStat = document.createElement('button');
      btnStat.className = 'pixel-btn info-btn';
      btnStat.textContent = '📊 스탯 찍으러 가기 (C)';
      btnStat.addEventListener('click', () => closeGuide(() => game && game.toggleStats()));

      const btnLater = document.createElement('button');
      btnLater.className = 'pixel-btn';
      btnLater.textContent = '알겠어요 (계속 싸우기)';
      btnLater.addEventListener('click', () => closeGuide());

      actEl.appendChild(btnSkill);
      actEl.appendChild(btnStat);
      actEl.appendChild(btnLater);
    } else if (key === 'stats') {
      titleEl.textContent = '📊 스탯 포인트도 올려보세요!';
      bodyEl.innerHTML = `
        스킬을 잘 배우셨어요! 이제 남은 <strong>스탯 포인트</strong>로 캐릭터 자체를 강하게 만들 수 있습니다.<br /><br />
        👉 <strong>C 키</strong> (또는 <strong>📊 C</strong> 버튼)를 눌러 <strong>데미지 · 공속 · 체력</strong> 등을 올려보세요!
      `;
      const btnGo = document.createElement('button');
      btnGo.className = 'pixel-btn info-btn';
      btnGo.textContent = '📊 지금 스탯 찍으러 가기 (C)';
      btnGo.addEventListener('click', () => closeGuide(() => game && game.toggleStats()));

      const btnLater = document.createElement('button');
      btnLater.className = 'pixel-btn';
      btnLater.textContent = '나중에 올리기';
      btnLater.addEventListener('click', () => closeGuide());

      actEl.appendChild(btnGo);
      actEl.appendChild(btnLater);
    } else if (key === 'loot') {
      titleEl.textContent = '🎒 새 장비를 획득했어요!';
      bodyEl.innerHTML = `
        몬스터에게서 떨어진 장비는 <strong>가방(I 키)</strong>에 들어갑니다.<br />
        장착한 장비는 <strong>게임이 끝나도 영구적으로 유지</strong>되니 좋은 템은 꼭 착용하세요!<br /><br />
        👉 <strong>I 키</strong> (또는 <strong>🎒 I</strong> 버튼)를 열어 더블클릭하거나 <strong>[⭐ 최고 장비 자동 장착]</strong>을 눌러보세요!
      `;
      const btnAuto = document.createElement('button');
      btnAuto.className = 'pixel-btn gold-btn';
      btnAuto.textContent = '⭐ 지금 바로 자동 장착하기';
      btnAuto.addEventListener('click', () => closeGuide(() => {
        if (game) {
          game.autoEquipBestGear();
          game.showBanner('⭐ 최고 장비가 자동으로 장착되었습니다!');
        }
      }));

      const btnOpen = document.createElement('button');
      btnOpen.className = 'pixel-btn primary-btn';
      btnOpen.textContent = '🎒 장비창 직접 열어보기 (I)';
      btnOpen.addEventListener('click', () => closeGuide(() => game && game.toggleInventory()));

      const btnLater = document.createElement('button');
      btnLater.className = 'pixel-btn';
      btnLater.textContent = '닫기';
      btnLater.addEventListener('click', () => closeGuide());

      actEl.appendChild(btnAuto);
      actEl.appendChild(btnOpen);
      actEl.appendChild(btnLater);
    }

    $('modal-guide').classList.remove('hidden');
  }

  function syncLevelUpPauseUI() {
    const pauseOn = save.data.pauseOnLevelUp !== false;
    const pairs = [
      ['btn-lvpause-on-title', 'btn-lvpause-off-title'],
      ['btn-lvpause-on-pause', 'btn-lvpause-off-pause'],
    ];
    pairs.forEach(([onId, offId]) => {
      if ($(onId)) $(onId).classList.toggle('active', pauseOn);
      if ($(offId)) $(offId).classList.toggle('active', !pauseOn);
    });
    const modalBtn = $('btn-lvpause-toggle-modal');
    if (modalBtn) {
      modalBtn.textContent = pauseOn ? '⏸ 레벨업: 멈춤' : '▶ 레벨업: 안 멈춤';
    }
    const modal = $('modal-levelup');
    if (modal) {
      modal.classList.toggle('non-blocking', !pauseOn);
    }
    if (game) game.syncLevelUpPauseMode();
  }

  function syncInvPauseUI() {
    const pauseOn = save.data.pauseOnInventory !== false;
    const btn = $('btn-invpause-toggle');
    if (btn) {
      btn.textContent = pauseOn ? '⏸ 인벤: 멈춤' : '▶ 인벤: 안 멈춤';
    }
    const modal = $('modal-inventory');
    if (modal) {
      modal.classList.toggle('non-blocking', !pauseOn);
    }
    if (game) game.syncInventoryPauseMode();
  }

  function syncStatsPauseUI() {
    const pauseOn = save.data.pauseOnStats !== false;
    const btn = $('btn-statpause-toggle');
    if (btn) {
      btn.textContent = pauseOn ? '⏸ 스탯: 멈춤' : '▶ 스탯: 안 멈춤';
    }
    const modal = $('modal-stats');
    if (modal) {
      modal.classList.toggle('non-blocking', !pauseOn);
    }
    if (game) game.syncStatsPauseMode();
  }

  function syncSkillsPauseUI() {
    const pauseOn = save.data.pauseOnSkills !== false;
    const btn = $('btn-skillpause-toggle');
    if (btn) {
      btn.textContent = pauseOn ? '⏸ 스킬: 멈춤' : '▶ 스킬: 안 멈춤';
    }
    const modal = $('modal-skills');
    if (modal) {
      modal.classList.toggle('non-blocking', !pauseOn);
    }
    if (game) game.syncSkillsPauseMode();
  }

  function renderSkillsModal() {
    if (!game || !game.player) return;
    closeWarned = false;
    if ($('btn-close-skills')) $('btn-close-skills').textContent = '닫기 (T)';
    const p = game.player;
    $('skills-points').textContent = p.skillPoints;

    const grid = $('skill-tree-grid');
    grid.innerHTML = '';

    DATA.SKILL_TREE.forEach((branch) => {
      const col = document.createElement('div');
      col.className = 'tree-branch' + (branch.nodes.length === 1 ? ' single-node' : '');
      col.innerHTML = `<div class="tree-branch-title" style="color:${branch.color}">${branch.branch}</div>`;

      branch.nodes.forEach((node, idx) => {
        const def = DATA.WEAPONS[node.id];
        const evoDef = DATA.EVOLUTIONS[def.evolveTo];
        const owned = p.weapons[node.id];
        const lv = owned ? owned.level : 0;
        const evolved = !!(owned && owned.evolved);
        const unlocked = game.isSkillUnlocked(node.id);
        const canUpgrade = unlocked && !evolved && lv < def.maxLevel && p.skillPoints > 0;

        if (idx > 0) {
          const arrow = document.createElement('div');
          arrow.className = 'tree-arrow' + (unlocked ? ' unlocked' : '');
          arrow.textContent = '➡';
          col.appendChild(arrow);
        }

        const card = document.createElement('div');
        card.className =
          'tree-node' +
          (!unlocked ? ' locked' : '') +
          (lv > 0 && !evolved ? ' active' : '') +
          (evolved ? ' evolved maxed' : '');

        const iconKey = evolved ? evoDef.icon : def.icon;
        const title = evolved ? `★ ${evoDef.name}` : def.name;
        const lvText = evolved ? '★ 각성 완료 (MAX)' : `LV.${lv} / ${def.maxLevel}`;
        const nextDesc = node.id === 'pierce_shot'
          ? (evolved
            ? evoDef.desc
            : `현재 관통 확률 ${RS.getPiercePercent(lv)}% ➡ 다음 LV.${lv + 1}: ${RS.getPiercePercent(lv + 1)}%`)
          : (evolved
            ? evoDef.desc
            : lv === 0
              ? def.desc
              : (def.levelUps[lv] || def.desc));

        const reqDef = node.reqId ? DATA.WEAPONS[node.reqId] : null;
        card.innerHTML = `
          <div class="tree-node-top">
            <img src="${sprites.getIconDataUrl(iconKey, 3)}" alt="" />
            <div>
              <div class="tree-node-name">${title}</div>
              <div class="tree-node-lv">${lvText}</div>
            </div>
          </div>
          <div class="tree-node-desc">${nextDesc}</div>
          ${!unlocked && reqDef ? `<div class="tree-node-req">🔒 선행: ${reqDef.name} LV.${node.reqLv} 필요</div>` : ''}
          ${!evolved ? `<div class="tree-node-evo">★ LV.${def.maxLevel} 각성: ${evoDef.name}</div>` : ''}
          ${canUpgrade ? `<div style="margin-top:6px;text-align:right;"><span class="choice-badge" style="background:#2f8f46;">클릭하여 투자 (-1 PT)</span></div>` : ''}
        `;

        if (unlocked && !evolved) {
          card.addEventListener('click', () => {
            if (game.spendSkillPoint(node.id)) {
              lastRenderedSkillPts = p.skillPoints;
              renderSkillsModal();
            }
          });
        }
        col.appendChild(card);
      });

      grid.appendChild(col);
    });

    // Infinite Mastery Bar for extra skill points
    const bar = $('skill-mastery-bar');
    bar.innerHTML = `
      <div>
        <div style="font-size:14px;font-weight:900;color:#ffd93b;">★ 궁수의 극의 (LV.${p.masteryLevel || 0})</div>
        <div style="font-size:12px;color:#c7cce0;">모든 스킬 공격력 +8% · 공격 속도 +4% / 레벨 (남는 스킬 포인트 무한 투자)</div>
      </div>
      <button id="btn-skill-mastery" class="pixel-btn gold-btn sm-btn" ${p.skillPoints < 1 ? 'disabled' : ''}>+1 강화 (-1 PT)</button>
    `;
    $('btn-skill-mastery').addEventListener('click', () => {
      if (game.spendSkillPoint('mastery')) {
        lastRenderedSkillPts = p.skillPoints;
        renderSkillsModal();
      }
    });

    // Inline beginner next-step hint: once skills are spent, guide right to Stats!
    const skHint = $('skills-next-hint');
    if (skHint) {
      const show = save.data.beginnerGuide !== false && p.skillPoints === 0 && p.statPoints > 0;
      if (show) {
        skHint.innerHTML = `
          <span>✨ 스킬 완료! 남은 <strong>스탯 +${p.statPoints} PT</strong>도 지금 올려보세요!</span>
          <button id="btn-hint-go-stats" class="pixel-btn sm-btn gold-btn">📊 스탯 찍으러 가기 →</button>
        `;
        skHint.classList.remove('hidden');
        $('btn-hint-go-stats').addEventListener('click', () => game && game.toggleStats());
      } else {
        skHint.classList.add('hidden');
      }
    }
  }

  function renderStatsModal() {
    if (!game || !game.player) return;
    closeWarned = false;
    if ($('btn-close-stats')) $('btn-close-stats').textContent = '닫기 (C)';
    const p = game.player;
    $('stats-points').textContent = p.statPoints;

    const list = $('stats-alloc-list');
    list.innerHTML = '';
    DATA.STAT_DEFS.forEach((st) => {
      const lv = p.allocatedStats[st.id] || 0;
      const row = document.createElement('div');
      row.className = 'stat-row';
      row.innerHTML = `
        <img src="${sprites.getIconDataUrl(st.icon, 2)}" alt="" />
        <div class="stat-row-info">
          <div class="stat-row-name">${st.name} <span class="stat-row-lv">LV.${lv}</span></div>
          <div class="stat-row-desc">${st.desc}</div>
        </div>
        <div class="stat-row-btns">
          <button class="pixel-btn sm-btn primary-btn btn-add-1" ${p.statPoints < 1 ? 'disabled' : ''}>+1</button>
          <button class="pixel-btn sm-btn gold-btn btn-add-5" ${p.statPoints < 1 ? 'disabled' : ''}>+5</button>
        </div>
      `;
      row.querySelector('.btn-add-1').addEventListener('click', () => {
        if (game.allocateStat(st.id, 1)) renderStatsModal();
      });
      row.querySelector('.btn-add-5').addEventListener('click', () => {
        if (game.allocateStat(st.id, 5)) renderStatsModal();
      });
      list.appendChild(row);
    });

    $('stats-summary-box').innerHTML = `
      <div>체력: <strong>${Math.ceil(p.hp)}/${Math.ceil(p.maxHp)}</strong></div>
      <div>방어력: <strong>${game.getArmor()}</strong></div>
      <div>공격력: <strong>${Math.round(game.getMight() * 100)}%</strong></div>
      <div>공격속도: <strong>${Math.round(game.getAttackSpeedMult() * 100)}%</strong></div>
      <div>치명타: <strong>${Math.round(game.getCritChance() * 100)}%</strong></div>
      <div>치명피해: <strong>${Math.round(game.getCritDamageMult() * 100)}%</strong></div>
      <div>이동속도: <strong>${Math.round(game.getSpeed())}</strong></div>
      <div>생명력흡수: <strong>${game.getLifesteal().toFixed(1)}%</strong></div>
    `;

    // Inline beginner next-step hint: if stats done (or open) and skill points remain
    const stHint = $('stats-next-hint');
    if (stHint) {
      const show = save.data.beginnerGuide !== false && p.statPoints === 0 && p.skillPoints > 0;
      if (show) {
        stHint.innerHTML = `
          <span>✨ 스탯 완료! 남은 <strong>스킬 +${p.skillPoints} PT</strong>도 지금 배워보세요!</span>
          <button id="btn-hint-go-skills" class="pixel-btn sm-btn primary-btn">🌳 스킬 찍으러 가기 →</button>
        `;
        stHint.classList.remove('hidden');
        $('btn-hint-go-skills').addEventListener('click', () => game && game.toggleSkills());
      } else {
        stHint.classList.add('hidden');
      }
    }
  }

  // --- HUD RENDERING ---
  let lastInvHash = '';
  function updateHud(engine) {
    const p = engine.player;
    if (!p) return;

    const pct = Math.min(100, (p.exp / p.expNext) * 100);
    $('exp-bar-fill').style.width = `${pct}%`;
    $('hud-level').textContent = `LV. ${p.level}`;
    $('hud-timer').textContent = formatTime(engine.elapsed);
    $('hud-kills').textContent = engine.kills;
    $('hud-gold').textContent = engine.runGold;
    $('hud-bag-count').textContent = p.inventory.length;
    const hasBetterGear = engine.hasBetterGearInBag();
    const invBtn = $('btn-inv-hud');
    if (invBtn) invBtn.classList.toggle('has-upgrade', hasBetterGear);

    $('hud-skill-pts').textContent = p.skillPoints;
    const skBtn = $('btn-skills-hud');
    if (skBtn) skBtn.classList.toggle('has-pts', p.skillPoints > 0);
    if (engine.skillsOpen && p.skillPoints !== lastRenderedSkillPts) {
      lastRenderedSkillPts = p.skillPoints;
      renderSkillsModal();
    }
    $('hud-stat-pts').textContent = p.statPoints;
    const stBtn = $('btn-stats-hud');
    if (stBtn) stBtn.classList.toggle('has-pts', p.statPoints > 0);
    if (engine.statsOpen && p.statPoints !== lastRenderedStatPts) {
      lastRenderedStatPts = p.statPoints;
      renderStatsModal();
    }

    // Beginner Guide HUD Callout Bubbles (show both Skills & Stats simultaneously when points exist!)
    const guideOn = save.data.beginnerGuide !== false;
    if ($('tip-skills')) $('tip-skills').classList.toggle('hidden', !(guideOn && p.skillPoints > 0 && !engine.skillsOpen));
    if ($('tip-stats')) $('tip-stats').classList.toggle('hidden', !(guideOn && p.statPoints > 0 && !engine.statsOpen));
    if ($('tip-inv')) $('tip-inv').classList.toggle('hidden', !(guideOn && hasBetterGear && !engine.inventoryOpen));

    // Sync unified 3-tab badges inside Skills / Stats / Inventory modals
    document.querySelectorAll('.tab-badge-sk').forEach((el) => {
      el.textContent = p.skillPoints > 0 ? `+${p.skillPoints}` : '0';
      if (el.parentElement) el.parentElement.classList.toggle('has-pts', p.skillPoints > 0);
    });
    document.querySelectorAll('.tab-badge-st').forEach((el) => {
      el.textContent = p.statPoints > 0 ? `+${p.statPoints}` : '0';
      if (el.parentElement) el.parentElement.classList.toggle('has-pts', p.statPoints > 0);
    });
    document.querySelectorAll('.tab-badge-inv').forEach((el) => {
      el.textContent = hasBetterGear ? '⬆' : p.inventory.length;
      if (el.parentElement) el.parentElement.classList.toggle('has-pts', hasBetterGear);
    });

    // Player HP Bar HUD
    const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
    $('hud-hp-fill').style.width = `${hpPct}%`;
    $('hud-hp-text').textContent = `${Math.ceil(p.hp)} / ${Math.ceil(p.maxHp)}`;
    $('hud-armor-text').textContent = `🛡 방어 ${engine.getArmor()}`;
    const hpHud = $('player-hp-hud');
    if (hpPct <= 30) hpHud.classList.add('low-hp');
    else hpHud.classList.remove('low-hp');

    // Final boss bar
    if (engine.finalBoss && engine.finalBoss.hp > 0) {
      $('boss-hp-wrap').classList.remove('hidden');
      const bpct = Math.max(0, (engine.finalBoss.hp / engine.finalBoss.maxHp) * 100);
      $('boss-hp-fill').style.width = `${bpct}%`;
    } else {
      $('boss-hp-wrap').classList.add('hidden');
    }

    // Re-render inventory slots only when changed
    const wEntries = Object.entries(p.weapons);
    const hash = JSON.stringify(wEntries.map(([k, v]) => [k, v.level, v.evolved]));
    if (hash !== lastInvHash) {
      lastInvHash = hash;
      const wRow = $('hud-weapons');
      wRow.innerHTML = '';
      for (let i = 0; i < 7; i++) {
        const slot = document.createElement('div');
        slot.className = 'inv-slot';
        if (wEntries[i]) {
          const [id, w] = wEntries[i];
          const iconKey = w.evolved ? DATA.EVOLUTIONS[w.evolvedId].icon : DATA.WEAPONS[id].icon;
          if (w.evolved) slot.classList.add('evolved');
          slot.innerHTML = `<img src="${sprites.getIconDataUrl(iconKey, 2)}" /><span class="slot-lv">${w.evolved ? '★' : w.level}</span>`;
        }
        wRow.appendChild(slot);
      }
    }
  }

  function showLevelUpModal(choices, level, nonBlocking = false) {
    currentLevelChoices = choices;
    const pending = game && game.pendingLevelUps > 0 ? ` (+${game.pendingLevelUps})` : '';
    $('levelup-num').textContent = `LV.${level}${pending}`;
    const list = $('levelup-choices');
    list.innerHTML = '';

    choices.forEach((ch, idx) => {
      const card = document.createElement('div');
      card.className = 'choice-card';
      card.innerHTML = `
        <div class="choice-key">${idx + 1}</div>
        <img class="choice-icon" src="${sprites.getIconDataUrl(ch.icon, 3)}" alt="" />
        <div class="choice-body">
          <div class="choice-top">
            <span class="choice-name">${ch.name}</span>
            <span class="choice-badge">${ch.badge}</span>
          </div>
          <div class="choice-desc">${ch.desc}</div>
          ${ch.evolveHint ? `<div class="choice-hint">🔗 진화 조합: ${ch.evolveHint}</div>` : ''}
        </div>
      `;
      card.addEventListener('click', () => selectLevelUp(idx));
      list.appendChild(card);
    });

    const modal = $('modal-levelup');
    modal.classList.toggle('non-blocking', !!nonBlocking);
    modal.classList.remove('hidden');
  }

  function selectLevelUp(index) {
    const ch = currentLevelChoices[index];
    if (!ch) return;
    audio.playClick();
    $('modal-levelup').classList.add('hidden');
    game.applyLevelUpChoice(ch);
  }

  function showChestModal(rewards) {
    const wrap = $('chest-rewards');
    wrap.innerHTML = '';
    rewards.forEach((r) => {
      const card = document.createElement('div');
      card.className = 'reward-card' + (r.kind === 'evolution' ? ' evo' : '');
      card.innerHTML = `
        <img class="choice-icon" src="${sprites.getIconDataUrl(r.icon, 3)}" alt="" />
        <div class="choice-body">
          <div class="choice-top">
            <span class="choice-name">${r.name}</span>
            <span class="choice-badge">${r.badge}</span>
          </div>
          <div class="choice-desc">${r.desc}</div>
        </div>
      `;
      wrap.appendChild(card);
    });
    $('modal-chest').classList.remove('hidden');
  }

  function showResultModal(summary) {
    const title = $('result-title');
    title.textContent = summary.victory ? '🏆 VICTORY! 마왕 토벌! 🏆' : '💀 GAME OVER 💀';
    title.className = 'result-title ' + (summary.victory ? 'victory' : 'gameover');

    const clearExpHtml = summary.clearExpRes
      ? `<div style="color:#4ee8ff;">⭐ 클리어 경험치: <strong>+${summary.clearExpRes.gained} EXP</strong> (시작 레벨 LV.${summary.clearExpRes.afterLv}${summary.clearExpRes.afterLv > summary.clearExpRes.beforeLv ? ' LEVEL UP!' : ''} · ${summary.clearExpRes.curExp}/${summary.clearExpRes.needExp})</div>`
      : '';

    $('result-stats').innerHTML = `
      <div>스테이지: <strong>${summary.stageName || 'STAGE 1'}</strong></div>
      <div>캐릭터: <strong>${summary.charName}</strong></div>
      <div>생존 시간: <strong>${formatTime(summary.time)}</strong></div>
      <div>처치 몬스터: <strong>${summary.kills}마리</strong></div>
      <div>도달 레벨: <strong>LV.${summary.level}</strong></div>
      <div class="gold-text">획득 골드: <strong>+${summary.gold}G</strong> (보유: ${save.data.gold}G)</div>
      ${clearExpHtml}
    `;
    $('modal-result').classList.remove('hidden');
  }

  function updateSpeedButton(spd) {
    const val = $('hud-speed-val');
    const ctrl = $('speed-ctrl');
    const down = $('btn-speed-down');
    const up = $('btn-speed-up');
    if (val) val.textContent = `${spd}x`;
    if (ctrl) ctrl.classList.toggle('fast', spd > 1);
    if (down) down.disabled = spd <= 1;
    if (up) up.disabled = spd >= 5;
  }

  function startSelectedRun() {
    audio.playClick();
    lastInvHash = '';
    $('screen-title').classList.add('hidden');
    $('modal-result').classList.add('hidden');
    $('modal-pause').classList.add('hidden');
    $('hud').classList.remove('hidden');
    const stDef = DATA.STAGES.find((s) => s.id === selectedStageId) || DATA.STAGES[0];
    if ($('hud-stage-label')) $('hud-stage-label').textContent = `${stDef.name} (${stDef.badge}) · 10:00`;
    updateSpeedButton(game.gameSpeed);
    game.startRun(selectedCharId, selectedStageId);
  }

  function showLootToast(item, isUpgrade = false) {
    const el = $('loot-toast');
    el.style.borderColor = item.color;
    const ilv = RS.loot.getItemLevel(item);
    el.innerHTML = `<span><span style="color:${item.color}">[${item.rarityLabel} Lv.${ilv}] ${item.name}</span> 획득!</span>` +
      (isUpgrade
        ? `<button id="btn-toast-quick-equip" class="toast-equip-btn">⭐ 바로 장착</button>`
        : `<span style="color:#b7bed9">(I키로 확인)</span>`);
    const qBtn = $('btn-toast-quick-equip');
    if (qBtn) {
      qBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (game && game.equipItem(item.uid)) {
          el.innerHTML = `<span style="color:#47ff6b">✔ [${item.name}] 즉시 장착 완료!</span>`;
          if (game.inventoryOpen) renderInventoryModal();
          if (toastTimer) clearTimeout(toastTimer);
          toastTimer = setTimeout(() => el.classList.add('hidden'), 1500);
        }
      });
    }
    el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), isUpgrade ? 4800 : 2600);
    if (game && game.inventoryOpen) renderInventoryModal();
  }

  function showAutoSellToast(item, goldGain) {
    const el = $('loot-toast');
    el.style.borderColor = '#ffd93b';
    el.innerHTML = `<span style="color:${item.color}">[${item.rarityLabel}] ${item.name}</span> 자동 판매 → <span style="color:#ffd93b">+${goldGain}G</span>`;
    el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2000);
    if (game && game.inventoryOpen) $('inv-gold').textContent = game.runGold;
  }

  function syncAutoSellCheckboxes() {
    const auto = save.data.autoSell || {};
    if ($('chk-auto-common')) $('chk-auto-common').checked = !!auto.common;
    if ($('chk-auto-magic')) $('chk-auto-magic').checked = !!auto.magic;
    if ($('chk-auto-rare')) $('chk-auto-rare').checked = !!auto.rare;
  }

  function renderInventoryModal(titlePreview = false) {
    const inGame = !titlePreview && game && game.player && game.state !== 'title';
    if ($('inv-switch-tabs')) $('inv-switch-tabs').classList.toggle('hidden', !inGame);
    const eq = inGame ? game.player.equipment : (save.data.equipment || {});
    const bag = inGame ? game.player.inventory : [];
    $('inv-gold').textContent = inGame ? game.runGold : save.data.gold;
    $('inv-count').textContent = `${bag.length}/20`;
    if ($('inv-avg-ilv')) $('inv-avg-ilv').textContent = RS.loot.getAverageItemLevel(eq);
    syncAutoSellCheckboxes();

    // 1. Equipped 6 slots (Weapon, Armor, Gloves, Amulet, Ring 1, Ring 2)
    const eqWrap = $('equip-slots');
    eqWrap.innerHTML = '';
    const slotList = [
      { key: 'weapon', label: '무기' },
      { key: 'armor', label: '갑옷' },
      { key: 'gloves', label: '장갑' },
      { key: 'amulet', label: '부적' },
      { key: 'ring1', label: '반지 1' },
      { key: 'ring2', label: '반지 2' },
    ];
    slotList.forEach(({ key: slotKey, label }) => {
      const item = eq[slotKey];
      const div = document.createElement('div');
      const isSel = selectedInvRef && selectedInvRef.source === 'equip' && selectedInvRef.slot === slotKey;
      div.className = 'equip-slot' + (item ? ` rarity-${item.rarity}` : '') + (isSel ? ' selected' : '');

      if (item) {
        const ilv = RS.loot.getItemLevel(item);
        div.innerHTML = `
          <img src="${sprites.getIconDataUrl(item.icon, 3)}" alt="" />
          <div>
            <div class="equip-slot-label">${label} · <span style="color:#ffd93b">iLv ${ilv}</span></div>
            <div class="equip-slot-name" style="color:${item.color}">${item.name}</div>
          </div>
        `;
      } else {
        div.innerHTML = `
          <div style="width:34px;height:34px;border:1px dashed #4c4663;display:flex;align-items:center;justify-content:center;color:#5d6485;font-size:11px;">빈칸</div>
          <div>
            <div class="equip-slot-label">${label}</div>
            <div class="equip-slot-name" style="color:#6c7394">미장착</div>
          </div>
        `;
      }
      div.addEventListener('click', () => {
        audio.playClick();
        selectedInvRef = item ? { source: 'equip', slot: slotKey } : null;
        renderInventoryModal(!inGame);
      });
      eqWrap.appendChild(div);
    });

    // 2. Live Total Character Stats (or Equipment Bonus summary on Title)
    const statsBox = $('inv-stats');
    if (inGame) {
      const p = game.player;
      statsBox.innerHTML = `
        <div>체력: <strong>${Math.ceil(p.hp)}/${Math.ceil(p.maxHp)}</strong></div>
        <div>방어력: <strong>${game.getArmor()}</strong></div>
        <div>공격력: <strong>${Math.round(game.getMight() * 100)}%</strong></div>
        <div>공격속도: <strong>${Math.round(game.getAttackSpeedMult() * 100)}%</strong></div>
        <div>치명타: <strong>${Math.round(game.getCritChance() * 100)}%</strong></div>
        <div>치명피해: <strong>${Math.round(game.getCritDamageMult() * 100)}%</strong></div>
        <div>이동속도: <strong>${Math.round(game.getSpeed())}</strong></div>
        <div>생명력흡수: <strong>${game.getLifesteal().toFixed(1)}%</strong></div>
        <div>HP재생: <strong>+${game.getEquipBonus('regen')}/초</strong></div>
        <div>골드배율: <strong>${Math.round(game.getGreedMult() * 100)}%</strong></div>
      `;
    } else {
      const sumStat = (k) => Object.values(eq).reduce((s, it) => s + ((it && it.stats && it.stats[k]) || 0), 0);
      statsBox.innerHTML = `
        <div>장비 HP: <strong>+${sumStat('maxHp')}</strong></div>
        <div>장비 방어: <strong>+${sumStat('armor')}</strong></div>
        <div>장비 공%: <strong>+${sumStat('might')}%</strong></div>
        <div>장비 공속: <strong>+${sumStat('atkSpeed') + sumStat('cooldown')}%</strong></div>
        <div>장비 치명: <strong>+${sumStat('crit')}%</strong></div>
        <div>장비 치피: <strong>+${sumStat('critDmg')}%</strong></div>
        <div>장비 이속: <strong>+${sumStat('speed')}%</strong></div>
        <div>장비 피흡: <strong>+${sumStat('lifesteal')}%</strong></div>
      `;
    }

    // 3. 20-Slot Diablo Bag Grid
    const bagGrid = $('bag-grid');
    bagGrid.innerHTML = '';
    for (let i = 0; i < 20; i++) {
      const item = bag[i];
      const cell = document.createElement('div');
      const isSel = item && selectedInvRef && selectedInvRef.source === 'bag' && selectedInvRef.uid === item.uid;
      cell.className = 'bag-cell' + (item ? ` rarity-${item.rarity}` : '') + (isSel ? ' selected' : '');
      if (item && inGame) {
        const sellVal = Math.round(item.sellGold * game.getGreedMult());
        const ilv = RS.loot.getItemLevel(item);
        cell.title = `[${item.rarityLabel} iLv ${ilv}] ${item.name} (우클릭 또는 G버튼: 즉시 판매 +${sellVal}G)`;
        cell.innerHTML = `
          <span class="bag-ilv">Lv.${ilv}</span>
          <img src="${sprites.getIconDataUrl(item.icon, 3)}" alt="" />
          <button class="bag-sell-x" title="즉시 판매 (+${sellVal}G)">G</button>
          <span class="bag-cell-tag" style="color:${item.color}">${item.slotLabel}</span>
        `;
        cell.querySelector('.bag-sell-x').addEventListener('click', (e) => {
          e.stopPropagation();
          game.sellItem(item.uid);
          if (selectedInvRef && selectedInvRef.uid === item.uid) selectedInvRef = null;
          renderInventoryModal();
        });
        cell.addEventListener('click', () => {
          audio.playClick();
          selectedInvRef = { source: 'bag', uid: item.uid };
          renderInventoryModal();
        });
        cell.addEventListener('dblclick', () => {
          const dest = game.equipItem(item.uid);
          if (dest) selectedInvRef = { source: 'equip', slot: dest };
          renderInventoryModal();
        });
        cell.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          game.sellItem(item.uid);
          if (selectedInvRef && selectedInvRef.uid === item.uid) selectedInvRef = null;
          renderInventoryModal();
        });
      }
      bagGrid.appendChild(cell);
    }

    // 4. Selected Item Detail Tooltip & Action Buttons
    const detail = $('item-detail');
    let selItem = null;
    if (selectedInvRef) {
      if (selectedInvRef.source === 'equip') {
        selItem = eq[selectedInvRef.slot] || null;
      } else {
        selItem = bag.find((it) => it.uid === selectedInvRef.uid) || null;
      }
    }

    if (!selItem) {
      detail.innerHTML = `<div class="detail-empty">${inGame ? '아이템을 클릭하면 상세 옵션 확인, 장착 또는 판매를 할 수 있습니다. (더블클릭 시 즉시 장착)' : '장착 중인 장비를 클릭하면 상세 옵션을 확인할 수 있습니다. (가방은 인게임에서 사용)'}</div>`;
      return;
    }

    const affixHtml = Object.entries(selItem.stats)
      .map(([k, v]) => `<span>✦ ${RS.loot.formatStatLine(k, v)}</span>`)
      .join('');

    const selIlv = RS.loot.getItemLevel(selItem);
    let compareHtml = '';
    if (inGame && selectedInvRef.source === 'bag') {
      const eqItem = selItem.slot === 'ring' ? (eq.ring1 || eq.ring2) : eq[selItem.slot];
      if (eqItem) {
        const diff = selIlv - RS.loot.getItemLevel(eqItem);
        if (diff > 0) compareHtml = ` <span style="color:#47ff6b;font-size:12px;">(+${diff}▲)</span>`;
        else if (diff < 0) compareHtml = ` <span style="color:#ff5c6c;font-size:12px;">(${diff}▼)</span>`;
        else compareHtml = ` <span style="color:#b7bed9;font-size:12px;">(=)</span>`;
      } else {
        compareHtml = ` <span style="color:#47ff6b;font-size:12px;">(NEW!)</span>`;
      }
    }

    detail.innerHTML = `
      <div class="detail-wrap">
        <div class="detail-main">
          <img class="rarity-${selItem.rarity}" src="${sprites.getIconDataUrl(selItem.icon, 3)}" alt="" />
          <div>
            <div class="detail-title" style="color:${selItem.color}">[${selItem.rarityLabel}] ${selItem.name} <span style="font-size:12px;color:#ffd93b">iLv ${selIlv}</span>${compareHtml} <span style="font-size:12px;color:#9ba3c4">(${selItem.slotLabel})</span></div>
            <div class="detail-affixes">${affixHtml}</div>
          </div>
        </div>
        <div class="detail-actions">
          ${inGame
            ? (selectedInvRef.source === 'bag'
              ? (selItem.slot === 'ring'
                ? `<button id="btn-item-equip-r1" class="pixel-btn primary-btn">반지 1 장착</button>
                   <button id="btn-item-equip-r2" class="pixel-btn primary-btn">반지 2 장착</button>
                   <button id="btn-item-sell" class="pixel-btn gold-btn">판매 (+${Math.round(selItem.sellGold * game.getGreedMult())}G)</button>`
                : `<button id="btn-item-equip" class="pixel-btn primary-btn">장착하기</button>
                   <button id="btn-item-sell" class="pixel-btn gold-btn">판매 (+${Math.round(selItem.sellGold * game.getGreedMult())}G)</button>`)
              : `<button id="btn-item-unequip" class="pixel-btn">장착 해제</button>`)
            : ''}
        </div>
      </div>
    `;

    const eqBtn = $('btn-item-equip');
    if (eqBtn) {
      eqBtn.addEventListener('click', () => {
        const dest = game.equipItem(selItem.uid);
        if (dest) selectedInvRef = { source: 'equip', slot: dest };
        renderInventoryModal();
      });
    }
    const r1Btn = $('btn-item-equip-r1');
    if (r1Btn) {
      r1Btn.addEventListener('click', () => {
        const dest = game.equipItem(selItem.uid, 'ring1');
        if (dest) selectedInvRef = { source: 'equip', slot: dest };
        renderInventoryModal();
      });
    }
    const r2Btn = $('btn-item-equip-r2');
    if (r2Btn) {
      r2Btn.addEventListener('click', () => {
        const dest = game.equipItem(selItem.uid, 'ring2');
        if (dest) selectedInvRef = { source: 'equip', slot: dest };
        renderInventoryModal();
      });
    }
    const sellBtn = $('btn-item-sell');
    if (sellBtn) {
      sellBtn.addEventListener('click', () => {
        game.sellItem(selItem.uid);
        selectedInvRef = null;
        renderInventoryModal();
      });
    }
    const uneqBtn = $('btn-item-unequip');
    if (uneqBtn) {
      uneqBtn.addEventListener('click', () => {
        if (game.unequipSlot(selectedInvRef.slot)) {
          selectedInvRef = { source: 'bag', uid: selItem.uid };
          renderInventoryModal();
        }
      });
    }
  }

  function returnToTitle() {
    audio.playClick();
    game.stopToTitle();
    $('hud').classList.add('hidden');
    $('modal-pause').classList.add('hidden');
    $('modal-confirm-quit').classList.add('hidden');
    $('modal-inventory').classList.add('hidden');
    $('modal-stats').classList.add('hidden');
    $('modal-skills').classList.add('hidden');
    $('modal-guide').classList.add('hidden');
    $('modal-result').classList.add('hidden');
    $('modal-levelup').classList.add('hidden');
    $('modal-chest').classList.add('hidden');
    updateMetaStats();
    $('screen-title').classList.remove('hidden');
  }

  // --- BOOTSTRAP ---
  window.addEventListener('DOMContentLoaded', () => {
    const canvas = $('game-canvas');
    game = new RS.GameEngine(canvas, {
      onHudUpdate: updateHud,
      onLevelUp: showLevelUpModal,
      onLevelUpShortcut: selectLevelUp,
      onChestOpen: showChestModal,
      onPauseChange: (paused) => {
        if (paused) $('modal-pause').classList.remove('hidden');
        else $('modal-pause').classList.add('hidden');
      },
      onInventoryToggle: (open) => {
        if (open) {
          selectedInvRef = null;
          syncInvPauseUI();
          renderInventoryModal();
          $('modal-inventory').classList.remove('hidden');
        } else {
          $('modal-inventory').classList.add('hidden');
        }
      },
      onStatsToggle: (open) => {
        if (open) {
          syncStatsPauseUI();
          renderStatsModal();
          $('modal-stats').classList.remove('hidden');
        } else {
          $('modal-stats').classList.add('hidden');
        }
      },
      onSkillsToggle: (open) => {
        if (open) {
          syncSkillsPauseUI();
          renderSkillsModal();
          $('modal-skills').classList.remove('hidden');
        } else {
          $('modal-skills').classList.add('hidden');
        }
      },
      onGuideTrigger: showContextualGuide,
      onLootPickup: showLootToast,
      onLootAutoSell: showAutoSellToast,
      onSpeedChange: updateSpeedButton,
      onRunEnd: showResultModal,
    });

    renderCharacterSelect();
    renderStageSelect();
    renderCodex();
    updateMetaStats();
    updateMuteButtons();
    updateGuideButtons();
    syncInvPauseUI();

    const toggleBeginnerGuide = () => {
      audio.playClick();
      save.setBeginnerGuide(save.data.beginnerGuide === false);
      updateGuideButtons();
    };
    $('btn-guide-title').addEventListener('click', toggleBeginnerGuide);
    $('btn-guide-pause').addEventListener('click', toggleBeginnerGuide);

    $('btn-auto-equip-best').addEventListener('click', () => {
      if (!game || !game.player || game.state === 'title') return;
      const cnt = game.autoEquipBestGear();
      if (cnt > 0) {
        selectedInvRef = null;
        renderInventoryModal();
      } else {
        audio.playClick();
      }
    });

    // Unified 3-tab switcher clicks inside Skills / Stats / Inventory modals
    document.querySelectorAll('.tab-switch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!game || game.state === 'title') return;
        const target = btn.getAttribute('data-switch');
        if (target === 'skills' && !game.skillsOpen) game.toggleSkills();
        else if (target === 'stats' && !game.statsOpen) game.toggleStats();
        else if (target === 'inv' && !game.inventoryOpen) game.toggleInventory();
      });
    });
    syncStatsPauseUI();
    syncSkillsPauseUI();

    $('btn-invpause-toggle').addEventListener('click', () => {
      audio.playClick();
      save.setPauseOnInventory(save.data.pauseOnInventory === false);
      syncInvPauseUI();
    });
    $('btn-statpause-toggle').addEventListener('click', () => {
      audio.playClick();
      save.setPauseOnStats(save.data.pauseOnStats === false);
      syncStatsPauseUI();
    });
    $('btn-skillpause-toggle').addEventListener('click', () => {
      audio.playClick();
      save.setPauseOnSkills(save.data.pauseOnSkills === false);
      syncSkillsPauseUI();
    });
    $('btn-skills-hud').addEventListener('click', () => {
      if (game) game.toggleSkills();
    });
    $('btn-close-skills').addEventListener('click', () => {
      if (!game || !game.player) return;
      const p = game.player;
      if (save.data.beginnerGuide !== false && (p.skillPoints > 0 || p.statPoints > 0) && !closeWarned) {
        closeWarned = true;
        audio.playClick();
        $('btn-close-skills').textContent = '⚠ 포인트 남음! 그래도 닫기';
        const skHint = $('skills-next-hint');
        if (skHint) {
          skHint.innerHTML = `
            <span>⚠ 아직 안 찍은 포인트(스킬 <strong>+${p.skillPoints}</strong> · 스탯 <strong>+${p.statPoints}</strong>)가 남았어요!</span>
            ${p.statPoints > 0 ? `<button id="btn-hint-go-stats-warn" class="pixel-btn sm-btn gold-btn">📊 스탯 찍으러 가기 →</button>` : ''}
          `;
          skHint.classList.remove('hidden');
          const b = $('btn-hint-go-stats-warn');
          if (b) b.addEventListener('click', () => game && game.toggleStats());
        }
        return;
      }
      game.toggleSkills();
    });
    $('btn-stats-hud').addEventListener('click', () => {
      if (game) game.toggleStats();
    });
    $('btn-close-stats').addEventListener('click', () => {
      if (!game || !game.player) return;
      const p = game.player;
      if (save.data.beginnerGuide !== false && (p.skillPoints > 0 || p.statPoints > 0) && !closeWarned) {
        closeWarned = true;
        audio.playClick();
        $('btn-close-stats').textContent = '⚠ 포인트 남음! 그래도 닫기';
        const stHint = $('stats-next-hint');
        if (stHint) {
          stHint.innerHTML = `
            <span>⚠ 아직 안 찍은 포인트(스킬 <strong>+${p.skillPoints}</strong> · 스탯 <strong>+${p.statPoints}</strong>)가 남았어요!</span>
            ${p.skillPoints > 0 ? `<button id="btn-hint-go-skills-warn" class="pixel-btn sm-btn primary-btn">🌳 스킬 찍으러 가기 →</button>` : ''}
          `;
          stHint.classList.remove('hidden');
          const b = $('btn-hint-go-skills-warn');
          if (b) b.addEventListener('click', () => game && game.toggleSkills());
        }
        return;
      }
      game.toggleStats();
    });

    $('btn-start').addEventListener('click', startSelectedRun);

    $('btn-shop').addEventListener('click', () => {
      audio.playClick();
      renderShop();
      $('modal-shop').classList.remove('hidden');
    });
    $('btn-close-shop').addEventListener('click', () => {
      audio.playClick();
      $('modal-shop').classList.add('hidden');
      updateMetaStats();
    });

    $('btn-close-preset-skills').addEventListener('click', () => {
      audio.playClick();
      $('modal-preset-skills').classList.add('hidden');
      renderShop();
    });
    $('btn-preset-reset-skills').addEventListener('click', () => {
      audio.playClick();
      save.resetStartSkills();
      renderPresetSkillsModal();
    });
    $('btn-close-preset-stats').addEventListener('click', () => {
      audio.playClick();
      $('modal-preset-stats').classList.add('hidden');
      renderShop();
    });
    $('btn-preset-reset-stats').addEventListener('click', () => {
      audio.playClick();
      save.resetStartStats();
      renderPresetStatsModal();
    });

    $('btn-codex').addEventListener('click', () => {
      audio.playClick();
      $('modal-codex').classList.remove('hidden');
    });
    $('btn-pause-codex').addEventListener('click', () => {
      audio.playClick();
      $('modal-codex').classList.remove('hidden');
    });
    $('btn-close-codex').addEventListener('click', () => {
      audio.playClick();
      $('modal-codex').classList.add('hidden');
    });

    const toggleMute = () => {
      audio.init();
      audio.toggleMute();
      updateMuteButtons();
    };
    $('btn-mute-title').addEventListener('click', toggleMute);
    $('btn-mute-hud').addEventListener('click', toggleMute);

    $('btn-speed-down').addEventListener('click', () => {
      if (game) game.changeSpeed(-1);
    });
    $('btn-speed-up').addEventListener('click', () => {
      if (game) game.changeSpeed(1);
    });
    $('btn-title-gear').addEventListener('click', () => {
      audio.playClick();
      selectedInvRef = null;
      $('modal-inventory').classList.remove('non-blocking');
      renderInventoryModal(true);
      $('modal-inventory').classList.remove('hidden');
    });
    $('btn-inv-hud').addEventListener('click', () => {
      if (game) game.toggleInventory();
    });
    $('btn-close-inv').addEventListener('click', () => {
      if (game && game.state !== 'title') {
        game.toggleInventory();
      } else {
        audio.playClick();
        $('modal-inventory').classList.add('hidden');
      }
    });

    ['common', 'magic', 'rare'].forEach((rarity) => {
      const chk = $(`chk-auto-${rarity}`);
      if (chk) {
        chk.addEventListener('change', () => {
          audio.playClick();
          save.setAutoSell(rarity, chk.checked);
        });
      }
    });

    $('btn-sell-checked').addEventListener('click', () => {
      if (!game) return;
      const res = game.sellCheckedRarities();
      if (res.soldCount > 0) {
        selectedInvRef = null;
        renderInventoryModal();
      } else {
        audio.playClick();
      }
    });
    $('btn-pause-hud').addEventListener('click', () => {
      audio.playClick();
      game.pause();
    });
    $('btn-resume').addEventListener('click', () => {
      audio.playClick();
      game.resume();
    });
    $('btn-pause-quit').addEventListener('click', () => {
      audio.playClick();
      $('modal-confirm-quit').classList.remove('hidden');
    });
    $('btn-confirm-quit-yes').addEventListener('click', returnToTitle);
    $('btn-confirm-quit-no').addEventListener('click', () => {
      audio.playClick();
      $('modal-confirm-quit').classList.add('hidden');
    });

    $('btn-chest-ok').addEventListener('click', () => {
      audio.playClick();
      $('modal-chest').classList.add('hidden');
      game.resume();
    });

    $('btn-retry').addEventListener('click', startSelectedRun);
    $('btn-result-title').addEventListener('click', returnToTitle);
  });
})(window.RetroSurvivor);
