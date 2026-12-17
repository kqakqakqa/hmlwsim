/**
 * UI Panels - 模拟器网页自身控制面板的界面绑定：
 * 控件抽屉、页面列表、开发者通道、预览缩放、WeareEngine 面板、预设按钮、反向滚动、日志全选。
 */
const UiPanels = (() => {
  function setupLocalSelectAll() {
    const panels = ['log-panel', 'we-log'];
    panels.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
          e.preventDefault();
          const range = document.createRange();
          range.selectNodeContents(el);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
        }
      });
    });
  }

  function setupControlsDrawer() {
    const drawer = document.getElementById('controls-drawer');
    const toggle = document.getElementById('controls-toggle');
    const compact = matchMedia('(max-width: 52rem), (orientation: portrait) and (max-width: 64rem)');

    // 窄屏默认收起，宽屏仍使用同一份常驻控件。
    function syncLayout() {
      if (drawer.matches(':modal')) drawer.close();
      drawer.toggleAttribute('open', !compact.matches);
      toggle.setAttribute('aria-expanded', 'false');
    }

    compact.addEventListener('change', syncLayout);
    syncLayout();
    toggle.addEventListener('click', () => {
      drawer.showModal();
      toggle.setAttribute('aria-expanded', 'true');
    });
    document.getElementById('controls-close').addEventListener('click', () => drawer.close());
    drawer.addEventListener('click', (event) => {
      if (event.target === drawer && drawer.matches(':modal')) drawer.close();
    });
    drawer.addEventListener('close', () => {
      toggle.setAttribute('aria-expanded', String(drawer.matches(':modal')));
    });
  }

  function setupPagesPanel() {
    // 页面列表来自 config.json 的 module.js[0].pages；点击直接走 navigateTo，等同应用内 router.replace。
    DeviceFeaturePageNav.onPageChange((page) => setActivePage(page ? page.uri : null));
  }

  function renderPagesPanel(pages) {
    const list = document.getElementById('pages-list');
    const empty = document.getElementById('pages-empty');
    if (!list || !empty) return;
    list.textContent = '';
    const uris = Array.isArray(pages) ? pages : [];
    if (uris.length === 0) {
      empty.textContent = 'No pages declared in config.json';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    uris.forEach(uri => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'page-btn';
      btn.dataset.uri = uri;
      btn.textContent = uri;
      btn.title = uri;
      btn.addEventListener('click', () => {
        DeviceFeaturePageNav.navigateTo(uri, {});
      });
      list.appendChild(btn);
    });
    const current = DeviceFeaturePageNav.getCurrentPage();
    setActivePage(current ? current.uri : null);
  }

  function setActivePage(uri) {
    // 应用内 router 传来的 uri 可能带前导斜杠，比较前统一去掉。
    const active = uri ? String(uri).replace(/^\/+/, '') : null;
    document.querySelectorAll('#pages-list .page-btn').forEach(btn => {
      const isCurrent = active !== null && String(btn.dataset.uri).replace(/^\/+/, '') === active;
      btn.classList.toggle('current', isCurrent);
      if (isCurrent) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  function setupDevChannel() {
    // 开发者通道：一个全局变量分别拿当前页模块的导出对象（ViewModel 实例，页面里 this 的数据在 _data 上）
    // 和 app.js 模块的导出对象（onCreate/onDestroy/getImports 所在对象，也就是 $app）。
    // 用 getter 而不是存值：切换页面、重启应用（Sandbox 会被整个替换）后都自动指向新对象。
    const channel = {};
    Object.defineProperties(channel, {
      page: {
        enumerable: true,
        get() {
          const current = DeviceFeaturePageNav.getCurrentPage();
          return current ? current.exports : null;
        },
      },
      app: {
        enumerable: true,
        get() {
          return Sandbox.getAppExports();
        },
      },
    });
    Object.defineProperty(window, '__hmlwsim', { value: channel, configurable: true });
  }

  function setupPreviewFit() {
    const stage = document.getElementById('watch-stage');
    const shell = document.getElementById('watch-shell');
    const frame = document.getElementById('watch-frame');
    const crown = document.getElementById('crown');

    // 只缩放预览，保留手表的实际布局尺寸和触控坐标系。
    const observer = new ResizeObserver(() => {
      const crownOverhang = crown.offsetLeft + crown.offsetWidth - shell.offsetWidth;
      const scale = Math.min(1, stage.clientWidth / (frame.offsetWidth + 2 * crownOverhang),
        stage.clientHeight / frame.offsetHeight);
      shell.style.setProperty('--preview-scale', scale);
    });
    observer.observe(stage);
    observer.observe(frame);
  }

  function setupPresets() {
    document.querySelectorAll('.preset-btn').forEach(btn => {
      btn.addEventListener('click', () => SensorPanel.applyPreset(btn.dataset.preset));
    });
  }

  function setupWearenginePanel() {
    const sendBtn = document.getElementById('we-send-btn');
    const input = document.getElementById('we-input');
    if (sendBtn && input) {
      sendBtn.addEventListener('click', () => {
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        DeviceFeaturePhoneLink.receiveFromPhone(text);
        appendWeLog('received', text);
      });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendBtn.click(); });
    }
  }

  function appendWeLog(type, text) {
    const logDiv = document.getElementById('we-log');
    if (!logDiv) return;
    const entry = document.createElement('div');
    entry.className = type;
    entry.textContent = (type === 'sent' ? '\u2192 ' : '\u2190 ') + text;
    logDiv.appendChild(entry);
    logDiv.scrollTop = logDiv.scrollHeight;
  }

  function setupInvertScroll() {
    const toggle = document.getElementById('invert-scroll-toggle');
    if (toggle) {
      DeviceFeatureCrown.setInverted(toggle.checked);
      toggle.addEventListener('change', () => {
        DeviceFeatureCrown.setInverted(toggle.checked);
      });
    }
  }

  return {
    setupLocalSelectAll, setupControlsDrawer, setupPagesPanel, renderPagesPanel,
    setupDevChannel, setupPreviewFit, setupPresets, setupWearenginePanel,
    appendWeLog, setupInvertScroll,
  };
})();
