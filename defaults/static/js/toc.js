// Build a per-page table of contents from the heading ids produced by Goldmark.
(function () {
  "use strict";

  var rootId = "grip-toc";
  var panelId = "grip-toc-panel";
  var storageKey = "go-grip-toc-collapsed";

  function init() {
    var content = document.querySelector(".container");
    if (!content) return;

    var headings = Array.prototype.slice.call(
      content.querySelectorAll("h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]")
    );
    if (headings.length === 0 || document.getElementById(rootId)) return;

    var root = document.createElement("div");
    root.id = rootId;

    var button = document.createElement("button");
    button.type = "button";
    button.className = "grip-toc-toggle";
    button.setAttribute("aria-controls", panelId);

    var panel = document.createElement("aside");
    panel.id = panelId;
    panel.setAttribute("aria-label", "Table of contents");

    var title = document.createElement("div");
    title.className = "grip-toc-title";
    title.textContent = "Contents";

    var nav = document.createElement("nav");
    nav.setAttribute("aria-label", "Document sections");
    var list = document.createElement("ul");
    list.className = "grip-toc-list";
    nav.appendChild(list);
    panel.appendChild(title);
    panel.appendChild(nav);
    root.appendChild(button);
    root.appendChild(panel);
    document.body.appendChild(root);

    var links = headings.map(function (heading) {
      var item = document.createElement("li");
      item.className = "grip-toc-level-" + heading.tagName.slice(1);
      var link = document.createElement("a");
      link.className = "grip-toc-link";
      link.href = "#" + encodeURIComponent(heading.id);
      link.textContent = heading.textContent.trim();
      link.title = link.textContent;
      item.appendChild(link);
      list.appendChild(item);
      return link;
    });

    var collapsed = false;
    try {
      collapsed = sessionStorage.getItem(storageKey) === "true";
    } catch (_) {
      // The page remains usable when storage is unavailable.
    }

    function updateVisibility() {
      document.body.classList.toggle("grip-toc-collapsed", collapsed);
      button.setAttribute("aria-expanded", String(!collapsed));
      button.textContent = collapsed ? "Show contents" : "Hide contents";
    }

    button.addEventListener("click", function () {
      collapsed = !collapsed;
      try {
        sessionStorage.setItem(storageKey, String(collapsed));
      } catch (_) {}
      updateVisibility();
    });

    // WebKit can pass wheel motion to the page when a panel has no scroll range.
    panel.addEventListener("wheel", function (event) {
      if (event.deltaY && panel.scrollHeight <= panel.clientHeight) {
        event.preventDefault();
      }
    }, { passive: false });

    function keepVisible(link) {
      var top = link.offsetTop;
      var bottom = top + link.offsetHeight;
      var padding = 24;
      if (top < panel.scrollTop + padding) {
        panel.scrollTop = Math.max(0, top - padding);
      } else if (bottom > panel.scrollTop + panel.clientHeight - padding) {
        panel.scrollTop = bottom - panel.clientHeight + padding;
      }
    }

    var scheduled = false;
    function updateActive() {
      scheduled = false;
      var marker = 12;
      var active = 0;
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        active = headings.length - 1;
      } else {
        for (var i = 0; i < headings.length; i += 1) {
          if (headings[i].getBoundingClientRect().top <= marker) active = i;
          else break;
        }
      }
      links.forEach(function (link, index) {
        var selected = index === active;
        link.classList.toggle("is-active-link", selected);
        if (selected) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
      keepVisible(links[active]);
    }

    function scheduleUpdate() {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(updateActive);
    }

    document.body.classList.add("grip-toc-enabled");
    updateVisibility();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("hashchange", scheduleUpdate);
    scheduleUpdate();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
