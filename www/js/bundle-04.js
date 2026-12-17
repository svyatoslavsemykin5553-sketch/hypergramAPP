/* === 46-block.js === */
try {
(()=>{const l=document.querySelector('#hgTopBar>div:first-child'),b=document.querySelector('#hgTopBar [title="Друзья"]');if(l&&b)l.prepend(b)})();

;} catch (e) { console.error("46-block.js", e); }
/* === 47-hg-desktop-voice-anim-controller.js === */
try {

(function () {
  const SEND_SVG = '<path d="M20.6 3.4L3.9 10.1a.8.8 0 00.05 1.5l4.5 1.6 1.7 5.3a.8.8 0 001.4.2l2.3-2.9 4.1 3a.8.8 0 001.3-.5L21.6 4.4a.8.8 0 00-1-1z"/>';
  const MIC_SVG = '<path d="M12 14.5a3.5 3.5 0 003.5-3.5V6a3.5 3.5 0 10-7 0v5a3.5 3.5 0 003.5 3.5zM6 10.5a1 1 0 012 0 4 4 0 008 0 1 1 0 012 0 6 6 0 01-5 5.92V20h2a1 1 0 110 2h-6a1 1 0 110-2h2v-3.58A6 6 0 016 10.5z"/>';

  let tenthsTimer = null;
  let recStartedMs = 0;

  function formatTenthsTimer(ms) {
    const totalTenths = Math.max(0, Math.floor(ms / 100));
    const tenths = totalTenths % 10;
    const totalSec = Math.floor(totalTenths / 10);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${tenths}`;
  }

  function setRecordingVisualState(active) {
    const wrap = document.getElementById('hgVoiceSendWrap');
    const lockPill = document.getElementById('voiceLockPill');
    const auraOuter = document.getElementById('voiceAuraOuter');
    const auraBlob = document.getElementById('voiceAuraBlob');
    const auraRipple = document.getElementById('voiceAuraRipple');
    const iconEl = document.getElementById('btnMainSendIcon');
    const timerEl = document.getElementById('voiceRecTimer');

    if (wrap) wrap.classList.toggle('is-recording', active);
    if (lockPill) lockPill.classList.toggle('hidden', !active);
    if (auraOuter) auraOuter.classList.toggle('hidden', !active);
    if (auraBlob) auraBlob.classList.toggle('hidden', !active);
    if (auraRipple) auraRipple.classList.toggle('hidden', !active);

    if (iconEl) {
      iconEl.innerHTML = active ? MIC_SVG : SEND_SVG;
    }

    if (active) {
      recStartedMs = Date.now();
      if (timerEl) timerEl.textContent = '00:00,0';
      if (tenthsTimer) clearInterval(tenthsTimer);
      tenthsTimer = setInterval(() => {
        const recBar = document.getElementById('voiceRecordingBar');
        if (!recBar || recBar.classList.contains('hidden')) {
          setRecordingVisualState(false);
          return;
        }
        const tEl = document.getElementById('voiceRecTimer');
        if (tEl) tEl.textContent = formatTenthsTimer(Date.now() - recStartedMs);

        // Mirror scale to outer organic blob
        if (auraBlob && auraOuter) {
          const curScale = parseFloat(auraBlob.style.getPropertyValue('--voice-scale') || '1') || 1;
          const outerScale = 1 + (curScale - 1) * 1.45;
          auraOuter.style.setProperty('--voice-outer-scale', outerScale.toFixed(3));
        }
      }, 90);
    } else {
      if (tenthsTimer) {
        clearInterval(tenthsTimer);
        tenthsTimer = null;
      }
      if (auraOuter) auraOuter.style.setProperty('--voice-outer-scale', '1');
    }
  }

  // Observe #voiceRecordingBar visibility changes so visual state is always 100% synchronized
  const observer = new MutationObserver(() => {
    const recBar = document.getElementById('voiceRecordingBar');
    if (!recBar) return;
    const isRec = !recBar.classList.contains('hidden');
    const wrap = document.getElementById('hgVoiceSendWrap');
    if (wrap && wrap.classList.contains('is-recording') !== isRec) {
      setRecordingVisualState(isRec);
    }
  });

  function initObserver() {
    const recBar = document.getElementById('voiceRecordingBar');
    if (recBar) {
      observer.observe(recBar, { attributes: true, attributeFilter: ['class'] });
    }
  }

  // Hover feedback on cancel button highlights the hint text in red
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest && e.target.closest('.hg-rec-cancel')) {
      document.getElementById('voiceRecHint')?.classList.add('is-danger');
    }
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest && e.target.closest('.hg-rec-cancel')) {
      document.getElementById('voiceRecHint')?.classList.remove('is-danger');
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initObserver);
  } else {
    initObserver();
  }
})();

;} catch (e) { console.error("47-hg-desktop-voice-anim-controller.js", e); }
/* === 48-hg-next-polish2026-js.js === */
try {

(()=>{
  const $=(s,r=document)=>r.querySelector(s);
  const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
  const hideAdminEntries=()=>{};
  const groupSettings=()=>{
    const nav=$('#settingsTabs'); if(!nav)return;
    const buttons=$$('button',nav).filter(b=>/setSettingsTab\(/.test(b.getAttribute('onclick')||''));
    if(!buttons.length||nav.dataset.hgGrouped==='1')return;
    const groups=[
      ['АККАУНТ',['profile']],
      ['ИНТЕРФЕЙС',['appearance','chats']],
      ['УВЕДОМЛЕНИЯ И БЕЗОПАСНОСТЬ',['notifications','privacy']],
      ['ХРАНИЛИЩЕ',['data']]
    ];
    const byId=new Map(buttons.map(b=>{const m=(b.getAttribute('onclick')||'').match(/setSettingsTab\('([^']+)'\)/);return [m&&m[1],b]}));
    nav.dataset.hgGrouped='1';
    nav.replaceChildren();
    groups.forEach(([title,ids])=>{
      const members=ids.map(id=>byId.get(id)).filter(Boolean); if(!members.length)return;
      const section=document.createElement('section');section.className='hg-settings-group';
      const heading=document.createElement('div');heading.className='hg-settings-group-title';heading.textContent=title;section.appendChild(heading);
      members.forEach(b=>section.appendChild(b));nav.appendChild(section);
    });
    buttons.filter(b=>!b.parentElement||!b.parentElement.classList.contains('hg-settings-group')).forEach(b=>nav.appendChild(b));
  };
  const observeSettings=()=>{
    const nav=$('#settingsTabs');if(!nav||nav.__hgGroupObserver)return;
    const mo=new MutationObserver(()=>{if(!nav.querySelector('.hg-settings-group')){nav.dataset.hgGrouped='';groupSettings()}});
    mo.observe(nav,{childList:true});nav.__hgGroupObserver=mo;
  };
  const ensureFeedForPostLink=()=>{
    let id='';try{id=new URLSearchParams(location.search).get('post')||''}catch(e){}
    if(!id)return;
    if(typeof window.openFeedView==='function')window.openFeedView();
  };
  const patchCloseProfile=()=>{
    if(typeof window.closeInfoPanel!=='function'||window.closeInfoPanel.__hgReturnPatched)return;
    const original=window.closeInfoPanel;
    const wrapped=function(){
      const wasProfile=!!location.pathname.match(/^\/@[^/]+\/?$/);
      const result=original.apply(this,arguments);
      // Remove the profile URL without changing the currently visible screen (chat, feed, or comments).
      if(wasProfile){try{history.replaceState({},'', '/')}catch(e){}}
      return result;
    };
    wrapped.__hgReturnPatched=true;window.closeInfoPanel=wrapped;
  };
  const init=()=>{
    hideAdminEntries();groupSettings();observeSettings();patchCloseProfile();
    ensureFeedForPostLink();
    const settingsModal=$('#settingsModal');
    if(settingsModal&&!settingsModal.__hgObserve){
      const mo=new MutationObserver(()=>{groupSettings();hideAdminEntries()});
      mo.observe(settingsModal,{subtree:true,childList:true});settingsModal.__hgObserve=mo;
    }
    const bodyMo=new MutationObserver(()=>{hideAdminEntries();patchCloseProfile()});
    bodyMo.observe(document.body,{subtree:true,childList:true});
    setTimeout(()=>{groupSettings();hideAdminEntries();patchCloseProfile();ensureFeedForPostLink()},250);
    setTimeout(()=>{groupSettings();hideAdminEntries();patchCloseProfile();ensureFeedForPostLink()},1000);
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  // Re-open the feed when a deep-linked post becomes available after initial sync.
  window.addEventListener('popstate',()=>setTimeout(ensureFeedForPostLink,0));
})();

;} catch (e) { console.error("48-hg-next-polish2026-js.js", e); }
/* === 49-hg-inapp-legal-modal.js === */
try {

(function(){
  const sources={privacy:{title:'Политика конфиденциальности HYPERMES',url:'https://telegra.ph/Politika-Konficialnosti-Hypermes-12-10'},authors:{title:'Информация об авторах HYPERMES',url:'https://telegra.ph/Informaciya-o-vladelce-messendzhera-Hypermes-12-10'}};
  window.openLegalInfo=function(kind){
    const item=sources[kind];if(!item)return;
    document.getElementById('hgLegalInfoModal')?.remove();
    const root=document.createElement('div');root.id='hgLegalInfoModal';
    root.innerHTML=`<div class="hg-legal-backdrop" onclick="if(event.target===this)closeLegalInfo()"><section class="hg-legal-panel" role="dialog" aria-modal="true" aria-label="${item.title}"><header><div><strong>${item.title}</strong><span>Информация HYPERMES</span></div><button type="button" onclick="closeLegalInfo()" aria-label="Закрыть">×</button></header><iframe src="${item.url}" title="${item.title}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe><div class="hg-legal-fallback">Если документ не отображается, <a href="${item.url}" target="_blank" rel="noopener noreferrer">откройте его в новой вкладке</a>.</div></section></div>`;
    document.body.appendChild(root);document.body.classList.add('hg-legal-open');
    root.querySelector('iframe').addEventListener('error',()=>root.classList.add('hg-legal-error'));
  };
  window.closeLegalInfo=function(){document.getElementById('hgLegalInfoModal')?.remove();document.body.classList.remove('hg-legal-open')};
  document.addEventListener('keydown',e=>{if(e.key==='Escape')window.closeLegalInfo?.()});
})();

;} catch (e) { console.error("49-hg-inapp-legal-modal.js", e); }
