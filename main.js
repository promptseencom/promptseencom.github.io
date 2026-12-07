/* Prompt Seen — front-end behaviour (vanilla JS, no dependencies) */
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
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    return Promise.resolve();
  }

  /* Copy buttons on every prompt card */
  document.querySelectorAll('.btn-copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = document.getElementById(btn.getAttribute('data-copy-target'));
      if (!target) return;
      copyText(target.textContent).then(function () {
        var label = btn.innerHTML;
        btn.classList.add('copied');
        btn.textContent = 'Copied';
        showToast('Prompt copied — paste it in Gemini or ChatGPT');
        setTimeout(function () {
          btn.classList.remove('copied');
          btn.innerHTML = label;
        }, 1800);
      });
    });
  });

  /* Search: filters cards, hides empty sections */
  var input = document.getElementById('q');
  var inputSide = document.getElementById('qs');

  function runSearch(term) {
    term = (term || '').trim().toLowerCase();
    document.querySelectorAll('.section').forEach(function (section) {
      var cards = section.querySelectorAll('.card');
      if (!cards.length) return;
      var visible = 0;
      cards.forEach(function (card) {
        var hay = (card.getAttribute('data-search') || '') + ' ' + card.textContent.toLowerCase();
        var match = !term || hay.indexOf(term) !== -1;
        card.style.display = match ? '' : 'none';
        if (match) visible++;
      });
      var empty = section.querySelector('.empty-state');
      if (empty) empty.hidden = visible !== 0;
    });
  }

  function bindSearch(el) {
    if (!el) return;
    el.addEventListener('input', function () {
      var val = el.value;
      if (input) input.value = val;
      if (inputSide) inputSide.value = val;
      runSearch(val);
    });
  }
  bindSearch(input);
  bindSearch(inputSide);

  var searchBtn = document.getElementById('searchBtn');
  if (searchBtn && input) {
    searchBtn.addEventListener('click', function () {
      runSearch(input.value);
      var target = document.getElementById('prompts') || document.querySelector('.section');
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

  /* Prompt builder */
  var fields = ['b-subject', 'b-style', 'b-setting', 'b-light', 'b-lens', 'b-crop'];
  var out = document.getElementById('b-output');

  function buildPrompt() {
    if (!out) return '';
    var v = {};
    fields.forEach(function (id) {
      var el = document.getElementById(id);
      v[id] = el ? el.value : '';
    });
    var text = 'Edit the uploaded photo of the ' + v['b-subject'] + '. Keep the face, facial structure, skin tone, hair and body proportions exactly the same — change only outfit, lighting and background. ' +
      'Style: ' + v['b-style'] + ', set in ' + v['b-setting'] + '. ' +
      'Light: ' + v['b-light'] + ', with soft falloff and consistent colour temperature. ' +
      'Camera: ' + v['b-lens'] + ', shallow depth of field, eye-level framing. ' +
      'Finish: natural skin texture with visible pores, subtle film grain, no plastic smoothing, no beauty filter, photorealistic, ultra-detailed, ' + v['b-crop'] + '.';
    out.textContent = text;
    return text;
  }

  fields.forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('change', buildPrompt);
  });
  buildPrompt();

  var copyBuilt = document.getElementById('copyBuilt');
  if (copyBuilt) {
    copyBuilt.addEventListener('click', function () {
      copyText(buildPrompt()).then(function () {
        showToast('Your custom prompt is copied');
      });
    });
  }
})();
