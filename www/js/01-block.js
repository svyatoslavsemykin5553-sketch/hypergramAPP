

    /* HG-PERF: общий троттлинг MutationObserver (первый вызов сразу, шквал мутаций — пачкой раз в ~64 мс) + «лёгкий» режим для слабых телефонов */
    (function () {
      try {
        if (window.__hgMOThrottled || !window.MutationObserver) return;
        window.__hgMOThrottled = 1;
        var Native = window.MutationObserver, GAP = 64;
        var Wrapped = function (cb) {
          var last = 0, timer = 0, pending = [], self = null;
          var run = function () {
            timer = 0; last = performance.now();
            var recs = pending; pending = [];
            if (recs.length) { try { cb.call(self, recs, self); } catch (e) { try { console.error(e); } catch (_) {} } }
          };
          self = new Native(function (recs) {
            for (var i = 0; i < recs.length; i++) pending.push(recs[i]);
            if (timer) return;
            var d = performance.now() - last;
            if (d >= GAP) run(); else timer = setTimeout(run, GAP - d);
          });
          var origTake = self.takeRecords.bind(self);
          self.takeRecords = function () { var r = pending.concat(origTake()); pending = []; return r; };
          return self;
        };
        Wrapped.prototype = Native.prototype;
        window.MutationObserver = Wrapped;
      } catch (e) {}
      try {
        var weak = (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
        var saved = localStorage.getItem('hg_lite');
        if (saved === '1' || (saved !== '0' && weak)) document.documentElement.classList.add('hg-lite');
      } catch (e) {}
    })();
    (function () {
      try {
        var t = (JSON.parse(localStorage.getItem('hyperchat_settings_v1') || '{}')).theme || 'dark';
        document.documentElement.style.background = t === 'dark' ? '#121110' : '#f1f5f9';
      } catch (e) { document.documentElement.style.background = '#121110'; }
      setTimeout(function () { var b = document.getElementById('hgBoot'); if (b) b.remove(); }, 2500);
    })();
  