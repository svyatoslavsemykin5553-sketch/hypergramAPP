/* === 24-hg-android-tg-v4-controller.js === */
try {

(function () {
  const LS = localStorage;
  const K = 'dc_accounts';
  const S = 'hyperchat_session_v1';

  const SETTINGS_SECTIONS = [
    { id: 'appearance',    label: 'Оформление' },
    { id: 'chats',         label: 'Чаты и ввод' },
    { id: 'notifications', label: 'Уведомления' },
    { id: 'privacy',       label: 'Приватность' },
    { id: 'data',          label: 'Данные' }
  ];

  let activeMobileTab = 'chats'; // 'chats' | 'feed' | 'profile' | 'settings'
  let settingsSectionIdx = 0;
  let profileEditMode = false;
  let viewingPeerUserId = null;

  let lastProfileHtml = '';
  let lastSettingsHtml = '';

  function isMobileAndroid() {
    return window.innerWidth < 768;
  }

  function api() {
    return window.__hgExposeApi ? window.__hgExposeApi() : null;
  }

  function readAccounts() {
    try { return JSON.parse(LS.getItem(K) || '[]') || []; } catch (e) { return []; }
  }

  function writeAccounts(list) {
    try { LS.setItem(K, JSON.stringify(list.slice(0, 3))); } catch (e) {}
  }

  function getCurUserId() {
    try {
      const s = JSON.parse(LS.getItem(S) || 'null') || JSON.parse(sessionStorage.getItem(S) || 'null') || {};
      return s.userId || '';
    } catch (e) { return ''; }
  }

  function syncCurrentAccountIntoList() {
    const uid = getCurUserId();
    if (!uid) return readAccounts();
    const a = api();
    const u = a && a.usersMap ? a.usersMap[uid] : null;
    const nameEl = document.getElementById('bottomUserName');
    const handleEl = document.getElementById('bottomUserHandle');

    const name = (u && u.displayName) || (nameEl && nameEl.textContent.trim()) || uid;
    const handle = (u && u.username) || (handleEl && handleEl.textContent.trim()) || ('@' + uid);
    const img = (u && u.avatarUrl && /^(data:image\/|https?:\/\/)/i.test(u.avatarUrl)) ? u.avatarUrl : '';
    const bg = '#4f46e5';

    const list = [...readAccounts()];
    const rec = {
      userId: uid,
      name,
      handle,
      bg,
      img,
      ini: name.slice(0, 2).toUpperCase() || 'HG'
    };
    const idx = list.findIndex(x => x.userId === uid);
    if (idx >= 0) {
      list[idx] = Object.assign({}, list[idx], rec);
    } else if (list.length < 3) {
      list.unshift(rec);
    } else {
      list[0] = rec;
    }
    writeAccounts(list);
    return list;
  }

  function switchAccountTo(targetId) {
      const hgNext = JSON.parse(localStorage.getItem('hg_tokens') || '{}')[targetId];
      if (!hgNext) { showToast('Войдите в этот аккаунт один раз по почте через кнопку «+»', 'error'); return; }
      try { localStorage.setItem('hyperchat_auth_token_v1', hgNext); sessionStorage.setItem('hyperchat_auth_token_v1', hgNext); } catch (e) {}
    if (!targetId) return;
    window.closeHgAccSheet();
    if (targetId === getCurUserId()) return;
    const v = JSON.stringify({ userId: targetId, loginAt: Date.now(), lastSeen: Date.now() });
    LS.setItem(S, v);
    try { sessionStorage.setItem(S, v); } catch (e) {}
    LS.setItem('hyperchat_last_login_v1', targetId);
    location.reload();
  }

  window.openHgAccSheet = function () {
    const ov = document.getElementById('hgAccSheetOverlay');
    const body = document.getElementById('hgAccSheetBody');
    if (!ov || !body) return;

    const list = syncCurrentAccountIntoList();
    const cur = getCurUserId();

    body.innerHTML = `
      <div class="flex items-center justify-between px-1 pb-1">
        <span class="text-xs font-extrabold uppercase tracking-wider text-[#938f99]">Аккаунты (${list.length}/3)</span>
        <button type="button" onclick="window.closeHgAccSheet()" class="p-1.5 rounded-lg text-xs text-[#938f99] hover:text-white"></button>
      </div>
      ${list.map(acc => {
        const active = acc.userId === cur;
        const av = acc.img
          ? `<img src="${acc.img}" class="w-10 h-10 rounded-full object-cover flex-shrink-0" />`
          : `<div class="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0" style="background:${acc.bg || 'var(--hg-accent)'}">${acc.ini || '?'}</div>`;
        return `
          <div data-switch-uid="${acc.userId}" class="flex items-center justify-between gap-3 p-2.5 rounded-2xl cursor-pointer transition ${active ? 'hg-accent-soft border hg-accent-border' : 'bg-[#262421] hover:bg-[#322f2b]'}">
            <div class="flex items-center gap-3 min-w-0">
              ${av}
              <div class="min-w-0">
                <div class="text-sm font-bold text-white truncate">${acc.name || acc.userId}</div>
                <div class="text-xs text-[#938f99] truncate">${acc.handle || '@' + acc.userId}</div>
              </div>
            </div>
            <span class="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full ${active ? 'hg-accent-bg text-white' : 'bg-white/10 text-[#dbdee1]'}">${active ? 'Активен' : 'Войти'}</span>
          </div>
        `;
      }).join('')}
      <div class="grid ${list.length < 3 ? 'grid-cols-2' : 'grid-cols-1'} gap-2 pt-2">
        ${list.length < 3 ? `
          <button type="button" id="hgSheetAddAccBtn" class="py-2.5 px-3 rounded-xl hg-accent-bg text-white text-xs font-bold transition">+ Добавить аккаунт</button>
        ` : ''}
        <button type="button" id="hgSheetLogoutBtn" class="py-2.5 px-3 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-400 text-xs font-bold transition">Выйти из аккаунта</button>
      </div>
    `;

    body.querySelectorAll('[data-switch-uid]').forEach(row => {
      row.onclick = () => switchAccountTo(row.dataset.switchUid);
    });
    const addBtn = body.querySelector('#hgSheetAddAccBtn');
    if (addBtn) {
      addBtn.onclick = () => {
        window.closeHgAccSheet();
        LS.setItem('dc_pending_add', '1');
        LS.removeItem('hyperchat_last_login_v1');
        try { sessionStorage.removeItem('hyperchat_last_login_v1'); } catch (e) {}
        if (window.logout) window.logout();
      };
    }
    const outBtn = body.querySelector('#hgSheetLogoutBtn');
    if (outBtn) {
      outBtn.onclick = () => {
        window.closeHgAccSheet();
        if (window.logout) window.logout();
      };
    }

    ov.classList.remove('hidden');
  };

  window.closeHgAccSheet = function () {
    document.getElementById('hgAccSheetOverlay')?.classList.add('hidden');
  };

  /* === RENDER TELEGRAM-STYLE PROFILE TAB === */
  function renderMobileProfilePage(force = false) {
    if (!isMobileAndroid() || activeMobileTab !== 'profile') return;
    const bodyBox = document.getElementById('hgProfilePageBody');
    const titleEl = document.getElementById('hgProfilePageTitle');
    const editBtn = document.getElementById('hgProfileEditToggleBtn');
    const logoutBtn = document.getElementById('hgProfileLogoutBtn');
    const a = api();
    if (!bodyBox || !a) return;

    const myId = getCurUserId();
    const targetId = viewingPeerUserId || myId;
    const isMe = targetId === myId;
    const u = (a.usersMap && a.usersMap[targetId]) || (isMe ? a.getCurrentUser() : null);

    if (!u) {
      bodyBox.innerHTML = `<div class="p-6 text-center text-xs text-[#938f99]">Загрузка профиля...</div>`;
      return;
    }

    if (titleEl) titleEl.textContent = isMe ? 'Мой профиль' : (u.displayName || 'Профиль');
    if (editBtn) {
      editBtn.classList.toggle('hidden', !isMe);
      editBtn.textContent = profileEditMode ? 'Готово' : 'Изменить';
    }
    if (logoutBtn) {
      logoutBtn.classList.toggle('hidden', !isMe);
    }

    const st = a.getUserDisplayStatus ? a.getUserDisplayStatus(u) : { label: 'В сети', dot: 'bg-emerald-500' };
    const bannerHtml = a.renderUserBannerBoxHtml
      ? a.renderUserBannerBoxHtml(u, 'h-32', '', isMe && profileEditMode
        ? `<button type="button" onclick="window.triggerBannerUpload && window.triggerBannerUpload()" class="absolute top-3 right-3 z-10 px-3 py-1.5 rounded-full bg-black/70 text-white text-xs font-semibold">Сменить баннер</button>`
        : '')
      : `<div class="h-32 w-full" style="background:var(--hg-accent)"></div>`;

    const avHtml = a.avatarBoxHtml
      ? a.avatarBoxHtml(u, 'w-24 h-24 rounded-full text-3xl border-4 border-[#121110]')
      : `<div class="w-24 h-24 rounded-full flex items-center justify-center text-3xl font-bold text-white border-4 border-[#121110]" style="background:var(--hg-accent)">${a.escapeHtml(u.initials || '?')}</div>`;

    const badgesHtml = a.renderBadges ? a.renderBadges(u.badges || {}, false) : '';
    const nameHtml = a.hgNameHtml ? a.hgNameHtml(u) : a.escapeHtml(u.displayName || u.id);
    const curStatus = u.status || 'online';
    const isPremUser = a.hgIsPremium ? a.hgIsPremium(u.badges) : false;

    let nextHtml = '';
    if (!isMe) {
      // Viewing another user's profile (zero flicker, no modal)
      const isBlocked = (a.settings?.blockedUsers || []).includes(u.id);
      nextHtml = `
        <div class="relative">
          ${bannerHtml}
          <div class="px-4 flex items-end justify-between -mt-12 relative z-10">
            <div class="relative inline-block">
              ${avHtml}
              <span class="w-5 h-5 rounded-full ${st.dot} border-[3px] border-[#121110] absolute bottom-1 right-1"></span>
            </div>
            <div class="flex items-center gap-2 pb-1">
              <button type="button" id="hgPeerMsgBtn" class="px-4 py-2 rounded-full hg-accent-bg text-white text-xs font-bold">Написать</button>
              <button type="button" id="hgPeerCallBtn" class="p-2 rounded-full bg-[#262421] text-white text-sm"></button>
            </div>
          </div>
        </div>

        <div class="px-4 pt-3 space-y-4">
          <div>
            <div class="font-display font-extrabold text-xl text-white flex items-center gap-1.5 flex-wrap">${nameHtml}${badgesHtml}</div>
            <div class="text-xs text-[#938f99] mt-0.5">${a.escapeHtml(u.username || '@' + u.id)} • ${st.label}</div>
            ${u.customTitle ? `<div class="mt-2 inline-block px-2.5 py-0.5 rounded-full hg-accent-soft hg-accent-text text-xs font-semibold">${a.escapeHtml(u.customTitle)}</div>` : ''}
          </div>

          <div class="rounded-2xl bg-[#141318] border border-[#2e2b28] divide-y divide-[#2e2b28]">
            <div class="p-3.5">
              <div class="text-[11px] font-bold uppercase tracking-wider text-[#938f99]">Имя пользователя</div>
              <div class="text-sm font-semibold text-white mt-0.5">${a.escapeHtml(u.username || '@' + u.id)}</div>
            </div>
            ${u.bio ? `
              <div class="p-3.5">
                <div class="text-[11px] font-bold uppercase tracking-wider text-[#938f99]">О себе</div>
                <div class="text-sm text-[#e6e0e9] mt-0.5 whitespace-pre-wrap break-words">${a.escapeHtml(u.bio)}</div>
              </div>
            ` : ''}
            ${u.customStatusText ? `
              <div class="p-3.5">
                <div class="text-[11px] font-bold uppercase tracking-wider text-[#938f99]">Статус</div>
                <div class="text-sm text-[#e6e0e9] mt-0.5">${a.escapeHtml(u.customStatusText)}</div>
              </div>
            ` : ''}
          </div>

          <button type="button" onclick="window.toggleBlockUser && window.toggleBlockUser('${u.id}')" class="w-full py-3 px-4 rounded-2xl bg-[#141318] border border-[#2e2b28] text-xs font-bold flex items-center justify-between ${isBlocked ? 'text-emerald-400' : 'text-rose-400'}">
            <span>${isBlocked ? 'Разблокировать пользователя' : 'Заблокировать пользователя'}</span>
            <span>${isBlocked ? '' : ''}</span>
          </button>
        </div>
      `;
    } else if (!profileEditMode) {
      // Telegram-style View Mode for My Profile
      nextHtml = `
        <div class="relative">
          ${bannerHtml}
          <div class="px-4 flex items-end justify-between -mt-12 relative z-10">
            <div onclick="window.triggerAvatarUpload && window.triggerAvatarUpload()" class="relative inline-block cursor-pointer">
              ${avHtml}
              <span class="w-5 h-5 rounded-full ${st.dot} border-[3px] border-[#121110] absolute bottom-1 right-1"></span>
            </div>
            <button type="button" onclick="window.triggerAvatarUpload && window.triggerAvatarUpload()" class="px-3.5 py-1.5 rounded-full bg-[#262421] border border-[#49454f] text-white text-xs font-semibold mb-1">Сменить фото</button>
          </div>
          <input id="avatarFileInput" type="file" accept="image/*" class="hidden" onchange="handleAvatarUpload(event)" />
          <input id="bannerFileInput" type="file" accept="image/*" class="hidden" onchange="handleBannerUpload(event)" />
        </div>

        <div class="px-4 pt-3 space-y-4">
          <div>
            <div class="font-display font-extrabold text-xl text-white flex items-center gap-1.5 flex-wrap">${nameHtml}${badgesHtml}</div>
            <div class="text-xs text-[#938f99] mt-0.5">${a.escapeHtml(u.username || '@' + u.id)} • ${st.label}</div>
            ${u.customTitle ? `<div class="mt-2 inline-block px-2.5 py-0.5 rounded-full hg-accent-soft hg-accent-text text-xs font-semibold">${a.escapeHtml(u.customTitle)}</div>` : ''}
          </div>

          <!-- Quick status selector -->
          <div class="grid grid-cols-2 gap-2">
            ${Object.entries(a.STATUS_META || {}).map(([k, meta]) => `
              <button type="button" onclick="window.saveUserStatus && window.saveUserStatus('${k}')" class="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border transition ${curStatus === k ? 'hg-accent-border hg-accent-soft text-white' : 'bg-[#141318] border-[#2e2b28] text-[#938f99]'}">
                <span class="w-2.5 h-2.5 rounded-full ${meta.dot}"></span>
                <span class="truncate">${meta.label}</span>
              </button>
            `).join('')}
          </div>

          <!-- Telegram-style Info Card -->
          <div class="rounded-2xl bg-[#141318] border border-[#2e2b28] divide-y divide-[#2e2b28]">
            <div class="p-3.5">
              <div class="text-[11px] font-bold uppercase tracking-wider text-[#938f99]">Никнейм</div>
              <div class="text-sm font-semibold text-white mt-0.5">${a.escapeHtml(u.username || '@' + u.id)}</div>
            </div>
            <div class="p-3.5">
              <div class="text-[11px] font-bold uppercase tracking-wider text-[#938f99]">О себе</div>
              <div class="text-sm text-[#e6e0e9] mt-0.5 whitespace-pre-wrap break-words">${u.bio ? a.escapeHtml(u.bio) : '<span class="text-[#938f99]">Нажмите «Изменить», чтобы добавить описание</span>'}</div>
            </div>
            <div class="p-3.5">
              <div class="text-[11px] font-bold uppercase tracking-wider text-[#938f99]">Статус-подпись</div>
              <div class="text-sm text-[#e6e0e9] mt-0.5">${u.customStatusText ? a.escapeHtml(u.customStatusText) : '<span class="text-[#938f99]">Не указана</span>'}</div>
            </div>
          </div>

          <div class="rounded-2xl bg-[#141318] border border-[#2e2b28] p-3.5 flex items-center justify-between gap-2">
            <div>
              <div class="text-xs font-bold text-white">HYPERMES Premium</div>
              <div class="text-[11px] text-[#938f99]">${isPremUser ? 'Активен • Оформление карточки' : 'Уникальный стиль имени и карточки'}</div>
            </div>
            <button type="button" onclick="window.openPremium && window.openPremium()" class="px-3.5 py-2 rounded-xl hg-accent-bg text-white text-xs font-bold">${isPremUser ? 'Настроить' : 'Открыть'}</button>
          </div>
        </div>
      `;
    } else {
      // Telegram-style Edit Mode for My Profile
      const bannerColors = ['#7965e8', '#0d9488', '#eb459e', '#23a559', '#f0b132', '#00a8fc', '#9b59b6', '#18181b'];
      nextHtml = `
        <div class="relative">
          ${bannerHtml}
          <div class="px-4 flex items-end justify-between -mt-12 relative z-10">
            <div onclick="window.triggerAvatarUpload && window.triggerAvatarUpload()" class="relative inline-block cursor-pointer">
              ${avHtml}
            </div>
            <div class="flex gap-1.5 pb-1">
              <button type="button" onclick="window.triggerAvatarUpload && window.triggerAvatarUpload()" class="px-3 py-1.5 rounded-xl hg-accent-bg text-white text-xs font-bold">Аватар</button>
              <button type="button" onclick="window.triggerBannerUpload && window.triggerBannerUpload()" class="px-3 py-1.5 rounded-xl bg-[#262421] text-white text-xs font-semibold">Баннер</button>
            </div>
          </div>
          <input id="avatarFileInput" type="file" accept="image/*" class="hidden" onchange="handleAvatarUpload(event)" />
          <input id="bannerFileInput" type="file" accept="image/*" class="hidden" onchange="handleBannerUpload(event)" />
        </div>

        <div class="px-4 pt-4 space-y-4">
          <div class="rounded-2xl bg-[#141318] border border-[#2e2b28] p-4 space-y-3">
            <div>
              <label class="block text-xs font-semibold text-[#938f99] mb-1">Отображаемое имя</label>
              <input id="setProfName" type="text" value="${a.escapeHtml(u.displayName || '')}" class="w-full px-3.5 py-2.5 rounded-xl bg-[#262421] border border-[#49454f] text-sm text-white focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#938f99] mb-1">Инициалы (до 2 символов)</label>
              <input id="setProfInitials" type="text" maxlength="2" value="${a.escapeHtml(u.initials || '')}" class="w-full px-3.5 py-2.5 rounded-xl bg-[#262421] border border-[#49454f] text-sm text-white uppercase focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#938f99] mb-1">О себе (био)</label>
              <textarea id="setProfBio" rows="3" maxlength="160" class="w-full px-3.5 py-2.5 rounded-xl bg-[#262421] border border-[#49454f] text-sm text-white resize-none focus:outline-none">${a.escapeHtml(u.bio || '')}</textarea>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#938f99] mb-1">Статус-подпись</label>
              <input id="setProfStatusText" type="text" maxlength="60" value="${a.escapeHtml(u.customStatusText || '')}" placeholder="Например: На учёбе" class="w-full px-3.5 py-2.5 rounded-xl bg-[#262421] border border-[#49454f] text-sm text-white focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#938f99] mb-1.5">Цвет баннера</label>
              <div class="flex flex-wrap gap-2">
                ${bannerColors.map(col => `
                  <button type="button" onclick="window.saveProfileBannerColor && window.saveProfileBannerColor('${col}')" class="w-7 h-7 rounded-full border ${u.bannerColor === col && !u.bannerUrl ? 'border-white scale-110' : 'border-transparent'}" style="background:${col}"></button>
                `).join('')}
              </div>
            </div>
            <button type="button" id="hgProfileSaveAllBtn" class="w-full py-3 rounded-xl hg-accent-bg text-white text-xs font-bold">Сохранить изменения</button>
          </div>
        </div>
      `;
    }

    if (!force && nextHtml === lastProfileHtml) return;
    const activeId = document.activeElement && document.activeElement.id;
    if (!force && activeId && (activeId === 'setProfName' || activeId === 'setProfInitials' || activeId === 'setProfBio' || activeId === 'setProfStatusText')) {
      return;
    }

    lastProfileHtml = nextHtml;
    bodyBox.innerHTML = nextHtml;

    const peerMsgBtn = bodyBox.querySelector('#hgPeerMsgBtn');
    if (peerMsgBtn) {
      peerMsgBtn.onclick = () => {
        const uid = viewingPeerUserId;
        viewingPeerUserId = null;
        window.openMobileChatsTab();
        if (window.startDm && uid) window.startDm(uid);
      };
    }
    const peerCallBtn = bodyBox.querySelector('#hgPeerCallBtn');
    if (peerCallBtn) {
      peerCallBtn.onclick = () => {
        if (window.startCall && viewingPeerUserId) window.startCall(viewingPeerUserId);
      };
    }
    const saveAllBtn = bodyBox.querySelector('#hgProfileSaveAllBtn');
    if (saveAllBtn) {
      saveAllBtn.onclick = async () => {
        if (window.saveProfileDetails) await window.saveProfileDetails();
        if (window.saveCustomStatusText) await window.saveCustomStatusText();
        profileEditMode = false;
        lastProfileHtml = '';
        renderMobileProfilePage(true);
      };
    }
  }

  /* === RENDER SWIPEABLE SETTINGS PAGE (1 SECTION AT A TIME) === */
  function renderMobileSettingsPage(force = false) {
    if (!isMobileAndroid() || activeMobileTab !== 'settings') return;
    const bodyBox = document.getElementById('hgSettingsPageBody');
    const nameEl = document.getElementById('hgSettingsCurTabName');
    const stepEl = document.getElementById('hgSettingsStepCounter');
    const dotsEl = document.getElementById('hgSettingsDots');
    const srcModalBody = document.getElementById('settingsBody');
    const a = api();
    if (!bodyBox || !srcModalBody || !a) return;

    const total = SETTINGS_SECTIONS.length;
    settingsSectionIdx = ((settingsSectionIdx % total) + total) % total;
    const sec = SETTINGS_SECTIONS[settingsSectionIdx];

    if (nameEl) nameEl.textContent = sec.label;
    const chipsEl = document.getElementById('hgSettingsChips');
    if (chipsEl) {
      const chipsHtml = SETTINGS_SECTIONS.map((s2, i2) => `<button type="button" data-chip="${i2}" class="hg-chip${i2 === settingsSectionIdx ? ' active' : ''}">${s2.label}</button>`).join('');
      if (chipsEl.__html !== chipsHtml) {
        chipsEl.__html = chipsHtml;
        chipsEl.innerHTML = chipsHtml;
        chipsEl.querySelectorAll('[data-chip]').forEach(b => {
          b.onclick = () => { settingsSectionIdx = Number(b.dataset.chip) || 0; lastSettingsHtml = ''; renderMobileSettingsPage(true); };
        });
      }
    }
    if (stepEl) stepEl.textContent = `${settingsSectionIdx + 1} / ${total}`;
    if (dotsEl) {
      dotsEl.innerHTML = SETTINGS_SECTIONS.map((s, i) => `
        <span data-dot-idx="${i}" style="width:${i === settingsSectionIdx ? '16px' : '6px'};height:6px;border-radius:999px;background:${i === settingsSectionIdx ? 'var(--hg-accent)' : 'rgba(255,255,255,0.22)'};transition:all 0.18s ease;cursor:pointer;"></span>
      `).join('');
      dotsEl.querySelectorAll('[data-dot-idx]').forEach(d => {
        d.onclick = () => {
          settingsSectionIdx = Number(d.dataset.dotIdx) || 0;
          lastSettingsHtml = '';
          renderMobileSettingsPage(true);
        };
      });
    }

    // Render target section into hidden #settingsBody using exposed module function
    const prevTab = a.getSettingsTab ? a.getSettingsTab() : 'appearance';
    if (a.setSettingsTabVar) a.setSettingsTabVar(sec.id);
    if (a.renderSettingsModal) a.renderSettingsModal();
    if (a.setSettingsTabVar) a.setSettingsTabVar(prevTab);

    const nextHtml = srcModalBody.innerHTML;
    if (!force && nextHtml === lastSettingsHtml) return;
    const activeEl = document.activeElement;
    if (!force && activeEl && bodyBox.contains(activeEl) && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
      return;
    }

    lastSettingsHtml = nextHtml;
    bodyBox.innerHTML = nextHtml;
  }

  function hideAllMobilePages() {
    document.getElementById('hgProfilePage')?.classList.add('hidden');
    document.getElementById('hgSettingsPage')?.classList.add('hidden');
  }

  window.openMobileChatsTab = function () {
    activeMobileTab = 'chats';
    viewingPeerUserId = null;
    profileEditMode = false;
    hideAllMobilePages();

    const feedEl = document.getElementById('feedContainer');
    if (feedEl) { feedEl.classList.add('hidden'); feedEl.classList.remove('flex'); }
    const ac = document.getElementById('activeChatContainer');
    if (ac) { ac.classList.add('hidden'); ac.classList.remove('flex'); }
    const ls = document.getElementById('leftSidebar');
    if (ls) {
      ls.classList.remove('hidden');
      if (!document.body.classList.contains('hg-no-anim')) {
        ls.classList.remove('hg-tg-back-anim');
        void ls.offsetWidth;
        ls.classList.add('hg-tg-back-anim');
        setTimeout(() => ls.classList.remove('hg-tg-back-anim'), 220);
      }
    }
    syncBottomNavState();
  };

  window.openMobileProfileTab = function (peerId = null) {
    if (!isMobileAndroid()) {
      if (peerId && origOpenUserProfile) return origOpenUserProfile(peerId);
      if (origOpenSettingsModal) return origOpenSettingsModal('profile');
      return;
    }
    activeMobileTab = 'profile';
    viewingPeerUserId = peerId || null;
    profileEditMode = false;
    lastProfileHtml = '';

    document.getElementById('leftSidebar')?.classList.add('hidden');
    document.getElementById('hgSettingsPage')?.classList.add('hidden');
    document.getElementById('emptyChatState')?.classList.add('hidden');
    document.getElementById('activeChatContainer')?.classList.add('hidden');
    const feedEl = document.getElementById('feedContainer');
    if (feedEl) { feedEl.classList.add('hidden'); feedEl.classList.remove('flex'); }

    const pPage = document.getElementById('hgProfilePage');
    if (pPage) pPage.classList.remove('hidden');

    renderMobileProfilePage(true);
    syncBottomNavState();
  };

  window.openMobileSettingsTab = function (sectionId = null) {
    if (!isMobileAndroid()) {
      if (origOpenSettingsModal) return origOpenSettingsModal(sectionId || 'appearance');
      return;
    }
    if (sectionId === 'profile') {
      window.openMobileProfileTab(null);
      return;
    }
    activeMobileTab = 'settings';
    viewingPeerUserId = null;
    if (sectionId) {
      const idx = SETTINGS_SECTIONS.findIndex(s => s.id === sectionId);
      if (idx >= 0) settingsSectionIdx = idx;
    }
    lastSettingsHtml = '';

    document.getElementById('leftSidebar')?.classList.add('hidden');
    document.getElementById('hgProfilePage')?.classList.add('hidden');
    document.getElementById('emptyChatState')?.classList.add('hidden');
    document.getElementById('activeChatContainer')?.classList.add('hidden');
    const feedEl = document.getElementById('feedContainer');
    if (feedEl) { feedEl.classList.add('hidden'); feedEl.classList.remove('flex'); }

    const sPage = document.getElementById('hgSettingsPage');
    if (sPage) sPage.classList.remove('hidden');

    renderMobileSettingsPage(true);
    syncBottomNavState();
  };

  let origOpenSettingsModal = window.openSettingsModal;
  window.openSettingsModal = function (tab) {
    if (isMobileAndroid()) {
      if (tab === 'profile') window.openMobileProfileTab(null);
      else window.openMobileSettingsTab(tab || 'appearance');
      return;
    }
    if (typeof origOpenSettingsModal === 'function') return origOpenSettingsModal(tab);
  };

  let origOpenUserProfile = window.openUserProfile;
  window.openUserProfile = function (userId) {
    if (!userId) return;
    if (isMobileAndroid() && userId === getCurUserId()) {
      try { window.closeInfoPanel && window.closeInfoPanel(); } catch (e) {}
      window.openMobileProfileTab(null);   // только СВОЙ профиль — вкладка
      return;
    }
    // чужие профили, каналы и группы — отдельная страница со стрелкой «назад» (без вкладки «Профиль»)
    if (typeof origOpenUserProfile === 'function') return origOpenUserProfile(userId);
  };

  let origSelectChat = window.selectChat;
  window.selectChat = function (chatId) {
    if (isMobileAndroid()) {
      activeMobileTab = 'chats';
      hideAllMobilePages();
    }
    if (typeof origSelectChat === 'function') return origSelectChat(chatId);
  };

  window.toggleFeedSearch = function (force) {
    const bar = document.getElementById('feedSearchBar');
    const title = document.getElementById('feedTitleRow');
    const inp = document.getElementById('feedSearchInput');
    if (!bar) return;
    const willOpen = typeof force === 'boolean' ? force : bar.classList.contains('hidden');
    bar.classList.toggle('hidden', !willOpen);
    bar.classList.toggle('flex', willOpen);
    if (title) title.classList.toggle('hidden', willOpen);
    if (!willOpen) {
      window.__hgFeedSearchQuery = '';
      if (inp) inp.value = '';
      if (window.renderIfLoggedIn) window.renderIfLoggedIn();
    } else if (inp) {
      setTimeout(() => inp.focus(), 30);
    }
  };

  window.onFeedSearchInput = function (val) {
    window.__hgFeedSearchQuery = val || '';
    if (window.renderIfLoggedIn) window.renderIfLoggedIn();
  };

  window.setFeedSearchFilter = function (q) {
    const bar = document.getElementById('feedSearchBar');
    const inp = document.getElementById('feedSearchInput');
    if (bar) { bar.classList.remove('hidden'); bar.classList.add('flex'); }
    document.getElementById('feedTitleRow')?.classList.add('hidden');
    if (inp) inp.value = q || '';
    window.__hgFeedSearchQuery = q || '';
    if (window.renderIfLoggedIn) window.renderIfLoggedIn();
  };

  let origOpenFeed = window.openFeedView;
  window.openFeedView = function () {
    activeMobileTab = 'feed';
    viewingPeerUserId = null;
    profileEditMode = false;
    hideAllMobilePages();
    if (isMobileAndroid()) document.getElementById('leftSidebar')?.classList.add('hidden');
    if (typeof origOpenFeed === 'function') origOpenFeed();
    syncBottomNavState();
  };

  function syncBottomNavState() {
    const app = document.getElementById('app');
    const leftSide = document.getElementById('leftSidebar');
    const feedEl = document.getElementById('feedContainer');
    const pPage = document.getElementById('hgProfilePage');
    const sPage = document.getElementById('hgSettingsPage');
    const nav = document.getElementById('hgBottomNav');
    if (!app || !nav) return;

    const loggedIn = !app.classList.contains('hidden');
    const feedOpen = feedEl && !feedEl.classList.contains('hidden');
    const listOpen = leftSide && !leftSide.classList.contains('hidden');
    const profOpen = isMobileAndroid() && pPage && !pPage.classList.contains('hidden');
    const settOpen = isMobileAndroid() && sPage && !sPage.classList.contains('hidden');
    const infoOpen = !!document.getElementById('rightInfoPanel') && !document.getElementById('rightInfoPanel').classList.contains('hidden');
    const shouldShow = loggedIn && !infoOpen && (listOpen || feedOpen || profOpen || settOpen);

    document.body.classList.toggle('hg-show-bnav', shouldShow);

    let activeKey = 'chats';
    if (profOpen) activeKey = 'profile';
    else if (settOpen) activeKey = 'settings';
    else if (feedOpen) activeKey = 'feed';

    nav.querySelectorAll('.hg-bnav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.bnav === activeKey);
    });
  }


  window.hgSyncMobileSettingsImmediate = function () {
    const a = api();
    if (a && a.settings) {
      document.body.classList.toggle('hg-compact', !!a.settings.compactMode);
      document.body.classList.toggle('hg-no-anim', !!a.settings.reduceMotion);
    }
    if (isMobileAndroid() && activeMobileTab === 'settings') {
      lastSettingsHtml = '';
      renderMobileSettingsPage(true);
    }
  };

  function bindUi() {
    const nav = document.getElementById('hgBottomNav');
    if (nav && !nav.dataset.bound) {
      nav.dataset.bound = '1';
      nav.addEventListener('click', (e) => {
        const btn = e.target.closest('.hg-bnav-btn');
        if (!btn) return;
        const tab = btn.dataset.bnav;
        if (tab === 'chats') window.openMobileChatsTab();
        else if (tab === 'feed') window.openFeedView();
        else if (tab === 'profile') window.openMobileProfileTab(null);
        else if (tab === 'settings') window.openMobileSettingsTab();
      });
    }

    const editToggleBtn = document.getElementById('hgProfileEditToggleBtn');
    if (editToggleBtn && !editToggleBtn.dataset.bound) {
      editToggleBtn.dataset.bound = '1';
      editToggleBtn.onclick = () => {
        profileEditMode = !profileEditMode;
        lastProfileHtml = '';
        renderMobileProfilePage(true);
      };
    }

    const profLogoutBtn = document.getElementById('hgProfileLogoutBtn');
    if (profLogoutBtn && !profLogoutBtn.dataset.bound) {
      profLogoutBtn.dataset.bound = '1';
      profLogoutBtn.onclick = () => {
        hideAllMobilePages();
        if (window.logout) window.logout();
      };
    }

    const prevBtn = document.getElementById('hgSettingsPrevBtn');
    if (prevBtn && !prevBtn.dataset.bound) {
      prevBtn.dataset.bound = '1';
      prevBtn.onclick = () => {
        settingsSectionIdx--;
        lastSettingsHtml = '';
        renderMobileSettingsPage(true);
      };
    }

    const nextBtn = document.getElementById('hgSettingsNextBtn');
    if (nextBtn && !nextBtn.dataset.bound) {
      nextBtn.dataset.bound = '1';
      nextBtn.onclick = () => {
        settingsSectionIdx++;
        lastSettingsHtml = '';
        renderMobileSettingsPage(true);
      };
    }

    /* свайп между разделами настроек убран: разделы переключаются кнопками-чипами */

    const msgInp = document.getElementById('messageInput');
    if (msgInp && !msgInp.dataset.hgSendBound) {
      msgInp.dataset.hgSendBound = '1';
      msgInp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
          const a = api();
          const sendOnEnter = (a && a.settings) ? a.settings.sendOnEnter !== false : true;
          if (sendOnEnter) {
            e.preventDefault();
            if (window.sendMessage) window.sendMessage();
          }
        }
      });
    }

    const mainSend = document.getElementById('btnMainSend');
    if (mainSend && !mainSend.dataset.hgClickBound) {
      mainSend.dataset.hgClickBound = '1';
      // Запоминаем, что клавиатура была открыта, и не даём кнопке забрать фокус у поля
      const rememberKb = () => {
        const mi = document.getElementById('messageInput');
        if (mi && document.activeElement === mi) window.__hgKbWanted = Date.now();
      };
      mainSend.addEventListener('touchstart', rememberKb, { passive: true });
      mainSend.addEventListener('pointerdown', rememberKb, { passive: true });
      mainSend.addEventListener('mousedown', (e) => { rememberKb(); e.preventDefault(); });
      mainSend.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (window.handleMainActionBtn) {
          window.handleMainActionBtn();
        } else if (window.sendMessage) {
          window.sendMessage();
        }
      });
    }
  }

  let syncTimer = null;
  function scheduleUiSync() {
    if (syncTimer) return;
    syncTimer = setTimeout(() => {
      syncTimer = null;
      syncCurrentAccountIntoList();
      syncBottomNavState();
      if (isMobileAndroid() && activeMobileTab === 'profile') {
        renderMobileProfilePage(false);
      } else if (isMobileAndroid() && activeMobileTab === 'settings') {
        renderMobileSettingsPage(false);
      }
    }, 200);
  }

  // Основной модуль загружается ПОСЛЕ этого скрипта и затирал обёртки — ставим их заново
  const __wraps = {
    openFeedView: [window.openFeedView, f => { origOpenFeed = f; }],
    selectChat: [window.selectChat, f => { origSelectChat = f; }],
    openSettingsModal: [window.openSettingsModal, f => { origOpenSettingsModal = f; }],
    openUserProfile: [window.openUserProfile, f => { origOpenUserProfile = f; }]
  };
  function reapplyWrappers() {
    Object.keys(__wraps).forEach(name => {
      const [wrapper, setOrig] = __wraps[name];
      if (window[name] !== wrapper) { setOrig(window[name]); window[name] = wrapper; }
    });
  }
  window.addEventListener('load', reapplyWrappers);

  function init() {
    reapplyWrappers();
    bindUi();
    syncCurrentAccountIntoList();
    syncBottomNavState();

    const mo = new MutationObserver(() => scheduleUiSync());
    ['app', 'leftSidebar', 'feedContainer', 'hgProfilePage', 'hgSettingsPage', 'rightInfoPanel', 'bottomUserName'].forEach(id => {
      const el = document.getElementById(id);
      if (el) mo.observe(el, { attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: id === 'bottomUserName' });
    });

    setInterval(() => {
      if (getCurUserId()) syncCurrentAccountIntoList();
      if (isMobileAndroid() && activeMobileTab === 'profile') renderMobileProfilePage(false);
    }, 1500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

;} catch (e) { console.error("24-hg-android-tg-v4-controller.js", e); }
/* === 25-hg-android-stickers-gif-system.js === */
try {

(function () {
  const CUSTOM_STICKERS_KEY = 'hg_custom_stickers_v1';
  const CUSTOM_EMOJIS_KEY = 'hg_custom_emojis_v1';

  window.switchEmojiTab = function (tab) {
    ['emoji', 'stickers', 'gif'].forEach(t => {
      const btn = document.getElementById('epTab' + t.charAt(0).toUpperCase() + t.slice(1));
      const pane = document.getElementById('epPane' + t.charAt(0).toUpperCase() + t.slice(1));
      if (btn) btn.classList.toggle('active', t === tab);
      if (pane) pane.classList.toggle('hidden', t !== tab);
    });
    if (tab === 'stickers') window.renderCustomStickers();
    if (tab === 'gif') window.searchHgGifs('');
  };

  window.renderCustomEmojis = function () {
    const grid = document.getElementById('customEmojiGrid');
    if (!grid) return;
    let list = [];
    try { list = JSON.parse(localStorage.getItem(CUSTOM_EMOJIS_KEY) || '[]'); } catch (e) {}
    if (!list.length) {
      grid.innerHTML = `<span class="text-[11px] hg-ep-muted">Добавьте любимые эмодзи кнопкой «+ Добавить»</span>`;
      return;
    }
    grid.innerHTML = list.map(em => `
      <button type="button" onclick="const i=document.getElementById('messageInput'); if(i){i.value+='${em}'; i.focus();}" class="p-1.5 rounded-lg hover:bg-white/10 transition">${em}</button>
    `).join('');
  };

  window.addCustomEmojiPrompt = async function () {
    let val = '';
    if (typeof window.hgM3Prompt === 'function') {
      val = await window.hgM3Prompt({
        title: 'Добавить свои эмодзи',
        desc: 'Вставьте один или несколько эмодзи (например: 🦊, 🍕, 🎸)',
        placeholder: '🦊 🍕 🎸',
        confirmText: 'Добавить'
      });
    } else {
      val = prompt('Вставьте один или несколько эмодзи (например: 🦊, 🍕, 🎸):');
    }
    if (!val || !val.trim()) return;
    let list = [];
    try { list = JSON.parse(localStorage.getItem(CUSTOM_EMOJIS_KEY) || '[]'); } catch (e) {}
    const chars = Array.from(val.trim()).filter(c => c.trim());
    list = Array.from(new Set([...list, ...chars])).slice(0, 28);
    localStorage.setItem(CUSTOM_EMOJIS_KEY, JSON.stringify(list));
    window.renderCustomEmojis();
  };

  window.renderCustomStickers = function () {
    const listEl = document.getElementById('customStickersList');
    if (!listEl) return;
    let list = [];
    try { list = JSON.parse(localStorage.getItem(CUSTOM_STICKERS_KEY) || '[]'); } catch (e) {}
    if (!list.length) {
      listEl.innerHTML = `<div class="col-span-4 text-center py-2 text-[11px] hg-ep-muted">Нет загруженных стикеров</div>`;
      return;
    }
    listEl.innerHTML = list.map((src, idx) => `
      <div class="relative group aspect-square rounded-xl bg-black/20 p-1 flex items-center justify-center">
        <img src="${src}" alt="Sticker" onclick="window.sendStickerMsg && window.sendStickerMsg('${src}')" class="w-full h-full object-contain cursor-pointer rounded-lg" />
        <button type="button" onclick="window.deleteCustomSticker(${idx})" class="flex sm:hidden sm:group-hover:flex absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] items-center justify-center shadow"></button>
      </div>
    `).join('');
  };

  window.triggerCustomStickerUpload = function () {
    const inp = document.getElementById('customStickerInput');
    if (inp) { inp.value = ''; inp.click(); }
  };

  window.handleCustomStickerUpload = function (e) {
    const file = e.target?.files?.[0];
    if (!file || !file.type?.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 256; canvas.height = 256;
        const ctx = canvas.getContext('2d');
        const scale = Math.min(256 / img.width, 256 / img.height);
        const w = img.width * scale, h = img.height * scale;
        ctx.drawImage(img, (256 - w) / 2, (256 - h) / 2, w, h);
        const dataUrl = canvas.toDataURL('image/png');
        let list = [];
        try { list = JSON.parse(localStorage.getItem(CUSTOM_STICKERS_KEY) || '[]'); } catch (err) {}
        list.unshift(dataUrl);
        list = list.slice(0, 16);
        localStorage.setItem(CUSTOM_STICKERS_KEY, JSON.stringify(list));
        window.renderCustomStickers();
        if (window.showToast) window.showToast('Свой стикер добавлен!', 'success');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  window.deleteCustomSticker = function (idx) {
    let list = [];
    try { list = JSON.parse(localStorage.getItem(CUSTOM_STICKERS_KEY) || '[]'); } catch (e) {}
    list.splice(idx, 1);
    localStorage.setItem(CUSTOM_STICKERS_KEY, JSON.stringify(list));
    window.renderCustomStickers();
  };

  const CURATED_GIFS = [
    { tag: 'привет hello', url: 'https://media.tenor.com/2roX3uxz_68AAAAM/cat-wave.gif' },
    { tag: 'кот cat смех', url: 'https://media.tenor.com/1iS2f0h3-4wAAAAM/cat-typing.gif' },
    { tag: 'огонь fire круто', url: 'https://media.tenor.com/8V7g4p9X5ZAAAAAM/fire-lit.gif' },
    { tag: 'палец вверх ok лайк', url: 'https://media.tenor.com/0AVbKGY_MxMAAAAM/thumbs-up-ok.gif' },
    { tag: 'праздник party салют', url: 'https://media.tenor.com/J9c9f3f8Z8AAAAAM/celebrate-party.gif' },
    { tag: 'шок facepalm мем', url: 'https://media.tenor.com/3f4g5h6j7k8AAAAM/facepalm-picard.gif' }
  ];

  let gifSearchTimer = null;
  window.searchHgGifs = function (query) {
    const grid = document.getElementById('hgGifGrid');
    if (!grid) return;
    clearTimeout(gifSearchTimer);
    const q = (query || '').trim();
    gifSearchTimer = setTimeout(async () => {
      let results = [];
      if (q) {
        try {
          const resp = await fetch(`https://g.tenor.com/v1/search?q=${encodeURIComponent(q)}&key=LIVDSRZULELA&limit=10&media_filter=minimal`);
          if (resp.ok) {
            const json = await resp.json();
            results = (json.results || []).map(r => ({
              url: r.media?.[0]?.tinygif?.url || r.media?.[0]?.gif?.url || ''
            })).filter(x => x.url);
          }
        } catch (e) {}
      }
      if (!results.length) {
        results = CURATED_GIFS.filter(g => !q || g.tag.includes(q.toLowerCase()));
      }
      grid.innerHTML = results.map(g => `
        <div onclick="window.sendStickerMsg && window.sendStickerMsg('${g.url}')" class="aspect-video rounded-xl overflow-hidden bg-black/25 cursor-pointer active:opacity-80 transition">
          <img src="${g.url}" alt="GIF" loading="lazy" class="w-full h-full object-cover" />
        </div>
      `).join('') || `<div class="col-span-2 text-center py-4 text-xs hg-ep-muted">Ничего не найдено</div>`;
    }, 260);
  };

  setTimeout(() => window.renderCustomEmojis && window.renderCustomEmojis(), 600);
})();

;} catch (e) { console.error("25-hg-android-stickers-gif-system.js", e); }
