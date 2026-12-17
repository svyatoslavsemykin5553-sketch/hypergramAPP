/* === 26-hg-android-fixes-and-updater.js === */
try {

(function () {
  const CURRENT_VERSION = '1.1.87';
  const REPO_OWNER = 'svyatoslavsemykin5553-sketch';
  const REPO_NAME = 'hypergramAPP';
  const RELEASES_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}/releases`;

  function parseSemver(v) {
    const clean = String(v || '').trim().replace(/^v/i, '').split('-')[0];
    const parts = clean.split('.').map(n => parseInt(n, 10) || 0);
    return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
  }

  function compareVer(remoteV, localV) {
    const a = parseSemver(remoteV);
    const b = parseSemver(localV);
    for (let i = 0; i < 3; i++) {
      if (a[i] > b[i]) return 1;
      if (a[i] < b[i]) return -1;
    }
    return 0;
  }

  function syncThemeModeAttrsAndPinnedAccent() {
    let prefs = {};
    try { prefs = JSON.parse(localStorage.getItem('dc_prefs') || '{}') || {}; } catch (e) {}
    const mode = prefs.theme || '';
    document.documentElement.setAttribute('data-hg-dark-mode', mode);

    const pinnedAcc = prefs.accent || localStorage.getItem('hg_pinned_accent_v1') || '';
    if (/^#[0-9a-f]{6}$/i.test(pinnedAcc)) {
    }
  }

  function ensureAccountButtonBound() {
    const btn = document.getElementById('hgTopTitleAccBtn');
    if (btn && !btn.dataset.hgAccBound) {
      btn.dataset.hgAccBound = '1';
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof window.openHgAccSheet === 'function') {
          window.openHgAccSheet();
        }
      });
    }
  }

  function ensureUpdateButtonInMobileSettings() {
    const sBody = document.getElementById('hgSettingsPageBody');
    if (!sBody || sBody.querySelector('#hgMobileOpenUpdateBtn')) return;
    const card = document.createElement('div');
    card.className = 'mt-4 p-4 rounded-2xl bg-[#262421] border border-[#49454f] flex items-center justify-between gap-3';
    card.innerHTML = `
      <div class="min-w-0">
        <div class="text-sm font-bold text-white">Обновления приложения</div>
        <div class="text-[11px] text-[#938f99] truncate">Текущая: v${CURRENT_VERSION} • hypergramAPP</div>
      </div>
      <button type="button" id="hgMobileOpenUpdateBtn" onclick="window.openHgUpdateModal && window.openHgUpdateModal()" class="px-3.5 py-2 rounded-xl hg-accent-bg text-white text-xs font-bold flex-shrink-0">Проверить</button>
    `;
    sBody.appendChild(card);
  }

  window.openHgUpdateModal = function () {
    const m = document.getElementById('hgUpdateModal');
    if (!m) return;
    const curEl = document.getElementById('hgCurVerBadge');
    if (curEl) curEl.textContent = 'v' + CURRENT_VERSION;
    m.classList.remove('hidden');
    if (!updBusy) window.runManualUpdateCheck();
  };

  window.closeHgUpdateModal = function () {
    document.getElementById('hgUpdateModal')?.classList.add('hidden');
  };

  window.openReleasesPage = function () {
    window.open(RELEASES_URL, '_blank', 'noopener');
  };
  let updBusyFlagInit = 0; // (резерв)

  let lastFound = null;   // { tag, name, apkUrl, apkName, apkSize, pageUrl, notes }
  let updBusy = false;

  function setUpdUi({ state, text, progress, notes, downloadUrl, install, installLabel, installDisabled }) {
    const stateBadge = document.getElementById('hgUpdStateBadge');
    const txtEl = document.getElementById('hgUpdStatusText');
    const barEl = document.getElementById('hgUpdProgressBar');
    const notesEl = document.getElementById('hgUpdNotesBox');
    const dlLink = document.getElementById('hgBtnDownloadRelease');
    const instBtn = document.getElementById('hgBtnInstallUpdate');
    const instLbl = document.getElementById('hgBtnInstallLabel');

    if (stateBadge && state) stateBadge.textContent = state;
    if (txtEl && text) txtEl.textContent = text;
    if (barEl && typeof progress === 'number') barEl.style.width = Math.max(0, Math.min(100, progress)) + '%';
    if (notesEl && notes !== undefined) {
      if (notes) { notesEl.textContent = notes; notesEl.classList.remove('hidden'); }
      else notesEl.classList.add('hidden');
    }
    if (dlLink && downloadUrl) dlLink.href = downloadUrl;
    if (instBtn && install !== undefined) {
      instBtn.classList.toggle('hidden', !install);
      instBtn.classList.toggle('flex', !!install);
    }
    if (instBtn && instLbl && installLabel) instLbl.textContent = installLabel;
    if (instBtn && installDisabled !== undefined) instBtn.disabled = !!installDisabled;
  }

  async function ghJson(url) {
    const r = await fetch(url + (url.includes('?') ? '&' : '?') + '_=' + Date.now(), {
      cache: 'no-store',
      headers: { 'Accept': 'application/vnd.github+json' }
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  async function fetchAllReleases() {
    try {
      const latest = await ghJson(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/releases/latest`);
      if (latest && latest.tag_name) return [latest];
    } catch (e) {}
    try {
      const arr = await ghJson(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/releases?per_page=20`);
      if (Array.isArray(arr) && arr.length) return arr.filter(r => !r.draft);
    } catch (e) {}
    return [];
  }

  function describeRelease(rel) {
    const tag = String(rel.tag_name || '').trim().replace(/^v/i, '');
    const apk = Array.isArray(rel.assets) ? rel.assets.find(a => /\.apk$/i.test(a.name || '')) : null;
    return {
      tag,
      name: rel.name || ('v' + tag),
      apkUrl: apk ? apk.browser_download_url : '',
      apkName: apk ? apk.name : '',
      apkSize: apk ? apk.size : 0,
      pageUrl: rel.html_url || RELEASES_URL,
      notes: rel.body || ''
    };
  }

  async function findUpdate() {
    const releases = await fetchAllReleases();
    if (!releases.length) return { none: true };
    const sorted = [...releases].sort((a, b) => compareVer(b.tag_name, a.tag_name));
    const info = describeRelease(sorted[0]);
    info.isNewer = compareVer(info.tag, CURRENT_VERSION) > 0;
    return info;
  }

  function fmtMb(n) { return (n / 1048576).toFixed(1).replace('.0', '') + ' МБ'; }

  window.runManualUpdateCheck = async function () {
    if (updBusy) return;
    const btn = document.getElementById('hgBtnCheckUpdateNow');
    if (btn) btn.disabled = true;
    setUpdUi({ state: 'Проверка…', text: `Запрашиваем релизы из ${REPO_OWNER}/${REPO_NAME}…`, progress: 30, notes: '', install: false });
    try {
      const f = await findUpdate();
      if (f.none) {
        lastFound = null;
        setUpdUi({ state: 'Актуально', text: `Установлена версия v${CURRENT_VERSION}. Релизов в ${REPO_NAME} пока нет.`, progress: 100 });
        return;
      }
      lastFound = f;
      if (f.isNewer) {
        const canInstall = !!f.apkUrl;
        setUpdUi({
          state: `Доступна v${f.tag}`,
          text: canInstall
            ? `Найдено обновление ${f.name} (у вас v${CURRENT_VERSION}). Файл: ${f.apkName}${f.apkSize ? ' • ' + fmtMb(f.apkSize) : ''}.`
            : `Найдено обновление ${f.name} (у вас v${CURRENT_VERSION}), но в релизе нет .apk-файла. Прикрепите APK к релизу на GitHub.`,
          progress: 100, notes: f.notes, downloadUrl: f.pageUrl,
          install: canInstall, installLabel: 'Скачать и установить', installDisabled: false
        });
      } else {
        setUpdUi({
          state: `Актуальна v${CURRENT_VERSION}`,
          text: `У вас последняя версия (v${CURRENT_VERSION}). Последний релиз в репозитории: v${f.tag}.`,
          progress: 100, notes: f.notes, downloadUrl: f.pageUrl, install: false
        });
      }
    } catch (err) {
      setUpdUi({ state: 'Ошибка сети', text: 'Не удалось получить список релизов с GitHub. Проверьте интернет и попробуйте ещё раз.', progress: 0, install: false });
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  function nativePlugins() {
    const C = window.Capacitor;
    return (C && C.isNativePlatform && C.isNativePlatform() && C.Plugins) ? C.Plugins : null;
  }

  // Скачивание APK прямо в приложении и запуск системного установщика
  window.installHgUpdate = async function () {
    const f = lastFound;
    if (!f || !f.apkUrl || updBusy) return;
    const P = nativePlugins();
    if (!P || !P.Filesystem || !P.FileOpener) {
      setUpdUi({
        state: 'Загрузка',
        text: P ? 'В этой сборке нет плагинов Filesystem/FileOpener — открываю системную загрузку APK.' : 'Установка из приложения работает только в Android-сборке. Открываю загрузку APK.',
        progress: 100
      });
      window.open(f.apkUrl, '_system');
      return;
    }
    updBusy = true;
    setUpdUi({ state: 'Скачивание…', text: `Загружаем ${f.apkName}…`, progress: 2, installDisabled: true, installLabel: 'Скачивание…' });
    let listener = null;
    const fileName = `hypermes-update-${f.tag}.apk`;
    try {
      try { await P.Filesystem.deleteFile({ path: fileName, directory: 'CACHE' }); } catch (e) {}
      try {
        listener = await P.Filesystem.addListener('progress', (ev) => {
          if (ev && ev.contentLength > 0) {
            const pct = Math.round((ev.bytes / ev.contentLength) * 100);
            setUpdUi({ progress: pct, text: `Загрузка… ${fmtMb(ev.bytes)} из ${fmtMb(ev.contentLength)}` });
          }
        });
      } catch (e) {}
      const dl = await P.Filesystem.downloadFile({ url: f.apkUrl, path: fileName, directory: 'CACHE', progress: true, recursive: true });
      let filePath = dl && dl.path;
      try {
        const u = await P.Filesystem.getUri({ path: fileName, directory: 'CACHE' });
        if (u && u.uri) filePath = u.uri;
      } catch (e) {}
      if (!filePath) throw new Error('Файл не сохранён');
      setUpdUi({ state: 'Установка', text: 'Подтвердите установку в системном окне Android. Если Android спросит разрешение на установку из этого источника — разрешите и вернитесь в приложение.', progress: 100, installLabel: 'Установить ещё раз', installDisabled: false });
      await P.FileOpener.open({ filePath, contentType: 'application/vnd.android.package-archive', openWithDefault: true });
    } catch (err) {
      const msg = (err && (err.message || err.errorMessage)) || String(err);
      setUpdUi({
        state: 'Ошибка',
        text: 'Не удалось скачать или запустить установку: ' + msg + '. Можно открыть APK через браузер кнопкой «GitHub ».',
        progress: 0, installLabel: 'Повторить', installDisabled: false
      });
    } finally {
      try { listener && listener.remove && listener.remove(); } catch (e) {}
      updBusy = false;
    }
  };

  // Тихая проверка при запуске: если есть новая версия — один раз напоминаем
  async function silentUpdateCheck() {
    try {
      const f = await findUpdate();
      if (f.none || !f.isNewer) return;
      lastFound = f;
      let told = '';
      try { told = localStorage.getItem('hg_upd_told') || ''; } catch (e) {}
      if (told === f.tag) return;
      try { localStorage.setItem('hg_upd_told', f.tag); } catch (e) {}
      if (window.showToast) window.showToast(`Доступно обновление v${f.tag} — Настройки  Обновления`, 'info');
    } catch (e) {}
  }
  setTimeout(silentUpdateCheck, 8000);

  setInterval(() => {
    syncThemeModeAttrsAndPinnedAccent();
    ensureAccountButtonBound();
    ensureUpdateButtonInMobileSettings();
  }, 500);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      syncThemeModeAttrsAndPinnedAccent();
      ensureAccountButtonBound();
      ensureUpdateButtonInMobileSettings();
    });
  } else {
    syncThemeModeAttrsAndPinnedAccent();
    ensureAccountButtonBound();
    ensureUpdateButtonInMobileSettings();
  }
})();

;} catch (e) { console.error("26-hg-android-fixes-and-updater.js", e); }
/* === 27-hg-v6-account-and-nav-guarantee.js === */
try {

(function () {
  function readAccListSafe() {
    try {
      const raw = JSON.parse(localStorage.getItem('dc_accounts') || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (e) { return []; }
  }
  function writeAccListSafe(list) {
    try { localStorage.setItem('dc_accounts', JSON.stringify(list.slice(0, 3))); } catch (e) {}
  }
  function getCurIdSafe() {
    try {
      const s = JSON.parse(localStorage.getItem('hyperchat_session_v1') || 'null');
      if (s && s.userId) return s.userId;
    } catch (e) {}
    return localStorage.getItem('hyperchat_last_login_v1') || '';
  }

  window.openHgAccSheet = function () {
    const ov = document.getElementById('hgAccSheetOverlay');
    const body = document.getElementById('hgAccSheetBody');
    if (!ov || !body) return;

    const cur = getCurIdSafe();
    const list = readAccListSafe();
    if (cur && !list.some(x => x.userId === cur)) {
      const nameEl = document.getElementById('bottomUserName');
      const handleEl = document.getElementById('bottomUserHandle');
      const name = (nameEl && nameEl.textContent.trim()) || cur;
      const handle = (handleEl && handleEl.textContent.trim()) || ('@' + cur);
      list.unshift({
        userId: cur,
        name,
        handle,
        bg: '#6366f1',
        img: '',
        ini: name.slice(0, 2).toUpperCase() || 'HG'
      });
      writeAccListSafe(list);
    }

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
          <div data-hg-switch-uid="${acc.userId}" class="flex items-center justify-between gap-3 p-2.5 rounded-2xl cursor-pointer transition ${active ? 'hg-accent-soft border hg-accent-border' : 'bg-[#2e2e36] hover:bg-[#3a3a44]'}">
            <div class="flex items-center gap-3 min-w-0">
              ${av}
              <div class="min-w-0">
                <div class="text-sm font-bold text-white truncate">${acc.name || acc.userId}</div>
                <div class="text-xs text-[#938f99] truncate">${acc.handle || '@' + acc.userId}</div>
              </div>
            </div>
            <span class="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full ${active ? 'hg-accent-bg text-white' : 'bg-white/15 text-white'}">${active ? 'Активен' : 'Войти'}</span>
          </div>
        `;
      }).join('')}
      <div class="grid ${list.length < 3 ? 'grid-cols-2' : 'grid-cols-1'} gap-2 pt-2">
        ${list.length < 3 ? `
          <button type="button" id="hgV6AddAccBtn" class="py-2.5 px-3 rounded-xl hg-accent-bg text-white text-xs font-bold transition">+ Добавить аккаунт</button>
        ` : ''}
        <button type="button" id="hgV6LogoutBtn" class="py-2.5 px-3 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-400 text-xs font-bold transition">Выйти из аккаунта</button>
      </div>
      <div class="pt-2 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[#938f99]">
        <a href="#" onclick="event.preventDefault();openLegalInfo('privacy')" class="hg-accent-text hover:underline font-medium">
          Политика конфиденциальности
        </a>
        <span>•</span>
        <a href="#" onclick="event.preventDefault();openLegalInfo('authors')" class="hg-accent-text hover:underline font-medium">
          О владельце мессенджера
        </a>
      </div>
    `;

    body.querySelectorAll('[data-hg-switch-uid]').forEach(row => {
      row.onclick = () => {
        const targetId = row.dataset.hgSwitchUid;
        window.closeHgAccSheet();
        if (!targetId || targetId === cur) return;
        const v = JSON.stringify({ userId: targetId, loginAt: Date.now(), lastSeen: Date.now() });
        try { localStorage.setItem('hyperchat_session_v1', v); } catch (e) {}
        try { sessionStorage.setItem('hyperchat_session_v1', v); } catch (e) {}
        try { localStorage.setItem('hyperchat_last_login_v1', targetId); } catch (e) {}
        location.reload();
      };
    });

    const addBtn = body.querySelector('#hgV6AddAccBtn');
    if (addBtn) {
      addBtn.onclick = () => {
        window.closeHgAccSheet();
        try { localStorage.setItem('dc_pending_add', '1'); } catch (e) {}
        try { localStorage.removeItem('hyperchat_last_login_v1'); } catch (e) {}
        try { sessionStorage.removeItem('hyperchat_last_login_v1'); } catch (e) {}
        if (window.logout) window.logout();
      };
    }

    const outBtn = body.querySelector('#hgV6LogoutBtn');
    if (outBtn) {
      outBtn.onclick = () => {
        window.closeHgAccSheet();
        if (window.logout) window.logout();
      };
    }

    ov.classList.remove('hidden');
    ov.style.display = 'flex';
  };

  window.closeHgAccSheet = function () {
    const ov = document.getElementById('hgAccSheetOverlay');
    if (ov) {
      ov.classList.add('hidden');
      ov.style.display = 'none';
    }
  };

  function syncNavAttrAndRefresh() {
    let p = {};
    try { p = JSON.parse(localStorage.getItem('dc_prefs') || '{}') || {}; } catch (e) {}
    document.documentElement.setAttribute('data-hg-nav-style', p.navStyle || 'tg-pill');
    document.documentElement.setAttribute('data-hg-dark-mode', p.theme || '');
    if (/^#[0-9a-f]{6}$/i.test(p.accent || '')) {
    }
  }

  const prevM3Set = window.m3Set;
  window.m3Set = function (k, v) {
    if (typeof prevM3Set === 'function') prevM3Set(k, v);
    syncNavAttrAndRefresh();
    // Force re-render of appearance tab in both modal and mobile settings page
    const sb = document.getElementById('hgSettingsPageBody');
    if (sb && !document.getElementById('hgSettingsPage')?.classList.contains('hidden')) {
      const apiObj = window.__hgExposeApi && window.__hgExposeApi();
      if (apiObj && apiObj.setSettingsTabVar && apiObj.renderSettingsModal) {
        const oldT = apiObj.getSettingsTab ? apiObj.getSettingsTab() : 'appearance';
        apiObj.setSettingsTabVar('appearance');
        apiObj.renderSettingsModal();
        apiObj.setSettingsTabVar(oldT);
        const modalBody = document.getElementById('settingsBody');
        if (modalBody) {
          // Update only the appearance card/section inside hgSettingsPageBody without clobbering update card
          const updCard = sb.querySelector('#hgMobileOpenUpdateBtn')?.closest('div.mt-4');
          sb.innerHTML = modalBody.innerHTML;
          if (updCard) sb.appendChild(updCard);
        }
      }
    }
  };

  // Capture-phase listener on #hgTopTitleAccBtn so nothing can block opening the account sheet
  document.addEventListener('click', function (e) {
    const btn = e.target.closest && e.target.closest('#hgTopTitleAccBtn');
    if (btn) {
      e.preventDefault();
      e.stopPropagation();
      window.openHgAccSheet();
    }
  }, true);

  syncNavAttrAndRefresh();
  setInterval(syncNavAttrAndRefresh, 400);
})();

;} catch (e) { console.error("27-hg-v6-account-and-nav-guarantee.js", e); }
/* === 28-hg-qr-scan-entry.js === */
try {

(function () {
  var QR_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5M20 14v.01M14 20v.01M17 20h3v-3"/></svg>';
  function openScan() { if (typeof window.hgQrScanOpen === 'function') window.hgQrScanOpen(); }

  // 1) Кнопка в листе аккаунтов (открывается по нажатию на имя аккаунта вверху).
  //    Лист пересоздаётся при каждом открытии, поэтому оборачиваем openHgAccSheet; setter ловит повторные переопределения.
  var inner = window.openHgAccSheet;
  function wrapped() {
    var r = (typeof inner === 'function') ? inner.apply(this, arguments) : undefined;
    try {
      var body = document.getElementById('hgAccSheetBody');
      if (body && !body.querySelector('#hgSheetQrBtn')) {
        var b = document.createElement('button');
        b.type = 'button';
        b.id = 'hgSheetQrBtn';
        b.className = 'w-full mt-2 py-2.5 px-3 rounded-xl hg-accent-soft text-xs font-bold transition flex items-center justify-center gap-2';
        b.innerHTML = QR_SVG + '<span>Войти на компьютере (QR)</span>';
        b.onclick = function () { if (window.closeHgAccSheet) window.closeHgAccSheet(); openScan(); };
        body.appendChild(b);
      }
    } catch (e) {}
    return r;
  }
  try {
    Object.defineProperty(window, 'openHgAccSheet', { configurable: true, get: function () { return wrapped; }, set: function (v) { inner = v; } });
  } catch (e) { window.openHgAccSheet = wrapped; }

  // 2) Иконка в шапке вкладки «Профиль»
  function addProfileBtn() {
    var hdr = document.querySelector('#hgProfilePageHeader .flex.items-center.gap-2');
    if (!hdr || document.getElementById('hgProfileQrBtn')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'hgProfileQrBtn';
    b.setAttribute('aria-label', 'Войти на компьютере (QR)');
    b.title = 'Войти на компьютере (QR)';
    b.className = 'px-2.5 py-1.5 rounded-xl hg-accent-soft text-xs font-bold transition flex items-center';
    b.innerHTML = QR_SVG;
    b.onclick = openScan;
    hdr.insertBefore(b, hdr.firstChild);
  }
  addProfileBtn();
  document.addEventListener('DOMContentLoaded', addProfileBtn);
})();

;} catch (e) { console.error("28-hg-qr-scan-entry.js", e); }
