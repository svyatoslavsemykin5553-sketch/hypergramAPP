/* Keep the composer above the Android IME without forcing a full app re-render. */
(function(){
  if (window.__hgViewportInsetsInstalled) return;
  window.__hgViewportInsetsInstalled = true;
  const vv = window.visualViewport;
  let raf = 0;
  const update = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const keyboard = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
      document.documentElement.style.setProperty('--hg-ime-inset', `${Math.round(keyboard)}px`);
      document.documentElement.classList.toggle('hg-ime-open', keyboard > 100);
    });
  };
  vv?.addEventListener('resize', update, {passive:true});
  vv?.addEventListener('scroll', update, {passive:true});
  window.addEventListener('resize', update, {passive:true});
  window.addEventListener('orientationchange', update, {passive:true});
  update();
})();
