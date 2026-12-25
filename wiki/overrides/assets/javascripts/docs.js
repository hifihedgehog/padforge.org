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
    image.width = small.width;
    image.height = small.height;
    image.setAttribute("width", small.getAttribute("width"));
    image.setAttribute("height", small.getAttribute("height"));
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
  var frames = document.querySelectorAll(".pf-table-frame, .pf-diagram, .md-typeset pre > code");
  function measure(frame) {
    var room = frame.scrollWidth - frame.clientWidth;
    frame.classList.toggle("pf-more", room > 1 && frame.scrollLeft < room - 1);
    if (room > 1) frame.tabIndex = 0;
    else frame.removeAttribute("tabindex");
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

  /* Search: Ctrl+K and Command+K, beside the theme's own slash. */
  document.addEventListener("keydown", function (event) {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k") {
      if (!query) return;
      event.preventDefault();
      query.focus();
    }
  });
})();
