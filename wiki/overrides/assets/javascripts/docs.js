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

  /* Tables: a frame that has more to show can be reached with the keyboard,
     and its edge says so. */
  var frames = document.querySelectorAll(".pf-table-frame");
  function measure(frame) {
    var room = frame.scrollWidth - frame.clientWidth;
    frame.classList.toggle("pf-table-frame--more", room > 1 && frame.scrollLeft < room - 1);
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

  /* Search: Ctrl+K and Command+K, beside the theme's own slash. */
  document.addEventListener("keydown", function (event) {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k") {
      var field = document.querySelector("[data-md-component=search-query]");
      if (!field) return;
      event.preventDefault();
      field.focus();
    }
  });
})();
