/**
 * Main App - Orchestrates the simulator
 * Slimmed down: UI setup + app loading only.
 * Page navigation delegated to DeviceFeaturePageNav.
 * Display delegated to DeviceFeatureDisplay.
 */
const App = (() => {
  let _appData = null;
  let _navigation = Promise.resolve();
  let _launchSeq = 0;
  let _pendingLaunch = null; // 重启的 300ms 等待定时器：{ timer, resolve }

  function init() {
    DeviceFeatureDisplay.init();
    DeviceFeatureCrown.init();
    DeviceFeatureTouch.init();
    DeviceFeatureVirtualFS.init();
    setupDropZone();
    UiPanels.setupControlsDrawer();
    UiPanels.setupPagesPanel();
    UiPanels.setupDevChannel();
    UiPanels.setupPreviewFit();
    setupControls();
    UiPanels.setupWearenginePanel();
    UiPanels.setupPresets();
    UiPanels.setupLocalSelectAll();
    UiPanels.setupInvertScroll();
    setupRestartButton();
    setupResetButton();
    setupAppDetails();
    Screenshot.init(log);
    log('Simulator ready. Drag a .app / .hap / .bin file onto the watch.', 'info');
    log('Dev channel: window.__hmlwsim.page (current page exports) / window.__hmlwsim.app (app.js exports).', 'info');
  }

  function setupDropZone() {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');

    ['dragenter', 'dragover'].forEach(evt => {
      document.body.addEventListener(evt, (e) => {
        e.preventDefault();
        if (dropZone) dropZone.classList.add('active');
      });
    });

    ['dragleave', 'drop'].forEach(evt => {
      document.body.addEventListener(evt, (e) => {
        e.preventDefault();
        if (dropZone) dropZone.classList.remove('active');
      });
    });

    document.body.addEventListener('drop', async (e) => {
      e.preventDefault();
      if (dropZone) dropZone.classList.remove('active');
      const files = e.dataTransfer.files;
      if (files.length > 0) await loadAppFile(files[0]).catch(() => {});
    });

    if (fileInput) {
      fileInput.addEventListener('change', async (e) => {
        if (e.target.files.length > 0) await loadAppFile(e.target.files[0]).catch(() => {});
      });
    }

    if (dropZone) {
      dropZone.addEventListener('click', () => fileInput.click());
    }
  }

  function setupControls() {
    SensorPanel.init({
      onConfigChange: (config) => {
        DeviceFeatureDisplay.configure(config.width, config.height, config.isCircle);
      },
    });
    SensorPanel.setConfig({ width: 466, height: 466, isCircle: true, batteryLevel: 0.85 });
    DeviceFeatureDisplay.configure(466, 466, true);
  }

  function setupRestartButton() {
    const btn = document.getElementById('restart-btn');
    if (btn) {
      btn.addEventListener('click', () => { restartApp().catch(() => {}); });
    }
  }

  function setupResetButton() {
    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => { resetApp().catch(() => {}); });
    }
  }

  function setupAppDetails() {
    const button = document.getElementById('app-info');
    const dialog = document.getElementById('app-details-dialog');
    document.getElementById('app-details-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    button.addEventListener('click', () => {
      if (_appData) dialog.showModal();
    });
  }

  function renderAppInfo(appData) {
    const info = appData.appInfo;
    const button = document.getElementById('app-info');
    const icon = document.getElementById('app-info-icon');
    const detailsIcon = document.getElementById('app-details-icon');
    const name = document.getElementById('app-info-name');
    const version = document.getElementById('app-info-version');
    button.disabled = false;
    name.textContent = info.name;
    version.textContent = info.versionName ? 'Version ' + info.versionName : info.bundleName;
    const image = info.iconData && (AppImage.parseBinImage(info.iconData)
      || URL.createObjectURL(new Blob([info.iconData], { type: 'image/png' })));
    [icon, detailsIcon].forEach(element => {
      const fallback = element.parentElement.querySelector('.app-info-fallback');
      if (image) {
        element.src = image;
        element.hidden = false;
        fallback.hidden = true;
      } else {
        element.removeAttribute('src');
        element.hidden = true;
        fallback.textContent = info.name.slice(0, 1).toUpperCase();
        fallback.hidden = false;
      }
    });

    document.getElementById('app-details-title').textContent = info.name;
    document.getElementById('app-details-subtitle').textContent = info.bundleName || 'Application information';
    const rows = [
      ['Version', info.versionName], ['Version code', info.versionCode], ['Author', info.vendor],
      ['Compatible API', info.compatibleApi], ['Target API', info.targetApi], ['Release type', info.releaseType],
      ['Package name', info.bundleName], ['Device type', info.deviceType], ['Module', info.moduleName],
    ];
    const list = document.getElementById('app-details-list');
    list.textContent = '';
    rows.forEach(([label, value]) => {
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = label;
      description.textContent = value === undefined || value === null || value === '' ? 'Not provided' : String(value);
      list.append(term, description);
    });
  }

  // 取消还在 300ms 等待中的重启。被取消的那次 restartApp 直接 resolve，不再启动。
  function cancelPendingLaunch() {
    if (!_pendingLaunch) return;
    clearTimeout(_pendingLaunch.timer);
    const resolve = _pendingLaunch.resolve;
    _pendingLaunch = null;
    _launchSeq++;
    resolve();
  }

  // 拆掉当前运行时：清页面、调 onDestroy、换一个全新沙箱、清屏。虚拟文件不动。
  function stopRuntime() {
    cancelPendingLaunch();
    _launchSeq++;
    DeviceFeaturePageNav.clear();
    DeviceFeatureAppLifecycle.callOnDestroy();
    Sandbox.destroy();
    Sandbox = createSandbox();
    DeviceFeatureDisplay.clear();
  }

  function defaultPage(appData) {
    return (appData.pages && appData.pages[0]) || 'pages/index/index';
  }

  // 所有入口共用的启动流程：注册导航 → onCreate → 等一拍确认没人跳就兜底跳入口页 → 等链式跳转落定。
  async function launchApp(appData) {
    AppImage.setup(appData);

    DeviceFeatureAppLifecycle.setAppData(appData);
    DeviceFeaturePageNav.setAppData(appData);
    const appScript = Unpacker.resolveScript(appData, 'app');
    const appExports = appScript ? Sandbox.initApp(appScript, appData) : null;
    DeviceFeatureAppLifecycle.setAppExports(appExports);
    const appErr = Sandbox.getLastError();
    if (appErr) log('App Sandbox error: ' + appErr.message, 'error');

    let navigated = false;
    DeviceFeaturePageNav.onNavigate(function(pageInfo) {
      navigated = true;
      if (!pageInfo) { DeviceFeatureDisplay.clear(); return; }
      _navigation = DeviceFeaturePageNav.navigateTo(pageInfo.uri, pageInfo.params);
    });

    if (appExports) {
      try {
        DeviceFeatureAppLifecycle.callOnCreate();
      } catch (error) {
        // onCreate 异常时应用不能停在黑屏：记下错误后仍走兜底跳转
        log('App onCreate error: ' + (error.message || String(error)), 'error');
      }
    }

    // router 的导航请求是异步派发的，onCreate 里发起的跳转要等下一个 tick 才会上报，
    // 所以兜底判断也延后一拍；否则会把「app 已经自己跳走了」误判成「没人跳」再去跳首页。
    await new Promise(resolve => setTimeout(resolve, 0));
    if (!navigated) {
      _navigation = DeviceFeaturePageNav.navigateTo(defaultPage(appData), {});
    }
    await whenSettled();

    const lateErr = Sandbox.getLastError();
    if (lateErr) log('App Sandbox error: ' + lateErr.message, 'error');
    if (!DeviceFeaturePageNav.getCurrentPage()) {
      log('App did not open any page. Check config.json pages / entry page.', 'error');
    }
  }

  // 等到所有通过 router 发起的链式跳转都结束后才返回。
  async function whenSettled() {
    let pending;
    do {
      pending = _navigation;
      try { await pending; } catch (error) { log('Page navigation error: ' + (error.message || String(error)), 'error'); return; }
      // 让 router 通过 setTimeout(0) 派发的后续跳转有机会上报
      await new Promise(resolve => setTimeout(resolve, 0));
    } while (pending !== _navigation);
  }

  function restartApp() {
    const appData = _appData;
    if (!appData) {
      log('No app loaded to restart.', 'warn');
      return Promise.resolve();
    }

    log('Restarting: ' + appData.bundleName, 'info');

    // 拆旧运行时并清屏（模拟应用关闭时的黑屏）
    stopRuntime();
    // NOTE: VirtualFS is intentionally NOT cleared — filesystem persists across restart

    const seq = _launchSeq;
    return new Promise(resolve => {
      const timer = setTimeout(async () => {
        _pendingLaunch = null;
        if (seq !== _launchSeq) { resolve(); return; }
        try {
          await launchApp(appData);
          log('App restarted.', 'info');
        } catch (error) {
          log('Error restarting app: ' + (error.message || String(error)), 'error');
        }
        resolve();
      }, 300);
      _pendingLaunch = { timer, resolve };
    });
  }

  async function resetApp() {
    const appData = _appData;
    if (!appData) {
      log('No app loaded to refresh.', 'warn');
      return;
    }

    log('Refreshing: ' + appData.bundleName, 'info');

    // 拆旧运行时；清空并重新安装虚拟文件（Reload 的语义：存档也重置）
    stopRuntime();
    DeviceFeatureVirtualFS.clear();
    DeviceFeatureVirtualFS.setBundleName(appData.bundleName);
    // 模块目录跟随当前包（来自包内 config.json），资源解析按它定位
    DeviceFeatureVirtualFS.setModuleDir(appData.moduleDir);
    DeviceFeatureVirtualFS.importFiles(appData.hapFiles, appData.bundleName);

    try {
      await launchApp(appData);
      log('App refreshed.', 'info');
    } catch (error) {
      log('Error refreshing app: ' + (error.message || String(error)), 'error');
      throw error;
    }
  }

  async function loadAppFile(file) {
    if (typeof JSZip === 'undefined') {
      log('Libraries still loading, please wait...', 'warn');
      return;
    }
    log('Loading: ' + file.name, 'info');
    // 解压前先取消还在等待中的重启，免得解压期间旧包的定时器到点启动
    cancelPendingLaunch();
    try {
      // 先把新包解开，确认是有效包后再拆掉正在运行的应用
      const appData = await Unpacker.loadFromFile(file);

      stopRuntime();
      _appData = appData;
      UiPanels.renderPagesPanel(appData.pages);

      // Set bundle name for file system paths
      DeviceFeatureVirtualFS.setBundleName(appData.bundleName);
      // 模块目录用包内 config.json 里的模块名，不写死 default
      DeviceFeatureVirtualFS.setModuleDir(appData.moduleDir);

      log('Bundle: ' + appData.bundleName, 'info');
      log('Version: ' + appData.version + ' | Device: ' + appData.deviceType, 'info');
      log('Pages: ' + appData.pages.join(', '), 'info');
      log('HAP files: ' + Object.keys(appData.hapFiles || {}).length, 'info');
      const jsModules = Object.keys(appData.modules).filter(k => k.endsWith('.js'));
      log('JS modules: ' + jsModules.join(', '), 'info');
      if (appData._configRaw) log('Config: ' + appData._configRaw, 'info');
      const hapFiles = appData.hapFiles || {};
      const jsFiles = Object.keys(hapFiles).filter(f => f.endsWith('.js') && !f.endsWith('.bc'));
      const cssFiles = Object.keys(hapFiles).filter(f => f.endsWith('.css'));
      log('HAP .js files: ' + jsFiles.join(', '), 'info');
      log('HAP .css files: ' + cssFiles.join(', '), 'info');
      log('Module keys: ' + Object.keys(appData.modules).join(', '), 'info');

      renderAppInfo(appData);

      DeviceFeatureVirtualFS.clear();

      // Import all HAP files to /user/ace/run/[bundleName]/
      DeviceFeatureVirtualFS.importFiles(appData.hapFiles, appData.bundleName);
      const hapFileCount = Object.keys(appData.hapFiles || {}).length;
      log('Imported ' + hapFileCount + ' files to /user/ace/run/' + appData.bundleName + '/', 'info');
      log('Internal URI: internal://app/ → /user/ace/data/' + appData.bundleName + '/', 'info');

      await launchApp(appData);
    } catch (e) {
      log('Error loading app: ' + e.message, 'error');
      console.error(e);
      throw e;
    }
  }



  function log(text, type) {
    const logPanel = document.getElementById('log-panel');
    if (!logPanel) return;
    const entry = document.createElement('div');
    entry.className = 'log-entry ' + (type || 'info');
    entry.textContent = '[' + new Date().toLocaleTimeString() + '] ' + text;
    logPanel.appendChild(entry);
    logPanel.scrollTop = logPanel.scrollHeight;
  }

  return { init, log, loadAppFile, restartApp, resetApp };
})();

document.addEventListener('DOMContentLoaded', () => App.init());
