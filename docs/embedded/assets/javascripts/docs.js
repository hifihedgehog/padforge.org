/* What the documentation pages do beyond the theme: a picture opens in full,
   a wide table says that it scrolls, Ctrl+K searches. Every page reads the
   same with scripts off. */
(function () {
  "use strict";

  /* Pictures: the link to the original opens it over the page. */
  var dialog;
  function openPicture(link) {
    var small = link.querySelector("img");
    var note = link.parentNode.querySelector("figcaption");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "pf-viewer";
      dialog.innerHTML =
        '<form method="dialog"><button class="pf-viewer__close" aria-label="Close"></button></form>' +
        '<div class="pf-viewer__stage"><img alt=""></div><p class="pf-viewer__note"></p>';
      document.body.appendChild(dialog);
      dialog.addEventListener("click", function (event) {
        if (event.target.closest("button")) return;
        var image = dialog.querySelector("img");
        /* A click on the picture shows it at its own size, one beside it closes. */
        if (event.target === image) dialog.classList.toggle("pf-viewer--full");
        else dialog.close();
      });
      dialog.addEventListener("close", function () {
        dialog.classList.remove("pf-viewer--full");
        dialog.querySelector("img").removeAttribute("src");
      });
    }
    var image = dialog.querySelector("img");
    var text = note ? note.textContent : small.alt;
    ["width", "height"].forEach(function (name) { image.setAttribute(name, small.getAttribute(name)); });
    image.style.setProperty("--shot", small.getAttribute("width"));
    image.alt = text;
    /* The size already on the page stands in until the original is here. */
    image.style.backgroundImage = small.currentSrc ? 'url("' + small.currentSrc + '")' : "";
    image.src = link.href;
    dialog.querySelector("p").textContent = text;
    dialog.showModal();
  }
  document.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest("a.pf-zoom");
    if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (typeof HTMLDialogElement !== "function") return;
    event.preventDefault();
    openPicture(link);
  });

  /* Tables, drawings and code: a frame that has more to show can be reached
     with the keyboard, and its edge says so. */
  var frames = document.querySelectorAll(".pf-table-frame, .pf-diagram__room, .md-typeset pre > code");
  function measure(frame) {
    var room = frame.scrollWidth - frame.clientWidth;
    frame.classList.toggle("pf-more", room > 1 && frame.scrollLeft < room - 1);
    if (room > 1) frame.tabIndex = 0;
    else frame.removeAttribute("tabindex");
    if (frame.matches("code")) return;
    if (room > 1) { frame.setAttribute("role", "region"); frame.setAttribute("aria-label", "Scrolls sideways"); }
    else { frame.removeAttribute("role"); frame.removeAttribute("aria-label"); }
  }
  frames.forEach(function (frame) {
    measure(frame);
    frame.addEventListener("scroll", function () { measure(frame); }, { passive: true });
  });
  if (frames.length && window.ResizeObserver) {
    var watcher = new ResizeObserver(function (entries) {
      entries.forEach(function (entry) { measure(entry.target); });
    });
    frames.forEach(function (frame) { watcher.observe(frame); });
  }

  /* On a phone the rows of a table stand one below the other. It says that it
     is a table all the same. */
  if (window.matchMedia && matchMedia("(max-width: 44.984375em)").matches) {
    [["table", ""], ["rowgroup", " > *"], ["row", " tr"], ["columnheader", " th"], ["cell", " td"]].forEach(function (kind) {
      document.querySelectorAll(".pf-table--rows" + kind[1]).forEach(function (part) { part.setAttribute("role", kind[0]); });
    });
  }

  /* Maps: the part under the pointer lights those it works with. */
  document.querySelectorAll(".pf-map").forEach(function (map) {
    var shown = null;
    function show(part) {
      if (part === shown) return;
      shown = part;
      map.querySelectorAll(".pf-map__near").forEach(function (one) { one.classList.remove("pf-map__near"); });
      if (!part) return;
      part.querySelectorAll("a").forEach(function (link) {
        document.getElementById(link.hash.slice(1)).classList.add("pf-map__near");
      });
      map.querySelectorAll('a[href="#' + part.id + '"]').forEach(function (link) {
        link.closest("li").classList.add("pf-map__near");
      });
    }
    ["pointerover", "focusin"].forEach(function (name) {
      map.addEventListener(name, function (event) { show(event.target.closest("li")); });
    });
    map.addEventListener("pointerleave", function () { show(null); });
  });

  /* Search: the pages are read once the box has the focus (search.js). A blank
     and its removal, as two questions, start it. */
  var query = document.querySelector("[data-md-component=search-query]");
  var results = document.querySelector("[data-md-component=search-result]");
  if (query && results) {
    query.addEventListener("focus", function () {
      var words = query.value;
      results.querySelector(".md-search-result__meta").textContent = "Loading the pages";
      [words + " ", words].forEach(function (text) {
        query.value = text;
        query.dispatchEvent(new Event("keyup"));
      });
    }, { once: true });
  }

  /* Under the pages found, the same words lead to the other product's
     documentation. */
  var other = document.querySelector("a.pf-switch__part");
  if (query && results && other) {
    var way = document.createElement("a");
    var offer = function () {
      var words = query.value.trim();
      way.hidden = !words;
      way.href = other.href.split("#")[0] + "?q=" + encodeURIComponent(words);
      way.textContent = "Search the " + other.lastChild.textContent + " docs for \u201c" + words + "\u201d";
    };
    way.className = "pf-search-other";
    results.appendChild(way);
    ["input", "focus"].forEach(function (name) { query.addEventListener(name, offer); });
    query.form.addEventListener("reset", function () { way.hidden = true; });
    offer();
  }

  /* The light and dark button is two radio buttons: the one of the page's
     scheme is the chosen one, and the space bar changes it as Enter does. */
  var schemes = [].slice.call(document.querySelectorAll("[data-md-component=palette] .md-option"));
  schemes.forEach(function (one, at) {
    one.checked = one.getAttribute("data-md-color-scheme") === document.body.getAttribute("data-md-color-scheme");
    one.addEventListener("keydown", function (event) {
      if (event.key !== " ") return;
      var next = schemes[(at + 1) % schemes.length];
      event.preventDefault();
      next.click();
      next.focus();
    });
  });

  /* The drawer of a narrow window, from the keyboard. Its buttons and those of
     its levels are labels, which a Tab passes over. While it is open the Tab
     stays in it, on what its open level shows. */
  var drawer = document.getElementById("__drawer");
  var side = document.querySelector(".md-sidebar--primary");
  var menu = document.querySelector(".pf-menu");
  function button(label, open) {
    label.tabIndex = 0;
    label.setAttribute("role", "button");
    if (open !== undefined) label.setAttribute("aria-expanded", open);
  }
  function level() {
    var open = side.querySelectorAll(".md-nav__toggle:checked ~ .md-nav:not(.md-nav--secondary)");
    return open.length ? open[open.length - 1] : side.querySelector(".md-nav");
  }
  function stops() {
    var here = level();
    return [].slice.call(side.querySelectorAll("a[href], label[tabindex]")).filter(function (one) {
      return (one.closest(".md-nav") === here || one.closest(".pf-drawer-head, .pf-drawer-foot")) && one.getClientRects().length;
    });
  }
  /* The drawer slides, and a browser that scrolls to the focus would push it. */
  function go(to) {
    var list = to && to.closest(".md-nav__list");
    if (!to) return;
    to.focus({ preventScroll: true });
    if (!list) return;
    var part = to.getBoundingClientRect(), room = list.getBoundingClientRect();
    if (part.top < room.top || part.bottom > room.bottom) list.scrollTop += part.top - room.top - (room.height - part.height) / 2;
  }
  function openLevel(toggle) {
    side.querySelectorAll('label[for="' + toggle.id + '"]').forEach(function (label) { button(label, toggle.checked); });
  }
  if (drawer && side && menu) {
    menu.setAttribute("aria-label", menu.title);
    button(menu, false);
    drawer.addEventListener("change", function () {
      menu.setAttribute("aria-expanded", drawer.checked);
      if (!drawer.checked) { if (side.contains(document.activeElement)) menu.focus(); return; }
      var shut = side.querySelector(".pf-drawer-head__close");
      shut.setAttribute("aria-label", shut.title);
      button(shut);
      side.querySelectorAll(".md-nav__toggle:not(#__toc)").forEach(openLevel);
      go(level().querySelector(":scope > .md-nav__list > li > [aria-current=page]") || shut);
    });
    side.addEventListener("change", function (event) {
      var toggle = event.target;
      if (!drawer.checked || !toggle.matches(".md-nav__toggle")) return;
      openLevel(toggle);
      go(side.querySelector((toggle.checked ? "label.md-nav__title" : "label.md-nav__link") + '[for="' + toggle.id + '"]'));
    });
    document.addEventListener("keydown", function (event) {
      if (!drawer.checked || !menu.getClientRects().length) return;
      if (event.key === "Escape") { drawer.click(); return; }
      if (event.key !== "Tab") return;
      var all = stops(), at = all.indexOf(document.activeElement), last = all.length - 1;
      event.preventDefault();
      go(all[event.shiftKey ? (at > 0 ? at - 1 : last) : (at < last ? at + 1 : 0)]);
    });
  }
  /* The space bar presses such a button, as Enter does. */
  document.addEventListener("keydown", function (event) {
    if (event.key !== " " || !event.target.matches("label[tabindex]")) return;
    event.preventDefault();
    event.target.click();
  });

  /* Search: Ctrl+K and Command+K, beside the theme's own slash. */
  document.addEventListener("keydown", function (event) {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k") {
      if (!query) return;
      event.preventDefault();
      query.focus();
    }
  });
})();
