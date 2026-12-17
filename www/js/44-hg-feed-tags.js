
(function () {
  const LS = window.localStorage;
  const KEY = 'hg_feed_filter_v2', OLD = 'hg_feed_topic_tag_filter_v1';
  const TOPICS = ['Общее', 'Технологии', 'Игры и RP', 'Жизнь и мысли', 'Новости', 'Юмор'];
  let open = false;
  const clean = t => String(t || '').trim().replace(/^#+/, '').toLowerCase();
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function load() {
    try {
      const s = JSON.parse(LS.getItem(KEY) || 'null');
      if (s && typeof s === 'object') {
        return { topics: Array.isArray(s.topics) ? s.topics.map(String) : [], tags: Array.isArray(s.tags) ? s.tags.map(clean).filter(Boolean) : [] };
      }
    } catch (e) {}
    try { /* миграция со старого формата */
      const o = JSON.parse(LS.getItem(OLD) || '{}');
      if (o.mode === 'topics') return { topics: (o.topics || []).map(String), tags: [] };
      if (o.mode === 'tags') return { topics: [], tags: (o.tags || []).map(clean).filter(Boolean) };
    } catch (e) {}
    return { topics: [], tags: [] };
  }
  let state = load();
  const save = () => { try { LS.setItem(KEY, JSON.stringify(state)); } catch (e) {} };
  const posts = () => (Array.isArray(window.__hgPostsRef) ? window.__hgPostsRef : []);
  const topicOf = p => String((p && p.topic) || 'Общее').trim() || 'Общее';
  function tagsOf(p) {
    const set = new Set();
    (Array.isArray(p && p.hashtags) ? p.hashtags : []).forEach(t => { const c = clean(t); if (c) set.add(c); });
    (String((p && p.text) || '').match(/#[a-z0-9_а-яё]+/gi) || []).forEach(t => { const c = clean(t); if (c) set.add(c); });
    return set;
  }
  const isActive = () => state.topics.length + state.tags.length > 0;

  /* подходит ли пост под выбранные темы и теги (внутри группы — «или», между группами — «и») */
  function match(p) {
    if (state.topics.length && !state.topics.includes(topicOf(p))) return false;
    if (state.tags.length) {
      const ts = tagsOf(p);
      if (!state.tags.some(t => ts.has(t))) return false;
    }
    return true;
  }

  function counts() {
    const t = {}, g = {};
    posts().forEach(p => {
      const tp = topicOf(p); t[tp] = (t[tp] || 0) + 1;
      tagsOf(p).forEach(x => { g[x] = (g[x] || 0) + 1; });
    });
    return { t, g };
  }

  function updateBtn() {
    const btn = document.getElementById('btnToggleFeedTopicTagBar');
    const dot = document.getElementById('feedFilterActiveDot');
    const on = isActive();
    if (dot) dot.classList.toggle('hidden', !on);
    if (btn) {
      btn.classList.toggle('hg-accent-text', on || open);
      btn.classList.toggle('hg-accent-soft', on || open);
      btn.title = on ? 'Фильтры включены: ' + (state.topics.length + state.tags.length) : 'Фильтр по темам и тегам';
    }
  }

  function chip(attr, val, n, active) {
    return '<button type="button" ' + attr + '="' + esc(val) + '" class="hg-pill-chip' + (active ? ' active' : '') + '">'
      + (attr === 'data-tag' ? '#' : '') + esc(val) + '<span class="hg-ff-n">' + n + '</span></button>';
  }

  function ensureBar() {
    const box = document.getElementById('feedContainer'), scroll = document.getElementById('feedScrollArea');
    if (!box || !scroll) return null;
    let bar = document.getElementById('hgFeedTopicTagBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'hgFeedTopicTagBar';
      bar.className = 'hg-feed-filter-pills hidden';
      box.insertBefore(bar, scroll);
    }
    if (!bar.__hgFF) { bar.__hgFF = true; bar.addEventListener('click', onBarClick); }
    return bar;
  }

  function refreshBar() {
    updateBtn();
    const bar = ensureBar();
    if (!bar) return;
    bar.classList.toggle('hidden', !open);
    if (!open) return;
    const { t, g } = counts();
    const topicList = TOPICS.concat(Object.keys(t).filter(x => !TOPICS.includes(x)), state.topics.filter(x => !TOPICS.includes(x) && !(x in t)));
    const topicChips = topicList.map(tp => chip('data-topic', tp, t[tp] || 0, state.topics.includes(tp))).join('');
    const tagNames = Object.keys(g).sort((a, b) => g[b] - g[a] || a.localeCompare(b)).slice(0, 24);
    state.tags.forEach(x => { if (!tagNames.includes(x)) tagNames.push(x); });
    const tagChips = tagNames.length
      ? tagNames.map(tg => chip('data-tag', tg, g[tg] || 0, state.tags.includes(tg))).join('')
      : '<span class="hg-ff-hint">Тегов пока нет — добавляйте #хэштеги к постам</span>';
    const badge = document.getElementById('feedTotalBadge');
    const shown = badge ? badge.textContent : '';
    const q = String(window.__hgFeedSearchQuery || '').trim();
    bar.innerHTML =
      '<div class="hg-ff-row"><span class="hg-ff-label">Темы</span>' + topicChips + '</div>' +
      '<div class="hg-ff-row"><span class="hg-ff-label">Теги</span>' + tagChips + '</div>' +
      '<div class="hg-ff-status"><span>Показано ' + esc(shown) + ' из ' + posts().length + '</span>' +
      ((isActive() || q) ? '<button type="button" data-reset class="hg-ff-reset">Сбросить</button>' : '') + '</div>';
  }

  function apply() {
    updateBtn();
    if (typeof window.renderIfLoggedIn === 'function') window.renderIfLoggedIn();
    else refreshBar();
  }

  function toggle(kind, val) {
    const arr = state[kind], i = arr.indexOf(val);
    if (i > -1) arr.splice(i, 1); else arr.push(val);
    save(); apply();
  }

  function reset() {
    state = { topics: [], tags: [] };
    save();
    window.__hgFeedSearchQuery = '';
    const inp = document.getElementById('feedSearchInput');
    if (inp) inp.value = '';
    apply();
  }

  /* клик по теме/тегу прямо в посте: оставить только её (повторный клик — снять) */
  function pick(kind, val) {
    val = kind === 'tags' ? clean(val) : String(val);
    open = true;
    const arr = state[kind];
    const was = arr.length === 1 && arr[0] === val && state.topics.length + state.tags.length === 1;
    state = { topics: [], tags: [] };
    if (!was) state[kind] = [val];
    save();
    const sc = document.getElementById('feedScrollArea');
    if (sc && sc.scrollTo) sc.scrollTo({ top: 0, behavior: 'smooth' });
    apply();
  }

  function onBarClick(e) {
    const el = e.target.closest('[data-topic],[data-tag],[data-reset]');
    if (!el) return;
    if (el.hasAttribute('data-reset')) reset();
    else if (el.hasAttribute('data-topic')) toggle('topics', el.getAttribute('data-topic'));
    else toggle('tags', clean(el.getAttribute('data-tag')));
  }

  window.toggleFeedTopicTagBar = function (force) {
    open = typeof force === 'boolean' ? force : !open;
    refreshBar();
  };
  window.hgRememberTags = function () {};
  window.HGFeed = {
    match, isActive, reset, refreshBar,
    pickTopic: v => pick('topics', v),
    pickTag: v => pick('tags', v),
    _state: () => state
  };
  updateBtn();
})();
