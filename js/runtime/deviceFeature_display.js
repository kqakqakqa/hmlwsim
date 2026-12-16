/**
 * Device Feature: Display
 * Manages watch display rendering (shape, resolution, brightness).
 * Renders compiled HarmonyOS ViewModel into Shadow DOM.
 * Migrated from watch-renderer.js — display is a device feature.
 */
const DeviceFeatureDisplay = (() => {
  let _watchFrame = null;
  let _watchContent = null;
  let _shadowRoot = null;
  let _cssRules = [];
  let _pageData = {};
  let _refs = {};
  let _eventHandlers = {};
  let _rotationHandlers = [];
  let _swipeHandlers = [];
  let _imageSrcResolver = null;

  // Device info state
  let _windowWidth = 466;
  let _windowHeight = 466;
  let _screenShape = 'circle';
  let _brightnessMode = 1;
  let _brightnessValue = 128;

  function init() {
    _watchFrame = document.getElementById('watch-frame');
    _watchContent = document.getElementById('watch-content');
    _shadowRoot = _watchContent.attachShadow({ mode: 'open' });
  }

  /**
   * Configure watch display dimensions and shape
   */
  function configure(width, height, isCircle) {
    _windowWidth = width;
    _windowHeight = height;
    _screenShape = isCircle ? 'circle' : 'rect';
    if (!_watchFrame) return;
    _watchFrame.style.width = width + 'px';
    _watchFrame.style.height = height + 'px';
    _watchFrame.className = isCircle ? 'circle' : 'rect';
  }

  /**
   * Get device info (for apiSim_device)
   */
  function getDeviceInfo() {
    const lang = navigator.language;
    const parts = lang.split('-');
    return {
      brand: 'kqakqakqa',
      manufacturer: 'kqakqakqa',
      model: 'hmlwsim',
      product: 'hmlwsim',
      language: parts[0],
      region: parts[1],
      windowWidth: _windowWidth,
      windowHeight: _windowHeight,
      screenShape: _screenShape,
      screenDensity: Math.round((window.devicePixelRatio || 1) * 96),
      apiVersion: Infinity,
      deviceType: 'liteWearable',
    };
  }

  /**
   * Brightness management (for apiSim_brightness)
   */
  function getBrightnessMode() {
    return _brightnessMode;
  }

  function setBrightnessMode(mode) {
    _brightnessMode = mode;
  }

  function getBrightnessValue() {
    return _brightnessValue;
  }

  function setBrightnessValue(value) {
    _brightnessValue = value;
  }

  /**
   * Render from a compiled ViewModel: inject DOM tree + stylesheet
   * @param {Object} viewModel - The ViewModel instance
   * @param {string} extraCss - Optional extra CSS content from separate .css files
   */
  function renderViewModel(viewModel, extraCss) {
    _pageData = viewModel._data || {};
    _refs = {};
    _eventHandlers = {};

    const baseStyles = CSSAdapter.getWatchBaseStyles();
    const vmStyles = viewModel.getStyleSheet ? viewModel.getStyleSheet() : '';

    // Render the DOM tree
    let rootEl;
    try {
      rootEl = viewModel.render();
    } catch (e) {
      console.error('[DeviceFeatureDisplay] ViewModel render error:', e);
      rootEl = document.createElement('div');
    }

    // Build off-DOM then swap atomically to avoid flash
    const frag = document.createDocumentFragment();
    const s1 = document.createElement('style');
    s1.textContent = baseStyles;
    frag.appendChild(s1);
    const s2 = document.createElement('style');
    s2.textContent = vmStyles;
    frag.appendChild(s2);
    if (extraCss) {
      // 单独编译出来的页面 .css 里同样可能有 background-image: url(...)，和 ViewModel 样式表一样先换算资源路径。
      if (Sandbox.resolveCssUrls) extraCss = Sandbox.resolveCssUrls(extraCss);
      const s3 = document.createElement('style');
      s3.textContent = extraCss;
      frag.appendChild(s3);
    }
    const container = document.createElement('div');
    container.className = 'page-container';
    frag.appendChild(container);

    // Atomic swap
    while (_shadowRoot.firstChild) _shadowRoot.removeChild(_shadowRoot.firstChild);
    _shadowRoot.appendChild(frag);
    if (container && rootEl) {
      container.appendChild(rootEl);
    }

    _fixImageSources();
    _fixSwiperIndex();

    // Bind refs and sync to ViewModel data
    bindRefs();
    if (viewModel._data) {
      viewModel._data.$refs = _refs;
    }
  }

  /**
   * Set a function to resolve image src paths (e.g., .bin → .png/.jpg/.bmp)
   */
  function setImageSrcResolver(resolver) {
    _imageSrcResolver = resolver;
  }

  /**
   * Fix all <img> src attributes in the shadow DOM, resolving .bin to image files
   */
  function _fixImageSources() {
    if (!_imageSrcResolver) return;
    const imgs = _shadowRoot.querySelectorAll('img');
    imgs.forEach(img => {
      const src = img.getAttribute('src');
      if (src) {
        const resolved = _imageSrcResolver(src);
        if (resolved !== src) {
          img.setAttribute('src', resolved);
        }
      }
    });
  }

  function _swiperPageAtOffset(sw) {
    if (!sw.children.length) return -1;
    const vertical = sw.getAttribute('vertical') === 'true';
    const offset = vertical ? sw.scrollTop : sw.scrollLeft;
    return Array.from(sw.children).reduce((nearest, page, index, pages) => {
      const distance = Math.abs((vertical ? page.offsetTop : page.offsetLeft) - offset);
      const nearestDistance = Math.abs((vertical ? pages[nearest].offsetTop : pages[nearest].offsetLeft) - offset);
      return distance < nearestDistance ? index : nearest;
    }, 0);
  }

  function setSwiperIndex(sw, index, notify = true, behavior = 'smooth') {
    const idx = Number(index);
    if (!Number.isInteger(idx) || idx < 0 || !sw.isConnected || !sw.children[idx]) return false;
    const previous = sw._swiperIndex;
    const page = sw.children[idx];
    const vertical = sw.getAttribute('vertical') === 'true';
    sw._swiperIndex = idx;
    sw.setAttribute('index', String(idx));
    if (vertical) sw.scrollTo({ top: page.offsetTop, behavior });
    else sw.scrollTo({ left: page.offsetLeft, behavior });
    if (notify && previous !== idx) {
      const event = new CustomEvent('change');
      event.index = idx;
      sw.dispatchEvent(event);
    }
    return true;
  }

  function syncSwiperIndex(sw) {
    const idx = _swiperPageAtOffset(sw);
    return idx >= 0 && setSwiperIndex(sw, idx);
  }

  function _fixSwiperIndex() {
    const swipers = _shadowRoot.querySelectorAll('swiper');
    swipers.forEach(sw => {
      const idx = Number(sw.getAttribute('index'));
      sw._swiperIndex = sw.children[idx] ? idx : 0;
      if (sw.children[sw._swiperIndex]) setSwiperIndex(sw, sw._swiperIndex, false, 'auto');
    });
  }

  /**
   * Bind click/touch events from HML on:click attributes
   */
  function bindEvents() {
    const elements = _shadowRoot.querySelectorAll('[data-event-click]');
    elements.forEach(el => {
      const handlerName = el.getAttribute('data-event-click');
      el.style.cursor = 'pointer';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (_eventHandlers[handlerName]) {
          _eventHandlers[handlerName](e);
        }
      });
    });
  }


  function bindRefs() {
    const refElements = _shadowRoot.querySelectorAll('[data-ref]');
    refElements.forEach(el => {
      const refName = el.getAttribute('data-ref');
      _refs[refName] = el;

      if (el.tagName === 'SWIPER') {
        el.swipeTo = (opts) => setSwiperIndex(el, opts && opts.index);
      }

      // Add rotation support for scrollable refs
      if (el.tagName === 'LIST' || el.tagName === 'SLIDER' || el.tagName === 'SWIPER') {
        el.rotation = (opts) => {
          el._rotationFocused = !!opts.focus;
        };
      }
    });
  }

  /**
   * Register event handler for the current page
   */
  function registerHandler(name, fn) {
    _eventHandlers[name] = fn;
  }

  /**
   * Get ref element
   */
  function getRef(name) {
    return _refs[name] || null;
  }

  /**
   * Register rotation handler
   */
  function onRotation(handler) {
    _rotationHandlers.push(handler);
    return () => {
      _rotationHandlers = _rotationHandlers.filter(h => h !== handler);
    };
  }

  /**
   * Trigger rotation event
   */
  function triggerRotation(delta) {
    _rotationHandlers.forEach(h => h(delta));
  }

  /**
   * Clear the watch display
   */
  function clear() {
    Sandbox.cleanupReactive();
    if (_shadowRoot) {
      while (_shadowRoot.firstChild) _shadowRoot.removeChild(_shadowRoot.firstChild);
    }
    _pageData = {};
    _refs = {};
    _eventHandlers = {};
    _rotationHandlers = [];
  }

  return {
    init, configure, renderViewModel, registerHandler, getRef, setSwiperIndex, syncSwiperIndex,
    onRotation, triggerRotation, clear, setImageSrcResolver,
    getDeviceInfo, getBrightnessMode, setBrightnessMode,
    getBrightnessValue, setBrightnessValue,
  };
})();
