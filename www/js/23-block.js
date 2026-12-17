
    (function () {
      var C = window.Capacitor;
      if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
      var P = C.Plugins || {};
      try { if (P.StatusBar) { var cs = getComputedStyle(document.documentElement); P.StatusBar.setBackgroundColor({ color: (cs.getPropertyValue('--md-s') || '#141218').trim() }); } } catch (e) {}
      try {
        if (P.App) P.App.addListener('backButton', function () {
          var hidden = function (id) { var el = document.getElementById(id); return !el || el.classList.contains('hidden'); };
          if (!hidden('callOverlay')) return;
          if (document.getElementById('hgPostCommentsModal')) return window.closePostComments();
          if (!hidden('chatContextMenu')) { document.getElementById('chatContextMenu').classList.add('hidden'); return; }
          if (!hidden('msgContextMenu')) { document.getElementById('msgContextMenu').classList.add('hidden'); return; }
          if (!hidden('attachPlusPopover')) { document.getElementById('attachPlusPopover').classList.add('hidden'); return; }
          if (!hidden('pollModal') && window.closePollModal) return window.closePollModal();
          if (!hidden('forwardModal') && window.closeForwardModal) return window.closeForwardModal();
          if (!hidden('confirmChatModal') && window.closeConfirmChatModal) return window.closeConfirmChatModal();
          if (!hidden('createChatModal') && window.closeCreateChatModal) return window.closeCreateChatModal();
          if (!hidden('mediaLightbox') && window.closeMediaLightbox) return window.closeMediaLightbox();
          if (!hidden('rightInfoPanel') && window.closeInfoPanel) return window.closeInfoPanel();
          if (!hidden('settingsModal') && window.closeSettingsModal) return window.closeSettingsModal();
          if (!hidden('adminModal') && window.closeAdminModal) return window.closeAdminModal();
          if (!hidden('drawerOverlay') && window.closeDrawer) return window.closeDrawer();
          var side = document.getElementById('leftSidebar');
          var chatOpen = !hidden('chatArea') && side && side.classList.contains('hidden');
          if (chatOpen && window.mobileBackToList) return window.mobileBackToList();
          P.App.minimizeApp();
        });
      } catch (e) {}
      try {
        var PN = P.PushNotifications;
        if (PN) {
          PN.requestPermissions().then(function (perm) {
            if (perm && perm.receive === 'granted') {
              return PN.register();
            }
          }).catch(function (err) { console.warn('Push perm error:', err); });

          PN.addListener('registration', function (tokenObj) {
            if (tokenObj && tokenObj.value && window.saveAndroidFcmToken) {
              window.saveAndroidFcmToken(tokenObj.value);
            }
          });

          PN.addListener('registrationError', function (err) {
            console.warn('Push reg error:', err);
          });

          PN.addListener('pushNotificationReceived', function (notif) {
            var data = notif && notif.data ? notif.data : {};
            var incomingChatId = data.chatId || data.chat_id || '';
            if (incomingChatId && window.activeChatId === incomingChatId && !document.hidden) {
              return;
            }
            if (window.showToast && notif && (notif.title || notif.body)) {
              window.showToast((notif.title ? notif.title + ': ' : '') + (notif.body || ''), 'info');
            }
          });

          PN.addListener('pushNotificationActionPerformed', function (action) {
            var data = action && action.notification && action.notification.data ? action.notification.data : {};
            if (window.handlePushNotificationOpen) {
              window.handlePushNotificationOpen(data);
            }
          });
        }
      } catch (e) { console.warn('Push init error:', e); }
    })();
  