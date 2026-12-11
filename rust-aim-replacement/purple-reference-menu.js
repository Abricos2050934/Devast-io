// Reference-style vertical accordion. Retains the original folders/controllers.
(() => {
  let disposed = false, attempts = 0;
  function mount() {
    const host = globalThis.__devastMod, gui = host?.menu;
    if (!gui) return false;
    const root = gui.domElement, subscriptions = new AbortController();
    root.classList.add('dv-workbench');
    root.dataset.menuLayout = 'purple-accordion';
    const style = document.createElement('style');
    style.dataset.devastWorkbench = 'purple-accordion';
    style.textContent = __MENU_CSS__;
    document.head.appendChild(style);
    root.querySelector('.close-button')?.addEventListener('click', event => {
      event.preventDefault(); event.stopImmediatePropagation(); root.style.display = 'none';
    }, {capture: true, signal: subscriptions.signal});
    const folders = new Map();
    let active = null;
    function select(name) {
      if (!gui.__folders[name]) return;
      active = name; gui.__folders[name].open();
    }
    function sync() {
      for (const [name, folder] of Object.entries(gui.__folders)) {
        if (folders.has(name)) continue;
        folders.set(name, folder);
        folder.domElement.parentElement.dataset.dvPage = name;
        folder.close();
        folder.domElement.querySelector(':scope > ul > .title')?.addEventListener('click', () => {
          active = name;
        }, {signal: subscriptions.signal});
      }
      for (const name of folders.keys()) if (!gui.__folders[name]) folders.delete(name);
    }
    const automation = gui.__folders.Automation, state = globalThis.__devastFastLootState;
    if (automation && state) {
      const labels = {SAutoLootEnabled: 'Медленный подбор', FAutoLootEnabled: 'Быстрый подбор',
        LootDataEnabled: 'Фильтр предметов', AutoTakeEnabled: 'Автозабор',
        AntiKickEnabled: 'Антиотключение', OpenEverythingByClick: 'Открывать по клику'};
      for (const control of automation.__controllers) if (labels[control.property]) control.name(labels[control.property]);
      const control = automation.add(state, 'allItems').name('Быстрый лут: всё').onChange(value => {
        state.allItems = !!value;
        try { localStorage.setItem('DevastFastLoot:v2', JSON.stringify({allItems: state.allItems})); } catch {}
      });
      control.domElement.title = 'Все доступные предметы вокруг персонажа в серверном радиусе подбора.';
      const fast = automation.__controllers.find(c => c.property === 'FAutoLootEnabled');
      const row = control.domElement.closest('li.cr'), fastRow = fast?.domElement.closest('li.cr');
      if (row && fastRow) fastRow.after(row);
    }
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root.querySelector(':scope > ul') || root, {childList: true});
    const previousDispose = host.dispose.bind(host);
    host.dispose = () => {
      disposed = true; observer.disconnect(); subscriptions.abort(); style.remove();
      root.classList.remove('dv-workbench'); delete root.dataset.menuLayout;
      for (const folder of folders.values()) delete folder.domElement.parentElement.dataset.dvPage;
      if (globalThis.__devastMenuWorkbench?.root === root) delete globalThis.__devastMenuWorkbench;
      previousDispose();
    };
    globalThis.__devastMenuWorkbench = {root, select, get active() { return active; },
      tabs: () => [...folders.keys()]};
    return true;
  }
  function attempt() {
    if (disposed || mount() || ++attempts > 180) return;
    requestAnimationFrame(attempt);
  }
  attempt();
})();
