// Prompt Seen — copy buttons + client-side search
(function () {
  "use strict";

  function flash(btn, text) {
    var old = btn.textContent;
    btn.textContent = text || "Copied";
    btn.classList.add("done");
    setTimeout(function () {
      btn.textContent = old;
      btn.classList.remove("done");
    }, 1600);
  }

  window.copyPrompt = function (btn) {
    var pre = document.getElementById("prompt");
    if (!pre) return;
    var text = pre.textContent.trim();
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { flash(btn); }, function () { fallback(text, btn); });
    } else {
      fallback(text, btn);
    }
  };

  window.copyText = function (btn, text) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { flash(btn, "Copied"); }, function () { fallback(text, btn); });
    } else {
      fallback(text, btn);
    }
  };

  function fallback(text, btn) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); flash(btn); } catch (e) { btn.textContent = "Press Ctrl+C"; }
    document.body.removeChild(ta);
  }

  // home search -> filters the visible card grid and links the best match
  var q = document.getElementById("q");
  var grid = document.getElementById("grid");
  var empty = document.getElementById("empty");
  if (q && window.PS_INDEX) {
    q.addEventListener("input", function () {
      var v = q.value.trim().toLowerCase();
      if (!grid) return;
      var cards = grid.querySelectorAll(".card");
      var shown = 0;
      cards.forEach(function (c) {
        var hit = !v || c.textContent.toLowerCase().indexOf(v) > -1;
        c.style.display = hit ? "" : "none";
        if (hit) shown++;
      });
      if (empty) empty.style.display = shown ? "none" : "block";
    });
    q.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      var v = q.value.trim().toLowerCase();
      if (!v) return;
      var best = window.PS_INDEX.filter(function (x) { return x.k.indexOf(v) > -1; })[0];
      if (best) window.location.href = best.u;
    });
  }

  // all-prompts filter
  var f = document.getElementById("filter");
  if (f) {
    f.addEventListener("input", function () {
      var v = f.value.trim().toLowerCase();
      var items = document.querySelectorAll(".ps-item");
      var shown = 0;
      items.forEach(function (c) {
        var hit = !v || (c.getAttribute("data-k") + " " + c.textContent).toLowerCase().indexOf(v) > -1;
        c.style.display = hit ? "" : "none";
        if (hit) shown++;
      });
      var e2 = document.getElementById("empty");
      if (e2) e2.style.display = shown ? "none" : "block";
    });
  }

  var yr = document.getElementById("yr");
  if (yr) yr.textContent = new Date().getFullYear();
})();
