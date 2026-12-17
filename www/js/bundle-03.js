/* === 39-hg-edge-to-edge.js === */
try {

(function(){
  var C=window.Capacitor;if(!C||!C.isNativePlatform||!C.isNativePlatform())return;
  var P=C.Plugins||{},SB=P.StatusBar,NB=P.NavigationBar||P.EdgeToEdge||null,LS=window.localStorage;
  var probe=document.createElement('div');
  probe.style.cssText='position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px)';
  document.documentElement.appendChild(probe);
  var edge=false,lastKey='';
  function call(o,names,arg){for(var i=0;i<names.length;i++){if(o&&typeof o[names[i]]==='function'){try{var r=o[names[i]](arg);if(r&&r.catch)r.catch(function(){});}catch(e){}return true}}return false}
  function hex(c){var m=/rgba?\(([^)]+)\)/.exec(c||'');if(!m)return null;var p=m[1].split(',').map(parseFloat);if(p.length>3&&p[3]<.95)return null;
    return '#'+[0,1,2].map(function(i){return('0'+Math.round(p[i]).toString(16)).slice(-2)}).join('')}
  function colorAt(x,y){var el=document.elementFromPoint(x,y);while(el){var h=hex(getComputedStyle(el).backgroundColor);if(h)return h;el=el.parentElement}
    return hex(getComputedStyle(document.documentElement).backgroundColor)||'#141218'}
  function light(h){var n=parseInt(h.slice(1),16);return(.299*(n>>16&255)+.587*(n>>8&255)+.114*(n&255))>150}
  function refresh(){
    if(document.hidden)return;
    var w=innerWidth/2,top=colorAt(w,2),bot=colorAt(w,innerHeight-2);
    var key=edge+'|'+top+'|'+bot;if(key===lastKey)return;lastKey=key;
    try{if(SB){
      SB.setBackgroundColor({color:edge?'#00000000':top});
      SB.setStyle({style:light(top)?'LIGHT':'DARK'});
    }}catch(e){}
    if(NB){
      var nc=edge?'#00000000':bot;
      call(NB,['setNavigationBarColor','setColor','setBackgroundColor'],{color:nc,darkButtons:light(bot),darkIcons:light(bot)});
    }
  }
  function start(){
    var tryEdge=LS.getItem('hg_edge')!=='0';
    if(SB&&tryEdge){try{SB.setOverlaysWebView({overlay:true})}catch(e){}}
    setTimeout(function(){
      edge=tryEdge&&(parseFloat(getComputedStyle(probe).paddingTop)||0)>0;
      if(tryEdge&&!edge){try{SB&&SB.setOverlaysWebView({overlay:false})}catch(e){}try{LS.setItem('hg_edge','0')}catch(e){}}
      lastKey='';refresh();
    },350);
  }
  start();
  setInterval(refresh,1000);
  document.addEventListener('visibilitychange',function(){lastKey='';refresh()});
  addEventListener('resize',function(){lastKey='';refresh()});
})();

