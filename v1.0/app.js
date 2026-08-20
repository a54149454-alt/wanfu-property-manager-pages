(() => {
  const ORIGINAL_KEY = 'yuguanjia-wanfu-v2';
  const LEGACY_KEY = 'yuguanjia-wanfu-v2-png-fix-test';
  const VERSION_KEY = 'yuguanjia-wanfu-v2-v1.0';
  const proto = Storage.prototype;
  const rawGet = proto.getItem;
  const rawSet = proto.setItem;
  const rawRemove = proto.removeItem;

  try {
    if (rawGet.call(localStorage, VERSION_KEY) == null) {
      const seed = rawGet.call(localStorage, LEGACY_KEY) ?? rawGet.call(localStorage, ORIGINAL_KEY);
      if (seed != null) rawSet.call(localStorage, VERSION_KEY, seed);
    }
  } catch (error) {
    console.warn('[v1.0] 数据迁移跳过', error);
  }

  proto.getItem = function (key) {
    return rawGet.call(this, this === localStorage && key === ORIGINAL_KEY ? VERSION_KEY : key);
  };
  proto.setItem = function (key, value) {
    return rawSet.call(this, this === localStorage && key === ORIGINAL_KEY ? VERSION_KEY : key, value);
  };
  proto.removeItem = function (key) {
    return rawRemove.call(this, this === localStorage && key === ORIGINAL_KEY ? VERSION_KEY : key);
  };

  document.title = '寓管家 1.0';

  const style = document.createElement('style');
  style.textContent = '.brand-title-row{display:flex;align-items:center;gap:7px}.brand-title-row strong{display:block}.brand-version{display:inline-flex!important;align-items:center;justify-content:center;margin:0!important;padding:2px 6px;border:1px solid rgba(242,188,98,.55);border-radius:999px;background:rgba(242,188,98,.12);color:#f2bc62!important;font-size:9px!important;line-height:1.2!important;font-weight:800;letter-spacing:.2px;white-space:nowrap}';
  document.head.appendChild(style);

  const brandText = document.querySelector('.brand > div:last-child');
  if (brandText && !brandText.querySelector('.brand-version')) {
    const strong = brandText.querySelector('strong');
    if (strong) {
      const row = document.createElement('div');
      row.className = 'brand-title-row';
      strong.before(row);
      row.appendChild(strong);
      const version = document.createElement('em');
      version.className = 'brand-version';
      version.textContent = '1.0';
      row.appendChild(version);
    }
  }

  function loadScript(src, onload) {
    const script = document.createElement('script');
    script.src = src;
    script.onload = onload || null;
    script.onerror = () => console.error(`[v1.0] 加载失败: ${src}`);
    document.body.appendChild(script);
  }

  loadScript('app-core.js?v=1.0.0', () => {
    loadScript('png-fix.js?v=1.0.0');
  });
})();

// pages-sync-live-test: 2026-08-20T09:24+08:00
