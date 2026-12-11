/* Prompt Seen — front-end behavior (vanilla JS, no dependencies) */
(function () {
  'use strict';

  /* keep URLs clean: never show /index.html in the address bar */
  if (/\/index\.html$/.test(location.pathname)) {
    history.replaceState(null, '', location.pathname.replace(/index\.html$/, '') + location.search + location.hash);
  }

  var toast = document.getElementById('toast');
  var toastTimer = null;

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 1800);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    return Promise.resolve();
  }

  /* Copy buttons */
  document.querySelectorAll('.btn-copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = document.getElementById(btn.getAttribute('data-copy-target'));
      if (!target) return;
      copyText(target.textContent).then(function () {
        var label = btn.innerHTML;
        btn.classList.add('copied');
        btn.textContent = 'Copied';
        showToast('Prompt copied. Paste it in ChatGPT or Gemini');
        setTimeout(function () { btn.classList.remove('copied'); btn.innerHTML = label; }, 1800);
      });
    });
  });

  /* Search: filters post cards and category tiles */
  var input = document.getElementById('q');
  var inputSide = document.getElementById('qs');
  var items = document.querySelectorAll('.post-card, .cat-tiles .hero-card');

  function runSearch(term) {
    term = (term || '').trim().toLowerCase();
    var visible = 0;
    items.forEach(function (el) {
      var match = !term || el.textContent.toLowerCase().indexOf(term) !== -1;
      el.style.display = match ? '' : 'none';
      if (match) visible++;
    });
    if (term && !visible) showToast('No prompt for "' + term + '" yet');
  }

  function bindSearch(el) {
    if (!el) return;
    el.addEventListener('input', function () {
      if (input) input.value = el.value;
      if (inputSide) inputSide.value = el.value;
      runSearch(el.value);
    });
  }
  bindSearch(input);
  bindSearch(inputSide);

  /* footer search form sends people back here with ?q= */
  try {
    var q0 = new URLSearchParams(location.search).get('q');
    if (q0) {
      if (input) input.value = q0;
      if (inputSide) inputSide.value = q0;
      runSearch(q0);
      var latest = document.getElementById('latest');
      if (latest) latest.scrollIntoView({ block: 'start' });
    }
  } catch (e) {}

  var searchBtn = document.getElementById('searchBtn');
  if (searchBtn && input) {
    searchBtn.addEventListener('click', function () {
      runSearch(input.value);
      var target = document.getElementById('latest') || document.querySelector('.section');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* Mobile menu */
  var toggle = document.getElementById('menu-toggle');
  var nav = document.getElementById('main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { nav.classList.remove('open'); });
    });
  }
})();

/* Cookie notice: only remembers that you closed it. */
(function () {
  var bar = document.getElementById('cookie-note');
  if (!bar) return;
  var KEY = 'ps-cookie-ok';
  try {
    if (localStorage.getItem(KEY)) { bar.remove(); return; }
  } catch (e) {}
  var btn = bar.querySelector('button');
  if (btn) {
    btn.addEventListener('click', function () {
      try { localStorage.setItem(KEY, '1'); } catch (e) {}
      bar.remove();
    });
  }
})();

/* language switcher (added on every page, English pages included) */
(function () {
  var nav = document.querySelector('.main-navigation');
  if (!nav || nav.querySelector('.lang-switch')) return;
  var path = location.pathname.replace(/index\.html$/, '');
  var base = path.replace(/^\/(hi|ur)(\/|$)/, '/');
  if (base === '') base = '/';
  if (base.charAt(0) !== '/') base = '/' + base;
  if (base.slice(-1) !== '/') base += '/';
  var langs = [['en', base, 'EN'], ['hi', '/hi' + base, 'हिंदी'], ['ur', '/ur' + base, 'اردو']];
  var cur = /^\/hi\//.test(path) ? 'hi' : (/^\/ur\//.test(path) ? 'ur' : 'en');
  var box = document.createElement('div');
  box.className = 'lang-switch';
  langs.forEach(function (l) {
    var a = document.createElement('a');
    a.href = l[1]; a.hreflang = l[0]; a.lang = l[0]; a.textContent = l[2];
    if (l[0] === cur) a.className = 'is-active';
    box.appendChild(a);
  });
  var cta = nav.querySelector('.nav-cta');
  if (cta) nav.insertBefore(box, cta); else nav.appendChild(box);
})();