;} catch (e) { console.error("39-hg-edge-to-edge.js", e); }
/* === 40-hg-fix-v9js.js === */
try {

(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var mobile = function () { return innerWidth < 768; };
  var B = document.body;

  /* ---------- 1. Навбар: уезжает вниз в чате, возвращается снизу ---------- */
  var navStarted = false;
  function navSync() {
    var app = $('app');
    var on = !!(mobile() && app && !app.classList.contains('hidden'));
    if (!on) { B.classList.remove('hg-bnav-on', 'hg-nav-away'); navStarted = false; return; }
    var hid = function (id) { var e = $(id); return !e || e.classList.contains('hidden'); };
    var open = !hid('leftSidebar') || !hid('feedContainer') || !hid('hgProfilePage') || !hid('hgSettingsPage');
    var info = !!$('rightInfoPanel') && !hid('rightInfoPanel');
    var away = !open || info;
    if (!navStarted) {
      navStarted = true;
      B.classList.add('hg-bnav-on', 'hg-nav-away');
      if (!away) requestAnimationFrame(function () { requestAnimationFrame(function () { navSync(); }); });
      return;
    }
    B.classList.add('hg-bnav-on');
    B.classList.toggle('hg-nav-away', away);
  }
  var navMO = new MutationObserver(navSync);
  ['app', 'leftSidebar', 'feedContainer', 'hgProfilePage', 'hgSettingsPage', 'rightInfoPanel'].forEach(function (id) {
    var e = $(id); if (e) navMO.observe(e, { attributes: true, attributeFilter: ['class'] });
  });
  addEventListener('resize', navSync);
  setInterval(navSync, 700);
  navSync();

  /* ---------- 2. Переключатель разделов настроек со скользящим индикатором ---------- */
  var chips = $('hgSettingsChips'), lastBox = null, savedScroll = 0;
  function placeInd() {
    if (!chips) return;
    var act = chips.querySelector('.hg-chip.active');
    if (!act) return;
    var ind = chips.querySelector('.hg-chip-ind');
    if (!ind) {
      ind = document.createElement('span');
      ind.className = 'hg-chip-ind';
      chips.insertBefore(ind, chips.firstChild);
      var from = lastBox || { x: act.offsetLeft, w: act.offsetWidth };
      ind.style.transition = 'none';
      ind.style.width = from.w + 'px';
      ind.style.transform = 'translateX(' + from.x + 'px)';
      void ind.offsetWidth;
      ind.style.transition = '';
    }
    chips.scrollLeft = savedScroll;
    var x = act.offsetLeft, w = act.offsetWidth;
    ind.style.width = w + 'px';
    ind.style.transform = 'translateX(' + x + 'px)';
    lastBox = { x: x, w: w };
    var to = Math.max(0, x - (chips.clientWidth - w) / 2);
    try { chips.scrollTo({ left: to, behavior: 'smooth' }); } catch (e) { chips.scrollLeft = to; }
  }
  if (chips) {
    chips.addEventListener('scroll', function () { savedScroll = chips.scrollLeft; }, { passive: true });
    new MutationObserver(function () {
      if (!chips.querySelector('.hg-chip-ind')) placeInd();
      mount();
    }).observe(chips, { childList: true });
    placeInd();
  }

  /* ---------- 3. «Мой стиль» (выпадающий блок только в «Оформлении») ---------- */
  var KEY = 'hg_ui';
  var get = function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  var put = function (o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  var OPT = [
    { k: 'size', t: 'Размер текста', o: [['14px', 'Мелкий'], ['', 'Обычный'], ['18px', 'Крупный'], ['20px', 'Огромный']] },
    { k: 'font', t: 'Шрифт', o: [['', 'Стандартный'], ['system-ui', 'Системный'], ['serif', 'С засечками'], ['monospace', 'Моноширинный']] },
    { k: 'radius', t: 'Скругление углов', o: [['4px', 'Прямые'], ['', 'Обычные'], ['26px', 'Очень круглые']] },
    { k: 'avatar', t: 'Форма аватарок', shape: true, o: [['', 'Круг', '50%'], ['30%', 'Мягкий', '30%'], ['8px', 'Квадрат', '8px']] },
    { k: 'anim', t: 'Анимации', o: [['', 'Включены'], ['off', 'Выключены']] }
  ];
  var AV = '.rounded-full.overflow-hidden:not(.h-1):not(.h-1\.5):not(.h-2):not(.h-2\.5):not(.w-full),img.rounded-full,#chatHeaderAvatar,#bottomUserAvatar';

  function apply() {
    var u = get(), h = document.documentElement;
    h.style.fontSize = u.size || '';
    h.style.setProperty('--hg-avatar-r', u.avatar || '50%');
    document.body.classList.toggle('hg-no-anim', u.anim === 'off');
    var css = '';
    if (u.font) css += 'body,body *{font-family:' + u.font + '!important}';
    if (u.radius) css += '.rounded-lg,.rounded-xl,.rounded-2xl,.rounded-3xl{border-radius:' + u.radius + '!important}';
    css += AV + '{border-radius:' + (u.avatar || '50%') + '!important}';
    if (u.anim) css += '*{animation:none!important;transition:none!important}';
    var st = $('hgUiUser');
    if (!st) { st = document.createElement('style'); st.id = 'hgUiUser'; document.head.appendChild(st); }
    st.textContent = css;
  }

  function mark(card) {
    var u = get();
    card.querySelectorAll('.hgm-row[data-k]').forEach(function (row) {
      var cur = u[row.dataset.k] || '';
      row.querySelectorAll('[data-v]').forEach(function (b) {
        var on = b.dataset.v === cur;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    });
  }

  var card = null;
  function build() {
    var c = document.createElement('details');
    c.id = 'hgStyle';
    var html = '<summary>'
      + '<svg class="hgm-ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2-.5-1 0-2 1.5-2h2a3 3 0 003-3c0-6-4-11-8-11z"/><circle cx="7.5" cy="11" r="1" fill="currentColor"/><circle cx="10" cy="7.5" r="1" fill="currentColor"/><circle cx="15" cy="7.5" r="1" fill="currentColor"/></svg>'
      + '<span>Мой стиль</span>'
      + '<svg class="hgm-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>'
      + '</summary><div class="hgm-body">';
    OPT.forEach(function (r) {
      html += '<div class="hgm-row" data-k="' + r.k + '"><div class="hgm-t">' + r.t + '</div><div class="hgm-seg">';
      r.o.forEach(function (o) {
        if (r.shape) {
          html += '<button type="button" class="hgm-o" data-v="' + o[0] + '"><i style="border-radius:' + o[2] + '"></i>' + o[1] + '</button>';
        } else {
          var f = r.k === 'font' && o[0] ? ' style="font-family:' + o[0] + '"' : '';
          html += '<button type="button" class="hgm-o" data-v="' + o[0] + '"' + f + '>' + o[1] + '</button>';
        }
      });
      html += '</div></div>';
    });
    html += '<div class="hgm-row"><button type="button" class="hgm-reset" data-reset="1">Сбросить всё</button></div></div>';
    c.innerHTML = html;
    c.addEventListener('click', function (e) {
      var rs = e.target.closest('[data-reset]');
      if (rs) { try { localStorage.removeItem(KEY); } catch (x) {} apply(); mark(c); return; }
      var b = e.target.closest('[data-v]');
      if (!b) return;
      var k = b.closest('[data-k]').dataset.k, u = get();
      if (b.dataset.v) u[k] = b.dataset.v; else delete u[k];
      put(u); apply(); mark(c);
    });
    mark(c);
    return c;
  }

  function isAppearanceActive() {
    var chip = document.querySelector('#hgSettingsChips .hg-chip.active');
    if (chip) return chip.dataset.chip === '0' || chip.textContent.trim() === 'Оформление';
    var tabName = $('hgSettingsCurTabName');
    return !tabName || tabName.textContent.trim() === 'Оформление';
  }

  function mount() {
    var body = $('hgSettingsPageBody');
    if (!body) return;
    if (!card) card = build();
    document.querySelectorAll('#hgStyle').forEach(function (n) { if (n !== card) n.remove(); });
    var show = isAppearanceActive();
    card.hidden = !show;
    if (show) {
      if (body.firstElementChild !== card) body.insertBefore(card, body.firstElementChild);
    } else if (card.parentElement) {
      card.remove();
    }
  }

  var body0 = $('hgSettingsPageBody');
  if (body0) new MutationObserver(function () {
    var show = isAppearanceActive();
    if ((show && (!card || body0.firstElementChild !== card)) || (!show && card && card.parentElement)) mount();
  }).observe(body0, { childList: true });
  apply();
  mount();
  setInterval(mount, 900);
})();

;} catch (e) { console.error("40-hg-fix-v9js.js", e); }
