/** Accessible tabs (WAI-ARIA pattern with arrow-key navigation). */
export function initTabs() {
  document.querySelectorAll('[role="tablist"]').forEach((list) => {
    const tabs = [...list.querySelectorAll('[role="tab"]')];

    const select = (tab, focus = true) => {
      tabs.forEach((t) => {
        const selected = t === tab;
        t.setAttribute('aria-selected', String(selected));
        t.tabIndex = selected ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !selected;
      });
      // Optional illustrations bound to a tab via [data-tab-art="<tab id>"].
      document.querySelectorAll('[data-tab-art]').forEach((art) => {
        if (tabs.some((t) => t.id === art.dataset.tabArt)) {
          art.classList.toggle('is-active', art.dataset.tabArt === tab.id);
        }
      });
      if (focus) tab.focus();
    };

    list.addEventListener('click', (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (tab) select(tab, false);
    });

    list.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(document.activeElement);
      if (index < 0) return;
      const moves = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: tabs.length - 1 - index };
      if (!(event.key in moves)) return;
      event.preventDefault();
      select(tabs[(index + moves[event.key] + tabs.length) % tabs.length]);
    });
  });
}
