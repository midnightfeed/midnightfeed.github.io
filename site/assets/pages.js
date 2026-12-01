/* Shared behaviour for Archive pages (the home page carries its own script). */
(function () {
  "use strict";

  /* ---------------- Share on X ---------------- */
  var SITE = "https://midnightfeed.net";
  Array.prototype.forEach.call(document.querySelectorAll("[data-share-text]"), function (a) {
    a.setAttribute("href", "https://x.com/intent/post?text=" + encodeURIComponent(a.getAttribute("data-share-text")) +
      "&url=" + encodeURIComponent(a.getAttribute("data-share-url") || SITE) + "&via=midnightfeeders");
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener");
  });

  /* ---------------- next rebuild countdown (midnight Central) ---------------- */
  var BUILT_FOR = null;
  function chicagoDay(d) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(d);
  }
  var live = document.querySelector(".utility .live");
  function tick() {
    if (!live || !window.Intl) { return; }
    var parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    var h = 0, m = 0;
    parts.forEach(function (p) { if (p.type === "hour") { h = +p.value; } if (p.type === "minute") { m = +p.value; } });
    var left = 1440 - (h * 60 + m);
    var label = "Night Wire rebuilt 00:00 CT";
    if (BUILT_FOR && BUILT_FOR !== chicagoDay(new Date())) {
      var bd = new Date(BUILT_FOR + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
      label = "Night Wire last rebuilt " + bd;
    }
    live.innerHTML = '<span class="dot"></span> ' + label + ' &middot; next in ' + Math.floor(left / 60) + "h " + (left % 60) + "m";
  }
  tick();
  setInterval(tick, 30000);
  if (window.fetch) {
    fetch("/data/wire.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (d && d.built_for) { BUILT_FOR = d.built_for; tick(); }
    }).catch(function () {});
  }

  /* ---------------- Archive covers (verified only) ---------------- */
  if (window.fetch && document.querySelector(".cover[data-cover]")) {
    fetch("/assets/covers/manifest.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (m) {
      if (!m) { return; }
      Array.prototype.forEach.call(document.querySelectorAll(".cover[data-cover]"), function (plate) {
        var c = m[plate.getAttribute("data-cover")];
        if (!c || !c.verified || !c.file) { return; }
        var img = new Image();
        img.alt = "Cover of " + c.title + " (" + c.imprint + ")";
        img.loading = "lazy";
        img.onload = function () { plate.classList.add("has-img"); };
        img.onerror = function () { img.remove(); };
        img.src = "/assets/covers/" + c.file;
        plate.appendChild(img);
      });
    }).catch(function () { /* keep the plates */ });
  }
  /* ---------------- The Keeper's Desk: category chips, search, counts ---------------- */
  /* Filters are kept in the address (?cat=gear&q=hammer) so a filtered view can be linked. */
  var deskCtl = document.getElementById("deskcontrols");
  if (deskCtl) {
    var takes = Array.prototype.slice.call(document.querySelectorAll(".take[data-cat]"));
    var months = Array.prototype.slice.call(document.querySelectorAll("section[data-month]"));
    var chips = Array.prototype.slice.call(deskCtl.querySelectorAll("[data-desk-cat]"));
    var box = document.getElementById("desksearch");
    var countEl = document.getElementById("deskcount");
    var emptyEl = document.getElementById("deskempty");
    var cat = "all";
    var text = takes.map(function (t) { return (t.textContent || "").toLowerCase(); });
    var params = window.URLSearchParams ? new URLSearchParams(location.search) : null;
    if (params) {
      if (params.get("cat") && deskCtl.querySelector('[data-desk-cat="' + params.get("cat").replace(/[^a-z]/g, "") + '"]')) { cat = params.get("cat"); }
      if (params.get("q")) { box.value = params.get("q"); }
    }
    function apply(keepUrl) {
      var q = (box.value || "").trim().toLowerCase();
      var words = q ? q.split(/\s+/) : [];
      var shown = 0;
      takes.forEach(function (t, i) {
        var ok = (cat === "all" || t.getAttribute("data-cat") === cat) &&
          words.every(function (w) { return text[i].indexOf(w) > -1; });
        t.hidden = !ok;
        t.style.borderBottom = ""; t.style.paddingBottom = ""; t.style.marginBottom = "";
        if (ok) { shown++; }
      });
      months.forEach(function (m) {
        var vis = Array.prototype.filter.call(m.querySelectorAll(".take"), function (t) { return !t.hidden; });
        m.hidden = !vis.length;
        var head = m.previousElementSibling;
        if (head && head.classList.contains("dept")) { head.hidden = !vis.length; }
        var last = vis[vis.length - 1];
        if (last) { last.style.borderBottom = "0"; last.style.paddingBottom = "0"; last.style.marginBottom = "0"; }
      });
      chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c.getAttribute("data-desk-cat") === cat)); });
      var total = takes.length;
      countEl.innerHTML = (shown === total) ? total + " bites" : "Showing " + shown + " of " + total + " bites";
      emptyEl.hidden = shown > 0;
      if (!keepUrl && window.history && history.replaceState && params) {
        var p = new URLSearchParams();
        if (cat !== "all") { p.set("cat", cat); }
        if (q) { p.set("q", q); }
        var qs = p.toString();
        history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
      }
    }
    chips.forEach(function (c) {
      c.addEventListener("click", function () { cat = c.getAttribute("data-desk-cat"); apply(); });
    });
    box.addEventListener("input", function () { apply(); });
    apply(true);
    if (location.hash && document.getElementById(location.hash.slice(1))) {
      document.getElementById(location.hash.slice(1)).scrollIntoView();
    }
  }
})();
