/**
 * JS Sandbox - Factory pattern. Each create() returns a fresh instance.
 * Old instances are destroyed (timers cancelled, state cleared, DOM disconnected).
 * 样式转换、动态绑定代理、ViewModel 构造、DOM 渲染分别拆在 sandbox_styleConverter.js /
 * sandbox_dynamicBindingProxy.js / sandbox_viewmodelConstructor.js / sandbox_domRenderer.js，
 * 本文件负责装配它们并管理沙箱生命周期与模块执行。
 */
function createSandbox() {
  let _imports = {};
  let _appExports = null;
  let _moduleCache = new Map();
  let _onAppTerminate = null;
  let _lastViewModel = null;
  let _lastError = null;
  let _imageSrcResolver = null;
  // ../ 开头的资源路径相对当前页面目录，initPage 时记下来，渲染 image 时带给解析器。
  let _currentPageDir = '';
  const _activeTimers = new Set();
  const _globalKeys = [];
  let _destroyed = false;

  // 响应式系统随沙箱实例创建；渲染器和 ViewModel 在下面装配。
  const _rx = SandboxReactive.create();
  const _reactive = _rx.reactive;

  function _cancelAllTimers() {
    for (const id of _activeTimers) {
      window.clearTimeout(id);
      window.clearInterval(id);
    }
    _activeTimers.clear();
  }

  function cleanupGlobals() {
    for (const key of _globalKeys) {
      try { delete window[key]; } catch (_) { }
    }
    _globalKeys.length = 0;
  }

  function cleanupReactive() { _reactive.cleanup(); }

  function destroy() {
    _destroyed = true;
    _cancelAllTimers();
    cleanupGlobals();
    cleanupReactive();
    _imports = {};
    _appExports = null;
    _moduleCache.clear();
    _onAppTerminate = null;
    _lastViewModel = null;
    _lastError = null;
    _imageSrcResolver = null;
    _currentPageDir = '';
  }

  function setOnAppTerminate(cb) { _onAppTerminate = cb; }
  function setImageSrcResolver(resolver) { _imageSrcResolver = resolver; }

  function _resolveImageSrc(src) {
    if (typeof src === 'string' && _imageSrcResolver) return _imageSrcResolver(src, _currentPageDir);
    return src;
  }

  // CSS 里的 url(...)（background-image）和 image 的 src 一样是应用资源路径，
  // 浏览器却按页面地址把它解析成 http://localhost/common/xxx.png（404）。
  // 所以样式表文本和内联样式里的 url(...) 都要经同一套资源解析换成可显示的 blob/data URL。
  function _resolveCssUrls(css) {
    if (typeof css !== 'string' || css.indexOf('url(') < 0) return css;
    const cache = new Map();
    return css.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/g, (match, quote, target) => {
      const raw = target.trim();
      if (!raw) return match;
      if (!cache.has(raw)) cache.set(raw, _resolveImageSrc(raw));
      const resolved = cache.get(raw);
      return resolved && resolved !== raw ? `url("${resolved}")` : match;
    });
  }

  // 渲染器与 ViewModel 构造按本沙箱实例装配：响应式、图片地址解析、CSS url 解析、最近 ViewModel 记录。
  const _renderer = SandboxRenderer.create({
    reactive: _reactive,
    proxyItem: _rx.proxyItem,
    resolveImageSrc: _resolveImageSrc,
    resolveCssUrls: _resolveCssUrls,
    getLastViewModel: () => _lastViewModel,
  });
  const _c = _renderer.c;
  const _i = _renderer.i;
  const _l = _renderer.l;

  const ViewModel = SandboxViewModel.create({
    reactive: _reactive,
    wrapReactive: _rx.wrapReactive,
    resolveCssUrls: _resolveCssUrls,
    onViewModel: (vm) => { _lastViewModel = vm; },
  });


  function _trackSetTimeout(fn, ms) {
    const id = window.setTimeout(() => { _activeTimers.delete(id); if (_destroyed) return; fn(); }, ms);
    _activeTimers.add(id);
    return id;
  }
  function _trackSetInterval(fn, ms) {
    const id = window.setInterval(() => { if (_destroyed) return; fn(); }, ms);
    _activeTimers.add(id);
    return id;
  }
  function _trackClearTimeout(id) { window.clearTimeout(id); _activeTimers.delete(id); }
  function _trackClearInterval(id) { window.clearInterval(id); _activeTimers.delete(id); }

  function createContext(appData) {
    return {
      console: {
        log: (...args) => console.log('[App]', ...args),
        info: (...args) => console.log('[App:info]', ...args),
        warn: (...args) => console.warn('[App:warn]', ...args),
        error: (...args) => console.error('[App:error]', ...args),
      },
      requireNative: (moduleName) => {
        if (moduleName === 'system.configuration') return {};
        return ApiRegistry.resolve(moduleName);
      },
      FeatureAbility: ApiSimWearengine,
      _c: _c, _i: _i, _l: _l,
      ViewModel: ViewModel,
      setTimeout: _trackSetTimeout, setInterval: _trackSetInterval,
      clearTimeout: _trackClearTimeout, clearInterval: _trackClearInterval,
      Promise: window.Promise,
      Math: window.Math, Date: window.Date, JSON: window.JSON,
      parseInt: window.parseInt, parseFloat: window.parseFloat, isNaN: window.isNaN,
      encodeURI: window.encodeURI, encodeURIComponent: window.encodeURIComponent,
      decodeURI: window.decodeURI, decodeURIComponent: window.decodeURIComponent,
      String: window.String, Number: window.Number, Boolean: window.Boolean,
      Array: window.Array, Object: window.Object, RegExp: window.RegExp,
      Error: window.Error,
    };
  }

  function resolveImportPath(fromPath, importPath) {
    if (importPath.startsWith('@system.') || importPath.startsWith('system.')) return importPath;
    const fromParts = fromPath.split('/');
    fromParts.pop();
    for (const part of importPath.replace(/\.js$/, '').split('/')) {
      if (part === '..') fromParts.pop();
      else if (part !== '.') fromParts.push(part);
    }
    return fromParts.join('/');
  }

  function setGlobal(key, value) { window[key] = value; _globalKeys.push(key); }

  function setupGlobals(appData) {
    const ctx = createContext(appData);
    setGlobal('requireNative', ctx.requireNative);
    setGlobal('FeatureAbility', ApiSimWearengine);
    setGlobal('_c', ctx._c);
    setGlobal('_i', ctx._i);
    setGlobal('_l', ctx._l);
    setGlobal('ViewModel', ctx.ViewModel);
  }

  function arrayBufferToText(ab) { return new TextDecoder().decode(ab); }

  function executeModule(code, moduleKey, appData) {
    if (_moduleCache.has(moduleKey)) return _moduleCache.get(moduleKey);
    if (!code && appData.hapFiles) {
      // 模块目录用包内 config.json 的值（如 MainAbility），不能写死 default
      const moduleDir = appData.moduleDir || 'default';
      for (const p of [moduleKey, 'assets/js/' + moduleDir + '/' + moduleKey, 'assets/js/' + moduleKey]) {
        const raw = appData.hapFiles[p];
        if (raw) { code = raw instanceof ArrayBuffer ? arrayBufferToText(raw) : raw; break; }
      }
    }
    if (!code) { console.error(`[Sandbox] Module not found: ${moduleKey}`); const f = {}; _moduleCache.set(moduleKey, f); return f; }

    let processedCode = code.replace(/\/\/# sourceMappingURL=.*$/gm, '');
    const isCompiledBundle = processedCode.trimStart().startsWith('(function(');

    if (!isCompiledBundle) {
      processedCode = processedCode.replace(
        /import\s+(\w+)\s+from\s+['"]([^'"]+)['"];/g,
        (_, v, p) => {
          if (p.startsWith('@system.') || p.startsWith('system.')) { const mod = p.startsWith('@') ? p.slice(1) : p; return `var ${v} = requireNative('${mod}');`; }
          return `var ${v} = __require('${p}');`;
        }
      );
      processedCode = processedCode.replace(/export\s+default\s+/, 'window.__esm_result = ');
    }

    try {
      setupGlobals(appData);
      if (!isCompiledBundle) setGlobal('__require', (importPath) => executeModule(null, resolveImportPath(moduleKey, importPath), appData));
      const result = new Function('return ' + processedCode)();
      const finalResult = result !== undefined ? result : window.__esm_result;
      delete window.__esm_result;
      _moduleCache.set(moduleKey, finalResult);
      return finalResult;
    } catch (e) {
      _lastError = e;
      console.error(`[Sandbox] Error in module ${moduleKey}:`, e);
      const fallback = {};
      _moduleCache.set(moduleKey, fallback);
      return fallback;
    }
  }

  function initApp(appJsCode, appData) {
    _moduleCache.clear();
    DeviceFeatureAppLifecycle.setAppData(appData);
    DeviceFeaturePageNav.setAppData(appData);
    _imports = {
      app: ApiSimApp, battery: ApiSimBattery, brightness: ApiSimBrightness,
      device: ApiSimDevice, file: ApiSimFile, storage: ApiSimStorage,
      vibrator: ApiSimVibrator, wearengine: ApiSimWearengine,
    };
    const result = executeModule(appJsCode, 'app', appData);
    _appExports = result;
    if (result) {
      const appObj = result.data || result;
      if (typeof appObj.setImports === 'function') appObj.setImports(_imports);
      setGlobal('$app', appObj);
      const _origGetImports = window.$app.getImports ? window.$app.getImports.bind(window.$app) : null;
      window.$app.getImports = function () {
        const base = _origGetImports ? _origGetImports() : {};
        base.app = _imports.app;
        return base;
      };
    }
    return result;
  }

  function initPage(pageCode, pagePath, appData) {
    _moduleCache.delete(pagePath);
    // pagePath 形如 pages/index/index，../ 开头的资源路径以它的目录为基准。
    _currentPageDir = pagePath.replace(/[^/]*$/, '');
    return executeModule(pageCode, pagePath, appData);
  }

  function setViewModelUpdateCallback(cb) { if (_lastViewModel) _lastViewModel._onUpdate = cb; }

  return {
    initApp, initPage, setOnAppTerminate, setImageSrcResolver,
    setViewModelUpdateCallback, cleanupReactive, destroy,
    getImports: () => _imports,
    getAppExports: () => _appExports,
    getLastViewModel: () => _lastViewModel,
    getLastError: () => _lastError,
    resolveCssUrls: _resolveCssUrls,
  };
}

var Sandbox = createSandbox();
