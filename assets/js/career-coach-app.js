/* Bespoke Vista Career Coach: web app support.
   Registers the service worker (offline start-up) and shows an "Install the app"
   button where the browser supports it, or Add to Home Screen steps on iPhone and iPad. */
(function () {
  'use strict';

  var box = document.querySelector('.cc-install');
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (standalone) document.documentElement.classList.add('cc-standalone');

  function track(name) {
    try { if (typeof window.gtag === 'function') window.gtag('event', name); } catch (e) { /* ignore */ }
  }

  // Offline support. Scoped to the Career Coach page only.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('career-coach-sw.js', { scope: 'career-coach' }).catch(function () { /* not fatal */ });
    });
  }

  if (!box || standalone) return;
  var btn = box.querySelector('.cc-install-btn');
  var ios = box.querySelector('.cc-install-ios');
  var deferred = null;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    box.hidden = false;
    btn.hidden = false;
  });

  btn.addEventListener('click', function () {
    if (!deferred) return;
    deferred.prompt();
    deferred.userChoice.then(function (choice) {
      track(choice && choice.outcome === 'accepted' ? 'career_coach_installed' : 'career_coach_install_dismissed');
      deferred = null;
      box.hidden = true;
    });
  });

  window.addEventListener('appinstalled', function () { box.hidden = true; });

  // iPhone and iPad have no install prompt: show the Add to Home Screen steps in Safari.
  var ua = navigator.userAgent;
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)) {
    box.hidden = false;
    ios.hidden = false;
  }
})();
