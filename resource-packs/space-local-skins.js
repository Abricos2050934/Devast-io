(() => {
  'use strict';

  const catalog = [
  {
    "name": "Devaster",
    "key": "",
    "fromCrate": false
  },
  {
    "name": "Rust",
    "key": "rust",
    "fromCrate": false
  },
  {
    "name": "Acid",
    "key": "acid",
    "fromCrate": false
  },
  {
    "name": "Frost",
    "key": "frost",
    "fromCrate": false
  },
  {
    "name": "Smoke",
    "key": "smoke",
    "fromCrate": false
  },
  {
    "name": "Brick",
    "key": "brick",
    "fromCrate": false
  },
  {
    "name": "Cobalt",
    "key": "cobalt",
    "fromCrate": false
  },
  {
    "name": "Dust Nomad",
    "key": "1",
    "fromCrate": true
  },
  {
    "name": "Blood Oath",
    "key": "2",
    "fromCrate": true
  },
  {
    "name": "Rust Bucket",
    "key": "3",
    "fromCrate": true
  },
  {
    "name": "Chort",
    "key": "4",
    "fromCrate": true
  },
  {
    "name": "Knife Grin",
    "key": "5",
    "fromCrate": true
  },
  {
    "name": "Sackhead",
    "key": "6",
    "fromCrate": true
  },
  {
    "name": "Toxic Diver",
    "key": "7",
    "fromCrate": true
  },
  {
    "name": "Skomorokh",
    "key": "8",
    "fromCrate": true
  },
  {
    "name": "Bludichka",
    "key": "9",
    "fromCrate": true
  },
  {
    "name": "Patchwork",
    "key": "10",
    "fromCrate": true
  },
  {
    "name": "Candlewick",
    "key": "11",
    "fromCrate": true
  },
  {
    "name": "Mummy",
    "key": "12",
    "fromCrate": true
  },
  {
    "name": "Smog Breather",
    "key": "13",
    "fromCrate": true
  },
  {
    "name": "Pixel Grin",
    "key": "14",
    "fromCrate": true
  },
  {
    "name": "Ash Patriarch",
    "key": "15",
    "fromCrate": true
  },
  {
    "name": "Gargoyle",
    "key": "16",
    "fromCrate": true
  },
  {
    "name": "Baba Yaga",
    "key": "17",
    "fromCrate": true
  },
  {
    "name": "Vodyanoy",
    "key": "18",
    "fromCrate": true
  },
  {
    "name": "Rusalka",
    "key": "19",
    "fromCrate": true
  },
  {
    "name": "Leshy",
    "key": "20",
    "fromCrate": true
  },
  {
    "name": "Bone Warlord",
    "key": "21",
    "fromCrate": true
  },
  {
    "name": "Fang Collector",
    "key": "22",
    "fromCrate": true
  },
  {
    "name": "Furnace",
    "key": "23",
    "fromCrate": true
  },
  {
    "name": "Galvanized",
    "key": "24",
    "fromCrate": true
  },
  {
    "name": "Koschei",
    "key": "25",
    "fromCrate": true
  },
  {
    "name": "Bullseye",
    "key": "26",
    "fromCrate": true
  },
  {
    "name": "Third Eye",
    "key": "27",
    "fromCrate": true
  },
  {
    "name": "Glow Bones",
    "key": "28",
    "fromCrate": true
  },
  {
    "name": "Grim Clown",
    "key": "29",
    "fromCrate": true
  },
  {
    "name": "Night Raider",
    "key": "30",
    "fromCrate": true
  },
  {
    "name": "Maslenitsa",
    "key": "31",
    "fromCrate": true
  },
  {
    "name": "Bedsheet Ghost",
    "key": "32",
    "fromCrate": true
  },
  {
    "name": "Rag Doll",
    "key": "33",
    "fromCrate": true
  },
  {
    "name": "Chernobog",
    "key": "34",
    "fromCrate": true
  },
  {
    "name": "Road Brute",
    "key": "35",
    "fromCrate": true
  },
  {
    "name": "Big Brain",
    "key": "brain-devaster",
    "fromCrate": true
  },
  {
    "name": "Magma",
    "key": "lava-devaster",
    "fromCrate": true
  },
  {
    "name": "Mechanic",
    "key": "mechanic-devaster",
    "fromCrate": true
  },
  {
    "name": "Mosaic",
    "key": "mosaics-devaster",
    "fromCrate": true
  },
  {
    "name": "Scrap Robot",
    "key": "robot-devaster",
    "fromCrate": true
  },
  {
    "name": "Savage",
    "key": "savage-devaster",
    "fromCrate": true
  },
  {
    "name": "Gearhead",
    "key": "steel-devaster",
    "fromCrate": true
  },
  {
    "name": "Uranium",
    "key": "uranus-devaster",
    "fromCrate": true
  },
  {
    "name": "Zombie",
    "key": "zombi-devaster",
    "fromCrate": true
  }
];
  const choiceKey = 'SpacePack:localDevasterSkin';
  const phases = ['day', 'night'];
  const parts = ['skin', 'left-arm', 'right-arm'];
  const assetRoot = 'https://devast.io/img/';
  const baseAssets = new Map();
  const catalogByKey = new Map(catalog.map(skin => [skin.key, skin]));
  for (const phase of phases) {
    for (const part of parts) {
      const slot = `${phase}-${part}0.png`;
      baseAssets.set(assetRoot + slot, slot);
    }
  }

  let selectedImages = null;
  let restoreDraw = null;
  // Keep only a small working set. Reopening the preview or applying a skin
  // that was just previewed must not create fresh image/decode jobs.
  const imageLoads = new Map();
  const imageCacheLimit = 36;

  function skinAsset(phase, part, key) {
    if (!key) return `${phase}-${part}0.png`;
    const prefix = part === 'skin' ? '' : part + '-';
    return `${phase}-skin-${prefix}${key}.png`;
  }

  function loadImage(name) {
    if (imageLoads.has(name)) {
      const cached = imageLoads.get(name);
      imageLoads.delete(name);
      imageLoads.set(name, cached);
      return cached;
    }
    const loading = new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = assetRoot + name;
    });
    imageLoads.set(name, loading);
    while (imageLoads.size > imageCacheLimit) imageLoads.delete(imageLoads.keys().next().value);
    // A temporary HTTP/image failure must remain retryable.
    loading.catch(() => { if (imageLoads.get(name) === loading) imageLoads.delete(name); });
    return loading;
  }

  function enableLocalDraw() {
    if (restoreDraw) return true;
    const context = document.getElementById('can')?.getContext('2d');
    if (!context) return false;

    const original = context.drawImage;
    const ownDraw = Object.getOwnPropertyDescriptor(context, 'drawImage');
    const sourceSlots = new WeakMap();
    function drawImage(image, x, y, width, height, dx, dy, dw, dh) {
      // Most calls draw terrain, buildings, projectiles or UI. Forward their
      // existing argument list without allocating a rest/spread array per draw.
      if (!selectedImages || !(image instanceof HTMLImageElement)) return original.apply(this, arguments);
      const source = image.currentSrc || image.src;
      let entry = sourceSlots.get(image);
      if (!entry || entry.source !== source) {
        entry = {source, slot: baseAssets.get(source.split(/[?#]/, 1)[0])};
        sourceSlots.set(image, entry);
      }
      const replacement = selectedImages.get(entry.slot);
      if (!replacement || !image.naturalWidth || !image.naturalHeight) return original.apply(this, arguments);
      if (arguments.length === 3) {
        width = image.naturalWidth; height = image.naturalHeight;
      } else if (arguments.length === 9) {
        const sx = x, sy = y, sw = width, sh = height;
        if (sx !== 0 || sy !== 0 || sw !== image.naturalWidth || sh !== image.naturalHeight) {
          const xRatio = replacement.naturalWidth / image.naturalWidth;
          const yRatio = replacement.naturalHeight / image.naturalHeight;
          return original.call(this, replacement, sx * xRatio, sy * yRatio, sw * xRatio, sh * yRatio, dx, dy, dw, dh);
        }
        x = dx; y = dy; width = dw; height = dh;
      } else if (arguments.length !== 5) {
        return original.apply(this, arguments);
      }
      // The game scales each sprite from its own dimensions. Keep the native
      // zoom and pivot when the local replacement has a different size.
      const displayWidth = replacement.naturalWidth * (width / image.naturalWidth);
      const displayHeight = replacement.naturalHeight * (height / image.naturalHeight);
      return original.call(this, replacement, x + (width - displayWidth) / 2, y + (height - displayHeight) / 2, displayWidth, displayHeight);
    }
    Object.defineProperty(drawImage, 'length', {value: 1, configurable: true});
    context.drawImage = drawImage;
    restoreDraw = () => {
      if (context.drawImage === drawImage) {
        if (ownDraw) Object.defineProperty(context, 'drawImage', ownDraw);
        else delete context.drawImage;
      }
      restoreDraw = null;
    };
    return true;
  }

  function mount() {
    const shop = document.getElementById('shopButton');
    if (!shop || document.getElementById('space-pack-skin-preview')) return;

    const row = document.createElement('div');
    row.className = 'space-pack-shop-actions';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.id = 'space-pack-match-skin';
    trigger.className = 'dv-btn dv-btn-small';
    trigger.textContent = 'Локальный скин';
    trigger.setAttribute('aria-haspopup', 'dialog');

    const panel = document.createElement('dialog');
    panel.id = 'space-pack-skin-preview';
    panel.setAttribute('aria-labelledby', 'space-pack-skin-title');
    panel.innerHTML = `
      <div class="space-pack-preview-head">
        <h2 id="space-pack-skin-title">Локальный скин</h2>
        <form method="dialog">
          <button class="space-pack-close" type="submit" aria-label="Закрыть">×</button>
        </form>
      </div>
      <label class="space-pack-preview-label" for="space-pack-skin-choice">Скин</label>
      <select id="space-pack-skin-choice" autofocus></select>
      <div class="space-pack-preview-stage">
        <canvas width="360" height="320" role="img" aria-label="Изображение скина"></canvas>
        <span class="space-pack-preview-status" role="status"></span>
      </div>
      <div class="space-pack-preview-actions">
        <button type="button" data-space-skin="apply">Применить у себя</button>
        <button type="button" data-space-skin="reset">Вернуть оригинал</button>
      </div>
      <p class="space-pack-local-selection" aria-live="polite"></p>
      <p>В игре выбери базовый Devaster. Подмена видна в твоём браузере у всех игроков с этим базовым скином.</p>
    `;

    const select = panel.querySelector('select');
    const canvas = panel.querySelector('canvas');
    const context = canvas.getContext('2d');
    const status = panel.querySelector('[role="status"]');
    const current = panel.querySelector('.space-pack-local-selection');
    const apply = panel.querySelector('[data-space-skin="apply"]');
    const reset = panel.querySelector('[data-space-skin="reset"]');

    for (const [fromCrate, label] of [[false, 'Базовые'], [true, 'Из ящиков']]) {
      const group = document.createElement('optgroup');
      group.label = label;
      for (const skin of catalog.filter(entry => entry.fromCrate === fromCrate)) {
        const option = document.createElement('option');
        option.value = skin.key;
        option.textContent = skin.name;
        group.append(option);
      }
      select.append(group);
    }

    let saved = null;
    try { saved = localStorage.getItem(choiceKey); } catch {}
    select.value = catalogByKey.has(saved) ? saved : catalog.find(skin => skin.fromCrate).key;
    current.textContent = 'Подмена выключена';
    let previewRequest = 0;
    let applyRequest = 0;
    let activeKey = null;

    async function showSkin() {
      const skin = catalogByKey.get(select.value);
      const request = ++previewRequest;
      canvas.setAttribute('aria-label', skin.name);
      context.clearRect(0, 0, canvas.width, canvas.height);
      status.textContent = 'Загрузка…';
      try {
        const [body, left, right] = await Promise.all(parts.map(part => loadImage(skinAsset('day', part, skin.key))));
        if (request !== previewRequest || !panel.open) return;
        // Preview the same top-down pose as Wardrobe. The common scale is
        // capped for the largest sprites so their edges fit inside the panel.
        const stageWidth = Math.max(body.naturalHeight, 156 + Math.max(left.naturalHeight, right.naturalHeight));
        const stageHeight = Math.max(body.naturalWidth + 24, 64 + Math.max(left.naturalWidth, right.naturalWidth));
        const scale = Math.min(Math.min(canvas.width, canvas.height) / 240,
          canvas.width / stageWidth, canvas.height / stageHeight);
        const poseScale = scale * 2;
        context.save();
        try {
          context.translate(canvas.width / 2, canvas.height / 2);
          context.rotate(Math.PI / 2);
          context.translate(-6 * poseScale, 0);
          for (const [image, x, y] of [[right, 22, 39], [left, 22, -39], [body, 0, 0]]) {
            const width = image.naturalWidth * scale;
            const height = image.naturalHeight * scale;
            context.drawImage(image, x * poseScale - width / 2, y * poseScale - height / 2, width, height);
          }
        } finally {
          context.restore();
        }
        status.textContent = '';
      } catch {
        if (request === previewRequest && panel.open) status.textContent = 'Текстура не загрузилась.';
      }
    }

    async function useSkin(key) {
      const request = ++applyRequest;
      const name = catalogByKey.get(key).name;
      if (activeKey === key && selectedImages) {
        apply.disabled = false;
        current.textContent = `Выбран для твоего экрана: ${name}`;
        return;
      }
      apply.disabled = true;
      current.textContent = `Загрузка ${name}…`;
      try {
        const images = await Promise.all(phases.flatMap(phase => parts.map(async part => {
          const slot = `${phase}-${part}0.png`;
          return [slot, await loadImage(skinAsset(phase, part, key))];
        })));
        if (request !== applyRequest) return;
        if (!enableLocalDraw()) throw new Error('Canvas unavailable');
        selectedImages = new Map(images);
        activeKey = key;
        try { localStorage.setItem(choiceKey, key); } catch {}
        current.textContent = `Выбран для твоего экрана: ${name}`;
        trigger.title = name;
      } catch {
        if (request !== applyRequest) return;
        current.textContent = activeKey === null ? 'Подмена не включилась.' : `Остался скин ${catalogByKey.get(activeKey).name}.`;
      } finally {
        if (request === applyRequest) apply.disabled = false;
      }
    }

    trigger.addEventListener('click', () => {
      if (panel.open) return;
      panel.showModal();
      showSkin();
    });
    select.addEventListener('change', showSkin);
    apply.addEventListener('click', () => useSkin(select.value));
    reset.addEventListener('click', () => {
      applyRequest++;
      selectedImages = null;
      activeKey = null;
      restoreDraw?.();
      try { localStorage.removeItem(choiceKey); } catch {}
      trigger.removeAttribute('title');
      current.textContent = 'Подмена выключена';
      apply.disabled = false;
    });
    panel.addEventListener('close', () => {
      previewRequest++;
      trigger.focus();
    });

    document.body.append(panel);
    shop.before(row);
    row.append(shop, trigger);

    // Restore the local visual preference only after the game has created its canvas.
    if (catalogByKey.has(saved)) {
      if (document.readyState === 'complete') useSkin(saved);
      else window.addEventListener('load', () => { if (applyRequest === 0) useSkin(saved); }, {once: true});
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once: true});
  else mount();
})();
